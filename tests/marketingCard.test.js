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

test('⚠️ کارت به‌جای بریدنِ متن، بلند می‌شود', async () => {
  // 🐛 ارتفاع ثابت بود و متنِ ۷۰۰ نویسه‌ای — که سقفِ پیش‌فرضِ خودِ کانال است —
  // در سه خط جا می‌شد و بقیه‌اش با «…» می‌رفت. یعنی اصلِ پست، همان چیزی که
  // قرار بود روی تصویر خوانده شود، نصفه منتشر می‌شد.
  const { CARD_MAX_H } = await import('../server/services/marketing/cardRenderer.js');
  const body = `${'کلمه '.repeat(138).trim()} پایان`;
  assert.ok(body.length > 650 && body.length <= 700, `طولِ نمونه ${body.length}`);

  for (const size of ['telegram', 'instagram']) {
    const svg = buildCardSvg({
      size, kicker: 'اخبار بازار', type: 'MARKET_NEWS',
      title: 'یک تیترِ نسبتاً بلند برای آزمون', body,
      price: 9_150_000, changePercent: 1.2,
      hugoDataUri: 'data:image/png;base64,AA==',
    });

    const h = Number(svg.match(/height="(\d+)" viewBox/)[1]);
    assert.ok(h > CARD_SIZES[size].h, `${size}: کارت بلند نشد (${h})`);
    assert.ok(h <= CARD_MAX_H[size], `${size}: از سقف رد شد (${h})`);
    assert.ok(!svg.includes('…'), `${size}: متن بریده شد`);
    assert.ok(svg.includes('پایان'), `${size}: آخرین کلمه نیامده`);
  }
});

test('کارتِ کوتاه کوتاه می‌ماند', () => {
  // ⚠️ بلند شدن باید *واکنش به متن* باشد، نه ارتفاعِ تازه‌ی همه‌ی کارت‌ها.
  const svg = buildCardSvg({ size: 'telegram', title: 'یک تیترِ کوتاه', body: 'یک خط.' });
  assert.equal(Number(svg.match(/height="(\d+)" viewBox/)[1]), CARD_SIZES.telegram.h);
});

test('کادرِ قیمت و فوتر با بلند شدنِ کارت پایین می‌روند', () => {
  const svg = buildCardSvg({
    size: 'telegram', type: 'MARKET_NEWS', title: 'ت',
    body: 'کلمه '.repeat(120), price: 9_150_000,
  });
  const h = Number(svg.match(/height="(\d+)" viewBox/)[1]);
  const boxTop = Number(svg.match(/<rect[^>]*\by="(\d+)"[^>]*rx="16"/)[1]);
  assert.ok(boxTop > h - 250 && boxTop < h, `کادرِ قیمت در ${boxTop} از کارتِ ${h}`);
  assert.ok(svg.includes(`y="${h - 32}"`), 'فوترها باید ته کارت باشند');
});

