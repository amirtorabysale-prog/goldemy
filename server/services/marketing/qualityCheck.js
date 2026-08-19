/**
 * Goldemy — مرکز بازاریابی هوشمند: بررسیِ کیفیتِ محتوا
 *
 * تابعِ خالص و بدونِ I/O — قابل‌تست بدون دیتابیس و بدونِ فراخوانیِ AI.
 * امتیاز از ۱۰۰ شروع می‌شود و به‌ازای هر مشکل کم می‌شود.
 */

export const QUALITY_THRESHOLD = 70;

/** عبارت‌هایی که هیچ‌وقت در محتوای گلدمی مجاز نیستند — صرف‌نظر از تنظیمِ کانال. */
const GLOBAL_FORBIDDEN_PHRASES = [
  'تضمین سود', 'سود تضمینی', '۱۰۰٪ سود', '100% سود', 'قطعا سود', 'قطعاً سود',
  'حتما سود', 'حتماً سود', 'ریسک صفر', 'بدون ریسک',
];

/** جملاتی که بوی توصیه‌ی مالیِ مستقیم می‌دهند. */
const DIRECT_ADVICE_PATTERNS = [
  /همین ال[اآ]ن بخر/, /همین ال[اآ]ن بفروش/, /حتما بخر/, /حتما بفروش/,
];

function normalize(text) {
  return String(text || '').toLowerCase().trim();
}

/** شباهتِ سادهٔ Jaccard روی کلمات — بدون نیاز به embedding، فقط برای پرچم‌گذاریِ تکرار. */
function jaccardSimilarity(a, b) {
  const wordsA = new Set(normalize(a).split(/\s+/).filter((w) => w.length > 1));
  const wordsB = new Set(normalize(b).split(/\s+/).filter((w) => w.length > 1));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let intersection = 0;
  for (const w of wordsA) if (wordsB.has(w)) intersection++;
  const union = wordsA.size + wordsB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const DUPLICATE_SIMILARITY_THRESHOLD = 0.6;

/**
 * @param {{title?:string, body:string, cta?:string, topic?:string}} content
 * @param {{maxLength:number, forbiddenWords?:string[], defaultCta?:string}} channel
 * @param {{topic?:string, title?:string, body?:string}[]} recentContents آخرین محتواهای همان کانال
 * @returns {{score:number, issues:{code:string,message:string}[]}}
 */
export function checkContentQuality(content, channel, recentContents = []) {
  const issues = [];
  let score = 100;

  const body = String(content.body || '').trim();

  if (!body) {
    return { score: 0, issues: [{ code: 'EMPTY_BODY', message: 'متنِ محتوا خالی است.' }] };
  }

  const maxLength = channel?.maxLength || 700;
  if (body.length > maxLength * 1.2) {
    issues.push({ code: 'TOO_LONG', message: `متن از حدِ مجازِ کانال (${maxLength} نویسه) بلندتر است.` });
    score -= 15;
  }
  if (body.length < 20) {
    issues.push({ code: 'TOO_SHORT', message: 'متن بیش‌ازحد کوتاه است.' });
    score -= 25;
  }

  const haystack = normalize(`${content.title || ''} ${body} ${content.cta || ''}`);

  const forbiddenWords = [
    ...GLOBAL_FORBIDDEN_PHRASES,
    ...(Array.isArray(channel?.forbiddenWords) ? channel.forbiddenWords : []),
  ];
  for (const phrase of forbiddenWords) {
    if (phrase && haystack.includes(normalize(phrase))) {
      issues.push({ code: 'FORBIDDEN_PHRASE', message: `عبارتِ ممنوع در متن یافت شد: «${phrase}»` });
      // ⚠️ باید همیشه از QUALITY_THRESHOLD رد شود — این عبارت‌ها مطلقاً مجاز نیستند.
      score -= 40;
    }
  }

  for (const pattern of DIRECT_ADVICE_PATTERNS) {
    if (pattern.test(haystack)) {
      issues.push({ code: 'DIRECT_FINANCIAL_ADVICE', message: 'متن شبیهِ توصیه‌ی مالیِ مستقیم است.' });
      score -= 40;
      break;
    }
  }

  if (channel?.defaultCta && !content.cta) {
    issues.push({ code: 'MISSING_CTA', message: 'این کانال CTA پیش‌فرض دارد ولی محتوا CTA ندارد.' });
    score -= 10;
  }

  // لینکِ خام و بدون-پروتکل داخل متن معمولاً یعنی لینکِ اشتباه/ناقص.
  if (/(?<!https?:\/\/)\bwww\./i.test(body)) {
    issues.push({ code: 'SUSPICIOUS_LINK', message: 'لینکی بدون https:// در متن یافت شد.' });
    score -= 10;
  }

  const topicOrTitle = content.topic || content.title || '';
  if (topicOrTitle) {
    const isDuplicate = recentContents.some((prev) => {
      const prevTopic = prev.topic || prev.title || '';
      return prevTopic && jaccardSimilarity(topicOrTitle, prevTopic) >= DUPLICATE_SIMILARITY_THRESHOLD;
    });
    if (isDuplicate) {
      issues.push({ code: 'DUPLICATE_TOPIC_RISK', message: 'موضوع بسیار شبیهِ یکی از ۳۰ محتوای اخیرِ همین کانال است.' });
      score -= 20;
    }
  }

  return { score: Math.max(0, Math.min(100, score)), issues };
}
