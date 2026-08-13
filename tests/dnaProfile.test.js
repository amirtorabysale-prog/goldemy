import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildDnaProfile, styleVector, monthKey, monthRange, previousMonth, MIN_TRADES_FOR_DNA,
} from '../server/services/dnaProfile.js';

/**
 * DNA اینجا تیپ شخصیتی نیست، مجموعه‌ای از عدد است که می‌تواند بهتر یا بدتر شود.
 *
 * مهم‌ترین ادعایی که این تست‌ها نگه می‌دارند: هیچ‌کدام از سه نمره به سود
 * وابسته نیست. اگر این بشکند، DNA به شانس نمره می‌دهد و همان چیزی می‌شود که
 * نباید — یک آینه‌ی تحریف‌شده که به کاربر می‌گوید بی‌انضباطیِ خوش‌شانس، مهارت است.
 */

const E = 18_000_000;
const BALANCE = 25_000_000;
let seq = 0;

const trade = (over = {}) => {
  seq += 1;
  const open = new Date(2026, 7, (seq % 27) + 1, 9, 0, 0);
  return {
    id: `t${seq}`, type: 'BUY', goldAmount: 0.05, entryPrice: E,
    takeProfit: E + 2_000_000, stopLoss: E - 1_000_000, exitPrice: E + 2_000_000,
    pnl: 100_000, isFomo: false, isRevenge: false,
    createdAt: open, closedAt: new Date(open.getTime() + 30 * 60_000),
    ...over,
  };
};
const many = (n, over = {}) => Array.from({ length: n }, () => trade(over));
const profile = (trades, opts = {}) => buildDnaProfile({ trades, initialBalance: BALANCE, ...opts });

// ══════════════════════════════════════════════
// آستانه‌ی داده
// ══════════════════════════════════════════════

test('زیر آستانه، DNA ادعایی نمی‌کند و می‌گوید چند معامله مانده', () => {
  const p = profile(many(MIN_TRADES_FOR_DNA - 3));
  assert.equal(p.ready, false);
  assert.equal(p.needed, 3);
  assert.equal(p.scores, undefined, 'نباید نمره‌ی بی‌پشتوانه بسازد');
});

test('حساب خالی چیزی را نمی‌شکند', () => {
  const p = profile([]);
  assert.equal(p.ready, false);
  assert.equal(p.needed, MIN_TRADES_FOR_DNA);
});

// ══════════════════════════════════════════════
// 🔴 سود روی هیچ نمره‌ای اثر ندارد
// ══════════════════════════════════════════════

test('🔴 دو دوره با فرآیند یکسان و سود متفاوت، نمره‌های یکسان می‌گیرند', () => {
  const winners = profile(many(25, { pnl: 5_000_000, exitPrice: E + 2_000_000 }));
  const losers = profile(many(25, { pnl: -1_000_000, exitPrice: E - 1_000_000 }));

  assert.equal(winners.scores.execution, losers.scores.execution);
  assert.equal(winners.scores.discipline, losers.scores.discipline);
  assert.equal(winners.scores.risk, losers.scores.risk);
});

test('دوره‌ی پرسود ولی بی‌انضباط، نمره‌ی پایین می‌گیرد', () => {
  const p = profile(many(25, {
    pnl: 9_000_000, exitPrice: E + 9_000_000,
    stopLoss: null, takeProfit: null, isFomo: true, isRevenge: true,
  }));
  assert.ok(p.scores.execution < 30, `${p.scores.execution}`);
  assert.ok(p.scores.discipline < 30, `${p.scores.discipline}`);
});

// ══════════════════════════════════════════════
// سبک واقعی، از مدت نگه‌داری
// ══════════════════════════════════════════════

test('معاملات کوتاه، سبک را اسکالپ نشان می‌دهند', () => {
  const quick = many(25, {}).map((t) => ({ ...t, closedAt: new Date(t.createdAt.getTime() + 5 * 60_000) }));
  const s = styleVector(quick);
  assert.equal(s.dominant, 'scalp');
  assert.equal(s.scalp, 100);
});

test('معاملات چندروزه، سبک را چندروزه نشان می‌دهند', () => {
  const slow = many(25, {}).map((t) => ({ ...t, closedAt: new Date(t.createdAt.getTime() + 3 * 86_400_000) }));
  assert.equal(styleVector(slow).dominant, 'swing');
});

