import { Router } from 'express';
import { AiMentorService } from '../services/aiMentor.js';
import { MemoryEngine } from '../services/MemoryEngine.js';
import { authMiddleware } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { buildProfileSummary } from '../services/profileQuestions.js';
import { describeTrade, describeChartContext, describeAttemptAnalysis, checkQuota } from '../services/tradeAnalysis.js';
import { buildCoachContext } from '../services/coachContext.js';
import { INITIAL_RIAL_BALANCE } from '../services/portfolio.js';
import { buildProgress } from '../services/levels.js';
import { levelStatsFor } from './user.js';
import { loadPlanUser, limitsFor } from '../services/plans.js';
import prisma from '../config/db.js';

/** برچسب فارسی احساس‌ها — باید با EMOTIONS در فرانت‌اند یکی بماند. */
const router = Router();

const MAX_MESSAGE_LENGTH = 2000;
const HISTORY_TURNS_FOR_PROMPT = 10;
const HISTORY_ITEMS_FOR_UI = 40;

const serializeMessage = (row) => ({
  id: row.id,
  role: row.role,
  content: row.content,
  visualBlocks: row.metadata?.visualBlocks ?? [],
  psychMetrics: row.metadata?.psychMetrics ?? null,
  followUpQuestion: row.metadata?.followUpQuestion ?? null,
  timestamp: row.createdAt.getTime(),
});

// ✅ مسیری که فرانت‌اند صدا می‌زد ولی وجود نداشت
router.get('/ai-mentor/history', authMiddleware, async (req, res, next) => {
  try {
    const rows = await MemoryEngine.getRecentMessages(req.user.userId, HISTORY_ITEMS_FOR_UI);
    res.json({ history: rows.reverse().map(serializeMessage) });
  } catch (err) {
    next(err);
  }
});

/**
 * معامله‌ی تمرینیِ میدان تصمیم (ScenarioTrade) — از جمله تمرین آزاد — را به همان
 * شکلی برمی‌گرداند که describeTrade/describeChartContext برای Trade واقعی
 * می‌خواهند. مالکیت از طریق Attempt.userId بررسی می‌شود، نه فیلد مستقیم روی خودِ
 * معامله (ScenarioTrade چنین ستونی ندارد).
 *
 * ⚠️ عمداً از جدولِ Trade جدا خوانده می‌شود، نه با آن یکی: معاملات میدان تصمیم
 * هیچ‌وقت نباید در Trading DNA واقعیِ کاربر اثر بگذارند (schema.prisma توضیح
 * می‌دهد چرا). اینجا فقط برای *خواندن و توضیح دادن* به مربی استفاده می‌شود.
 */
async function loadPracticeTrade(tradeId, userId) {
  const trade = await prisma.scenarioTrade.findFirst({
    where: { id: tradeId, status: 'closed', attempt: { is: { userId } } },
  });
  if (!trade) return null;
  // Trade واقعی type را با حروف بزرگ نگه می‌دارد (BUY/SELL)؛ ScenarioTrade با
  // حروف کوچک (buy/sell). describeTrade با حروف بزرگ مقایسه می‌کند.
  return { ...trade, type: trade.type.toUpperCase() };
}

/**
 * تحلیل یک معامله‌ی مشخص توسط مربی.
 *
 * سهمیه‌ی روزانه دارد چون هر فراخوانی هزینه‌ی مدل زبانی دارد. وقتی اشتراک اضافه
 * شد، فقط عدد سهمیه به پلن کاربر وصل می‌شود — بقیه‌ی مسیر همین می‌ماند.
 */
