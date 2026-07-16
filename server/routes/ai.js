import express from 'express';
// دقت کن که مسیر فایل aiMentor.js نسبت به این فایل درست باشد
// اگر aiMentor.js در پوشه اصلی (root) است، مسیر زیر درست است:
import { AiMentorService } from '../aiMentor.js'; 

const router = express.Router();

// مسیر نهایی این روت در سرور می‌شود: /api/ai-mentor
router.post('/ai-mentor', async (req, res) => {
  try {
    const { userMessage, userDNA, chatHistory } = req.body;

    // فراخوانی مغزِ حاج مرتضی و ارسال دیتا به آن
    const aiResult = await AiMentorService.getResponse({
      userId: req.user?.id || 'temp_user', // در صورت داشتن میدلورِ احراز هویت
      userMessage: userMessage || '',
      userDNA: userDNA || {},
      chatHistory: chatHistory || []
    });

    // برگرداندن جواب به فرانت‌اند (دقیقاً با فرمتی که React انتظار دارد)
    res.status(200).json(aiResult);

  } catch (error) {
    console.error("AI Route Error:", error);
    
    // ارسال پیام خطای استاندارد برای فرانت‌اند تا کرش نکند
    res.status(500).json({
      uiResponse: {
        mentorName: 'حاج مرتضی',
        greeting: 'مشکلی پیش اومده رفیق.',
        shortAnswer: 'متاسفانه هسته پردازشی من الان در دسترس نیست. اینترنت و کلید سرور رو چک کن.',
        visualBlocks: [],
        followUpQuestion: 'می‌خوای دوباره تلاش کنی؟'
      },
      dnaUpdate: {}
    });
  }
});

export default router;