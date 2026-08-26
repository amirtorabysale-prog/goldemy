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

  // ── معرفی محصول، دورِ دوم ──
  { type: 'PRODUCT_FEATURE', title: 'واژه‌نامه‌ی گلدمی: هر اصطلاحی که در بازارِ طلا می‌شنوی' },
  { type: 'PRODUCT_FEATURE', title: 'چارتِ گلدمی: خط روند، فیبوناچی و کانال، روی همان قیمتِ واقعی' },
  { type: 'PRODUCT_FEATURE', title: 'دفترِ سفارش چه می‌گوید و چرا نگاه کردنش عادتِ خوبی است' },
  { type: 'PRODUCT_FEATURE', title: 'کارنامه‌ی معاملاتی: عددهایی که نمی‌شود با آن‌ها خودت را گول بزنی' },
  { type: 'PRODUCT_FEATURE', title: 'تمرینِ آزاد در برابر سناریوی آموزشی: کدام برای تو' },
  { type: 'PRODUCT_FEATURE', title: 'چرا گلدمی سیگنال نمی‌دهد و هیچ‌وقت نخواهد داد' },

  // ── آموزش ──
  { type: 'EDUCATIONAL', title: 'طلای آبشده دقیقاً چیست و چرا معیارِ بازارِ ایران است' },
  { type: 'EDUCATIONAL', title: 'عیارِ ۷۰۵ یعنی چه و چه ربطی به قیمت دارد' },
  { type: 'EDUCATIONAL', title: 'حبابِ سکه و طلا: از کجا می‌آید و چطور حساب می‌شود' },
  { type: 'EDUCATIONAL', title: 'اسپرد چیست و چرا لحظه‌ی ورود، کمی در ضرری' },
  { type: 'EDUCATIONAL', title: 'سفارشِ بازار و سفارشِ محدود: کدام کجا' },
  { type: 'EDUCATIONAL', title: 'کندل‌استیک را چطور بخوانیم، بدونِ خرافات' },
  { type: 'EDUCATIONAL', title: 'حجمِ معاملات چه چیزی را تأیید می‌کند و چه چیزی را نه' },
  { type: 'EDUCATIONAL', title: 'حمایت و مقاومت: خطی که همه می‌کشند، ولی یکسان نمی‌بینند' },
  { type: 'EDUCATIONAL', title: 'چرا اونسِ جهانی، دلار و مظنه سه عددِ جدا نیستند' },
  { type: 'EDUCATIONAL', title: 'نرخِ بهره‌ی آمریکا چطور به قیمتِ طلای تهران می‌رسد' },
  { type: 'EDUCATIONAL', title: 'تحلیلِ تکنیکال و بنیادی: کدام برای معامله‌گرِ کوتاه‌مدت' },
  { type: 'EDUCATIONAL', title: 'نسبتِ ریسک به ریوارد: عددی که پیش از ورود باید بدانی' },

  // ── مدیریت ریسک ──
  { type: 'RISK_MANAGEMENT', title: 'قاعده‌ی یک درصد: چرا حرفه‌ای‌ها کوچک وارد می‌شوند' },
  { type: 'RISK_MANAGEMENT', title: 'حد ضررِ متحرک: کِی جابه‌جایش کن، کِی دست نزن' },
  { type: 'RISK_MANAGEMENT', title: 'میانگین‌گیریِ نزولی: چرا شبیهِ نجات است و نیست' },
  { type: 'RISK_MANAGEMENT', title: 'حداکثرِ افتِ سرمایه: عددی که بقای تو را می‌گوید' },
  { type: 'RISK_MANAGEMENT', title: 'سقفِ ضررِ روزانه و اینکه چرا باید قبل از بازار تعیین شود' },
  { type: 'RISK_MANAGEMENT', title: 'چند معامله‌ی باز، هم‌زمان: ریسکشان جمع می‌شود' },

  // ── روانشناسی ──
  { type: 'PSYCHOLOGY', title: 'ترسِ از دست دادن: چرا دیر وارد می‌شوی و گران می‌خری' },
  { type: 'PSYCHOLOGY', title: 'سودِ کوچک را زود می‌بندی، ضرر را نگه می‌داری — چرا' },
  { type: 'PSYCHOLOGY', title: 'بعد از سه بردِ پشت‌سرهم، خطرناک‌ترین لحظه است' },
  { type: 'PSYCHOLOGY', title: 'وقتی حد ضرر خورد و بازار برگشت: درسِ درست چیست' },
  { type: 'PSYCHOLOGY', title: 'نگاه کردنِ مدامِ چارت چه بلایی سرِ تصمیمت می‌آورد' },
  { type: 'PSYCHOLOGY', title: 'دفترچه‌ی معاملات: تنها عادتی که واقعاً نتیجه را عوض می‌کند' },

  // ── نکته‌ی هوگو ──
  { type: 'HUGO_TIP', title: 'قبل از هر ورود، سه سؤالی که هوگو می‌پرسد' },
  { type: 'HUGO_TIP', title: 'اگر نمی‌دانی کجا خارج شوی، هنوز آماده‌ی ورود نیستی' },
  { type: 'HUGO_TIP', title: 'بازارِ بی‌جهت: بهترین معامله، معامله‌ نکردن است' },
  { type: 'HUGO_TIP', title: 'اندازه‌ی پوزیشن را از حد ضرر حساب کن، نه از دلت' },
  { type: 'HUGO_TIP', title: 'یک برنامه‌ی بد، بهتر از بی‌برنامگیِ کامل است' },
  { type: 'HUGO_TIP', title: 'اگر معامله‌ات را نمی‌توانی در یک جمله توضیح بدهی، نزن' },

  // ── اخبار ──
  { type: 'MARKET_NEWS', title: 'خلاصه‌ی هفته‌ی طلا در سه خط' },
  { type: 'MARKET_NEWS', title: 'چه چیزی این هفته می‌تواند بازار را تکان بدهد' },
  { type: 'MARKET_NEWS', title: 'بانک‌های مرکزی چقدر طلا خریدند و چرا مهم است' },

  // ── تعامل ──
  { type: 'ENGAGEMENT', title: 'بزرگ‌ترین اشتباهِ اولین معامله‌ات چه بود' },
  { type: 'ENGAGEMENT', title: 'حد ضرر می‌گذاری یا با چشم می‌بندی؟ صادق باش' },
  { type: 'QUIZ', title: 'مظنه ۴۵ میلیون است؛ گرمِ آبشده چند؟' },
  { type: 'QUIZ', title: 'با سرمایه‌ی ۱۰۰ میلیون و ریسکِ یک درصد، حد ضررت کجاست؟' },

  // ── آمار خودمان ──
  { type: 'GOLDEMY_STATS', title: 'این هفته کاربرهای گلدمی چند معامله‌ی تمرینی زدند' },
  { type: 'GOLDEMY_STATS', title: 'رایج‌ترین اشتباهی که هوگو در کارنامه‌ها می‌بیند' },
];