router.post('/ai-mentor/analyze-trade', authMiddleware, aiLimiter, async (req, res, next) => {
  const userId = req.user.userId;
  try {
    const { tradeId, chartContext, question, refresh } = req.body || {};
    if (typeof tradeId !== 'string' || !tradeId) {
      return res.status(400).json({ error: 'شناسه‌ی معامله الزامی است.' });
    }

    // اول معامله‌ی واقعیِ ترمینال، بعد معامله‌ی تمرینیِ میدان تصمیم — دو جدول
    // جدا با کلیدهای cuid مستقل‌اند، پس برخورد شناسه عملاً ممکن نیست.
    const trade = (await prisma.trade.findFirst({ where: { id: tradeId, userId, status: 'closed' } }))
      ?? (await loadPracticeTrade(tradeId, userId));
    if (!trade) return res.status(404).json({ error: 'معامله‌ی بسته‌شده‌ای با این مشخصات یافت نشد.' });

    // تحلیل قبلی بدون مصرف سهمیه برگردانده می‌شود
    const existing = await prisma.tradeAnalysis.findFirst({
      where: { userId, tradeId }, orderBy: { createdAt: 'desc' },
    });
    if (existing && !refresh && !question) {
      return res.json({ content: existing.content, cached: true, quota: await quotaFor(userId) });
    }

    const quota = await quotaFor(userId);
    if (!quota.allowed) {
      return res.status(429).json({
        error: `سهمیه‌ی امروزِ تحلیل شما تمام شد (${quota.limit} تحلیل در روز در سطح ${quota.level}). فردا دوباره امتحان کنید — یا با بالا بردن سطحت سهمیه‌ی بیشتری بگیر.`,
        quota,
      });
    }

    const [profileRows, coach] = await Promise.all([
      prisma.profileAnswer.findMany({ where: { userId }, select: { questionId: true, value: true } }),
      buildCoachContext(prisma, userId, { initialBalance: INITIAL_RIAL_BALANCE }),
    ]);

    const profileSummary = buildProfileSummary(profileRows);

    // ⏱️ زمان‌سنجی در لاگ می‌ماند: وقتی کاربر خطا می‌بیند، تنها راه تشخیصِ
    // «مدل دیر جواب داد» از «درخواست اصلاً به اینجا نرسید» همین است.
    const startedAt = Date.now();
    const result = await AiMentorService.analyzeTrade({
      userId,
      tradeBrief: describeTrade(trade),
      chartBrief: describeChartContext(chartContext),
      profileBrief: profileSummary.length ? profileSummary.map((l) => `- ${l}`).join('\n') : '- چیزی نگفته است.',
      coachBrief: coach.brief,
      question: typeof question === 'string' ? question.trim().slice(0, 300) : null,
    });
    const elapsedMs = Date.now() - startedAt;

    if (!result.ok) {
      console.error(`[TradeAnalysis] ❌ user=${userId} trade=${tradeId} ${elapsedMs}ms — ${result.error}`);
      return res.status(502).json({ error: result.error });
    }
    console.log(`[TradeAnalysis] ✅ user=${userId} trade=${tradeId} ${elapsedMs}ms، ${result.content.length} کاراکتر`);

    await prisma.tradeAnalysis.create({
      data: { userId, tradeId, content: result.content, metadata: { question: question || null } },
    });

    res.json({ content: result.content, cached: false, quota: await quotaFor(userId) });
  } catch (err) {
    next(err);
  }
});

/**
 * نقدِ کلِ یک تلاشِ میدان تصمیم (برنامه + رسم‌های چارت + معاملات) — نه فقط یک
 * معامله‌ی مشخص. عمداً فقط برای تلاشِ *پایان‌یافته* کار می‌کند چون drawings و
 * breakdown فقط در لحظه‌ی finish روی Attempt ذخیره می‌شوند.
 *
 * ⚠️ کش و سهمیه از همان جدولِ TradeAnalysis استفاده می‌کند — فقط اینجا مقدارِ
 * ستونِ tradeId عملاً شناسه‌ی تلاش است، نه معامله. جدولِ جداگانه برای این توجیه
 * نداشت: هر دو یک منبعِ هزینه (فراخوانی مدل زبانی) و یک سهمیه‌ی روزانه‌ی مشترک‌اند.
 */
