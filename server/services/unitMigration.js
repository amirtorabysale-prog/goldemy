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
 *
 * ⚠️ چرا SQL انبوه و نه حلقه‌ی Prisma:
 * نسخه‌ی اول این فایل برای هر ردیف یک `update` جدا می‌زد. با MAX_CANDLES = ۳۰۰۰،
 * این یعنی تا سه هزار رفت‌وبرگشت به دیتابیس داخل یک تراکنش تعاملی — و مهلت
 * پیش‌فرض تراکنش در Prisma ۵ ثانیه است. تراکنش timeout می‌خورد، کامل rollback
 * می‌شد، و چون خطا فقط لاگ می‌شد، سرور بلافاصله کندل‌های مقیاس *قدیم* را
 * بارگذاری می‌کرد: محور قیمت از ۱۸ تا ۱۱۰ میلیون کش می‌آمد و کندل‌های واقعی
 * به یک خط باریک له می‌شدند. حالا هر جدول با یک دستور تبدیل می‌شود.
 */

import { GRAMS_PER_MESGHAL } from './portfolio.js';

/** کلیدی که نشان می‌دهد این مهاجرت قبلاً اجرا شده. */
const META_KEY = 'tradingUnit';
const TARGET_UNIT = 'gram';

/** سرمایه‌ی اولیه ۲۵۰ به ۲۵ میلیون رسید، یعنی کل حساب یک‌دهم می‌شود. */
export const ACCOUNT_SCALE = 10;

/** حتی با SQL انبوه هم مهلت صریح می‌گذاریم تا شکست خاموش تکرار نشود. */
const TX_TIMEOUT_MS = 30_000;

/**
 * مرجعِ ریاضیِ تبدیل، به‌صورت تابع خالص.
 *
 * SQL پایین باید دقیقاً همین کار را بکند؛ تست‌ها این تابع را می‌سنجند و یک
 * آزمون جداگانه روی دیتابیس واقعی، برابری این دو را تأیید می‌کند.
 */
export function convertTrade(trade) {
  const toGramPrice = (v) => (v === null || v === undefined ? v : Math.round(Number(v) / GRAMS_PER_MESGHAL));
  return {
    ...trade,
    // حجم: مثقال → گرم، و بعد یک‌دهم شدنِ مقیاس حساب
    goldAmount: Math.round((trade.goldAmount * GRAMS_PER_MESGHAL / ACCOUNT_SCALE) * 10_000) / 10_000,
    entryPrice: toGramPrice(trade.entryPrice),
    exitPrice: toGramPrice(trade.exitPrice),
    takeProfit: toGramPrice(trade.takeProfit),
    stopLoss: toGramPrice(trade.stopLoss),
    // سود/زیان یک عدد تومانی است؛ فقط مقیاس حساب رویش اثر دارد، نه واحد.
    pnl: trade.pnl === null || trade.pnl === undefined ? trade.pnl : Math.round(trade.pnl / ACCOUNT_SCALE),
  };
}

/** همان تبدیل، برای کندل‌ها: فقط قیمت است، پس فقط ضریب واحد اثر دارد. */
export function convertCandle(candle) {
  const toGramPrice = (v) => Math.round(Number(v) / GRAMS_PER_MESGHAL);
  return {
    ...candle,
    open: toGramPrice(candle.open), high: toGramPrice(candle.high),
    low: toGramPrice(candle.low), close: toGramPrice(candle.close),
  };
}

/**
 * اگر قبلاً اجرا نشده باشد، داده‌ها را از مثقال به گرم می‌برد.
 * برمی‌گرداند: چه چیزی تغییر کرد (برای لاگ)، یا null اگر لازم نبوده.
 *
 * خطا را عمداً بالا می‌فرستد. فراخوان باید بداند مهاجرت شکست خورده، چون
 * ادامه دادن با دیتابیسِ نیمه‌تبدیل‌شده بدتر از بالا نیامدن است.
 */
export async function migrateToGramUnits(prisma) {
  const marker = await prisma.appMeta.findUnique({ where: { key: META_KEY } });
  if (marker?.value === TARGET_UNIT) return null;

  // ROUND روی numeric انجام می‌شود تا رفتارش با Math.round بالا یکی باشد؛
  // اعداد ثابت‌اند و از ورودی کاربر نمی‌آیند، پس درج مستقیمشان بی‌خطر است.
  const G = GRAMS_PER_MESGHAL;
  const S = ACCOUNT_SCALE;

  const [trades, candles] = await prisma.$transaction(async (tx) => {
    const tradeCount = await tx.$executeRawUnsafe(`
      UPDATE "Trade" SET
        "goldAmount" = ROUND(("goldAmount" * ${G} / ${S})::numeric, 4),
        "entryPrice" = ROUND("entryPrice"::numeric / ${G}),
        "exitPrice"  = ROUND("exitPrice"::numeric  / ${G}),
        "takeProfit" = ROUND("takeProfit"::numeric / ${G}),
        "stopLoss"   = ROUND("stopLoss"::numeric   / ${G}),
        "pnl"        = ROUND("pnl"::numeric        / ${S})
    `);

    // کندل‌ها فقط قیمت‌اند: تغییر واحد رویشان اثر دارد، مقیاس حساب نه.
    // شکل نمودار عیناً حفظ می‌شود، فقط محور قیمت عوض می‌شود.
    const candleCount = await tx.$executeRawUnsafe(`
      UPDATE "MarketCandle" SET
        "open"  = ROUND("open"::numeric  / ${G}),
        "high"  = ROUND("high"::numeric  / ${G}),
        "low"   = ROUND("low"::numeric   / ${G}),
        "close" = ROUND("close"::numeric / ${G})
    `);

    await tx.appMeta.upsert({
      where: { key: META_KEY },
      create: { key: META_KEY, value: TARGET_UNIT },
      update: { value: TARGET_UNIT },
    });

    return [tradeCount, candleCount];
  }, { timeout: TX_TIMEOUT_MS });

  return { trades, candles };
}
