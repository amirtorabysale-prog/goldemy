import test from 'node:test';
import assert from 'node:assert/strict';

import { scoreTrade, summarizeAccuracy, riskRewardRatio, FACTOR_WEIGHTS, gradeFor } from '../server/services/accuracy.js';
import { weekStartOf, weekKey, reportableWeek, buildWeeklyReport } from '../server/services/weeklyReport.js';

/**
 * قلب این تست‌ها یک ادعاست: امتیاز دقت به سود کاری ندارد.
 *
 * اگر این بشکند، سایت به شانس پاداش می‌دهد — یعنی دقیقاً همان رفتاری را تقویت
 * می‌کند که کل محصول برای ترک کردنش ساخته شده.
 */

const ENTRY = 18_000_000;

/** معامله‌ی بی‌نقص: حد ضرر، هدف با نسبت ۲، ورود آرام، تسویه سر هدف. */
const perfect = (over = {}) => ({
  id: 't1', type: 'BUY', goldAmount: 1, entryPrice: ENTRY,
  takeProfit: ENTRY + 2_000_000, stopLoss: ENTRY - 1_000_000,
  exitPrice: ENTRY + 2_000_000, pnl: 2_000_000,
  isFomo: false, isRevenge: false,
  closedAt: new Date('2026-08-03T10:00:00Z'), createdAt: new Date('2026-08-03T09:00:00Z'),
  ...over,
});

// ══════════════════════════════════════════════
// سود امتیاز نمی‌آورد
// ══════════════════════════════════════════════

test('معامله‌ی بی‌نقص امتیاز کامل می‌گیرد', () => {
  assert.equal(scoreTrade(perfect()).score, 100);
});

test('همان معامله اگر به حد ضرر می‌خورد، باز هم امتیاز بالایی دارد', () => {
  // ضرر کرده، ولی همه‌ی کارها را درست انجام داده
  const losing = perfect({ exitPrice: ENTRY - 1_000_000, pnl: -1_000_000 });
  assert.equal(scoreTrade(losing).score, 100, 'ضرر نباید امتیاز را کم کند');
});

test('معامله‌ی پرسودِ بی‌انضباط، امتیاز پایینی می‌گیرد', () => {
  const lucky = perfect({
    takeProfit: null, stopLoss: null, exitPrice: ENTRY + 9_000_000, pnl: 9_000_000,
    isFomo: true, isRevenge: true,
  });
  const result = scoreTrade(lucky);
  assert.equal(result.score, 0, 'سود زیاد نباید امتیاز بخرد');
  assert.equal(result.grade, 'ضعیف');
});

test('دو معامله با فرآیند یکسان و نتیجه‌ی متفاوت، امتیاز یکسان دارند', () => {
  const win = perfect({ exitPrice: ENTRY + 2_000_000, pnl: 2_000_000 });
  const loss = perfect({ exitPrice: ENTRY - 1_000_000, pnl: -1_000_000 });
  assert.equal(scoreTrade(win).score, scoreTrade(loss).score);
});

// ══════════════════════════════════════════════
// عوامل
// ══════════════════════════════════════════════

test('نداشتن حد ضرر، سنگین‌ترین جریمه است', () => {
  const noStop = perfect({ stopLoss: null });
  const result = scoreTrade(noStop);
  const factor = result.factors.find((f) => f.key === 'stopLoss');
  assert.equal(factor.earned, 0);
  assert.equal(factor.max, FACTOR_WEIGHTS.stopLoss);
  assert.ok(FACTOR_WEIGHTS.stopLoss >= Math.max(...Object.values(FACTOR_WEIGHTS)));
});

test('جمع وزن عوامل دقیقاً ۱۰۰ است', () => {
  assert.equal(Object.values(FACTOR_WEIGHTS).reduce((a, b) => a + b, 0), 100);
});

