import test from 'node:test';
import assert from 'node:assert/strict';
import { dominantDifficulty, spacedReviewSchedule } from '../server/services/spacedReview.js';

const now = new Date('2026-08-14T00:00:00Z');

test('نمره بهتر فاصله مرور را بیشتر می‌کند', () => {
  assert.ok(spacedReviewSchedule({ score: 95, now }).intervalDays > spacedReviewSchedule({ score: 65, now }).intervalDays);
});
test('خطا و سؤال سخت مرور را جلو می‌اندازد', () => {
  const easy = spacedReviewSchedule({ score: 85, mistakes: 0, difficulty: 'easy', now });
  const hard = spacedReviewSchedule({ score: 85, mistakes: 3, difficulty: 'hard', now });
  assert.ok(hard.intervalDays < easy.intervalDays);
});
test('سابقه موفق فاصله را رشد می‌دهد و سقف دارد', () => {
  const first = spacedReviewSchedule({ score: 92, successfulReviews: 0, now });
  const mature = spacedReviewSchedule({ score: 92, successfulReviews: 20, now });
  assert.ok(mature.intervalDays > first.intervalDays);
  assert.ok(mature.intervalDays <= 90);
});
test('سختی غالب مجموعه تشخیص داده می‌شود', () => {
  assert.equal(dominantDifficulty([{ difficulty: 'hard' }, { difficulty: 'hard' }, { difficulty: 'medium' }]), 'hard');
});
