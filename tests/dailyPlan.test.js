import test from 'node:test';
import assert from 'node:assert/strict';

import {
  dayKey, dayRange, validatePlan, liveStatus, breachesFor, reviewDay, keptStreak,
  BIASES, MAX_TRADES_CEILING, MIN_LOSS_LIMIT,
} from '../server/services/dailyPlan.js';

/**
 * پیمان روزانه با معیارِ *خودِ کاربر* سنجیده می‌شود، نه معیار ما.
 *
 * مهم‌ترین ادعایی که این تست‌ها نگه می‌دارند: سود نمی‌تواند نقض پیمان را
 * بپوشاند. اگر این بشکند، سایت دقیقاً همان درسی را می‌دهد که بازار به
 * معامله‌گر تازه‌کار می‌دهد و نابودش می‌کند — «وقتی جواب داد، یعنی درست بود».
 */

const ENTRY = 18_000_000;
const plan = (over = {}) => ({ date: '2026-08-11', bias: 'up', maxLoss: 2_000_000, maxTrades: 3, note: null, ...over });
const trade = (over = {}) => ({
  id: 't', type: 'BUY', goldAmount: 1, entryPrice: ENTRY,
  takeProfit: ENTRY + 2_000_000, stopLoss: ENTRY - 1_000_000,
  exitPrice: ENTRY + 2_000_000, pnl: 2_000_000, isFomo: false, isRevenge: false,
  createdAt: new Date('2026-08-11T09:00:00Z'), closedAt: new Date('2026-08-11T10:00:00Z'),
  ...over,
});

// ══════════════════════════════════════════════
// مرز روز — نیمه‌شب تهران، نه نیمه‌شب UTC
// ══════════════════════════════════════════════

test('روز در نیمه‌شب تهران عوض می‌شود', () => {
  assert.equal(dayKey(new Date('2026-08-11T23:59:00+03:30')), '2026-08-11');
  assert.equal(dayKey(new Date('2026-08-12T00:01:00+03:30')), '2026-08-12');
});

test('ساعت ۲۲ به وقت UTC هنوز فردای تهران است، نه امروز', () => {
  // ۲۲:۰۰ UTC یعنی ۰۱:۳۰ بامداد فردا در تهران
  assert.equal(dayKey(new Date('2026-08-11T22:00:00Z')), '2026-08-12');
});

test('بازه‌ی روز دقیقاً ۲۴ ساعت است و از نیمه‌شب تهران شروع می‌شود', () => {
  const { start, end } = dayRange('2026-08-11');
  assert.equal(start.toISOString(), '2026-08-10T20:30:00.000Z');
  assert.equal(end - start, 86_400_000);
});

// ══════════════════════════════════════════════
// اعتبارسنجی پیمان
// ══════════════════════════════════════════════

test('پیمان معتبر پذیرفته می‌شود', () => {
  const res = validatePlan({ bias: 'up', maxLoss: 2_000_000, maxTrades: 3, note: '  اگر دلار نپرید  ' });
  assert.equal(res.ok, true);
  assert.equal(res.plan.note, 'اگر دلار نپرید', 'فاصله‌ی اضافی باید بریده شود');
});

test('«امروز معامله نمی‌کنم» یک گزینه‌ی معتبر است، نه نبودِ پیمان', () => {
  assert.equal(validatePlan({ bias: 'stay-out', maxLoss: 1_000_000, maxTrades: 1 }).ok, true);
  assert.ok(BIASES.some((b) => b.value === 'stay-out'));
});

test('سناریوی جعلی رد می‌شود', () => {
  for (const bad of ['moon', '', null, undefined, 123]) {
    assert.equal(validatePlan({ bias: bad, maxLoss: 1_000_000, maxTrades: 1 }).ok, false, `${bad}`);
  }
});

test('سقف زیانِ بی‌معنا رد می‌شود', () => {
  assert.equal(validatePlan({ bias: 'up', maxLoss: 0, maxTrades: 1 }).ok, false);
  assert.equal(validatePlan({ bias: 'up', maxLoss: -5_000_000, maxTrades: 1 }).ok, false);
  assert.equal(validatePlan({ bias: 'up', maxLoss: MIN_LOSS_LIMIT - 1, maxTrades: 1 }).ok, false);
  assert.equal(validatePlan({ bias: 'up', maxLoss: 'خیلی', maxTrades: 1 }).ok, false);
});

