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
  publicLesson, gradeQuiz, mergeProgress, PASS_THRESHOLD,
} from '../services/lessonQuiz.js';
import { normalizeCriteria, validateLine, scoreDrawing } from '../services/exerciseScore.js';
import { PRACTICE_KINDS, scoreRubric } from '../services/practiceRubric.js';
import { lessonState, mergeStage, completionUpdate, practiceAccessDecision } from '../services/educationProgress.js';
import { cached } from '../services/ttlCache.js';
import { randomUUID } from 'node:crypto';
import { selectQuizQuestions, optionOrders, sessionPayload, extractWeaknesses } from '../services/quizSession.js';
import { dominantDifficulty, spacedReviewSchedule } from '../services/spacedReview.js';

// فهرست دوره‌ها فقط با انتشار/ویرایش ادمین عوض می‌شود. سی ثانیه به‌اندازه‌ی کافی
// کوتاه است که تغییرِ ادمین تقریباً بلافاصله دیده شود، و به‌اندازه‌ی کافی بلند
// که هجومِ باز شدنِ سایت را جمع کند.
const COURSE_CACHE_MS = 30_000;

const router = Router();
router.use(authMiddleware);

/** پیشرفت کاربر، به‌صورت نقشه‌ی مهارت → وضعیت. */
async function progressMap(userId) {
  const rows = await prisma.skillProgress.findMany({ where: { userId } });
  return rows.reduce((acc, r) => { acc[r.skill] = r; return acc; }, {});
}

const lessonProgressMap = async (userId) => (await prisma.lessonProgress.findMany({ where: { userId } }))
  .reduce((acc, row) => { acc[row.lessonId] = row; return acc; }, {});

const availableOf = (lesson) => ({
  theory: (lesson._count?.questionLinks ?? lesson.questions?.length ?? 0) > 0,
  practice: (lesson._count?.exercises ?? lesson.exercises?.length ?? 0) > 0,
  arena: (lesson._count?.scenarios ?? lesson.scenarios?.length ?? 0) > 0,
});

async function isLessonUnlocked(userId, lesson) {
  const previous = await prisma.lesson.findFirst({
    where: { courseId: lesson.courseId, published: true, order: { lt: lesson.order } },
    orderBy: { order: 'desc' }, select: { id: true },
  });
  if (!previous) return true;
  const progress = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId: previous.id } }, select: { completedAt: true },
  });
  return Boolean(progress?.completedAt);
}

async function refreshCompletion(userId, lesson, progress) {
  const available = availableOf(lesson);
  const update = completionUpdate(progress, lesson, available);
  return prisma.lessonProgress.update({ where: { userId_lessonId: { userId, lessonId: lesson.id } }, data: update });
}

/**
 * کل مسیر: دوره‌ها، درس‌ها، و اینکه کاربر کجای کار است.
 *
 * درس‌های منتشرنشده اصلاً کوئری نمی‌شوند — نه اینکه گرفته و بعد فیلتر شوند.
 */
