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
        uiResponse: { 
            mentorName: 'حاج مرتضی', 
            greeting: 'خطا', 
            shortAnswer: 'کلید API تنظیم نشده.', 
            visualBlocks: [], 
            followUpQuestion: 'از ادمین بپرس!' 
        }, 
        dnaUpdate: {} 
      };
    }

    const ai = getClient();
    
    // مرتب‌سازی تاریخچه چت برای تزریق به هوش مصنوعی
    const recentHistory = chatHistory && chatHistory.length > 0
      ? chatHistory.map(m => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n')
      : 'این اولین پیام است.';

    const prompt = `شما 'حاج مرتضی' مربی بازار طلای آبشده هستید. 
    اطلاعات معاملاتی کاربر (Trading DNA): ${JSON.stringify(userDNA)}
    تاریخچه گفتگو: ${recentHistory}
    پیام جدید کاربر: "${userMessage}"
    پاسخ باید دقیقاً مطابق با ساختار JSON درخواستی باشد.`;

    try {
      const response = await ai.models.generateContent({
        // مدل روی 1.5-flash تنظیم شد تا مشکل محدودیت سهمیه (429) برطرف شود
        model: 'gemini-1.5-flash', 
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          systemInstruction: 'شما مربی بازار طلای آبشده (حاج مرتضی) هستید. پاسخ‌های صریح و بازاری بدهید.',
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

      return JSON.parse(response.text().trim());
    } catch (error) {
      console.error("AI Error:", error);
      return { 
        uiResponse: { 
            mentorName: 'حاج مرتضی', 
            greeting: 'خطا', 
            shortAnswer: 'ارتباط با هسته پردازشی قطع شد. دوباره امتحان کن.', 
            visualBlocks: [], 
            followUpQuestion: '' 
        }, 
        dnaUpdate: {} 
      };
    }
  }
}
export { AiMentorService };