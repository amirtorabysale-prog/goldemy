/**
 * Goldemy — اعلانِ تلگرامیِ حوادثِ بحرانی
 *
 * ⚠️ این یک ربات تلگرام است — کاملاً جدا از SUPPORT_TELEGRAM_USERNAME (که فقط
 * یک آیدیِ نمایشی برای کاربر است، نه یک بات). فقط وقتی هر دو متغیر تنظیم شده
 * باشند فعال می‌شود؛ در غیر این صورت بی‌صدا هیچ کاری نمی‌کند — نبودِ پیکربندی
 * نباید چیزی را بشکند.
 * ⚠️ توکن و chat id هرگز به فرانت‌اند فرستاده نمی‌شوند و فقط این‌جا، سمت سرور،
 * استفاده می‌شوند.
 * ⚠️ فقط برای CRITICAL و فقط برای *اولین* بار دیدنِ یک حادثه صدا زده می‌شود
 * (server/services/incidents.js) — وگرنه یک خطای تکرارشونده هر بار پیام تلگرام
 * می‌ساخت و کانال را بی‌فایده می‌کرد.
 */

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const CHAT_ID = process.env.TELEGRAM_ALERT_CHAT_ID || '';

export function telegramAlertsEnabled() {
  return Boolean(BOT_TOKEN && CHAT_ID);
}

export async function sendTelegramAlert(text) {
  if (!telegramAlertsEnabled()) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT_ID, text }),
    });
    if (!res.ok) {
      console.error('[telegram-alert] ارسال ناموفق', res.status, await res.text().catch(() => ''));
    }
  } catch (err) {
    // هشدارِ ازکارافتاده نباید خودش یک خطای تازه بسازد.
    console.error('[telegram-alert] ارسال ناموفق', err?.message);
  }
}
