/**
 * Goldemy — Candle Store
 *
 * کندل‌ها را پایدار می‌کند تا با ری‌استارت سرور از بین نروند.
 *
 * چرا لازم است: تا پیش از این، تاریخچه‌ی چارت فقط در حافظه‌ی پروسه بود. Railway با
 * هر استقرار جدید پروسه را از نو بالا می‌آورد، پس هر بار که تغییری منتشر می‌شد،
 * چارت همه‌ی کاربران به یک صفحه‌ی خالی برمی‌گشت.
 *
 * نوشتن‌ها عمداً «شلیک کن و فراموش کن» هستند: اگر دیتابیس لحظه‌ای در دسترس نباشد،
 * چارت زنده نباید متوقف شود — بدترین حالت این است که یک کندل ذخیره نشود.
 */

import { MAX_CANDLES } from '../types.js';

/** هر چند کندل یک‌بار، ردیف‌های قدیمی هرس می‌شوند (نه در هر نوشتن). */
const PRUNE_EVERY = 50;

let writesSincePrune = 0;

/** آخرین کندل‌های ذخیره‌شده، به ترتیب زمانی صعودی. */
export async function loadRecentCandles(prisma, limit = MAX_CANDLES) {
  const rows = await prisma.marketCandle.findMany({
    orderBy: { time: 'desc' },
    take: limit,
  });
  return rows
    .reverse()
    .map((r) => ({ time: r.time, open: r.open, high: r.high, low: r.low, close: r.close }));
}

/**
 * یک کندلِ بسته‌شده را ذخیره می‌کند.
 * upsert است چون در شرایط نادر (ری‌استارت درست در مرز یک کندل) ممکن است
 * همان ثانیه دوباره نوشته شود.
 */
export async function saveCandle(prisma, candle) {
  const data = {
    open: Math.round(candle.open), high: Math.round(candle.high),
    low: Math.round(candle.low), close: Math.round(candle.close),
  };
  await prisma.marketCandle.upsert({
    where: { time: candle.time },
    create: { time: candle.time, ...data },
    update: data,
  });

  if (++writesSincePrune >= PRUNE_EVERY) {
    writesSincePrune = 0;
    await pruneCandles(prisma);
  }
}

/** فقط MAX_CANDLES کندل آخر نگه داشته می‌شود تا جدول بی‌نهایت رشد نکند. */
export async function pruneCandles(prisma, keep = MAX_CANDLES) {
  const cutoff = await prisma.marketCandle.findMany({
    orderBy: { time: 'desc' },
    skip: keep,
    take: 1,
    select: { time: true },
  });
  if (cutoff.length === 0) return 0;
  const { count } = await prisma.marketCandle.deleteMany({ where: { time: { lte: cutoff[0].time } } });
  return count;
}