test('وزن سبک‌ها جمعاً ۱۰۰ است', () => {
  const mixed = [
    ...many(10, {}).map((t) => ({ ...t, closedAt: new Date(t.createdAt.getTime() + 5 * 60_000) })),
    ...many(10, {}).map((t) => ({ ...t, closedAt: new Date(t.createdAt.getTime() + 2 * 3600_000) })),
    ...many(5, {}).map((t) => ({ ...t, closedAt: new Date(t.createdAt.getTime() + 2 * 86_400_000) })),
  ];
  const s = styleVector(mixed);
  assert.equal(s.scalp + s.intraday + s.swing, 100);
  assert.equal(s.dominant, 'scalp');
});

test('سبک بدون داده، ادعایی نمی‌کند', () => {
  const s = styleVector([]);
  assert.equal(s.dominant, null);
  assert.equal(s.label, null);
});

// ══════════════════════════════════════════════
// نمره‌ی ریسک — جهتش با بقیه یکی است: بالاتر یعنی بهتر
// ══════════════════════════════════════════════

test('پوزیشن کوچک نسبت به سرمایه، نمره‌ی ریسک بالا می‌گیرد', () => {
  const p = profile(many(25, { goldAmount: 0.05 }));  // حدود ۳٫۶٪ سرمایه
  assert.ok(p.scores.risk >= 90, `${p.scores.risk}`);
});

test('پوزیشن بزرگ نسبت به سرمایه، نمره‌ی ریسک را پایین می‌آورد', () => {
  const small = profile(many(25, { goldAmount: 0.05 }));
  const big = profile(many(25, { goldAmount: 0.6 }));  // حدود ۴۳٪ سرمایه
  assert.ok(big.scores.risk < small.scores.risk, `${big.scores.risk} باید کمتر از ${small.scores.risk} باشد`);
});

test('بزرگ کردن حجم بعد از ضرر، نمره‌ی ریسک را جریمه می‌کند', () => {
  const steady = [];
  const martingale = [];
  for (let i = 0; i < 13; i++) {
    const t0 = new Date(2026, 7, 1, i, 0, 0);
    const t1 = new Date(2026, 7, 1, i, 30, 0);
    steady.push(trade({ pnl: -300_000, goldAmount: 0.05, exitPrice: E - 1_000_000, createdAt: t0, closedAt: new Date(t0.getTime() + 6e5) }));
    steady.push(trade({ pnl: 300_000, goldAmount: 0.05, createdAt: t1, closedAt: new Date(t1.getTime() + 6e5) }));
    martingale.push(trade({ pnl: -300_000, goldAmount: 0.05, exitPrice: E - 1_000_000, createdAt: t0, closedAt: new Date(t0.getTime() + 6e5) }));
    martingale.push(trade({ pnl: 300_000, goldAmount: 0.12, createdAt: t1, closedAt: new Date(t1.getTime() + 6e5) }));
  }
  assert.ok(profile(martingale).scores.risk < profile(steady).scores.risk);
});

// ══════════════════════════════════════════════
// نقاط قوت و نشت — هیچ‌کدام بی‌عدد نیست
// ══════════════════════════════════════════════

test('نبودِ حد ضرر به‌عنوان نشت سرمایه گزارش می‌شود، با درصدش', () => {
  const p = profile(many(25, { stopLoss: null }));
  const leak = p.leaks.find((l) => l.id === 'stop');
  assert.ok(leak);
  assert.match(leak.text, /100٪/);
});

test('استفاده‌ی مداوم از حد ضرر، نقطه‌ی قوت شمرده می‌شود', () => {
  const p = profile(many(25));
  assert.ok(p.strengths.some((s) => s.id === 'stop'));
  assert.ok(!p.leaks.some((l) => l.id === 'stop'));
});

test('برای دوره‌ی بی‌نقص، نشت و قانون تراشیده نمی‌شود', () => {
  const p = profile(many(25));
  assert.equal(p.leaks.length, 0);
  assert.equal(p.rules.length, 0);
  assert.equal(p.challenge, null);
  assert.match(p.narrative, /نشت مشخصی/);
});

