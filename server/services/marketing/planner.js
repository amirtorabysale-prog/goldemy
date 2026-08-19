/**
 * Goldemy — مرکز بازاریابی هوشمند: برنامه‌ریزِ روزانه
 *
 * هر روز (Asia/Tehran)، برای هر کانالِ فعال، اگر برای dayOfWeekِ امروز یک
 * MarketingPlanItem فعال تعریف شده باشد، یک Draft تولید می‌کند. Draftِ
 * تولیدشده همیشه اول DRAFT/REVIEW است؛ فقط اگر کانال FULL_AUTO و نوع واجدِ
 * شرایط و کیفیت کافی بود، خودکار تا SCHEDULED پیش می‌رود (canAutoPublish).
 *
 * ⚠️ Idempotency: قبل از ساختِ Draft چک می‌شود که امروز قبلاً برای همین
 * کانال+پلن‌آیتم چیزی ساخته نشده — اگر تیکِ روزانه دوباره اجرا شود، محتوای
 * تکراری نمی‌سازد.
 */

import prisma from '../../config/db.js';
import { generateContentVariants } from './contentGenerator.js';
import { checkContentQuality } from './qualityCheck.js';
import { canAutoPublish, isAutomationEnabled } from './scheduler.js';
import { tehranDayOfWeek, tehranDayStart, nextTehranClockTime } from './tehranTime.js';
import { PROMPT_VERSION } from './personas.js';

const RECENT_CONTENT_SAMPLE = 30;

function nextScheduledAt(preferredTimes) {
  const times = Array.isArray(preferredTimes) && preferredTimes.length ? preferredTimes : ['09:00'];
  return nextTehranClockTime(times[0]);
}

/** آیا امروز قبلاً برای این کانال (از طریقِ برنامه‌ریز) Draft ساخته شده؟ */
async function alreadyPlannedToday(channelId) {
  const since = tehranDayStart();
  const existing = await prisma.marketingContent.findFirst({
    where: { channelId, aiGenerated: true, createdAt: { gte: since } },
    select: { id: true },
  });
  return Boolean(existing);
}

export async function runPlannerTick() {
  if (!(await isAutomationEnabled())) return { skipped: 'automation-disabled' };

  const todayDow = tehranDayOfWeek();
  const planItems = await prisma.marketingPlanItem.findMany({
    where: { dayOfWeek: todayDow, isActive: true, channel: { isActive: true } },
    include: { channel: true },
  });

  const results = [];
  for (const item of planItems) {
    try {
      if (await alreadyPlannedToday(item.channelId)) {
        results.push({ channelId: item.channelId, skipped: 'already-planned-today' });
        continue;
      }

      const recent = await prisma.marketingContent.findMany({
        where: { channelId: item.channelId },
        orderBy: { createdAt: 'desc' },
        take: RECENT_CONTENT_SAMPLE,
        select: { topic: true, title: true },
      });
      const recentTopics = recent.map((r) => r.topic || r.title).filter(Boolean);

      const { variants } = await generateContentVariants({
        channel: item.channel, type: item.contentType, topic: item.topic, recentTopics,
      });
      const chosen = variants[0];
      const quality = checkContentQuality(
        { title: chosen.title, body: chosen.body, cta: chosen.cta, topic: item.topic },
        item.channel,
        recent,
      );

      const created = await prisma.marketingContent.create({
        data: {
          channelId: item.channelId,
          type: item.contentType,
          topic: item.topic || chosen.title,
          title: chosen.title,
          body: chosen.body,
          cta: chosen.cta || null,
          status: 'DRAFT',
          aiGenerated: true,
          aiPromptVersion: PROMPT_VERSION,
          qualityScore: quality.score,
          qualityIssues: quality.issues,
        },
      });

      if (canAutoPublish(item.channel, created, quality.score)) {
        await prisma.marketingContent.update({
          where: { id: created.id },
          data: {
            status: 'SCHEDULED',
            approvedBy: null,
            scheduledAt: nextScheduledAt(item.channel.preferredTimes),
          },
        });
        results.push({ channelId: item.channelId, contentId: created.id, autoScheduled: true });
      } else {
        results.push({ channelId: item.channelId, contentId: created.id, autoScheduled: false });
      }
    } catch (err) {
      results.push({ channelId: item.channelId, error: String(err?.message || err) });
    }
  }

  return { checked: planItems.length, results };
}
