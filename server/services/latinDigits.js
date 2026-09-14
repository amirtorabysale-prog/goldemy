/**
 * Goldemy — ارقامِ لاتین در هر متنی که به کاربر می‌رسد
 *
 * CLAUDE.md: «همه ارقام لاتین. هیچ رقم فارسی در هیچ کجای محصول.» رشته‌های ثابتِ
 * سرور مستقیم لاتین نوشته شده‌اند، ولی متنِ **دیتابیس** را نمی‌شود همین‌طور
 * عوض کرد:
 *
 * ⚠️ بانکِ سؤال و تمرین‌های `seedCurriculum` با **متنِ خودشان** کلید خورده‌اند
 * («قبلاً کاشته شده؟» = سؤالی با همین متن هست؟). اگر «۱ به ۲» در کد به «1 به 2»
 * عوض شود، بوتِ بعدیِ تولید سؤالِ تکراری می‌سازد و به درس وصل می‌کند. ادمین هم
 * هر رقمی بخواهد در پنل تایپ می‌کند.
 *
 * پس تبدیل هنگامِ **خروج** انجام می‌شود، روی پاسخِ JSON ِ مسیرهای کاربر
 * (`latinDigitsJson` در index.js). پنل ادمین عمداً بیرون است: آن‌جا متنِ خامِ
 * دیتابیس برای ویرایش لازم است.
 */

const map = (s) => s
  .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
  .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  // جداکننده‌ی هزارگان و ممیزِ عربی — «۴٬۷۲۵٬۰۰۰» باید «4,725,000» شود، نه «4٬725٬000».
  .replace(/(\d)٬(?=\d)/g, '$1,')
  .replace(/(\d)٫(?=\d)/g, '$1.');

const HAS = /[۰-۹٠-٩]/;

/** هر رشته‌ی داخلِ مقدار (عمقی) لاتین می‌شود؛ بقیه دست نمی‌خورد. */
export function toLatinDigits(value, depth = 0) {
  if (typeof value === 'string') return HAS.test(value) ? map(value) : value;
  if (depth > 40 || value == null || typeof value !== 'object') return value;
  if (value instanceof Date) return value;
  if (Array.isArray(value)) {
    let changed = false;
    const out = value.map((v) => { const n = toLatinDigits(v, depth + 1); if (n !== v) changed = true; return n; });
    return changed ? out : value;
  }
  let changed = false;
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    const n = toLatinDigits(v, depth + 1);
    if (n !== v) changed = true;
    out[k] = n;
  }
  return changed ? out : value;
}

/** میدل‌ور: `res.json` ِ این روتر خروجیِ لاتین می‌دهد. */
export function latinDigitsJson(req, res, next) {
  const json = res.json.bind(res);
  res.json = (body) => json(toLatinDigits(body));
  next();
}
