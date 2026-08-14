export const DEFAULT_THRESHOLDS = { theory: 80, practice: 70, arena: 70 };
export const DEFAULT_WEIGHTS = { theory: 0.25, practice: 0.35, arena: 0.40 };
const DAY_MS = 86_400_000;

const finiteScore = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Math.round(Number(value)))) : null;

/** میانگین وزن‌دار؛ وزن مرحله‌های ناموجود میان مرحله‌های موجود پخش می‌شود. */
export function overallLessonScore(scores, available, weights = DEFAULT_WEIGHTS) {
  const stages = ['theory', 'practice', 'arena'].filter((s) => available[s] && finiteScore(scores[s]) !== null);
  const totalWeight = stages.reduce((sum, s) => sum + (weights[s] ?? 0), 0);
  if (!stages.length || totalWeight <= 0) return null;
  return Math.round(stages.reduce((sum, s) => sum + finiteScore(scores[s]) * weights[s], 0) / totalWeight);
}
export function reviewDate(score, now = new Date()) {
  const days = score >= 90 ? 21 : score >= 80 ? 7 : score >= 70 ? 3 : 1;
  return new Date(now.getTime() + days * DAY_MS);
}

/**
 * فاصله‌ی مرور تطبیقی. کیفیت پاسخ، تعداد خطا، سختی سؤال‌های غلط و سابقه‌ی
 * موفق کاربر هم‌زمان اثر می‌گذارند؛ بنابراین دو نمره‌ی مساوی الزاماً موعد
 * یکسانی ندارند. خروجی خالص و قطعی است تا هم route و هم تست یک قانون داشته باشند.
 */
export function spacedReview({ score, errors = [], successfulReviews = 0, attempts = 1, now = new Date() }) {
  const value = finiteScore(score) ?? 0;
  const difficulty = { easy: 1, medium: 1.35, hard: 1.75 };
  const errorLoad = errors.reduce((sum, error) => sum + (difficulty[error.difficulty] ?? difficulty.medium), 0);
  const quality = Math.max(0.35, value / 80);
  const history = 1 + Math.min(1.5, Math.max(0, successfulReviews) * 0.18);
  const experience = 1 + Math.min(0.25, Math.max(0, attempts - 1) * 0.03);
  const penalty = 1 + errorLoad * 0.42;
  const days = Math.max(1, Math.min(60, Math.round(3 * quality * quality * history * experience / penalty)));
  return { days, nextReviewAt: new Date(now.getTime() + days * DAY_MS), errorLoad: Number(errorLoad.toFixed(2)) };
}

/** وضعیت مرحله‌ها و CTA بعدی؛ هم API و هم تست‌ها از یک قانون استفاده می‌کنند. */
export function lessonState({ progress = {}, lesson, hasQuiz, hasPractice, hasArena, previousCompleted = true, now = new Date() }) {
  const locked = !previousCompleted && !progress.completedAt;
  const available = { theory: hasQuiz, practice: hasPractice, arena: hasArena };
  const required = {
    theory: hasQuiz,
    practice: hasPractice && lesson.exerciseRequired !== false,
    arena: hasArena && lesson.arenaRequired !== false,
  };
  const passed = {
    content: Boolean(progress.contentCompletedAt),
    theory: !required.theory || (progress.theoryBest ?? -1) >= (lesson.quizPassScore ?? 80),
    practice: !required.practice || (progress.practiceBest ?? -1) >= (lesson.exercisePassScore ?? 70),
    arena: !required.arena || (progress.arenaBest ?? -1) >= (lesson.arenaPassScore ?? 70),
  };
  const complete = passed.content && passed.theory && passed.practice && passed.arena;
  const due = complete && progress.nextReviewAt && new Date(progress.nextReviewAt) <= now;
  let nextStage = 'content';
  if (locked) nextStage = 'locked';
  else if (!passed.content) nextStage = 'content';
  else if (!passed.theory) nextStage = 'quiz';
  else if (!passed.practice) nextStage = 'practice';
  else if (!passed.arena) nextStage = 'arena';
  else nextStage = 'summary';
  return { locked, available, required, passed, complete, due: Boolean(due), nextStage };
}

export function mergeStage(progress, stage, score, threshold, now = new Date()) {
  const value = finiteScore(score);
  if (value === null) throw new Error('INVALID_SCORE');
  const prefix = stage === 'theory' ? 'theory' : stage === 'practice' ? 'practice' : 'arena';
  const bestKey = `${prefix}Best`;
  const lastKey = `${prefix}Last`;
  const attemptsKey = `${prefix}Attempts`;
  const passedKey = `${prefix}PassedAt`;
  return {
    [bestKey]: Math.max(progress?.[bestKey] ?? 0, value),
    [lastKey]: value,
    [attemptsKey]: (progress?.[attemptsKey] ?? 0) + 1,
    [passedKey]: progress?.[passedKey] ?? (value >= threshold ? now : null),
    lastActivityAt: now,
  };
}

export function completionUpdate(progress, lesson, available, now = new Date()) {
  const state = lessonState({ progress, lesson, hasQuiz: available.theory, hasPractice: available.practice, hasArena: available.arena });
  const overallScore = overallLessonScore({ theory: progress.theoryBest, practice: progress.practiceBest, arena: progress.arenaBest }, available);
  return {
    overallScore,
    completedAt: state.complete ? (progress.completedAt ?? now) : null,
    nextReviewAt: state.complete ? reviewDate(overallScore ?? 70, now) : null,
  };
}
