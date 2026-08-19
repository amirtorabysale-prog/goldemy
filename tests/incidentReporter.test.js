import test from 'node:test';
import assert from 'node:assert/strict';

import { cleanErrorTitle } from '../server/services/incidentReporter.js';

/**
 * عنوانِ حادثه باید یک خط، خوانا، و بدون مسیرِ فایلِ سرور باشد — این‌جا کشف شد
 * که خیلی از خطاهای Prisma چندخطی‌اند و شاملِ مسیرِ کاملِ دیسک هستند
 * (مثلاً «C:\...\server.cjs:14398:45»)، پس این تابع همیشه فقط اولین خطِ
 * غیرخالی را نگه می‌دارد.
 */

test('پیامِ چندخطیِ Prisma (با مسیرِ فایل) به یک خطِ تمیز کاهش می‌یابد', () => {
  const err = { message: '\nInvalid `db.trade.findMany()` invocation in\nC:\\srv\\server.cjs:14398:45\n\nCan\'t reach database server' };
  const title = cleanErrorTitle(err, 'fallback');
  assert.equal(title, 'Invalid `db.trade.findMany()` invocation in');
  assert.ok(!title.includes('server.cjs'), 'مسیرِ فایل نباید در عنوان بماند');
  assert.ok(!title.includes('\n'), 'عنوان نباید چندخطی بماند');
});

test('پیامِ خالی یا نبودِ err از fallback استفاده می‌کند', () => {
  assert.equal(cleanErrorTitle(null, 'market-tick-loop'), 'market-tick-loop');
  assert.equal(cleanErrorTitle({ message: '' }, 'ws-action'), 'ws-action');
  assert.equal(cleanErrorTitle(undefined, undefined), 'خطای سیستم');
});

test('عنوانِ بیش‌ازحد بلند بریده می‌شود', () => {
  const title = cleanErrorTitle({ message: 'x'.repeat(500) }, '');
  assert.equal(title.length, 200);
});

test('پیامِ تک‌خطیِ ساده دست‌نخورده می‌ماند', () => {
  assert.equal(cleanErrorTitle({ message: 'یک خطای ساده' }, ''), 'یک خطای ساده');
});
