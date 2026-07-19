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
  
  // در محیط واقعی (Production) خطاهای داخلی را به کاربر نشان نمی‌دهیم تا امنیت حفظ شود
  const message = process.env.NODE_ENV === 'production'
    ? 'خطای داخلی سرور. لطفاً دقایقی دیگر دوباره تلاش کنید.'
    : err.message || 'خطای سیستم';

  return sendError(statusCode, message);
}