test('نسبت ریسک به ریوارد پلکانی امتیاز می‌گیرد، نه صفر و صد', () => {
  const rr1 = scoreTrade(perfect({ takeProfit: ENTRY + 1_000_000 })); // نسبت ۱
  const rr15 = scoreTrade(perfect({ takeProfit: ENTRY + 1_500_000 })); // نسبت ۱٫۵
  const rr2 = scoreTrade(perfect({ takeProfit: ENTRY + 2_000_000 })); // نسبت ۲
  const get = (r) => r.factors.find((f) => f.key === 'riskReward').earned;
  assert.ok(get(rr1) < get(rr15), `${get(rr1)} باید کمتر از ${get(rr15)} باشد`);
  assert.ok(get(rr15) < get(rr2));
  assert.equal(get(rr2), FACTOR_WEIGHTS.riskReward);
});

test('نسبت بهتر از ۲ امتیاز بیشتر از سقف نمی‌گیرد', () => {
  const huge = scoreTrade(perfect({ takeProfit: ENTRY + 10_000_000 }));
  assert.equal(huge.factors.find((f) => f.key === 'riskReward').earned, FACTOR_WEIGHTS.riskReward);
});

test('نسبت ریسک به ریوارد برای فروش هم درست حساب می‌شود', () => {
  const rr = riskRewardRatio({ type: 'SELL', entryPrice: ENTRY, takeProfit: ENTRY - 2_000_000, stopLoss: ENTRY + 1_000_000 });
  assert.ok(Math.abs(rr - 2) < 0.001, `${rr}`);
});

test('سطوح وارونه، نسبت نامعتبر می‌سازند نه عدد منفی', () => {
  assert.equal(riskRewardRatio({ type: 'BUY', entryPrice: ENTRY, takeProfit: ENTRY - 1, stopLoss: ENTRY - 2 }), null);
  assert.equal(riskRewardRatio({ type: 'BUY', entryPrice: ENTRY, takeProfit: null, stopLoss: ENTRY - 1 }), null);
});

test('ورود در اوج روز، امتیاز نقطه‌ی ورود را صفر می‌کند', () => {
  const fomo = scoreTrade(perfect({ isFomo: true }));
  assert.equal(fomo.factors.find((f) => f.key === 'entryTiming').earned, 0);
  assert.equal(fomo.score, 100 - FACTOR_WEIGHTS.entryTiming);
});

test('معامله‌ی انتقامی، امتیاز کنترل احساس را صفر می‌کند', () => {
  const revenge = scoreTrade(perfect({ isRevenge: true }));
  assert.equal(revenge.factors.find((f) => f.key === 'emotion').earned, 0);
});

// ══════════════════════════════════════════════
// پایبندی به برنامه: زود بستنِ سود بد است، زود بستنِ ضرر نه
// ══════════════════════════════════════════════

test('صبر تا هدف، امتیاز کامل پایبندی می‌گیرد', () => {
  assert.equal(scoreTrade(perfect()).factors.find((f) => f.key === 'discipline').earned, FACTOR_WEIGHTS.discipline);
});

test('بستن سود قبل از هدف، امتیاز پایبندی را می‌سوزاند', () => {
  const early = perfect({ exitPrice: ENTRY + 400_000, pnl: 400_000 });
  const factor = scoreTrade(early).factors.find((f) => f.key === 'discipline');
  assert.equal(factor.earned, 0);
  assert.match(factor.verdict, /سود/);
});

test('خروج زودتر از حد ضرر جریمه ندارد — کم کردن ریسک اشتباه نیست', () => {
  const cutEarly = perfect({ exitPrice: ENTRY - 300_000, pnl: -300_000 });
  assert.equal(scoreTrade(cutEarly).factors.find((f) => f.key === 'discipline').earned, FACTOR_WEIGHTS.discipline);
});

test('وقتی هیچ سطحی تعیین نشده، برنامه‌ای هم نبوده که پایش بماند', () => {
  const noPlan = perfect({ takeProfit: null, stopLoss: null, exitPrice: ENTRY + 100, pnl: 100 });
  assert.equal(scoreTrade(noPlan).factors.find((f) => f.key === 'discipline').earned, 0);
});