test('هر نشت، قانون خودش را می‌سازد — نه نصیحت عمومی', () => {
  const p = profile(many(25, { stopLoss: null, isRevenge: true }));
  assert.ok(p.rules.length > 0);
  assert.ok(p.rules.some((r) => r.includes('حد ضرر')));
  assert.ok(p.challenge, 'چالش هفت‌روزه باید از مهم‌ترین نشت بیاید');
});

test('حداکثر سه نقطه قوت و سه نشت گزارش می‌شود', () => {
  const p = profile(many(25, { stopLoss: null, takeProfit: null, isFomo: true, isRevenge: true }));
  assert.ok(p.strengths.length <= 3);
  assert.ok(p.leaks.length <= 3);
});

// ══════════════════════════════════════════════
// انضباط از پیمان روزانه هم می‌آید
// ══════════════════════════════════════════════

test('روزهای پایبند، نمره‌ی انضباط را بالا می‌برند', () => {
  const trades = many(25);
  const allKept = profile(trades, { reviews: Array.from({ length: 10 }, () => ({ kept: true })) });
  const noneKept = profile(trades, { reviews: Array.from({ length: 10 }, () => ({ kept: false })) });
  assert.ok(allKept.scores.discipline > noneKept.scores.discipline);
});

test('بدون پیمان، انضباط فقط از حد ضرر حساب می‌شود', () => {
  const p = profile(many(25));
  assert.equal(p.scores.discipline, 100, 'همه‌ی معاملات حد ضرر دارند');
});

// ══════════════════════════════════════════════
// پویایی: مقایسه با دوره‌ی قبل
// ══════════════════════════════════════════════

test('تغییر نسبت به دوره‌ی قبل گزارش می‌شود', () => {
  const worse = profile(many(25, { stopLoss: null }));
  const better = profile(many(25), { previous: worse });
  assert.ok(better.delta.discipline > 0, `${better.delta.discipline}`);
  assert.match(better.narrative, /بالا رفت/);
});

test('افت نمره هم صریح گفته می‌شود', () => {
  const good = profile(many(25));
  const bad = profile(many(25, { stopLoss: null }), { previous: good });
  assert.ok(bad.delta.discipline < 0);
  assert.match(bad.narrative, /افت کرد/);
});

test('بدون دوره‌ی قبل، مقایسه‌ای ادعا نمی‌شود', () => {
  assert.equal(profile(many(25)).delta, null);
});

test('دوره‌ی قبلِ ناکافی، مقایسه نمی‌سازد', () => {
  const thin = profile(many(5));
  assert.equal(profile(many(25), { previous: thin }).delta, null);
});

test('عنوان سبک، سبک واقعی و ویژگی رفتاری را کنار هم می‌گذارد', () => {
  const p = profile(many(25));
  assert.ok(p.styleTitle);
  assert.match(p.styleTitle, /نوسان‌گیری روزانه|اسکالپ|چندروزه/);
});

test('میزان پوشش داده با نمونه و اطلاعات کامل بیشتر می‌شود و از ۹۵ بالاتر نمی‌رود', () => {
  const minimum = profile(many(MIN_TRADES_FOR_DNA, { stopLoss: null, takeProfit: null }));
  const rich = profile(many(MIN_TRADES_FOR_DNA * 3));
  assert.ok(minimum.confidence < rich.confidence);
  assert.equal(rich.confidence, 95);
});

// ══════════════════════════════════════════════
// مرزهای ماه — به وقت تهران
// ══════════════════════════════════════════════

test('کلید ماه از وقت تهران می‌آید، نه UTC', () => {
  // ۲۲:۰۰ UTC آخرین روز ماه = ۰۱:۳۰ بامدادِ ماه بعد در تهران
  assert.equal(monthKey(new Date('2026-07-31T22:00:00Z')), '2026-08');
  assert.equal(monthKey(new Date('2026-07-31T18:00:00Z')), '2026-07');
});

test('بازه‌ی ماه از نیمه‌شب تهران تا نیمه‌شب تهران است', () => {
  const { start, end } = monthRange('2026-08');
  assert.equal(start.toISOString(), '2026-07-31T20:30:00.000Z');
  assert.equal(end.toISOString(), '2026-08-31T20:30:00.000Z');
});

test('ماه قبل درست حساب می‌شود، حتی سر سال', () => {
  assert.equal(previousMonth('2026-08'), '2026-07');
  assert.equal(previousMonth('2026-01'), '2025-12');
});
