/**
 * Goldemy — مرکز بازاریابی هوشمند: کارتِ تصویریِ پست
 *
 * چرا قالبِ رندرشده و نه تصویرِ AI: پستِ این کانال عدد نشان می‌دهد. یک تصویرِ
 * تولیدشده نه عددِ درست را می‌نویسد، نه فارسی را درست می‌نویسد، نه بین پست‌ها
 * یکدست می‌ماند — و هزینه هم دارد. قالب هر سه را رایگان حل می‌کند.
 *
 * ⚠️ رنگ‌ها اینجا هاردکد شده‌اند و این *عمدی* است: این فایل CSS نمی‌بیند و
 * `src/index.css` را نمی‌تواند بخواند، دقیقاً مثل `src/lib/theme.ts` برای
 * چارت. مقادیر باید با `@theme` یکی بمانند و `tests/cardTokens.test.js`
 * نگهبانِ همین است.
 *
 * ⚠️ فارسی روی SVG بدونِ شکل‌دهیِ حروف، رشته‌ای از حروفِ جدا می‌شود. resvg با
 * rustybuzz این را درست انجام می‌دهد، ولی فقط اگر فونت *فایل* داده شود —
 * `loadSystemFonts` روی سرورِ لینوکسی هیچ فونتِ فارسی‌ای پیدا نمی‌کند.
 */

import { Resvg } from '@resvg/resvg-js';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SITE_LABEL, TELEGRAM_CHANNEL } from './brand.js';

/**
 * ⚠️ مسیرِ فونت از `import.meta.url` گرفته **نمی‌شود** و این یک تصمیمِ اجباری
 * است، نه سلیقه: بیلدِ محصول با esbuild به CJS تبدیل می‌شود
 * (`--format=cjs`)، و آن‌جا `import.meta` به `{}` تبدیل می‌شود. یعنی
 * `import.meta.url` برابرِ undefined است و `fileURLToPath(undefined)` همان
 * لحظه‌ی لودِ ماژول throw می‌کند — کلِ سرور بالا نمی‌آید. در dev هیچ نشانی از
 * این مشکل نیست، چون آن‌جا ماژول واقعاً ESM است.
 *
 * پس از cwd می‌رویم، با چند کاندید تا هم dev کار کند هم dist.
 */
const FONT_CANDIDATES = [
  join(process.cwd(), 'server', 'assets', 'fonts'),
  join(process.cwd(), 'assets', 'fonts'),
  join(process.cwd(), '..', 'server', 'assets', 'fonts'),
];

const FONT_NAMES = ['Vazirmatn-Regular.ttf', 'Vazirmatn-Bold.ttf'];

function resolveFontFiles() {
  for (const dir of FONT_CANDIDATES) {
    if (FONT_NAMES.every((n) => existsSync(join(dir, n)))) {
      return FONT_NAMES.map((n) => join(dir, n));
    }
  }
  // ⚠️ بدونِ فونت، resvg خطا نمی‌دهد — کارتِ خالی می‌سازد. سکوت بدتر از خطاست.
  console.error('[card] فونت وزیرمتن پیدا نشد؛ کارت‌ها بدونِ متن رندر می‌شوند.', FONT_CANDIDATES);
  return [];
}

let fontFiles = null;

/**
 * تصویرِ هوگو به‌صورت data URI.
 *
 * ⚠️ یک بار خوانده و در حافظه می‌ماند. خواندنِ دویست کیلوبایت از دیسک و
 * base64 کردنش در *هر* درخواستِ کارت، هم کند است هم بی‌دلیل — این فایل‌ها
 * هیچ‌وقت در زمانِ اجرا عوض نمی‌شوند.
 *
 * ⚠️ مسیر مثل فونت از cwd می‌آید، نه از import.meta (بیلدِ CJS آن را خالی
 * می‌کند و سرور بالا نمی‌آید).
 */
const hugoCache = new Map();

