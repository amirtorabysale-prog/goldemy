/**
 * Goldemy — میدان تصمیم (سمت کاربر)
 *
 * سناریوهایی که ادمین می‌سازد تا اینجا هیچ دری به کاربر نداشتند. این فایل آن در
 * است: شروع تلاش، جلو بردن کندل‌ها، تصمیم گرفتن، و نمره گرفتن.
 *
 * ⚠️ سه قاعده‌ای که در scenarioAttempt.js نوشته شده، اینجا *اجرا* می‌شوند:
 * نشانگر فقط روی سرور جلو می‌رود، هیچ کندلِ آینده‌ای فرستاده نمی‌شود، و راز
 * سناریو تا پایان بسته می‌ماند. هر مسیری که کندل برمی‌گرداند باید از
 * attemptPayload رد شود — دور زدنش یعنی لو رفتن آینده.
 *
 * ⚠️ معامله‌ها در جدول ScenarioTrade می‌نشینند، نه Trade. این جداسازی *ساختاری*
 * است نه با فیلتر: کاربری که در تمرینِ FOMO عمداً بد معامله می‌کند نباید در
 * Trading DNA واقعی‌اش برچسب بخورد یا موجودی واقعی‌اش عوض شود.
 */

import { Router } from 'express';
import prisma from '../config/db.js';
import { authMiddleware } from '../middleware/auth.js';
import { practiceImportLimiter } from '../middleware/rateLimiter.js';
import {
  MODES, EVENT_KINDS, attemptPayload, advanceCursor,
  priceAtCursor, visibleCandles, contextCandles, scenarioLength, validateAttemptPlan,
  canFinishAttempt, arenaPassThreshold,
} from '../services/scenarioAttempt.js';
import { scoreAttempt, isFomoEntry } from '../services/scenarioScore.js';
import { scoreArenaAnalysis } from '../services/arenaAnalysis.js';
import { attemptConfiguration, createScenarioSnapshot } from '../services/scenarioVersion.js';
import { mergeStage, completionUpdate, stagePassed } from '../services/educationProgress.js';
import { validateReplayOrder } from '../services/replayTrading.js';
import { assessCandleQuality, importHistory, INTERVALS, MAX_DATASET_CANDLES, MIN_SCENARIO_CANDLES } from '../services/goldHistory.js';
import { loadPlanUser, limitsFor } from '../services/plans.js';
import { MemoryEngine } from '../services/MemoryEngine.js';
import { detectPatterns } from '../services/patterns.js';
import { biasToSide, buildTradingTwin } from '../services/tradingTwin.js';

import { cached } from '../services/ttlCache.js';

const router = Router();

/** فهرستِ سناریوها کند تغییر می‌کند؛ ادمین که منتشر کند حداکثر یک دقیقه طول می‌کشد. */
const CATALOG_CACHE_MS = 60_000;

router.use(authMiddleware);

/** نشانگرِ داخلیِ سناریوهای «تمرین آزاد» — هیچ‌وقت به مرورگر لو نمی‌رود مگر پس از پایان (fullScenario). */
const FREE_PRACTICE_BEHAVIOR = 'free-practice';

/** سرمایه‌ی تمرینی هر تلاش. ثابت است تا نمره‌ی همه با یک مقیاس سنجیده شود. */
export const ARENA_BALANCE = 25_000_000;

/** حداکثر اهرم در میدان تصمیم — همان سقف سایت. */
const MAX_LEVERAGE = 5;

/** تلاشِ کاربر را با سناریو و دیتاستش می‌آورد، یا null. */
async function loadAttempt(attemptId, userId) {
  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, userId },
    include: {
      scenario: { include: { dataset: true, lesson: { select: { arenaPassScore: true } } } },
      trades: { orderBy: { createdAt: 'asc' } },
      events: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!attempt?.scenario) return null;
  const configured = attemptConfiguration(attempt);
  attempt.scenario = {
    ...attempt.scenario,
    ...configured.scenario,
    dataset: configured.dataset,
    lesson: attempt.scenario.lesson
      ? { ...attempt.scenario.lesson, arenaPassScore: configured.scoring.passThreshold ?? attempt.scenario.lesson.arenaPassScore }
      : null,
  };
  attempt.scoring = configured.scoring;
  return attempt;
}

/** معامله‌ی باز — در هر لحظه حداکثر یکی. */
const openTradeOf = (attempt) => attempt.trades.find((t) => t.status === 'open') ?? null;

/** سود و زیان یک معامله‌ی باز در قیمت فعلی. */
function unrealized(trade, price) {
  if (!trade || price == null) return 0;
  const diff = trade.type === 'buy' ? price - trade.entryPrice : trade.entryPrice - price;
  return Math.round(diff * trade.goldAmount);
}

const realizedPnl = (trades) =>
  trades.filter((t) => t.status === 'closed').reduce((s, t) => s + (t.pnl ?? 0), 0);

/** پاسخ کامل و یکسان برای شروع، بازیابی و درخواست تکراری قفل برنامه. */
function attemptState(attempt) {
  const { scenario } = attempt;
  const price = attempt.status === 'ACTIVE' ? priceAtCursor(scenario.dataset, scenario, attempt.cursor) : null;
  const open = openTradeOf(attempt);
  return {
    ...attemptPayload({ attempt, scenario, dataset: scenario.dataset }),
    plan: attempt.plan,
    balance: ARENA_BALANCE + realizedPnl(attempt.trades),
    unrealized: unrealized(open, price),
    price,
    trades: attempt.trades,
    score: attempt.score,
    breakdown: attempt.breakdown,
    events: attempt.events,
  };
}

// ══════════════════════════════════════════════
// فهرست سناریوها
// ══════════════════════════════════════════════

/**
 * سناریوهای منتشرشده.
 *
 * ⚠️ فقط عنوان و طول برمی‌گردد. رفتار مورد آزمایش عمداً نیست — اگر کاربر پیش از
 * شروع بداند FOMO سنجیده می‌شود، دیگر رفتار طبیعی‌اش سنجیده نمی‌شود.
 */