test('هر دو نشانیِ رسمی پای کارت‌اند', async () => {
  const { TELEGRAM_CHANNEL } = await import('../server/services/marketing/brand.js');
  const svg = buildCardSvg({ size: 'telegram', title: 'ت' });
  assert.ok(svg.includes('goldemy.org'));
  assert.ok(svg.includes(TELEGRAM_CHANNEL), 'آیدیِ کانال باید روی کارت باشد');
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

// ── ژانر، نمودار، هوگو ──

test('هر ژانر رنگ و موتیف‌های خودش را دارد', async () => {
  const { GENRES, genreTheme } = await import('../server/services/marketing/cardRenderer.js');
  const accents = new Set(Object.values(GENRES).map((g) => g.accent));
  // ⚠️ `motifs` جمع شد، نه مفرد: هر ژانر یک موتیفِ ثابت داشت و نتیجه‌اش این
  // بود که مخاطب همان سه‌چهار ظاهر را بی‌وقفه می‌دید. حالا انتخاب از روی
  // شناسه‌ی محتوا انجام می‌شود — tests/marketingSlots.js نگهبانِ آن است.
  const motifs = new Set(Object.values(GENRES).flatMap((g) => g.motifs));

  // اگر همه یک رنگ باشند، کانال یکنواخت می‌شود.
  assert.ok(accents.size >= 5, `فقط ${accents.size} رنگ`);
  assert.ok(motifs.size >= 5, `فقط ${motifs.size} موتیف`);
  // نوعِ ناشناخته نباید کارت را بشکند.
  assert.ok(genreTheme('SOMETHING_NEW').accent);
  assert.ok(genreTheme('SOMETHING_NEW').motif, 'ژانرِ ناشناخته موتیف نگرفت');
});

test('رنگِ ژانرها از توکن‌های موجودِ سیستم طراحی می‌آید', async () => {
  const { GENRES } = await import('../server/services/marketing/cardRenderer.js');
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8').toLowerCase();
  for (const [type, g] of Object.entries(GENRES)) {
    assert.ok(css.includes(g.accent.toLowerCase()), `${type} → ${g.accent} در index.css نیست`);
  }
});

test('⚠️ نمودار روی عددِ قیمت نمی‌افتد', async () => {
  // 🐛 نسخه‌ی اول عرضِ نمودار را با یک عددِ حدسی حساب می‌کرد و خطِ قرمز از
  // وسطِ «9,150,000» رد می‌شد.
  const { buildCardSvg: build } = await import('../server/services/marketing/cardRenderer.js');
  const svg = build({
    size: 'telegram', type: 'MARKET_NEWS', title: 'ت',
    price: 9_150_000, changePercent: -1.2,
    series: Array.from({ length: 30 }, (_, i) => 9_000_000 + i * 5000),
  });

  const chartRight = Math.max(...[...svg.matchAll(/L(\d+\.\d)\s/g)].map((m) => Number(m[1])));
  // عددِ قیمت راست‌چین است و ناحیه‌ی رزروشده‌اش باید دست‌نخورده بماند.
  const priceX = Number(svg.match(/<text x="(\d+)"[^>]*font-size="40"/)[1]);
  assert.ok(chartRight < priceX - 200, `نمودار تا ${chartRight} می‌رود، قیمت در ${priceX}`);
});

test('سریِ کوتاه نمودار نمی‌سازد', async () => {
  const { buildCardSvg: build } = await import('../server/services/marketing/cardRenderer.js');
  // ⚠️ دو نقطه یک خطِ صاف است که وانمود می‌کند روند را نشان می‌دهد.
  const svg = build({ type: 'MARKET_NEWS', title: 'ت', price: 9_000_000, series: [1] });
  assert.ok(!svg.includes('url(#spark)'));
});

test('نمودار جهتِ بازار را با سبز و قرمز می‌گوید', async () => {
  const { buildCardSvg: build, CARD_COLORS: C } = await import('../server/services/marketing/cardRenderer.js');
  const series = Array.from({ length: 20 }, (_, i) => 9_000_000 + i * 1000);
  const up = build({ type: 'MARKET_NEWS', title: 'ت', price: 9e6, changePercent: 1.2, series });
  const down = build({ type: 'MARKET_NEWS', title: 'ت', price: 9e6, changePercent: -1.2, series });
  assert.ok(up.includes(C.up) && !up.includes(C.down));
  assert.ok(down.includes(C.down) && !down.includes(C.up));
});

test('هوگو فقط وقتی می‌آید که داده شود، و متن از او فاصله می‌گیرد', async () => {
  const { buildCardSvg: build } = await import('../server/services/marketing/cardRenderer.js');
  const long = 'کلمه '.repeat(40);
  const without = build({ type: 'HUGO_TIP', title: long });
  const withHugo = build({ type: 'HUGO_TIP', title: long, hugoDataUri: 'data:image/png;base64,AA==' });

  assert.ok(!without.includes('<image'));
  assert.ok(withHugo.includes('<image'));

  // ⚠️ عرضِ متن باید کم شود، وگرنه تیتر روی تصویر می‌افتد.
  const lines = (s) => (s.match(/font-weight="700" fill="#ffffff"/g) || []).length;
  assert.ok(lines(withHugo) >= lines(without), 'با هوگو، تیتر باید در خطوطِ بیشتری بشکند');
});

test('تصویرِ هوگو کش می‌شود و حالتِ ناموجود کارت را نمی‌شکند', async () => {
  const { hugoImage } = await import('../server/services/marketing/cardRenderer.js');
  assert.equal(hugoImage(null), null);
  assert.equal(hugoImage('there-is-no-such-mood'), null);
  // خروجیِ scripts/marketing/hugo-cutout.mjs. اگر این حالت روزی حذف شود،
  // tests/hugoMoods.test.js زودتر می‌گیردش.
  const first = hugoImage('pleasant-friendly');
  assert.ok(first?.startsWith('data:image/png;base64,'));
  assert.equal(hugoImage('pleasant-friendly'), first, 'بار دوم باید از کش بیاید');
});

test('🐛 خطِ خالیِ بینِ بندها روی کارت حفظ می‌شود', async () => {
  // 🐛 `wrapText` بندِ خالی را دور می‌ریخت، پس `\n\n`ِ متنِ مدل گم می‌شد و
  // همه‌ی بندها روی کارت به هم می‌چسبیدند — یک دیوارِ متن.
  const { wrapText: wrap } = await import('../server/services/marketing/cardRenderer.js');
  const lines = wrap('بندِ اول.\n\nبندِ دوم.', 600, 30);
  assert.ok(lines.includes(''), 'خطِ خالی باید بماند');
  assert.ok(lines.indexOf('') > 0, 'خطِ خالی نباید اولین خط باشد');
});

test('خطِ خالیِ ابتدای متن نادیده گرفته می‌شود', async () => {
  const { wrapText: wrap } = await import('../server/services/marketing/cardRenderer.js');
  assert.equal(wrap('\n\nمتن', 600, 30)[0], 'متن');
});

test('هوگو بدونِ دایره و بالای خطِ فوتر می‌ایستد', async () => {
  // ⚠️ نسخه‌ی اول هوگو را داخلِ دایره می‌برید، چون تصویرِ آن‌موقع پس‌زمینه
  // داشت. حالا که بریده و شفاف است، دایره فقط بدنش را قیچی می‌کند.
  const { buildCardSvg: build, CARD_SIZES: sizes } = await import(
    '../server/services/marketing/cardRenderer.js'
  );
  const svg = build({ type: 'HUGO_TIP', title: 'ت', hugoDataUri: 'data:image/png;base64,AA==' });

  assert.ok(!svg.includes('clipPath'), 'تصویرِ بریده نباید دوباره بریده شود');
  const img = svg.match(/<image[^>]*y="(\d+)"[^>]*height="(\d+)"/);
  const bottom = Number(img[1]) + Number(img[2]);
  assert.ok(bottom < sizes.telegram.h - 30, `هوگو تا ${bottom} می‌آید و روی فوتر می‌افتد`);
});
