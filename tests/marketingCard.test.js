/**
 * کارتِ تصویریِ پست — چیدمان، ارقام، و همگامیِ رنگ با سیستم طراحی.
 *
 * ⚠️ خودِ رندرِ PNG تست نمی‌شود (باینریِ resvg است و خروجیش قابلِ assert نیست)؛
 * ولی SVG تست می‌شود — و همه‌ی باگ‌هایی که واقعاً پیش آمدند در SVG بودند، نه
 * در رستر: متن از زیرِ کادرِ قیمت رد می‌شد، و بعد کلاً حذف می‌شد.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CARD_COLORS, CARD_SIZES, buildCardSvg, wrapText, latinDigits,
} from '../server/services/marketing/cardRenderer.js';
import { instagramCaption } from '../server/routes/telegramWebhook.js';

const LONG_BODY = 'به گزارشِ دنیای اقتصاد، نرخِ دلار امروز به کریدور صد و نود هزار تومانی برگشت. '
  + 'برای معامله‌گرِ طلا این یعنی فشار روی مظنه و احتمال ادامه‌ی اصلاح در روزهای پیش رو. '
  + 'این متن عمداً بلند است تا مطمئن شویم بریده می‌شود و از کادر بیرون نمی‌زند.';

/** y همه‌ی <text>ها، به ترتیبِ ظاهر. */
function textYs(svg) {
  return [...svg.matchAll(/<text[^>]*\by="(\d+)"/g)].map((m) => Number(m[1]));
}

test('اندازه‌ها همانی‌اند که هر پلتفرم می‌خواهد', () => {
  assert.deepEqual(CARD_SIZES.telegram, { w: 1200, h: 675 });
  // اینستاگرام مربع — ۱:۱ بدونِ برش.
  assert.equal(CARD_SIZES.instagram.w, CARD_SIZES.instagram.h);
});

test('⚠️ رنگ‌های کارت با @theme در index.css یکی‌اند', () => {
  // همان محافظی که chartTokens.test.js برای چارت می‌گذارد: این فایل CSS
  // نمی‌بیند، پس تنها راهِ نگه داشتنِ همگامی، خواندنِ هر دو و مقایسه است.
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const token = (name) => {
    const m = css.match(new RegExp(`--color-${name}:\\s*([^;]+);`));
    return m ? m[1].trim().toLowerCase() : null;
  };

  for (const [key, cssName] of [
    ['surface', 'surface'], ['surfaceRaised', 'surface-raised'], ['line', 'line'],
    ['brand', 'brand'], ['brandDeep', 'brand-deep'],
    ['ink', 'ink'], ['ink2', 'ink-2'], ['muted', 'muted'],
    ['up', 'up'], ['down', 'down'],
  ]) {
    const expected = token(cssName);
    assert.ok(expected, `توکنِ --color-${cssName} در index.css پیدا نشد`);
    assert.equal(CARD_COLORS[key].toLowerCase(), expected, cssName);
  }
});

test('متن هرگز روی کادرِ قیمت نمی‌افتد', () => {
  // 🐛 نسخه‌ی اول چهار خطِ بدنه را بی‌قید می‌چید و متن از زیرِ جعبه رد می‌شد.
  const svg = buildCardSvg({
    size: 'telegram', kicker: 'اخبار بازار',
    title: 'دلار آزاد باز هم ریزش کرد؛ طلا دنبالش رفت',
    body: LONG_BODY, price: 4624, changePercent: -1.24,
  });

  const boxTop = Number(svg.match(/<rect[^>]*\by="(\d+)"[^>]*rx="16"/)[1]);
  // متن‌های داخلِ خودِ جعبه (برچسب و عدد) کنار گذاشته می‌شوند.
  const above = textYs(svg).filter((y) => y < boxTop);
  const inside = textYs(svg).filter((y) => y >= boxTop);

  assert.ok(above.length >= 3, 'تیتر و بدنه باید بالای جعبه باشند');
  assert.ok(inside.length >= 2, 'برچسب و عددِ قیمت داخلِ جعبه‌اند');
});

test('🐛 بدنه بی‌صدا حذف نمی‌شود', () => {
  // بعد از رفعِ همپوشانی، اندازه‌ها آن‌قدر بزرگ بودند که maxBodyLines صفر
  // می‌شد و متن کاملاً ناپدید — یک باگ که فقط با نگاه کردن به تصویر دیده شد.
  const svg = buildCardSvg({
    size: 'telegram', kicker: 'اخبار بازار',
    title: 'دلار آزاد باز هم ریزش کرد؛ طلا دنبالش رفت',
    body: LONG_BODY, price: 4624,
  });
  assert.ok(svg.includes('دنیای اقتصاد'), 'متنِ بدنه باید در SVG باشد');
});

