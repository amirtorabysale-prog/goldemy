/**
 * Goldemy — مرکز بازاریابی هوشمند: صف و زمان‌بند
 *
 * ⚠️ الگوی claim اتمیک عیناً از server/index.js → settleOpenTrade گرفته شده:
 * یک updateMany با شرطِ status فعلی، برنده‌ی رقابت را مشخص می‌کند. اگر count
 * نتیجه صفر شد، یعنی یک تیکِ دیگر (یا یک اقدامِ دستیِ ادمین) زودتر رسیده — این
 * خطا نیست، فقط رقابتِ بی‌ضرر روی زمان.
 */

import prisma from '../../config/db.js';
import { ALWAYS_REQUIRE_APPROVAL, FULL_AUTO_ELIGIBLE } from './contentTypes.js';
import { QUALITY_THRESHOLD } from './qualityCheck.js';
import { buildTelegramMessage } from './telegramFormat.js';
import { buildTrackedLink } from './utm.js';
import { sendToN8n } from './n8nClient.js';
import { tehranDayStart } from './tehranTime.js';
import { audit } from '../../middleware/requireAdmin.js';

/** ردیفی که بیش از این مدت در PUBLISHING مانده یعنی callback گم شده — FAILED می‌شود. */
export const STALE_PUBLISHING_MS = 5 * 60 * 1000;

/**
 * آیا کانال امروز به سقفِ پستش رسیده؟ تابعِ خالص — شمارشِ واقعی بیرون از این تابع انجام می‌شود.
 */
export function isRateLimited(channel, publishedOrPublishingTodayCount) {
  return publishedOrPublishingTodayCount >= (channel?.maxPostsPerDay ?? 3);
}

/**
 * آیا این محتوا می‌تواند بدون تأییدِ دستی منتشر شود؟
 * سه شرطِ همزمان: نوع در ALWAYS_REQUIRE_APPROVAL نباشد، کانال روی FULL_AUTO باشد
 * و نوع در FULL_AUTO_ELIGIBLE باشد، و کیفیت از آستانه پایین‌تر نباشد.
 */
export function canAutoPublish(channel, content, qualityScore) {
  if (ALWAYS_REQUIRE_APPROVAL.includes(content.type)) return false;
  if (channel?.autoPublishMode !== 'FULL_AUTO') return false;
  if (!FULL_AUTO_ELIGIBLE.includes(content.type)) return false;
  if (typeof qualityScore === 'number' && qualityScore < QUALITY_THRESHOLD) return false;
  return true;
}

/** آیا اتوماسیون سراسری روشن است؟ نبودِ ردیف یعنی خاموش — امن‌ترین پیش‌فرض. */
export async function isAutomationEnabled() {
  const row = await prisma.marketingSetting.findUnique({ where: { id: 'global' } });
  return Boolean(row?.automationEnabled);
}

export async function setAutomationEnabled(enabled, actor) {
  const row = await prisma.marketingSetting.upsert({
    where: { id: 'global' },
    create: { id: 'global', automationEnabled: enabled, updatedBy: actor?.id },
    update: { automationEnabled: enabled, updatedBy: actor?.id },
  });
  await audit(actor, enabled ? 'marketing.automation.enable' : 'marketing.automation.disable', {});
  return row;
}

function buildPublishPayload(content, channel) {
  const ctaUrl = channel.goldemyLinkPath
    ? buildTrackedLink(channel.goldemyLinkPath, { channelSlug: channel.slug, contentId: content.id, campaign: content.utmCampaign })
    : null;
  const message = buildTelegramMessage({ title: content.title, body: content.body, cta: content.cta, ctaUrl });
  return {
    contentId: content.id,
    channel: { chatId: channel.telegramChatId },
    message,
    parseMode: 'HTML',
    media: content.mediaUrl || null,
  };
}

/** یک محتوا را بلافاصله (بدون چک‌کردنِ kill switch — فراخوان مسئولِ آن است) منتشر می‌کند. */
export async function publishContentNow(contentId, actor) {
  const content = await prisma.marketingContent.findUnique({ where: { id: contentId }, include: { channel: true } });
  if (!content) throw Object.assign(new Error('محتوا یافت نشد.'), { status: 404 });
  if (!content.channel.isActive) throw Object.assign(new Error('این کانال غیرفعال است.'), { status: 400 });

  const claim = await prisma.marketingContent.updateMany({
    where: { id: contentId, status: { in: ['DRAFT', 'REVIEW', 'APPROVED', 'SCHEDULED'] } },
    data: { status: 'PUBLISHING' },
  });
  if (claim.count !== 1) {
    throw Object.assign(new Error('این محتوا هم‌اکنون در حالِ انتشار یا از قبل منتشر شده است.'), { status: 409 });
  }

  await audit(actor, 'marketing.content.publish', { targetId: contentId, detail: { manual: true } });

  try {
    await sendToN8n(buildPublishPayload(content, content.channel));
    return { ok: true, status: 'PUBLISHING' };
  } catch (err) {
    await prisma.marketingContent.update({
      where: { id: contentId },
      data: { status: 'FAILED', failureCode: 'WEBHOOK_ERROR', failureMessage: String(err?.message || err) },
    });
    await audit(actor, 'marketing.content.publish_failed', { targetId: contentId, detail: { error: String(err?.message || err) } });
    throw Object.assign(new Error('ارسال به n8n ناموفق بود: ' + (err?.message || 'خطای نامشخص')), { status: 502 });
  }
}

