/**
 * Goldemy — شناسه‌ی همبستگی (Correlation ID)
 *
 * زنجیره‌ی «گزارش کاربر ← درخواست سرور ← خطای Sentry ← لاگ سرور» فقط وقتی
 * قابل ردیابی است که هر چهار حلقه یک شناسه‌ی مشترک داشته باشند. کلاینت
 * می‌تواند یکی از قبل بفرستد (برای هماهنگی با گزارش پشتیبانی)؛ اگر نفرستاد
 * یا نامعتبر بود، همین‌جا یکی ساخته می‌شود — پس همیشه، برای هر درخواست، یک
 * شناسه معتبر وجود دارد.
 */

import { randomUUID } from 'node:crypto';

const HEADER = 'x-correlation-id';
const MAX_LEN = 100;
/** فقط کاراکترهای امنِ شناسه — از تزریق مقدار عجیب در هدر/لاگ جلوگیری می‌کند. */
const SAFE_ID = /^[a-zA-Z0-9_-]+$/;

function sanitize(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_LEN || !SAFE_ID.test(trimmed)) return null;
  return trimmed;
}

export function correlationIdMiddleware(req, res, next) {
  req.correlationId = sanitize(req.headers[HEADER]) || randomUUID();
  res.setHeader('X-Correlation-Id', req.correlationId);
  next();
}
