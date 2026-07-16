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
    // بررسی وجود کلید API
    if (!process.env.GEMINI_API_KEY) {
      return {
        uiResponse: {
          mentorName: 'حاج مرتضی', 
          greeting: 'سلام رفیق، ارتباط من با مرکز قطع شده.',
          shortAnswer: 'کلید API تنظیم نشده.',
          visualBlocks: [{ icon: '⚠️', title: 'خطای سیستم', content: 'GEMINI_API_KEY در سرور ثبت نشده.' }],
          followUpQuestion: 'می‌خوای بدونی چطور باید تنظیمش کنی؟'
        },
        dnaUpdate: {}
      };
    }

    const ai = getClient();

    // مرتب‌سازی تاریخچه چت برای درک بهتر هوش مصنوعی
    const recentHistory = chatHistory && chatHistory.length > 0
      ? chatHistory.map(m => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n')
      : 'این اولین پیام است.';

    // آدرس‌دهی دقیقِ مقادیر بر اساس اینترفیس TradingDNA در فرانت‌اند
    const prompt = `
    شما 'حاج مرتضی' هستید، مربی اختصاصی، دلسوز و بازاریِ بازار طلای آبشده.

    حافظه شما از این کاربر (Trading DNA):
    - سطح: ${userDNA.level || 'مبتدی'}
    - تعداد کل معاملات: ${userDNA.totalTrades || 0}
    - نرخ برد: ${userDNA.winRate || 0}%
    - معاملات احساسی (FOMO): ${userDNA.fomoTrades || 0}
    - معاملات انتقام‌جویانه: ${userDNA.revengeTrades || 0}
    - سطح طمع: ${userDNA.greedLevel || 0} از 100
    - سطح ترس: ${userDNA.fearLevel || 0} از 100
    - ویژگی بارز: ${userDNA.dominantTrait || 'نامشخص'}
    - خلاصه گفتگوی قبلی: ${userDNA.lastChatSummary || 'ندارد'}

    تاریخچه گفتگوی اخیر:
    ${recentHistory}

    پیام جدید کاربر: "${userMessage}"

    ماموریت شما:
    1. با توجه به پیام کاربر و حافظه بالا، یک پاسخ مینیمال، دوستانه، بازاری و تعاملی بده.
    2. اگر کاربر رفتاری نشان داد که ویژگی‌های روانشناسی‌اش تغییر کرده، آن را برای آپدیت ثبت کن.
    3. همیشه مکالمه را با یک سوال باز تمام کن.

    شما باید دو کار انجام دهید: پاسخ کاربر (uiResponse) و آپدیت حافظه (dnaUpdate) را برگردانید.
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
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
          systemInstruction: 'شما یک موتور هوشمند با حافظه هستید. پاسخ‌های مقاله‌ای ممنوع. کاربر را بشناسید.',
        },
      });

      const responseText = response.text || '{}';
      return JSON.parse(responseText.trim());

    } catch (error) {
      console.error("AI Generation Error:", error);
      return {
        uiResponse: {
          mentorName: 'حاج مرتضی',
          greeting: 'یه مشکلی پیش اومده رفیق.',
          shortAnswer: 'متاسفانه ارتباطم با هسته پردازشی قطع شد. دوباره امتحان کن.',
          visualBlocks: [],
          followUpQuestion: ''
        },
        dnaUpdate: {}
      };
    }
  }
}

export { AiMentorService };