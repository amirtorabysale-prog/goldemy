import { GoogleGenAI, Type } from '@google/genai'; // مطمئن شو npm install @google/genai را زده باشی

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
        uiResponse: { mentorName: 'حاج مرتضی', greeting: 'خطا', shortAnswer: 'API Key تنظیم نشده', visualBlocks: [], followUpQuestion: '' }, 
        dnaUpdate: {} 
      };
    }

    const ai = getClient();
    const recentHistory = chatHistory.map(m => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n');

    const prompt = `شما 'حاج مرتضی' مربی بازار طلای آبشده هستید. 
    اطلاعات کاربر: ${JSON.stringify(userDNA)}
    تاریخچه گفتگو: ${recentHistory}
    پیام کاربر: ${userMessage}
    پاسخ باید با فرمت JSON دقیق باشد.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash', // مدل اصلاح شده
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          // Schema همان است که قبلاً داشتی و درست بود
        }
      });
      return JSON.parse(response.text().trim());
    } catch (error) {
      console.error("AI Error:", error);
      return { uiResponse: { mentorName: 'حاج مرتضی', greeting: 'خطا', shortAnswer: 'ارتباط با سرور هوش مصنوعی قطع شد.', visualBlocks: [], followUpQuestion: '' }, dnaUpdate: {} };
    }
  }
}
export { AiMentorService };