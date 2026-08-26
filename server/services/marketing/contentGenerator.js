/**
 * Goldemy — مرکز بازاریابی هوشمند: مولدِ محتوای AI
 *
 * از همان Provider موجودِ پروژه (Gemini، @google/generative-ai) استفاده می‌کند —
 * بدون Integration موازیِ تازه. الگوی resolveModelName+responseSchema عیناً از
 * server/services/aiMentor.js گرفته شده.
 */

import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { resolveModelName } from '../aiModel.js';
import { BRAND_VOICE_RULES, HUGO_PERSONA_PROMPT, MESSAGE_STRUCTURE_HINT, PROMPT_VERSION } from './personas.js';
import { CONTENT_TYPE_LABEL } from './contentTypes.js';
import { fetchNews, newsBriefing } from './newsFeeds.js';

const AI_TIMEOUT_MS = 30000;
const DEFAULT_VARIANT_COUNT = 3;
const NEWS_FOR_PROMPT = 10;

/**
 * کدام نوع‌های محتوا به خبرِ واقعی نیاز دارند.
 *
 * ⚠️ فقط این‌ها فیدها را صدا می‌زنند. «نکته‌ی هوگو» یا «کوییز» به خبرِ امروز
 * ربطی ندارد و ده درخواستِ HTTP برایش، هم کند است هم بی‌فایده.
 */
export function needsNews(type) {
  return type === 'MARKET_NEWS';
}

const variantSchema = {
  type: SchemaType.OBJECT,
  properties: {
    variants: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          title: { type: SchemaType.STRING },
          body: { type: SchemaType.STRING },
          cta: { type: SchemaType.STRING },
          hashtags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
        },
        required: ['title', 'body'],
      },
    },
  },
  required: ['variants'],
};

function isHugoContent(channel, type) {
  return type === 'HUGO_TIP' || /hugo|هوگو/i.test(channel?.contentCategory || '');
}

/**
 * بخشِ خبریِ پرامپت.
 *
 * ⚠️ لحنِ این دستورها عمداً سخت‌گیر است. بدونِ «فقط از همین فهرست»، مدل خبرِ
 * فهرست را با چیزهایی که «می‌داند» قاطی می‌کند و نتیجه‌اش خبری است که نیمی
 * واقعی و نیمی ساختگی است — بدتر از خبرِ کاملاً ساختگی، چون قابلِ تشخیص نیست.
 */
export function buildNewsSection(briefing) {
  if (!briefing) {
    return 'هیچ خبرِ تازه‌ای در دسترس نیست. پس **هیچ خبری ننویس** و به‌جایش یک نکته‌ی آموزشیِ بی‌زمان بنویس.';
  }

  return `
اخبارِ واقعیِ امروز (از فیدِ خبرگزاری‌ها، همین حالا خوانده شده):

${briefing}

قواعدِ نوشتنِ خبر — بدونِ استثنا:
1. فقط و فقط از همین فهرست استفاده کن. اگر خبری این‌جا نیست، وجود ندارد.
2. هیچ عدد، تاریخ، نام یا نقلِ‌قولی که در این فهرست نیست ننویس. حتی اگر مطمئنی.
3. خبرِ انگلیسی را به فارسیِ روان **ترجمه** کن — تیترِ انگلیسی را عیناً نگذار.
4. با زبانِ خودت بنویس، نه کپیِ تیتر. بگو این خبر برای معامله‌گرِ طلا چه معنایی دارد.
5. یکی دو خبرِ مهم‌تر را انتخاب کن، نه همه را.
6. اگر خبری واقعاً به طلا/ارز ربط ندارد، رهایش کن.
7. اسمِ منبع را در متن بیاور («به گزارشِ …»).
`.trim();
}

/** قیمتِ زنده‌ی خودِ گلدمی — دقیق‌ترین دادهٔ در دسترس، و هیچ رقیبی ندارد. */
export function buildMarketSection(market) {
  if (!market?.gold?.value) return '';
  const fmt = (v) => new Intl.NumberFormat('en-US').format(Math.round(v));
  return `
قیمتِ زنده‌ی همین لحظه از خودِ گلدمی (این عدد واقعی است و می‌توانی به آن استناد کنی):
- طلای آبشده: ${fmt(market.gold.value)} تومان بر گرم
${market.usd?.value ? `- دلار: ${fmt(market.usd.value)} تومان` : ''}
`.trim();
}

