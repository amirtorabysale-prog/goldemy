import { WEIGHTS, SCORING_RULES } from './scenarioScore.js';

const jsonCopy = (value) => value == null ? value : JSON.parse(JSON.stringify(value));

/** Build the immutable, self-contained configuration used for an attempt. */
export function createScenarioSnapshot(scenario, passThreshold) {
  return {
    schemaVersion: 1,
    scenario: {
      id: scenario.id, version: scenario.version ?? 1, title: scenario.title,
      lessonId: scenario.lessonId ?? null, testedBehavior: scenario.testedBehavior,
      startIndex: scenario.startIndex, endIndex: scenario.endIndex,
      description: scenario.description ?? null, difficulty: scenario.difficulty ?? 'medium',
      passThreshold: scenario.passThreshold ?? null, maxBars: scenario.maxBars ?? null,
      contextBars: scenario.contextBars ?? 60,
      criticalPoints: jsonCopy(scenario.criticalPoints) ?? null,
      acceptableDecisions: jsonCopy(scenario.acceptableDecisions) ?? null,
      violations: jsonCopy(scenario.violations) ?? null,
      scoringWeights: jsonCopy(scenario.scoringWeights) ?? null,
      allowEarlyFinish: Boolean(scenario.allowEarlyFinish),
    },
    dataset: {
      id: scenario.dataset.id, title: scenario.dataset.title,
      candles: jsonCopy(scenario.dataset.candles), timeframe: scenario.dataset.timeframe,
      startTime: scenario.dataset.startTime, endTime: scenario.dataset.endTime,
      source: scenario.dataset.source ?? null,
    },
    scoring: { weights: jsonCopy(scenario.scoringWeights) ?? { ...WEIGHTS }, rules: { ...SCORING_RULES }, passThreshold },
  };
}

/** Prefer the snapshot; the fallback keeps attempts created before the migration readable. */
export function attemptConfiguration(attempt) {
  const snap = attempt.scenarioSnapshot;
  if (snap?.scenario && snap?.dataset) {
    return {
      scenario: { ...snap.scenario, dataset: snap.dataset, lesson: { arenaPassScore: snap.scoring?.passThreshold } },
      dataset: snap.dataset,
      scoring: snap.scoring ?? {},
    };
  }
  return { scenario: attempt.scenario, dataset: attempt.scenario?.dataset, scoring: {} };
}

export function draftVersionData(existing, validatedData) {
  return {
    ...validatedData,
    published: false,
    status: 'DRAFT',
    publishedAt: null,
    archivedAt: null,
    version: (existing.version ?? 1) + 1,
  };
}