test('تسویه سر حد ضرر هم پایبندی حساب می‌شود', () => {
  const stopped = perfect({ exitPrice: ENTRY - 1_000_000, pnl: -1_000_000 });
  assert.equal(scoreTrade(stopped).factors.find((f) => f.key === 'discipline').earned, FACTOR_WEIGHTS.discipline);
});

// ══════════════════════════════════════════════
// بزرگ‌ترین اشتباه و درجه‌بندی
// ══════════════════════════════════════════════

test('بزرگ‌ترین اشتباه، عاملی است که بیشترین امتیاز را سوزانده', () => {
  const bad = perfect({ stopLoss: null, isFomo: true });
  // نبودِ حد ضرر ۳۰ می‌سوزاند، ورودِ بد ۲۰ — و نبودِ حد ضرر ریسک/ریوارد را هم می‌برد
  assert.equal(scoreTrade(bad).biggestMistake.key, 'stopLoss');
});

test('معامله‌ی بی‌نقص بزرگ‌ترین اشتباه ندارد', () => {
  assert.equal(scoreTrade(perfect()).biggestMistake, null);
});

test('درجه‌بندی با امتیاز هم‌خوان است', () => {
  assert.equal(gradeFor(100).label, 'عالی');
  assert.equal(gradeFor(85).label, 'عالی');
  assert.equal(gradeFor(84).label, 'خوب');
  assert.equal(gradeFor(70).label, 'خوب');
  assert.equal(gradeFor(50).label, 'قابل قبول');
  assert.equal(gradeFor(0).label, 'ضعیف');
});

test('امتیاز هیچ‌وقت بیرون از بازه‌ی ۰ تا ۱۰۰ نمی‌افتد', () => {
  const cases = [
    perfect(), perfect({ stopLoss: null, takeProfit: null, isFomo: true, isRevenge: true }),
    perfect({ takeProfit: ENTRY + 99_000_000 }), perfect({ pnl: null, exitPrice: null }),
  ];
  for (const c of cases) {
    const { score } = scoreTrade(c);
    assert.ok(score >= 0 && score <= 100, `${score}`);
  }
});

// ══════════════════════════════════════════════
// خلاصه‌ی دوره
// ══════════════════════════════════════════════

test('میانگین روی معاملات حساب می‌شود', () => {
  const s = summarizeAccuracy([perfect(), perfect({ isFomo: true })]);
  assert.equal(s.count, 2);
  assert.equal(s.average, Math.round((100 + 80) / 2));
});

test('ضعیف‌ترین عاملِ دوره، همانی است که بیشترین بار تکرار شده', () => {
  const s = summarizeAccuracy([
    perfect({ stopLoss: null }), perfect({ stopLoss: null }), perfect({ isRevenge: true }),
  ]);
  assert.equal(s.weakestFactor.key, 'stopLoss');
  assert.equal(s.weakestFactor.misses, 2);
});

test('دوره‌ی بی‌نقص ضعیف‌ترین عامل ندارد', () => {
  assert.equal(summarizeAccuracy([perfect(), perfect()]).weakestFactor, null);
});

test('خلاصه‌ی خالی چیزی را نمی‌شکند', () => {
  const s = summarizeAccuracy([]);
  assert.equal(s.count, 0);
  assert.equal(s.average, null);
  assert.equal(s.best, null);
});

// ══════════════════════════════════════════════
// مرزهای هفته — شنبه، به وقت تهران
// ══════════════════════════════════════════════

test('هفته از شنبه شروع می‌شود، نه یکشنبه یا دوشنبه', () => {
  // ۸ آگوست ۲۰۲۶ شنبه است
  const saturday = new Date('2026-08-08T12:00:00+03:30');
  assert.equal(weekKey(saturday), weekKey(new Date('2026-08-12T23:00:00+03:30')), 'چهارشنبه باید در همان هفته باشد');
  assert.notEqual(weekKey(saturday), weekKey(new Date('2026-08-07T12:00:00+03:30')), 'جمعه‌ی قبل هفته‌ی دیگری است');
});

test('یک لحظه بعد از نیمه‌شب جمعه، هفته عوض می‌شود', () => {
  const beforeMidnight = new Date('2026-08-07T23:59:00+03:30');
  const afterMidnight = new Date('2026-08-08T00:01:00+03:30');
  assert.notEqual(weekKey(beforeMidnight), weekKey(afterMidnight));
});

