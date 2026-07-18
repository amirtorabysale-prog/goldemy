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
        uiResponse: { mentorName: 'حاج مرتضی', greeting: 'خطا', shortAnswer: 'کلید API در سرور تنظیم نشده.', visualBlocks: [], followUpQuestion: '' }, 
        dnaUpdate: {} 
      };
    }

    const ai = getClient();
    
    // 🚀 تکنیک ۱: فشرده‌سازی توکن‌ها (جلوگیری از ارور Input Token Exhausted)
    // فقط ۴ پیام آخر رو می‌فرستیم تا حافظه جمینای پر نشه
    const recentHistory = chatHistory && chatHistory.length > 0
      ? chatHistory.slice(-4).map(m => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n')
      : 'این اولین پیام است.';

    // فقط ۵ معامله آخر رو برای تحلیل می‌فرستیم
    let safeDNA = { ...userDNA };
    if (safeDNA.completedTrades && safeDNA.completedTrades.length > 5) {
        safeDNA.completedTrades = safeDNA.completedTrades.slice(0, 5); 
    }

    const prompt = `شما 'حاج مرتضی' مربی بازار طلای آبشده هستید. 
    اطلاعات معاملاتی کاربر: ${JSON.stringify(safeDNA)}
    تاریخچه گفتگو: ${recentHistory}
    پیام جدید کاربر: "${userMessage}"
    پاسخ باید دقیقاً مطابق با ساختار JSON درخواستی باشد.`;

    const schemaConfig = {
      responseMimeType: 'application/json',
      systemInstruction: 'شما مربی دلسوز و حرفه‌ای بازار طلای آبشده هستید.',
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
                items: { type: Type.OBJECT, properties: { icon: { type: Type.STRING }, title: { type: Type.STRING }, content: { type: Type.STRING } } },
              },
              psychMetrics: { type: Type.OBJECT, properties: { emotion: { type: Type.STRING }, score: { type: Type.NUMBER }, advice: { type: Type.STRING } } },
              followUpQuestion: { type: Type.STRING },
            },
            required: ['mentorName', 'greeting', 'shortAnswer', 'visualBlocks', 'followUpQuestion'],
          },
          dnaUpdate: {
            type: Type.OBJECT,
            properties: { greedLevel: { type: Type.NUMBER }, fearLevel: { type: Type.NUMBER }, dominantTrait: { type: Type.STRING }, lastChatSummary: { type: Type.STRING } },
          },
        },
        required: ['uiResponse', 'dnaUpdate'],
      },
    };

    // تابع کمکی برای ارسال درخواست
    const tryGenerate = async (modelName) => {
      return await ai.models.generateContent({ model: modelName, contents: prompt, config: schemaConfig });
    };

    try {
      let response;
      
      // 🚀 تکنیک ۲: موتور جایگزینِ خودکار (Multi-Model Fallback)
      try {
        // ابتدا با مدل 1.5-flash تست می‌کنیم (پایدارترین مدل)
        const aiPromise = tryGenerate('gemini-1.5-flash');
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 12000));
        response = await Promise.race([aiPromise, timeoutPromise]);
      } catch (firstError) {
        console.warn(`[AI Engine] 1.5-flash failed (${firstError.message}). Falling back to 1.5-flash-8b...`);
        // اگر ارور 429 یا 404 داد، بلافاصله روی مدل 8b (مدل فوق‌سبک گوگل) سوییچ می‌کند
        const fallbackPromise = tryGenerate('gemini-1.5-flash-8b');
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 12000));
        response = await Promise.race([fallbackPromise, timeoutPromise]);
      }

      const rawText = response.text().trim();

      try {
        const parsedData = JSON.parse(rawText);
        if (!parsedData.uiResponse) throw new Error("JSON format is incomplete");
        return parsedData;
      } catch (parseError) {
        console.error("Safe Parse Error:", parseError);
        throw new Error("پاسخ دریافتی ساختار نامعتبر داشت.");
      }

    } catch (error) {
      console.error("AI Service Error Final:", error.message);
      
      // اگر همه سهمیه‌ها پر شده بود، پیام واضحی به فرانت‌اند می‌فرستد
      return { 
        uiResponse: { 
            mentorName: 'حاج مرتضی', 
            greeting: 'ترافیک سنگین', 
            shortAnswer: error.message === 'TIMEOUT' 
              ? 'هسته پردازشی در زمان مقرر پاسخ نداد.' 
              : 'سهمیه رایگان هوش مصنوعی شما در گوگل موقتاً پر شده است. چند دقیقه دیگر تلاش کنید.', 
            visualBlocks: [], 
            followUpQuestion: '' 
        }, 
        dnaUpdate: {} 
      };
    }
  }
}

export { AiMentorService };