import { GoogleGenAI, Type } from '@google/genai';

let aiClient = null;

function getClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is required');
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

class AiMentorService {
  static async getResponse({ userId, userMessage, userDNA = {}, chatHistory = [] }) {
    if (!process.env.GEMINI_API_KEY) {
      return { 
        uiResponse: { mentorName: 'حاج مرتضی', greeting: 'خطا', shortAnswer: 'کلید API تنظیم نشده.', visualBlocks: [], followUpQuestion: 'از ادمین بپرس!' }, 
        dnaUpdate: {} 
      };
    }

    const ai = getClient();
    
    // حفظ حافظه: تبدیل آرایه تاریخچه به متن قابل فهم برای هوش مصنوعی
    const recentHistory = chatHistory && chatHistory.length > 0
      ? chatHistory.map(m => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n')
      : 'این اولین پیام است.';

    const prompt = `شما 'حاج مرتضی' مربی بازار طلای آبشده هستید. 
    اطلاعات معاملاتی کاربر: ${JSON.stringify(userDNA)}
    تاریخچه گفتگو: ${recentHistory}
    پیام جدید کاربر: "${userMessage}"
    پاسخ باید دقیقاً مطابق با ساختار JSON درخواستی باشد.`;

    try {
      // ساخت درخواست اصلی به جمینای با مدل اصلاح‌شده
      const aiPromise = ai.models.generateContent({
        model: 'gemini-2.0-flash', // حل مشکل شماره ۱ گزارش
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          systemInstruction: 'شما مربی بازار طلای آبشده هستید. پاسخ‌های بازاری بدهید.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              uiResponse: {
                type: Type.OBJECT,
                properties: {
                  mentorName: { type: Type.STRING },
                  greeting: { type: Type.STRING },
                  shortAnswer: { type: Type.STRING },
                  visualBlocks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: { icon: { type: Type.STRING }, title: { type: Type.STRING }, content: { type: Type.STRING } },
                    },
                  },
                  psychMetrics: {
                    type: Type.OBJECT,
                    properties: { emotion: { type: Type.STRING }, score: { type: Type.NUMBER }, advice: { type: Type.STRING } },
                  },
                  followUpQuestion: { type: Type.STRING },
                },
                required: ['mentorName', 'greeting', 'shortAnswer', 'visualBlocks', 'followUpQuestion'],
              },
              dnaUpdate: {
                type: Type.OBJECT,
                properties: {
                  greedLevel: { type: Type.NUMBER },
                  fearLevel: { type: Type.NUMBER },
                  dominantTrait: { type: Type.STRING },
                  lastChatSummary: { type: Type.STRING },
                },
              },
            },
            required: ['uiResponse', 'dnaUpdate'],
          },
        },
      });

      // حل مشکل شماره ۴: تنظیم Timeout ۱۲ ثانیه‌ای
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('TIMEOUT')), 12000)
      );

      // مسابقه بین جواب گوگل و تایم‌اوت!
      const response = await Promise.race([aiPromise, timeoutPromise]);
      const rawText = response.text().trim();

      // حل مشکل شماره ۳: Safe Parse برای جلوگیری از کرش
      try {
        const parsedData = JSON.parse(rawText);
        if (!parsedData.uiResponse) throw new Error("JSON format is incomplete");
        return parsedData;
      } catch (parseError) {
        console.error("Safe Parse Error:", parseError);
        throw new Error("پاسخ دریافتی ساختار نامعتبر داشت.");
      }

    } catch (error) {
      console.error("AI Service Error:", error.message);
      return { 
        uiResponse: { 
            mentorName: 'حاج مرتضی', 
            greeting: 'خطا در ارتباط', 
            shortAnswer: error.message === 'TIMEOUT' ? 'هسته پردازشی در زمان مقرر پاسخ نداد. ترافیک بالاست.' : 'ارتباط با سرور مرکزی قطع شد.', 
            visualBlocks: [], 
            followUpQuestion: '' 
        }, 
        dnaUpdate: {} 
      };
    }
  }
}

export { AiMentorService };