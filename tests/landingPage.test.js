import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const landing = readFileSync(new URL('../src/pages/LandingPage.tsx', import.meta.url), 'utf8');
const hugo = readFileSync(new URL('../src/marketing/LandingHugo.tsx', import.meta.url), 'utf8');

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

test('هوگو از تصاویر واقعی برند و حرکت کم‌هزینه استفاده می‌کند', () => {
  assert.match(hugo, /HugoMarketingImage/);
  assert.match(hugo, /waving-greeting/);
  assert.match(hugo, /excited-welcoming/);
  assert.match(hugo, /smug-confident/);
  assert.match(hugo, /focused-attentive/);
  assert.match(hugo, /confused-puzzled/);
  assert.match(hugo, /useReducedMotion/);
  assert.doesNotMatch(hugo, /<video|fetch\(|\/api\//);
});