router.get('/path', async (req, res, next) => {
  try {
    const userId = req.user.userId;

    // ⚡ این کوئری برای همه‌ی کاربران دقیقاً یک نتیجه دارد و هر کاربر هنگام باز
    // کردن سایت صدایش می‌زند. در تست بار با ۵۰۰ کاربر، همین یک مسیر p50 حدود
    // ۱۰ ثانیه شد — چون ۵۰۰ بار همان کارِ سنگین انجام می‌شد.
    // پیشرفتِ خودِ کاربر (پایین) هیچ‌وقت کش نمی‌شود.
    const courses = await cached('education:path:courses', COURSE_CACHE_MS, () => prisma.course.findMany({
      where: { published: true },
      orderBy: { order: 'asc' },
      include: {
        lessons: {
          where: { published: true },
          orderBy: { order: 'asc' },
          include: { _count: { select: { questionLinks: { where: { question: { status: 'published' } } }, exercises: { where: { published: true } }, scenarios: { where: { published: true } } } } },
        },
      },
    }));

    const progress = await progressMap(userId);
    const lessonProgress = await lessonProgressMap(userId);

    const shaped = courses.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      lessons: c.lessons.map((l, index, lessons) => {
        const previous = index === 0 ? null : lessonProgress[lessons[index - 1].id];
        const detailed = lessonProgress[l.id] ?? null;
        const available = availableOf(l);
        const state = lessonState({ progress: detailed ?? {}, lesson: l, hasQuiz: available.theory, hasPractice: available.practice, hasArena: available.arena, previousCompleted: index === 0 || Boolean(previous?.completedAt) });
        return ({
        ...publicLesson({ ...l, questions: [] }, { progress: progress[l.skill] ?? null }),
        // body در فهرست فرستاده نمی‌شود؛ متن کامل درس می‌تواند چند کیلوبایت باشد
        // و در این صفحه فقط عنوان و خلاصه دیده می‌شود.
        body: null,
        questionCount: l._count.questionLinks,
        exerciseCount: l._count.exercises,
        scenarioCount: l._count.scenarios,
        estimatedMinutes: l.estimatedMinutes,
        lessonProgress: detailed,
        state,
      }); }),
    }));

    const allLessons = shaped.flatMap((c) => c.lessons);
    const due = allLessons.filter((l) => l.state.due);

    res.json({
      courses: shaped,
      dueLessonIds: due.map((l) => l.id),
      passThreshold: PASS_THRESHOLD,
      summary: {
        totalLessons: allLessons.length,
        completedLessons: allLessons.filter((l) => l.state.complete).length,
        remainingStages: allLessons.reduce((n, l) => n + ['content','theory','practice','arena'].filter((s) => l.state.required?.[s] !== false && !l.state.passed?.[s]).length, 0),
        dueReviews: due.length,
        lastActivityAt: Object.values(lessonProgress).map((p) => p.lastActivityAt).filter(Boolean).sort().at(-1) ?? null,
        continueLessonId: allLessons.find((l) => !l.state.locked && !l.state.complete)?.id ?? allLessons[0]?.id ?? null,
      },
    });
  } catch (err) { next(err); }
});

/** مرورهای سررسیدشده؛ سؤال‌ها همچنان بدون پاسخ درست ارسال می‌شوند. */
router.get('/reviews/today', async (req, res, next) => {
  try {
    const now = new Date();
    const rows = await prisma.lessonProgress.findMany({
      where: { userId: req.user.userId, completedAt: { not: null }, nextReviewAt: { lte: now } },
      orderBy: { nextReviewAt: 'asc' },
      include: { lesson: { include: { course: { select: { title: true } } } } },
    });
    res.json({
      generatedAt: now,
      reviews: rows.map((row) => ({
        lessonId: row.lessonId, title: row.lesson.title, courseTitle: row.lesson.course.title,
        dueAt: row.nextReviewAt, score: row.overallScore,
        weakStage: [['theory', row.theoryLast], ['practice', row.practiceLast], ['arena', row.arenaLast]].filter(([, score]) => score != null).sort((a, b) => a[1] - b[1])[0]?.[0] ?? 'theory',
      })),
    });
  } catch (err) { next(err); }
});

