/**
 * Goldemy — شناسه‌ی همبستگیِ سمتِ کلاینت
 *
 * یک شناسه‌ی ثابت برای طول همین نشستِ مرورگر (sessionStorage — با بستنِ تب پاک
 * می‌شود، عمداً؛ ردیابیِ درازمدت هدف نیست). همین شناسه در هدرِ درخواست‌های مهم
 * فرستاده می‌شود تا با شناسه‌ای که سرور برای همان درخواست می‌سازد یکی بماند
 * (server/middleware/correlationId.js آن را عیناً می‌پذیرد اگر معتبر باشد).
 */

const KEY = 'goldemy_correlation_id';

function generate(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function getCorrelationId(): string {
  try {
    let id = sessionStorage.getItem(KEY);
    if (!id) {
      id = generate();
      sessionStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    // sessionStorage در برخی حالت‌های خصوصی/امنیتیِ مرورگر ممکن است در دسترس نباشد.
    return generate();
  }
}
