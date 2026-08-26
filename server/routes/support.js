/**
 * Goldemy — پشتیبانی / گزارش مشکل
 *
 * از هر صفحه‌ای قابل دسترس است (src/shell/SupportWidget.tsx). فقط متن گزارش
 * روی سرور ذخیره می‌شود؛ عکس/فیلم آپلود نمی‌شود — کاربر آن را مستقیم به آیدی
 * تلگرامِ پشتیبانی می‌فرستد و trackingCode را ضمیمه می‌کند تا ادمین بفهمد آن
 * پیام مال کدام گزارش است (schema.prisma → IssueReport توضیح می‌دهد چرا).
 */

import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import prisma from '../config/db.js';
import { authMiddleware } from '../middleware/auth.js';
import { generalLimiter } from '../middleware/rateLimiter.js';
import { notifyAdmin } from '../services/notify/adminNotify.js';
import { REPORT_DONE_PREFIX } from '../services/notify/telegramCommands.js';

const router = Router();
router.use(authMiddleware);

const CATEGORIES = ['bug', 'subscription', 'other'];
const CATEGORY_LABEL = { bug: 'باگ', subscription: 'اشتراک', other: 'سایر' };
const MESSAGE_MAX = 2000;
const PAGE_MAX = 80;
const USER_AGENT_MAX = 300;
const RELEASE_MAX = 60;
const SENTRY_EVENT_ID_MAX = 40;

/** بدون شماره‌های شبیه‌به‌هم (۰/O، ۱/I) — قرار است دستی در تلگرام تایپ شود. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateTrackingCode() {
  const bytes = randomBytes(6);
  let code = 'GD-';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return code;
}

async function uniqueTrackingCode() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateTrackingCode();
    const exists = await prisma.issueReport.findUnique({ where: { trackingCode: code }, select: { id: true } });
    if (!exists) return code;
  }
  // با فضای نمونه‌ی ۳۳^۶ برخورد پنج‌باره عملاً نشدنی است؛ اگر رخ داد یعنی چیزی
  // اساساً خراب است، نه یک اتفاق قابل نادیده‌گرفتن.
  throw new Error('ساخت کد پیگیری یکتا ممکن نشد.');
}

/** آیدی تلگرامِ پشتیبانی — همیشه یک‌جا خوانده می‌شود تا فرم و پاسخ هماهنگ بمانند. */
const supportTelegram = () => process.env.SUPPORT_TELEGRAM_USERNAME || null;

router.get('/config', (_req, res) => {
  res.json({ telegram: supportTelegram() });
});

router.post('/reports', generalLimiter, async (req, res, next) => {
  try {
    const page = String(req.body?.page || '').trim().slice(0, PAGE_MAX) || 'نامشخص';
    const message = String(req.body?.message || '').trim();
    const category = CATEGORIES.includes(req.body?.category) ? req.body.category : 'bug';

    if (!message) return res.status(400).json({ error: 'توضیح مشکل را بنویس.' });
    if (message.length > MESSAGE_MAX) return res.status(400).json({ error: `توضیح حداکثر ${MESSAGE_MAX} نویسه.` });

    // ── بافتارِ سلامت سیستم — اختیاری، فقط برای ردیابیِ «این گزارش مالِ کدام
    // درخواست/خطای واقعی بود» (server/services/incidentReporter.js توضیح می‌دهد
    // چرا correlationId مهم است). هیچ‌کدام کاربر را مسدود نمی‌کند اگر خالی باشند.
    const userAgent = String(req.body?.userAgent || '').trim().slice(0, USER_AGENT_MAX) || null;
    const appRelease = String(req.body?.appRelease || '').trim().slice(0, RELEASE_MAX) || null;
    const sentryEventId = String(req.body?.sentryEventId || '').trim().slice(0, SENTRY_EVENT_ID_MAX) || null;

    const trackingCode = await uniqueTrackingCode();
    const created = await prisma.issueReport.create({
      data: {
        userId: req.user.userId, category, page, message, trackingCode,
        // correlationId از میان‌افزار می‌آید (server/middleware/correlationId.js)، نه از بدنه‌ی
        // درخواست — چون این مقدار باید همان چیزی باشد که در پاسخِ همین درخواست و در لاگ سرور ثبت شده.
        correlationId: req.correlationId || null,
        userAgent, appRelease, sentryEventId,
      },
    });

    res.json({ trackingCode, telegram: supportTelegram(), correlationId: req.correlationId || null });

    // ⚠️ بعد از پاسخ و بدونِ await: کاربر نباید منتظرِ تلگرام بماند و اگر اعلان
    // شکست خورد، گزارشش که ثبت شده نباید خطا بگیرد.
    notifyAdmin({
      level: category === 'bug' ? 'warning' : 'info',
      title: 'گزارشِ تازه از کاربر',
      fields: [
        ['کد پیگیری', trackingCode],
        ['دسته', CATEGORY_LABEL[category] || category],
        ['صفحه', page],
        ['نسخه', appRelease],
        ['correlationId', req.correlationId],
      ],
      body: message,
      buttons: [[{ text: '✅ رسیدگی شد', callbackData: REPORT_DONE_PREFIX + created.id }]],
    }).catch(() => {});
  } catch (err) { next(err); }
});

export default router;
