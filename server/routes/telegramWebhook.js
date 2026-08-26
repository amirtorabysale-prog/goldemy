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
import {
  answerCallbackQuery, editMessageText, editMessageCaption, sendTelegramMessage,
  sendChannelPhoto, sendForceReply, sendPhotoCard,
} from '../services/notify/telegramBot.js';
import { APPROVE_PREFIX, REJECT_PREFIX, INSTAGRAM_PREFIX, decisionSummary } from '../services/marketing/approvalNotice.js';
import { nextTehranClockTime } from '../services/marketing/tehranTime.js';
import {
  INCIDENT_FIX_PREFIX, REPORT_DONE_PREFIX, parseCommand, runCommand,
} from '../services/notify/telegramCommands.js';
import { updateIncidentStatus } from '../services/incidents.js';
import { cardUrl } from './marketingCard.js';
import { SITE_LABEL, TELEGRAM_CHANNEL } from '../services/marketing/brand.js';
import {
  handleMarketingCallback, handleReply, keyboardAction,
} from '../services/notify/telegramMarketing.js';

const ADMIN_CHAT_ID = process.env.TELEGRAM_ALERT_CHAT_ID || '';

function nextScheduledAt(preferredTimes) {
  const times = Array.isArray(preferredTimes) && preferredTimes.length ? preferredTimes : ['09:00'];
  // نزدیک‌ترین ساعتِ ترجیحیِ آینده، نه همیشه اولی — اگر ادمین شب تأیید کند،
  // پستش نباید تا فردا ظهر بخوابد وقتی ساعتِ ۲۰:۳۰ هنوز نرسیده.
  const candidates = times.map((t) => nextTehranClockTime(t));
  return candidates.reduce((a, b) => (a.getTime() <= b.getTime() ? a : b));
}

/**
 * @param {{getStatus?: () => object}} deps سنجه‌های زنده‌ی سرور برای `/status`.
 *   تزریق می‌شود چون در server/index.js زندگی می‌کنند و این روتر نباید به
 *   موتور بازار وابسته شود — همان الگوی createAdminRoutes.
 */
