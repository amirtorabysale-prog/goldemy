import { GoogleGenAI, Type } from '@google/genai';

let aiClient = null;

function getClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is required');
    // ساخت کلاینت با کلید پولی شما
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

class AiMentorService {
  static async getResponse({ userId, userMessage, userDNA = {}, chatHistory = [] }) {
    if (!process.env.GEMINI_API_KEY) {
      return { 
        uiResponse: { mentorName: 'حاج مرتضی', greeting: 'خطا', shortAnswer: 'کلید API تنظیم نشده.', visualBlocks: [], followUpQuestion: '' }, 
        dnaUpdate: {} 
      };
    }

    const ai = getClient();
    
    // فشرده‌سازی تاریخچه
    const recentHistory = chatHistory && chatHistory.length > 0
      ? chatHistory.slice(-4).map(m => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n')
      : 'این اولین پیام است.';

    // فشرده‌سازی DNA
    let safeDNA = { ...userDNA };
    if (safeDNA.completedTrades && safeDNA.completedTrades.length > 5) {
        safeDNA.completedTrades = safeDNA.completedTrades.slice(0, 5); 
    }

    const prompt = `شما 'حاج مرتضی' مربی بازار طلای آبشده هستید. 
    اطلاعات کاربر: ${JSON.stringify(safeDNA)}
    تاریخچه گفتگو: ${recentHistory}
    پیام کاربر: "${userMessage}"
    پاسخ را در فرمت JSON دقیق بفرست.`;

    const schemaConfig = {
      responseMimeType: 'application/json',
      systemInstruction: 'شما مربی دلسوز و باتجربه بازار طلای آبشده هستید.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          uiResponse: {
            type: Type.OBJECT,
            properties: {
              mentorName: { type: Type.STRING },
              greeting: { type: Type.STRING },
              shortAnswer: { type: Type.STRING },
              visualBlocks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { icon: { type: Type.STRING }, title: { type: Type.STRING }, content: { type: Type.STRING } } } },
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

    // 🚀 لیست استراتژیک برای اکانت‌های شارژ شده (Paid)
    const MODELS = [
      'gemini-1.5-pro',   // انتخاب اول: پرچمدار و باهوش‌ترین مدل پایدار
      'gemini-1.5-flash', // انتخاب دوم: مدل سریع و پایدار
      'gemini-pro'        // انتخاب سوم: مدل قدیمی‌تر اما همیشه در دسترس
    ];
    
    let lastError = null;

    for (const modelName of MODELS) {
      try {
        console.log(`[AI Engine] Trying model: ${modelName}...`);
        const aiPromise = ai.models.generateContent({ model: modelName, contents: prompt, config: schemaConfig });
        
        // زمان انتظار را کمی بیشتر کردیم چون مدل pro عمیق‌تر فکر می‌کند
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 15000));
        
        const response = await Promise.race([aiPromise, timeoutPromise]);
        
        const rawText = response.text().trim();
        return JSON.parse(rawText);

      } catch (error) {
        console.warn(`[AI Fallback] Model ${modelName} failed. Error:`, error.message);
        lastError = error;
        // اگر تایم‌اوت شد حلقه را بشکن
        if (error.message === 'TIMEOUT') break; 
      }
    }

    console.error("All AI Models Failed. Final Error:", lastError?.message);
    
    return { 
      uiResponse: { 
          mentorName: 'حاج مرتضی', 
          greeting: 'مشکل در نام‌گذاری مدل', 
          shortAnswer: 'گوگل در حال آپدیت سرورهاست. به لاگ‌های Railway نگاه کن.', 
          visualBlocks: [], 
          followUpQuestion: 'دوباره تلاش کن.' 
      }, 
      dnaUpdate: {} 
    };
  }
}

export { AiMentorService };