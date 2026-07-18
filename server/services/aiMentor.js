import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

class AiMentorService {
  static async getResponse({ userId, userMessage, userDNA = {}, chatHistory = [] }) {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      return { uiResponse: { mentorName: 'حاج مرتضی', greeting: 'خطا', shortAnswer: 'کلید API در سرور یافت نشد.', visualBlocks: [], followUpQuestion: '' }, dnaUpdate: {} };
    }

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
    پاسخ را دقیقاً مطابق با ساختار JSON بازگردان.`;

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

    try {
      // 🚀 گام ۱: کشف خودکارِ مدل‌های زنده (Dynamic Discovery)
      const modelsResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
      const modelsData = await modelsResponse.json();
      
      if (!modelsData.models) {
        throw new Error("لیست مدل‌ها از گوگل دریافت نشد.");
      }

      // 🚀 گام ۲: فیلتر کردن مدل‌هایی که قابلیت تولید متن (generateContent) دارند
      const validModels = modelsData.models
        .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => m.name.replace('models/', '')); // حذف پیشوند models/
      
      console.log("[AI Engine] Live models available:", validModels.join(', '));

      if (validModels.length === 0) {
         throw new Error("هیچ مدلی برای کلید API شما فعال نیست.");
      }

      // 🚀 گام ۳: انتخاب هوشمندِ بهترین مدل (اول flash، بعد pro، در نهایت هر مدلی که زنده بود!)
      const targetModelName = 
        validModels.find(m => m.includes('flash') && !m.includes('vision')) || 
        validModels.find(m => m.includes('pro') && !m.includes('vision')) || 
        validModels[0];

      console.log(`[AI Engine] 🎯 Selected Best Model: ${targetModelName}`);

      // 🚀 گام ۴: ارسال درخواست دقیق به مدلی که ۱۰۰٪ وجود دارد
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: targetModelName,
        systemInstruction: 'شما مربی دلسوز و حرفه‌ای بازار طلای آبشده هستید. پاسخ‌های صریح و بازاری بدهید.',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: responseSchema,
        }
      });

      const aiPromise = model.generateContent(prompt);
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 15000));
      
      const result = await Promise.race([aiPromise, timeoutPromise]);
      const rawText = result.response.text().trim();
      
      return JSON.parse(rawText);

    } catch (error) {
      console.error("AI Master Fallback Error:", error.message);
      return { 
        uiResponse: { 
            mentorName: 'حاج مرتضی', 
            greeting: 'خطای ارتباط با هسته', 
            shortAnswer: `ارتباط با گوگل برقرار شد اما پاسخی نگرفتم. (جزئیات: ${error.message.substring(0, 40)})`, 
            visualBlocks: [], 
            followUpQuestion: 'کمی بعد دوباره تست کن.' 
        }, 
        dnaUpdate: {} 
      };
    }
  }
}

export { AiMentorService };