import test from 'node:test';
import assert from 'node:assert/strict';

import { checkContentQuality, QUALITY_THRESHOLD } from '../server/services/marketing/qualityCheck.js';

const CHANNEL = { maxLength: 700, forbiddenWords: ['نبرد ارزی'], defaultCta: 'همین حالا ثبت‌نام کن' };

test('محتوای سالم و متعادل امتیاز بالای آستانه می‌گیرد', () => {
  const result = checkContentQuality(
    { title: 'مدیریت ریسک', body: 'اگر حد ضرر نداری، هنوز پلنت کامل نیست. قبل از ورود باید بدونی کجا قراره اشتباهت رو قبول کنی.', cta: 'همین حالا ثبت‌نام کن', topic: 'مدیریت ریسک' },
    CHANNEL,
    [],
  );
  assert.ok(result.score >= QUALITY_THRESHOLD, `expected >= ${QUALITY_THRESHOLD}, got ${result.score}`);
  assert.deepEqual(result.issues, []);
});

test('عبارت‌های وعده‌ی سود همیشه پرچم می‌خورند، صرف‌نظر از کانال', () => {
  const result = checkContentQuality({ body: 'با این روش تضمین سود می‌گیری.' }, { maxLength: 700 }, []);
  assert.ok(result.issues.some((i) => i.code === 'FORBIDDEN_PHRASE'));
  assert.ok(result.score < QUALITY_THRESHOLD);
});

test('کلمه‌ی ممنوعِ مخصوصِ همین کانال هم اعمال می‌شود', () => {
  const result = checkContentQuality({ body: 'امروز درباره‌ی نبرد ارزی صحبت می‌کنیم.' }, CHANNEL, []);
  assert.ok(result.issues.some((i) => i.code === 'FORBIDDEN_PHRASE'));
});

test('متنِ خالی امتیازِ صفر می‌گیرد', () => {
  const result = checkContentQuality({ body: '' }, CHANNEL, []);
  assert.equal(result.score, 0);
  assert.equal(result.issues[0].code, 'EMPTY_BODY');
});

test('نبودِ CTA وقتی کانال CTA پیش‌فرض دارد پرچم می‌خورد', () => {
  const result = checkContentQuality({ body: 'یک متنِ معمولیِ بلندتر از بیست نویسه.' }, CHANNEL, []);
  assert.ok(result.issues.some((i) => i.code === 'MISSING_CTA'));
});

test('موضوعِ بسیار مشابهِ یکی از ۳۰ محتوای اخیر پرچم می‌خورد', () => {
  const recent = [{ topic: 'اهمیت حد ضرر در معاملات طلا' }];
  const result = checkContentQuality(
    { body: 'یک متنِ معمولیِ بلندتر از بیست نویسه.', topic: 'اهمیت حد ضرر در معاملات طلا امروز' },
    { maxLength: 700 },
    recent,
  );
  assert.ok(result.issues.some((i) => i.code === 'DUPLICATE_TOPIC_RISK'));
});

test('توصیه‌ی مالیِ مستقیم پرچم می‌خورد', () => {
  const result = checkContentQuality({ body: 'همین الان بخر چون فرصت تمومه.' }, { maxLength: 700 }, []);
  assert.ok(result.issues.some((i) => i.code === 'DIRECT_FINANCIAL_ADVICE'));
});
