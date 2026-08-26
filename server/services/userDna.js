/**
 * Goldemy — ساختنِ ردیفِ DNA کاربر، بدونِ رقابت
 *
 * 🐛 چرا این فایل هست: ردیفِ `UserTradingDNA` تنبل ساخته می‌شود و سه جای
 * متفاوت این کار را می‌کردند — `hydrateUserState`، `MemoryEngine.getUserDNA`،
 * و `upsert`ِ داخلِ تراکنشِ تسویه. دو تای اول P2002 را می‌گرفتند، سومی نه.
 * نتیجه: وقتی کاربری *در همان لحظه* که اولین معامله‌اش تسویه می‌شد وارد
 * می‌شد، هر دو مسیر «ردیف نیست» را می‌دیدند و تراکنشِ تسویه با
 * «Unique constraint failed on the fields: (userId)» می‌افتاد.
 *
 * ⚠️ **این تابع هرگز نباید داخلِ یک تراکنش صدا زده شود.** در پستگرس، هر خطای
 * کوئری کلِ تراکنش را abort می‌کند؛ پس «create کن، اگر P2002 داد بی‌خیال»
 * داخلِ تراکنش قابلِ جبران نیست. راهش این است که ردیف *پیش از* شروعِ تراکنش
 * تضمین شود و آن‌وقت `upsert`ِ داخلِ تراکنش همیشه شاخه‌ی update را بگیرد.
 */

/**
 * ردیفِ DNA را تضمین می‌کند و برمی‌گرداند.
 *
 * ⚠️ مسیرِ معمولی هیچ نوشتنی ندارد: اول خوانده می‌شود و فقط اگر واقعاً نبود
 * ساخته می‌شود. در تستِ بارِ ۵۰۰ کاربره، نسخه‌ای که هر ورود را به یک upsert
 * تبدیل کرد، طوفانِ نوشتن راه انداخت و سرور را زمین زد.
 *
 * @param {import('@prisma/client').PrismaClient} prisma کلاینتِ *بیرون از* تراکنش
 */
export async function ensureUserDna(prisma, userId) {
  const existing = await prisma.userTradingDNA.findUnique({ where: { userId } });
  if (existing) return existing;

  try {
    return await prisma.userTradingDNA.create({ data: { userId } });
  } catch (err) {
    // کسِ دیگری در همین فاصله ساختش — همان را برمی‌داریم. هر خطای دیگری
    // واقعاً خطاست و باید بالا برود.
    if (err?.code !== 'P2002') throw err;
    return prisma.userTradingDNA.findUnique({ where: { userId } });
  }
}
