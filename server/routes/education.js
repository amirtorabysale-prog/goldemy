/**
 * Goldemy — مسیر آموزش مهارت (سمت کاربر)
 *
 * تا پیش از این، همه‌ی سیستم آموزش فقط سمت ادمین وجود داشت: می‌شد درس و سناریو
 * ساخت ولی هیچ دری به آن باز نبود. این فایل همان در است.
 *
 * ⚠️ هیچ چیزِ منتشرنشده از اینجا بیرون نمی‌رود، و پاسخِ درستِ آزمون فقط *پس از*
 * ارسال کاربر برمی‌گردد. هر دو قاعده در server/services/lessonQuiz.js اجرا
 * می‌شوند تا در یک جا متمرکز بمانند.
 */

import { Router } from 'express';
import prisma from '../config/db.js';
import { authMiddleware } from '../middleware/auth.js';
import {
  publicLesson, publicQuestion, gradeQuiz, mergeProgress, dueForReview, PASS_THRESHOLD,
} from '../services/lessonQuiz.js';
import { normalizeCriteria, validateLine, scoreDrawing } from '../services/exerciseScore.js';

const router = Router();
router.use(authMiddleware);

/** پیشرفت کاربر، به‌صورت نقشه‌ی مهارت → وضعیت. */
async function progressMap(userId) {
  const rows = await prisma.skillProgress.findMany({ where: { userId } });
  return rows.reduce((acc, r) => { acc[r.skill] = r; return acc; }, {});
}

/**
 * کل مسیر: دوره‌ها، درس‌ها، و اینکه کاربر کجای کار است.
 *
 * درس‌های منتشرنشده اصلاً کوئری نمی‌شوند — نه اینکه گرفته و بعد فیلتر شوند.
 */
router.get('/path', async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const courses = await prisma.course.findMany({
      where: { published: true },
      orderBy: { order: 'asc' },
      include: {
        lessons: {
          where: { published: true },
          orderBy: { order: 'asc' },
          include: { _count: { select: { questions: true } } },
        },
      },
    });

    const progress = await progressMap(userId);

    const shaped = courses.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      lessons: c.lessons.map((l) => ({
        ...publicLesson({ ...l, questions: [] }, { progress: progress[l.skill] ?? null }),
        // body در فهرست فرستاده نمی‌شود؛ متن کامل درس می‌تواند چند کیلوبایت باشد
        // و در این صفحه فقط عنوان و خلاصه دیده می‌شود.
        body: null,
        questionCount: l._count.questions,
      })),
    }));

    const allLessons = shaped.flatMap((c) => c.lessons);
    const due = dueForReview(allLessons, progress);

    res.json({
      courses: shaped,
      dueLessonIds: due.map((l) => l.id),
      passThreshold: PASS_THRESHOLD,
    });
  } catch (err) { next(err); }
});

/** یک درس با متن کامل و سؤال‌های بی‌پاسخ. */
router.get('/lessons/:id', async (req, res, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: { id: req.params.id, published: true, course: { published: true } },
      include: {
        questions: { orderBy: { order: 'asc' } },
        exercises: { orderBy: { order: 'asc' } },
      },
    });
    if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });

    const progress = await prisma.skillProgress.findUnique({
      where: { userId_skill: { userId: req.user.userId, skill: lesson.skill } },
    });

    res.json({
      lesson: publicLesson(lesson, { progress }),
      questions: lesson.questions.map(publicQuestion),
      // ⚠️ فقط شناسه و عنوان. معیارها (که نقاط کلیدی داخلشان است) اینجا نمی‌آیند
      // و حتی در مسیر خودِ تمرین هم فیلتر می‌شوند.
      exercises: lesson.exercises.map((e) => ({ id: e.id, kind: e.kind, title: e.title })),
    });
  } catch (err) { next(err); }
});

/**
 * ارسال پاسخ‌های آزمون.
 *
 * ⚠️ نمره‌دهی روی سرور انجام می‌شود و پاسخ‌های درست از دیتابیس خوانده می‌شوند،
 * نه از چیزی که کلاینت فرستاده. این تنها جایی است که `correct` بیرون می‌رود و
 * همین‌جا هم فقط *بعد از* ثبت پاسخ.
 */