router.get('/scenarios', async (req, res, next) => {
  try {
    // ⚠️ فهرستِ سناریوها و کیفیتِ داده‌شان برای همه‌ی کاربران یکسان است، ولی
    // هر درخواست کلِ کندل‌های هر دیتاست را از دیتابیس می‌کشید تا فقط کیفیت را
    // بسنجد. در تست ۵۰۰ کاربره p95 این مسیر به ۷.۶ ثانیه رسید. حالا این نیمه
    // یک بار ساخته و کش می‌شود؛ کندل‌ها اصلاً از کش بیرون نمی‌آیند.
    const { catalog, previousLessons } = await cached('arena:catalog', CATALOG_CACHE_MS, async () => {
      const rows = await prisma.scenario.findMany({
        where: { published: true, status: 'PUBLISHED', archivedAt: null },
        orderBy: { createdAt: 'asc' },
        include: {
          dataset: { select: { timeframe: true, source: true, candles: true } },
          lesson: { select: { id: true, title: true, skill: true, courseId: true, order: true, arenaPassScore: true, quizPassScore: true, exercisePassScore: true, exerciseRequired: true, _count: { select: { questionLinks: { where: { question: { status: 'published' } } }, exercises: { where: { published: true } } } } } },
        },
      });

      const lessons = await prisma.lesson.findMany({
        where: { published: true, OR: rows.filter((s) => s.lesson).map((s) => ({ courseId: s.lesson.courseId, order: { lt: s.lesson.order } })) },
        orderBy: { order: 'desc' }, select: { id: true, courseId: true, order: true },
      });

      return {
        previousLessons: lessons,
        catalog: rows.map((s) => {
          const quality = assessCandleQuality(s.dataset?.candles, (s.dataset?.timeframe ?? 1) * 60);
          return {
            id: s.id,
            title: s.title,
            lessonId: s.lessonId,
            lesson: s.lesson,
            length: scenarioLength(s),
            timeframe: s.dataset?.timeframe ?? 1,
            source: s.dataset?.source ?? null,
            passThreshold: arenaPassThreshold(s.lesson),
            dataQuality: {
              acceptable: quality.acceptable,
              coveragePercent: Math.round(quality.coverageRatio * 100),
              missingBars: quality.missingBars,
            },
          };
        }),
      };
    });

    const attempts = await prisma.attempt.findMany({
      where: { userId: req.user.userId, scenarioId: { in: catalog.map((r) => r.id) } },
      select: { id: true, scenarioId: true, score: true, finishedAt: true, startedAt: true },
    });

    const best = attempts.reduce((acc, a) => {
      if (a.finishedAt == null || a.score == null) return acc;
      acc[a.scenarioId] = Math.max(acc[a.scenarioId] ?? 0, a.score);
      return acc;
    }, {});

    const progress = await prisma.lessonProgress.findMany({
      where: { userId: req.user.userId, lessonId: { in: [
        ...catalog.map((s) => s.lessonId).filter(Boolean),
        ...previousLessons.map((l) => l.id),
      ] } },
    });

    res.json({
      scenarios: catalog.map((s) => {
        const lessonProgress = progress.find((p) => p.lessonId === s.lessonId);
        const previous = s.lesson && previousLessons.find((l) => l.courseId === s.lesson.courseId && l.order < s.lesson.order);
        const previousProgress = previous && progress.find((p) => p.lessonId === previous.id);
        let lockReason = null;
        if (!s.dataQuality.acceptable) lockReason = 'داده‌ی تاریخی این سناریو کیفیت کافی ندارد و باید توسط ادمین جایگزین شود.';
        else if (previous && !previousProgress?.completedAt) lockReason = 'ابتدا درس قبلی را کامل کن.';
        else if (s.lesson && !lessonProgress?.contentCompletedAt) lockReason = 'ابتدا محتوای این درس را کامل کن.';
        else if (s.lesson?._count.questionLinks > 0 && !stagePassed(lessonProgress, 'theory', s.lesson.quizPassScore)) lockReason = 'ابتدا در آزمون این درس قبول شو.';
        else if (s.lesson?._count.exercises > 0 && s.lesson.exerciseRequired !== false && !stagePassed(lessonProgress, 'practice', s.lesson.exercisePassScore)) lockReason = 'ابتدا تمرین عملی این درس را با موفقیت تمام کن.';
        return ({
        id: s.id,
        title: s.title,
        length: s.length,
        timeframe: s.timeframe,
        source: s.source,
        lesson: s.lesson,
        bestScore: best[s.id] ?? null,
        attempted: attempts.some((a) => a.scenarioId === s.id),
        activeAttemptId: attempts.find((a) => a.scenarioId === s.id && a.finishedAt == null)?.id ?? null,
        locked: Boolean(lockReason),
        lockReason,
        passThreshold: s.passThreshold,
        dataQuality: s.dataQuality,
      }); }),
      startBalance: ARENA_BALANCE,
    });
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════
// تمرین آزاد
// ══════════════════════════════════════════════
//
// برخلاف سناریوهای بالا، اینجا خودِ کاربر بازه را انتخاب می‌کند، نه ادمین.
// چون رازی برای نگه‌داشتن نیست (سنجشِ رفتار طبیعیِ کاربر هدف نیست، تمرینِ آزاد
// روی چارتی است که خودش انتخاب کرده)، «سناریو» را طوری می‌سازیم که تقریباً همه‌ی
// بازه به‌عنوان زمینه‌ی همیشه-قابل‌دیدن (contextCandles) نشان داده شود و فقط
// آخرین کندل به‌عنوان «میدان تصمیم» (یعنی «الان») بماند. این یعنی از همان
// موتور PLANNING→ACTIVE→FINISH و همان چارت و همان نمره‌دهی (scenarioScore.js)
// بدون هیچ تغییری استفاده می‌شود — فقط طول سناریو یک کندل است.

/** تمرین‌های آزادِ خودِ همین کاربر — برای برگشتن به یک تلاشِ نیمه‌تمام یا دیدن نمره‌های قبلی. */
router.get('/practice', async (req, res, next) => {
  try {
    const rows = await prisma.scenario.findMany({
      where: { createdByUserId: req.user.userId, testedBehavior: FREE_PRACTICE_BEHAVIOR },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        dataset: { select: { timeframe: true, source: true, startTime: true, endTime: true } },
        attempts: {
          where: { userId: req.user.userId }, orderBy: { startedAt: 'desc' }, take: 1,
          select: { id: true, finishedAt: true, score: true },
        },
      },
    });
    res.json({
      sessions: rows.map((s) => ({
        id: s.id,
        title: s.title,
        timeframe: s.dataset?.timeframe ?? 1,
        source: s.dataset?.source ?? null,
        startTime: s.dataset?.startTime ?? null,
        endTime: s.dataset?.endTime ?? null,
        attemptId: s.attempts[0]?.id ?? null,
        finished: Boolean(s.attempts[0]?.finishedAt),
        score: s.attempts[0]?.score ?? null,
      })),
      intervals: Object.keys(INTERVALS),
      // ⚠️ کلاینت باید بتواند پیش از فرستادنِ درخواست بفهمد فلان تایم‌فریم با
      // فلان بازه اصلاً امکان‌پذیر است یا نه (مثلاً «۳۰ روز با کندل یک‌دقیقه‌ای»
      // که همیشه بیشتر از سقف کندل است) — وگرنه فقط بعد از یک ۴۰۰ متوجه می‌شود.
      intervalSteps: INTERVALS,
      maxDatasetCandles: MAX_DATASET_CANDLES,
      minScenarioCandles: MIN_SCENARIO_CANDLES,
    });
  } catch (err) { next(err); }
});

/**
 * یک بازه‌ی دلخواه از PAXG (طلای توکنیزه‌شده — همان چیزی که سناریوهای ادمین هم
 * از آن استفاده می‌کنند، server/services/goldHistory.js) وارد می‌شود و بلافاصله
 * یک تلاش تازه با آن شروع می‌شود.
 */
router.post('/practice', practiceImportLimiter, async (req, res, next) => {
  try {
    // ⚠️ پیش از هر تماس با سرویس بیرونی بررسی می‌شود: رد کردنِ یک درخواست که
    // قرار است رد شود نباید سهمیه‌ی رایگانِ همان سرویس‌های بیرونی را مصرف کند.
    const planUser = await loadPlanUser(prisma, req.user.userId);
    const limits = limitsFor(planUser);
    if (Number.isFinite(limits.freePracticeLifetime)) {
      const used = await prisma.scenario.count({
        where: { createdByUserId: req.user.userId, testedBehavior: FREE_PRACTICE_BEHAVIOR },
      });
      if (used >= limits.freePracticeLifetime) {
        return res.status(402).json({
          error: `سهمیه‌ی «تمرین آزاد» پلن رایگان (${limits.freePracticeLifetime} بار) تمام شده. برای تمرین بیشتر اشتراک تهیه کن.`,
          upgrade: true,
        });
      }
    }

    const now = Math.floor(Date.now() / 1000);
    const endTime = Math.min(Number(req.body?.endTime) || now, now);
    const result = await importHistory({ interval: req.body?.interval, startTime: req.body?.startTime, endTime });
    if (!result.ok) {
      const upstream = Array.isArray(result.attempts) && result.attempts.length > 0;
      return res.status(upstream ? 502 : 400).json({ error: result.error });
    }

    const { candles } = result.dataset;
    // ⚠️ اگر کل بازه «زمینه» باشد و فقط یک کندلِ آخر «میدان تصمیم»، طول سناریو
    // برابر یک می‌شود. isFinished/canFinishAttempt همان لحظه‌ی شروع true
    // برمی‌گردانند (server/services/scenarioAttempt.js) و صفحه‌ی بازی هیچ‌وقت
    // پنل سفارش را نشان نمی‌دهد — یعنی اصلاً نمی‌شد معامله باز کرد. پس بخشی از
    // انتهای بازه‌ی وارد‌شده را به‌عنوان میدان تصمیمِ واقعی و چندکندلی نگه
    // می‌داریم — دقیقاً همان مکانیزمِ کندل‌به‌کندلِ سناریوهای ادمین، فقط بدون
    // رفتار/معیار مخفی برای سنجش. سقف ۲۰۰ کندل: بازه‌های بزرگ (مثلاً ۳۰ روزه‌ی
    // یک‌دقیقه‌ای) نباید به یک بازپخشِ چندهزارکندلی تبدیل شوند.
    const decisionBars = Math.min(200, Math.max(15, Math.round(candles.length * 0.3)));
    const startIndex = Math.max(0, candles.length - decisionBars);
    const endIndex = candles.length - 1;
    const rangeLabel = `${new Date(result.dataset.startTime * 1000).toLocaleDateString('fa-IR')} تا ${new Date(result.dataset.endTime * 1000).toLocaleDateString('fa-IR')}`;

    const dataset = await prisma.scenarioDataset.create({
      data: { title: `تمرین آزاد · ${rangeLabel}`, ...result.dataset },
    });

    const scenario = await prisma.scenario.create({
      data: {
        datasetId: dataset.id,
        title: `تمرین آزاد · ${rangeLabel}`,
        testedBehavior: FREE_PRACTICE_BEHAVIOR,
        // هرچه پیش از میدان تصمیم است، زمینه‌ی همیشه-نمایان است.
        contextBars: startIndex,
        startIndex,
        endIndex,
        // ⚠️ عمداً true نیست: canFinishAttempt این را بدون توجه به cursor چک
        // می‌کند (scenarioAttempt.js)، پس هر مقدارِ truthy یعنی «از همین اولین
        // کندل قابل پایان دادن است» — و چون Playing با done=true کل پنل سفارش
        // را پنهان می‌کند (src/pages/Arena.tsx)، یعنی هیچ‌وقت نمی‌شد معامله باز
        // کرد. پس اینجا فقط با رسیدن cursor به آخرِ میدان تصمیم قابل پایان است،
        // درست مثل سناریوهای ادمین.
        allowEarlyFinish: false,
        published: false,
        status: 'DRAFT',
        createdByUserId: req.user.userId,
      },
    });

    const snapshot = createScenarioSnapshot({ ...scenario, dataset }, arenaPassThreshold(null));
    const attempt = await prisma.attempt.create({
      data: {
        userId: req.user.userId, scenarioId: scenario.id, mode: MODES.ASSESS,
        status: 'PLANNING', cursor: 0, scenarioSnapshot: snapshot,
      },
    });

    res.json({
      ...attemptPayload({ attempt, scenario, dataset }),
      plan: null, balance: ARENA_BALANCE, trades: [],
    });
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════
// شروع تلاش
// ══════════════════════════════════════════════

/**
 * تلاش ابتدا در PLANNING ساخته می‌شود تا کاربر فقط گذشته‌ی بازار را ببیند.
 */
router.post('/attempts', async (req, res, next) => {
  try {
    const scenario = await prisma.scenario.findFirst({
      where: { id: String(req.body?.scenarioId || ''), published: true, status: 'PUBLISHED', archivedAt: null },
      include: { dataset: true, lesson: { include: { _count: { select: { questionLinks: { where: { question: { status: 'published' } } }, exercises: { where: { published: true } } } } } } },
    });
    if (!scenario) return res.status(404).json({ error: 'سناریوی درخواستی یافت نشد یا هنوز منتشر نشده است.' });
    const quality = assessCandleQuality(scenario.dataset?.candles, (scenario.dataset?.timeframe ?? 1) * 60);
    if (!quality.acceptable) {
      return res.status(409).json({
        error: `داده‌ی تاریخی این سناریو قابل اتکا نیست (${quality.reasons.join('؛ ')}). ادمین باید دیتاست را دوباره وارد و سناریو را جایگزین کند.`,
      });
    }
    if (scenario.lesson) {
      const previous = await prisma.lesson.findFirst({
        where: { courseId: scenario.lesson.courseId, published: true, order: { lt: scenario.lesson.order } },
        orderBy: { order: 'desc' }, select: { id: true },
      });
      const previousProgress = previous ? await prisma.lessonProgress.findUnique({
        where: { userId_lessonId: { userId: req.user.userId, lessonId: previous.id } }, select: { completedAt: true },
      }) : null;
      if (previous && !previousProgress?.completedAt) return res.status(423).json({ error: 'این سناریو قفل است؛ ابتدا درس قبلی را کامل کن.' });
      const progress = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId: req.user.userId, lessonId: scenario.lesson.id } } });
      if (!progress?.contentCompletedAt) return res.status(423).json({ error: 'این سناریو قفل است؛ ابتدا محتوای درس را کامل کن.' });
      // ⚠️ همان stagePassed که صفحه‌ی درس و قفل تمرین استفاده می‌کنند — سه جا،
      // یک تعریف. جدا شدنشان یعنی صفحه یک چیز بگوید و در بسته بماند.
      if (scenario.lesson._count.questionLinks > 0 && !stagePassed(progress, 'theory', scenario.lesson.quizPassScore)) return res.status(423).json({ error: 'این سناریو قفل است؛ ابتدا در آزمون درس قبول شو.' });
      if (scenario.lesson._count.exercises > 0 && scenario.lesson.exerciseRequired !== false && !stagePassed(progress, 'practice', scenario.lesson.exercisePassScore)) return res.status(423).json({ error: 'این سناریو قفل است؛ ابتدا تمرین عملی درس را با موفقیت تمام کن.' });
    }

    const active = await prisma.attempt.findFirst({
      where: { userId: req.user.userId, scenarioId: scenario.id, finishedAt: null },
      orderBy: { startedAt: 'desc' },
    });
    if (active) {
      const resumed = await loadAttempt(active.id, req.user.userId);
      return res.json({
        ...attemptPayload({ attempt: resumed, scenario: resumed.scenario, dataset: resumed.scenario.dataset }),
        plan: resumed.plan, balance: ARENA_BALANCE + realizedPnl(resumed.trades), trades: resumed.trades,
      });
    }

    // ⚠️ فقط شروعِ تلاشِ *تازه* شمرده می‌شود، نه بازیابی یک تلاشِ نیمه‌تمام
    // (بالاتر با return برمی‌گردد) — وگرنه رفرش صفحه هم سهمیه مصرف می‌کرد.
    const planUser = await loadPlanUser(prisma, req.user.userId);
    const limits = limitsFor(planUser);
    if (Number.isFinite(limits.dailyAttempts)) {
      const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
      // ⚠️ عمداً «تمرین آزاد» را نمی‌شمارد — آن سهمیه‌ی خودش را دارد
      // (freePracticeLifetime، بالاتر در POST /practice). اگر اینجا شمرده
      // می‌شد، تمرین آزاد سهمیه‌ی سناریوهای آموزشیِ همان روز را می‌خورد.
      const startedToday = await prisma.attempt.count({
        where: {
          userId: req.user.userId, startedAt: { gte: dayStart },
          scenario: { testedBehavior: { not: FREE_PRACTICE_BEHAVIOR } },
        },
      });
      if (startedToday >= limits.dailyAttempts) {
        return res.status(402).json({
          error: `سهمیه‌ی امروزِ شروعِ سناریوی آموزشی (${limits.dailyAttempts} بار در پلن رایگان) تمام شده. فردا دوباره امتحان کن یا اشتراک تهیه کن.`,
          upgrade: true,
        });
      }
    }

    // اجرای اول همیشه ارزیابی است. حالت اصلاح فقط بعد از یک‌بار تمام کردن باز
    // می‌شود، وگرنه کاربر هیچ‌وقت سنجیده نمی‌شود — همیشه راهنمایی می‌گیرد.
    const previous = await prisma.attempt.count({
      where: { userId: req.user.userId, scenarioId: scenario.id, finishedAt: { not: null } },
    });
    const wantsCoach = req.body?.mode === MODES.COACH;
    const mode = wantsCoach && previous > 0 ? MODES.COACH : MODES.ASSESS;

    const snapshot = createScenarioSnapshot(scenario, arenaPassThreshold(scenario.lesson));
    const attempt = await prisma.$transaction(async (tx) => {
      const created = await tx.attempt.create({
        data: { userId: req.user.userId, scenarioId: scenario.id, mode, status: 'PLANNING', cursor: 0, scenarioSnapshot: snapshot },
      });
      return created;
    });

    res.json({
      ...attemptPayload({ attempt, scenario, dataset: scenario.dataset }),
      plan: null,
      balance: ARENA_BALANCE,
      trades: [],
      coachLocked: wantsCoach && previous === 0,
    });
  } catch (err) { next(err); }
});

/** ثبت و قفل اتمیک Pre-plan؛ تنها گذرگاه PLANNING به ACTIVE. */
router.post('/attempts/:id/plan', async (req, res, next) => {
  try {
    const attempt = await loadAttempt(req.params.id, req.user.userId);
    if (!attempt) return res.status(404).json({ error: 'این تلاش معتبر نیست یا به حساب شما تعلق ندارد.' });
    // Idempotency: if the first request was committed but its HTTP response was
    // lost (or the user double-clicked), return the authoritative ACTIVE state.
    // The plan is still immutable; it is never replaced by the repeated body.
    if (attempt.status === 'ACTIVE' && attempt.plan && !attempt.finishedAt) {
      return res.json(attemptState(attempt));
    }
    if (attempt.status !== 'PLANNING') {
      return res.status(409).json({ error: 'برنامه قبلاً قفل شده و قابل ویرایش نیست.' });
    }

    // Legacy repair: some attempts created before the atomic transition have a
    // valid stored plan but still say PLANNING. That plan is authoritative and
    // must be promoted, not rejected and not overwritten by the repeated body.
    const storedPlan = attempt.plan ? validateAttemptPlan(attempt.plan) : { ok: false };
    const requestedPlan = storedPlan.ok ? null : validateAttemptPlan(req.body?.plan);
    if (!storedPlan.ok && !requestedPlan.ok) return res.status(400).json({ error: requestedPlan.error });
    const lockedPlan = storedPlan.ok ? storedPlan.plan : requestedPlan.plan;
    const activatedAt = new Date();
    const transitioned = await prisma.$transaction(async (tx) => {
      // Conditional update is the lock. Only one concurrent request can move
      // PLANNING to ACTIVE and therefore only one START event can be created.
      const gate = await tx.attempt.updateMany({
        where: { id: attempt.id, userId: req.user.userId, status: 'PLANNING' },
        data: { plan: lockedPlan, status: 'ACTIVE', activatedAt, cursor: 0 },
      });
      if (gate.count === 0) return false;
      await tx.attemptEvent.create({
        data: { attemptId: attempt.id, kind: EVENT_KINDS.START, atCursor: 0, payload: lockedPlan },
      });
      return true;
    });

    // Always reload after the transaction so both the winning request and a
    // racing duplicate receive the same canonical plan, events and cursor.
    const latest = await loadAttempt(attempt.id, req.user.userId);
    if (!latest) return res.status(404).json({ error: 'این تلاش دیگر در دسترس نیست.' });
    if (!transitioned && !(latest.status === 'ACTIVE' && latest.plan)) {
      return res.status(409).json({ error: 'برنامه قبلاً قفل شده و قابل ویرایش نیست.' });
    }
    res.json(attemptState(latest));
  } catch (err) { next(err); }
});

/** وضعیت فعلی یک تلاش — برای بازگشت به صفحه بعد از رفرش. */
router.get('/attempts/:id', async (req, res, next) => {
  try {
    const attempt = await loadAttempt(req.params.id, req.user.userId);
    if (!attempt) return res.status(404).json({ error: 'این تلاش معتبر نیست یا به حساب شما تعلق ندارد.' });

    res.json(attemptState(attempt));
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════
// جلو بردن زمان
// ══════════════════════════════════════════════

/**
 * ⚠️ حد ضرر و حد سود همین‌جا و روی *سایه‌ی* کندل بررسی می‌شوند، نه فقط قیمت
 * بسته‌شدن. بدون این، حد ضرری که وسط کندل خورده نادیده گرفته می‌شد و تمرین
 * چیزی را یاد می‌داد که در بازار واقعی درست نیست.
 */
router.post('/attempts/:id/advance', async (req, res, next) => {
  try {
    const attempt = await loadAttempt(req.params.id, req.user.userId);
    if (!attempt) return res.status(404).json({ error: 'این تلاش معتبر نیست یا به حساب شما تعلق ندارد.' });
    if (attempt.finishedAt) return res.status(409).json({ error: 'این سناریو قبلاً تمام شده و دیگر قابل تغییر نیست.' });
    if (attempt.status !== 'ACTIVE') return res.status(409).json({ error: 'ابتدا برنامه را ثبت و قفل کن.' });

    const { scenario } = attempt;
    const from = attempt.cursor;
    const to = advanceCursor(from, Number(req.body?.by) || 1, scenario);

    // ⚠️ کندل‌به‌کندل جلو می‌رویم، نه یک‌جا: اگر کاربر ده کندل بپرد و حد ضررش در
    // کندل دوم خورده باشد، باید همان‌جا بسته شود نه با قیمت کندل دهم.
    let open = openTradeOf(attempt);
    const candles = scenario.dataset?.candles ?? [];
    const base = scenario.startIndex ?? 0;
    let closedBy = null;

    for (let c = from + 1; c <= to && open; c++) {
      const candle = candles[base + c];
      if (!candle) break;

      const hitStop = open.stopLoss != null && (
        open.type === 'buy' ? candle.low <= open.stopLoss : candle.high >= open.stopLoss
      );
      const hitTarget = open.takeProfit != null && (
        open.type === 'buy' ? candle.high >= open.takeProfit : candle.low <= open.takeProfit
      );
      if (!hitStop && !hitTarget) continue;

      // اگر هر دو در یک کندل لمس شده‌اند، حد ضرر مقدم است. از روی داده‌ی کندلی
      // نمی‌شود فهمید کدام زودتر خورده، و فرضِ بدبینانه تنها فرضِ صادقانه است.
      const exit = hitStop ? open.stopLoss : open.takeProfit;
      const diff = open.type === 'buy' ? exit - open.entryPrice : open.entryPrice - exit;
      const pnl = Math.round(diff * open.goldAmount);

      await prisma.scenarioTrade.update({
        where: { id: open.id },
        data: { status: 'closed', exitPrice: exit, pnl, closeCursor: c, closedAt: new Date() },
      });
      await prisma.attemptEvent.create({
        data: {
          attemptId: attempt.id, kind: EVENT_KINDS.CLOSE, atCursor: c,
          payload: { reason: hitStop ? 'stop' : 'target', exit, pnl },
        },
      });
      closedBy = hitStop ? 'stop' : 'target';
      open = null;
    }

    const updated = await prisma.attempt.update({ where: { id: attempt.id }, data: { cursor: to } });
    await prisma.attemptEvent.create({
      data: { attemptId: attempt.id, kind: EVENT_KINDS.ADVANCE, atCursor: to, payload: { from } },
    });

    const fresh = await loadAttempt(attempt.id, req.user.userId);
    const price = priceAtCursor(scenario.dataset, scenario, to);
    const stillOpen = openTradeOf(fresh);

    res.json({
      ...attemptPayload({ attempt: updated, scenario, dataset: scenario.dataset }),
      balance: ARENA_BALANCE + realizedPnl(fresh.trades),
      unrealized: unrealized(stillOpen, price),
      price,
      trades: fresh.trades,
      events: fresh.events,
      closedBy,
    });
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════
// تصمیم
// ══════════════════════════════════════════════

router.post('/attempts/:id/open', async (req, res, next) => {
  try {
    const attempt = await loadAttempt(req.params.id, req.user.userId);
    if (!attempt) return res.status(404).json({ error: 'این تلاش معتبر نیست یا به حساب شما تعلق ندارد.' });
    if (attempt.finishedAt) return res.status(409).json({ error: 'این سناریو قبلاً تمام شده و دیگر قابل تغییر نیست.' });
    if (attempt.status !== 'ACTIVE') return res.status(409).json({ error: 'ثبت معامله پیش از قفل برنامه مجاز نیست.' });
    if (openTradeOf(attempt)) {
      return res.status(400).json({ error: 'یک معامله‌ی باز داری. اول ببندش.' });
    }

    const { scenario } = attempt;
    const type = req.body?.type === 'sell' ? 'sell' : req.body?.type === 'buy' ? 'buy' : null;
    if (!type) return res.status(400).json({ error: 'نوع معامله باید خرید یا فروش باشد.' });

    const price = priceAtCursor(scenario.dataset, scenario, attempt.cursor);
    if (!price) return res.status(400).json({ error: 'قیمتی برای این لحظه وجود ندارد.' });

    const percent = Number(req.body?.percent);
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) {
      return res.status(400).json({ error: 'درصد سرمایه باید بین ۰ و ۱۰۰ باشد.' });
    }
    const leverage = Math.min(MAX_LEVERAGE, Math.max(1, Math.floor(Number(req.body?.leverage) || 1)));

    const balance = ARENA_BALANCE + realizedPnl(attempt.trades);
    const margin = Math.round((percent / 100) * balance);
    if (margin <= 0) return res.status(400).json({ error: 'سرمایه‌ی کافی برای این حجم نداری.' });

    const goldAmount = (margin * leverage) / price;

    // ⚠️ حد ضرر باید سمت درستِ قیمت باشد. بدون این بررسی، حد ضررِ بالای قیمت در
    // یک معامله‌ی خرید همان لحظه‌ی بعد فعال می‌شد و کاربر نمی‌فهمید چرا.
    const stopLoss = req.body?.stopLoss == null ? null : Math.round(Number(req.body.stopLoss));
    const takeProfit = req.body?.takeProfit == null ? null : Math.round(Number(req.body.takeProfit));

    const invalid = validateReplayOrder({ type, entry: price, stopLoss, takeProfit, balance, marginPercent: percent, leverage }, Number(attempt.plan?.maxRiskPercent) || 1);
    if (invalid) return res.status(400).json({ error: invalid });

    if (stopLoss != null) {
      const wrong = type === 'buy' ? stopLoss >= price : stopLoss <= price;
      if (wrong) return res.status(400).json({ error: 'حد ضرر باید سمت زیان‌ده قیمت باشد.' });
    }
    if (takeProfit != null) {
      const wrong = type === 'buy' ? takeProfit <= price : takeProfit >= price;
      if (wrong) return res.status(400).json({ error: 'حد سود باید سمت سودده قیمت باشد.' });
    }

    const trade = await prisma.scenarioTrade.create({
      data: {
        attemptId: attempt.id, type, goldAmount, entryPrice: Math.round(price),
        stopLoss, takeProfit, leverage, margin, openCursor: attempt.cursor, status: 'open',
      },
    });
    await prisma.attemptEvent.create({
      data: {
        attemptId: attempt.id, kind: EVENT_KINDS.OPEN, atCursor: attempt.cursor,
        payload: { type, price: Math.round(price), percent, leverage },
      },
    });

    const fresh = await loadAttempt(attempt.id, req.user.userId);
    res.json({ trade, trades: fresh.trades, events: fresh.events, balance, price });
  } catch (err) { next(err); }
});

router.post('/attempts/:id/close', async (req, res, next) => {
  try {
    const attempt = await loadAttempt(req.params.id, req.user.userId);
    if (!attempt) return res.status(404).json({ error: 'این تلاش معتبر نیست یا به حساب شما تعلق ندارد.' });
    if (attempt.finishedAt) return res.status(409).json({ error: 'این سناریو قبلاً تمام شده و دیگر قابل تغییر نیست.' });
    if (attempt.status !== 'ACTIVE') return res.status(409).json({ error: 'ثبت معامله پیش از قفل برنامه مجاز نیست.' });

    const open = openTradeOf(attempt);
    if (!open) return res.status(400).json({ error: 'معامله‌ی بازی نداری.' });

    const { scenario } = attempt;
    const price = priceAtCursor(scenario.dataset, scenario, attempt.cursor);
    const pnl = unrealized(open, price);

    await prisma.scenarioTrade.update({
      where: { id: open.id },
      data: {
        status: 'closed', exitPrice: Math.round(price), pnl,
        closeCursor: attempt.cursor, closedAt: new Date(),
      },
    });
    await prisma.attemptEvent.create({
      data: {
        attemptId: attempt.id, kind: EVENT_KINDS.CLOSE, atCursor: attempt.cursor,
        payload: { reason: 'manual', exit: Math.round(price), pnl },
      },
    });

    const fresh = await loadAttempt(attempt.id, req.user.userId);
    res.json({ trades: fresh.trades, events: fresh.events, balance: ARENA_BALANCE + realizedPnl(fresh.trades), pnl, price });
  } catch (err) { next(err); }
});

router.post('/attempts/:id/levels', async (req, res, next) => {
  try {
    const attempt = await loadAttempt(req.params.id, req.user.userId);
    if (!attempt || attempt.finishedAt || attempt.status !== 'ACTIVE') return res.status(409).json({ error: 'این تلاش قابل تغییر نیست.' });
    const open = openTradeOf(attempt);
    if (!open) return res.status(400).json({ error: 'معامله‌ی بازی برای تغییر وجود ندارد.' });
    const stopLoss = Math.round(Number(req.body?.stopLoss));
    const takeProfit = req.body?.takeProfit == null ? null : Math.round(Number(req.body.takeProfit));
    const balance = ARENA_BALANCE + realizedPnl(attempt.trades);
    const error = validateReplayOrder({ type: open.type, entry: open.entryPrice, stopLoss, takeProfit, balance, marginPercent: open.margin / balance * 100, leverage: open.leverage }, Number(attempt.plan?.maxRiskPercent) || 1);
    if (error) return res.status(400).json({ error });
    const trade = await prisma.scenarioTrade.update({ where: { id: open.id }, data: { stopLoss, takeProfit } });
    await prisma.attemptEvent.create({ data: { attemptId: attempt.id, kind: EVENT_KINDS.MODIFY, atCursor: attempt.cursor, payload: { stopLoss, takeProfit } } });
    const fresh = await loadAttempt(attempt.id, req.user.userId);
    res.json({ trade, trades: fresh.trades, events: fresh.events });
  } catch (err) { next(err); }
});

router.post('/attempts/:id/no-trade', async (req, res, next) => {
  try {
    const attempt = await loadAttempt(req.params.id, req.user.userId);
    if (!attempt || !canFinishAttempt(attempt, attempt.scenario)) return res.status(409).json({ error: 'تصمیم به عدم معامله فقط در پایان یا نقطه مجاز ارزیابی ثبت می‌شود.' });
    await prisma.attemptEvent.create({ data: { attemptId: attempt.id, kind: EVENT_KINDS.NO_TRADE, atCursor: attempt.cursor, payload: {} } });
    const fresh = await loadAttempt(attempt.id, req.user.userId);
    res.json({ events: fresh.events });
  } catch (err) { next(err); }
});

// ══════════════════════════════════════════════
// پایان و نمره
// ══════════════════════════════════════════════

/**
 * ⚠️ نمره فقط یک بار محاسبه و ذخیره می‌شود. اگر هر بار دوباره حساب می‌شد، تغییرِ
 * فردای فرمول، نمره‌ی دیروزِ کاربر را عوض می‌کرد.
 */
router.post('/attempts/:id/finish', async (req, res, next) => {
  try {
    const attempt = await loadAttempt(req.params.id, req.user.userId);
    if (!attempt) return res.status(404).json({ error: 'این تلاش معتبر نیست یا به حساب شما تعلق ندارد.' });
    if (attempt.status !== 'ACTIVE') return res.status(409).json({ error: 'پایان تلاش پیش از قفل برنامه مجاز نیست.' });

    const { scenario } = attempt;

    if (attempt.finishedAt) return res.status(409).json({ error: 'این سناریو قبلاً به پایان رسیده و نتیجه‌ی آن ثبت شده است.' });
    if (!canFinishAttempt(attempt, scenario)) {
      return res.status(409).json({ error: 'هنوز به پایان سناریو نرسیده‌ای؛ ابتدا همه‌ی کندل‌ها را طی کن.' });
    }

    // معامله‌ی باز در پایان با قیمت آخر بسته می‌شود — رها کردنش یعنی سود و زیانی
    // که هیچ‌وقت در نمره حساب نمی‌شود.
    const open = openTradeOf(attempt);
    const lastPrice = priceAtCursor(scenario.dataset, scenario, attempt.cursor);
    if (open) {
      const pnl = unrealized(open, lastPrice);
      await prisma.scenarioTrade.update({
        where: { id: open.id },
        data: {
          status: 'closed', exitPrice: Math.round(lastPrice), pnl,
          closeCursor: attempt.cursor, closedAt: new Date(),
        },
      });
    }

    const fresh = await loadAttempt(attempt.id, req.user.userId);
    const pnl = realizedPnl(fresh.trades);
    const scenarioCandles = visibleCandles(scenario.dataset, scenario, scenarioLength(scenario));

    const graded = scoreAttempt({
      plan: attempt.plan,
      trades: fresh.trades,
      candles: scenarioCandles,
      startBalance: ARENA_BALANCE,
      pnl,
      weights: attempt.scoring?.weights,
      rules: attempt.scoring?.rules,
    });

    // نمره‌ی تحلیل جدا از نمره‌ی نهایی است — فقط بازخورد است، نه چیزی که در
    // قبولی/عدم‌قبولی سناریو دخالت کند. رسم‌ها اختیاری‌اند: کاربری که اصلاً
    // نکشیده هم باید بتواند نتیجه‌اش را ببیند.
    const { result: analysis, sanitizedDrawings } = scoreArenaAnalysis({
      rawDrawings: req.body?.drawings,
      trades: fresh.trades,
      dataset: scenario.dataset,
      scenario,
      candles: scenarioCandles,
    });

    // ══════════════════════════════════════════════
    // دوقلوی معاملاتی — تصمیمِ شبیه‌سازی‌شده از روی DNA رفتاریِ واقعیِ کاربر،
    // در کنارِ تصمیمِ واقعی‌ای که همین بالا سنجیده شد. کاملاً قطعی و جدا از
    // نمره‌ی رسمی: هیچ‌وقت در قبولی/ردی سناریو دخالت نمی‌کند.
    // ══════════════════════════════════════════════
    const memDna = await MemoryEngine.getUserDNA(req.user.userId);
    const twinDna = {
      totalTrades: memDna.totalTrades,
      fomoTrades: memDna.fomoTrades,
      revengeTrades: memDna.revengeTrades,
      greedLevel: memDna.psychology.greedLevel,
      fearLevel: memDna.psychology.fearLevel,
      disciplineScore: memDna.psychology.disciplineScore,
    };
    const closedRealTrades = await prisma.trade.findMany({
      where: { userId: req.user.userId, status: 'closed' },
      orderBy: { closedAt: 'desc' },
      take: 100,
    });
    const realPatterns = detectPatterns(closedRealTrades);
    const emotionRisk = realPatterns.ready && realPatterns.patterns.some((p) => p.id === 'emotion-state');
    const decisionSide = biasToSide(attempt.plan?.bias);
    const preDecisionCandles = contextCandles(scenario.dataset, scenario);
    const combinedForFomo = [...preDecisionCandles, ...scenarioCandles];
    const fomoSetup = decisionSide
      ? isFomoEntry(combinedForFomo, preDecisionCandles.length, decisionSide)
      : false;
    const twin = buildTradingTwin({ dna: twinDna, plan: attempt.plan, trades: fresh.trades, fomoSetup, emotionRisk });

    const saved = await prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        score: graded.score,
        breakdown: { ...graded.breakdown, flags: graded.flags, notes: graded.notes, analysis, twin },
        drawings: sanitizedDrawings,
        finishedAt: new Date(),
        cursor: Math.max(attempt.cursor, scenarioLength(scenario) - 1),
      },
    });
    await prisma.attemptEvent.create({
      data: { attemptId: attempt.id, kind: EVENT_KINDS.FINISH, atCursor: saved.cursor, payload: { score: graded.score } },
    });

    // پیشرفت میدان تصمیم جدا از آزمون و تمرین ذخیره می‌شود.
    if (scenario.lessonId) {
      const lesson = await prisma.lesson.findUnique({
        where: { id: scenario.lessonId },
        include: { _count: { select: { questionLinks: { where: { question: { status: 'published' } } }, exercises: { where: { published: true } }, scenarios: { where: { published: true } } } } },
      });
      if (lesson?.skill) {
        const detailed = await prisma.lessonProgress.upsert({
          where: { userId_lessonId: { userId: req.user.userId, lessonId: lesson.id } },
          create: { userId: req.user.userId, lessonId: lesson.id }, update: {},
        });
        let savedProgress = await prisma.lessonProgress.update({
          where: { userId_lessonId: { userId: req.user.userId, lessonId: lesson.id } },
          data: mergeStage(detailed, 'arena', graded.score, lesson.arenaPassScore),
        });
        const available = { theory: lesson._count.questionLinks > 0, practice: lesson._count.exercises > 0, arena: lesson._count.scenarios > 0 };
        savedProgress = await prisma.lessonProgress.update({
          where: { userId_lessonId: { userId: req.user.userId, lessonId: lesson.id } },
          data: completionUpdate(savedProgress, lesson, available),
        });
        const existing = await prisma.skillProgress.findUnique({
          where: { userId_skill: { userId: req.user.userId, skill: lesson.skill } },
        });
        const best = Math.max(existing?.score ?? 0, graded.score);
        await prisma.skillProgress.upsert({
          where: { userId_skill: { userId: req.user.userId, skill: lesson.skill } },
          update: { score: best, attempts: (existing?.attempts ?? 0) + 1, lastPracticed: new Date() },
          create: { userId: req.user.userId, skill: lesson.skill, score: graded.score, attempts: 1, lastPracticed: new Date() },
        });
      }
    }

    res.json({
      attemptId: attempt.id,
      score: graded.score,
      breakdown: graded.breakdown,
      notes: graded.notes,
      analysis,
      twin,
      pnl,
      trades: fresh.trades,
      // حالا دیگر گفتنش اشکالی ندارد — تلاش تمام شده.
      scenario: { title: scenario.title, testedBehavior: scenario.testedBehavior },
      passThreshold: attempt.scoring?.passThreshold ?? arenaPassThreshold(scenario.lesson),
    });
  } catch (err) { next(err); }
});

export default router;