export function hugoImage(mood) {
  if (!mood) return null;
  if (hugoCache.has(mood)) return hugoCache.get(mood);

  const candidates = [
    join(process.cwd(), 'server', 'assets', 'hugo', `${mood}.png`),
    join(process.cwd(), 'assets', 'hugo', `${mood}.png`),
  ];
  const found = candidates.find((f) => existsSync(f));

  const uri = found ? `data:image/png;base64,${readFileSync(found).toString('base64')}` : null;
  if (!found) console.error('[card] تصویرِ هوگو پیدا نشد:', mood);

  hugoCache.set(mood, uri);
  return uri;
}

/** باید با بلوکِ `@theme` در src/index.css یکی بماند. */
export const CARD_COLORS = {
  surface: '#131722',
  surfaceRaised: '#1e222d',
  line: '#2a2e39',
  brand: '#D4A62A',
  brandDeep: '#8A6D1C',
  ink: '#ffffff',
  ink2: '#d1d4dc',
  muted: '#8e929e',
  up: '#22C55E',
  down: '#EF4444',
};

/**
 * رنگ و حالتِ هر ژانر.
 *
 * ⚠️ رنگ‌ها از نقش‌های *موجودِ* سیستم طراحی می‌آیند، نه از یک پالتِ تازه:
 * بنفشِ هوگو همان جایی است که هوگو حرف می‌زند، نارنجیِ هشدار همان محدودیتِ
 * ریسک، آبیِ info همان اطلاعِ خنثی. سه رنگِ series هم عمداً «دسته‌بندی»اند نه
 * «حالت» — و ژانر دقیقاً یک دسته‌بندی است.
 *
 * `motif` جای دومِ تمایز است. اگر تنها تفاوتِ دو ژانر رنگ باشد، در فیدِ تلگرام
 * که تصویرها کوچک‌اند تقریباً یکسان دیده می‌شوند.
 */
/**
 * ⚠️ `motifs` جمع است، نه مفرد.
 *
 * 🐛 نسخه‌ی اول به هر ژانر **یک** موتیف می‌داد. در عمل سه یا چهار ژانر
 * استفاده می‌شود، پس مخاطب همان سه‌چهار ظاهر را بی‌وقفه می‌دید و کانال
 * تکراری به نظر می‌رسید. حالا هر ژانر چند موتیف دارد و انتخاب از روی
 * شناسه‌ی محتوا انجام می‌شود.
 *
 * ⚠️ رنگ عمداً یکی می‌ماند: رنگ همان چیزی است که ژانر را *می‌شناساند*. اگر
 * آن هم بچرخد، تنوع به بی‌هویتی تبدیل می‌شود.
 */
export const GENRES = {
  MARKET_NEWS:      { accent: '#D4A62A', motifs: ['glow-tr', 'grid', 'rule'], chart: true },
  GOLDEMY_STATS:    { accent: '#D4A62A', motifs: ['grid', 'corner', 'bar'], chart: true },
  HUGO_TIP:         { accent: '#a855f7', motifs: ['glow-bl', 'glow-tl', 'rule'] },
  RISK_MANAGEMENT:  { accent: '#f97316', motifs: ['stripes', 'corner', 'glow-tr'] },
  EDUCATIONAL:      { accent: '#38bdf8', motifs: ['rule', 'grid', 'glow-bl'] },
  PSYCHOLOGY:       { accent: '#f472b6', motifs: ['glow-tl', 'stripes', 'bar'] },
  PRODUCT_FEATURE:  { accent: '#2dd4bf', motifs: ['corner', 'rule', 'glow-br'] },
  RELEASE_NOTE:     { accent: '#2dd4bf', motifs: ['rule', 'bar', 'grid'] },
  ANNOUNCEMENT:     { accent: '#38bdf8', motifs: ['stripes', 'glow-tr', 'corner'] },
  QUIZ:             { accent: '#60a5fa', motifs: ['grid', 'glow-bl', 'stripes'] },
  POLL:             { accent: '#60a5fa', motifs: ['corner', 'bar', 'glow-tl'] },
  ENGAGEMENT:       { accent: '#f472b6', motifs: ['glow-br', 'rule', 'grid'] },
};

export const DEFAULT_GENRE = { accent: CARD_COLORS.brand, motifs: ['bar'] };

/**
 * جایِ نوارِ رنگیِ ژانر — محورِ دومِ تنوع.
 *
 * ⚠️ همه‌شان یک قاعده را نگه می‌دارند: رنگِ ژانر باید در نگاهِ اول دیده شود.
 * چیزی که عوض می‌شود *کجا* بودنش است، نه بودنش.
 */
