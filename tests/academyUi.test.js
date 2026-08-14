import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/SkillPath.tsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

test('آزمون موبایل‌محور پیشرفت، شماره سؤال و وضعیت پاسخ را نشان می‌دهد', () => {
  assert.match(page, /role="progressbar"/);
  assert.match(page, /سؤال \{num\(current \+ 1\)\} از/);
  assert.match(page, /پاسخ داده شده/);
});

test('پاسخ‌ها خودکار و وابسته به جلسه ذخیره می‌شوند', () => {
  assert.match(page, /goldemy:quiz:/);
  assert.match(page, /localStorage\.setItem/);
  assert.match(page, /restoredSession\.current/);
  assert.match(page, /skipInitialAutosave\.current/);
  assert.match(page, /پاسخ‌ها ذخیره شد/);
});

test('کاهش حرکت سیستم برای همه انیمیشن‌های آزمون محترم است', () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /transition-duration:\s*0\.01ms/);
});

test('کارت درس وزن نمره کل و صفحه مرور امروز را توضیح می‌دهد', () => {
  assert.match(page, /نظری ۲۵٪ · تمرین ۳۵٪ · میدان ۴۰٪/);
  assert.match(page, /مرورهای امروز/);
  assert.match(page, /api\('\/reviews\/today'\)/);
});
