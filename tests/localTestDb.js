/**
 * دیتابیسِ تست — فقط محلی.
 *
 * 🔴 **این تست‌ها روی دیتابیسِ تولید اجرا می‌شدند.** `server/config/db.js` یک
 * PrismaClient می‌سازد و Prisma اگر `DATABASE_URL` در محیط نباشد خودش `.env` را
 * می‌خواند — و `.env` ِ ماشینِ توسعه به دیتابیسِ Railway اشاره می‌کند. هر
 * `npm test` کاربرِ تستی، دیتاست، سناریو و رخدادِ تستی در تولید می‌ساخت و پاک
 * می‌کرد، و `seedEducation.test.js` دوره‌ی `trend-basics` را — با پیشرفتِ کاربرانش
 * که cascade پاک می‌شد — حذف و از نو می‌ساخت. ۱۴ سپتامبر ۲۰۲۶ وقتی ستونِ تازه‌ای
 * هنوز در تولید نبود، ساختِ دوباره وسطِ راه شکست خورد و همین لو رفت.
 *
 * حالا تست فقط وقتی به دیتابیس وصل می‌شود که `DATABASE_URL` **صریحاً در محیطِ
 * همین پروسه** باشد و به خودِ همین ماشین اشاره کند. `.env` هیچ‌وقت کافی نیست.
 */

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export function localDatabaseUrl(env = process.env) {
  const url = env.DATABASE_URL;
  if (!url) return null;
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname) ? url : null;
  } catch {
    return null;
  }
}

export const SKIP_REASON = 'دیتابیسِ محلی نیست — DATABASE_URL باید صریحاً به localhost اشاره کند (هرگز تولید)';

/** PrismaClient ِ محلی، یا null اگر دیتابیسِ امنی در دسترس نیست. */
export async function localTestPrisma() {
  if (!localDatabaseUrl()) return null;
  try {
    const { default: prisma } = await import('../server/config/db.js');
    await prisma.$queryRaw`SELECT 1`;
    return prisma;
  } catch {
    return null;
  }
}
