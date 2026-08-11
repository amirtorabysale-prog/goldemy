/**
 * Goldemy — مهاجرت یک‌بارمصرفِ واحد معامله: مثقال ← گرم
 *
 * پیش‌تر واحد حجم «مثقال» بود و قیمتِ همه‌ی محاسبات «مظنه» (بهای هر مثقال).
 * کوچک‌ترین معامله‌ی ممکن ده‌ها میلیون تومان می‌شد. حالا واحد «گرم» است و
 * قیمت «بهای هر گرم»، و موجودی اولیه از ۲۵۰ به ۲۵ میلیون کاهش یافته.
 *
 * داده‌ی قدیمی باید تبدیل شود، نه پاک. دو ضریب در کارند:
 *
 * ۱. تغییر واحد: حجم × ۴٫۶۰۸۳ و قیمت ÷ ۴٫۶۰۸۳.
 *    حاصل‌ضربشان (ارزش معامله) دست‌نخورده می‌ماند — همین است که تبدیل را دقیق
 *    و بی‌خطر می‌کند، نه تقریبی.
 *
 * ۲. تغییر مقیاس حساب: سرمایه‌ی اولیه یک‌دهم شده، پس حجم و سود/زیانِ تاریخی هم
 *    یک‌دهم می‌شوند تا نسبت‌ها عوض نشوند.
 *
 * نتیجه‌ی ریاضی: موجودی هر کاربر دقیقاً یک‌دهمِ قبل می‌شود و نرخ برد، الگوی
 * رفتاری و کل تاریخچه‌اش معنای قبلی‌اش را نگه می‌دارد.
 *
 *   موجودی = سرمایه‌ی اولیه + سود − ارزش پوزیشن‌های باز
 *          = ۲۵ + سود/۱۰ − ارزش/۱۰ = (۲۵۰ + سود − ارزش) / ۱۰ ✓
 */

import { GRAMS_PER_MESGHAL } from './portfolio.js';

/** کلیدی که نشان می‌دهد این مهاجرت قبلاً اجرا شده. */
const META_KEY = 'tradingUnit';
const TARGET_UNIT = 'gram';

/** سرمایه‌ی اولیه ۲۵۰ به ۲۵ میلیون رسید، یعنی کل حساب یک‌دهم می‌شود. */
const ACCOUNT_SCALE = 10;

const toGramPrice = (v) => (v === null || v === undefined ? v : Math.round(Number(v) / GRAMS_PER_MESGHAL));

/**
 * اگر قبلاً اجرا نشده باشد، داده‌ها را از مثقال به گرم می‌برد.
 * برمی‌گرداند: چه چیزی تغییر کرد (برای لاگ)، یا null اگر لازم نبوده.
 */
export async function migrateToGramUnits(prisma) {
  const marker = await prisma.appMeta.findUnique({ where: { key: META_KEY } });
  if (marker?.value === TARGET_UNIT) return null;

  const [trades, candles] = await Promise.all([
    prisma.trade.findMany({
      select: { id: true, goldAmount: true, entryPrice: true, exitPrice: true, pnl: true, takeProfit: true, stopLoss: true },
    }),
    prisma.marketCandle.findMany(),
  ]);

  await prisma.$transaction(async (tx) => {
    for (const t of trades) {
      await tx.trade.update({
        where: { id: t.id },
        data: {
          // حجم: مثقال → گرم، و بعد یک‌دهم شدنِ مقیاس حساب
          goldAmount: Math.round((t.goldAmount * GRAMS_PER_MESGHAL / ACCOUNT_SCALE) * 10_000) / 10_000,
          entryPrice: toGramPrice(t.entryPrice),
          exitPrice: toGramPrice(t.exitPrice),
          takeProfit: toGramPrice(t.takeProfit),
          stopLoss: toGramPrice(t.stopLoss),
          // سود/زیان یک عدد تومانی است؛ فقط مقیاس حساب رویش اثر دارد، نه واحد.
          pnl: t.pnl === null || t.pnl === undefined ? t.pnl : Math.round(t.pnl / ACCOUNT_SCALE),
        },
      });
    }

    // کندل‌ها فقط قیمت‌اند: تغییر واحد رویشان اثر دارد، مقیاس حساب نه.
    // شکل نمودار عیناً حفظ می‌شود، فقط محور قیمت عوض می‌شود.
    for (const c of candles) {
      await tx.marketCandle.update({
        where: { time: c.time },
        data: {
          open: toGramPrice(c.open), high: toGramPrice(c.high),
          low: toGramPrice(c.low), close: toGramPrice(c.close),
        },
      });
    }

    await tx.appMeta.upsert({
      where: { key: META_KEY },
      create: { key: META_KEY, value: TARGET_UNIT },
      update: { value: TARGET_UNIT },
    });
  });

  return { trades: trades.length, candles: candles.length };
}
