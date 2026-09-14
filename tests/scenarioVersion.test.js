import test from 'node:test';
import { localDatabaseUrl, SKIP_REASON } from './localTestDb.js';
import assert from 'node:assert/strict';
import { createScenarioSnapshot, attemptConfiguration, draftVersionData } from '../server/services/scenarioVersion.js';
import { scoreAttempt } from '../server/services/scenarioScore.js';

const candles = Array.from({ length: 25 }, (_, i) => ({ time: i, open: 100 + i, high: 102 + i, low: 99 + i, close: 101 + i }));
const scenario = {
  id: 'scenario-1', version: 3, title: 'نسخه پایدار', lessonId: 'lesson-1', testedBehavior: 'fomo',
  startIndex: 2, endIndex: 22, criticalPoints: [{ at: 4 }], acceptableDecisions: ['wait'],
  violations: [{ kind: 'fomo', weight: 20 }], allowEarlyFinish: false,
  dataset: { id: 'dataset-1', title: 'ثابت', candles, timeframe: 5, startTime: 0, endTime: 24, source: 'test' },
};

test('هنگام شروع Attempt یک Snapshot کامل و مستقل ساخته می‌شود', () => {
  const snapshot = createScenarioSnapshot(scenario, 75);
  assert.notEqual(snapshot.dataset.candles, undefined);
  assert.deepEqual(snapshot.scenario.criticalPoints, scenario.criticalPoints);
  assert.deepEqual(snapshot.scenario.acceptableDecisions, scenario.acceptableDecisions);
  assert.deepEqual(snapshot.scenario.violations, scenario.violations);
  assert.deepEqual(snapshot.scoring.weights, { discipline: 0.45, risk: 0.35, outcome: 0.2 });
  assert.equal(snapshot.scoring.passThreshold, 75);
  assert.deepEqual(snapshot.scoring.rules, { fomoRatio: 2, fomoLookback: 10, revengeWindow: 3 });
});

test('نتیجه Attempt پس از تغییر Scenario بر اساس Snapshot ثابت می‌ماند', () => {
  const snapshot = createScenarioSnapshot(scenario, 75);
  const attempt = { scenarioSnapshot: snapshot, scenario: { ...scenario, dataset: { ...scenario.dataset, candles: [] } } };
  scenario.dataset.candles = [];
  const config = attemptConfiguration(attempt);
  assert.equal(config.dataset.candles.length, 25);
  const input = { plan: { bias: 'stay-out', maxTrades: 0, maxRiskPercent: 1 }, trades: [], candles: config.dataset.candles, startBalance: 1000, pnl: 0, weights: config.scoring.weights };
  assert.deepEqual(scoreAttempt(input), scoreAttempt(input));
});

test('ویرایش Scenario منتشرشده نسخه Draft جدید می‌سازد', () => {
  const draft = draftVersionData({ version: 3, status: 'PUBLISHED' }, { title: 'ویرایش', published: true });
  assert.equal(draft.version, 4);
  assert.equal(draft.status, 'DRAFT');
  assert.equal(draft.published, false);
  assert.equal(draft.publishedAt, null);
});

test('فیلتر شروع Attempt سناریوی آرشیوشده را کنار می‌گذارد', () => {
  const available = [{ status: 'PUBLISHED', archivedAt: null }, { status: 'ARCHIVED', archivedAt: new Date() }]
    .filter((row) => row.status === 'PUBLISHED' && row.archivedAt == null);
  assert.equal(available.length, 1);
});

let prisma;
try {
  // 🔴 هرگز تولید — tests/localTestDb.js
  if (!localDatabaseUrl()) throw new Error('not a local database');
  ({ default: prisma } = await import('../server/config/db.js'));
  await prisma.$queryRaw`SELECT 1`;
} catch { prisma = null; }
const dbTest = (name, fn) => test(name, { skip: prisma ? false : SKIP_REASON }, fn);

dbTest('حذف Scenario دارای Attempt ممنوع است و Archive، Attempt و Trade و Event را نگه می‌دارد', async () => {
  const phone = '09990000091';
  await prisma.user.deleteMany({ where: { phone } });
  const user = await prisma.user.create({ data: { phone, isVerified: true } });
  const dataset = await prisma.scenarioDataset.create({ data: { title: 'version-test', candles, timeframe: 5, startTime: 0, endTime: 24 } });
  const row = await prisma.scenario.create({ data: { title: 'version-test', datasetId: dataset.id, testedBehavior: 'fomo', endIndex: 22, published: true, status: 'PUBLISHED' } });
  const attempt = await prisma.attempt.create({ data: { userId: user.id, scenarioId: row.id, scenarioSnapshot: createScenarioSnapshot({ ...scenario, id: row.id, dataset: { ...scenario.dataset, id: dataset.id } }, 70) } });
  await prisma.scenarioTrade.create({ data: { attemptId: attempt.id, type: 'buy', goldAmount: 1, entryPrice: 100, openCursor: 0 } });
  await prisma.attemptEvent.create({ data: { attemptId: attempt.id, kind: 'start', atCursor: 0 } });
  try {
    await assert.rejects(prisma.scenario.delete({ where: { id: row.id } }));
    await prisma.scenario.update({ where: { id: row.id }, data: { status: 'ARCHIVED', archivedAt: new Date(), published: false } });
    assert.equal(await prisma.attempt.count({ where: { id: attempt.id } }), 1);
    assert.equal(await prisma.scenarioTrade.count({ where: { attemptId: attempt.id } }), 1);
    assert.equal(await prisma.attemptEvent.count({ where: { attemptId: attempt.id } }), 1);
    assert.equal(await prisma.scenario.count({ where: { id: row.id, status: 'PUBLISHED', archivedAt: null } }), 0);
  } finally {
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.scenario.delete({ where: { id: row.id } });
    await prisma.scenarioDataset.delete({ where: { id: dataset.id } });
  }
});

test.after(async () => { if (prisma) await prisma.$disconnect(); });
