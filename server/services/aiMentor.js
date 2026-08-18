import { COACH_RULES } from './coachContext.js';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { buildDnaInsights } from './dnaInsights.js';

const AI_TIMEOUT_MS = 30000;
/** بودجه‌ی کلِ تحلیل یک معامله — شاملِ کشف نام مدل، نه فقط تولید متن. */
const ANALYSIS_BUDGET_MS = 28000;
const MODEL_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // نتیجه‌ی کشف مدل ۶ ساعت کش می‌شود
const PREFERRED_MODELS = ['gemini-1.5-flash', 'gemini-1.5-pro'];

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

let modelCache = { name: null, at: 0 };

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
          items: { type: SchemaType.OBJECT, properties: { icon: { type: SchemaType.STRING }, title: { type: SchemaType.STRING }, content: { type: SchemaType.STRING } } },
        },
        psychMetrics: { type: SchemaType.OBJECT, properties: { emotion: { type: SchemaType.STRING }, score: { type: SchemaType.NUMBER }, advice: { type: SchemaType.STRING } } },
        followUpQuestion: { type: SchemaType.STRING },
      },
      required: ['mentorName', 'greeting', 'shortAnswer', 'visualBlocks', 'followUpQuestion'],
    },
    // ⚠️ فقط lastChatSummary. پیش‌تر اینجا greedLevel/fearLevel/dominantTrait هم
    // خواسته می‌شد و مستقیم در دیتابیس می‌نشست — یعنی حدس مدل، جای محاسبه‌ی واقعی
    // از روی معاملات را می‌گرفت. حالا آن اعداد را dnaEngine.js از تاریخچه‌ی واقعی
    // می‌سازد؛ این مدل فقط تاریخچه‌ی گفتگو را خلاصه می‌کند.
    dnaUpdate: {
      type: SchemaType.OBJECT,
      properties: { lastChatSummary: { type: SchemaType.STRING } },
    },
  },
  required: ['uiResponse', 'dnaUpdate'],
};

const fallbackResponse = (shortAnswer) => ({
  uiResponse: {
    mentorName: 'هوگو',
    greeting: 'خطای ارتباط با هسته',
    shortAnswer,
    visualBlocks: [],
    followUpQuestion: 'کمی بعد دوباره تست کن.',
  },
  dnaUpdate: {},
});

/** نام بهترین مدل در دسترس را برمی‌گرداند (با کش، تا به ازای هر پیام یک درخواست اضافه به گوگل نرود). */
async function resolveModelName(apiKey) {
  if (modelCache.name && Date.now() - modelCache.at < MODEL_CACHE_TTL_MS) {
    return modelCache.name;
  }

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  if (!Array.isArray(data?.models)) throw new Error('MODEL_LIST_UNAVAILABLE');

  const available = data.models
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => m.name.replace('models/', ''));

  if (available.length === 0) throw new Error('NO_MODEL_ENABLED');

  const selected = PREFERRED_MODELS.find((name) => available.includes(name)) || available[0];
  modelCache = { name: selected, at: Date.now() };
  console.log(`[AI Engine] 🎯 Selected model: ${selected} (cached for 6h)`);
  return selected;
}

