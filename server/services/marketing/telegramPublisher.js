/**
 * Goldemy — مرکز بازاریابی هوشمند: انتشارِ مستقیم در تلگرام
 *
 * جایگزینِ `n8nClient.js`. تا امروز کلِ مسیرِ انتشار از یک نمونه‌ی n8n رد
 * می‌شد؛ دلیلِ اصلی‌اش این بود که توکنِ باتِ تلگرام از کدِ گلدمی بیرون بماند
 * (docs/MARKETING_AUTOMATION.md). ولی گلدمی حالا خودش `TELEGRAM_BOT_TOKEN`
 * دارد و مستقیم با Telegram API حرف می‌زند — پس آن دلیل از بین رفت و n8n فقط
 * یک سرویسِ اضافه بود که باید هاست می‌شد و خطاهایش در جای دومی دنبال می‌شد.
 *
 * ⚠️ تفاوتِ مهم با n8n: نتیجه **همین‌جا** معلوم می‌شود. پیش از این، وضعیت
 * PUBLISHING می‌ماند تا callbackِ n8n برسد و اگر نمی‌رسید، sweep بعد از مدتی
 * FAILEDش می‌کرد. حالا `publishContent` وضعیتِ نهایی را برمی‌گرداند و هیچ
 * حالتِ معلقی نمی‌ماند.
 */

import { publishToChannel } from '../notify/telegramBot.js';
import prisma from '../../config/db.js';
import { buildTelegramMessage } from './telegramFormat.js';
import { buildTrackedLink } from './utm.js';
import { cardUrl } from '../../routes/marketingCard.js';

/**
 * ⚠️ تلگرام دو سقفِ متفاوت دارد: کپشنِ عکس ۱۰۲۴ نویسه، پیامِ متنی ۴۰۹۶. اگر
 * رعایت نشوند ارسال با خطا رد می‌شود — نه اینکه بریده منتشر شود.
 */
export const CAPTION_MAX = 1024;
export const MESSAGE_MAX = 4096;

/**
 * امضای ثابتِ پایینِ پست.
 *
 * ⚠️ **همیشه آخرین چیز است، حتی وقتی متن بریده می‌شود.** اگر پیش از برش اضافه
 * شود، بلندترین پست‌ها بی‌امضا منتشر می‌شوند — دقیقاً همان‌هایی که بیشتر دیده
 * می‌شوند.
 *
 * ⚠️ متنِ امضا را ادمین می‌نویسد و escape *نمی‌شود*: لینک با تگِ `<a>` نوشته
 * می‌شود و اگر escape شود، به‌جای لینک یک مشت تگِ خام دیده می‌شود. این متن از
 * چتِ ادمین می‌آید، نه از کاربر.
 */
export function withFooter(text, settings, limit) {
  if (!settings?.footerEnabled || !settings.footerText) return text;

  const footer = `\n\n${String(settings.footerText).trim()}`;
  const room = limit - footer.length;
  const head = text.length <= room ? text : safeTruncate(text, room);
  return head + footer;
}

/** متنِ آماده‌ی ارسال برای یک محتوا — خالص، بدونِ I/O، پس قابلِ تست. */
export function buildChannelMessage(content, channel, settings = null) {
  const ctaUrl = channel.goldemyLinkPath
    ? buildTrackedLink(channel.goldemyLinkPath, {
        channelSlug: channel.slug,
        contentId: content.id,
        campaign: content.utmCampaign,
      })
    : null;

  const text = buildTelegramMessage({
    title: content.title, body: content.body, hook: content.hook, cta: content.cta, ctaUrl,
  });

  const limit = content.mediaUrl ? CAPTION_MAX : MESSAGE_MAX;
  // ⚠️ بریدن در وسطِ یک تگِ HTML، ارسال را با خطای entity parsing رد می‌کند.
  // پس تا آخرین «>» پیش از سقف عقب می‌رویم — یک پستِ کمی کوتاه‌تر، بهتر از
  // پستی است که اصلاً منتشر نمی‌شود.
  const trimmed = text.length <= limit ? text : safeTruncate(text, limit);
  return withFooter(trimmed, settings, limit);
}

function safeTruncate(text, limit) {
  const cut = text.slice(0, limit - 1);
  const lastOpen = cut.lastIndexOf('<');
  const lastClose = cut.lastIndexOf('>');
  return (lastOpen > lastClose ? cut.slice(0, lastOpen) : cut).trimEnd() + '…';
}

/**
 * یک محتوا را در کانالش منتشر می‌کند.
 *
 * @returns {Promise<{ok: true, messageId: string} | {ok: false, error: string}>}
 *   هیچ‌وقت throw نمی‌کند — تصمیمِ «حالا وضعیت را چه بگذاریم» مالِ scheduler است.
 */
export async function publishContent(content, channel) {
  // ⚠️ `mediaUrl`ِ دستیِ ادمین اولویت دارد. اگر نگذاشته باشد، کارتِ خودکار
  // می‌آید — ولی فقط وقتی PUBLIC_URL تنظیم است، چون تلگرام باید خودش آن آدرس
  // را باز کند و آدرسِ نسبی برایش بی‌معناست.
  const photoUrl = content.mediaUrl || cardUrl(content.id);
  const settings = await prisma.marketingSetting.findUnique({ where: { id: 'global' } });

  const res = await publishToChannel({
    chatId: channel.telegramChatId,
    text: buildChannelMessage({ ...content, mediaUrl: photoUrl }, channel, settings),
    photoUrl,
  });

  if (!res.ok) return { ok: false, error: res.error || 'خطای نامشخصِ تلگرام' };
  return { ok: true, messageId: String(res.result?.message_id ?? '') };
}

/** پیامِ تستِ اتصال — بدونِ ساختنِ ردیفِ MarketingContent. */
export async function publishTestMessage(channel) {
  const res = await publishToChannel({
    chatId: channel.telegramChatId,
    text: 'اتصال Goldemy به این کانال با موفقیت برقرار شد ✅',
  });
  return res.ok ? { ok: true } : { ok: false, error: res.error || 'خطای نامشخصِ تلگرام' };
}
