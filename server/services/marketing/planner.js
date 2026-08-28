/**
 * Goldemy — مرکز بازاریابی هوشمند: برنامه‌ریزِ روزانه
 *
 * هر روز (Asia/Tehran)، برای هر کانالِ فعال، به‌ازای **هر اسلاتِ فعالِ امروز**
 * یک Draft تولید می‌کند — نه یکی برای کلِ روز. Draftِ
 * تولیدشده همیشه اول DRAFT/REVIEW است؛ فقط اگر کانال FULL_AUTO و نوع واجدِ
 * شرایط و کیفیت کافی بود، خودکار تا SCHEDULED پیش می‌رود (canAutoPublish).
 *
 * ⚠️ Idempotency به‌ازای **اسلات** است، نه کانال.
 *
 * 🐛 شرطِ قبلی فقط کانال را می‌دید (`alreadyPlannedToday(channelId)`). با یک
 * اسلات در روز درست کار می‌کرد، ولی به‌محضِ چنداسلاتی شدن، اسلاتِ دوم به بعد
 * بی‌صدا رد می‌شدند — یعنی همان قابلیتی که تازه اضافه شده بود، خودش را
 * خاموش می‌کرد.
 *
 * ⚠️ و ساعت از خودِ اسلات می‌آید. پیش‌تر `channel.preferredTimes[0]` بود:
 * هرچند ساعت که ادمین می‌نوشت، همه‌ی پست‌ها سرِ ساعتِ اول می‌رفتند.
 */

import prisma from '../../config/db.js';
import { generateDrafts } from './draftFactory.js';
import { canAutoPublish, isAutomationEnabled } from './scheduler.js';
import { tehranDayOfWeek, tehranDayStart, nextTehranClockTime } from './tehranTime.js';
import { notifyContentAwaitingApproval } from './approvalNotice.js';
import { notifyAdmin } from '../notify/adminNotify.js';


/** ساعتِ خودِ اسلات؛ اگر نبود، نُهِ صبح. */
function nextScheduledAt(item) {
  return nextTehranClockTime(item?.timeOfDay || '09:00');
}

/**
 * آیا امروز قبلاً برای این کانال (از طریقِ برنامه‌ریز) Draft ساخته شده؟
 *
 * 🐛 شرطِ `createdBy: null` لازم است و نبودش یک باگِ خاموش بود: محتوایی که
 * ادمین دستی از بات می‌سازد `createdBy: 'telegram:…'` دارد و بدونِ این شرط
 * هم به حساب می‌آمد. یعنی هر روز که ادمین *خودش* یک پست می‌ساخت، برنامه‌ی
 * خودکارِ همان روز بی‌صدا رد می‌شد.
 */
async function alreadyPlannedToday(planItemId) {
  const since = tehranDayStart();
  const existing = await prisma.marketingContent.findFirst({
    where: { planItemId, createdBy: null, createdAt: { gte: since } },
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
      if (await alreadyPlannedToday(item.id)) {
        results.push({ slotId: item.id, skipped: 'already-planned-today' });
        continue;
      }

      /**
       * ⚠️ از `generateDrafts` استفاده می‌شود، نه مستقیم از
       * `generateContentVariants`.
       *
       * 🐛 مسیرِ قبلی مدل را صدا می‌زد، `variants[0]` را نگه می‌داشت و بقیه را
       * دور می‌ریخت. یعنی وقتی ادمین پیش‌نویس را رد می‌کرد، هیچ گزینه‌ی
       * جایگزینی وجود نداشت — با اینکه مدل ساخته بودشان و هزینه‌اش هم
       * پرداخت شده بود. `generateDrafts` همه را با یک `batchId` مشترک ذخیره
       * می‌کند و `reject` خواهرِ بعدی را از همان‌جا برمی‌دارد.
       *
       * ضمناً همین یکی‌کردن، دو مسیرِ تولید را که از هم جدا افتاده بودند
       * (بات و برنامه‌ریز) دوباره روی یک منطق نشاند.
       */
      const drafts = await generateDrafts({
        channel: item.channel,
        type: item.contentType,
        topic: item.topic || undefined,
        planItemId: item.id,
      });
      if (!drafts.length) throw new Error('هیچ نسخه‌ای تولید نشد.');

      const [primary] = drafts;

      if (canAutoPublish(item.channel, primary, primary.qualityScore)) {
        await prisma.marketingContent.update({
          where: { id: primary.id },
          data: {
            status: 'SCHEDULED',
            approvedBy: null,
            scheduledAt: nextScheduledAt(item),
          },
        });
        results.push({ slotId: item.id, contentId: primary.id, alternatives: drafts.length - 1, autoScheduled: true });
      } else {
        // در حالتِ APPROVAL محتوا این‌جا متوقف می‌ماند تا ادمین تصمیم بگیرد —
        // پس همین‌جا باید خبرش برود، وگرنه بی‌صدا در پنل می‌ماند.
        await notifyContentAwaitingApproval(primary, item.channel);
        results.push({ slotId: item.id, contentId: primary.id, alternatives: drafts.length - 1, autoScheduled: false });
      }
    } catch (err) {
      // 🐛 این خطا قبلاً فقط در آرایه‌ی برگشتی می‌نشست و هیچ‌کس نمی‌خواندش. دو
      // روزِ کاملِ بدونِ محتوا در تاریخچه هست که دلیلش هیچ‌جا ثبت نشده.
      console.error('[marketing-planner] ساختِ محتوا ناموفق', item.channelId, err?.message);
      await notifyAdmin({
        level: 'warning',
        title: 'برنامه‌ریزِ بازاریابی نتوانست محتوا بسازد',
        fields: [['کانال', item.channel?.slug], ['نوع', item.contentType], ['ساعت', item.timeOfDay]],
        body: String(err?.message || err).slice(0, 300),
      });
      results.push({ slotId: item.id, error: String(err?.message || err) });
    }
  }

  return { checked: planItems.length, results };
}
