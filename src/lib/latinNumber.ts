// ⚠️ ارقامِ فارسی و عربی از کدِ یونیکد ساخته می‌شوند نه خودِ نویسه — تستِ
// `latinDigitsInUi` هر رقمِ فارسیِ لفظی در src را رقمِ رابط حساب می‌کند.
const PERSIAN_ZERO = 0x06f0;
const ARABIC_ZERO = 0x0660;
const ch = (code: number) => String.fromCharCode(code);
const PERSIAN_DIGIT = new RegExp(`[${ch(PERSIAN_ZERO)}-${ch(PERSIAN_ZERO + 9)}]`, 'g');
const ARABIC_DIGIT = new RegExp(`[${ch(ARABIC_ZERO)}-${ch(ARABIC_ZERO + 9)}]`, 'g');
const DECIMAL_SEP = new RegExp(ch(0x066b), 'g');
const GROUP_SEP = new RegExp(`[,${ch(0x060c)}${ch(0x066c)}]`, 'g');

/**
 * متنِ تایپ‌شده در ورودیِ عددی → رقمِ لاتین.
 * رقمِ فارسی/عربی لاتین می‌شود، ممیزِ فارسی (U+066B) نقطه، جداکننده‌ی هزارگان
 * حذف، و هر نویسه‌ی دیگر دور ریخته می‌شود. فقط یک نقطه و یک منفیِ ابتدایی می‌ماند.
 */
export function toLatinNumber(raw: string): string {
  const latin = raw
    .replace(PERSIAN_DIGIT, (d) => String(d.charCodeAt(0) - PERSIAN_ZERO))
    .replace(ARABIC_DIGIT, (d) => String(d.charCodeAt(0) - ARABIC_ZERO))
    .replace(DECIMAL_SEP, '.')
    .replace(GROUP_SEP, '');
  const negative = latin.trimStart().startsWith('-');
  const [whole, ...rest] = latin.replace(/[^\d.]/g, '').split('.');
  const body = rest.length ? `${whole}.${rest.join('')}` : whole;
  return negative ? `-${body}` : body;
}