function buildPrompt({ channel, type, topic, tone, length, recentTopics, briefing, market }) {
  const persona = isHugoContent(channel, type) ? HUGO_PERSONA_PROMPT : '';
  const typeLabel = CONTENT_TYPE_LABEL[type] || type;
  const avoidList = recentTopics.length
    ? `موضوعاتی که اخیراً برای این کانال نوشته شده و نباید تکرار شوند:\n${recentTopics.map((t) => `- ${t}`).join('\n')}`
    : 'هنوز محتوای قبلی‌ای برای این کانال ثبت نشده.';

  return `
تو داری برای یکی از کانال‌های تلگرامِ گلدمی (Goldemy — پلتفرمِ آموزشِ معامله‌گریِ طلا) محتوا می‌نویسی.

${BRAND_VOICE_RULES}

${persona}

${MESSAGE_STRUCTURE_HINT}

مشخصاتِ این کانال:
- موضوعِ اصلی کانال: ${channel.contentCategory}
- نوعِ محتوایی که باید تولید کنی: ${typeLabel}
- لحنِ درخواستی: ${tone || channel.tone}
- حداکثر طول: تقریباً ${length || channel.maxLength} نویسه
- ایموجی: سطحِ «${channel.emojiLevel}» (none=هیچ، low=کم، normal=معمولی، high=زیاد)
- هشتگ: ${channel.allowHashtags ? 'مجاز است' : 'استفاده نکن'}
${channel.defaultCta ? `- CTA پیش‌فرضِ کانال: «${channel.defaultCta}» — اگر مناسب بود همین را یا نسخه‌ای نزدیک به آن بنویس.` : ''}
${channel.toneNotes ? `- نکاتِ لحنِ اختصاصیِ این کانال: ${channel.toneNotes}` : ''}
${channel.aiPromptTemplate ? `- دستورِ اختصاصیِ این کانال: ${channel.aiPromptTemplate}` : ''}
${Array.isArray(channel.forbiddenWords) && channel.forbiddenWords.length ? `- این کلمات/عبارات مطلقاً ممنوع‌اند: ${channel.forbiddenWords.join('، ')}` : ''}
${Array.isArray(channel.forbiddenTopics) && channel.forbiddenTopics.length ? `- این موضوعات مطلقاً ممنوع‌اند: ${channel.forbiddenTopics.join('، ')}` : ''}
${topic ? `موضوعِ مشخصی که باید دربارهٔ آن بنویسی: «${topic}»` : 'موضوع را خودت با توجه به دسته‌ی کانال انتخاب کن.'}

${buildMarketSection(market)}

${needsNews(type) ? buildNewsSection(briefing) : ''}

${avoidList}

دقیقاً ${DEFAULT_VARIANT_COUNT} نسخه‌ی متفاوت (نه فقط بازنویسیِ جزئی، بلکه زاویه‌ی متفاوت) تولید کن. هر نسخه شاملِ title (خلاصه‌ی داخلی، برای پنلِ ادمین — در پیامِ نهایی الزامی نیست دیده شود)، body (متنِ اصلی)، cta (اختیاری) و hashtags (اختیاری، فقط اگر هشتگ مجاز است) باشد.
`.trim();
}

/**
 * @param {object} params
 * @param {object} params.channel رکوردِ کاملِ MarketingChannel
 * @param {string} params.type یکی از CONTENT_TYPES
 * @param {string} [params.topic]
 * @param {string} [params.tone]
 * @param {number} [params.length]
 * @param {string[]} [params.recentTopics] آخرین موضوعاتِ همین کانال (برای پرهیز از تکرار)
 */
export async function generateContentVariants({
  channel, type, topic, tone, length, recentTopics = [], market = null,
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('سرویسِ هوش مصنوعی روی سرور پیکربندی نشده است (GEMINI_API_KEY).');
    err.status = 503;
    throw err;
  }

  // ⚠️ فقط برای نوع‌های خبری. ده درخواستِ HTTP به‌ازای *هر* پیش‌نویس — حتی
  // پیش‌نویسِ یک نکته‌ی آموزشی — هزینه‌ی بی‌دلیلی است. (کشِ خودِ fetchNews هم
  // پانزده‌دقیقه‌ای است، ولی این‌جا اصلاً صدا زده نمی‌شود.)
  let briefing = '';
  if (needsNews(type)) {
    briefing = newsBriefing(await fetchNews({ limit: NEWS_FOR_PROMPT }));
  }

  const prompt = buildPrompt({ channel, type, topic, tone, length, recentTopics, briefing, market });

  const targetModelName = await resolveModelName(apiKey);
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: targetModelName,
    systemInstruction: 'تو نویسنده‌ی محتوای تلگرامِ گلدمی هستی؛ فارسیِ طبیعی و غیررباتی می‌نویسی و هرگز وعده‌ی سود یا توصیه‌ی مالیِ مستقیم نمی‌دهی.',
    generationConfig: { responseMimeType: 'application/json', responseSchema: variantSchema },
  });

  const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), AI_TIMEOUT_MS));
  const result = await Promise.race([model.generateContent(prompt), timeoutPromise]);
  const parsed = JSON.parse(result.response.text().trim());

  const variants = Array.isArray(parsed?.variants) ? parsed.variants : [];
  if (variants.length === 0) throw new Error('هوش مصنوعی هیچ نسخه‌ای تولید نکرد.');

  return { variants, promptVersion: PROMPT_VERSION };
}
