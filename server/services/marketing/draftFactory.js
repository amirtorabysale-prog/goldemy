/**
 * Goldemy — مرکز بازاریابی هوشمند: ساختِ پیش‌نویس
 *
 * ⚠️ این منطق تا امروز فقط داخلِ `POST /api/admin/marketing/content/generate`
 * زندگی می‌کرد. حالا که باتِ تلگرام هم محتوا تولید می‌کند، اگر آن‌جا دوباره
 * نوشته می‌شد، دو مسیرِ تولید داشتیم که با اولین تغییرِ کیفیت یا پرامپت از هم
 * جدا می‌افتادند — و فقط یکی‌شان تست داشت.
 */

import { randomUUID } from 'node:crypto';

import prisma from '../../config/db.js';
import { generateContentVariants } from './contentGenerator.js';
import { checkContentQuality } from './qualityCheck.js';
import { marketSnapshot } from './marketSnapshot.js';
import { nextTopic, markTopicUsed } from './topics.js';

const RECENT_SAMPLE = 30;

/**
 * چند نسخه‌ی پیش‌نویس می‌سازد و همه را در وضعیتِ DRAFT ذخیره می‌کند.
 *
 * @param {object} p
 * @param {object} p.channel رکوردِ کاملِ MarketingChannel
 * @param {string} p.type یکی از CONTENT_TYPES
 * @param {string} [p.topic]
 * @param {string} [p.tone]
 * @param {number} [p.length]
 * @param {string} [p.createdBy] شناسه‌ی ادمین، یا 'telegram'
 * @param {string} [p.planItemId] اگر از برنامه‌ی روزانه آمده، کدام اسلات
 * @returns {Promise<Array<object>>} ردیف‌های ساخته‌شده — اولی نسخه‌ی پیشنهادی است
 */
export async function generateDrafts({ channel, type, topic, tone, length, createdBy, planItemId }) {
  // ⚠️ موضوعِ صریحِ فراخوان همیشه برنده است. فهرستِ موضوع‌ها فقط وقتی به کار
  // می‌آید که کسی موضوع نداده باشد — وگرنه انتخابِ ادمین بی‌صدا نادیده گرفته
  // می‌شد.
  let picked = null;
  if (!topic) {
    picked = await nextTopic(type);
    topic = picked?.title;
  }

  const recent = await prisma.marketingContent.findMany({
    where: { channelId: channel.id },
    orderBy: { createdAt: 'desc' },
    take: RECENT_SAMPLE,
    select: { topic: true, title: true, body: true },
  });
  const recentTopics = recent.map((r) => r.topic || r.title).filter(Boolean);

  const { variants, promptVersion } = await generateContentVariants({
    channel, type, topic, tone, length, recentTopics,
    // قیمتِ زنده با واحدهای درست — نه خروجیِ خامِ اوراکل که اونسِ دلاری است.
    market: marketSnapshot(),
  });

  /**
   * ⚠️ همه‌ی نسخه‌های یک فراخوان یک `batchId` مشترک می‌گیرند.
   *
   * 🐛 بدونِ این، رد کردنِ یک پیش‌نویس بن‌بست بود: نسخه‌های دیگر یا اصلاً
   * ذخیره نمی‌شدند (مسیرِ برنامه‌ریز) یا ذخیره می‌شدند ولی هیچ‌چیز آن‌ها را
   * به هم وصل نمی‌کرد. حالا `reject` خواهرِ بعدی را از همین شناسه پیدا
   * می‌کند.
   */
  const batchId = randomUUID();

  const created = [];
  for (const variant of variants) {
    const quality = checkContentQuality(
      { title: variant.title, body: variant.body, cta: variant.cta, topic: topic || variant.title },
      channel,
      recent,
    );
    created.push(await prisma.marketingContent.create({
      data: {
        channelId: channel.id,
        type,
        topic: topic || variant.title,
        title: variant.title,
        hook: variant.hook || null,
        body: variant.body,
        cta: variant.cta || null,
        status: 'DRAFT',
        aiGenerated: true,
        aiPromptVersion: promptVersion,
        qualityScore: quality.score,
        qualityIssues: quality.issues,
        createdBy: createdBy || null,
        batchId,
        planItemId: planItemId || null,
      },
    }));
  }
  // مصرف *بعد* از ساخته شدن ثبت می‌شود: اگر تولید شکست بخورد، موضوع نباید
  // بسوزد و به ته صف برود.
  await markTopicUsed(picked?.id);
  return created;
}

/**
 * نسخه‌ی بعدیِ همان دسته — چیزی که بعد از «رد» نشان داده می‌شود.
 *
 * 🐛 پیش از این، رد کردن بن‌بست بود: `status: 'CANCELLED'` و تمام. ادمین
 * می‌ماند با هیچ، و آن روز عملاً بی‌محتوا می‌شد. در حالی که مدل چند نسخه
 * ساخته بود و هزینه‌اش هم پرداخت شده بود.
 *
 * ⚠️ فقط ردیف‌های `DRAFT` برمی‌گردند: نسخه‌ای که قبلاً رد یا منتشر شده نباید
 * دوباره پیشنهاد شود. ترتیب بر اساسِ کیفیت است، پس هر بار *بهترینِ باقی‌مانده*
 * می‌آید نه فقط بعدی.
 *
 * @returns {Promise<object|null>} ردیفِ بعدی با کانالش، یا null اگر تمام شد
 */
export async function nextFromBatch(content) {
  if (!content?.batchId) return null;
  return prisma.marketingContent.findFirst({
    where: {
      batchId: content.batchId,
      id: { not: content.id },
      status: 'DRAFT',
    },
    orderBy: [{ qualityScore: 'desc' }, { createdAt: 'asc' }],
    include: { channel: true },
  });
}

/**
 * متنِ محتوا را عوض می‌کند و کیفیتش را دوباره می‌سنجد.
 *
 * ⚠️ امتیازِ کیفیت باید *همراهِ* متن به‌روز شود. اگر فقط body عوض شود، پنل و
 * بات یک عددِ کیفیتِ کهنه نشان می‌دهند که مالِ متنِ قبلی است.
 */
export async function reviseContent(contentId, { body, title }) {
  const content = await prisma.marketingContent.findUnique({
    where: { id: contentId }, include: { channel: true },
  });
  if (!content) return null;

  const next = {
    title: title ?? content.title,
    body: body ?? content.body,
    cta: content.cta,
    topic: content.topic,
  };
  const quality = checkContentQuality(next, content.channel, []);

  return prisma.marketingContent.update({
    where: { id: contentId },
    data: {
      title: next.title,
      body: next.body,
      qualityScore: quality.score,
      qualityIssues: quality.issues,
      // ⚠️ متنِ تازه یعنی تصمیمِ قبلی دیگر معتبر نیست: محتوایی که زمان‌بندی شده
      // بود به DRAFT برمی‌گردد تا با متنِ عوض‌شده بی‌سر و صدا منتشر نشود.
      ...(['SCHEDULED', 'APPROVED'].includes(content.status)
        ? { status: 'DRAFT', scheduledAt: null }
        : {}),
    },
    include: { channel: true },
  });
}