const ACCENT_BARS = ['top', 'side', 'corner-block', 'underline'];

/**
 * عددِ قطعی از یک رشته — همان کاری که hash می‌کند، در چهار خط.
 *
 * ⚠️ **تصادفی نه، قطعی.** کارت از `GET /api/card/:id.png` سرو می‌شود و
 * تلگرام و ادمین هر کدام جداگانه صدایش می‌زنند. با `Math.random()` تصویری
 * که ادمین تأیید کرده با تصویری که منتشر می‌شود فرق می‌کرد — و هیچ‌کس
 * نمی‌فهمید چرا.
 */
export function seedOf(key) {
  let h = 2166136261;
  for (const ch of String(key || '')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** انتخابِ قطعی از یک فهرست. فهرستِ خالی → undefined، نه خطا. */
export const pickBySeed = (list, seed) => (list?.length ? list[seed % list.length] : undefined);

/**
 * تمِ کارت: رنگِ ژانر + موتیف و جایِ نوار که با seed عوض می‌شوند.
 *
 * @param {string} type نوعِ محتوا
 * @param {string} [seedKey] معمولاً `content.id` — نبودش یعنی همیشه اولی
 */
export function genreTheme(type, seedKey = '') {
  const base = GENRES[type] || DEFAULT_GENRE;
  const seed = seedOf(`${type}:${seedKey}`);
  return {
    accent: base.accent,
    chart: base.chart,
    motif: pickBySeed(base.motifs, seed) || 'bar',
    // ⚠️ عددِ متفاوت (`seed >> 3`) وگرنه موتیف و نوار همیشه با هم عوض
    // می‌شوند و عملاً یک محور می‌شوند نه دو تا.
    bar: pickBySeed(ACCENT_BARS, seed >> 3),
  };
}

/**
 * ⚠️ این **کفِ** ارتفاع است، نه ارتفاعِ ثابت. کارت به‌اندازه‌ی متنش بلند
 * می‌شود (تا `CARD_MAX_H`) و فقط وقتی از آن هم می‌گذرد، متن بریده می‌شود.
 *
 * 🐛 پیش از این ارتفاع ثابت بود و نتیجه‌اش این شد که متنِ ۷۰۰ نویسه‌ای — که
 * سقفِ پیش‌فرضِ خودِ کانال است — روی کارتِ ۱۶:۹ در سه خط جا می‌شد و بقیه‌اش
 * با «…» می‌رفت. یعنی *اصلِ* پست، همان چیزی که قرار بود روی تصویر دیده شود،
 * نصفه منتشر می‌شد.
 */
export const CARD_SIZES = {
  telegram: { w: 1200, h: 675 },
  instagram: { w: 1080, h: 1080 },
};

/**
 * سقفِ ارتفاع.
 *
 * ⚠️ تلگرام تصویرِ بلند را کامل نشان می‌دهد، ولی در فید کوچک می‌شود؛ ۵:۴
 * مرزی است که هنوز بدونِ زوم خوانده می‌شود. اینستاگرام از ۴:۵ بلندتر را
 * *برش می‌زند* — پس ۱۳۵۰ سقفِ سختِ آن پلتفرم است، نه سلیقه.
 */
export const CARD_MAX_H = {
  telegram: 1500,
  instagram: 1350,
};

/**
 * اندازه‌های مجازِ قلمِ بدنه، از بزرگ به کوچک.
 *
 * ⚠️ اول ارتفاع بزرگ می‌شود، بعد قلم کوچک — نه برعکس. متنِ ریز روی کارتِ
 * کوتاه بدتر از متنِ درشت روی کارتِ بلند است.
 */
const BODY_SIZES = {
  telegram: [28, 26, 24, 22, 20, 18],
  instagram: [34, 32, 30, 28, 26, 24],
};

const PRICE_BOX_H = 120;

/** جای خطِ «goldemy.org» در پایینِ کارت. */
const FOOTER_ROOM = 34;

/** ناحیه‌های رزروشده‌ی دو سرِ کادرِ قیمت — نمودار فقط بینِ این دو جا دارد. */
const CHANGE_ZONE = 170;
const PRICE_ZONE = 350;

/** خطِ آخر با … تمام می‌شود تا بریدگی عمدی به نظر برسد، نه خرابی. */
function clampLines(lines, max) {
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  kept[max - 1] = kept[max - 1].replace(/[،,.\s]+$/, '') + ' …';
  return kept;
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/**
 * ⚠️ «همه ارقام لاتین، هیچ رقم فارسی در هیچ کجای محصول» در CLAUDE.md استثنا
 * ندارد — و متنی که از مدل می‌آید مرتب ارقام فارسی دارد. اینجا آخرین جایی است
 * که می‌شود جلویش را گرفت.
 */
export function latinDigits(s) {
  return String(s ?? '').replace(/[۰-۹٠-٩]/g, (d) => {
    const fa = FA_DIGITS.indexOf(d);
    return String(fa >= 0 ? fa : AR_DIGITS.indexOf(d));
  });
}

const esc = (s) => latinDigits(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/**
 * شکستنِ متن به خط — SVG خودش سطر نمی‌شکند.
 *
 * ⚠️ عرض تخمینی است، نه اندازه‌گیریِ واقعی: resvg قبل از رندر عرضِ متن را به ما
 * نمی‌دهد. ضریبِ ۰٫۵ برای وزیرمتن محافظه‌کارانه است — خطی که کمی کوتاه‌تر
 * بیفتد بی‌ضرر است، خطی که از کادر بزند بیرون نه.
 */
export function wrapText(text, maxWidthPx, fontSize) {
  const perChar = fontSize * 0.5;
  const maxChars = Math.max(8, Math.floor(maxWidthPx / perChar));
  const lines = [];

  for (const paragraph of String(text || '').split('\n')) {
    // ⚠️ بندِ خالی یک خطِ خالی می‌سازد، نه هیچ. بدونِ این، `\n\n`ِ متنِ مدل
    // بی‌صدا حذف می‌شد و همه‌ی بندها روی کارت به هم می‌چسبیدند — یک دیوارِ
    // متن، دقیقاً همان چیزی که این کارت برای رفعش هست.
    if (!paragraph.trim()) {
      if (lines.length) lines.push('');
      continue;
    }

    let line = '';
    for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (candidate.length > maxChars && line) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function textBlock(lines, { x, y, size, weight, fill, lineHeight }) {
  return lines.map((line, i) => (
    `<text x="${x}" y="${y + i * lineHeight}" font-family="Vazirmatn" font-size="${size}"`
    + ` font-weight="${weight}" fill="${fill}" text-anchor="end" direction="rtl">${esc(line)}</text>`
  )).join('');
}

const fmt = (v) => new Intl.NumberFormat('en-US').format(Math.round(Number(v) || 0));
/**
 * ⚠️ فقط برای *جهتِ بازار*. سبز و قرمز در این پروژه مقدس‌اند و هیچ معنای
 * دیگری نمی‌گیرند (CLAUDE.md) — این نمودار دقیقاً همان چیزی را می‌گوید که
 * حقِ این دو رنگ است.
 */
function sparkline(points, { x, y, w, h, rising }) {
  if (points.length < 2) return '';

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const stepX = w / (points.length - 1);
  const color = rising ? CARD_COLORS.up : CARD_COLORS.down;

  const coords = points.map((v, i) => [
    x + i * stepX,
    y + h - ((v - min) / span) * h,
  ]);

  const line = coords.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
  // ناحیه‌ی زیرِ خط، محو — بدونِ آن یک خطِ نازکِ تنها روی کارتِ بزرگ گم می‌شود.
  const area = `${line} L${(x + w).toFixed(1)} ${y + h} L${x} ${y + h} Z`;
  const [lastX, lastY] = coords[coords.length - 1];

  return '<defs><linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">'
    + `<stop offset="0" stop-color="${color}" stop-opacity="0.28"/>`
    + `<stop offset="1" stop-color="${color}" stop-opacity="0"/>`
    + '</linearGradient></defs>'
    + `<path d="${area}" fill="url(#spark)"/>`
    + `<path d="${line}" fill="none" stroke="${color}" stroke-width="3.5"`
    + ' stroke-linejoin="round" stroke-linecap="round"/>'
    + `<circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="6" fill="${color}"/>`;
}

/**
 * موتیفِ پس‌زمینه‌ی ژانر.
 *
 * ⚠️ همه‌شان زیرِ ۱۲٪ شفافیت‌اند. این لایه باید در نگاهِ اول *حس* شود نه دیده —
 * هر چیزی پررنگ‌تر، با متن رقابت می‌کند و کارت را شلوغ نشان می‌دهد.
 */
/**
 * نوارِ رنگیِ ژانر، در یکی از چهار جا.
 *
 * ⚠️ هیچ‌کدام روی متن نمی‌افتند: `top` و `underline` بالای ناحیه‌ی متن‌اند،
 * `side` لبه‌ی چپ است (کارت راست‌به‌چپ است، پس متن از راست شروع می‌شود)، و
 * `corner-block` گوشه‌ی بالا-چپ. جای متن در محاسبه‌ی چیدمان دست‌نخورده
 * می‌ماند — این‌ها فقط رویش کشیده می‌شوند.
 */
function accentBar(kind, accent, w, h, pad) {
  switch (kind) {
    case 'side':
      return `<rect x="0" y="0" width="10" height="${h}" fill="${accent}"/>`;
    case 'corner-block':
      return `<rect x="0" y="0" width="${Math.round(w * 0.34)}" height="10" fill="${accent}"/>`
        + `<rect x="0" y="0" width="10" height="${Math.round(h * 0.16)}" fill="${accent}"/>`;
    case 'underline':
      return `<rect x="0" y="0" width="${w}" height="4" fill="${accent}" opacity="0.45"/>`
        + `<rect x="${w - pad - Math.round(w * 0.22)}" y="${pad - 14}" width="${Math.round(w * 0.22)}" height="6" rx="3" fill="${accent}"/>`;
    case 'top':
    default:
      return `<rect x="0" y="0" width="${w}" height="8" fill="${accent}"/>`;
  }
}

function motif(kind, accent, w, h) {
  const glow = (cx, cy) => '<defs><radialGradient id="mg">'
    + `<stop offset="0" stop-color="${accent}" stop-opacity="0.20"/>`
    + `<stop offset="1" stop-color="${accent}" stop-opacity="0"/>`
    + '</radialGradient></defs>'
    + `<circle cx="${cx}" cy="${cy}" r="${Math.round(w * 0.42)}" fill="url(#mg)"/>`;

  switch (kind) {
    case 'glow-tr': return glow(w * 0.88, h * 0.12);
    case 'glow-tl': return glow(w * 0.12, h * 0.12);
    case 'glow-bl': return glow(w * 0.12, h * 0.88);
    case 'glow-br': return glow(w * 0.88, h * 0.88);

    case 'stripes': {
      const bars = [];
      for (let i = 0; i < 7; i += 1) {
        bars.push(`<rect x="${w - 60 - i * 34}" y="0" width="10" height="${h}"`
          + ` fill="${accent}" opacity="${(0.10 - i * 0.013).toFixed(3)}"/>`);
      }
      return bars.join('');
    }

    case 'grid': {
      const cells = [];
      for (let gx = 0; gx < w; gx += 60) cells.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="${h}"/>`);
      for (let gy = 0; gy < h; gy += 60) cells.push(`<line x1="0" y1="${gy}" x2="${w}" y2="${gy}"/>`);
      return `<g stroke="${accent}" stroke-width="1" opacity="0.07">${cells.join('')}</g>`;
    }

    case 'corner':
      return `<path d="M${w} 0 L${w} ${Math.round(h * 0.45)} L${Math.round(w * 0.62)} 0 Z"`
        + ` fill="${accent}" opacity="0.10"/>`;

    case 'rule':
      return `<rect x="${w - 90}" y="${Math.round(h * 0.22)}" width="6"`
        + ` height="${Math.round(h * 0.56)}" rx="3" fill="${accent}" opacity="0.55"/>`;

    default:
      return '';
  }
}

/**
 * SVG کارت. جدا از رندر نگه داشته شده تا بدونِ اجرای resvg قابلِ تست باشد.
 *
 * @param {object} p
 * @param {'telegram'|'instagram'} [p.size]
 * @param {string} p.title تیترِ کارت
 * @param {string} [p.body] یکی دو خطِ توضیح
 * @param {string} [p.kicker] برچسبِ بالای تیتر — «اخبار بازار»، «نکته‌ی هوگو»
 * @param {string} [p.type] نوعِ محتوا — رنگ و موتیفِ ژانر از این می‌آید
 * @param {number} [p.price] قیمتِ طلای آبشده، تومان بر گرم
 * @param {number} [p.changePercent] درصدِ تغییر — علامتش رنگ را تعیین می‌کند
 * @param {number[]} [p.series] تاریخچه‌ی *واقعیِ* قیمت برای نمودار
 * @param {string} [p.hugoDataUri] تصویرِ هوگو به‌صورت data URI
 */
export function buildCardSvg({
  size = 'telegram', title, body, kicker, type,
  price, changePercent, series = [], hugoDataUri = null,
  /** شناسه‌ی محتوا — چیدمان از روی همین انتخاب می‌شود، قطعی و تکرارپذیر. */
  seedKey = '',
}) {
  const square = size === 'instagram';
  const key = CARD_SIZES[size] ? size : 'telegram';
  const { w, h: minH } = CARD_SIZES[key];
  const maxH = CARD_MAX_H[key];
  const pad = Math.round(w * 0.06);
  const right = w - pad;
  const theme = genreTheme(type, seedKey);

  // ⚠️ این اندازه‌ها یک بار بزرگ‌تر بودند و نتیجه‌اش این شد که در کارتِ ۱۶:۹
  // اصلاً جایی برای بدنه نمی‌ماند و متن بی‌صدا حذف می‌شد.
  const titleSize = square ? 60 : 52;

  // ⚠️ کارتِ خبری هم کادرِ قیمت دارد هم هوگو. اگر هوگو همان اندازه‌ی کارتِ
  // بی‌قیمت بماند، یا پشتِ کادر می‌رود یا جا را چنان تنگ می‌کند که متن بریده
  // می‌شود — هر دو یک بار اتفاق افتادند.
  const hugoSize = price
    ? (square ? 280 : 210)
    : (square ? 380 : 300);
  // ⚠️ وقتی هوگو هست، متن باید از او فاصله بگیرد وگرنه روی هم می‌افتند.
  const textWidth = w - pad * 2 - (hugoDataUri ? hugoSize + 32 : 0);

  const titleLine = Math.round(titleSize * 1.45);
  const titleLines = wrapText(title, textWidth, titleSize).slice(0, 3);

  const footerRoom = 20;
  const topLimit = pad + (kicker ? Math.round(titleSize * 1.9) : Math.round(titleSize * 0.9));
  /** هرچه *زیرِ* بلوکِ متن جا می‌گیرد: فاصله، کادرِ قیمت، و حاشیه‌ی پایین. */
  const belowText = footerRoom + (price ? PRICE_BOX_H + pad : pad);
  const headText = topLimit + titleLines.length * titleLine;

  /**
   * ارتفاعِ لازم برای n خطِ بدنه با یک اندازه‌ی قلمِ مشخص.
   *
   * ⚠️ ارتفاعِ خطِ ۱.۸ برابر، همان قاعده‌ی فارسیِ CLAUDE.md است و اینجا هم
   * قربانیِ جا شدنِ متن نمی‌شود؛ چیزی که کوتاه می‌آید ارتفاعِ کارت است.
   */
  const measure = (bodySize) => {
    const bodyLine = Math.round(bodySize * 1.8);
    const bodyGap = Math.round(bodySize * 0.8);
    const lines = body ? wrapText(body, textWidth, bodySize) : [];
    const blockH = titleLines.length * titleLine
      + (lines.length ? bodyGap + lines.length * bodyLine : 0);
    return { bodySize, bodyLine, bodyGap, lines, needed: topLimit + blockH + belowText };
  };

  const steps = BODY_SIZES[key];
  // بزرگ‌ترین قلمی که با بلند کردنِ کارت (نه با بریدنِ متن) جا می‌شود.
  const fit = steps.map(measure).find((m) => m.needed <= maxH) || measure(steps[steps.length - 1]);

  const h = Math.min(maxH, Math.max(minH, fit.needed));
  const priceBoxTop = price ? h - pad - PRICE_BOX_H : h - pad;
  const bottomLimit = priceBoxTop - footerRoom;

  // ⚠️ آخرین سنگر: متنی که حتی با کوچک‌ترین قلم و بلندترین کارت جا نشد. اینجا
  // بریدن با «…» بهتر از سرریزِ بی‌صداست — ولی با تنظیماتِ فعلی (سقفِ ۷۰۰
  // نویسه‌ی کانال) هیچ‌وقت به اینجا نمی‌رسد.
  const maxBodyLines = Math.max(0, Math.floor((bottomLimit - headText - fit.bodyGap) / fit.bodyLine));
  const bodyLines = fit.lines.length > maxBodyLines
    ? clampLines(fit.lines, maxBodyLines)
    : fit.lines;

  const { bodySize, bodyLine, bodyGap } = fit;
  const blockH = titleLines.length * titleLine
    + (bodyLines.length ? bodyGap + bodyLines.length * bodyLine : 0);
  const shift = Math.max(0, Math.round((bottomLimit - topLimit - blockH) / 2));

  const titleTop = topLimit + shift;
  const bodyTop = titleTop + titleLines.length * titleLine + bodyGap;

  const parts = [
    `<rect width="${w}" height="${h}" fill="${CARD_COLORS.surface}"/>`,
    motif(theme.motif, theme.accent, w, h),
    // رنگِ ژانر اولین چیزی است که در فیدِ تلگرام دیده می‌شود. *کجا* بودنش با
    // seed عوض می‌شود، ولی بودنش هیچ‌وقت — وگرنه ژانر ناشناس می‌ماند.
    accentBar(theme.bar, theme.accent, w, h, pad),
  ];

  if (hugoDataUri) {
    // ⚠️ سمتِ چپ، چون کارت راست‌به‌چپ است و متن از راست شروع می‌شود.
    //
    // ⚠️ بدونِ دایره و بدونِ قاب. نسخه‌ی اول هوگو را داخلِ یک دایره می‌برید،
    // چون تصویرِ آن‌موقع پس‌زمینه‌ی کتابخانه داشت و باید پنهان می‌شد. حالا که
    // تصویرها بریده و شفاف‌اند، دایره فقط بدنش را قیچی می‌کند.
    //
    // پایین‌چین است تا روی کفِ کارت *بایستد*، نه اینکه وسطِ هوا شناور باشد.
    // ⚠️ پایش روی *کفِ محتوا* می‌ایستد، نه کفِ کارت: با کادرِ قیمت، کف همان
    // بالای کادر است. بدونِ این، هوگو پشتِ کادر می‌رفت و نصفش دیده نمی‌شد.
    const hy = (price ? priceBoxTop - 8 : h - pad - FOOTER_ROOM) - hugoSize;
    const glowR = Math.round(hugoSize * 0.55);
    parts.push(
      // هاله‌ی ملایمِ پشتِ هوگو — او را از پس‌زمینه جدا می‌کند بدونِ خطِ سخت.
      `<defs><radialGradient id="hg">`
      + `<stop offset="0" stop-color="${theme.accent}" stop-opacity="0.18"/>`
      + `<stop offset="1" stop-color="${theme.accent}" stop-opacity="0"/>`
      + '</radialGradient></defs>'
      + `<circle cx="${pad + hugoSize / 2}" cy="${hy + hugoSize * 0.55}" r="${glowR}" fill="url(#hg)"/>`,
      `<image href="${hugoDataUri}" x="${pad}" y="${hy}" width="${hugoSize}" height="${hugoSize}"`
      + ' preserveAspectRatio="xMidYMax meet"/>',
    );
  }

  if (kicker) {
    parts.push(
      `<text x="${right}" y="${titleTop - Math.round(titleSize * 0.95)}" font-family="Vazirmatn"`
      + ` font-size="28" font-weight="700" fill="${theme.accent}" text-anchor="end"`
      + ` direction="rtl">${esc(kicker)}</text>`,
    );
  }

  parts.push(textBlock(titleLines, {
    x: right, y: titleTop, size: titleSize, weight: 700,
    fill: CARD_COLORS.ink, lineHeight: titleLine,
  }));

  if (bodyLines.length) {
    parts.push(textBlock(bodyLines, {
      x: right, y: bodyTop, size: bodySize, weight: 400,
      fill: CARD_COLORS.ink2, lineHeight: bodyLine,
    }));
  }

  if (price) {
    // ⚠️ عددِ قیمت LTR است حتی داخلِ کارتِ راست‌به‌چپ — همان قاعده‌ی «داده‌ی
    // بازار جزیره‌ی LTR است» که در CLAUDE.md آمده.
    const boxY = priceBoxTop;
    const boxW = w - pad * 2;
    const rising = (changePercent ?? 0) >= 0;
    const changeColor = changePercent == null
      ? CARD_COLORS.muted
      : (rising ? CARD_COLORS.up : CARD_COLORS.down);

    parts.push(
      `<rect x="${pad}" y="${boxY}" width="${boxW}" height="${PRICE_BOX_H}" rx="16"`
      + ` fill="${CARD_COLORS.surfaceRaised}" stroke="${CARD_COLORS.line}"/>`,
      `<text x="${right - 24}" y="${boxY + 46}" font-family="Vazirmatn" font-size="24"`
      + ` fill="${CARD_COLORS.muted}" text-anchor="end" direction="rtl">طلای آبشده — تومان بر گرم</text>`,
      `<text x="${right - 24}" y="${boxY + 92}" font-family="Vazirmatn" font-size="40"`
      + ` font-weight="700" fill="${CARD_COLORS.ink}" text-anchor="end">${esc(fmt(price))}</text>`,
    );

    // ⚠️ نمودار لِینِ خودش را دارد، و عرضش از روی *دو ناحیه‌ی رزروشده* حساب
    // می‌شود نه با یک عددِ حدسی: نسخه‌ی اول تا زیرِ عددِ قیمت می‌رفت و خطِ
    // قرمز از وسطِ «9,150,000» رد می‌شد.
    if (series.length >= 2) {
      const chartX = pad + CHANGE_ZONE;
      parts.push(sparkline(series, {
        x: chartX,
        y: boxY + 16,
        w: boxW - CHANGE_ZONE - PRICE_ZONE,
        h: PRICE_BOX_H - 32,
        rising,
      }));
    }

    if (changePercent != null) {
      const sign = rising ? '+' : '−';
      parts.push(
        `<text x="${pad + 24}" y="${boxY + 76}" font-family="Vazirmatn" font-size="34"`
        + ` font-weight="700" fill="${changeColor}" text-anchor="start">`
        + `${sign}${esc(Math.abs(changePercent).toFixed(2))}%</text>`,
      );
    }
  }

  // ⚠️ دو نشانی، دو سرِ کارت: سایت سمتِ چپ، کانال سمتِ راست. هر دو از
  // `brand.js` می‌آیند — نه رشته‌ی هاردکد، چون یک بار آیدیِ اشتباه پای
  // پست‌ها امضا شد.
  parts.push(
    `<text x="${pad}" y="${h - 32}" font-family="Vazirmatn" font-size="24"`
    + ` fill="${CARD_COLORS.brandDeep}" text-anchor="start">${SITE_LABEL}</text>`,
    `<text x="${right}" y="${h - 32}" font-family="Vazirmatn" font-size="24"`
    + ` fill="${CARD_COLORS.brandDeep}" text-anchor="end">${TELEGRAM_CHANNEL}</text>`,
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"`
    + ` viewBox="0 0 ${w} ${h}">${parts.join('')}</svg>`;
}

/** @returns {Buffer} PNG */
export function renderCard(options) {
  // تنبل، نه در بالای ماژول: مسیرِ فونت به cwd وابسته است و نباید در زمانِ
  // import — که ممکن است هنوز جای درستی نباشیم — قفل شود.
  if (!fontFiles) fontFiles = resolveFontFiles();

  const resvg = new Resvg(buildCardSvg(options), {
    font: {
      fontFiles,
      loadSystemFonts: false,
      defaultFontFamily: 'Vazirmatn',
    },
  });
  return resvg.render().asPng();
}
