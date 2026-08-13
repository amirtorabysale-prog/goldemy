import test from 'node:test';
import assert from 'node:assert/strict';
import { backfillEducationProgress } from '../server/services/backfillEducationProgress.js';

test('backfill نمره قدیمی را به یک مرحله خاص نسبت نمی‌دهد', async () => {
  const created = [];
  const prisma = {
    skillProgress: { findMany: async () => [{ userId: 'u1', skill: 'trendline', score: 88, lastPracticed: new Date(), nextReviewAt: null }] },
    lesson: { findMany: async () => [{ id: 'l1', skill: 'trendline' }] },
    lessonProgress: {
      findUnique: async () => null,
      create: async ({ data }) => { created.push(data); return data; },
    },
  };
  assert.deepEqual(await backfillEducationProgress(prisma, {}), { created: 1 });
  assert.equal(created[0].overallScore, 88);
  assert.equal(created[0].theoryBest, undefined);
  assert.equal(created[0].practiceBest, undefined);
  assert.equal(created[0].arenaBest, undefined);
});
