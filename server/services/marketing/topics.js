/**
 * Goldemy — موضوع‌های آماده‌ی تولیدِ محتوا
 *
 * ⚠️ بدونِ موضوع، مدل هر بار خودش انتخاب می‌کند و بعد از چند پست شروع می‌کند
 * به چرخیدن دورِ همان دو سه ایده. `recentTopics` جلوی تکرارِ *عین به عین* را
 * می‌گیرد، ولی جلوی «همیشه درباره‌ی حد ضرر» را نه.
 *
 * ⚠️ فازِ کسب‌وکار اینجا مهم است: گلدمی تازه شروع کرده، پس بذرِ اولیه سنگینِ
 * «معرفی محصول» و «اخبار» است. یک کانالِ تازه اول باید بگوید چیست.
 */

import prisma from '../../config/db.js';

/**
 * بذرِ اولیه — فقط وقتی جدول خالی است نوشته می‌شود.
 *
 * ⚠️ اینها *پیشنهاد*اند نه قفل: ادمین از بات هر کدام را می‌تواند خاموش کند یا
 * موضوعِ خودش را اضافه کند.
 */
export const SEED_TOPICS = [
  // ── معرفی محصول — فازِ شروع ──
  { type: 'PRODUCT_FEATURE', title: 'گلدمی چیست: تمرینِ معامله‌ی طلای آبشده با سرمایه‌ی تمرینی' },
  { type: 'PRODUCT_FEATURE', title: 'چرا با پولِ واقعی یاد گرفتن، گران‌ترین راهِ یادگیری است' },
  { type: 'PRODUCT_FEATURE', title: 'هوگو کیست و چطور رفتارِ معاملاتی‌ات را می‌خواند' },
  { type: 'PRODUCT_FEATURE', title: 'میدانِ تصمیم: سناریوهای واقعی، بدونِ ریسکِ واقعی' },
  { type: 'PRODUCT_FEATURE', title: 'ترمینالِ گلدمی: چارت، دفترِ سفارش و پنلِ سفارش در یک صفحه' },
  { type: 'PRODUCT_FEATURE', title: 'مسیرِ آموزش: از صفر تا اولین معامله‌ی برنامه‌دار' },
  { type: 'PRODUCT_FEATURE', title: 'پیمانِ روزانه: قبل از بازار تصمیم بگیر، نه وسطش' },
  { type: 'PRODUCT_FEATURE', title: 'تحلیلِ رفتاری: چرا همان اشتباه را تکرار می‌کنی' },

  // ── اخبار ──
  { type: 'MARKET_NEWS', title: 'مهم‌ترین خبرِ امروزِ طلا و ارز و معنی‌اش برای معامله‌گر' },
  { type: 'MARKET_NEWS', title: 'اونسِ جهانی امروز چه کرد و چرا برای مظنه مهم است' },
  { type: 'MARKET_NEWS', title: 'دلار و طلا: کدام کدام را می‌کشد' },

  // ── آموزش و ریسک ──
  { type: 'HUGO_TIP', title: 'حد ضرر را قبل از ورود بگذار، نه بعدش' },
  { type: 'RISK_MANAGEMENT', title: 'اندازه‌ی پوزیشن: چقدر از سرمایه در هر معامله' },
  { type: 'EDUCATIONAL', title: 'مظنه چیست و چه فرقی با گرمِ آبشده دارد' },
  { type: 'EDUCATIONAL', title: 'اهرم چطور هم سود را بزرگ می‌کند هم ضرر را' },
  { type: 'PSYCHOLOGY', title: 'معامله‌ی انتقامی: وقتی می‌خواهی ضررت را پس بگیری' },
];

/** یک بار در راه‌اندازی — اگر ادمین همه را پاک کرده باشد، دوباره نمی‌سازد. */
export async function seedTopicsIfEmpty() {
  const count = await prisma.marketingTopic.count();
  if (count > 0) return { skipped: 'not-empty', count };

  await prisma.marketingTopic.createMany({
    data: SEED_TOPICS.map((t) => ({ ...t, createdBy: 'seed' })),
  });
  return { created: SEED_TOPICS.length };
}

/**
 * موضوعِ بعدی برای یک نوعِ محتوا.
 *
 * ⚠️ کم‌استفاده‌ترین و قدیمی‌ترین اول. بدونِ این ترتیب، همیشه اولین ردیفِ
 * جدول انتخاب می‌شد و بقیه هیچ‌وقت نوبت نمی‌گرفتند.
 *
 * @returns {Promise<{id: string, title: string} | null>} null یعنی برای این
 *   نوع موضوعی تعریف نشده — مدل خودش انتخاب می‌کند، مثل قبل.
 */
export async function nextTopic(type) {
  const rows = await prisma.marketingTopic.findMany({
    where: { isActive: true, OR: [{ type }, { type: null }] },
    orderBy: [{ useCount: 'asc' }, { lastUsedAt: 'asc' }],
    take: 1,
  });
  return rows[0] || null;
}

export async function markTopicUsed(id) {
  if (!id) return;
  await prisma.marketingTopic.update({
    where: { id },
    data: { useCount: { increment: 1 }, lastUsedAt: new Date() },
  }).catch(() => {});
}

export async function listTopics({ type, limit = 30 } = {}) {
  return prisma.marketingTopic.findMany({
    where: { isActive: true, ...(type ? { OR: [{ type }, { type: null }] } : {}) },
    orderBy: [{ useCount: 'asc' }, { createdAt: 'desc' }],
    take: limit,
  });
}

/** @returns {Promise<{ok: true, topic: object} | {ok: false, error: string}>} */
export async function addTopic({ title, type = null, createdBy }) {
  const clean = String(title || '').trim();
  if (clean.length < 8) return { ok: false, error: 'موضوع خیلی کوتاه است.' };
  if (clean.length > 200) return { ok: false, error: 'موضوع حداکثر ۲۰۰ نویسه.' };

  const topic = await prisma.marketingTopic.create({
    data: { title: clean, type, createdBy: createdBy || null },
  });
  return { ok: true, topic };
}

export async function deactivateTopic(id) {
  return prisma.marketingTopic.update({ where: { id }, data: { isActive: false } }).catch(() => null);
}
