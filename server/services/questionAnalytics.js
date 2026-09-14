export function qualityMetrics({ impressions = 0, answers = 0, correct = 0, responseMs = 0, reports = 0 }) {
  const correctRate = answers ? Math.round(correct * 1000 / answers) / 10 : null;
  const abandonRate = impressions ? Math.round((impressions - answers) * 1000 / impressions) / 10 : 0;
  const averageResponseMs = answers ? Math.round(responseMs / answers) : null;
  const actualDifficulty = correctRate == null ? null : Math.round((100 - correctRate) * 10) / 10;
  const ambiguity = impressions >= 10 && (reports >= 2 || (answers >= 10 && correctRate >= 35 && correctRate <= 65 && averageResponseMs >= 45_000));
  return { impressions, answers, correctRate, abandonRate, averageResponseMs, actualDifficulty, reports, ambiguity };
}

export const versionSnapshot = (q) => ({
  question: q.question, options: q.options, correct: q.correct, explanation: q.explanation,
  skill: q.skill, topic: q.topic, difficulty: q.difficulty, type: q.type, media: q.media ?? null, status: q.status,
  source: q.source, reviewedAt: q.reviewedAt, order: q.order,
});
