/**
 * Goldemy — آواتارهای انتخابی
 *
 * تصویرها در فرانت‌اند به‌صورت SVG درون‌خطی کشیده می‌شوند، نه فایل تصویری. سه
 * دلیل: سیاست امنیتی صفحه بارگذاری از دامنه‌ی بیرونی را می‌بندد، حجم صفر اضافه
 * می‌کنند، و در هر اندازه‌ای تیز می‌مانند.
 *
 * اینجا فقط «فهرست معتبرها» و «شرط باز شدن» است — سرور باید بداند کاربر حق
 * انتخاب کدام‌ها را دارد، وگرنه هرکسی می‌تواند با یک درخواست دستی، آواتار
 * سطح هشت را بردارد.
 */

/**
 * هر آواتار با سطحی که در آن باز می‌شود.
 * چهارتای اول از ابتدا در دسترس‌اند تا کاربر تازه هم انتخاب داشته باشد؛ بقیه
 * پاداشِ سطح‌اند — همان چیزی که به عدد سطح معنا می‌دهد.
 */
export const AVATARS = [
  { id: 'ingot',   label: 'شمش',        minLevel: 1 },
  { id: 'coin',    label: 'سکه',        minLevel: 1 },
  { id: 'candle',  label: 'کندل',       minLevel: 1 },
  { id: 'chart',   label: 'نمودار',     minLevel: 1 },
  { id: 'scales',  label: 'ترازو',      minLevel: 2 },
  { id: 'shield',  label: 'سپر',        minLevel: 3 },
  { id: 'target',  label: 'هدف',        minLevel: 4 },
  { id: 'owl',     label: 'جغد',        minLevel: 5 },
  { id: 'bull',    label: 'گاو',        minLevel: 6 },
  { id: 'bear',    label: 'خرس',        minLevel: 7 },
  { id: 'diamond', label: 'الماس',      minLevel: 8 },
  { id: 'crown',   label: 'تاج',        minLevel: 8 },
];

const BY_ID = new Map(AVATARS.map((a) => [a.id, a]));

/** آواتار پیش‌فرضِ کاربری که هنوز انتخاب نکرده. */
export const DEFAULT_AVATAR = 'ingot';

export function isValidAvatar(id) {
  return typeof id === 'string' && BY_ID.has(id);
}

/** آیا این کاربر با این سطح، حق انتخاب این آواتار را دارد؟ */
export function isAvatarUnlocked(id, level) {
  const avatar = BY_ID.get(id);
  if (!avatar) return false;
  return Number(level) >= avatar.minLevel;
}

/** فهرست آواتارها همراه با وضعیت قفلشان برای این سطح. */
export function avatarsForLevel(level) {
  return AVATARS.map((a) => ({ ...a, unlocked: Number(level) >= a.minLevel }));
}
