/**
 * Goldemy — سطح‌بندیِ شدتِ خطا
 *
 * چهار سطح، دقیقاً همان‌هایی که در طراحیِ «سلامت سیستم» توافق شده:
 *   CRITICAL — موتور معاملاتی/دیتابیس/احراز هویت از کار افتاده؛ کاربر نمی‌تواند معامله کند.
 *   HIGH     — یک قابلیتِ مهم (ثبت سفارش، تکمیل درس، محاسبه‌ی Trade DNA) خراب است.
 *   MEDIUM   — یک بخش فرعیِ UI/API ایزوله خراب است.
 *   LOW      — مشکل ظاهری یا غیرمسدودکننده — این‌جا خودکار تشخیص داده نمی‌شود؛
 *              فقط ادمین می‌تواند از پنل یک حادثه را دستی LOW علامت بزند.
 *
 * ⚠️ این طبقه‌بندیِ خودکار یک ابزارِ تقریبی و ابتدایی است، نه APM واقعی. برای
 * MVP کافی است چون فقط یک تصمیم می‌گیرد: «آیا این خطا لایقِ یک ردیف در جدول
 * Incident و شاید یک پیامِ تلگرام است، یا فقط باید در Sentry/لاگ بماند؟»
 */

export const SEVERITY = Object.freeze({
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
});

export const SEVERITY_LEVELS = [SEVERITY.CRITICAL, SEVERITY.HIGH, SEVERITY.MEDIUM, SEVERITY.LOW];

/** مسیرهایی که خرابیِ واقعی‌شان یعنی کاربر اصلاً نمی‌تواند وارد شود یا معامله کند. */
const CRITICAL_PATH_PREFIXES = ['/api/auth'];

/** قابلیت‌های مهم — خرابی‌شان یعنی یک جریانِ اصلیِ محصول کار نمی‌کند، ولی کل سایت نه. */
const HIGH_PATH_PREFIXES = ['/api/education', '/api/arena', '/api/user/dna', '/api/ai-mentor'];

/**
 * کدهای Prisma که یعنی *اتصال* به دیتابیس مشکل دارد — نه خطای اعتبارسنجیِ
 * داده (مثل P2002 تکراری‌بودن). این‌ها همیشه CRITICAL‌اند چون یعنی هیچ
 * کاربری، نه فقط یک نفر، نمی‌تواند کار کند.
 */
const DB_CONNECTION_ERROR_CODES = ['P1001', 'P1002', 'P1008', 'P1017', 'P2024', 'P2028'];

export function isDbConnectionError(err) {
  return typeof err?.code === 'string' && DB_CONNECTION_ERROR_CODES.includes(err.code);
}

/** فقط برای خطاهای واقعیِ سرور (۵xx) صدا زده می‌شود — خطای اعتبارسنجیِ کاربر هیچ‌وقت حادثه نمی‌شود. */
export function classifyServerError(err, req) {
  if (isDbConnectionError(err)) return SEVERITY.CRITICAL;

  const path = req?.path || req?.originalUrl || '';
  if (CRITICAL_PATH_PREFIXES.some((p) => path.startsWith(p))) return SEVERITY.CRITICAL;
  if (HIGH_PATH_PREFIXES.some((p) => path.startsWith(p))) return SEVERITY.HIGH;
  return SEVERITY.MEDIUM;
}
