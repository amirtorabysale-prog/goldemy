import { classifyServerError } from '../services/severity.js';
import { reportSystemFailure } from '../services/incidentReporter.js';

export function errorHandler(err, req, res, next) {
  // لاگ کردن خطا برای دیباگ در سرور
  console.error(`[ERROR] ${req.method} ${req.path} (${req.correlationId || '—'}):`, err.message);

  // تابع کمکی برای ارسال پاسخ یکپارچه (استانداردسازی)
  // correlationId همیشه در پاسخ می‌آید — حتی خطاهای ۴xx — تا کاربر بتواند
  // همین کد را در گزارش مشکل بدهد و پشتیبانی مستقیم به همین درخواست برسد.
  const sendError = (status, message) => {
    return res.status(status).json({ success: false, error: message, correlationId: req.correlationId || null });
  };

  // ۱. خطای فرمت بدنه درخواست (JSON نامعتبر)
  if (err.type === 'entity.parse.failed') {
    return sendError(400, 'فرمت JSON درخواست نامعتبر است.');
  }

  // ۲. خطای دیتابیس Prisma (مثلاً ثبت‌نام با شماره تکراری)
  if (err.code === 'P2002') {
    return sendError(409, 'این اطلاعات قبلاً در سیستم ثبت شده است (تکراری).');
  }

  // ۳. خطاهای عمومی و مدیریت‌نشده
  const statusCode = err.statusCode || 500;

  // پیام خام خطا (اغلب انگلیسی و برای کاربر نامفهوم، و گاهی حاویِ جزئیاتِ
  // داخلیِ Prisma/مسیرِ سرور) فقط در حالت توسعه نمایش داده می‌شود. پیش‌فرض امن
  // است — اگر NODE_ENV روی هاست تنظیم نشده باشد (مثلاً فراموش شدنِ متغیر
  // NODE_ENV=production روی Railway)، باز هم چیزی به کاربر لو نمی‌رود.
  const message = process.env.NODE_ENV === 'development'
    ? err.message || 'خطای سیستم'
    : 'مشکلی سمتِ سرورِ ما پیش آمد، نه از کارِ تو. چند دقیقه بعد دوباره امتحان کن.';

  // 🎯 fire-and-forget — گزارش‌دهی به Sentry/Incident هرگز نباید پاسخِ کاربر را
  // کند کند یا بشکند. فقط خطاهای واقعیِ سرور (۵xx) گزارش می‌شوند؛ خطای
  // اعتبارسنجیِ کاربر (۴xx) حادثه‌ی سیستمی نیست.
  if (statusCode >= 500) {
    reportSystemFailure(err, {
      severity: classifyServerError(err, req),
      route: req.path,
      userId: req.user?.userId,
      correlationId: req.correlationId,
    });
  }

  return sendError(statusCode, message);
}