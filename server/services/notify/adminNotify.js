/**
 * Goldemy — اعلانِ ادمین در تلگرام
 *
 * یک درِ خروجی برای *همه‌ی* چیزهایی که ادمین باید بداند: حادثه‌ی بحرانی، گزارشِ
 * مشکلِ کاربر، محتوای منتظرِ تأیید، شکستِ اتوماسیون.
 *
 * ⚠️ چرا یک لایه و نه صدا زدنِ مستقیمِ sendTelegramAlert از همه‌جا: تا امروز فقط
 * حادثه‌های بحرانی پیام می‌دادند و بقیه‌ی چیزها (گزارشِ مشکل، پیش‌نویسِ منتظرِ
 * تأیید، شکستِ برنامه‌ریز) بی‌صدا در دیتابیس می‌نشستند. هر کدام هم اگر جدا وصل
 * می‌شد، قالبِ خودش و سقفِ نرخِ خودش را می‌ساخت.
 *
 * ⚠️ نبودِ پیکربندی هیچ‌چیز را نمی‌شکند: اگر توکن یا chat id نباشد، بی‌صدا رد
 * می‌شود. یک اعلانِ ازکارافتاده نباید مسیرِ اصلی را زمین بزند — هر تماس در
 * try/catch است و هیچ‌وقت throw نمی‌کند.
 */

import { sendTelegramMessage, telegramBotEnabled } from './telegramBot.js';

/** اولویت‌ها فقط روی *شکلِ* پیام اثر دارند، نه بر اینکه فرستاده شود یا نه. */
const MARK = {
  critical: '🚨',
  warning: '⚠️',
  info: 'ℹ️',
  success: '✅',
};

export function adminNotifyEnabled() {
  return telegramBotEnabled();
}

/**
 * @param {object} p
 * @param {'critical'|'warning'|'info'|'success'} p.level
 * @param {string} p.title یک خطِ کوتاه — همان چیزی که در نوتیفیکیشنِ گوشی دیده می‌شود
 * @param {Array<[string, string|number|null|undefined]>} [p.fields] برچسب و مقدار
 * @param {string} [p.body] متنِ آزاد، بعد از فیلدها
 * @param {Array<Array<{text: string, callbackData: string}>>} [p.buttons] دکمه‌های شیشه‌ای
 */
export async function notifyAdmin({ level = 'info', title, fields = [], body, buttons }) {
  if (!adminNotifyEnabled()) return { skipped: 'not-configured' };

  const lines = [`${MARK[level] ?? MARK.info} <b>${escapeHtml(title)}</b>`];
  for (const [label, value] of fields) {
    if (value == null || value === '') continue;
    lines.push(`${escapeHtml(label)}: <code>${escapeHtml(String(value))}</code>`);
  }
  if (body) lines.push('', escapeHtml(body));

  return sendTelegramMessage({ text: lines.join('\n'), buttons });
}

/** تلگرام در حالتِ HTML فقط همین سه‌تا را می‌خواهد. */
export function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
