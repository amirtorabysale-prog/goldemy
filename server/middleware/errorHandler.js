export function errorHandler(err, req, res, next) {
  // لاگ کردن خطا برای دیباگ در سرور
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  // تابع کمکی برای ارسال پاسخ یکپارچه (استانداردسازی)
  const sendError = (status, message) => {
    return res.status(status).json({ success: false, error: message });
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

  // پیام خام خطا (اغلب انگلیسی و برای کاربر نامفهوم) فقط در حالت توسعه نمایش داده
  // می‌شود. پیش‌فرض امن است — اگر NODE_ENV روی هاست تنظیم نشده باشد (مثلاً فراموش
  // شدنِ متغیر NODE_ENV=production روی Railway)، باز هم چیزی به کاربر لو نمی‌رود.
  const message = process.env.NODE_ENV === 'development'
    ? err.message || 'خطای سیستم'
    : 'خطای داخلی سرور. لطفاً دقایقی دیگر دوباره تلاش کنید.';

  return sendError(statusCode, message);
}