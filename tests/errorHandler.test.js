import test from 'node:test';
import assert from 'node:assert/strict';

import { errorHandler } from '../server/middleware/errorHandler.js';

/**
 * استانداردسازیِ پاسخِ خطا — هیچ‌وقت stack/Prisma/مسیرِ داخلی به کاربر نمی‌رود،
 * ولی correlationId همیشه می‌رود تا کاربر بتواند همان کد را در گزارشِ مشکل بدهد.
 *
 * ⚠️ مسیرهای این تست‌ها عمداً MEDIUM طبقه‌بندی می‌شوند (نه CRITICAL/HIGH) تا
 * گزارش‌دهیِ داخلیِ errorHandler دنبالش یک ردیف Incident در دیتابیسِ واقعی
 * نسازد — این‌جا فقط شکلِ پاسخ سنجیده می‌شود، نه اثرِ جانبیِ گزارش‌دهی.
 */

function fakeRes() {
  return {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('خطای معمولی، correlationId را در پاسخ برمی‌گرداند', () => {
  const req = { method: 'GET', path: '/api/support/x', correlationId: 'test-corr-1' };
  const res = fakeRes();
  errorHandler(new Error('یک خطای آزمایشی'), req, res, () => {});
  assert.equal(res.statusCode, 500);
  assert.equal(res.body.success, false);
  assert.equal(res.body.correlationId, 'test-corr-1');
});

test('در production پیامِ خامِ خطا (که ممکن است جزئیاتِ داخلی داشته باشد) به کاربر نمی‌رسد', () => {
  const original = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const req = { method: 'GET', path: '/api/x', correlationId: 'c2' };
    const res = fakeRes();
    errorHandler(new Error('Prisma: connection string invalid at line 12, /srv/app/server/index.js'), req, res, () => {});
    assert.equal(res.body.error.includes('Prisma'), false);
    assert.equal(res.body.error.includes('/srv/app'), false);
  } finally { process.env.NODE_ENV = original; }
});

test('JSON نامعتبرِ بدنه‌ی درخواست پیامِ فارسیِ مشخص و کدِ ۴۰۰ می‌گیرد', () => {
  const req = { method: 'POST', path: '/api/x', correlationId: 'c3' };
  const res = fakeRes();
  errorHandler({ type: 'entity.parse.failed', message: 'x' }, req, res, () => {});
  assert.equal(res.statusCode, 400);
});

test('تکراریِ Prisma (P2002) کدِ ۴۰۹ می‌گیرد', () => {
  const req = { method: 'POST', path: '/api/x', correlationId: 'c4' };
  const res = fakeRes();
  errorHandler({ code: 'P2002', message: 'x' }, req, res, () => {});
  assert.equal(res.statusCode, 409);
});

test('نبودِ correlationId (نظری، چون میان‌افزار همیشه می‌سازدش) پاسخ را نمی‌شکند', () => {
  const req = { method: 'GET', path: '/api/x' };
  const res = fakeRes();
  errorHandler(new Error('x'), req, res, () => {});
  assert.equal(res.body.correlationId, null);
});

test('err.statusCode صریح، به‌جای ۵۰۰ استفاده می‌شود', () => {
  const req = { method: 'GET', path: '/api/x', correlationId: 'c5' };
  const res = fakeRes();
  const err = new Error('نامعتبر'); err.statusCode = 422;
  errorHandler(err, req, res, () => {});
  assert.equal(res.statusCode, 422);
});
