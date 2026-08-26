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
import { plainIncident } from './incidentPlain.js';
import { notifyAdmin } from './notify/adminNotify.js';
import { INCIDENT_FIX_PREFIX } from './notify/telegramCommands.js';
import { appRelease } from './release.js';
import { SEVERITY } from './severity.js';

const TITLE_MAX = 200;

/**
 * خیلی از خطاهای Prisma چندخطی‌اند: خطِ اولشان فقط می‌گوید کدام کوئری شکست خورده
 * («Invalid `db.trade.findMany()` invocation in») و خطوطِ بعدی مسیرِ فایلِ روی
 * دیسکِ سرور است. علتِ واقعی — «Can't reach database server» یا «Timed out
 * fetching a new connection from the connection pool» — انتهای پیام می‌آید.
 *
 * 🐛 پیش‌تر همیشه خطِ اول نگه داشته می‌شد، پس در «سلامت سیستم» همه‌ی خطاهای
 * دیتابیس زیر یک عنوانِ بی‌محتوا جمع می‌شدند و ادمین هیچ‌وقت نمی‌فهمید مشکل
 * قطعیِ شبکه است یا پر شدنِ استخرِ اتصال. حالا علت انتخاب می‌شود و کدِ خطای
 * Prisma (P1001، P2024، …) هم کنارش می‌آید تا قابلِ جست‌وجو باشد.
 *
 * عنوان همچنان یک‌خطی و بدونِ مسیرِ فایلِ سرور است.
 */
// خطِ مسیرِ فایلِ سرور همیشه به «:خط:ستون» ختم می‌شود؛ همان نشانه‌ی کافی برای انداختنش.
const FILE_PATH_LINE = /:\d+:\d+\)?$/;
const PRISMA_INVOCATION_LINE = /^Invalid `.*` invocation/;
/**
 * قابِ کدی که Prisma دورِ خطا می‌کشد: «۱۲ const rows = …» و «→ ۱۳ where:».
 *
 * 🐛 اینها فیلتر نمی‌شدند و در بیلدِ باندل‌شده کلِ ماژول یک خطِ غول است — پس
 * «آخرین خطِ بامعنا» می‌توانست یک تکه کدِ مینی‌فای‌شده باشد، یا اگر پیام فقط
 * همین دو خط را داشت، عنوان روی «Invalid …invocation in» قفل می‌شد. حادثه‌ای
 * که ۱۹ هزار بار تکرار شده بود دقیقاً همین عنوانِ بی‌محتوا را داشت و هیچ‌کس
 * نمی‌توانست بفهمد چه شده.
 */
const CODE_FRAME_LINE = /^(→\s*)?\d+\s/;

/** نامِ کلاسِ خطا وقتی خودش خبر است — نه `Error` خالی که چیزی نمی‌گوید. */
const USEFUL_NAME = /^(Prisma\w+|TypeError|RangeError|SyntaxError|ReferenceError|AbortError|FetchError)$/;

export function cleanErrorTitle(err, fallback) {
  const raw = String(err?.message || fallback || 'خطای سیستم');
  const lines = raw.split('\n').map((line) => line.trim()).filter(Boolean);

  const meaningful = lines.filter((line) => !FILE_PATH_LINE.test(line)
    && !PRISMA_INVOCATION_LINE.test(line)
    && !CODE_FRAME_LINE.test(line));

  // آخرین خطِ بامعنا علت است. اگر چیزی جز خطِ invocation نمانده، همان می‌ماند —
  // بهتر از عنوانِ خالی است.
  const chosen = meaningful[meaningful.length - 1] || lines[0] || raw;

  // ⚠️ وقتی کدِ خطا نیست، نامِ کلاس تنها چیزی است که می‌گوید این «دیتابیس در
  // دسترس نبود» است یا «کد اشتباه نوشته شده» — و دقیقاً همین تفاوت است که
  // تعیین می‌کند باید Railway را نگاه کنی یا کد را.
  const name = String(err?.name || '');
  const prefix = err?.code
    ? `${err.code}: `
    : (USEFUL_NAME.test(name) ? `${name}: ` : '');

  return `${prefix}${chosen}`.trim().slice(0, TITLE_MAX);
}

export async function reportSystemFailure(err, { severity, feature, route, userId, correlationId } = {}) {
  try {
    const eventId = captureServerError(err, { severity, feature, route, userId, correlationId });

    if (severity !== SEVERITY.CRITICAL && severity !== SEVERITY.HIGH) return;

    const title = cleanErrorTitle(err, feature);
    const { isNew, id } = await recordIncident({
      severity,
      source: 'server',
      route: route || feature || null,
      title,
      release: appRelease(),
      userId,
      sentryEventId: eventId,
    });

    if (isNew && severity === SEVERITY.CRITICAL) {
      // از notifyAdmin می‌رود نه sendTelegramAlert، چون فقط این مسیر دکمه‌ی
      // «حل شد» را می‌شناسد — و adminNotify همان «یک درِ خروجی» است که
      // خودش می‌گوید همه‌ی خبرهای ادمین باید از آن رد شوند.
      // ⚠️ خبر با زبانِ آدمیزاد می‌رود، نه با متنِ خامِ خطا. متنِ فنی آخر و
      // کوتاه می‌آید — کسی که نصفِ شب این پیام را می‌بیند باید در همان خطِ
      // اول بفهمد چه چیزی از کار افتاده، نه اینکه اسمِ یک کدِ Prisma را بخواند.
      const plain = plainIncident({ title, route: route || feature, severity, source: 'server' });
      await notifyAdmin({
        level: 'critical',
        title: `حادثه‌ی بحرانی: ${plain.area}`,
        fields: [
          ['چه شد', plain.cause],
          ['اثرش', plain.impact],
          ['حالا چه کنم', plain.action],
          ['نسخه', appRelease()],
        ],
        body: title,
        buttons: id ? [[{ text: '✅ حل شد', callbackData: INCIDENT_FIX_PREFIX + id }]] : undefined,
      });
    }
  } catch {
    // گزارش‌دهی هیچ‌وقت نباید چیزِ دیگری را بشکند.
  }
}
