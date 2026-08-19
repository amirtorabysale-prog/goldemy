/**
 * Goldemy — گزارش‌گرِ یکپارچه‌ی خطاهای سیستمی
 *
 * نقطه‌ی مشترکی که هم errorHandler (خطاهای HTTP) و هم نقاطِ بیرون از چرخه‌ی
 * درخواست (حلقه‌ی تیکِ بازار، پیام‌های WebSocket، uncaughtException) از آن
 * استفاده می‌کنند: هم به Sentry می‌فرستد، هم — فقط برای CRITICAL/HIGH — یک
 * رکورد Incident می‌سازد/به‌روز می‌کند، هم — فقط برای اولین‌بارِ یک CRITICAL —
 * هشدار تلگرام می‌فرستد.
 *
 * ⚠️ عمداً هرگز پرتاب نمی‌کند. گزارش‌دهیِ یک خطا نباید خودش خطای تازه‌ای بسازد
 * که کاربر یا حلقه‌ی اصلیِ برنامه را متوقف کند.
 */

import { captureServerError } from './sentry.js';
import { recordIncident } from './incidents.js';
import { sendTelegramAlert } from './telegramAlert.js';
import { appRelease } from './release.js';
import { SEVERITY } from './severity.js';

const TITLE_MAX = 200;

/**
 * خیلی از خطاهای Prisma چندخطی‌اند و شامل مسیرِ فایل روی دیسکِ سرور می‌شوند
 * (مثلاً «C:\...\server.cjs:14398:45»). عنوانِ حادثه باید یک خط، خوانا و بدون
 * جزئیاتِ داخلیِ سرور باشد — همان الگویی که server/services/reliability.js
 * برای خطای پینگِ دیتابیس استفاده می‌کند.
 */
export function cleanErrorTitle(err, fallback) {
  const raw = String(err?.message || fallback || 'خطای سیستم');
  const firstLine = raw.split('\n').find((line) => line.trim().length > 0) || raw;
  return firstLine.trim().slice(0, TITLE_MAX);
}

export async function reportSystemFailure(err, { severity, feature, route, userId, correlationId } = {}) {
  try {
    const eventId = captureServerError(err, { severity, feature, route, userId, correlationId });

    if (severity !== SEVERITY.CRITICAL && severity !== SEVERITY.HIGH) return;

    const title = cleanErrorTitle(err, feature);
    const { isNew } = await recordIncident({
      severity,
      source: 'server',
      route: route || feature || null,
      title,
      release: appRelease(),
      userId,
      sentryEventId: eventId,
    });

    if (isNew && severity === SEVERITY.CRITICAL) {
      await sendTelegramAlert(
        `🔴 حادثه‌ی بحرانی جدید در گلدمی\nبخش: ${feature || route || 'نامشخص'}\nپیام: ${title}\nنسخه: ${appRelease()}`,
      );
    }
  } catch {
    // گزارش‌دهی هیچ‌وقت نباید چیزِ دیگری را بشکند.
  }
}