test('سقف زیانِ بزرگ‌تر از موجودی، سقف نیست', () => {
  const res = validatePlan({ bias: 'up', maxLoss: 90_000_000, maxTrades: 1 }, { rialBalance: 25_000_000 });
  assert.equal(res.ok, false);
  assert.match(res.error, /موجودی/);
});

test('تعداد ورودِ خارج از بازه رد می‌شود', () => {
  assert.equal(validatePlan({ bias: 'up', maxLoss: 1_000_000, maxTrades: 0 }).ok, false);
  assert.equal(validatePlan({ bias: 'up', maxLoss: 1_000_000, maxTrades: MAX_TRADES_CEILING + 1 }).ok, false);
});

test('یادداشت غول‌پیکر بریده می‌شود، نه اینکه خطا بدهد', () => {
  const res = validatePlan({ bias: 'up', maxLoss: 1_000_000, maxTrades: 1, note: 'ب'.repeat(500) });
  assert.equal(res.ok, true);
  assert.equal(res.plan.note.length, 160);
});

// ══════════════════════════════════════════════
// وضعیت زنده
// ══════════════════════════════════════════════

test('سود، بودجه‌ی زیان را مصرف نمی‌کند', () => {
  const s = liveStatus(plan(), { openedToday: [trade()], closedToday: [trade({ pnl: 5_000_000 })] });
  assert.equal(s.lossUsed, 0);
  assert.equal(s.lossLeft, 2_000_000);
  assert.equal(s.lossBreached, false);
});

test('زیان از بودجه کم می‌کند', () => {
  const s = liveStatus(plan(), { closedToday: [trade({ pnl: -800_000 })] });
  assert.equal(s.lossUsed, 800_000);
  assert.equal(s.lossLeft, 1_200_000);
});

test('رسیدن به سقف زیان یعنی نقض، نه فقط عبور از آن', () => {
  const s = liveStatus(plan(), { closedToday: [trade({ pnl: -2_000_000 })] });
  assert.equal(s.lossBreached, true);
});

test('🔴 سقف زیان روی بدترین نقطه‌ی روز سنجیده می‌شود، نه خالصِ آخر روز', () => {
  // اول ۳ میلیون زیان، بعد ۲٫۵ میلیون جبران. خالص ۵۰۰ هزار است ولی کاربر در
  // لحظه‌ای ۳ میلیون زیان داشته — یعنی مدت‌ها بعد از رسیدن به سقفش ادامه داده.
  const s = liveStatus(plan(), {
    closedToday: [
      trade({ pnl: -3_000_000, closedAt: new Date('2026-08-11T09:00:00Z') }),
      trade({ pnl: 2_500_000, closedAt: new Date('2026-08-11T11:00:00Z') }),
    ],
  });
  assert.equal(s.lossUsed, 3_000_000, 'بدترین نقطه، نه خالص');
  assert.equal(s.realized, -500_000, 'خالص جدا گزارش می‌شود');
  assert.equal(s.lossBreached, true);
});

test('ترتیب زمانی معاملات در محاسبه‌ی بدترین نقطه رعایت می‌شود', () => {
  // همان دو معامله، ولی این‌بار سود *اول* محقق شده: کاربر هیچ‌وقت زیر ۵۰۰ هزار نرفته
  const s = liveStatus(plan(), {
    closedToday: [
      trade({ pnl: -3_000_000, closedAt: new Date('2026-08-11T11:00:00Z') }),
      trade({ pnl: 2_500_000, closedAt: new Date('2026-08-11T09:00:00Z') }),
    ],
  });
  assert.equal(s.lossUsed, 500_000, 'سودِ زودتر، افت بعدی را جذب می‌کند');
});

