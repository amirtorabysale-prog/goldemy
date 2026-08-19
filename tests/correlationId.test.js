import test from 'node:test';
import assert from 'node:assert/strict';

import { correlationIdMiddleware } from '../server/middleware/correlationId.js';

/**
 * شناسه‌ی همبستگی — زنجیره‌ی «گزارش کاربر ← درخواست سرور ← Sentry ← لاگ» فقط
 * وقتی قابل ردیابی است که این میان‌افزار همیشه، برای هر درخواست، دقیقاً یک
 * شناسه‌ی معتبر بسازد یا بپذیرد.
 */

function fakeReqRes(headers = {}) {
  const req = { headers };
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; } };
  return { req, res };
}

test('بدون هدرِ ورودی، یک شناسه‌ی تازه ساخته و در پاسخ هم گذاشته می‌شود', () => {
  const { req, res } = fakeReqRes();
  correlationIdMiddleware(req, res, () => {});
  assert.ok(req.correlationId && req.correlationId.length > 0);
  assert.equal(res.headers['X-Correlation-Id'], req.correlationId);
});

test('شناسه‌ی معتبرِ کلاینت عیناً پذیرفته می‌شود', () => {
  const { req, res } = fakeReqRes({ 'x-correlation-id': 'abc-123_XYZ' });
  correlationIdMiddleware(req, res, () => {});
  assert.equal(req.correlationId, 'abc-123_XYZ');
});

test('شناسه‌ی حاویِ کاراکترِ خطرناک رد می‌شود و یکی تازه ساخته می‌شود', () => {
  const { req, res } = fakeReqRes({ 'x-correlation-id': '<script>x</script>' });
  correlationIdMiddleware(req, res, () => {});
  assert.notEqual(req.correlationId, '<script>x</script>');
});

test('شناسه‌ی بیش‌ازحد بلند رد می‌شود', () => {
  const long = 'a'.repeat(200);
  const { req, res } = fakeReqRes({ 'x-correlation-id': long });
  correlationIdMiddleware(req, res, () => {});
  assert.notEqual(req.correlationId, long);
});

test('next() همیشه صدا زده می‌شود', () => {
  const { req, res } = fakeReqRes();
  let called = false;
  correlationIdMiddleware(req, res, () => { called = true; });
  assert.equal(called, true);
});
