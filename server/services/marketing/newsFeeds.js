/**
 * Goldemy — مرکز بازاریابی هوشمند: منبعِ واقعیِ اخبار
 *
 * 🐛 مشکلی که این را لازم کرد: نوعِ محتوای `MARKET_NEWS` فقط یک برچسب بود —
 * هیچ فیدِ خبری‌ای وصل نبود، پس مدل خودش خبر *می‌ساخت*: با عدد، با تاریخ، با
 * اطمینانِ کامل، و کاملاً ساختگی. برای کانالی که درباره‌ی قیمت طلا حرف می‌زند
 * این بدترین حالتِ ممکن است.
 *
 * ⚠️ این ماژول خبر را فقط *می‌آورد*. تصمیمِ «چه بنویسیم» مالِ contentGenerator
 * است، ولی حالا روی متنِ واقعی کار می‌کند نه روی حافظه‌ی مدل. هر پستِ خبری
 * باید بتواند به یک `link` واقعی برگردد.
 *
 * ⚠️ همه‌ی فیدها رایگان و بدونِ کلیدند. هر ده‌تا در ۲۶ اوت ۲۰۲۶ تست شدند و
 * پاسخِ ۲۰۰ با آیتمِ واقعی دادند. اگر روزی یکی بمیرد، `fetchNews` بی‌صدا از
 * کنارش رد می‌شود — یک منبعِ خراب نباید کلِ تولیدِ محتوا را زمین بزند.
 */

const FETCH_TIMEOUT_MS = 12_000;
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_AGE_MS = 48 * 60 * 60 * 1000;
const UA = 'Mozilla/5.0 (compatible; GoldemyBot/1.0)';

/**
 * منابع — نیمی فارسی، نیمی خارجی.
 *
 * `lang: 'en'` یعنی مدل باید ترجمه‌اش کند، نه اینکه انگلیسی را عیناً در پست
 * بگذارد. فدرال رزرو عمداً این‌جاست: تصمیمِ نرخِ بهره‌ی آمریکا مستقیم‌ترین
 * محرکِ قیمتِ جهانیِ طلاست و خبرش از منبعِ اول می‌آید، نه از تفسیرِ دستِ دوم.
 */
export const NEWS_SOURCES = [
  // ── فارسی ──
  { id: 'eghtesad-online', name: 'اقتصاد آنلاین', lang: 'fa', url: 'https://www.eghtesadonline.com/rss' },
  { id: 'tejarat-news', name: 'تجارت‌نیوز', lang: 'fa', url: 'https://tejaratnews.com/feed' },
  { id: 'donya-e-eqtesad', name: 'دنیای اقتصاد', lang: 'fa', url: 'https://donya-e-eqtesad.com/fa/rss' },
  { id: 'isna-eco', name: 'ایسنا — اقتصادی', lang: 'fa', url: 'https://www.isna.ir/rss/tp/28' },
  { id: 'mehr-eco', name: 'مهر — اقتصادی', lang: 'fa', url: 'https://www.mehrnews.com/rss/tp/25' },
  // ── خارجی ──
  { id: 'investing-commodities', name: 'Investing.com — Commodities', lang: 'en', url: 'https://www.investing.com/rss/news_11.rss' },
  { id: 'wsj-markets', name: 'WSJ Markets', lang: 'en', url: 'https://feeds.a.dj.com/rss/RSSMarketsMain.xml' },
  { id: 'cnbc-economy', name: 'CNBC Economy', lang: 'en', url: 'https://www.cnbc.com/id/20910258/device/rss/rss.html' },
  { id: 'marketwatch', name: 'MarketWatch', lang: 'en', url: 'https://feeds.marketwatch.com/marketwatch/marketpulse/' },
  { id: 'federal-reserve', name: 'Federal Reserve', lang: 'en', url: 'https://www.federalreserve.gov/feeds/press_all.xml' },
];

/**
 * ⚠️ ربط امتیازی است، نه بله/خیر — و اولین نسخه‌اش که «هر کلیدواژه در هر
 * جایی» را قبول می‌کرد عملاً هیچ‌چیز را رد نمی‌کرد: «قیمت بنزین سوپر» و
 * «مالیات سیگار» هم می‌آمدند، چون `description`ِ بعضی خبرگزاری‌ها متنِ کناریِ
 * کلِ سایت را هم دارد و در آن انبوه، هر کلمه‌ای یک بار پیدا می‌شود.
 *
 * پس: تیتر وزنِ دوبرابر دارد، و کلمه‌ی کلیدی در *خلاصه* به‌تنهایی کافی نیست.
 */
const CORE = [
  'طلا', 'سکه', 'مظنه', 'آبشده', 'اونس', 'نقره', 'دلار', 'نرخ ارز', 'قیمت ارز',
  'gold', 'bullion', 'silver', 'precious metal', 'ounce', 'xau', 'dollar index', 'greenback',
];

