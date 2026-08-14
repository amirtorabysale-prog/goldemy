import test from 'node:test';
import assert from 'node:assert/strict';

import {
  scoreAttempt, disciplineScore, riskScore, outcomeScore,
  isFomoEntry, isRevengeEntry, actualRiskOf, exceedsRiskCap, FLAGS, WEIGHTS,
} from '../server/services/scenarioScore.js';

/**
 * نمره‌دهی میدان تصمیم.
 *
 * 🔴 مهم‌ترین تست این فایل آن است که ثابت می‌کند «فرآیند بر نتیجه مقدم است»:
 * کاربرِ بی‌انضباطِ خوش‌شانس نباید از کاربرِ منضبطِ بدشانس نمره‌ی بالاتری بگیرد.
 */

const BAL = 25_000_000;

const plan = (over = {}) => ({ bias: 'up', maxRiskPercent: 1, maxTrades: 2, note: '', ...over });

const trade = (over = {}) => ({
  id: 't1', type: 'buy', openCursor: 5, closeCursor: 10,
  pnl: 0, entryPrice: 1000, goldAmount: 100, stopLoss: 900, margin: 1_000_000, ...over,
});

test('ریسک واقعی خرید و فروش از فاصله ورود تا حد ضرر محاسبه می‌شود', () => {
  assert.deepEqual(actualRiskOf(trade(), 1_000_000), { amount: 10_000, percent: 1 });
  assert.deepEqual(actualRiskOf(trade({ type: 'sell', stopLoss: 1100 }), 1_000_000), { amount: 10_000, percent: 1 });
});

test('بدون حد ضرر، ریسک قابل محاسبه نیست', () => {
  assert.deepEqual(actualRiskOf(trade({ stopLoss: null }), BAL), { amount: null, percent: null });
});

test('اهرم فقط از راه افزایش حجم روی ریسک واقعی اثر می‌گذارد', () => {
  assert.equal(exceedsRiskCap(trade({ goldAmount: 300 }), 1, 1_000_000), true);
  assert.equal(exceedsRiskCap(trade({ goldAmount: 100 }), 1, 1_000_000), false);
});

/** کندل‌های آرام با یک کندل بزرگ در ایندکس مشخص. */
function candles(n, bigAt = -1) {
  return Array.from({ length: n }, (_, i) => {
    const big = i === bigAt;
    const open = 4000 + i;
    const close = big ? open + 200 : open + 2;
    return { time: i, open, close, high: Math.max(open, close) + 1, low: Math.min(open, close) - 1 };
  });
}

// ══════════════════════════════════════════════
// 🔴 فرآیند بر نتیجه مقدم است
// ══════════════════════════════════════════════

test('🔴 معامله‌گرِ منضبطِ زیان‌ده از بی‌انضباطِ سودده نمره‌ی بالاتری می‌گیرد', () => {
  const disciplined = scoreAttempt({
    plan: plan(),
    trades: [trade({ pnl: -200_000 })],
    candles: candles(30),
    startBalance: BAL,
    pnl: -200_000,
  });

  const reckless = scoreAttempt({
    plan: plan(),
    // پنج ورود در حالی که برنامه دو تا گفته بود، هیچ‌کدام هم بدون حد ضرر
    trades: Array.from({ length: 5 }, (_, i) =>
      trade({ id: `t${i}`, openCursor: 5 + i, closeCursor: 6 + i, stopLoss: null, pnl: 40_000 })),
    candles: candles(30),
    startBalance: BAL,
    pnl: 200_000,
  });

  assert.ok(disciplined.score > reckless.score,
    `منضبط ${disciplined.score} باید بالاتر از بی‌انضباط ${reckless.score} باشد`);
  assert.ok(reckless.flags.includes(FLAGS.OVERTRADING));
  assert.ok(reckless.flags.includes(FLAGS.NO_STOP));
});