router.post('/lessons/:id/quiz', async (req, res, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: { id: req.params.id, published: true, course: { published: true } },
      include: { questions: { orderBy: { order: 'asc' } } },
    });
    if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });
    if (lesson.questions.length === 0) {
      return res.status(400).json({ error: 'این درس هنوز آزمونی ندارد.' });
    }

    const answers = req.body?.answers;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ error: 'پاسخ‌ها فرستاده نشد.' });
    }

    const graded = gradeQuiz(lesson.questions, answers);
    const userId = req.user.userId;

    const existing = await prisma.skillProgress.findUnique({
      where: { userId_skill: { userId, skill: lesson.skill } },
    });
    const next_ = mergeProgress(existing, graded.score);

    const saved = await prisma.skillProgress.upsert({
      where: { userId_skill: { userId, skill: lesson.skill } },
      update: next_,
      create: { userId, skill: lesson.skill, ...next_ },
    });

    res.json({
      score: graded.score,
      correctCount: graded.correctCount,
      total: graded.total,
      passed: graded.passed,
      passThreshold: PASS_THRESHOLD,
      results: graded.results,
      progress: {
        score: saved.score,
        attempts: saved.attempts,
        nextReviewAt: saved.nextReviewAt,
        // 🐛 «رکورد شخصی» جدا از نمره‌ی همین بار گزارش می‌شود، وگرنه کاربری که
        // این بار ضعیف بوده ولی رکوردش بالاست فکر می‌کند نمره‌اش عوض نشده.
        improved: graded.score >= saved.score,
      },
    });
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════
// تمرین رسم
// ══════════════════════════════════════════════

/**
 * تمرین با داده‌ی چارتش.
 *
 * ⚠️ `criteria` هرگز کامل فرستاده نمی‌شود. داخلش `pivots` است — یعنی دقیقاً
 * همان کف‌هایی که کاربر باید خودش پیدا کند. فرستادنش مثل چاپ کردن جواب روی
 * ورقه‌ی امتحان بود. فقط جهت و تلورانس بیرون می‌روند، که راهنمایی‌اند نه جواب.
 */
router.get('/exercises/:id', async (req, res, next) => {
  try {
    const exercise = await prisma.exercise.findFirst({
      where: { id: req.params.id, lesson: { published: true, course: { published: true } } },
      include: { dataset: true, lesson: { select: { id: true, skill: true, title: true } } },
    });
    if (!exercise) return res.status(404).json({ error: 'تمرین یافت نشد.' });

    const candles = Array.isArray(exercise.dataset?.candles) ? exercise.dataset.candles : [];
    const c = normalizeCriteria(exercise.criteria);

    res.json({
      exercise: {
        id: exercise.id,
        kind: exercise.kind,
        title: exercise.title,
        prompt: exercise.prompt,
        lesson: exercise.lesson,
        direction: c.direction,
        tolerancePercent: c.tolerancePercent,
        // تعداد نقاط گفته می‌شود، نه خودشان: «سه کف را وصل کن» راهنمایی است،
        // «کف‌ها در کندل ۸ و ۳۴ و ۶۲ هستند» جواب است.
        pivotCount: c.pivots.length,
      },
      candles,
      source: exercise.dataset?.source ?? null,
    });
  } catch (err) { next(err); }
});

/**
 * ثبت رسم و گرفتن نمره.
 *
 * ⚠️ نمره‌دهی کامل روی سرور است و معیارها از دیتابیس خوانده می‌شوند، نه از چیزی
 * که کلاینت فرستاده.
 */
router.post('/exercises/:id/submit', async (req, res, next) => {
  try {
    const exercise = await prisma.exercise.findFirst({
      where: { id: req.params.id, lesson: { published: true, course: { published: true } } },
      include: { dataset: true, lesson: { select: { skill: true } } },
    });
    if (!exercise) return res.status(404).json({ error: 'تمرین یافت نشد.' });

    const candles = Array.isArray(exercise.dataset?.candles) ? exercise.dataset.candles : [];
    const check = validateLine(req.body?.line, candles.length);
    if (!check.ok) return res.status(400).json({ error: check.error });

    const graded = scoreDrawing({ line: check.line, candles, criteria: exercise.criteria });

    // مهارت درس هم به‌روز می‌شود — تمرین رسم و آزمون مفهومی هر دو همان مهارت را
    // می‌سنجند، پس نباید دو جای جدا شمرده شوند.
    let progress = null;
    if (exercise.lesson?.skill) {
      const userId = req.user.userId;
      const existing = await prisma.skillProgress.findUnique({
        where: { userId_skill: { userId, skill: exercise.lesson.skill } },
      });
      const next_ = mergeProgress(existing, graded.score);
      const saved = await prisma.skillProgress.upsert({
        where: { userId_skill: { userId, skill: exercise.lesson.skill } },
        update: next_,
        create: { userId, skill: exercise.lesson.skill, ...next_ },
      });
      progress = { score: saved.score, attempts: saved.attempts, nextReviewAt: saved.nextReviewAt };
    }

    res.json({ ...graded, progress });
  } catch (err) { next(err); }
});

export default router;
