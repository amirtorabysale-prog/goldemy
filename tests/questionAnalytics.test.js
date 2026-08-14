import test from 'node:test';
import assert from 'node:assert/strict';
import { qualityMetrics, versionSnapshot } from '../server/services/questionAnalytics.js';

test('نرخ‌های کیفیت با مخرج درست و بدون NaN محاسبه می‌شوند', () => {
  assert.deepEqual(qualityMetrics({ impressions: 20, answers: 16, correct: 8, responseMs: 800_000, reports: 2 }), {
    impressions: 20, answers: 16, correctRate: 50, abandonRate: 20,
    averageResponseMs: 50_000, actualDifficulty: 50, reports: 2, ambiguity: true,
  });
  assert.equal(qualityMetrics({}).correctRate, null);
});

test('ابهام برای نمونه کوچک صرفاً با یک گزارش اعلام نمی‌شود', () => {
  assert.equal(qualityMetrics({ impressions: 5, answers: 3, correct: 1, reports: 1 }).ambiguity, false);
});

test('snapshot فقط محتوای قابل نسخه‌بندی را نگه می‌دارد', () => {
  const snapshot = versionSnapshot({ id: 'secret', question: '؟', options: [], correct: 'a', status: 'published', version: 4 });
  assert.equal(snapshot.question, '؟'); assert.equal('id' in snapshot, false); assert.equal('version' in snapshot, false);
});