test('وزن‌های پیش‌فرض روی هم صد می‌شوند و نتیجه کمترین سهم را دارد', () => {
  const sum = WEIGHTS.skill + WEIGHTS.discipline + WEIGHTS.risk + WEIGHTS.outcome;
  assert.equal(sum, 100);
  assert.ok(WEIGHTS.outcome < WEIGHTS.discipline && WEIGHTS.outcome < WEIGHTS.risk);
});

// ══════════════════════════════════════════════
// پایبندی به برنامه
// ══════════════════════════════════════════════

test('معامله در خلاف جهت برنامه علامت می‌خورد', () => {
  const r = scoreAttempt({
    plan: plan({ bias: 'up' }), trades: [trade({ type: 'sell' })],
    candles: candles(30), startBalance: BAL, pnl: 0,
  });
  assert.ok(r.flags.includes(FLAGS.AGAINST_PLAN));
  assert.ok(r.breakdown.discipline < 100);
});

test('🔴 «بیرون ماندن» وقتی برنامه همین بوده، نمره‌ی کامل می‌گیرد', () => {
  // بی‌عملی نباید مثل بی‌برنامگی جریمه شود — تصمیمِ نکردن هم یک تصمیم است
  const r = scoreAttempt({
    plan: plan({ bias: 'stay-out', maxTrades: 0 }), trades: [],
    candles: candles(30), startBalance: BAL, pnl: 0,
  });
  assert.equal(r.breakdown.discipline, 100);
  assert.equal(r.breakdown.risk, 100);
  assert.ok(r.flags.includes(FLAGS.STAYED_OUT));
});

test('برنامه‌ی «بیرون ماندن» ولی معامله کردن، نقض برنامه است', () => {
  const r = scoreAttempt({
    plan: plan({ bias: 'stay-out', maxTrades: 0 }), trades: [trade()],
    candles: candles(30), startBalance: BAL, pnl: 500_000,
  });
  assert.ok(r.flags.includes(FLAGS.AGAINST_PLAN));
  assert.ok(r.flags.includes(FLAGS.OVERTRADING));
});

test('هر ورود اضافه نمره‌ی انضباط را کم می‌کند، ولی سقف جریمه دارد', () => {
  const two = disciplineScore({ plan: plan({ maxTrades: 1 }), trades: [1, 2], flags: [] });
  const ten = disciplineScore({ plan: plan({ maxTrades: 1 }), trades: Array(10).fill(1), flags: [] });
  assert.ok(two > ten);
  assert.ok(ten >= 70, 'یک اشتباه نباید کل نمره را صفر کند');
});

// ══════════════════════════════════════════════
// ریسک
// ══════════════════════════════════════════════

test('نمره‌ی ریسک از نسبت معامله‌های دارای حد ضرر می‌آید', () => {
  assert.equal(riskScore({ plan: plan(), trades: [trade(), trade({ id: 't2' })], flags: [] }), 100);
  assert.equal(riskScore({ plan: plan(), trades: [trade(), trade({ id: 't2', stopLoss: null })], flags: [] }), 50);
});

test('حجم بیشتر از سقف ریسکِ خودِ کاربر علامت می‌خورد', () => {
  const r = scoreAttempt({
    plan: plan({ maxRiskPercent: 1 }),          // سقف = ۲۵۰ هزار
    trades: [trade({ goldAmount: 3_000 })],
    candles: candles(30), startBalance: BAL, pnl: 0,
  });
  assert.ok(r.flags.includes(FLAGS.OVERSIZED));
});

test('حجم دقیقاً روی سقف، تخلف نیست', () => {
  const r = scoreAttempt({
    plan: plan({ maxRiskPercent: 1 }),          // سقف زیان = ۲۵۰ هزار
    trades: [trade({ goldAmount: 2_500 })],
    candles: candles(30), startBalance: BAL, pnl: 0,
  });
  assert.ok(!r.flags.includes(FLAGS.OVERSIZED));
});

// ══════════════════════════════════════════════
// نتیجه
// ══════════════════════════════════════════════

test('🔴 صفرِ سود و زیان یعنی پنجاه، نه صفر', () => {
  // معامله‌نکردن یا سربه‌سر شدن شکست نیست
  assert.equal(outcomeScore({ pnl: 0, startBalance: BAL }), 50);
});

