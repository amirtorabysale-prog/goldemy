import test from 'node:test';
import assert from 'node:assert/strict';

import {
  biasToSide, enterPropensity, twinConfidence, simulateTwinDecision,
  userDecisionFromTrades, explainTwinComparison, buildTradingTwin, rankTwinSignals,
  MIN_SAMPLE_FOR_TWIN, DECISION_THRESHOLD, LOW_CONFIDENCE_THRESHOLD,
} from '../server/services/tradingTwin.js';

const neutralDna = { totalTrades: 30, fomoTrades: 0, revengeTrades: 0, greedLevel: 50, fearLevel: 50, disciplineScore: 50 };

// ══════════════════════════════════════════════
// جهت
// ══════════════════════════════════════════════

test('جهتِ Pre-plan به سمتِ معامله ترجمه می‌شود، «خنثی» جهتی ندارد', () => {
  assert.equal(biasToSide('up'), 'buy');
  assert.equal(biasToSide('down'), 'sell');
  assert.equal(biasToSide('neutral'), null);
  assert.equal(biasToSide(undefined), null);
});

// ══════════════════════════════════════════════
// تمایل به ورود
// ══════════════════════════════════════════════

test('پروفایلِ کاملاً خنثی، تمایلِ نزدیک به سکه‌ی برابر دارد', () => {
  assert.equal(enterPropensity({ dna: neutralDna }), 50);
});

test('طمعِ بالا و بی‌انضباطی، تمایل به ورود را بالا می‌برند', () => {
  const greedy = { ...neutralDna, greedLevel: 90, disciplineScore: 10 };
  const score = enterPropensity({ dna: greedy });
  assert.ok(score > 60, `انتظار می‌رفت بالاتر از ۶۰ باشد، بود ${score}`);
});

test('ترسِ بالا و انضباطِ بالا، تمایل به ورود را پایین می‌آورند', () => {
  const cautious = { ...neutralDna, fearLevel: 90, disciplineScore: 90 };
  const score = enterPropensity({ dna: cautious });
  assert.ok(score < 40, `انتظار می‌رفت کمتر از ۴۰ باشد، بود ${score}`);
});

test('عادتِ تاریخیِ FOMO، تمایل را بیشتر می‌برد؛ اگر خودِ سناریو هم تله‌ی FOMO باشد بیشتر', () => {
  const fomoHabit = { ...neutralDna, totalTrades: 20, fomoTrades: 10 };
  const withoutSetup = enterPropensity({ dna: fomoHabit, fomoSetup: false });
  const withSetup = enterPropensity({ dna: fomoHabit, fomoSetup: true });
  assert.ok(withoutSetup > 50);
  assert.ok(withSetup > withoutSetup);
});

test('الگوی معتبرِ حالتِ روحی، اندکی تمایل به ورود را بالا می‌برد', () => {
  const withRisk = enterPropensity({ dna: neutralDna, emotionRisk: true });
  const without = enterPropensity({ dna: neutralDna, emotionRisk: false });
  assert.ok(withRisk > without);
});

// ══════════════════════════════════════════════
// اطمینان
// ══════════════════════════════════════════════

test('زیر حداقل نمونه، اطمینان صفر است', () => {
  assert.equal(twinConfidence({ dna: { totalTrades: MIN_SAMPLE_FOR_TWIN - 1 } }), 0);
});

test('اطمینان با حجمِ نمونه بالا می‌رود ولی هیچ‌وقت از ۹۰ رد نمی‌شود', () => {
  const low = twinConfidence({ dna: { totalTrades: 5 } });
  const high = twinConfidence({ dna: { totalTrades: 500 } });
  assert.ok(low > 0 && low < high);
  assert.ok(high <= 90);
});

// ══════════════════════════════════════════════
// تصمیم
// ══════════════════════════════════════════════

test('زیر حداقل نمونه، تصمیمی گرفته نمی‌شود — نه یک حدسِ رقیق‌شده', () => {
  const twin = simulateTwinDecision({ dna: { totalTrades: 1 }, plan: { bias: 'up' } });
  assert.equal(twin.decision, null);
  assert.equal(twin.insufficientData, true);
  assert.equal(twin.confidence, 0);
});

test('جهتِ «خنثی» بدون داده‌ی کافی، صبر را null اطمینان کم نشان می‌دهد نه ادعای WAIT قطعی وقتی اطمینان کم است', () => {
  // نمونه‌ی کم (زیر ۲۰) با bias خنثی → اطمینانِ پایین → تصمیم null، نه WAITِ ادعایی.
  const twin = simulateTwinDecision({ dna: { totalTrades: MIN_SAMPLE_FOR_TWIN }, plan: { bias: 'neutral' } });
  assert.ok(twin.confidence < LOW_CONFIDENCE_THRESHOLD);
  assert.equal(twin.decision, null);
  assert.equal(twin.insufficientData, true);
});

