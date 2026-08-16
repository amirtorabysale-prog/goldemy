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


/**
 * قانون واحد ورود به تمرین. اگر درس آزمون منتشرشده ندارد، مرحله نظری نباید
 * کاربر را در بن‌بست بگذارد؛ ولی مطالعه محتوا در هر حالت پیش‌نیاز است.
 */
export function practiceAccessDecision(progress = {}, hasPublishedQuiz = false) {
  if (!progress.contentCompletedAt) {
    return { allowed: false, code: 'CONTENT_REQUIRED', message: 'ابتدا آموزش این درس را کامل کن.' };
  }
  if (hasPublishedQuiz && !progress.theoryPassedAt) {
    return { allowed: false, code: 'QUIZ_REQUIRED', message: 'تمرین بعد از قبولی آزمون باز می‌شود.' };
  }
  return { allowed: true, code: 'PRACTICE_ALLOWED', message: null };
}
