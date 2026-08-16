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
 * یک مرحله قبول شده است یا نه — تنها تعریفِ معتبر در کل سامانه.
 *
 * 🐛 پیش‌تر دو تعریف موازی وجود داشت: صفحه‌ی درس «بهترین نمره در برابر کف
 * قبولیِ فعلی» را می‌سنجید، ولی قفل تمرین و قفل میدان به مهر زمانیِ
 * `...PassedAt` نگاه می‌کردند. آن مهر فقط لحظه‌ی ثبت آزمون و با کفِ *همان
 * لحظه* پر می‌شود، و کف قبولی در پنل ادمین قابل ویرایش است. نتیجه‌اش یک بن‌بست
 * بود: کاربری با نمره‌ی ۷۵ که کف از ۸۰ به ۷۰ کاهش یافته بود، در صفحه می‌دید
 * «برو سراغ تمرین» و تمرین می‌گفت «اول در آزمون قبول شو» — بدون هیچ راه خروجی.
 *
 * ⚠️ شرط عمداً «یا» است، نه یکی از دو طرف:
 *   • مهر زمانی: قبولیِ به‌دست‌آمده پس گرفته نمی‌شود، حتی اگر ادمین بعداً کف را
 *     بالا ببرد. چیزی که کاربر یک بار به دست آورده مال اوست.
 *   • بهترین نمره: اگر کف پایین بیاید، کسی که همین حالا از آن رد می‌شود نباید
 *     پشت یک مهرِ ثبت‌نشده گیر کند.
 */
export function stagePassed(progress = {}, stage, threshold) {
  const prefix = stage === 'theory' ? 'theory' : stage === 'practice' ? 'practice' : 'arena';
  if (progress?.[`${prefix}PassedAt`]) return true;
  const best = Number(progress?.[`${prefix}Best`]);
  return Number.isFinite(best) && best >= Number(threshold);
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
    theory: !required.theory || stagePassed(progress, 'theory', lesson.quizPassScore ?? 80),
    practice: !required.practice || stagePassed(progress, 'practice', lesson.exercisePassScore ?? 70),
    arena: !required.arena || stagePassed(progress, 'arena', lesson.arenaPassScore ?? 70),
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
export function practiceAccessDecision(progress = {}, hasPublishedQuiz = false, quizPassScore) {
  // ⚠️ آستانه باید از خودِ درس بیاید. اگر پاس داده نشود، پیش‌فرض اسکیما استفاده
  // می‌شود — که برای درس‌های دست‌نخورده درست است، ولی برای درسی که ادمین کفش را
  // عوض کرده با صفحه‌ی درس اختلاف پیدا می‌کند. هر فراخوانیِ تازه باید آن را
  // صریح بفرستد؛ همان بن‌بستی که یک بار اتفاق افتاد از همین‌جا شروع شد.
  const threshold = Number.isFinite(Number(quizPassScore)) ? Number(quizPassScore) : DEFAULT_THRESHOLDS.theory;
  if (!progress.contentCompletedAt) {
    return { allowed: false, code: 'CONTENT_REQUIRED', message: 'ابتدا آموزش این درس را کامل کن.' };
  }
  // ⚠️ همان stagePassed که صفحه‌ی درس استفاده می‌کند. اگر این دو از هم جدا شوند،
  // صفحه یک چیز می‌گوید و در بسته می‌ماند.
  if (hasPublishedQuiz && !stagePassed(progress, 'theory', threshold)) {
    return { allowed: false, code: 'QUIZ_REQUIRED', message: 'تمرین بعد از قبولی آزمون باز می‌شود.' };
  }
  return { allowed: true, code: 'PRACTICE_ALLOWED', message: null };
}