/** یک درس با متن کامل و سؤال‌های بی‌پاسخ. */
router.get('/lessons/:id', async (req, res, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({
      where: { id: req.params.id, published: true, course: { published: true } },
      include: {
        questionLinks: { where: { question: { status: 'published' } }, include: { question: true }, orderBy: { order: 'asc' } },
        exercises: { where: { published: true }, orderBy: { order: 'asc' } },
        scenarios: { where: { published: true }, orderBy: { createdAt: 'asc' }, select: { id: true, title: true } },
        _count: { select: { questionLinks: { where: { question: { status: 'published' } } }, exercises: { where: { published: true } }, scenarios: { where: { published: true } } } },
      },
    });
    if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });
    lesson.questions = lesson.questionLinks.map((l) => l.question);

    const progress = await prisma.skillProgress.findUnique({
      where: { userId_skill: { userId: req.user.userId, skill: lesson.skill } },
    });

    const detailed = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: req.user.userId, lessonId: lesson.id } } });
    const previous = await prisma.lesson.findFirst({ where: { courseId: lesson.courseId, published: true, order: { lt: lesson.order } }, orderBy: { order: 'desc' }, select: { id: true } });
    const previousProgress = previous ? await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: req.user.userId, lessonId: previous.id } } }) : null;
    const available = availableOf(lesson);
    const state = lessonState({ progress: detailed ?? {}, lesson, hasQuiz: available.theory, hasPractice: available.practice, hasArena: available.arena, previousCompleted: !previous || Boolean(previousProgress?.completedAt) });
    if (state.locked) return res.status(423).json({ error: 'ابتدا درس قبلی را کامل کن.' });

    let quizSession = await prisma.quizSession.findFirst({ where: { userId: req.user.userId, lessonId: lesson.id, status: 'active' }, orderBy: { startedAt: 'desc' } });
    let sessionQuestions = [];
    if (lesson.questions.length > 0) {
      if (!quizSession) {
        const completed = await prisma.quizSession.findMany({ where: { userId: req.user.userId, lessonId: lesson.id, status: 'completed' }, select: { questionIds: true } });
        const seen = completed.flatMap((s) => Array.isArray(s.questionIds) ? s.questionIds : []);
        const lastAttempt = await prisma.quizAttempt.findFirst({ where: { userId: req.user.userId, lessonId: lesson.id }, orderBy: { createdAt: 'desc' }, select: { passed: true, weaknesses: true } });
        const focus = lastAttempt && !lastAttempt.passed && Array.isArray(lastAttempt.weaknesses) ? lastAttempt.weaknesses : [];
        const seed = randomUUID();
        sessionQuestions = selectQuizQuestions(lesson.questions, seen, seed, 10, focus);
        quizSession = await prisma.quizSession.create({ data: { userId: req.user.userId, lessonId: lesson.id, seed, focus, questionIds: sessionQuestions.map((q) => q.id), optionOrders: optionOrders(sessionQuestions, seed) } });
      } else {
        const ids = Array.isArray(quizSession.questionIds) ? quizSession.questionIds : [];
        const byId = new Map(lesson.questions.map((q) => [q.id, q]));
        sessionQuestions = ids.map((id) => byId.get(id)).filter(Boolean);
      }
    }

    // پیشرفتِ هر تمرین جدا — کلاینت با همین تصمیم می‌گیرد کدام تمرین را بعدی
    // نشان بدهد (به‌جای فهرست آزادِ همه‌ی تمرین‌ها). به توضیحِ practiceAttempts
    // در پایینِ همین فایل نگاه کن.
    const exerciseProgressRows = lesson.exercises.length
      ? await prisma.exerciseProgress.findMany({ where: { userId: req.user.userId, exerciseId: { in: lesson.exercises.map((e) => e.id) } } })
      : [];
    const exerciseProgressById = new Map(exerciseProgressRows.map((p) => [p.exerciseId, p]));

    res.json({
      lesson: publicLesson(lesson, { progress }),
      lessonProgress: detailed,
      state,
      thresholds: { theory: lesson.quizPassScore, practice: lesson.exercisePassScore, arena: lesson.arenaPassScore },
      quizSessionId: quizSession?.id ?? null,
      questions: quizSession ? sessionPayload(quizSession, sessionQuestions) : [],
      // ⚠️ فقط شناسه و عنوان. معیارها (که نقاط کلیدی داخلشان است) اینجا نمی‌آیند
      // و حتی در مسیر خودِ تمرین هم فیلتر می‌شوند.
      exercises: lesson.exercises.map((e) => ({
        id: e.id, kind: e.kind, title: e.title, required: e.required, order: e.order,
        attempts: exerciseProgressById.get(e.id)?.attempts ?? 0,
        passedAt: exerciseProgressById.get(e.id)?.passedAt ?? null,
      })),
      scenarios: lesson.scenarios,
    });
  } catch (err) { next(err); }
});

/** اعلام صریح مطالعه محتوا؛ تا قبل از آن آزمون باز نمی‌شود. */
router.post('/lessons/:id/read', async (req, res, next) => {
  try {
    const lesson = await prisma.lesson.findFirst({ where: { id: req.params.id, published: true, course: { published: true } } });
    if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });
    if (!await isLessonUnlocked(req.user.userId, lesson)) return res.status(423).json({ error: 'ابتدا درس قبلی را کامل کن.' });
    const now = new Date();
    const progress = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: req.user.userId, lessonId: lesson.id } },
      create: { userId: req.user.userId, lessonId: lesson.id, contentCompletedAt: now, lastActivityAt: now },
      update: { contentCompletedAt: now, lastActivityAt: now },
    });
    res.json({ progress });
  } catch (err) { next(err); }
});