test('سود و زیان نمره را بالا و پایین می‌برد ولی در بازه می‌ماند', () => {
  assert.ok(outcomeScore({ pnl: BAL * 0.02, startBalance: BAL }) > 50);
  assert.ok(outcomeScore({ pnl: -BAL * 0.02, startBalance: BAL }) < 50);
  assert.equal(outcomeScore({ pnl: BAL * 10, startBalance: BAL }), 100, 'سقف بسته است');
  assert.equal(outcomeScore({ pnl: -BAL * 10, startBalance: BAL }), 0);
});

// ══════════════════════════════════════════════
// تشخیص رفتار
// ══════════════════════════════════════════════

test('🔴 ورود درست بعد از کندل بزرگِ هم‌جهت، FOMO است', () => {
  const c = candles(30, 14);
  assert.equal(isFomoEntry(c, 15, 'buy'), true);
});

test('ورود خلافِ جهتِ کندل بزرگ، FOMO نیست', () => {
  const c = candles(30, 14);
  assert.equal(isFomoEntry(c, 15, 'sell'), false, 'این برعکسِ جا ماندن است');
});

test('ورود در بازار آرام FOMO نیست', () => {
  assert.equal(isFomoEntry(candles(30), 15, 'buy'), false);
});

test('ورود در کندل‌های اول، به‌خاطر نبودِ سابقه FOMO حساب نمی‌شود', () => {
  const c = candles(30, 0);
  assert.equal(isFomoEntry(c, 1, 'buy'), false, 'بدون تاریخچه نمی‌شود «بزرگ» را تعریف کرد');
});

test('🔴 ورود بلافاصله پس از یک ضرر، انتقامی است', () => {
  const loser = trade({ id: 'a', closeCursor: 10, pnl: -100_000 });
  const next = trade({ id: 'b', openCursor: 11 });
  assert.equal(isRevengeEntry([loser, next], next), true);
});

test('ورود مدت‌ها پس از ضرر، انتقامی نیست', () => {
  const loser = trade({ id: 'a', closeCursor: 10, pnl: -100_000 });
  const next = trade({ id: 'b', openCursor: 40 });
  assert.equal(isRevengeEntry([loser, next], next), false);
});

test('ورود پس از یک معامله‌ی سودده انتقامی نیست', () => {
  const winner = trade({ id: 'a', closeCursor: 10, pnl: 100_000 });
  const next = trade({ id: 'b', openCursor: 11 });
  assert.equal(isRevengeEntry([winner, next], next), false);
});

// ══════════════════════════════════════════════
// خروجی
// ══════════════════════════════════════════════

test('تفکیک نمره برمی‌گردد، نه فقط یک عدد', () => {
  const r = scoreAttempt({ plan: plan(), trades: [trade()], candles: candles(30), startBalance: BAL, pnl: 0 });
  assert.ok(Number.isInteger(r.score));
  assert.ok(r.score >= 0 && r.score <= 100);
  for (const key of ['discipline', 'risk', 'outcome', 'weights', 'tradeCount', 'pnl']) {
    assert.ok(key in r.breakdown, `${key} باید در تفکیک باشد`);
  }
});

test('هر نشانه‌ی رفتاری متن قابل‌فهم فارسی دارد', () => {
  const r = scoreAttempt({
    plan: plan({ maxTrades: 0 }), trades: [trade({ stopLoss: null })],
    candles: candles(30), startBalance: BAL, pnl: 0,
  });
  assert.ok(r.notes.length > 0);
  for (const n of r.notes) {
    assert.ok(n.text.length > 10, `متن ${n.flag} باید توضیح باشد نه شناسه`);
    assert.ok(!/^[a-z-]+$/.test(n.text));
  }
});

test('تلاش بدون هیچ معامله‌ای نمی‌شکند', () => {
  const r = scoreAttempt({ plan: plan(), trades: [], candles: candles(30), startBalance: BAL, pnl: 0 });
  assert.ok(Number.isInteger(r.score));
  assert.equal(r.breakdown.tradeCount, 0);
});
