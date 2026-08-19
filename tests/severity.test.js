import test from 'node:test';
import assert from 'node:assert/strict';

import { classifyServerError, isDbConnectionError, SEVERITY } from '../server/services/severity.js';

/**
 * طبقه‌بندیِ شدتِ خطا — MVP، نه APM واقعی.
 *
 * ادعای مهم: قطعیِ دیتابیس همیشه CRITICAL است، فارغ از این‌که خطا از کدام
 * مسیر آمده — چون یعنی *هیچ* کاربری نمی‌تواند کار کند، نه فقط یک نفر.
 */

test('خطای اتصالِ دیتابیس همیشه CRITICAL است، فارغ از مسیر', () => {
  const err = { code: 'P1001', message: 'x' };
  assert.equal(isDbConnectionError(err), true);
  assert.equal(classifyServerError(err, { path: '/api/education/lessons' }), SEVERITY.CRITICAL);
  assert.equal(classifyServerError(err, { path: '/api/support/reports' }), SEVERITY.CRITICAL);
});

test('خطای اعتبارسنجیِ داده (P2002، تکراری‌بودن) خطای اتصال حساب نمی‌شود', () => {
  assert.equal(isDbConnectionError({ code: 'P2002' }), false);
  assert.equal(classifyServerError({ code: 'P2002' }, { path: '/api/support/reports' }), SEVERITY.MEDIUM);
});

test('مسیرهای احراز هویت CRITICAL طبقه‌بندی می‌شوند', () => {
  assert.equal(classifyServerError(new Error('x'), { path: '/api/auth/send-otp' }), SEVERITY.CRITICAL);
  assert.equal(classifyServerError(new Error('x'), { path: '/api/auth/verify-otp' }), SEVERITY.CRITICAL);
});

test('قابلیت‌های مهم (آموزش، میدان تصمیم، Trade DNA، مربی هوشمند) HIGH طبقه‌بندی می‌شوند', () => {
  assert.equal(classifyServerError(new Error('x'), { path: '/api/education/lessons/1' }), SEVERITY.HIGH);
  assert.equal(classifyServerError(new Error('x'), { path: '/api/arena/attempts' }), SEVERITY.HIGH);
  assert.equal(classifyServerError(new Error('x'), { path: '/api/user/dna' }), SEVERITY.HIGH);
  assert.equal(classifyServerError(new Error('x'), { path: '/api/ai-mentor' }), SEVERITY.HIGH);
});

test('بقیه‌ی مسیرها به‌طور پیش‌فرض MEDIUM‌اند', () => {
  assert.equal(classifyServerError(new Error('x'), { path: '/api/support/reports' }), SEVERITY.MEDIUM);
  assert.equal(classifyServerError(new Error('x'), { path: '/api/content/pricing' }), SEVERITY.MEDIUM);
});

test('نبودِ req یا مسیر باعث پرتاب نمی‌شود', () => {
  assert.doesNotThrow(() => classifyServerError(new Error('x'), undefined));
  assert.doesNotThrow(() => classifyServerError(new Error('x'), {}));
});
