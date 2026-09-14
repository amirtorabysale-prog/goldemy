import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { publishChecklist, validateScenarioRules } from '../server/services/scenarioRules.js';
import { createScenarioSnapshot } from '../server/services/scenarioVersion.js';

const decision = (action = 'BUY') => ({ action, candleRange: { start: 2, end: 4 }, priceRange: { start: 100, end: 110 }, maxRisk: 1, stopLossRange: { start: 90, end: 95 }, takeProfitRange: { start: 120, end: 130 }, score: 20, educationalMessageFa: 'تصمیم خوب و منضبط' });
const point = () => ({ title: 'شکست', descriptionFa: 'منتظر تایید بمان', testedBehavior: 'fomo', candleRange: { start: 2, end: 5 }, importance: 4, acceptableDecisions: [decision()] });
const rules = (extra = {}) => ({ criticalPoints: [point()], violations: [], scoringWeights: { skill: 35, discipline: 25, riskManagement: 25, outcome: 15 }, ...extra });

test('creates stable unique IDs and edits/sorts critical points', () => {
  const first = validateScenarioRules(rules({ criticalPoints: [{ ...point(), candleRange: { start: 8, end: 9 } }, point()] }), 20);
  assert.equal(first.ok, true); assert.equal(first.data.criticalPoints[0].candleRange.start, 2);
  assert.match(first.data.criticalPoints[0].ruleId, /^cp_/);
  const edited = validateScenarioRules({ ...rules(), criticalPoints: [{ ...first.data.criticalPoints[0], title: 'ویرایش‌شده' }] }, 20);
  assert.equal(edited.data.criticalPoints[0].ruleId, first.data.criticalPoints[0].ruleId);
});

test('supports multiple acceptable decisions and a violation penalty', () => {
  const result = validateScenarioRules(rules({ criticalPoints: [{ ...point(), acceptableDecisions: [decision('BUY'), decision('STAY_OUT')] }], violations: [{ type: 'FOMO', candleRange: { start: 3, end: 6 }, severity: 'CRITICAL', penalty: 30, scoreCap: 50, educationalMessageFa: 'تعقیب قیمت ممنوع' }] }), 20);
  assert.equal(result.ok, true); assert.equal(result.data.criticalPoints[0].acceptableDecisions.length, 2); assert.equal(result.data.violations[0].penalty, 30);
});

test('rejects invalid weights, ranges and incomplete publishing', () => {
  assert.match(validateScenarioRules(rules({ scoringWeights: { skill: 10, discipline: 10, riskManagement: 10, outcome: 10 } }), 20).error, /100/);
  assert.equal(validateScenarioRules(rules({ criticalPoints: [{ ...point(), candleRange: { start: 9, end: 2 } }] }), 20).ok, false);
  const incomplete = publishChecklist({ ...rules(), startIndex: 0, endIndex: 10, contextBars: 10, description: '', lessonId: null, passThreshold: 70 }, 20);
  assert.equal(incomplete.ok, false);
  assert.equal(incomplete.total, 8);
  assert.equal(incomplete.completed, 6);
  assert.deepEqual(incomplete.missing, ['درس مرتبط', 'توضیح سناریو و کندل‌های زمینه']);
  assert.match(incomplete.message, /درس مرتبط/);
});

test('attempt snapshot contains all authored rules and weights', () => {
  const scenario = { id: 's', title: 'آزمون', version: 2, testedBehavior: 'fomo', startIndex: 0, endIndex: 10, ...rules(), dataset: { id: 'd', title: 'داده', candles: [], timeframe: 5 } };
  const snapshot = createScenarioSnapshot(scenario, 70);
  assert.deepEqual(snapshot.scenario.criticalPoints, scenario.criticalPoints); assert.deepEqual(snapshot.scenario.violations, scenario.violations); assert.deepEqual(snapshot.scoring.weights, scenario.scoringWeights);
});

test('admin APIs include immutable publish and independent clone; preview creates no attempt', async () => {
  const admin = await readFile(new URL('../server/routes/admin.js', import.meta.url), 'utf8');
  assert.match(admin, /router\.use\(authMiddleware, requireAdmin, requireScope\(\)\)/); assert.match(admin, /scenarios\/:id\/clone/); assert.match(admin, /scenarios\/:id\/publish/);
  assert.match(admin, /rows\.map\(describeAdminScenario\)/); assert.match(admin, /checklist\.message/);
  assert.match(admin, /status: 'PUBLISHED', published: true, publishedAt: new Date\(\)/);
  const ui = await readFile(new URL('../src/pages/AdminPanel.tsx', import.meta.url), 'utf8');
  const studio = ui.slice(ui.indexOf('function ScenarioStudio'), ui.indexOf('function ScenarioForm'));
  assert.doesNotMatch(studio, /\/attempt/); assert.match(studio, /هیچ Attempt/);
  assert.match(studio, /آمادگی برای انتشار/); assert.match(studio, /تکمیل و ویرایش پیش‌نویس/);
});