/** ثبت نمایش idempotent است؛ Refresh و عقب/جلو رفتن آمار را باد نمی‌کند. */
router.post('/quiz-sessions/:sessionId/questions/:questionId/view', async (req, res, next) => {
  try {
    const session = await prisma.quizSession.findFirst({ where: { id: req.params.sessionId, userId: req.user.userId, status: 'active' }, select: { questionIds: true } });
    if (!session || !Array.isArray(session.questionIds) || !session.questionIds.includes(req.params.questionId)) return res.status(404).json({ error: 'سؤال در این جلسه نیست.' });
    await prisma.questionExposure.upsert({ where: { sessionId_questionId: { sessionId: req.params.sessionId, questionId: req.params.questionId } }, create: { sessionId: req.params.sessionId, questionId: req.params.questionId, userId: req.user.userId }, update: {} });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.post('/questions/:questionId/report', async (req, res, next) => {
  try {
    const reason = String(req.body?.reason || '').trim(); const detail = String(req.body?.detail || '').trim();
    if (!['ambiguous', 'incorrect', 'outdated', 'other'].includes(reason) || detail.length > 500) return res.status(400).json({ error: 'گزارش معتبر نیست.' });
    const visible = await prisma.questionExposure.findFirst({ where: { questionId: req.params.questionId, userId: req.user.userId }, select: { id: true } });
    if (!visible) return res.status(403).json({ error: 'فقط سؤالی را که دیده‌ای می‌توانی گزارش کنی.' });
    await prisma.questionReport.upsert({ where: { questionId_userId: { questionId: req.params.questionId, userId: req.user.userId } }, create: { questionId: req.params.questionId, userId: req.user.userId, reason, detail: detail || null }, update: { reason, detail: detail || null, createdAt: new Date() } });
    res.json({ ok: true });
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
      include: {
        questionLinks: { where: { question: { status: 'published' } }, include: { question: true }, orderBy: { order: 'asc' } },
        _count: { select: { questionLinks: { where: { question: { status: 'published' } } }, exercises: { where: { published: true } }, scenarios: { where: { published: true } } } },
      },
    });
    if (!lesson) return res.status(404).json({ error: 'درس یافت نشد.' });
    lesson.questions = lesson.questionLinks.map((l) => l.question);
    if (!await isLessonUnlocked(req.user.userId, lesson)) return res.status(423).json({ error: 'ابتدا درس قبلی را کامل کن.' });
    if (lesson.questions.length === 0) {
      return res.status(400).json({ error: 'این درس هنوز آزمونی ندارد.' });
    }

    const quizSession = await prisma.quizSession.findFirst({ where: { id: String(req.body?.quizSessionId || ''), userId: req.user.userId, lessonId: lesson.id, status: 'active' } });
    if (!quizSession) return res.status(409).json({ error: 'جلسه آزمون معتبر نیست؛ صفحه را تازه کن.' });
    const sessionIds = Array.isArray(quizSession.questionIds) ? quizSession.questionIds : [];
    const byId = new Map(lesson.questions.map((q) => [q.id, q]));
    const sessionQuestions = sessionIds.map((id) => byId.get(id)).filter(Boolean);
    if (sessionQuestions.length !== sessionIds.length) return res.status(409).json({ error: 'بانک سؤال تغییر کرده؛ آزمون را دوباره باز کن.' });

    const answers = req.body?.answers;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ error: 'پاسخ‌ها فرستاده نشد.' });
    }

    const detailed = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: req.user.userId, lessonId: lesson.id } } });
    if (!detailed?.contentCompletedAt) return res.status(423).json({ error: 'اول مطالعه درس را کامل کن.' });
    const graded = gradeQuiz(sessionQuestions, answers, lesson.quizPassScore);
    const userId = req.user.userId;
    const now = new Date();
    const weaknesses = extractWeaknesses(sessionQuestions, graded.results);
    const review = spacedReviewSchedule({
      score: graded.score, mistakes: graded.total - graded.correctCount,
      difficulty: dominantDifficulty(sessionQuestions), successfulReviews: Math.max(0, (detailed?.theoryAttempts ?? 0) - 1),
      attempts: (detailed?.theoryAttempts ?? 0) + 1, now,
    });
    const committed = await prisma.$transaction(async (tx) => {
      const claimed = await tx.quizSession.updateMany({ where: { id: quizSession.id, status: 'active' }, data: { status: 'completed', completedAt: now } });
      if (claimed.count !== 1) { const error = new Error('این آزمون قبلاً ثبت شده است.'); error.statusCode = 409; throw error; }
      await tx.quizAttempt.create({ data: { userId, lessonId: lesson.id, answers, score: graded.score, passed: graded.passed, weaknesses } });
      const exposures = await tx.questionExposure.findMany({ where: { sessionId: quizSession.id }, select: { questionId: true, viewedAt: true } });
      const viewedAt = new Map(exposures.map((x) => [x.questionId, x.viewedAt]));
      await Promise.all(graded.results.map((r) => {
        // زمان مرجع فقط ساعت دیتابیس/سرور است؛ عدد ارسالی مرورگر عمداً نادیده گرفته می‌شود.
        const responseMs = Math.min(3_600_000, Math.max(0, now.getTime() - (viewedAt.get(r.id)?.getTime() ?? now.getTime())));
        return tx.questionExposure.upsert({
          where: { sessionId_questionId: { sessionId: quizSession.id, questionId: r.id } },
          create: { sessionId: quizSession.id, questionId: r.id, userId, viewedAt: now, answeredAt: now, isCorrect: r.isCorrect, responseMs },
          update: { answeredAt: now, isCorrect: r.isCorrect, responseMs },
        });
      }));
      let savedDetailed = await tx.lessonProgress.update({ where: { userId_lessonId: { userId, lessonId: lesson.id } }, data: { ...mergeStage(detailed, 'theory', graded.score, lesson.quizPassScore, now), nextReviewAt: review.nextReviewAt } });
      savedDetailed = await tx.lessonProgress.update({ where: { userId_lessonId: { userId, lessonId: lesson.id } }, data: completionUpdate(savedDetailed, lesson, availableOf(lesson)) });
      const existing = await tx.skillProgress.findUnique({ where: { userId_skill: { userId, skill: lesson.skill } } });
      const next_ = mergeProgress(existing, graded.score);
      const saved = await tx.skillProgress.upsert({ where: { userId_skill: { userId, skill: lesson.skill } }, update: next_, create: { userId, skill: lesson.skill, ...next_ } });
      return { savedDetailed, saved };
    });
    const { savedDetailed, saved } = committed;

    res.json({
      score: graded.score,
      correctCount: graded.correctCount,
      total: graded.total,
      passed: graded.passed,
      passThreshold: lesson.quizPassScore,
      results: graded.results,
      weaknesses,
      review: { intervalDays: review.intervalDays, nextReviewAt: review.nextReviewAt },
      progress: {
        score: saved.score,
        bestScore: savedDetailed.theoryBest,
        lastScore: savedDetailed.theoryLast,
        attempts: saved.attempts,
        nextReviewAt: savedDetailed.nextReviewAt,
        // 🐛 «رکورد شخصی» جدا از نمره‌ی همین بار گزارش می‌شود، وگرنه کاربری که
        // این بار ضعیف بوده ولی رکوردش بالاست فکر می‌کند نمره‌اش عوض نشده.
        improved: graded.score >= saved.score,
      },
      lessonProgress: savedDetailed,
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
      include: {
        dataset: true,
        lesson: {
          select: {
            id: true, courseId: true, order: true, skill: true, title: true,
            quizPassScore: true, exercisePassScore: true,
            _count: { select: { questionLinks: { where: { question: { status: 'published' } } } } },
          },
        },
      },
    });
    if (!exercise) return res.status(404).json({ error: 'تمرین یافت نشد.' });
    if (!await isLessonUnlocked(req.user.userId, exercise.lesson)) return res.status(423).json({ error: 'ابتدا درس قبلی را کامل کن.' });
    const progress = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: req.user.userId, lessonId: exercise.lesson.id } } });
    const access = practiceAccessDecision(progress ?? {}, exercise.lesson._count.questionLinks > 0, exercise.lesson.quizPassScore);
    if (!access.allowed) return res.status(423).json({ error: access.message, code: access.code });

    const candles = Array.isArray(exercise.dataset?.candles) ? exercise.dataset.candles : [];
    const isRubric = PRACTICE_KINDS.includes(exercise.kind);
    // ⚠️ برای تمرینِ رقمی فقط کلید/برچسب/واحدِ هر ردیف می‌رود — expected و
    // tolerance دقیقاً همان جواب‌اند و هیچ‌وقت نباید پیش از ارسالِ کاربر بیرون بروند.
    const rubricShape = isRubric
      ? { rubric: (Array.isArray(exercise.criteria?.rubric) ? exercise.criteria.rubric : []).map((r) => ({ key: r.key, labelFa: r.labelFa, unit: r.unit ?? null })) }
      : (() => {
        const c = normalizeCriteria(exercise.criteria);
        return {
          direction: c.direction,
          tolerancePercent: c.tolerancePercent,
          // تعداد نقاط گفته می‌شود، نه خودشان: «سه کف را وصل کن» راهنمایی است،
          // «کف‌ها در کندل ۸ و ۳۴ و ۶۲ هستند» جواب است.
          pivotCount: c.pivots.length,
        };
      })();

    res.json({
      exercise: {
        id: exercise.id,
        kind: exercise.kind,
        title: exercise.title,
        prompt: exercise.prompt,
        lesson: exercise.lesson,
        ...rubricShape,
      },
      candles,
      source: exercise.dataset?.source ?? 'داده نمونه آموزشی',
      progress: await prisma.exerciseProgress.findUnique({ where: { userId_exerciseId: { userId: req.user.userId, exerciseId: exercise.id } } }).then((p) => ({ best: p?.bestScore ?? null, last: p?.lastScore ?? null, attempts: p?.attempts ?? 0, passedAt: p?.passedAt ?? null })),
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
      include: {
        dataset: true,
        lesson: { include: { _count: { select: { questionLinks: { where: { question: { status: 'published' } } }, exercises: { where: { published: true } }, scenarios: { where: { published: true } } } } } },
      },
    });
    if (!exercise) return res.status(404).json({ error: 'تمرین یافت نشد.' });
    if (!await isLessonUnlocked(req.user.userId, exercise.lesson)) return res.status(423).json({ error: 'ابتدا درس قبلی را کامل کن.' });
    const detailed = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: req.user.userId, lessonId: exercise.lesson.id } } });
    const access = practiceAccessDecision(detailed ?? {}, exercise.lesson._count.questionLinks > 0, exercise.lesson.quizPassScore);
    if (!access.allowed) return res.status(423).json({ error: access.message, code: access.code });

    const candles = Array.isArray(exercise.dataset?.candles) ? exercise.dataset.candles : [];
    const isRubric = PRACTICE_KINDS.includes(exercise.kind);
    const check = isRubric ? { ok: true, line: null } : validateLine(req.body?.line, candles.length);
    if (!check.ok) return res.status(400).json({ error: check.error });
    let graded;
    try { graded = isRubric ? scoreRubric(req.body?.submission, exercise.criteria) : scoreDrawing({ line: check.line, candles, criteria: exercise.criteria }); }
    catch (error) { if (error?.message === 'RUBRIC_REQUIRED') return res.status(422).json({ error: 'Rubric عددی تمرین تنظیم نشده است.' }); throw error; }
    const exercisePassed = graded.score >= exercise.lesson.exercisePassScore;
    const attempt = await prisma.attempt.create({ data: { userId: req.user.userId, exerciseId: exercise.id, score: graded.score, breakdown: { ...graded.breakdown, feedback: graded.feedback, ...(check.line ? { line: check.line } : {}) }, finishedAt: new Date() } });
    const exerciseProgress = await prisma.exerciseProgress.upsert({
      where: { userId_exerciseId: { userId: req.user.userId, exerciseId: exercise.id } },
      create: { userId: req.user.userId, exerciseId: exercise.id, bestScore: graded.score, lastScore: graded.score, attempts: 1, passedAt: exercisePassed ? new Date() : null },
      update: { bestScore: { set: Math.max(graded.score, (await prisma.exerciseProgress.findUnique({ where: { userId_exerciseId: { userId: req.user.userId, exerciseId: exercise.id } } }))?.bestScore ?? 0) }, lastScore: graded.score, attempts: { increment: 1 }, ...(exercisePassed ? { passedAt: new Date() } : {}) },
    });
    // ⚠️ قانونِ قبولیِ تمرین: پاس‌کردنِ *هر یک* از تمرین‌های درس کافی است، نه
    // همه‌شان. mergeStage همین الان روی همین ارسال practicePassedAt را ثبت
    // می‌کند اگر نمره از کف گذشته باشد — و چون آن مهر یک‌بار ثبت شود دیگر پس
    // گرفته نمی‌شود، نیازی به شمردنِ «همه‌ی تمرین‌های اجباری» نیست. طراحی عمدی
    // است: کاربر تمرین ۱ را می‌بیند؛ غلط بود، تمرین ۲ (نسخه‌ی دیگر) نشان داده
    // می‌شود؛ هر کدام را پاس کند، مرحله‌ی تمرین تمام است.
    let savedDetailed = await prisma.lessonProgress.update({
      where: { userId_lessonId: { userId: req.user.userId, lessonId: exercise.lesson.id } },
      data: mergeStage(detailed, 'practice', graded.score, exercise.lesson.exercisePassScore),
    });
    savedDetailed = await refreshCompletion(req.user.userId, exercise.lesson, savedDetailed);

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

    res.json({ ...graded, passed: exercisePassed, passThreshold: exercise.lesson.exercisePassScore, attemptId: attempt.id, progress, exerciseProgress, lessonProgress: savedDetailed });
  } catch (err) { next(err); }
});

export default router;
