/**
 * Goldemy — تماسِ خام با Bot API تلگرام
 *
 * تنها جایی که TELEGRAM_BOT_TOKEN استفاده می‌شود. لایه‌های بالاتر
 * (adminNotify.js) قالبِ پیام را می‌سازند و این‌جا فقط فرستاده می‌شود.
 *
 * ⚠️ این هم باتِ *اعلانِ داخلی* است و هم — از راهِ `publishToChannel` — مسیرِ
 * انتشار در کانال‌های عمومی. اگر باتِ کانال با باتِ اعلان فرق دارد،
 * `TELEGRAM_CHANNEL_BOT_TOKEN` را بگذار؛ وگرنه همین یکی هر دو کار را می‌کند و
 * باید ادمینِ کانال باشد.
 */

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const CHAT_ID = process.env.TELEGRAM_ALERT_CHAT_ID || '';
const API = 'https://api.telegram.org';

export function telegramBotEnabled() {
  return Boolean(BOT_TOKEN && CHAT_ID);
}

/** خطای شبکه‌ی تلگرام هیچ‌وقت به بالا پرت نمی‌شود — اعلان نباید مسیرِ اصلی را بشکند. */
async function call(method, payload, token = BOT_TOKEN) {
  if (!token) return { ok: false, error: 'not-configured' };
  try {
    const res = await fetch(`${API}/bot${token}/${method}`, {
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

/**
 * @param {Array<Array<string>>} [keyboard] کیبوردِ دائمیِ پایینِ چت. فقط وقتی
 *   داده می‌شود که بخواهیم *عوضش* کنیم — نبودنش یعنی «دست نزن»، نه «بردار».
 */
export async function sendTelegramMessage({ text, buttons, chatId = CHAT_ID, keyboard }) {
  if (!chatId) return { ok: false, error: 'not-configured' };

  // ⚠️ تلگرام فقط *یک* reply_markup می‌پذیرد: یا کیبوردِ دائمیِ پایینِ چت، یا
  // دکمه‌های شیشه‌ایِ زیرِ همین پیام. اگر هر دو داده شود، دومی اولی را بی‌صدا
  // می‌بلعد — پس انتخاب این‌جا صریح است، نه نتیجه‌ی ترتیبِ spread.
  const markup = keyboard
    ? {
        keyboard: keyboard.map((row) => row.map((t) => ({ text: t }))),
        resize_keyboard: true,
        is_persistent: true,
      }
    : (buttons?.length
      ? { inline_keyboard: buttons.map((row) => row.map((b) => ({ text: b.text, callback_data: b.callbackData }))) }
      : null);

  return call('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(markup ? { reply_markup: markup } : {}),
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
export async function editMessageText({ chatId, messageId, text, buttons }) {
  return call('editMessageText', {
    chat_id: chatId, message_id: messageId, text, parse_mode: 'HTML', disable_web_page_preview: true,
    // ⚠️ نبودِ این کلید یعنی «دکمه‌ها را دست نزن»، نه «پاکشان کن». برای منویی
    // که با هر ضربه عوض می‌شود، دکمه‌های قدیمی باید صریحاً برداشته شوند.
    reply_markup: { inline_keyboard: (buttons || []).map((row) => row.map((b) => ({ text: b.text, callback_data: b.callbackData }))) },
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

/**
 * انتشار در یک کانالِ عمومی.
 *
 * ⚠️ توکنِ کانال می‌تواند با توکنِ باتِ اعلانِ داخلی فرق کند
 * (`TELEGRAM_CHANNEL_BOT_TOKEN`)، چون باتی که تا امروز ادمینِ کانال‌ها بوده
 * ممکن است همان نباشد. اگر تنظیم نشده باشد، همان باتِ داخلی استفاده می‌شود —
 * که آن‌وقت باید ادمینِ کانال شود.
 *
 * ⚠️ سقفِ کپشنِ عکس در تلگرام ۱۰۲۴ نویسه است، ولی سقفِ پیامِ متنی ۴۰۹۶.
 * فراخوان مسئولِ رعایتِ آن است (marketing/telegramPublisher.js).
 *
 * @returns {Promise<{ok: boolean, result?: object, error?: string}>}
 */
export async function publishToChannel({ chatId, text, photoUrl }) {
  const token = process.env.TELEGRAM_CHANNEL_BOT_TOKEN || BOT_TOKEN;
  if (!token) return { ok: false, error: 'توکنِ باتِ تلگرام تنظیم نشده است.' };
  if (!chatId) return { ok: false, error: 'chat id کانال تنظیم نشده است.' };

  if (photoUrl) {
    return call('sendPhoto', {
      chat_id: chatId, photo: photoUrl, caption: text, parse_mode: 'HTML',
    }, token);
  }
  return call('sendMessage', {
    chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: false,
  }, token);
}

/**
 * ⚠️ پیامِ عکس‌دار «متن» ندارد، «کپشن» دارد — و `editMessageText` رویش با خطای
 * `there is no text in the message to edit` رد می‌شود. کارت‌های مارکتینگ
 * عکس دارند، پس بعد از هر اقدام باید از این راه به‌روز شوند.
 */
export async function editMessageCaption({ chatId, messageId, caption, buttons }) {
  return call('editMessageCaption', {
    chat_id: chatId, message_id: messageId, caption, parse_mode: 'HTML',
    reply_markup: { inline_keyboard: (buttons || []).map((row) => row.map((b) => ({ text: b.text, callback_data: b.callbackData }))) },
  });
}

/**
 * پیامی که تلگرام کادرِ پاسخ را برایش باز می‌کند.
 *
 * ⚠️ این جایگزینِ «نشستِ کاربر» است: شناسه‌ی چیزی که ویرایش می‌شود داخلِ متنِ
 * همین پیام است، و در پاسخ به‌صورت `reply_to_message` برمی‌گردد. یعنی سرور
 * هیچ حالتی نگه نمی‌دارد و ری‌استارت وسطِ ویرایش چیزی را خراب نمی‌کند.
 */
export async function sendForceReply({ chatId, text }) {
  return call('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    reply_markup: { force_reply: true, input_field_placeholder: 'همین‌جا بنویس…' },
  });
}

/**
 * عکس با کپشنِ **متنِ خام** — بدونِ parse_mode.
 *
 * ⚠️ برای کپشنی که قرار است کاربر کپی کند و جای دیگری (اینستاگرام) بگذارد.
 * با parse_mode، آنچه کپی می‌شود پر از `<b>` است.
 */
export async function sendChannelPhoto({ chatId, photoUrl, caption }) {
  return call('sendPhoto', { chat_id: chatId, photo: photoUrl, caption });
}

/**
 * عکس + کپشنِ HTML + دکمه — پیش‌نمایشِ همان چیزی که در کانال منتشر می‌شود.
 *
 * ⚠️ کپشنِ عکس سقفِ ۱۰۲۴ نویسه دارد (پیامِ متنی ۴۰۹۶). فراخوان مسئولِ کوتاه
 * نگه داشتنش است، وگرنه تلگرام کلِ ارسال را رد می‌کند.
 */
export async function sendPhotoCard({ chatId, photoUrl, caption, buttons }) {
  return call('sendPhoto', {
    chat_id: chatId,
    photo: photoUrl,
    caption,
    parse_mode: 'HTML',
    ...(buttons?.length
      ? { reply_markup: { inline_keyboard: buttons.map((row) => row.map((b) => ({ text: b.text, callback_data: b.callbackData }))) } }
      : {}),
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
