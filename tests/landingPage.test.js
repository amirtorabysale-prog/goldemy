import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const landing = readFileSync(new URL('../src/pages/LandingPage.tsx', import.meta.url), 'utf8');
const hugo = readFileSync(new URL('../src/marketing/LandingHugo.tsx', import.meta.url), 'utf8');

/**
 * ⚠️ بدونِ این، هر assert روی *کامنت‌ها* هم می‌افتد. کامنتِ همان فایل توضیح
 * می‌دهد چرا `HugoMarketingImage` این‌جا غلط است — و همین جمله باعث می‌شد
 * `doesNotMatch` بشکند، در حالی که کد کاملاً درست بود.
 */
const hugoCode = hugo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('قرارداد ورود پیامکی صفحه اصلی بدون تغییر مانده است', () => {
  assert.match(landing, /\/api\/auth\/send-otp/);
  assert.match(landing, /JSON\.stringify\(\{ phone \}\)/);
  assert.match(landing, /\/api\/auth\/verify-otp/);
  assert.match(landing, /JSON\.stringify\(\{ phone, code: otp \}\)/);
  assert.match(landing, /onLoginSuccess\(phone, data\.accessToken\)/);
});

test('ورود با صفحه‌کلید و برچسب‌های دسترس‌پذیر کار می‌کند', () => {
  assert.match(landing, /htmlFor="landing-phone"/);
  assert.match(landing, /htmlFor="landing-otp"/);
  assert.match(landing, /event\.key === 'Enter'/);
  assert.match(landing, /role="alert"/);
});

test('صفحه قبل از ثبت‌نام مسیرهای عمومی محصول را نشان می‌دهد', () => {
  assert.match(landing, /href="\/gold-trading-decision-arena"/);
  assert.match(landing, /href="\/trade-dna-test"/);
  assert.match(landing, /href="\/course"/);
  assert.match(landing, /id="login"/);
});

test('هوگوی صفحه‌ی ورود رندرِ سه‌بعدی است، نه SVG و نه فایل‌های تلگرام', () => {
  // ⚠️ قابش ۱۹۲ پیکسل است: `HugoAvatar` این بالا تخت به نظر می‌رسد. و
  // `HugoMarketingImage` از `server/assets/hugo/` می‌خواند که ~۳۲۰KB است و
  // فقط مالِ کارتِ تلگرام — نسخه‌ی سایت `public/hugo/` است که `HugoPortrait`
  // می‌آوردش.
  assert.match(hugoCode, /HugoPortrait/);
  assert.doesNotMatch(hugoCode, /HugoMarketingImage/);
  assert.doesNotMatch(hugoCode, /server\/assets\/hugo/);
  assert.doesNotMatch(hugoCode, /<video|fetch\(|\/api\//);
});

test('هوگو با وضعیتِ فرم عوض می‌شود، نه با تایمر', () => {
  // 🐛 نسخه‌ی اول هر ۴۶۰۰ms فریم را می‌چرخاند. همان چیزی که `MentorThinking`
  // قبلاً ردش کرده بود: چرخه‌ای که از اول شروع کند حسِ «گیر کرده» می‌دهد، و
  // جمله‌ی نصفه‌خوانده بدونِ هیچ کنترلی می‌رفت.
  assert.doesNotMatch(hugoCode, /setInterval|setTimeout/);
  for (const signal of ['loading', 'hasError', 'ready', 'focused', 'step']) {
    assert.match(hugoCode, new RegExp(`\\b${signal}\\b`), `هوگو به «${signal}» واکنش نمی‌دهد`);
  }
});

test('حرکتِ هوگو کم‌هزینه و قابلِ خاموش شدن است', () => {
  // یک شنودِ سراسریِ مشترک، نه یک pointermove به‌ازای هر آواتار.
  assert.match(hugoCode, /useGaze/);
  assert.doesNotMatch(hugoCode, /addEventListener/);
  assert.match(hugoCode, /useReducedMotion/);

  // ⚠️ پرتره mounted می‌ماند و تعویضِ حالت را crossfadeِ خودِ HugoPortrait
  // انجام می‌دهد. نسخه‌ی قبل هر تعویض را با `AnimatePresence mode="wait"` و
  // `key={frame.id}` می‌ساخت: اول خروج، بعد ورود — یعنی یک فریمِ خالی وسطِ هر
  // تغییرِ حالت. این تست تا فاز ۶ دقیقاً همان کلید را *الزامی* می‌دانست.
  assert.doesNotMatch(hugoCode, /AnimatePresence/);
  assert.doesNotMatch(hugoCode, /<HugoPortrait[^>]*\bkey=/);

  // حرکت باید با دست هم خاموش شود، نه فقط با تنظیمِ سیستم — و وقتی خارج از
  // دید است هم نچرخد.
  assert.match(hugoCode, /const alive = !reduceMotion && !paused && inView/);
  assert.match(hugoCode, /aria-pressed=\{paused\}/);

  // متنِ هوگو بدونِ کلید عوض می‌شود، پس صفحه‌خوان باید خودش خبردار شود.
  assert.match(hugoCode, /aria-live="polite"/);
});

/**
 * ⚠️ صفحه‌ی اصلی تا امروز برای خزنده صفر کلمه متن داشت — بدنه فقط
 * `<div id="root"></div>` بود. حالا `fallbackHtml` در `server/services/seo.js`
 * متن را پیش از اجرای جاوااسکریپت می‌گذارد و `createRoot` بعداً جایگزینش
 * می‌کند.
 *
 * این تست جلوی تنها خطرِ واقعیِ این کار را می‌گیرد: **واگرایی**. اگر متنِ
 * fallback با چیزی که کاربر می‌بیند فرق کند، دیگر «نسخه‌ی سرور-رندرِ همان
 * صفحه» نیست، cloaking است. پس هر جمله‌ی fallback باید عیناً در
 * `LandingPage.tsx` هم باشد.
 *
 * عمداً فهرستِ دستی نیست: جمله‌ها از خودِ fallback بیرون کشیده می‌شوند، پس
 * افزودنِ جمله‌ی تازه به fallback خودبه‌خود تحتِ پوشش می‌آید.
 */
test('متنِ سرور-رندرِ صفحه‌ی اصلی با متنِ واقعیِ صفحه یکی است', async () => {
  const { PAGES } = await import('../server/services/seo.js');
  const fallback = PAGES['/'].fallbackHtml;

  assert.ok(fallback, 'صفحه‌ی اصلی fallbackHtml ندارد — خزنده بدنه‌ی خالی می‌بیند');
  assert.match(fallback, /<h1>/, 'fallback باید دقیقاً یک h1 داشته باشد');

  // تگ‌های JSX از هر دو طرف برداشته می‌شوند تا عنوانی که در TSX با <span> نصف
  // شده، یک‌تکه دیده شود.
  const landingText = landing.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');

  const phrases = fallback
    .replace(/<[^>]*>/g, '\n')
    .split('\n')
    .map((s) => s.replace(/^\s*—\s*/, '').replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 12 && /[آ-ی]/.test(s));

  assert.ok(phrases.length >= 15, `fallback فقط ${phrases.length} جمله دارد — کم‌تر از آن است که ارزشِ ایندکس داشته باشد`);

  for (const phrase of phrases) {
    assert.ok(
      landingText.includes(phrase),
      `این جمله در fallback هست ولی در LandingPage.tsx نیست:\n  «${phrase}»`,
    );
  }
});
