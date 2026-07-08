export function errorHandler(err, req, res, next) {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'فرمت JSON درخواست نامعتبر است.' });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'این اطلاعات قبلاً ثبت شده است.' });
  }

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production'
    ? 'خطای سرور. لطفاً دوباره تلاش کنید.'
    : err.message;

  res.status(statusCode).json({ error: message });
}