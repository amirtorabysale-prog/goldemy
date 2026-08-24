import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

/**
 * استخرِ اتصال، با مقدارِ صریح.
 *
 * 🐛 پیش‌تر هیچ‌جا تعیین نشده بود — نه این‌جا و نه در DATABASE_URL — پس Prisma
 * روی پیش‌فرضِ محافظه‌کارانه‌اش می‌ماند. زیر بار، درخواست‌ها پشتِ گرفتنِ اتصال
 * صف می‌کشیدند و با P2024 («Timed out fetching a new connection») می‌شکستند،
 * که در پنل سلامت هم زیر یک عنوانِ بی‌محتوا گم می‌شد.
 *
 * ⚠️ اگر خودت در DATABASE_URL مقدار گذاشته باشی، دست نمی‌خورد — این فقط یک
 * کفِ امن است، نه بازنویسیِ تصمیمِ تو. سقفِ اتصالِ خودِ Postgres را هم در نظر
 * بگیر: مجموعِ اتصال‌های همه‌ی instanceها نباید از آن بیشتر شود.
 *
 * عدد ۵۰ از روی اندازه‌گیری انتخاب شده، نه حدس: max_connections این دیتابیس
 * ۵۰۰ است و پیش‌فرضِ Prisma روی یک ماشینِ دو‌هسته‌ای فقط ۵ اتصال می‌شود — با
 * ۵۰۰ کاربر همزمان، درخواست‌ها پشتِ همان ۵ اتصال صف می‌کشیدند.
 */
function withPoolDefaults(rawUrl) {
  if (!rawUrl) return rawUrl;
  try {
    const url = new URL(rawUrl);
    if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '50');
    if (!url.searchParams.has('pool_timeout')) url.searchParams.set('pool_timeout', '20');
    return url.toString();
  } catch {
    // آدرسِ غیرقابل‌تجزیه را دست‌نخورده رد می‌کنیم؛ خطایش را خودِ Prisma بدهد.
    return rawUrl;
  }
}

const prisma = globalForPrisma.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  datasources: { db: { url: withPoolDefaults(process.env.DATABASE_URL) } },
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;