/** پیامِ تستِ اتصال — بدون ساختنِ ردیفِ MarketingContent. */
export async function sendTestMessage(channel) {
  const testContentId = `test-${channel.id}-${Date.now()}`;
  const message = 'اتصال Goldemy به این کانال با موفقیت برقرار شد ✅';
  await sendToN8n({
    contentId: testContentId,
    channel: { chatId: channel.telegramChatId },
    message,
    parseMode: 'HTML',
    media: null,
  });
  return testContentId;
}

/** پستِ منتشرشده‌ی امروز + هر چیزی که همین حالا در حالِ ارسال است (تا نتیجه‌اش معلوم شود). */
async function countPublishedOrPublishingToday(channelId) {
  const since = tehranDayStart();
  return prisma.marketingContent.count({
    where: {
      channelId,
      OR: [
        { status: 'PUBLISHED', publishedAt: { gte: since } },
        { status: 'PUBLISHING' },
      ],
    },
  });
}

/** یک تیکِ اسکجولر: محتوای due را claim و به n8n می‌فرستد + sweep نیمه‌کاره‌های قدیمی. */
export async function runSchedulerTick() {
  if (!(await isAutomationEnabled())) return { skipped: 'automation-disabled' };

  const now = new Date();

  // ── sweep: PUBLISHING که خیلی طولانی مانده یعنی callback نرسیده ──
  const staleSince = new Date(now.getTime() - STALE_PUBLISHING_MS);
  await prisma.marketingContent.updateMany({
    where: { status: 'PUBLISHING', updatedAt: { lt: staleSince } },
    data: { status: 'FAILED', failureCode: 'TIMEOUT', failureMessage: 'پاسخِ تحویل از n8n در بازه‌ی انتظار نرسید.' },
  });

  const due = await prisma.marketingContent.findMany({
    where: { status: 'SCHEDULED', scheduledAt: { lte: now }, channel: { isActive: true } },
    include: { channel: true },
    take: 25,
  });

  const results = [];
  for (const content of due) {
    const publishedToday = await countPublishedOrPublishingToday(content.channelId);
    if (isRateLimited(content.channel, publishedToday)) {
      results.push({ id: content.id, skipped: 'rate-limited' });
      continue;
    }

    const claim = await prisma.marketingContent.updateMany({
      where: { id: content.id, status: 'SCHEDULED' },
      data: { status: 'PUBLISHING' },
    });
    if (claim.count !== 1) continue; // یک تیکِ دیگر یا اقدامِ دستی زودتر claim کرد

    try {
      await sendToN8n(buildPublishPayload(content, content.channel));
      results.push({ id: content.id, ok: true });
    } catch (err) {
      await prisma.marketingContent.update({
        where: { id: content.id },
        data: { status: 'FAILED', failureCode: 'WEBHOOK_ERROR', failureMessage: String(err?.message || err) },
      });
      results.push({ id: content.id, ok: false, error: String(err?.message || err) });
    }
  }

  return { checked: due.length, results };
}

/** برای مسیرِ retry: FAILED → دوباره در صفِ SCHEDULED (اکنون) قرار می‌گیرد. */
export async function retryContent(contentId, actor) {
  const content = await prisma.marketingContent.findUnique({ where: { id: contentId } });
  if (!content) throw Object.assign(new Error('محتوا یافت نشد.'), { status: 404 });
  if (content.status !== 'FAILED') throw Object.assign(new Error('فقط محتوای ناموفق قابلِ تلاشِ مجدد است.'), { status: 400 });

  const updated = await prisma.marketingContent.update({
    where: { id: contentId },
    data: {
      status: 'SCHEDULED', scheduledAt: new Date(), retryCount: { increment: 1 },
      failureCode: null, failureMessage: null,
    },
  });
  await audit(actor, 'marketing.content.retry', { targetId: contentId, detail: { retryCount: updated.retryCount } });
  return updated;
}