test('تعداد ورود از معاملات باز شده در روز می‌آید، نه بسته شده', () => {
  const s = liveStatus(plan(), { openedToday: [trade(), trade(), trade()], closedToday: [] });
  assert.equal(s.tradesUsed, 3);
  assert.equal(s.tradesLeft, 0);
  assert.equal(s.tradesBreached, false, 'رسیدن به سقف هنوز عبور از آن نیست');
});

test('معامله‌ی خلاف سناریو شمرده می‌شود', () => {
  const s = liveStatus(plan({ bias: 'up' }), { openedToday: [trade({ type: 'BUY' }), trade({ type: 'SELL' })] });
  assert.equal(s.offBias, 1);
});

test('سناریوی بی‌جهت هیچ معامله‌ای را خلاف نمی‌شمارد', () => {
  const s = liveStatus(plan({ bias: 'neutral' }), { openedToday: [trade({ type: 'BUY' }), trade({ type: 'SELL' })] });
  assert.equal(s.offBias, 0);
});

// ══════════════════════════════════════════════
// ترمز رفتاری
// ══════════════════════════════════════════════

test('وقتی همه‌چیز در چارچوب است، ترمزی وجود ندارد', () => {
  const status = liveStatus(plan(), { openedToday: [trade()] });
  assert.deepEqual(breachesFor(plan(), status, 'BUY'), []);
});

test('سفارش خلاف سناریو، ترمز می‌خورد', () => {
  const status = liveStatus(plan({ bias: 'up' }), {});
  const reasons = breachesFor(plan({ bias: 'up' }), status, 'SELL');
  assert.equal(reasons.length, 1);
  assert.match(reasons[0], /صعودی/);
});

test('در روزِ «معامله نمی‌کنم»، هر سفارشی ترمز می‌خورد', () => {
  const p = plan({ bias: 'stay-out' });
  const status = liveStatus(p, {});
  assert.match(breachesFor(p, status, 'BUY')[0], /معامله نکنی/);
  assert.ok(breachesFor(p, status, 'SELL').length > 0);
});

test('رسیدن به سقف ورود، سفارش بعدی را ترمز می‌کند', () => {
  const p = plan({ maxTrades: 2 });
  const status = liveStatus(p, { openedToday: [trade(), trade()] });
  assert.ok(breachesFor(p, status, 'BUY').some((r) => /سقف ورود/.test(r)));
});

test('چند نقض هم‌زمان، همه گزارش می‌شوند', () => {
  const p = plan({ bias: 'up', maxTrades: 1 });
  const status = liveStatus(p, { openedToday: [trade()], closedToday: [trade({ pnl: -5_000_000 })] });
  assert.equal(breachesFor(p, status, 'SELL').length, 3);
});

test('بدون پیمان، ترمزی در کار نیست', () => {
  assert.deepEqual(breachesFor(null, {}, 'BUY'), []);
});

// ══════════════════════════════════════════════
// گزارش پایان روز
// ══════════════════════════════════════════════

test('روزِ کامل در چارچوب، «پایبند» است', () => {
  const r = reviewDay({ plan: plan(), openedToday: [trade()], closedToday: [trade()] });
  assert.equal(r.verdict, 'kept');
  assert.equal(r.kept, true);
  assert.ok(r.checks.every((c) => c.state === 'pass'));
});

test('روزِ ضررده ولی در چارچوب، باز هم «پایبند» است', () => {
  const losing = trade({ exitPrice: ENTRY - 1_000_000, pnl: -1_000_000 });
  const r = reviewDay({ plan: plan(), openedToday: [losing], closedToday: [losing] });
  assert.equal(r.kept, true, 'ضرر در چارچوب، نقض پیمان نیست');
  assert.ok(r.realized < 0);
});

test('🔴 سود نمی‌تواند نقض پیمان را بپوشاند', () => {
  // سقف زیان شکسته، سناریو نقض شده، ولی روز با سود تمام شده
  const p = plan({ bias: 'up', maxLoss: 500_000 });
  const bad = trade({ type: 'SELL', pnl: -900_000 });
  const good = trade({ type: 'SELL', pnl: 3_000_000 });
  const r = reviewDay({ plan: p, openedToday: [bad, good], closedToday: [bad, good] });

  assert.equal(r.kept, false);
  assert.equal(r.verdict, 'broken');
  assert.ok(r.realized > 0, 'روز سودده بوده');
  assert.match(r.headline, /خطرناک‌ترین/, 'باید صریحاً بگوید سود اینجا درسِ غلط است');
});