test('بدونِ قیمت هم کارت سالم است', () => {
  const svg = buildCardSvg({ size: 'instagram', title: 'یک نکته', body: 'متنِ کوتاه' });
  assert.ok(!svg.includes('تومان بر گرم'));
  assert.ok(svg.includes('goldemy.org'));
});

test('محتوا عمودی وسط می‌نشیند، نه از بالا آویزان', () => {
  const { h } = CARD_SIZES.instagram;
  const svg = buildCardSvg({ size: 'instagram', title: 'یک تیترِ کوتاه' });
  const ys = textYs(svg);
  const titleY = Math.min(...ys.filter((y) => y > 100));
  assert.ok(titleY > h * 0.25, `تیتر خیلی بالاست: ${titleY}`);
});

test('تیتر بیش از سه خط نمی‌شود', () => {
  const svg = buildCardSvg({ title: Array(60).fill('کلمه').join(' ') });
  const titles = [...svg.matchAll(/font-size="52" font-weight="700"/g)];
  assert.ok(titles.length <= 3, `تیتر ${titles.length} خط شد`);
});

test('⚠️ ارقام فارسی و عربی لاتین می‌شوند', () => {
  assert.equal(latinDigits('۱۹۰ و ٤٥'), '190 و 45');
  assert.equal(latinDigits('بدون رقم'), 'بدون رقم');
  assert.ok(!/[۰-۹]/.test(buildCardSvg({ title: 'قیمت ۱۹۰ هزار' })));
});

test('کاراکترهای XML در متنِ مدل escape می‌شوند', () => {
  const svg = buildCardSvg({ title: 'الف & ب <c>' });
  assert.ok(svg.includes('&amp;'));
  assert.ok(!svg.includes('<c>'));
});

test('شکستنِ خط، کلمه را وسط نمی‌برد', () => {
  const lines = wrapText('یک دو سه چهار پنج شش هفت هشت', 200, 40);
  assert.ok(lines.length > 1);
  assert.equal(lines.join(' '), 'یک دو سه چهار پنج شش هفت هشت');
});

test('کپشنِ اینستاگرام بدونِ HTML و زیرِ سقف است', () => {
  const caption = instagramCaption({
    title: 'تیتر', body: 'متن', cta: 'همین حالا شروع کن',
  });
  assert.ok(!/[<>]/.test(caption), 'کپشن نباید تگ داشته باشد — مقصدش اینستاگرام است');
  assert.ok(caption.includes('goldemy.org'));

  const long = instagramCaption({ title: 'ت', body: 'ب'.repeat(5000) });
  assert.ok(long.length <= 2200);
});

test('⚠️ کارت به import.meta وابسته نیست', async () => {
  // 🐛 نسخه‌ی اول مسیرِ فونت را از `import.meta.url` می‌گرفت. esbuild در بیلدِ
  // CJS آن را به `{}` تبدیل می‌کند، پس url برابرِ undefined می‌شد و
  // `fileURLToPath(undefined)` همان لحظه‌ی لودِ ماژول throw می‌کرد — سرور روی
  // Railway اصلاً بالا نمی‌آمد، در حالی که dev کاملاً سالم بود.
  const src = readFileSync(
    new URL('../server/services/marketing/cardRenderer.js', import.meta.url), 'utf8',
  );
  // ⚠️ کامنت‌ها اول حذف می‌شوند: توضیحِ بالای همان فایل عمداً درباره‌ی این باگ
  // حرف می‌زند و هر دو جست‌وجوی سرراست، به توضیحِ خودش گیر کردند.
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!code.includes('import.meta'), 'مسیرِ فونت نباید از import.meta بیاید');
  assert.ok(!code.includes('fileURLToPath'));
  assert.ok(code.includes('process.cwd()'));
});

test('فونت‌ها واقعاً سرِ جایشان هستند', async () => {
  const { existsSync } = await import('node:fs');
  const { join } = await import('node:path');
  for (const name of ['Vazirmatn-Regular.ttf', 'Vazirmatn-Bold.ttf']) {
    assert.ok(existsSync(join(process.cwd(), 'server', 'assets', 'fonts', name)), name);
  }
});