/** خودشان خبرِ طلا نیستند، ولی مستقیماً قیمتش را حرکت می‌دهند. */
const MACRO = [
  'تورم', 'نرخ بهره', 'بانک مرکزی', 'نقدینگی', 'تحریم', 'مذاکرات', 'یورو', 'ارز',
  'inflation', 'interest rate', 'federal reserve', 'fomc', 'rate cut', 'rate hike',
  'treasury yield', 'central bank', 'commodity', 'commodities', 'dollar', 'fed',
];

/**
 * ⚠️ تطبیقِ زیررشته‌ای در فارسی فاجعه است و سه بار در همین فایل گول زد:
 * «اطلاعات» شاملِ «طلا» است، «انسداد» شاملِ «انس»، و «میلیارددلاری» شاملِ
 * «دلار». هر سه خبرِ کاملاً بی‌ربط را مرتبط نشان دادند.
 *
 * پس کلیدواژه باید از *ابتدای* یک کلمه شروع شود. تا دو حرفِ پسوند مجاز است تا
 * «طلای»، «دلاری» و «سکه‌ها» بگیرند — ولی «انسداد» (سه حرفِ اضافه) نه.
 */
const NON_WORD = '[^\\p{L}\\p{N}\\u200c]';
const reCache = new Map();

function wordRe(word) {
  let re = reCache.get(word);
  if (!re) {
    const safe = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // `‌?` برای نیم‌فاصله لازم است: «سکه‌ها» بدونِ آن رد می‌شد، چون
    // نیم‌فاصله حرف حساب نمی‌شود و پسوندِ «ها» را از کلمه جدا می‌کرد.
    re = new RegExp(`(?:^|${NON_WORD})${safe}\\u200c?\\p{L}{0,2}(?=${NON_WORD}|$)`, 'u');
    reCache.set(word, re);
  }
  return re;
}

const CORE_HIT = 3;
// یک کلمه‌ی کلانِ تنها کافی نیست، دوتا هست: «تحریم» به‌تنهایی خبرِ طلا نیست،
// ولی «فدرال رزرو + نرخ بهره» هست.
const MACRO_HIT = 2;
const TITLE_WEIGHT = 2;
// ۶ یعنی «یک کلمه‌ی هسته‌ای در تیتر» کافی است، ولی یک کلمه‌ی کلانِ تنها نه.
const RELEVANCE_MIN = 6;

let cache = { at: 0, items: [] };

/** تگِ CDATA و موجودیت‌های HTML — RSS هر دو را قاطی استفاده می‌کند. */
function decode(raw) {
  let s = String(raw || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');

  // ⚠️ ترتیب مهم است و یک بار اشتباه بود: اگر اول تگ‌ها حذف شوند، `&lt;p&gt;`
  // سالم رد می‌شود و بعد به `<p>` باز می‌شود — یعنی HTML خام تا داخلِ پرامپت
  // و پست می‌رفت. خیلی از فیدها HTMLشان را دقیقاً همین‌طور escape می‌کنند.
  s = s
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ');

  s = s.replace(/<[^>]+>/g, ' ');

  // `&amp;` عمداً آخر است، وگرنه `&amp;lt;` دوبار باز می‌شد.
  return s.replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? decode(m[1]) : '';
}

/**
 * پارسِ RSS و Atom با regex — عمداً بدونِ وابستگیِ تازه.
 *
 * ⚠️ این یک پارسرِ عمومیِ XML نیست و نباید جای دیگری استفاده شود. برای RSS کار
 * می‌کند چون ساختارش تخت و قابل‌پیش‌بینی است؛ ورودی هم متنِ عمومیِ خبرگزاری‌هاست
 * نه دادهٔ کاربر، و خروجی‌اش پیش از هر نمایشی از فیلترِ خودمان رد می‌شود.
 */
export function parseFeed(xml, source) {
  const text = String(xml || '');
  const blocks = text.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];

  return blocks.map((b) => {
    const linkTag = tag(b, 'link');
    // Atom لینک را در attribute می‌گذارد، نه در متنِ تگ.
    const href = linkTag || (b.match(/<link[^>]*href=["']([^"']+)["']/i)?.[1] ?? '');
    const dateRaw = tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date');
    const at = dateRaw ? new Date(dateRaw) : null;

    return {
      source: source.id,
      sourceName: source.name,
      lang: source.lang,
      title: tag(b, 'title'),
      summary: (tag(b, 'description') || tag(b, 'summary') || tag(b, 'content')).slice(0, 400),
      link: href,
      at: at && !Number.isNaN(at.getTime()) ? at : null,
    };
  }).filter((i) => i.title);
}

const countHits = (hay, words, weight) =>
  words.reduce((sum, w) => (wordRe(w.toLowerCase()).test(hay) ? sum + weight : sum), 0);

