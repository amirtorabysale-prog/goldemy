/**
 * Goldemy — درس و آزمون مفهومی
 *
 * این لایه سه کار می‌کند: پنهان نگه‌داشتن جواب‌ها، نمره دادن، و تبدیل نمره به
 * «مهارت» ماندگار.
 *
 * ⚠️ مهم‌ترین قاعده‌ی این فایل: پاسخ درست هیچ‌وقت پیش از ارسالِ کاربر از سرور
 * بیرون نمی‌رود. اگر `correct` در پاسخِ گرفتن درس بیاید، آزمون در همان لحظه
 * بی‌معنا می‌شود — کافی است کاربر Network را در ابزار توسعه‌دهنده باز کند. به
 * همین دلیل publicQuestion فیلدهای مجاز را *می‌سازد* و حذف نمی‌کند: با حذف،
 * هر ستون تازه‌ای که روزی به مدل اضافه شود خودبه‌خود لو می‌رفت.
 */

/** کف قبولی. زیر این عدد یعنی مفهوم هنوز جا نیفتاده و باید دوباره تمرین شود. */
export const PASS_THRESHOLD = 80;

/**
 * فاصله‌ی مرور بر حسب روز، بر اساس نمره.
 *
 * منطقش ساده است و عمداً هم ساده مانده: هرچه بهتر جواب داده باشی دیرتر دوباره
 * پرسیده می‌شود. عددها از تکرار فاصله‌دار می‌آیند ولی بدون پیچیدگیِ الگوریتم‌های
 * کامل — تا وقتی داده‌ی واقعیِ کافی نداریم، تنظیم دقیق‌تر حدس زدن است.
 */
const REVIEW_DAYS = [
  { min: 90, days: 21 },
  { min: 70, days: 7 },
  { min: 50, days: 3 },
  { min: 0, days: 1 },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** فیلدهای مجازِ یک سؤال برای کاربر — بدون پاسخ درست و بدون توضیح. */
export function publicQuestion(q) {
  return {
    id: q.id,
    question: q.question,
    options: normalizeOptions(q.options),
    order: q.order ?? 0,
  };
}

/**
 * گزینه‌ها در دیتابیس Json هستند، پس هر شکلی ممکن است ذخیره شده باشد.
 * این تابع همه را به [{ value, label }] یکدست می‌کند تا رابط کاربری فقط یک
 * حالت را بشناسد.
 */
export function normalizeOptions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((o) => {
      // رشته و عدد هر دو یک گزینه‌ی ساده‌اند — گزینه‌های دستیِ ادمین معمولاً
      // همین شکل‌اند و نباید به‌خاطر نوعشان ناپدید شوند.
      if (typeof o === 'string' || typeof o === 'number') return { value: String(o), label: String(o) };
      if (o && typeof o === 'object') {
        const value = o.value ?? o.id ?? o.key;
        const label = o.label ?? o.text ?? value;
        if (value == null) return null;
        return { value: String(value), label: String(label) };
      }
      return null;
    })
    .filter(Boolean);
}

/** فیلدهای مجازِ یک درس برای کاربر. */
export function publicLesson(lesson, { progress = null } = {}) {
  return {
    id: lesson.id,
    skill: lesson.skill,
    title: lesson.title,
    summary: lesson.summary ?? null,
    body: lesson.body ?? null,
    videoUrl: lesson.videoUrl ?? null,
    contentBlocks: Array.isArray(lesson.contentBlocks) ? lesson.contentBlocks : null,
    objectives: Array.isArray(lesson.objectives) ? lesson.objectives.map(String).slice(0, 12) : [],
    estimatedMinutes: lesson.estimatedMinutes ?? 10,
    order: lesson.order ?? 0,
    questionCount: Array.isArray(lesson.questions) ? lesson.questions.length : 0,
    progress: progress
      ? {
        score: progress.score,
        attempts: progress.attempts,
        passed: progress.score >= PASS_THRESHOLD,
        lastPracticed: progress.lastPracticed,
        nextReviewAt: progress.nextReviewAt,
      }
      : null,
  };
}

/**
 * نمره‌دهی به یک آزمون.
 *
 * ⚠️ سؤالِ بی‌جواب «غلط» است، نه «حذف». اگر بی‌جواب‌ها از مخرج کم می‌شدند،
 * کاربری که فقط به یک سؤالِ آسان جواب می‌داد صد می‌گرفت.
 */
export function gradeQuiz(questions, answers = {}, passThreshold = PASS_THRESHOLD) {
  const list = Array.isArray(questions) ? questions : [];
  if (list.length === 0) {
    return { total: 0, correctCount: 0, score: 0, passed: false, results: [] };
  }

  const results = list.map((q) => {
    const chosen = answers[q.id] == null ? null : String(answers[q.id]);
    const correct = String(q.correct);
    return {
      id: q.id,
      question: q.question,
      chosen,
      correct,
      chosenLabel: normalizeOptions(q.options).find((o) => o.value === chosen)?.label ?? null,
      correctLabel: normalizeOptions(q.options).find((o) => o.value === correct)?.label ?? correct,
      isCorrect: chosen !== null && chosen === correct,
      explanation: q.explanation ?? null,
    };
  });

  const correctCount = results.filter((r) => r.isCorrect).length;
  const score = Math.round((correctCount / list.length) * 100);

  return { total: list.length, correctCount, score, passed: score >= passThreshold, results };
}

/** تاریخ مرور بعدی بر اساس نمره. */
export function nextReviewAt(score, now = new Date()) {
  const band = REVIEW_DAYS.find((b) => score >= b.min) ?? REVIEW_DAYS[REVIEW_DAYS.length - 1];
  return new Date(now.getTime() + band.days * DAY_MS);
}

/**
 * وضعیت تازه‌ی یک مهارت پس از یک آزمون.
 *
 * ⚠️ نمره‌ی مهارت *بهترین* نمره است، نه آخرین. دلیلش رفتاری است: اگر تلاش دوباره
 * می‌توانست نمره را پایین بیاورد، کاربری که یک بار ۹۰ گرفته دیگر هیچ‌وقت تمرین
 * نمی‌کرد — یعنی همان چیزی که کل این بخش برایش ساخته شده از بین می‌رفت.
 * شمارنده‌ی attempts جداست، پس «یک‌بار شانسی» از «ده‌بار تمرین» قابل تشخیص است.
 */
export function mergeProgress(existing, score, now = new Date()) {
  const best = Math.max(Number(existing?.score) || 0, score);
  return {
    score: best,
    attempts: (Number(existing?.attempts) || 0) + 1,
    lastPracticed: now,
    nextReviewAt: nextReviewAt(score, now),
  };
}

/**
 * درس‌هایی که همین حالا باید مرور شوند.
 *
 * بدون این، «مسیر مهارت» فقط یک فهرست است. با این، صفحه می‌تواند بگوید امروز
 * چه چیزی سررسید شده — که تفاوت بین یک دوره‌ی آموزشی و یک تمرینِ ماندگار است.
 */
export function dueForReview(lessons, progressBySkill, now = new Date()) {
  return lessons.filter((l) => {
    const p = progressBySkill[l.skill];
    if (!p || !p.nextReviewAt) return false;
    return new Date(p.nextReviewAt).getTime() <= now.getTime();
  });
}