test('یک نقض یعنی «انحراف جزئی»، دو تا یعنی «خارج از برنامه»', () => {
  const one = reviewDay({ plan: plan({ maxTrades: 1 }), openedToday: [trade(), trade()], closedToday: [] });
  assert.equal(one.verdict, 'slipped');

  const two = reviewDay({ plan: plan({ bias: 'up', maxTrades: 1 }), openedToday: [trade({ type: 'SELL' }), trade({ type: 'SELL' })], closedToday: [] });
  assert.equal(two.verdict, 'broken');
});

test('روزِ «معامله نمی‌کنم» که واقعاً معامله‌ای نشده، پایبند است', () => {
  const r = reviewDay({ plan: plan({ bias: 'stay-out' }), openedToday: [], closedToday: [] });
  assert.equal(r.kept, true);
  assert.match(r.headline, /صبر/);
});

test('روزِ «معامله نمی‌کنم» که معامله شده، نقض است', () => {
  const r = reviewDay({ plan: plan({ bias: 'stay-out' }), openedToday: [trade()], closedToday: [] });
  assert.equal(r.kept, false);
});

test('گزارش، بزرگ‌ترین خطای روز را از موتور امتیاز دقت می‌گیرد', () => {
  const sloppy = trade({ stopLoss: null, takeProfit: null });
  const r = reviewDay({ plan: plan(), openedToday: [sloppy], closedToday: [sloppy] });
  assert.equal(r.biggestMistake.label, 'حد ضرر');
});

test('روزِ بدون معامله، گزارشش خراب نمی‌شود', () => {
  const r = reviewDay({ plan: plan(), openedToday: [], closedToday: [] });
  assert.equal(r.kept, true);
  assert.equal(r.accuracy, null);
  assert.equal(r.biggestMistake, null);
});

test('شکستن سقف زیان، تیتر مخصوص خودش را می‌گیرد', () => {
  const p = plan({ maxLoss: 500_000 });
  const bad = trade({ pnl: -900_000 });
  const r = reviewDay({ plan: p, openedToday: [bad], closedToday: [bad] });
  assert.match(r.headline, /سقف/);
});

// ══════════════════════════════════════════════
// زنجیره‌ی پایبندی
// ══════════════════════════════════════════════

const kept = (date) => ({ date, kept: true });
const broke = (date) => ({ date, kept: false });

test('روزهای پیاپی پایبند شمرده می‌شوند', () => {
  const reviews = [kept('2026-08-11'), kept('2026-08-10'), kept('2026-08-09')];
  assert.equal(keptStreak(reviews, '2026-08-11'), 3);
});

test('یک روز نقض، زنجیره را می‌شکند', () => {
  const reviews = [kept('2026-08-11'), broke('2026-08-10'), kept('2026-08-09')];
  assert.equal(keptStreak(reviews, '2026-08-11'), 1);
});

test('روزِ بدون پیمان زنجیره را می‌شکند — روزِ نسنجیده، روزِ پایبند نیست', () => {
  const reviews = [kept('2026-08-11'), kept('2026-08-09')];
  assert.equal(keptStreak(reviews, '2026-08-11'), 1, 'دهم پیمانی نداشته');
});

test('نبودِ پیمانِ امروز زنجیره را نمی‌شکند — شاید کاربر هنوز صبح باشد', () => {
  const reviews = [kept('2026-08-10'), kept('2026-08-09')];
  assert.equal(keptStreak(reviews, '2026-08-11'), 2);
});

test('نقضِ امروز، زنجیره را همان امروز صفر می‌کند', () => {
  const reviews = [broke('2026-08-11'), kept('2026-08-10')];
  assert.equal(keptStreak(reviews, '2026-08-11'), 0);
});

test('بدون هیچ سابقه‌ای، زنجیره صفر است', () => {
  assert.equal(keptStreak([], '2026-08-11'), 0);
});
