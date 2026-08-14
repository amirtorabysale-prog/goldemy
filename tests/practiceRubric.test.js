import test from 'node:test';
import assert from 'node:assert/strict';
import { PRACTICE_KINDS, scoreRubric } from '../server/services/practiceRubric.js';

test('زیرساخت همه خانواده‌های تمرین درخواستی را دارد', () => assert.deepEqual(PRACTICE_KINDS, ['support-resistance', 'channel', 'valid-breakout', 'entry', 'stop-loss', 'take-profit', 'position-size']));
test('Rubric وزن‌دار، تفکیکی و فارسی است', () => {
  const result = scoreRubric({ entry: 101, risk: 2 }, { rubric: [{ key: 'entry', expected: 100, tolerance: 10, weight: 3, labelFa: 'نقطه ورود' }, { key: 'risk', expected: 1, tolerance: 1, weight: 1, labelFa: 'ریسک' }] });
  assert.equal(result.breakdown.entry.score, 90);
  assert.equal(result.breakdown.risk.score, 0);
  assert.equal(result.score, 68);
  assert.match(result.feedback.join(' '), /ریسک/);
});
