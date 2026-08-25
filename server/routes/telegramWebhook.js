/**
 * Goldemy — وب‌هوکِ باتِ اعلانِ داخلی
 *
 * ⚠️ عمداً بیرون از authMiddleware است: این تماسِ خودِ تلگرام است، نه یک ادمینِ
 * واردشده. هویتش با هدرِ X-Telegram-Bot-Api-Secret-Token تأیید می‌شود که تلگرام
 * فقط وقتی می‌فرستد که خودمان هنگامِ setWebhook همان secret را داده باشیم.
 *
 * ⚠️ فقط از chatِ ادمین (TELEGRAM_ALERT_CHAT_ID) دستور می‌گیرد. کسی که آدرسِ
 * وب‌هوک و secret را هم بداند، باز نمی‌تواند محتوایی را تأیید کند مگر اینکه
 * از همان چت بفرستد.
 *
 * ⚠️ همیشه ۲۰۰ برمی‌گرداند حتی وقتی کاری نکرده: پاسخِ غیر۲۰۰ باعث می‌شود
 * تلگرام همان آپدیت را بارها بفرستد.
 */

import express from 'express';
import prisma from '../config/db.js';
import { answerCallbackQuery, editMessageText } from '../services/notify/telegramBot.js';
import { APPROVE_PREFIX, REJECT_PREFIX, decisionSummary } from '../services/marketing/approvalNotice.js';
import { nextTehranClockTime } from '../services/marketing/tehranTime.js';

const ADMIN_CHAT_ID = process.env.TELEGRAM_ALERT_CHAT_ID || '';

function nextScheduledAt(preferredTimes) {
  const times = Array.isArray(preferredTimes) && preferredTimes.length ? preferredTimes : ['09:00'];
  // نزدیک‌ترین ساعتِ ترجیحیِ آینده، نه همیشه اولی — اگر ادمین شب تأیید کند،
  // پستش نباید تا فردا ظهر بخوابد وقتی ساعتِ ۲۰:۳۰ هنوز نرسیده.
  const candidates = times.map((t) => nextTehranClockTime(t));
  return candidates.reduce((a, b) => (a.getTime() <= b.getTime() ? a : b));
}

export default function createTelegramWebhookRoutes() {
  const router = express.Router();

  router.post('/webhook', async (req, res) => {
    const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
    const got = req.headers['x-telegram-bot-api-secret-token'];
    if (!expected || got !== expected) return res.status(401).json({ ok: false });

    const query = req.body?.callback_query;
    if (!query) return res.json({ ok: true });

    const fromChat = String(query.message?.chat?.id ?? '');
    if (!ADMIN_CHAT_ID || fromChat !== String(ADMIN_CHAT_ID)) {
      await answerCallbackQuery(query.id, 'اجازه‌ی این کار را نداری.');
      return res.json({ ok: true });
    }

    const data = String(query.data || '');
    const approve = data.startsWith(APPROVE_PREFIX);
    const reject = data.startsWith(REJECT_PREFIX);
    if (!approve && !reject) {
      await answerCallbackQuery(query.id);
      return res.json({ ok: true });
    }

    const contentId = data.slice((approve ? APPROVE_PREFIX : REJECT_PREFIX).length);
    try {
      const content = await prisma.marketingContent.findUnique({
        where: { id: contentId }, include: { channel: true },
      });
      if (!content) {
        await answerCallbackQuery(query.id, 'این محتوا دیگر وجود ندارد.');
        return res.json({ ok: true });
      }

      // ⚠️ تصمیم فقط روی محتوایی که هنوز تصمیم‌گیری نشده اثر دارد. اگر ادمین از
      // پنل زودتر اقدام کرده باشد، فشردنِ دکمه‌ی قدیمی نباید آن را برگرداند.
      const open = ['DRAFT', 'REVIEW', 'APPROVED'];
      if (!open.includes(content.status)) {
        await answerCallbackQuery(query.id, `این محتوا الان «${content.status}» است.`);
        await editMessageText({
          chatId: fromChat, messageId: query.message.message_id,
          text: decisionSummary({ approved: content.status === 'PUBLISHED', title: content.title }),
        });
        return res.json({ ok: true });
      }

      const actor = query.from?.username ? `@${query.from.username}` : (query.from?.first_name || 'ادمین');

      if (reject) {
        await prisma.marketingContent.update({ where: { id: content.id }, data: { status: 'CANCELLED' } });
        await answerCallbackQuery(query.id, 'رد شد.');
        await editMessageText({
          chatId: fromChat, messageId: query.message.message_id,
          text: decisionSummary({ approved: false, title: content.title, actor }),
        });
        return res.json({ ok: true });
      }

      // 🐛 «تأیید» تا امروز فقط status را APPROVED می‌کرد، ولی زمان‌بند فقط
      // SCHEDULED را برمی‌دارد — یعنی تأییدِ ادمین یک بن‌بست بود و محتوا هرگز
      // منتشر نمی‌شد. این‌جا تأیید و زمان‌بندی یک اقدامِ واحدند.
      const scheduledAt = nextScheduledAt(content.channel?.preferredTimes);
      await prisma.marketingContent.update({
        where: { id: content.id },
        data: { status: 'SCHEDULED', approvedBy: `telegram:${query.from?.id ?? '?'}`, scheduledAt },
      });
      await answerCallbackQuery(query.id, 'تأیید و زمان‌بندی شد.');
      await editMessageText({
        chatId: fromChat, messageId: query.message.message_id,
        text: decisionSummary({ approved: true, title: content.title, scheduledAt, actor }),
      });
      return res.json({ ok: true });
    } catch (err) {
      console.error('[telegram-webhook] پردازشِ تصمیم ناموفق', err?.message);
      await answerCallbackQuery(query.id, 'خطای سرور. از پنل ادمین اقدام کن.');
      return res.json({ ok: true });
    }
  });

  return router;
}