class AiMentorService {
  static async getResponse({ userId, userMessage, userDNA = {}, chatHistory = [], userProfile = [], coachBrief = '' }) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return fallbackResponse('سرویس هوش مصنوعی روی سرور پیکربندی نشده است.');
    }

    const recentHistory = chatHistory.length > 0
      ? chatHistory.slice(-4).map((m) => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n')
      : 'این اولین پیام است.';

    const insights = buildDnaInsights({
      totalTrades: userDNA.totalTrades,
      greedLevel: userDNA.psychology?.greedLevel,
      fearLevel: userDNA.psychology?.fearLevel,
      disciplineScore: userDNA.psychology?.disciplineScore,
      avgRiskReward: userDNA.avgRiskReward,
      fomoTrades: userDNA.fomoTrades,
      revengeTrades: userDNA.revengeTrades,
    });

    const dnaBrief = insights.ready
      ? insights.metrics.map((m) => `${m.title}: ${m.display} (${m.label})`).join('، ')
      : `هنوز فقط ${userDNA.totalTrades ?? 0} معامله‌ی بسته‌شده دارد — برای تحلیل رفتاری کافی نیست.`;

    // آنچه کاربر خودش درباره‌ی خودش گفته — سطح، سن، ترس، سبک یادگیری. این‌ها از
    // معاملات قابل استخراج نیستند و تعیین می‌کنند مربی با چه لحنی حرف بزند.
    const profileBrief = userProfile.length > 0
      ? userProfile.map((l) => `- ${l}`).join('\n')
      : '- هنوز چیزی از خودش نگفته است.';

    const prompt = `شما 'هوگو' مربی بازار طلای آبشده هستید — همان شخصیتی که در کل سایت کنار کاربر است.

آنچه کاربر درباره‌ی خودش گفته (پاسخ به سؤال‌های شناخت):
${profileBrief}

# پرونده‌ی این کاربر
${coachBrief}

## جمع‌بندی سیستم
${insights.headline}

## تاریخچه‌ی همین گفتگو
${recentHistory}

پیام کاربر: "${userMessage}"

${COACH_RULES}

قواعد مخصوص این پاسخ:
- visualBlocks حداکثر ۳ کارت کوتاه و عملی باشد؛ هر کدام یک نکته، نه یک مقاله. icon یک ایموجی تنها باشد.
- psychMetrics: emotion یک کلمه، score بین ۰ تا ۱۰۰، advice یک جمله‌ی عملی و قابل انجام.
- followUpQuestion سؤالی باشد که خودِ کاربر ممکن است بعداً بپرسد، نه سؤال از او.
- lastChatSummary را طوری بنویس که مربیِ گفتگوی بعدی با خواندنش بداند اینجا چه گذشت و چه قراری گذاشته شد.
- لحن و عمق پاسخ را با آنچه کاربر درباره‌ی خودش گفته تنظیم کن: برای تازه‌کار
  اصطلاح را توضیح بده، برای باتجربه سر اصل مطلب برو. اگر گفته رک حرف بزن رک باش،
  اگر گفته با ملایمت، ملایم.

پاسخ را دقیقاً مطابق با ساختار JSON بازگردان.`;

    let timeoutHandle;
    try {
      const targetModelName = await resolveModelName(apiKey);

      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: targetModelName,
        systemInstruction: 'شما مربی دلسوز و حرفه‌ای بازار طلای آبشده هستید. پاسخ‌های صریح و بازاری بدهید.',
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const timeoutPromise = new Promise((_, reject) => {
        timeoutHandle = setTimeout(() => reject(new Error('TIMEOUT')), AI_TIMEOUT_MS);
      });

      const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
      return JSON.parse(result.response.text().trim());

    } catch (error) {
      // 🛡️ جزئیات خطای داخلی در production به کاربر نشان داده نمی‌شود
      console.error(`AI Master Fallback Error [user=${userId}]:`, error.message);
      const detail = IS_PRODUCTION ? '' : ` (جزئیات: ${String(error.message).slice(0, 60)})`;
      return fallbackResponse(`ارتباط با سرویس هوش مصنوعی برقرار نشد.${detail}`);
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  /**
   * تحلیل یک معامله‌ی مشخص.
   *
   * برخلاف گفتگوی آزاد، اینجا مربی همه‌ی بافتار یک معامله را دارد: قیمت ورود و
   * خروج، حد سود و ضرر، مدت نگه‌داری، احساس و یادداشت خودِ کاربر، و آنچه روی
   * چارت کشیده بوده. پس می‌تواند درباره‌ی همان تصمیمِ مشخص حرف بزند، نه کلیات.
   *
   * خروجی متن ساده است، نه JSON — چون یک تحلیل روایی است و شکستنش به کارت‌های
   * کوچک، پیوستگی استدلال را از بین می‌برد.
   */
  static async analyzeTrade({ userId, tradeBrief, chartBrief, profileBrief, coachBrief, question }) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { ok: false, error: 'سرویس هوش مصنوعی روی سرور پیکربندی نشده است.' };

    const prompt = `شما 'هوگو' مربی بازار طلای آبشده هستید و می‌خواهید یک معامله‌ی مشخصِ کاربر را نقد کنید.

معامله:
${tradeBrief}

کاری که کاربر روی چارت کرده بود:
${chartBrief}

آنچه کاربر درباره‌ی خودش گفته:
${profileBrief}

# پرونده‌ی این کاربر
${coachBrief}
${question ? `\nسؤال مشخص کاربر درباره‌ی این معامله: «${question}»` : ''}

یک تحلیل بنویس با این ساختار و دقیقاً همین ترتیب، هر بخش با تیتر کوتاه:

**ورود**: نقطه‌ی ورودش درست بود یا نه، و چرا. اگر سطحی روی چارت کشیده بود، به آن اشاره کن.
**خروج**: زود بست، دیر بست، یا به‌موقع؟ اگر حد سود یا ضرر نداشت، تأثیرش را بگو.
**مدیریت ریسک**: حجم و حد ضررش نسبت به این معامله منطقی بود؟
**درس این معامله**: یک جمله‌ی مشخص و قابل اجرا برای دفعه‌ی بعد.

${COACH_RULES}

قواعد مخصوص این تحلیل:
- صادق باش. اگر معامله‌ی خوبی بوده بگو خوب بوده؛ تعریف الکی به کاربر ضرر می‌زند.
- اگر این معامله نمونه‌ی یکی از الگوهای پرونده است، همان‌جا با عددش وصلش کن.
- لحن را با آنچه کاربر درباره‌ی خودش گفته تنظیم کن.
- حداکثر ۲۵۰ کلمه.`;

    // ⏱️ یک بودجه‌ی زمانی برای کلِ کار، نه فقط برای تولید متن.
    // کشف نام مدل خودش تا ۱۰ ثانیه طول می‌کشد و پیش‌تر بیرون از مهلت بود، یعنی
    // بدترین حالت ۴۰ ثانیه می‌شد. اگر پاسخ دیرتر از مهلتِ پراکسیِ جلویی برسد،
    // کاربر به‌جای پیام فارسیِ ما، صفحه‌ی خطای پراکسی را می‌گیرد — بی‌معنا و
    // غیرقابل عیب‌یابی. پس عمداً زودتر از آن، خودمان با خطای روشن برمی‌گردیم.
    const deadline = Date.now() + ANALYSIS_BUDGET_MS;
    let timeoutHandle;
    try {
      const targetModelName = await resolveModelName(apiKey);
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: targetModelName,
        systemInstruction: 'شما مربی دلسوز و رک بازار طلای آبشده هستید که معاملات را بی‌تعارف نقد می‌کند.',
      });

      const timeoutPromise = new Promise((_, reject) => {
        const remaining = Math.max(2000, deadline - Date.now());
        timeoutHandle = setTimeout(() => reject(new Error('TIMEOUT')), remaining);
      });

      const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
      const text = result.response.text().trim();
      if (!text) return { ok: false, error: 'پاسخی از مربی دریافت نشد.' };
      return { ok: true, content: text };
    } catch (error) {
      console.error(`AI Trade Analysis Error [user=${userId}]:`, error.message);
      // «دیر شد» و «وصل نشد» دو مشکل متفاوت‌اند و دو کار متفاوت از کاربر می‌خواهند
      const isTimeout = error.message === 'TIMEOUT' || error.name === 'TimeoutError';
      if (isTimeout) {
        return { ok: false, error: 'مربی به‌موقع جواب نداد. یک بار دیگر بزن — معمولاً بار دوم می‌گیرد.' };
      }
      const detail = IS_PRODUCTION ? '' : ` (جزئیات: ${String(error.message).slice(0, 60)})`;
      return { ok: false, error: `ارتباط با سرویس هوش مصنوعی برقرار نشد.${detail}` };
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  /**
   * نقدِ کلِ یک تلاشِ میدان تصمیم (به‌خصوص تمرین آزاد) — نه یک معامله‌ی مشخص،
   * بلکه برنامه، رسم‌های روی چارت، و نمره‌ی قطعیِ سایت با هم.
   *
   * ⚠️ عمداً جدا از analyzeTrade است، نه یک if داخل همان تابع: پرامپت‌ها موضوع
   * متفاوتی دارند (کلِ تحلیل، نه یک معامله) و قاطی‌شان کردن هر دو را ضعیف می‌کرد.
   */
  static async analyzeChartAnalysis({ userId, analysisBrief, chartBrief, profileBrief, coachBrief, question }) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { ok: false, error: 'سرویس هوش مصنوعی روی سرور پیکربندی نشده است.' };

    const prompt = `شما 'هوگو' مربی بازار طلای آبشده هستید و می‌خواهید تحلیلِ یک تلاشِ کاملِ «میدان تصمیم» را نقد کنید — نه فقط یک معامله، بلکه کل کاری که کاربر پیش از تصمیم‌گیری روی چارت انجام داده.

خلاصه‌ی تلاش (برنامه، معاملات، نمره‌ی موتورِ قطعیِ سایت):
${analysisBrief}

کاری که کاربر روی چارت کرده بود:
${chartBrief}

آنچه کاربر درباره‌ی خودش گفته:
${profileBrief}

# پرونده‌ی این کاربر
${coachBrief}
${question ? `\nسؤال مشخص کاربر: «${question}»` : ''}

یک تحلیل بنویس با این ساختار و دقیقاً همین ترتیب، هر بخش با تیتر کوتاه:

**تحلیل روی چارت**: خط، سطح، ناحیه یا کانالی که کشیده واقعاً روی کف/سقف‌های معتبر بوده یا دلبخواهی؟ اگر چیزی نکشیده، همین را رک بگو.
**پایبندی**: معامله‌اش (اگر معامله‌ای بوده) با همان تحلیل و برنامه‌ای که نوشته بود می‌خواند یا نه.
**مدیریت ریسک**: حجم و حد ضرر نسبت به برنامه‌اش منطقی بود؟
**درس این تلاش**: یک جمله‌ی مشخص و قابل اجرا برای دفعه‌ی بعد.

${COACH_RULES}

قواعد مخصوص این تحلیل:
- صادق باش. اگر تحلیلش واقعاً روی داده‌های واقعی بازار بوده بگو خوب بوده؛ تعریف الکی به کاربر ضرر می‌زند.
- عددهای نمره‌ی سیستم را که در خلاصه آمده به کاربر یادآوری کن، نه اینکه نادیده‌شان بگیری یا دوباره از صفر حدس بزنی.
- لحن را با آنچه کاربر درباره‌ی خودش گفته تنظیم کن.
- حداکثر ۲۵۰ کلمه.`;

    const deadline = Date.now() + ANALYSIS_BUDGET_MS;
    let timeoutHandle;
    try {
      const targetModelName = await resolveModelName(apiKey);
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: targetModelName,
        systemInstruction: 'شما مربی دلسوز و رک بازار طلای آبشده هستید که تحلیل‌ها را بی‌تعارف نقد می‌کند.',
      });

      const timeoutPromise = new Promise((_, reject) => {
        const remaining = Math.max(2000, deadline - Date.now());
        timeoutHandle = setTimeout(() => reject(new Error('TIMEOUT')), remaining);
      });

      const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
      const text = result.response.text().trim();
      if (!text) return { ok: false, error: 'پاسخی از مربی دریافت نشد.' };
      return { ok: true, content: text };
    } catch (error) {
      console.error(`AI Attempt Analysis Error [user=${userId}]:`, error.message);
      const isTimeout = error.message === 'TIMEOUT' || error.name === 'TimeoutError';
      if (isTimeout) {
        return { ok: false, error: 'مربی به‌موقع جواب نداد. یک بار دیگر بزن — معمولاً بار دوم می‌گیرد.' };
      }
      const detail = IS_PRODUCTION ? '' : ` (جزئیات: ${String(error.message).slice(0, 60)})`;
      return { ok: false, error: `ارتباط با سرویس هوش مصنوعی برقرار نشد.${detail}` };
    } finally {
      clearTimeout(timeoutHandle);
    }
  }
}

export { AiMentorService };
