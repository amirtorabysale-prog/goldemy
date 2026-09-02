import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Scenario Studio uses the shared arena chart and exposes two visual handles', async () => {
  const source = await readFile(new URL('../src/arena/ScenarioRangeChart.tsx', import.meta.url), 'utf8');
  assert.match(source, /<ArenaChart/);
  assert.match(source, /\['start', 'end'\]/);
  assert.match(source, /مرز تصمیم/);
  assert.match(source, /placementMode/);
  assert.match(source, /onClick/);
  assert.match(source, /z-20/);
});

test('preview is local-only and never calls an attempt endpoint', async () => {
  const source = await readFile(new URL('../src/pages/AdminPanel.tsx', import.meta.url), 'utf8');
  const studio = source.slice(source.indexOf('function ScenarioStudio'), source.indexOf('function ScenarioForm'));
  assert.doesNotMatch(studio, /\/attempt|LessonProgress|\/arena/);
  assert.match(studio, /هیچ Attempt، امتیاز یا پیشرفت درسی ایجاد نمی‌کند/);
  assert.match(studio, /افزودن نقطه حساس روی چارت/);
  assert.match(studio, /تصمیم‌های قابل قبول/);
  assert.match(studio, /افزودن تصمیم قابل قبول/);
});

test('scenario creation is forced to DRAFT on the server', async () => {
  const source = await readFile(new URL('../server/routes/admin.js', import.meta.url), 'utf8');
  assert.match(source, /published: false, status: 'DRAFT', publishedAt: null/);
  assert.match(source, /router\.use\(authMiddleware, requireAdmin, requireScope\(\)\)/);
});

test('version snapshots retain Scenario Studio configuration', async () => {
  const { createScenarioSnapshot } = await import('../server/services/scenarioVersion.js');
  const snapshot = createScenarioSnapshot({ id: 's', title: 'سناریو', testedBehavior: 'fomo', startIndex: 4, endIndex: 30, contextBars: 4, difficulty: 'hard', passThreshold: 80, maxBars: 20, dataset: { id: 'd', title: 'data', candles: [], timeframe: 5 } }, 70);
  assert.equal(snapshot.scenario.contextBars, 4);
  assert.equal(snapshot.scenario.difficulty, 'hard');
  assert.equal(snapshot.scenario.maxBars, 20);
});
