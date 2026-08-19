/**
 * Goldemy — مرکز بازاریابی هوشمند: ردیابیِ لینک‌ها (UTM)
 *
 * تابعِ خالص و بدونِ I/O — قابل‌تست بدون دیتابیس.
 */

const BASE_ORIGIN = 'https://goldemy.org';

/**
 * لینکِ ردیابی‌شده‌ی گلدمی می‌سازد. basePath باید با «/» شروع شود (مثلاً «/pricing»).
 * campaign و channelSlug به‌عنوانِ utm_campaign و utm_content ثبت می‌شوند تا هر
 * کانال/محتوا جدا قابل‌تفکیک باشد.
 */
export function buildTrackedLink(basePath, { channelSlug, contentId, campaign } = {}) {
  const path = basePath && basePath.startsWith('/') ? basePath : `/${basePath || ''}`;
  const url = new URL(path, BASE_ORIGIN);
  url.searchParams.set('utm_source', 'telegram');
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', campaign || channelSlug || 'goldemy');
  if (contentId) url.searchParams.set('utm_content', contentId);
  // لینکِ کامل برمی‌گردد — از داخلِ اپِ تلگرام باز می‌شود، پس مسیرِ نسبی بی‌معناست.
  return url.toString();
}
