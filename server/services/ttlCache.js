/**
 * Goldemy — کشِ کوتاه‌مدتِ درون‌حافظه‌ای
 *
 * فقط برای داده‌ای که *برای همه‌ی کاربران یکسان* است و کند تغییر می‌کند —
 * مثل فهرست دوره‌ها و درس‌ها. پیشرفتِ خودِ کاربر هیچ‌وقت این‌جا نمی‌آید.
 *
 * چرا لازم شد: در تست بار، `/api/education/path` که هر کاربر هنگام باز کردن
 * سایت صدا می‌زند، p50 حدود ۱۰ ثانیه شد. آن کوئری برای هر ۵۰۰ کاربر دقیقاً یک
 * چیز را از دیتابیس می‌گرفت — یعنی ۵۰۰ بار همان کارِ سنگین.
 *
 * ⚠️ درخواست‌های هم‌زمان روی یک کلید، *یک* بار کار را انجام می‌دهند: خودِ
 * Promise کش می‌شود، نه نتیجه‌اش. بدون این، لحظه‌ی منقضی شدنِ کش با ۵۰۰ کاربرِ
 * منتظر، همان هجومی می‌شود که می‌خواستیم جلویش را بگیریم.
 */

const entries = new Map();

export function cached(key, ttlMs, producer) {
  const hit = entries.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.promise;

  const promise = Promise.resolve()
    .then(producer)
    .catch((err) => {
      // نتیجه‌ی شکست‌خورده نباید تا پایان TTL بماند و همه را با خودش ببرد.
      entries.delete(key);
      throw err;
    });

  entries.set(key, { promise, expiresAt: Date.now() + ttlMs });
  return promise;
}

/** برای وقتی که خودِ داده عوض شده (مثلاً ادمین درسی را منتشر کرده). */
export function invalidate(prefix = '') {
  for (const key of entries.keys()) {
    if (!prefix || key.startsWith(prefix)) entries.delete(key);
  }
}

export function cacheSize() {
  return entries.size;
}
