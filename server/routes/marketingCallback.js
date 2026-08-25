/**
 * Goldemy — مرکز بازاریابی هوشمند: Callback نتیجهٔ انتشار (از n8n)
 *
 * ⚠️ عمداً بیرون از authMiddleware/requireAdmin است — این یک تماسِ سرور-به-سرور
 * از n8n است، نه یک ادمینِ واردشده. به‌جایش با هدرِ مشترکِ X-Goldemy-Automation-Secret
 * تأیید می‌شود (همان Secret که n8nClient.js هنگامِ ارسال به n8n هم می‌فرستد).
 *
 * ⚠️ Idempotent: اگر محتوا از قبل PUBLISHED است، بدونِ تغییر ۲۰۰ برمی‌گرداند —
 * اگر n8n به‌هر دلیلی callback را دوبار بفرستد، دو بار پردازش نمی‌شود.
 */

import express from 'express';
import prisma from '../config/db.js';
import { notifyAdmin } from '../services/notify/adminNotify.js';

export default function createMarketingCallbackRoutes() {
  const router = express.Router();

  router.post('/publish-result', async (req, res) => {
    const secret = req.headers['x-goldemy-automation-secret'];
    const expected = process.env.N8N_WEBHOOK_SECRET;
    if (!expected || secret !== expected) {
      return res.status(401).json({ error: 'Secret نامعتبر است.' });
    }

    const { contentId, success, telegramMessageId, error } = req.body || {};
    if (!contentId || typeof contentId !== 'string') {
      return res.status(400).json({ error: 'contentId لازم است.' });
    }

    // پیامِ تستِ اتصال — ردیفِ MarketingContent ندارد؛ فقط وضعیتِ کانال را به‌روز می‌کند.
    if (contentId.startsWith('test-')) {
      const channelId = contentId.split('-')[1];
      if (channelId) {
        await prisma.marketingChannel.updateMany({
          where: { id: channelId },
          data: {
            lastTestAt: new Date(),
            lastTestOk: Boolean(success),
            lastTestError: success ? null : String(error || 'خطای نامشخص').slice(0, 500),
          },
        });
      }
      return res.json({ ok: true });
    }

    const content = await prisma.marketingContent.findUnique({ where: { id: contentId } });
    if (!content) return res.status(404).json({ error: 'محتوا یافت نشد.' });

    if (content.status === 'PUBLISHED' || content.status === 'FAILED') {
      // قبلاً پردازش شده — پاسخِ idempotent بدونِ نوشتنِ دوباره.
      return res.json({ ok: true, alreadyProcessed: true });
    }

    if (success) {
      await prisma.marketingContent.update({
        where: { id: contentId },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          telegramMessageId: telegramMessageId ? String(telegramMessageId) : null,
          failureCode: null,
          failureMessage: null,
        },
      });
    } else {
      const failed = await prisma.marketingContent.update({
        where: { id: contentId },
        data: {
          status: 'FAILED',
          failureCode: 'TELEGRAM_SEND_FAILED',
          failureMessage: String(error || 'خطای نامشخص از n8n').slice(0, 1000),
        },
      });
      // شکستِ انتشار تنها چیزی است که خودش را نشان نمی‌دهد: پستی که نیامده،
      // دیده نمی‌شود. پس باید خبرش برود.
      notifyAdmin({
        level: 'warning',
        title: 'انتشار در کانال شکست خورد',
        fields: [['عنوان', failed.title], ['کد خطا', 'TELEGRAM_SEND_FAILED']],
        body: String(error || 'خطای نامشخص از n8n').slice(0, 300),
      }).catch(() => {});
    }

    res.json({ ok: true });
  });

  return router;
}