router.post('/ai-mentor/analyze-attempt', authMiddleware, aiLimiter, async (req, res, next) => {
  const userId = req.user.userId;
  try {
    const { attemptId, question, refresh } = req.body || {};
    if (typeof attemptId !== 'string' || !attemptId) {
      return res.status(400).json({ error: 'شناسه‌ی تلاش الزامی است.' });
    }

    const attempt = await prisma.attempt.findFirst({
      where: { id: attemptId, userId },
      include: { trades: true },
    });
    if (!attempt || !attempt.finishedAt) {
      return res.status(404).json({ error: 'تلاشِ پایان‌یافته‌ای با این مشخصات یافت نشد.' });
    }

    const existing = await prisma.tradeAnalysis.findFirst({
      where: { userId, tradeId: attemptId }, orderBy: { createdAt: 'desc' },
    });
    if (existing && !refresh && !question) {
      return res.json({ content: existing.content, cached: true, quota: await quotaFor(userId) });
    }

    const quota = await quotaFor(userId);
    if (!quota.allowed) {
      return res.status(429).json({
        error: `سهمیه‌ی امروزِ تحلیل شما تمام شد (${quota.limit} تحلیل در روز در سطح ${quota.level}). فردا دوباره امتحان کنید — یا با بالا بردن سطحت سهمیه‌ی بیشتری بگیر.`,
        quota,
      });
    }

    const [profileRows, coach] = await Promise.all([
      prisma.profileAnswer.findMany({ where: { userId }, select: { questionId: true, value: true } }),
      buildCoachContext(prisma, userId, { initialBalance: INITIAL_RIAL_BALANCE }),
    ]);
    const profileSummary = buildProfileSummary(profileRows);

    const drawings = Array.isArray(attempt.drawings) ? attempt.drawings : [];
    const chartContext = {
      timeframe: attempt.scenarioSnapshot?.dataset?.timeframe ?? null,
      hlines: drawings.filter((d) => d.kind === 'hline').map((d) => d.points?.[0]?.price).filter((n) => Number.isFinite(n)),
      trendCount: drawings.filter((d) => d.kind === 'trend').length,
      tools: drawings.map((d) => d.kind),
      notes: drawings.filter((d) => d.kind === 'text').map((d) => d.text),
    };

    const startedAt = Date.now();
    const result = await AiMentorService.analyzeChartAnalysis({
      userId,
      analysisBrief: describeAttemptAnalysis(attempt),
      chartBrief: describeChartContext(chartContext),
      profileBrief: profileSummary.length ? profileSummary.map((l) => `- ${l}`).join('\n') : '- چیزی نگفته است.',
      coachBrief: coach.brief,
      question: typeof question === 'string' ? question.trim().slice(0, 300) : null,
    });
    const elapsedMs = Date.now() - startedAt;

    if (!result.ok) {
      console.error(`[AttemptAnalysis] ❌ user=${userId} attempt=${attemptId} ${elapsedMs}ms — ${result.error}`);
      return res.status(502).json({ error: result.error });
    }
    console.log(`[AttemptAnalysis] ✅ user=${userId} attempt=${attemptId} ${elapsedMs}ms، ${result.content.length} کاراکتر`);

    await prisma.tradeAnalysis.create({
      data: { userId, tradeId: attemptId, content: result.content, metadata: { question: question || null, kind: 'attempt' } },
    });

    res.json({ content: result.content, cached: false, quota: await quotaFor(userId) });
  } catch (err) {
    next(err);
  }
});

/**
 * سهمیه‌ی امروزِ کاربر برای تحلیل معامله.
 *
 * سقفِ پایه از سطح کاربر می‌آید — همان چیزی که بالا رفتن سطح را به یک پاداش
 * واقعی تبدیل می‌کند، نه یک نشانِ تزئینی — و اشتراک رویش *اضافه* می‌شود، نه
 * جایگزینش. یعنی یک کاربرِ منضبطِ سطح بالا با پلن رایگان همچنان بیشتر از یک
 * تازه‌وارد با پلن نقره‌ای سهمیه دارد؛ اشتراک فقط تندتر می‌کند، مسیر انضباط را
 * دور نمی‌زند.
 */