test('جهتِ «خنثی» با نمونه‌ی کافی، تصمیمِ صبر با اطمینان می‌دهد', () => {
  const twin = simulateTwinDecision({ dna: { ...neutralDna, totalTrades: 40 }, plan: { bias: 'neutral' } });
  assert.equal(twin.decision, 'WAIT');
  assert.ok(twin.confidence >= LOW_CONFIDENCE_THRESHOLD);
});

test('تمایلِ بالای ورود با جهتِ صعودی، تصمیم به خرید می‌دهد', () => {
  const greedy = { ...neutralDna, totalTrades: 40, greedLevel: 90, disciplineScore: 10 };
  const twin = simulateTwinDecision({ dna: greedy, plan: { bias: 'up' } });
  assert.equal(twin.decision, 'BUY');
  assert.ok(enterPropensity({ dna: greedy }) >= DECISION_THRESHOLD);
});

test('تمایلِ پایینِ ورود با جهتِ نزولی، تصمیم به صبر می‌دهد', () => {
  const cautious = { ...neutralDna, totalTrades: 40, fearLevel: 90, disciplineScore: 90 };
  const twin = simulateTwinDecision({ dna: cautious, plan: { bias: 'down' } });
  assert.equal(twin.decision, 'WAIT');
});

// ══════════════════════════════════════════════
// تصمیمِ واقعیِ کاربر
// ══════════════════════════════════════════════

test('اولین معامله‌ی بازشده، تصمیمِ کاربر را تعیین می‌کند', () => {
  const trades = [
    { type: 'sell', createdAt: '2026-01-01T10:01:00Z' },
    { type: 'buy', createdAt: '2026-01-01T10:00:00Z' },
  ];
  assert.equal(userDecisionFromTrades(trades), 'BUY');
});

test('بدون هیچ معامله‌ای، تصمیمِ کاربر «صبر» است', () => {
  assert.equal(userDecisionFromTrades([]), 'WAIT');
});

// ══════════════════════════════════════════════
// توضیحِ هوگو
// ══════════════════════════════════════════════

test('وقتی داده کافی نیست، هوگو ادعای تصمیم نمی‌کند', () => {
  const text = explainTwinComparison({ userDecision: 'BUY', twin: { insufficientData: true, decision: null } });
  assert.match(text, /داده‌ی رفتاری کافی/);
});

test('کاربر صبر کرد، دوقلو وارد می‌شد — دقیقاً پیام نمونه‌ی طراحی', () => {
  const text = explainTwinComparison({ userDecision: 'WAIT', twin: { decision: 'BUY', insufficientData: false } });
  assert.match(text, /زود وارد می‌شود.*صبر کردی/);
});

test('کاربر وارد شد، دوقلو صبر می‌کرد', () => {
  const text = explainTwinComparison({ userDecision: 'BUY', twin: { decision: 'WAIT', insufficientData: false } });
  assert.match(text, /زودتر از الگوی معمولت وارد شدی/);
});

test('تصمیم یکسان بود', () => {
  const text = explainTwinComparison({ userDecision: 'BUY', twin: { decision: 'BUY', insufficientData: false } });
  assert.match(text, /دقیقاً مطابق الگوی رفتاری همیشگی‌ات/);
});

test('جهتِ مخالفِ هم — نه هر دو صبر و نه هر دو یک جهت', () => {
  const text = explainTwinComparison({ userDecision: 'BUY', twin: { decision: 'SELL', insufficientData: false } });
  assert.match(text, /جهتِ تصمیمت با الگوی رفتاری معمولت فرق داشت/);
});

// ══════════════════════════════════════════════
// ترکیبِ نهایی
// ══════════════════════════════════════════════

test('buildTradingTwin هر دو تصمیم، اطمینان و متنِ هوگو را یک‌جا برمی‌گرداند', () => {
  const dna = { ...neutralDna, totalTrades: 40, fearLevel: 90, disciplineScore: 90 };
  const trades = [{ type: 'buy', createdAt: '2026-01-01T10:00:00Z' }];
  const result = buildTradingTwin({ dna, plan: { bias: 'up' }, trades });

  assert.equal(result.userDecision, 'BUY');
  assert.equal(result.twinDecision, 'WAIT');
  assert.equal(result.insufficientData, false);
  assert.ok(result.confidence > 0);
  assert.match(result.explanation, /زودتر از الگوی معمولت وارد شدی/);
  assert.equal(result.signals.totalTrades, 40);
});

test('buildTradingTwin با نمونه‌ی ناکافی، صادقانه می‌گوید هنوز نمی‌داند', () => {
  const result = buildTradingTwin({ dna: { totalTrades: 0 }, plan: { bias: 'up' }, trades: [] });
  assert.equal(result.twinDecision, null);
  assert.equal(result.insufficientData, true);
  assert.match(result.explanation, /هنوز داده‌ی رفتاری کافی/);
});

// ══════════════════════════════════════════════
// «چرا دوقلوی من این تصمیم را گرفت؟» — عامل‌های توضیح‌دهنده
// ══════════════════════════════════════════════

