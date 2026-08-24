import test from 'node:test';
import assert from 'node:assert/strict';

import { cleanErrorTitle } from '../server/services/incidentReporter.js';

/**
 * عنوانِ حادثه باید یک خط، خوانا، و بدون مسیرِ فایلِ سرور باشد — این‌جا کشف شد
 * که خیلی از خطاهای Prisma چندخطی‌اند و شاملِ مسیرِ کاملِ دیسک هستند
 * (مثلاً «C:\...\server.cjs:14398:45»).
 *
 * مهم‌تر: خطِ اولِ این خطاها فقط می‌گوید کدام کوئری بوده، نه چرا شکسته. عنوان
 * باید علت را نشان بدهد، وگرنه همه‌ی خطاهای دیتابیس در «سلامت سیستم» یک‌شکل
 * دیده می‌شوند و ادمین نمی‌تواند تشخیص بدهد.
 */

test('از پیامِ چندخطیِ Prisma، علت انتخاب می‌شود نه خطِ invocation', () => {
  const err = { code: 'P1001', message: '\nInvalid `db.trade.findMany()` invocation in\nC:\\srv\\server.cjs:14398:45\n\nCan\'t reach database server' };
  const title = cleanErrorTitle(err, 'fallback');
  assert.equal(title, "P1001: Can't reach database server");
  assert.ok(!title.includes('server.cjs'), 'مسیرِ فایل نباید در عنوان بماند');
  assert.ok(!title.includes('\n'), 'عنوان نباید چندخطی بماند');
});

test('استخرِ پرشده‌ی اتصال از قطعیِ شبکه قابلِ تفکیک است', () => {
  const pool = cleanErrorTitle({
    code: 'P2024',
    message: 'Invalid `db.trade.findMany()` invocation in\n/app/server.cjs:12:3\n\nTimed out fetching a new connection from the connection pool.',
  }, '');
  assert.ok(pool.startsWith('P2024: Timed out fetching a new connection'));
  assert.notEqual(pool, cleanErrorTitle({ code: 'P1001', message: "Can't reach database server" }, ''));
});

test('اگر هیچ خطی جز invocation نمانده باشد، همان نگه داشته می‌شود', () => {
  assert.equal(
    cleanErrorTitle({ message: 'Invalid `db.trade.findMany()` invocation in\n/app/x.js:1:1' }, 'fallback'),
    'Invalid `db.trade.findMany()` invocation in',
  );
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