async function quotaFor(userId) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const [usedToday, progress, planUser] = await Promise.all([
    prisma.tradeAnalysis.count({ where: { userId, createdAt: { gte: start } } }),
    levelStatsFor(userId).then(buildProgress),
    loadPlanUser(prisma, userId),
  ]);
  const bonus = limitsFor(planUser).analysisBonusPerDay;
  const limit = Number.isFinite(bonus) ? progress.analysesPerDay + bonus : Infinity;
  return { ...checkQuota(usedToday, limit), level: progress.level };
}

router.post('/ai-mentor', authMiddleware, aiLimiter, async (req, res) => {
  const userId = req.user.userId;

  try {
    const rawMessage = req.body?.userMessage ?? req.body?.marketContext?.query;
    if (typeof rawMessage !== 'string' || rawMessage.trim().length === 0) {
      return res.status(400).json({ error: 'متن پیام الزامی است.' });
    }
    const userMessage = rawMessage.trim().slice(0, MAX_MESSAGE_LENGTH);

    // 🛡️ تاریخچه و پروفایل از دیتابیس خوانده می‌شوند، نه از بدنه‌ی درخواست کلاینت.
    const [userDNA, historyRows, profileRows, coach] = await Promise.all([
      MemoryEngine.getUserDNA(userId),
      MemoryEngine.getRecentMessages(userId, HISTORY_TURNS_FOR_PROMPT),
      prisma.profileAnswer.findMany({ where: { userId }, select: { questionId: true, value: true } }),
      // 🐛 پیش‌تر چت تقریباً هیچ‌چیز نمی‌دانست: نه الگوها، نه نمره‌های DNA، نه
      // پیمان روزانه، و نه حتی خلاصه‌ی گفتگوهای قبلیِ خودش. حالا همان پرونده‌ای
      // را می‌گیرد که تحلیل معامله می‌گیرد.
      buildCoachContext(prisma, userId, { initialBalance: INITIAL_RIAL_BALANCE }),
    ]);
    const chatHistory = historyRows.reverse().map((row) => ({ role: row.role, content: row.content }));

    // پاسخ‌های مسیر شناخت — چیزهایی که از روی معاملات قابل اندازه‌گیری نیستند
    // (سطح، سن، ترس غالب، سبک یادگیری) و لحن و توصیه‌ی مربی را تعیین می‌کنند.
    const userProfile = buildProfileSummary(profileRows);

    await MemoryEngine.saveMessage(userId, 'user', userMessage);

    const aiResult = await AiMentorService.getResponse({ userId, userMessage, userDNA, chatHistory, userProfile, coachBrief: coach.brief });

    const ui = aiResult?.uiResponse;
    if (ui?.shortAnswer) {
      await MemoryEngine.saveMessage(userId, 'mentor', ui.shortAnswer, {
        visualBlocks: ui.visualBlocks ?? [],
        psychMetrics: ui.psychMetrics ?? null,
        followUpQuestion: ui.followUpQuestion ?? null,
      });
    }

    // 🧬 خلاصه‌ی گفتگو ذخیره می‌شود، اما greedLevel/fearLevel/dominantTrait دیگر از
    // اینجا نوشته نمی‌شوند — این‌ها فقط از تاریخچه‌ی واقعی معاملات محاسبه می‌شوند
    // (server/services/dnaEngine.js)، نه از حدس مدل زبانی.
    if (aiResult?.dnaUpdate?.lastChatSummary) {
      await MemoryEngine.updateChatSummary(userId, aiResult.dnaUpdate.lastChatSummary);
    }

    res.status(200).json(aiResult);

  } catch (error) {
    console.error('AI Route Error:', error.message);
    res.status(502).json({
      uiResponse: {
        mentorName: 'حاج مهدی',
        greeting: 'مشکلی پیش اومده رفیق.',
        shortAnswer: 'متاسفانه ارتباط بک‌اند من با سیستم مرکزی قطع شد.',
        visualBlocks: [],
        followUpQuestion: 'می‌خوای یه رفرش بکنی؟',
      },
      dnaUpdate: {},
    });
  }
});

export default router;