test('عاملِ پراثرتر، بالاترِ فهرست می‌آید', () => {
  // انضباطِ خیلی پایین (سهمِ زیاد) در برابرِ حالتِ احساسیِ پرریسک (سهمِ ثابتِ کوچک).
  const dna = { totalTrades: 40, fomoTrades: 0, revengeTrades: 0, greedLevel: 50, fearLevel: 50, disciplineScore: 5 };
  const ranked = rankTwinSignals({ dna, plan: { bias: 'neutral' }, emotionRisk: true });
  assert.equal(ranked[0].id, 'discipline');
  assert.equal(ranked[0].effect, 'up'); // انضباطِ پایین → تمایل به ورود بالا می‌رود
});

test('حداکثر ۵ عامل برمی‌گردد، حتی اگر ورودی‌های پراثرِ بیشتری وجود داشته باشد', () => {
  const dna = { totalTrades: 40, fomoTrades: 20, revengeTrades: 10, greedLevel: 95, fearLevel: 5, disciplineScore: 5 };
  const ranked = rankTwinSignals({ dna, plan: { bias: 'up' }, fomoSetup: true, emotionRisk: true });
  assert.ok(ranked.length <= 5);
  assert.ok(ranked.length >= 3);
});

test('عاملِ ناچیز (نزدیک صفر) اصلاً در فهرست نمی‌آید', () => {
  const dna = { totalTrades: 40, fomoTrades: 0, revengeTrades: 0, greedLevel: 50, fearLevel: 50, disciplineScore: 50 };
  const ranked = rankTwinSignals({ dna, plan: { bias: 'neutral' } });
  assert.equal(ranked.length, 0);
});

test('جهتِ برنامه هم به‌عنوان یک عامل نمایشی می‌آید، فقط وقتی جهتی وجود دارد', () => {
  const dna = { totalTrades: 40, fomoTrades: 0, revengeTrades: 0, greedLevel: 50, fearLevel: 50, disciplineScore: 50 };
  const withBias = rankTwinSignals({ dna, plan: { bias: 'up' } });
  const withoutBias = rankTwinSignals({ dna, plan: { bias: 'neutral' } });
  assert.ok(withBias.some((f) => f.id === 'plan-bias' && f.label.includes('صعودی')));
  assert.ok(!withoutBias.some((f) => f.id === 'plan-bias'));
});

test('سطح‌ها انسانی‌اند، نه اعشاریِ خام', () => {
  const dna = { totalTrades: 40, fomoTrades: 0, revengeTrades: 0, greedLevel: 95, fearLevel: 50, disciplineScore: 50 };
  const ranked = rankTwinSignals({ dna, plan: { bias: 'neutral' } });
  const greed = ranked.find((f) => f.id === 'greed');
  assert.ok(['زیاد', 'متوسط', 'کم'].includes(greed.level));
  assert.equal(typeof greed.level, 'string');
});

test('برچسبِ طمع جهتِ درست را نشان می‌دهد: بالا وقتی طمع زیاد است، پایین وقتی کم است', () => {
  const highGreed = rankTwinSignals({ dna: { totalTrades: 40, greedLevel: 90 }, plan: { bias: 'neutral' } });
  const lowGreed = rankTwinSignals({ dna: { totalTrades: 40, greedLevel: 10 }, plan: { bias: 'neutral' } });
  assert.equal(highGreed.find((f) => f.id === 'greed').label, 'طمع بالا');
  assert.equal(highGreed.find((f) => f.id === 'greed').effect, 'up');
  assert.equal(lowGreed.find((f) => f.id === 'greed').label, 'طمع پایین');
  assert.equal(lowGreed.find((f) => f.id === 'greed').effect, 'down');
});

test('ترس و انضباطِ بالا، هر دو اثرِ «down» دارند (کاهشِ تمایل به ورود)', () => {
  const ranked = rankTwinSignals({
    dna: { totalTrades: 40, fearLevel: 90, disciplineScore: 90 },
    plan: { bias: 'neutral' },
  });
  assert.equal(ranked.find((f) => f.id === 'fear').effect, 'down');
  assert.equal(ranked.find((f) => f.id === 'discipline').effect, 'down');
});

test('وقتی اطمینان کافی نیست، buildTradingTwin هیچ عاملی نمایش نمی‌دهد', () => {
  const result = buildTradingTwin({ dna: { totalTrades: MIN_SAMPLE_FOR_TWIN }, plan: { bias: 'neutral' }, trades: [] });
  assert.equal(result.insufficientData, true);
  assert.deepEqual(result.topSignals, []);
});

test('وقتی اطمینان کافی است، buildTradingTwin عامل‌های واقعی برمی‌گرداند', () => {
  const dna = { totalTrades: 40, fomoTrades: 15, revengeTrades: 0, greedLevel: 50, fearLevel: 50, disciplineScore: 50 };
  const result = buildTradingTwin({ dna, plan: { bias: 'up' }, trades: [] });
  assert.equal(result.insufficientData, false);
  assert.ok(result.topSignals.length > 0);
  assert.ok(result.topSignals.every((f) => typeof f.label === 'string' && ['up', 'down', 'neutral'].includes(f.effect)));
});
