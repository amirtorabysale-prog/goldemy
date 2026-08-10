import { Router } from 'express';
import { AiMentorService } from '../services/aiMentor.js';
import { MemoryEngine } from '../services/MemoryEngine.js';
import { authMiddleware } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { buildProfileSummary } from '../services/profileQuestions.js';
import prisma from '../config/db.js';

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

router.post('/ai-mentor', authMiddleware, aiLimiter, async (req, res) => {
  const userId = req.user.userId;

  try {
    const rawMessage = req.body?.userMessage ?? req.body?.marketContext?.query;
    if (typeof rawMessage !== 'string' || rawMessage.trim().length === 0) {
      return res.status(400).json({ error: 'متن پیام الزامی است.' });
    }
    const userMessage = rawMessage.trim().slice(0, MAX_MESSAGE_LENGTH);

    // 🛡️ تاریخچه و پروفایل از دیتابیس خوانده می‌شوند، نه از بدنه‌ی درخواست کلاینت.
    const [userDNA, historyRows, profileRows] = await Promise.all([
      MemoryEngine.getUserDNA(userId),
      MemoryEngine.getRecentMessages(userId, HISTORY_TURNS_FOR_PROMPT),
      prisma.profileAnswer.findMany({ where: { userId }, select: { questionId: true, value: true } }),
    ]);
    const chatHistory = historyRows.reverse().map((row) => ({ role: row.role, content: row.content }));

    // پاسخ‌های مسیر شناخت — چیزهایی که از روی معاملات قابل اندازه‌گیری نیستند
    // (سطح، سن، ترس غالب، سبک یادگیری) و لحن و توصیه‌ی مربی را تعیین می‌کنند.
    const userProfile = buildProfileSummary(profileRows);

    await MemoryEngine.saveMessage(userId, 'user', userMessage);

    const aiResult = await AiMentorService.getResponse({ userId, userMessage, userDNA, chatHistory, userProfile });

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
        mentorName: 'حاج مرتضی',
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
