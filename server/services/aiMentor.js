import { GoogleGenAI, Type } from '@google/genai';

const MODEL = 'gemini-2.0-flash';
const TIMEOUT_MS = 15000;

let aiClient = null;

function getClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

const schema = {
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
            properties: {
              icon: { type: Type.STRING },
              title: { type: Type.STRING },
              content: { type: Type.STRING },
            },
          },
        },
        psychMetrics: {
          type: Type.OBJECT,
          properties: {
            emotion: { type: Type.STRING },
            score: { type: Type.NUMBER },
            advice: { type: Type.STRING },
          },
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
};

const SYSTEM_PROMPT = `شما "حاج مرتضی" هستید — مربی هوشمند، دلسوز و حرفه‌ای بازار طلای آب‌شده ایران.
قوانین:
- پاسخ‌ها مینیمال، دوستانه و تعاملی باشید. پاسخ مقاله‌ای ممنوع.
- اگر رفتار کاربر تغییر روانشناختی نشان می‌دهد، در dnaUpdate ثبت کنید.
- همیشه مکالمه را با یک سوال باز تمام کنید.`;

const FALLBACK_RESPONSE = {
  uiResponse: {
    mentorName: 'حاج مرتضی',
    greeting: 'مشکلی پیش اومد رفیق.',
    shortAnswer: 'هسته پردازشی من الان در دسترس نیست. لطفاً چند لحظه دیگر دوباره تلاش کن.',
    visualBlocks: [],
    psychMetrics: null,
    followUpQuestion: 'می‌خوای دوباره تلاش کنیم؟',
  },
  dnaUpdate: {},
};

function buildPrompt({ userMessage, userDNA, chatHistory }) {
  const safeDNA = { ...userDNA };
  if (safeDNA.completedTrades?.length > 5) {
    safeDNA.completedTrades = safeDNA.completedTrades.slice(0, 5);
  }

  const historyText =
    chatHistory?.length > 0
      ? chatHistory
          .slice(-4)
          .map((m) => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`)
          .join('\n')
      : 'این اولین پیام است.';

  return [
    `اطلاعات معاملاتی کاربر (Trading DNA): ${JSON.stringify(safeDNA)}`,
    `تاریخچه گفتگو:\n${historyText}`,
    `پیام جدید کاربر: "${userMessage}"`,
  ].join('\n\n');
}

async function callGemini(ai, prompt) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        systemInstruction: SYSTEM_PROMPT,
        responseSchema: schema,
      },
      // @ts-ignore — abort signal برای timeout
      abortSignal: controller.signal,
    });

    // response.text یک getter property هست — بدون پرانتز
    const rawText = response.text.trim();

    if (!rawText) throw new Error('Empty response from Gemini');

    const parsed = JSON.parse(rawText);

    if (!parsed.uiResponse?.shortAnswer) {
      throw new Error('Invalid response structure: missing uiResponse.shortAnswer');
    }

    return parsed;
  } finally {
    clearTimeout(timeout);
  }
}

class AiMentorService {
  static async getResponse({ userId, userMessage, userDNA = {}, chatHistory = [] }) {
    if (!process.env.GEMINI_API_KEY) {
      console.error('[AI] GEMINI_API_KEY is not set in environment');
      return {
        uiResponse: {
          ...FALLBACK_RESPONSE.uiResponse,
          shortAnswer: 'کلید API تنظیم نشده. با ادمین تماس بگیر.',
        },
        dnaUpdate: {},
      };
    }

    if (!userMessage?.trim()) {
      return {
        uiResponse: {
          ...FALLBACK_RESPONSE.uiResponse,
          shortAnswer: 'متنی ارسال نشده.',
        },
        dnaUpdate: {},
      };
    }

    const ai = getClient();
    const prompt = buildPrompt({ userMessage, userDNA, chatHistory });

    try {
      return await callGemini(ai, prompt);
    } catch (error) {
      if (error.name === 'AbortError') {
        console.error('[AI] Request timed out after', TIMEOUT_MS, 'ms');
        return {
          ...FALLBACK_RESPONSE,
          uiResponse: {
            ...FALLBACK_RESPONSE.uiResponse,
            shortAnswer: 'هسته پردازشی در زمان مقرر پاسخ نداد. دوباره تلاش کن.',
          },
        };
      }

      console.error('[AI] Gemini error:', error.message || error);

      return FALLBACK_RESPONSE;
    }
  }
}

export { AiMentorService };