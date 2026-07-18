import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

class AiMentorService {
  static async getResponse({ userId, userMessage, userDNA = {}, chatHistory = [] }) {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      return { 
        uiResponse: { mentorName: 'حاج مرتضی', greeting: 'خطا', shortAnswer: 'کلید API در سرور یافت نشد.', visualBlocks: [], followUpQuestion: '' }, 
        dnaUpdate: {} 
      };
    }

    // فشرده‌سازی تاریخچه برای جلوگیری از هدررفت توکن
    const recentHistory = chatHistory && chatHistory.length > 0
      ? chatHistory.slice(-4).map(m => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n')
      : 'این اولین پیام است.';

    // فشرده‌سازی اطلاعات معاملات
    let safeDNA = { ...userDNA };
    if (safeDNA.completedTrades && safeDNA.completedTrades.length > 5) {
        safeDNA.completedTrades = safeDNA.completedTrades.slice(0, 5); 
    }

    const prompt = `شما 'حاج مرتضی' مربی بازار طلای آبشده هستید. 
    اطلاعات کاربر: ${JSON.stringify(safeDNA)}
    تاریخچه گفتگو: ${recentHistory}
    پیام کاربر: "${userMessage}"
    پاسخ را دقیقاً مطابق با ساختار JSON بازگردان.`;

    // ساختار دقیق JSON برای پکیج generative-ai
    const responseSchema = {
      type: SchemaType.OBJECT,
      properties: {
        uiResponse: {
          type: SchemaType.OBJECT,
          properties: {
            mentorName: { type: SchemaType.STRING },
            greeting: { type: SchemaType.STRING },
            shortAnswer: { type: SchemaType.STRING },
            visualBlocks: {
              type: SchemaType.ARRAY,
              items: { type: SchemaType.OBJECT, properties: { icon: { type: SchemaType.STRING }, title: { type: SchemaType.STRING }, content: { type: SchemaType.STRING } } }
            },
            psychMetrics: { type: SchemaType.OBJECT, properties: { emotion: { type: SchemaType.STRING }, score: { type: SchemaType.NUMBER }, advice: { type: SchemaType.STRING } } },
            followUpQuestion: { type: SchemaType.STRING },
          },
          required: ['mentorName', 'greeting', 'shortAnswer', 'visualBlocks', 'followUpQuestion'],
        },
        dnaUpdate: {
          type: SchemaType.OBJECT,
          properties: { greedLevel: { type: SchemaType.NUMBER }, fearLevel: { type: SchemaType.NUMBER }, dominantTrait: { type: SchemaType.STRING }, lastChatSummary: { type: SchemaType.STRING } },
        },
      },
      required: ['uiResponse', 'dnaUpdate'],
    };

    const genAI = new GoogleGenerativeAI(apiKey);
    
    // استفاده از مدل‌های پایدار نسخه ۱.۵ (ابتدا flash برای سرعت، سپس pro)
    const MODELS = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-1.5-flash-8b'];
    let lastError = null;

    for (const modelName of MODELS) {
      try {
        console.log(`[AI Engine] Trying model: ${modelName}...`);
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: 'شما مربی دلسوز و حرفه‌ای بازار طلای آبشده هستید. پاسخ‌های صریح و بازاری بدهید.',
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: responseSchema,
          }
        });

        // مسابقه بین جواب گوگل و تایم‌اوت ۱۵ ثانیه‌ای
        const aiPromise = model.generateContent(prompt);
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 15000));
        
        const result = await Promise.race([aiPromise, timeoutPromise]);
        const rawText = result.response.text().trim();
        
        return JSON.parse(rawText);

      } catch (error) {
        console.warn(`[AI Fallback] Model ${modelName} failed. Error:`, error.message);
        lastError = error;
        if (error.message === 'TIMEOUT') break; 
      }
    }

    console.error("All AI Models Failed. Final Error:", lastError?.message);
    
    return { 
      uiResponse: { 
          mentorName: 'حاج مرتضی', 
          greeting: 'قطعی ارتباط', 
          shortAnswer: 'ارتباط با مغز مرکزی گوگل با مشکل مواجه شد. در حال عیب‌یابی هستم.', 
          visualBlocks: [], 
          followUpQuestion: 'لطفاً چند دقیقه دیگر پیام بده.' 
      }, 
      dnaUpdate: {} 
    };
  }
}

export { AiMentorService };