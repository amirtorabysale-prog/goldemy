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
  // تصویر و کارتِ متن باید روی یک کلید سوییچ شوند تا تعویض یک حرکت دیده شود.
  assert.equal(hugoCode.match(/key=\{frame\.id\}/g)?.length, 2);
});
