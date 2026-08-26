/**
 * Goldemy — نشانی‌های رسمی، در یک جا
 *
 * ⚠️ چرا یک فایلِ جدا برای چهار رشته: `@goldemy` یک بار به‌عنوانِ *مثالِ*
 * امضا در متنِ راهنمای بات نوشته شد، ادمین همان را کپی کرد، و از آن به بعد
 * پایِ هر پستِ کانال یک آیدیِ متعلق به شخصِ دیگری امضا می‌شد. یک رشته‌ی
 * هاردکد در یک متنِ راهنما، به یک تبلیغِ رایگان برای یک غریبه تبدیل شد.
 *
 * هر جا نشانی‌ای از گلدمی نوشته می‌شود — کارت، امضای پست، کپشنِ اینستاگرام،
 * متنِ راهنما — باید از اینجا بیاید.
 */

export const SITE_ORIGIN = 'https://goldemy.org';

/** بدونِ پروتکل — چیزی که روی کارت و در کپشن *نوشته* می‌شود. */
export const SITE_LABEL = 'goldemy.org';

/** ⚠️ `@goldemy` مالِ ما **نیست**. آیدیِ کانالِ گلدمی این است. */
export const TELEGRAM_CHANNEL = '@goldemy_org';

export const TELEGRAM_CHANNEL_URL = 'https://t.me/goldemy_org';

/**
 * امضای پیشنهادیِ پایینِ پست‌ها.
 *
 * ⚠️ HTML است و escape نمی‌شود (telegramPublisher.js → withFooter): تلگرام
 * تگِ `<a>` را لینک می‌کند، و اگر escape شود ادمین یک مشت تگِ خام می‌بیند.
 */
export const DEFAULT_FOOTER = `🌐 <a href="${SITE_ORIGIN}">${SITE_LABEL}</a> | 📣 <a href="${TELEGRAM_CHANNEL_URL}">${TELEGRAM_CHANNEL}</a>`;