/** امتیازِ ربط به طلا/ارز/اقتصادِ کلان. خالص و قابلِ تست. */
export function relevanceScore(item) {
  const title = String(item.title || '').toLowerCase();
  const summary = String(item.summary || '').toLowerCase();

  const titleScore = countHits(title, CORE, CORE_HIT) + countHits(title, MACRO, MACRO_HIT);

  // ⚠️ تیتر حقِ وتو دارد. «ترافیک سنگین در کندوان» فقط به این دلیل رد می‌شد
  // که در `description`ِ آن خبرگزاری، متنِ کناریِ کلِ سایت هم می‌آید و در آن
  // انبوه، «دلار» و «طلا» همیشه پیدا می‌شوند. خبری که در تیترِ خودش هیچ
  // نشانه‌ای ندارد، خبرِ این کانال نیست.
  if (!titleScore) return 0;

  return titleScore * TITLE_WEIGHT + countHits(summary, CORE, CORE_HIT);
}

export function isRelevant(item) {
  return relevanceScore(item) >= RELEVANCE_MIN;
}

async function fetchOne(source) {
  try {
    const res = await fetch(source.url, {
      headers: { 'User-Agent': UA, Accept: 'application/rss+xml, application/xml, text/xml, */*' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseFeed(await res.text(), source);
  } catch (err) {
    // ⚠️ یک منبعِ خراب نباید کلِ تولیدِ محتوا را زمین بزند. لاگ می‌شود تا اگر
    // منبعی برای همیشه مرد، در Deploy Logs دیده شود.
    console.error('[news] منبع در دسترس نبود', source.id, err?.message);
    return [];
  }
}

/**
 * تازه‌ترین اخبارِ مرتبط از همه‌ی منابع.
 *
 * ⚠️ کش پانزده‌دقیقه‌ای است چون این تابع در مسیرِ تولیدِ محتوا صدا زده می‌شود و
 * ده درخواستِ HTTP به‌ازای هر پیش‌نویس، هم کند است هم به منابع بی‌احترامی.
 *
 * @returns {Promise<Array<{source,sourceName,lang,title,summary,link,at}>>}
 */
export async function fetchNews({ limit = 12, maxAgeMs = MAX_AGE_MS, force = false } = {}) {
  if (!force && Date.now() - cache.at < CACHE_TTL_MS && cache.items.length) {
    return cache.items.slice(0, limit);
  }

  const settled = await Promise.all(NEWS_SOURCES.map(fetchOne));
  const cutoff = Date.now() - maxAgeMs;

  const seen = new Set();
  const pool = settled
    .flat()
    .filter(isRelevant)
    // خبرِ دیروزیِ بازار، خبر نیست. آیتمِ بی‌تاریخ نگه داشته می‌شود چون بعضی
    // فیدها pubDate نمی‌دهند و حذفشان یعنی از دست دادنِ کلِ آن منبع.
    .filter((i) => !i.at || i.at.getTime() >= cutoff)
    .filter((i) => {
      // یک خبرِ واحد اغلب در چند خبرگزاری با تیترِ تقریباً یکسان می‌آید.
      const key = i.title.toLowerCase().replace(/\s+/g, '').slice(0, 60);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  // ⚠️ مرتب‌سازیِ سراسری بر اساسِ زمان، منابعِ خارجی را کامل حذف می‌کرد:
  // خبرگزاری‌های فارسی تندتر منتشر می‌کنند، پس همیشه بالای فهرست بودند و
  // سهمیه‌ی `limit` پیش از رسیدن به آن‌ها تمام می‌شد. حالا هر زبان سهمِ خودش
  // را دارد و بینشان یکی‌درمیان چیده می‌شوند.
  const byRecency = (a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0);
  const fa = pool.filter((i) => i.lang === 'fa').sort(byRecency);
  const en = pool.filter((i) => i.lang === 'en').sort(byRecency);

  const items = [];
  for (let k = 0; items.length < pool.length && k < Math.max(fa.length, en.length); k += 1) {
    if (fa[k]) items.push(fa[k]);
    if (en[k]) items.push(en[k]);
  }

  if (items.length) cache = { at: Date.now(), items };
  return items.slice(0, limit);
}

/** متنی که به پرامپتِ مدل داده می‌شود — کوتاه، شماره‌دار، با منبع و زبان. */
export function newsBriefing(items) {
  if (!items.length) return '';
  return items
    .map((i, idx) => [
      `${idx + 1}. [${i.sourceName}${i.lang === 'en' ? ' — انگلیسی، باید ترجمه شود' : ''}]`,
      `عنوان: ${i.title}`,
      i.summary ? `خلاصه: ${i.summary.slice(0, 220)}` : null,
      i.link ? `لینک: ${i.link}` : null,
    ].filter(Boolean).join('\n'))
    .join('\n\n');
}

/** فقط برای تست — کش را خالی می‌کند. */
export function clearNewsCache() {
  cache = { at: 0, items: [] };
}