/**
 * موضوع‌های تازه‌ی فهرستِ بذر را اضافه می‌کند.
 *
 * ⚠️ نسخه‌ی اول فقط وقتی جدول *خالی* بود کار می‌کرد، و نتیجه‌اش این شد که هر
 * موضوعِ تازه‌ای که به `SEED_TOPICS` اضافه می‌شد هیچ‌وقت به دستِ نصبِ موجود
 * نمی‌رسید — فهرست برای همیشه روی شانزده موضوعِ روزِ اول قفل ماند.
 *
 * ⚠️ مقایسه با *عنوان* است، پس موضوعی که ادمین خاموش کرده دوباره روشن
 * نمی‌شود و موضوعِ تکراری هم ساخته نمی‌شود.
 */
export async function seedTopicsIfEmpty() {
  const existing = await prisma.marketingTopic.findMany({ select: { title: true } });
  const known = new Set(existing.map((t) => t.title.trim()));
  const missing = SEED_TOPICS.filter((t) => !known.has(t.title.trim()));

  if (!missing.length) return { skipped: 'up-to-date', count: existing.length };

  await prisma.marketingTopic.createMany({
    data: missing.map((t) => ({ ...t, createdBy: 'seed' })),
  });
  return { created: missing.length, total: existing.length + missing.length };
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
