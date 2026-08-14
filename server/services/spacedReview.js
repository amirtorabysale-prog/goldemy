const DAY_MS = 86_400_000;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * فاصله مرور تطبیقی. ورودی‌ها فقط از داده‌های ثبت‌شدهٔ سرور می‌آیند.
 * سختی و خطا فاصله را کوتاه و سابقهٔ موفق فاصله را بلند می‌کند.
 */
export function spacedReviewSchedule({ score, mistakes = 0, difficulty = 'medium', successfulReviews = 0, attempts = 1, now = new Date() }) {
  const safeScore = clamp(Number(score) || 0, 0, 100);
  const quality = safeScore / 100;
  const difficultyFactor = { easy: 1.15, medium: 1, hard: 0.78 }[difficulty] ?? 1;
  const errorFactor = 1 / (1 + Math.max(0, mistakes) * 0.22);
  const historyFactor = 1 + Math.min(6, Math.max(0, successfulReviews)) * 0.42;
  const attemptPenalty = 1 / (1 + Math.max(0, attempts - successfulReviews - 1) * 0.08);
  const baseDays = safeScore < 60 ? 1 : safeScore < 75 ? 2 : safeScore < 90 ? 5 : 10;
  const intervalDays = clamp(Math.round(baseDays * (0.55 + quality * 0.75) * difficultyFactor * errorFactor * historyFactor * attemptPenalty), 1, 90);
  return { intervalDays, nextReviewAt: new Date(now.getTime() + intervalDays * DAY_MS) };
}

export function dominantDifficulty(questions = []) {
  if (!questions.length) return 'medium';
  const weight = { easy: 1, medium: 2, hard: 3 };
  const average = questions.reduce((sum, q) => sum + (weight[q.difficulty] ?? 2), 0) / questions.length;
  return average >= 2.45 ? 'hard' : average <= 1.55 ? 'easy' : 'medium';
}