test('شروع هفته دقیقاً نیمه‌شب تهران است', () => {
  const start = weekStartOf(new Date('2026-08-11T15:00:00+03:30'));
  assert.equal(start.toISOString(), '2026-08-07T20:30:00.000Z', 'یعنی ۰۰:۰۰ شنبه به وقت تهران');
});

test('گزارش همیشه هفته‌ی تمام‌شده است، نه هفته‌ی جاری', () => {
  const now = new Date('2026-08-11T15:00:00+03:30'); // سه‌شنبه
  const { start, end } = reportableWeek(now);
  assert.ok(end <= now, 'هفته‌ی گزارش باید تمام شده باشد');
  assert.equal(Math.round((end - start) / 86_400_000), 7);
});

// ══════════════════════════════════════════════
// گزارش هفتگی
// ══════════════════════════════════════════════

const weekArgs = (trades, previousTrades = []) => ({
  weekKey: '2026-08-01', start: new Date('2026-08-01T00:00:00Z'), end: new Date('2026-08-08T00:00:00Z'),
  trades, previousTrades,
});

test('گزارش هفته‌ی بدون معامله، خالی علامت می‌خورد و خراب نمی‌شود', () => {
  const r = buildWeeklyReport(weekArgs([]));
  assert.equal(r.isEmpty, true);
  assert.equal(r.trades, 0);
  assert.equal(r.accuracy, null);
  assert.match(r.headline, /معامله‌ای نبستی/);
});

test('گزارش، دقت را با هفته‌ی قبل مقایسه می‌کند', () => {
  const r = buildWeeklyReport(weekArgs([perfect()], [perfect({ isFomo: true })]));
  assert.equal(r.accuracy, 100);
  assert.equal(r.previousAccuracy, 80);
  assert.equal(r.accuracyDelta, 20);
});

test('بدون هفته‌ی قبل، مقایسه‌ای ادعا نمی‌شود', () => {
  const r = buildWeeklyReport(weekArgs([perfect()]));
  assert.equal(r.accuracyDelta, null);
});

test('وقتی بیشتر معاملات بدون حد ضررند، تیتر همان را می‌گوید — مهم‌تر از سود', () => {
  const r = buildWeeklyReport(weekArgs([
    perfect({ stopLoss: null, pnl: 9_000_000 }), perfect({ stopLoss: null, pnl: 9_000_000 }), perfect(),
  ]));
  assert.match(r.headline, /حد ضرر/);
});

test('نرخ حد ضرر و نرخ برد درست حساب می‌شوند', () => {
  const r = buildWeeklyReport(weekArgs([
    perfect({ pnl: 100 }), perfect({ pnl: -100 }), perfect({ stopLoss: null, pnl: 100 }), perfect({ stopLoss: null, pnl: -100 }),
  ]));
  assert.equal(r.stopLossRate, 50);
  assert.equal(r.winRate, 50);
  assert.equal(r.netPnl, 0);
});

test('بهترین و بدترین معامله جدا می‌شوند', () => {
  const r = buildWeeklyReport(weekArgs([perfect(), perfect({ stopLoss: null, isFomo: true })]));
  assert.equal(r.bestTrade.score, 100);
  assert.ok(r.worstTrade.score < 100);
});

test('با یک معامله، بدترین معامله تکرارِ بهترین نمی‌شود', () => {
  const r = buildWeeklyReport(weekArgs([perfect()]));
  assert.equal(r.worstTrade, null);
});

test('روند دقت به ترتیب زمان بسته شدن مرتب است', () => {
  const a = perfect({ id: 'a', closedAt: new Date('2026-08-03T10:00:00Z'), isFomo: true });
  const b = perfect({ id: 'b', closedAt: new Date('2026-08-02T10:00:00Z') });
  const r = buildWeeklyReport(weekArgs([a, b]));
  assert.deepEqual(r.trend.map((p) => p.score), [100, 80]);
});
