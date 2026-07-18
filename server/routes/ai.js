import express from 'express';
import { AiMentorService } from '../services/aiMentor.js'; 

const router = express.Router();

router.post('/ai-mentor', async (req, res) => {
  try {
    // حل مشکل شماره ۲: پشتیبانی از هر دو فرمت ارسالی فرانت‌اند
    const { 
      userMessage, tradeData, 
      userDNA, marketContext, 
      chatHistory 
    } = req.body;

    // یکسان‌سازی متغیرها برای ارسال به مغز هوش مصنوعی
    const finalMessage = userMessage || (marketContext && marketContext.query) || "سلام، وضعیت معاملات من رو بررسی کن.";
    const finalDNA = userDNA || tradeData || {};
    const finalHistory = Array.isArray(chatHistory) ? chatHistory : [];

    const aiResult = await AiMentorService.getResponse({
      userId: req.user?.id || 'temp_user', 
      userMessage: finalMessage,
      userDNA: finalDNA,
      chatHistory: finalHistory
    });

    res.status(200).json(aiResult);

  } catch (error) {
    console.error("AI Route Error:", error);
    res.status(500).json({
      uiResponse: {
        mentorName: 'حاج مرتضی',
        greeting: 'مشکلی پیش اومده رفیق.',
        shortAnswer: 'متاسفانه ارتباط بک‌اند من با سیستم مرکزی قطع شد.',
        visualBlocks: [],
        followUpQuestion: 'می‌خوای یه رفرش بکنی؟'
      },
      dnaUpdate: {}
    });
  }
});

export default router;