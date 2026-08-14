import test from 'node:test';
import assert from 'node:assert/strict';
import { orderPreview, validateReplayOrder } from '../server/services/replayTrading.js';

test('مبلغ ریسک و نسبت ریسک به بازده محاسبه می‌شود', () => {
  const p = orderPreview({ type: 'buy', entry: 100, stopLoss: 90, takeProfit: 120, balance: 1000, marginPercent: 10, leverage: 2 });
  assert.equal(p.riskAmount, 20); assert.equal(p.riskPercent, 2); assert.equal(p.riskReward, 2);
});
test('حد ضرر نامعتبر و ریسک بیشتر از pre-plan رد می‌شود', () => {
  const base = { entry: 100, takeProfit: 120, balance: 1000, marginPercent: 10, leverage: 2 };
  assert.match(validateReplayOrder({ ...base, type: 'buy', stopLoss: 101 }, 5), /زیان‌ده/);
  assert.match(validateReplayOrder({ ...base, type: 'sell', stopLoss: 90 }, 5), /زیان‌ده/);
  assert.match(validateReplayOrder({ ...base, type: 'buy', stopLoss: 50 }, 5), /سقف/);
});
