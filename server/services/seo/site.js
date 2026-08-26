/**
 * Goldemy — ثابت‌های پایه‌ی سایت.
 *
 * ⚠️ چرا ماژولِ جدا و نه داخلِ `seo.js`: صفحه‌های سرور-رندر به `SITE_URL` نیاز
 * دارند و `seo.js` هم برای ساختنِ `PAGES` به آن‌ها. یعنی حلقه‌ی import — و
 * حلقه در ESM بی‌صدا نمی‌شکند، با «Cannot access X before initialization»
 * می‌شکند، آن هم فقط وقتی ترتیبِ بارگذاری عوض شود.
 *
 * یک ماژولِ برگ که هیچ‌چیز import نمی‌کند، حلقه را غیرممکن می‌کند.
 */

export const SITE_URL = 'https://goldemy.org';
export const SITE_NAME = 'گلدِمی';