export default function createTelegramWebhookRoutes(deps = {}) {
  const router = express.Router();

  router.post('/webhook', async (req, res) => {
    const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
    const got = req.headers['x-telegram-bot-api-secret-token'];
    if (!expected || got !== expected) return res.status(401).json({ ok: false });

    // ── پیامِ متنی: دستورهای ادمین ──
    const message = req.body?.message;
    if (message) {
      await handleMessage(message, deps);
      return res.json({ ok: true });
    }

    const query = req.body?.callback_query;
    if (!query) return res.json({ ok: true });

    const fromChat = String(query.message?.chat?.id ?? '');
    if (!ADMIN_CHAT_ID || fromChat !== String(ADMIN_CHAT_ID)) {
      await answerCallbackQuery(query.id, 'اجازه‌ی این کار را نداری.');
      return res.json({ ok: true });
    }

    const data = String(query.data || '');

    // ── دکمه‌های «حل شد» روی خودِ اعلانِ حادثه و گزارش ──
    if (data.startsWith(INCIDENT_FIX_PREFIX) || data.startsWith(REPORT_DONE_PREFIX)) {
      await handleResolveButton(query, data, fromChat);
      return res.json({ ok: true });
    }

    // ── نسخه‌ی مربعِ اینستاگرام ──
    if (data.startsWith(INSTAGRAM_PREFIX)) {
      await handleInstagramButton(query, data.slice(INSTAGRAM_PREFIX.length), fromChat);
      return res.json({ ok: true });
    }

    // ── گردشِ کارِ مارکتینگ ──
    if (data.startsWith('mk:')) {
      await runMarketingCallback(query, data, fromChat, deps);
      return res.json({ ok: true });
    }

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

/**
 * ⚠️ فقط از chatِ ادمین. کسی که به هر دلیلی به این بات پیام بدهد، جوابِ
 * «اجازه نداری» هم نمی‌گیرد: سکوت، بهترین جوابِ یک درِ ناشناخته است.
 *
 * ⚠️ خطا هرگز به بیرون پرت نمی‌شود — پاسخِ غیر۲۰۰ باعث می‌شود تلگرام همان
 * آپدیت را بارها بفرستد و یک دستورِ خراب به یک حلقه تبدیل شود.
 */
async function handleMessage(message, deps) {
  const fromChat = String(message.chat?.id ?? '');
  if (!ADMIN_CHAT_ID || fromChat !== String(ADMIN_CHAT_ID)) return;

  // ⚠️ پاسخ به یک force_reply *قبل* از تجزیه‌ی دستور بررسی می‌شود: متنِ تازه‌ی
  // یک پست ممکن است خودش با «/» شروع شود و آن‌وقت به‌جای ویرایش، دستور
  // حساب می‌شد.
  const prompt = message.reply_to_message?.text;
  if (prompt) {
    const handled = await handleReply(prompt, message.text, message.from?.id ?? '?');
    if (handled) {
      await sendCard(fromChat, handled);
      // ⚠️ پاسخِ «موضوعش را خودم می‌گویم» یک سرصفحه دارد و چند پیش‌نویس. بدونِ
      // این حلقه، فقط سرصفحه می‌رفت و ادمین می‌خواند «۳ نسخه ساخته شد» بدونِ
      // اینکه هیچ‌کدامشان را ببیند.
      for (const card of handled.cards || []) await sendCard(fromChat, card);
      return;
    }
  }

  // ⚠️ دکمه‌های کیبوردِ دائمی، *پیامِ متنی* می‌فرستند نه callback. پس متنشان
  // این‌جا به همان اقدامی نگاشت می‌شود که دکمه‌ی شیشه‌ای‌اش انجام می‌دهد —
  // بدونِ این، فشردنشان فقط یک پیامِ بی‌جواب در چت می‌گذاشت.
  const action = keyboardAction(message.text);
  if (action) {
    await runKeyboardAction(action, fromChat, message.from?.id ?? '?', deps);
    return;
  }

  const parsed = parseCommand(message.text);
  if (!parsed) return;

  try {
    const { text, buttons, cards, keyboard } = await runCommand(parsed, deps);
    await sendTelegramMessage({ chatId: fromChat, text, buttons, keyboard });
    // بعضی دستورها (مثلِ /pending) علاوه بر سرصفحه، چند کارتِ عکس‌دار هم دارند.
    for (const card of cards || []) await sendCard(fromChat, card);
  } catch (err) {
    console.error('[telegram-webhook] اجرای دستور ناموفق', parsed.name, err?.message);
    await sendTelegramMessage({ chatId: fromChat, text: 'خطای سرور. از پنل ادمین اقدام کن.' });
  }
}

/**
 * گردشِ کارِ مارکتینگ. هر اقدام می‌تواند سه چیز برگرداند و هر سه اختیاری‌اند:
 * `replace` همان پیام را عوض می‌کند، `send`/`cards` پیامِ تازه می‌فرستد، و
 * `forceReply` کادرِ پاسخ باز می‌کند.
 *
 * ⚠️ `answerCallbackQuery` باید *زودتر* از کارهای کند بیاید. تولیدِ محتوا با
 * AI چند ثانیه طول می‌کشد و تلگرام تا این پاسخ نیاید، ساعتِ چرخان روی دکمه
 * می‌ماند و بعد هم تایم‌اوت می‌دهد — کاربر فکر می‌کند دکمه کار نکرده و
 * دوباره می‌زند.
 */
/**
 * کارت‌ها عکس دارند و منوها ندارند — و یک کارت باید در هر دو حالت برود.
 *
 * ⚠️ اگر تلگرام عکس را رد کند (آدرس در دسترس نبود، تصویر خراب بود)، *متن* هم
 * از دست می‌رفت. پس شکستِ عکس به ارسالِ متنی برمی‌گردد: پستی که پیش‌نمایشش
 * بی‌عکس است، هزار بار بهتر از پستی است که اصلاً نمی‌آید.
 */
async function sendCard(chatId, card) {
  if (!card.photoUrl) return sendTelegramMessage({ chatId, ...card });

  const res = await sendPhotoCard({
    chatId, photoUrl: card.photoUrl, caption: card.text, buttons: card.buttons,
  });
  if (res.ok) return res;

  console.error('[telegram] پیش‌نمایشِ عکس نرفت؛ متنی می‌فرستم.', res.error);
  return sendTelegramMessage({ chatId, text: card.text, buttons: card.buttons });
}

/**
 * دکمه‌ی کیبوردِ دائمی — پیامِ *تازه* می‌فرستد، نه ویرایشِ پیامِ قبلی.
 *
 * ⚠️ اینجا هیچ پیامی برای ویرایش وجود ندارد: کاربر یک پیامِ متنیِ نو فرستاده.
 * پس `replace` و `send` هر دو به یک چیز ختم می‌شوند — یک پیامِ تازه.
 */
async function runKeyboardAction(action, fromChat, actor, deps) {
  try {
    const out = await handleMarketingCallback(action, actor, deps);
    const view = out.replace || out.send;
    if (view) await sendCard(fromChat, view);
    if (out.forceReply) await sendForceReply({ chatId: fromChat, text: out.forceReply });
    for (const card of out.cards || []) await sendCard(fromChat, card);
  } catch (err) {
    console.error('[telegram-webhook] دکمه‌ی کیبورد ناموفق', action, err?.message);
    await sendTelegramMessage({
      chatId: fromChat,
      text: `نشد: ${escapeForEdit(String(err?.message || 'خطای نامشخص').slice(0, 300))}`,
    });
  }
}

async function runMarketingCallback(query, data, fromChat, deps = {}) {
  const actor = String(query.from?.id ?? '?');
  // ⚠️ فقط کارهایی که واقعاً چند ثانیه طول می‌کشند: تولیدِ محتوا با مدل، و
  // انتشار. تلگرام اگر تا سه ثانیه پاسخِ callback نگیرد، ساعتِ روی دکمه را
  // نگه می‌دارد و ادمین فکر می‌کند هیچ اتفاقی نیفتاده.
  const slow = data.startsWith('mk:go:') || data.startsWith('mk:now:');
  if (slow) await answerCallbackQuery(query.id, 'در حالِ انجام…');

  try {
    const out = await handleMarketingCallback(data, actor, deps);
    if (!slow) await answerCallbackQuery(query.id, out.toast || undefined);

    if (out.replace) {
      // ⚠️ همان پیام ممکن است عکس‌دار باشد (کارتِ محتوا) یا نه (منو). تلگرام
      // برای هرکدام متدِ متفاوتی می‌خواهد و متدِ اشتباه با خطا رد می‌شود.
      const isPhoto = Boolean(query.message?.photo?.length);
      const common = { chatId: fromChat, messageId: query.message.message_id, buttons: out.replace.buttons };
      const edited = await (isPhoto
        ? editMessageCaption({ ...common, caption: out.replace.text })
        : editMessageText({ ...common, text: out.replace.text }));

      // 🐛 `call()` در telegramBot.js خطا *پرت نمی‌کند*، برمی‌گرداند. پس ویرایشِ
      // ناموفق در catch نمی‌افتاد و کاربر هیچ‌چیز نمی‌دید — نه پاسخ، نه خطا.
      // ویرایش ده‌ها دلیل برای شکست دارد (پیامِ قدیمی‌تر از ۴۸ ساعت، پیامی که
      // بات نفرستاده، محتوای بدونِ تغییر). هیچ‌کدام نباید به سکوت ختم شود.
      if (!edited.ok) {
        console.error('[telegram] ویرایشِ پیام نشد؛ پیامِ تازه می‌فرستم.', edited.error);
        await sendTelegramMessage({ chatId: fromChat, ...out.replace });
      }
    }
    if (out.forceReply) await sendForceReply({ chatId: fromChat, text: out.forceReply });
    if (out.send) await sendCard(fromChat, out.send);
    for (const card of out.cards || []) await sendCard(fromChat, card);
  } catch (err) {
    console.error('[telegram-webhook] مارکتینگ ناموفق', data, err?.message);
    await sendTelegramMessage({
      chatId: fromChat,
      text: `نشد: ${escapeForEdit(String(err?.message || 'خطای نامشخص').slice(0, 300))}`,
    });
  }
}

/** بستنِ حادثه یا گزارش با یک ضربه، از روی همان پیامِ اعلانی که خبرش را داد. */
async function handleResolveButton(query, data, fromChat) {
  const incident = data.startsWith(INCIDENT_FIX_PREFIX);
  const id = data.slice((incident ? INCIDENT_FIX_PREFIX : REPORT_DONE_PREFIX).length);
  const actor = query.from?.username ? `@${query.from.username}` : (query.from?.first_name || 'ادمین');

  try {
    if (incident) {
      await updateIncidentStatus(id, { status: 'FIXED', actor: { phone: `telegram:${query.from?.id ?? '?'}` } });
    } else {
      const report = await prisma.issueReport.findUnique({ where: { id } });
      if (!report) {
        await answerCallbackQuery(query.id, 'این گزارش دیگر وجود ندارد.');
        return;
      }
      if (report.status === 'resolved') {
        await answerCallbackQuery(query.id, 'از قبل بسته بود.');
        return;
      }
      await prisma.issueReport.update({
        where: { id }, data: { status: 'resolved', resolvedAt: new Date() },
      });
    }

    await answerCallbackQuery(query.id, 'بسته شد.');
    // متنِ پیام عوض می‌شود تا دکمه‌ی مصرف‌شده دیگر قابلِ فشردن نباشد — همان
    // کاری که تأییدِ محتوا می‌کند. متنِ اصلی نگه داشته می‌شود چون خودِ خبر
    // هنوز ارزشِ خواندن دارد.
    const original = query.message?.text ? escapeForEdit(query.message.text) : '';
    await editMessageText({
      chatId: fromChat, messageId: query.message.message_id,
      text: `${original}\n\n✅ <b>بسته شد</b> توسط ${escapeForEdit(actor)}`,
    });
  } catch (err) {
    console.error('[telegram-webhook] بستنِ مورد ناموفق', err?.message);
    await answerCallbackQuery(query.id, 'نشد. از پنل ادمین اقدام کن.');
  }
}

/**
 * نسخه‌ی آماده‌ی اینستاگرام: کارتِ مربع + کپشنِ قابلِ کپی، در همان چتِ ادمین.
 *
 * ⚠️ گلدمی خودش در اینستاگرام منتشر نمی‌کند — این عمدی است. انتشارِ خودکار
 * نیاز به `instagram_business_content_publish` و App Review دارد. تا آن روز،
 * این دکمه همان کارِ عملی را می‌کند: عکس و متن آماده، تو خودت می‌گذاری.
 *
 * ⚠️ کپشن *بدونِ* تگِ HTML فرستاده می‌شود. کپشنِ اینستاگرام HTML نمی‌فهمد و
 * اگر با parse_mode بفرستیم، چیزی که کپی می‌کنی پر از `<b>` است.
 */
async function handleInstagramButton(query, contentId, fromChat) {
  try {
    const content = await prisma.marketingContent.findUnique({
      where: { id: contentId },
      select: { title: true, body: true, cta: true },
    });
    if (!content) {
      await answerCallbackQuery(query.id, 'این محتوا دیگر وجود ندارد.');
      return;
    }

    const url = cardUrl(contentId, 'instagram');
    if (!url) {
      await answerCallbackQuery(query.id, 'PUBLIC_URL روی سرور تنظیم نشده.');
      return;
    }

    await answerCallbackQuery(query.id, 'فرستادم.');
    await sendChannelPhoto({
      chatId: fromChat,
      photoUrl: url,
      caption: instagramCaption(content),
    });
  } catch (err) {
    console.error('[telegram-webhook] نسخه‌ی اینستاگرام ناموفق', err?.message);
    await answerCallbackQuery(query.id, 'نشد. دوباره بزن.');
  }
}

/** متنِ ساده و قابلِ کپی — بدونِ HTML، چون مقصدش اینستاگرام است نه تلگرام. */
export function instagramCaption({ title, body, cta }) {
  return [title, '', body, cta ? `\n${cta}` : null, `\n📊 ${SITE_LABEL}  ·  📣 ${TELEGRAM_CHANNEL}`]
    .filter((l) => l !== null)
    .join('\n')
    .slice(0, 2200); // سقفِ کپشنِ اینستاگرام
}

/** متنِ پیامِ قبلی از تلگرام بدونِ تگ می‌آید؛ برای بازفرستادن با parse_mode باید escape شود. */
function escapeForEdit(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
