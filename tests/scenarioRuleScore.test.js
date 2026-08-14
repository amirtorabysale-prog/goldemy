import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreRuleBasedAttempt as scoreAttempt, scoringSnapshot, validateScoringWeights } from '../server/services/scenarioRuleScore.js';

const BALANCE = 1_000_000;
const plan = { bias: 'up', maxRiskPercent: 2, maxTrades: 1 };
const buy = (over = {}) => ({ id: 't1', type: 'buy', openCursor: 5, closeCursor: 9, entryPrice: 100, exitPrice: 110, stopLoss: 90, takeProfit: 120, goldAmount: 100, pnl: 1000, ...over });
const base = {
  criticalPoints: [{ id: 'entry-zone', candleRange: { min: 4, max: 6 }, description: 'ناحیه ورود' }],
  acceptableDecisions: [{ id: 'good-buy', type: 'BUY', criticalPointId: 'entry-zone', priceRange: { min: 95, max: 105 }, maxRiskPercent: 2, stopLossRange: { min: 85, max: 95 }, takeProfitRange: { min: 115, max: 125 }, requiredConditions: [{ field: 'type', value: 'buy' }], score: 100 }],
  violations: [], scoringWeights: { skill: 35, discipline: 30, risk: 25, outcome: 10 },
};
const grade = (rules, trades = [], pnl = 0) => scoreAttempt({ plan, trades, candles: [], startBalance: BALANCE, pnl, snapshot: scoringSnapshot(rules, 70) });

test('بدون معامله و بدون مجوز STAY_OUT قبول نمی‌شود', () => assert.ok(grade(base).score < 70));
test('STAY_OUT تنها با تعریف صریح امتیاز می‌گیرد', () => {
  const result = grade({ ...base, acceptableDecisions: [{ id: 'wait', type: 'STAY_OUT', score: 100 }] });
  assert.equal(result.breakdown.matchedAcceptableDecision, true); assert.ok(result.score >= 70);
});
test('ورود صحیح در محدوده کندل و قیمت امتیاز می‌گیرد', () => assert.equal(grade(base, [buy()]).breakdown.skillScore, 100));
test('تصمیم CLOSE با محدوده خروج سنجیده می‌شود', () => {
  const rules = { ...base, acceptableDecisions: [{ id: 'close', type: 'CLOSE', candleRange: { min: 8, max: 10 }, priceRange: { min: 105, max: 115 }, score: 90 }] };
  assert.equal(grade(rules, [buy()]).breakdown.skillScore, 90);
});
test('ورود دیرهنگام یا خارج قیمت قابل قبول شناخته نمی‌شود', () => {
  assert.ok(grade(base, [buy({ openCursor: 8 })]).score < 70);
  assert.ok(grade(base, [buy({ entryPrice: 130 })]).score < 70);
});
test('جهت اشتباه طبق violation جریمه می‌شود', () => {
  const rules = { ...base, violations: [{ id: 'direction', type: 'WRONG_DIRECTION', expectedType: 'BUY', severity: 'high', penalty: 40, candleRange: { min: 0, max: 10 }, description: 'جهت معامله خلاف قانون سناریو است.' }] };
  const result = grade(rules, [buy({ type: 'sell' })]);
  assert.ok(result.breakdown.rules.some((r) => r.ruleId === 'direction' && r.penalty === 40));
});
test('ریسک بیشتر از حد مجاز جریمه و تخلف بحرانی سقف را اعمال می‌کند', () => {
  const rules = { ...base, violations: [{ id: 'risk', type: 'EXCESS_RISK', maxRiskPercent: 0.05, severity: 'critical', penalty: 50, scoreCap: 45, candleRange: { min: 0, max: 10 }, description: 'ریسک بیش از سقف مجاز است.' }] };
  const result = grade(rules, [buy()], 100_000); assert.ok(result.score <= 45);
});
test('سود شانسی تصمیم اشتباه را قبول نمی‌کند', () => assert.ok(grade(base, [buy({ type: 'sell', pnl: 500_000 })], 500_000).score < 70));
test('snapshot زمان شروع از تغییر بعدی Scenario مستقل است', () => {
  const snapshot = scoringSnapshot(base, 70); base.acceptableDecisions[0].priceRange = { min: 500, max: 600 };
  const result = scoreAttempt({ plan, trades: [buy()], startBalance: BALANCE, pnl: 0, snapshot });
  assert.equal(result.breakdown.skillScore, 100);
  base.acceptableDecisions[0].priceRange = { min: 95, max: 105 };
});
test('مجموع وزن نامعتبر پذیرفته نمی‌شود', () => assert.equal(validateScoringWeights({ skill: 35, discipline: 30, risk: 25, outcome: 9 }).ok, false));
test('breakdown شناسه، شواهد، امتیاز، جریمه و دلیل فارسی دارد', () => {
  const row = grade(base, [buy()]).breakdown.rules[0];
  assert.ok(row.ruleId && row.evidence.tradeId && row.positive > 0 && row.penalty === 0 && /[آ-ی]/.test(row.reason));
});
