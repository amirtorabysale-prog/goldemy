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
import { existsSync } from 'node:fs';
import { join } from 'node:path';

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

/** تلگرام ۱۶:۹ را کامل نشان می‌دهد؛ اینستاگرام مربع را. */
export const CARD_SIZES = {
  telegram: { w: 1200, h: 675 },
  instagram: { w: 1080, h: 1080 },
};

const PRICE_BOX_H = 100;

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
 * SVG کارت. جدا از رندر نگه داشته شده تا بدونِ اجرای resvg قابلِ تست باشد.
 *
 * @param {object} p
 * @param {'telegram'|'instagram'} [p.size]
 * @param {string} p.title تیترِ کارت
 * @param {string} [p.body] یکی دو خطِ توضیح
 * @param {string} [p.kicker] برچسبِ بالای تیتر — «اخبار بازار»، «نکته‌ی هوگو»
 * @param {number} [p.price] قیمتِ طلای آبشده، تومان بر گرم
 * @param {number} [p.changePercent] درصدِ تغییر — علامتش رنگ را تعیین می‌کند
 */
export function buildCardSvg({ size = 'telegram', title, body, kicker, price, changePercent }) {
  const square = size === 'instagram';
  const { w, h } = CARD_SIZES[size] || CARD_SIZES.telegram;
  const pad = Math.round(w * 0.06);
  const right = w - pad;

  // ⚠️ این اندازه‌ها یک بار بزرگ‌تر بودند و نتیجه‌اش این شد که در کارتِ ۱۶:۹
  // اصلاً جایی برای بدنه نمی‌ماند و متن بی‌صدا حذف می‌شد. ارتفاعِ ۶۷۵ با یک
  // تیترِ دوخطی و کادرِ قیمت، تنگ است — باید سنجیده باشد نه سخاوتمند.
  const titleSize = square ? 60 : 52;
  const bodySize = square ? 34 : 28;

  const titleSpace = w - pad * 2;
  const titleLine = Math.round(titleSize * 1.45);
  const bodyLine = Math.round(bodySize * 1.8);

  const titleLines = wrapText(title, titleSpace, titleSize).slice(0, 3);

  // کفِ کارت *قبل* از چیدنِ متن رزرو می‌شود، وگرنه بدنه از زیرِ کادرِ قیمت رد
  // می‌شود و نصفش خوانده نمی‌شود.
  const priceBoxTop = price ? h - pad - PRICE_BOX_H : h - pad;
  const footerRoom = 20;

  const topLimit = pad + (kicker ? Math.round(titleSize * 1.9) : Math.round(titleSize * 0.9));
  const bottomLimit = priceBoxTop - footerRoom;
  const bodyGap = Math.round(bodySize * 0.8);

  const maxBodyLines = Math.max(0, Math.floor(
    (bottomLimit - (topLimit + titleLines.length * titleLine + bodyGap)) / bodyLine,
  ));
  const bodyLines = body && maxBodyLines
    ? clampLines(wrapText(body, titleSpace, bodySize), maxBodyLines)
    : [];

  // ⚠️ کارتِ مربعِ اینستاگرام بدونِ این، یک‌سومِ پایینش خالی می‌ماند و پست
  // ناتمام به نظر می‌رسد. متن در فضای آزاد وسط می‌نشیند — نه از بالا آویزان.
  const blockH = titleLines.length * titleLine
    + (bodyLines.length ? bodyGap + bodyLines.length * bodyLine : 0);
  const shift = Math.max(0, Math.round((bottomLimit - topLimit - blockH) / 2));

  const titleTop = topLimit + shift;
  const bodyTop = titleTop + titleLines.length * titleLine + bodyGap;

  const parts = [
    `<rect width="${w}" height="${h}" fill="${CARD_COLORS.surface}"/>`,
    // نوارِ طلاییِ بالا — تنها تزئینِ کارت. لبه‌ی برند بدونِ رقابت با محتوا.
    `<rect x="0" y="0" width="${w}" height="8" fill="${CARD_COLORS.brand}"/>`,
  ];

  if (kicker) {
    parts.push(
      `<text x="${right}" y="${titleTop - Math.round(titleSize * 0.95)}" font-family="Vazirmatn" font-size="28"`
      + ` font-weight="700" fill="${CARD_COLORS.brand}" text-anchor="end" direction="rtl">${esc(kicker)}</text>`,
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
    const changeColor = changePercent == null
      ? CARD_COLORS.muted
      : (changePercent >= 0 ? CARD_COLORS.up : CARD_COLORS.down);

    parts.push(
      `<rect x="${pad}" y="${boxY}" width="${w - pad * 2}" height="${PRICE_BOX_H}" rx="16"`
      + ` fill="${CARD_COLORS.surfaceRaised}" stroke="${CARD_COLORS.line}"/>`,
      `<text x="${right - 24}" y="${boxY + 46}" font-family="Vazirmatn" font-size="26"`
      + ` fill="${CARD_COLORS.muted}" text-anchor="end" direction="rtl">طلای آبشده — تومان بر گرم</text>`,
      `<text x="${right - 24}" y="${boxY + 90}" font-family="Vazirmatn" font-size="42"`
      + ` font-weight="700" fill="${CARD_COLORS.ink}" text-anchor="end">${esc(fmt(price))}</text>`,
    );

    if (changePercent != null) {
      const sign = changePercent >= 0 ? '+' : '−';
      parts.push(
        `<text x="${pad + 24}" y="${boxY + 90}" font-family="Vazirmatn" font-size="36"`
        + ` font-weight="700" fill="${changeColor}" text-anchor="start">${sign}${esc(Math.abs(changePercent).toFixed(2))}%</text>`,
      );
    }
  }

  parts.push(
    `<text x="${pad}" y="${h - 32}" font-family="Vazirmatn" font-size="24"`
    + ` fill="${CARD_COLORS.brandDeep}" text-anchor="start">goldemy.org</text>`,
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${parts.join('')}</svg>`;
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
