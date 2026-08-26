/**
 * Goldemy — تماسِ خام با Bot API تلگرام
 *
 * تنها جایی که TELEGRAM_BOT_TOKEN استفاده می‌شود. لایه‌های بالاتر
 * (adminNotify.js) قالبِ پیام را می‌سازند و این‌جا فقط فرستاده می‌شود.
 *
 * ⚠️ این باتِ *اعلانِ داخلی* است — همان که تا امروز حادثه‌های بحرانی را
 * می‌فرستاد. باتِ انتشارِ کانال‌های عمومی جداست و توکنش فقط در n8n زندگی
 * می‌کند (docs/MARKETING_AUTOMATION.md).
 */

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const CHAT_ID = process.env.TELEGRAM_ALERT_CHAT_ID || '';
const API = 'https://api.telegram.org';

export function telegramBotEnabled() {
  return Boolean(BOT_TOKEN && CHAT_ID);
}

/** خطای شبکه‌ی تلگرام هیچ‌وقت به بالا پرت نمی‌شود — اعلان نباید مسیرِ اصلی را بشکند. */
async function call(method, payload) {
  if (!BOT_TOKEN) return { ok: false, error: 'not-configured' };
  try {
    const res = await fetch(`${API}/bot${BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      console.error(`[telegram] ${method} ناموفق`, res.status, data?.description || '');
      return { ok: false, error: data?.description || `HTTP ${res.status}` };
    }
    return { ok: true, result: data.result };
  } catch (err) {
    console.error(`[telegram] ${method} ناموفق`, err?.message);
    return { ok: false, error: err?.message };
  }
}

export async function sendTelegramMessage({ text, buttons, chatId = CHAT_ID }) {
  if (!chatId) return { ok: false, error: 'not-configured' };
  return call('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(buttons?.length
      ? { reply_markup: { inline_keyboard: buttons.map((row) => row.map((b) => ({ text: b.text, callback_data: b.callbackData }))) } }
      : {}),
  });
}

/**
 * پاسخ به فشردنِ دکمه — تلگرام تا این نیاید، ساعتِ چرخانِ روی دکمه را نگه می‌دارد.
 * ⚠️ باید ظرفِ چند ثانیه بعد از callback_query فرستاده شود.
 */
export async function answerCallbackQuery(callbackQueryId, text) {
  return call('answerCallbackQuery', { callback_query_id: callbackQueryId, text: text || undefined });
}

/** متنِ پیامِ قبلی را عوض می‌کند تا دکمه‌های مصرف‌شده دیگر قابلِ فشردن نباشند. */
export async function editMessageText({ chatId, messageId, text }) {
  return call('editMessageText', {
    chat_id: chatId, message_id: messageId, text, parse_mode: 'HTML', disable_web_page_preview: true,
  });
}

/**
 * وب‌هوک را روی آدرسِ گلدمی می‌نشاند. با secret_token، تلگرام هدرِ
 * X-Telegram-Bot-Api-Secret-Token را می‌فرستد و ما هویتِ درخواست را می‌سنجیم.
 */
export async function setTelegramWebhook(url, secret) {
  return call('setWebhook', {
    url,
    secret_token: secret,
    // ⚠️ `message` هم لازم است، وگرنه تلگرام دستورهای متنی را اصلاً تحویل
    // نمی‌دهد و `/status` بی‌صدا بی‌جواب می‌ماند — بدون هیچ خطایی، چون از
    // دیدِ ما اصلاً درخواستی نیامده. هر بار که این فهرست عوض شود باید
    // setup-webhook دوباره اجرا شود.
    allowed_updates: ['callback_query', 'message'],
    drop_pending_updates: true,
  });
}

/** منوی دستورها در خودِ تلگرام (دکمه‌ی «/» کنارِ کادرِ نوشتن). */
export async function setTelegramCommands(commands) {
  return call('setMyCommands', {
    commands: commands.map((c) => ({ command: c.name, description: c.about })),
  });
}

export async function getTelegramWebhookInfo() {
  return call('getWebhookInfo', {});
}
