/**
 * ثبتِ وب‌هوکِ باتِ اعلانِ داخلی روی گلدمی.
 *
 * یک بار اجرا می‌شود (و هر بار که دامنه یا secret عوض شد):
 *   TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... \
 *   PUBLIC_URL=https://goldemy.org node scripts/telegram/setup-webhook.mjs
 *
 * بدونِ این، دکمه‌های «تأیید / رد» زیرِ پیام‌ها ظاهر می‌شوند ولی فشردنشان هیچ
 * کاری نمی‌کند — تلگرام نمی‌داند نتیجه را کجا بفرستد.
 */
import { setTelegramWebhook, getTelegramWebhookInfo, setTelegramCommands } from '../../server/services/notify/telegramBot.js';
import { COMMANDS } from '../../server/services/notify/telegramCommands.js';

const base = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

if (!process.env.TELEGRAM_BOT_TOKEN) throw new Error('TELEGRAM_BOT_TOKEN لازم است.');
if (!base) throw new Error('PUBLIC_URL لازم است (مثلاً https://goldemy.org).');
if (!secret || secret.length < 16) throw new Error('TELEGRAM_WEBHOOK_SECRET لازم است و باید حداقل ۱۶ کاراکتر باشد.');

const url = `${base}/api/internal/telegram/webhook`;
const set = await setTelegramWebhook(url, secret);
console.log(set.ok ? `✅ وب‌هوک روی ${url} نشست.` : `❌ ناموفق: ${set.error}`);

// منوی «/» کنارِ کادرِ نوشتن — بدونِ این، دستورها کار می‌کنند ولی کسی
// نمی‌داند چه دستورهایی هست.
const menu = await setTelegramCommands(COMMANDS);
console.log(menu.ok ? `✅ منویِ ${COMMANDS.length} دستور ثبت شد.` : `⚠️ منو ثبت نشد: ${menu.error}`);

const info = await getTelegramWebhookInfo();
if (info.ok) {
  console.log('وضعیت:', JSON.stringify({
    url: info.result.url,
    pending: info.result.pending_update_count,
    lastError: info.result.last_error_message || null,
  }, null, 1));
}
