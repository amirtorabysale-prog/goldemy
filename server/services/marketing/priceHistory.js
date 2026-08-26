/**
 * Goldemy — تاریخچه‌ی قیمتِ *واقعی*
 *
 * ⚠️ چرا این و نه `MarketCandle`: آن یکی خروجیِ شبیه‌سازِ ترمینال است
 * (`marketEngine.js` با ثابت‌های نوسانِ خودش کندل می‌سازد و فقط لنگرش قیمتِ
 * واقعی است). گذاشتنِ آن روی یک پستِ عمومی یعنی انتشارِ نموداری که شبیه‌سازی
 * است ولی مثل بازارِ واقعی به نظر می‌رسد. خودِ پروژه هم نسبت به همین حساس بوده
 * — `routes/admin.js`: «منبع در خود دیتاست برچسب می‌خورد تا هیچ‌وقت وانمود
 * نشود مظنه است.»
 *
 * ⚠️ فقط قیمتِ `upstream` ثبت می‌شود. قیمتِ بذر (seed) عددِ ثابتِ کد است و یک
 * نمودارِ صافِ ساختگی می‌سازد.
 */

import prisma from '../../config/db.js';
import { marketSnapshot } from './marketSnapshot.js';

/** یک نقطه در هر پانزده دقیقه — برای نموداری که چند روز را نشان می‌دهد کافی است. */
export const SAMPLE_SECONDS = 15 * 60;

/** بیش از این، نمودارِ کارت هم بی‌معنی می‌شود و هم جدول بی‌دلیل بزرگ. */
const RETENTION_DAYS = 90;

const bucket = (ms = Date.now()) => Math.floor(ms / 1000 / SAMPLE_SECONDS) * SAMPLE_SECONDS;

/**
 * نقطه‌ی همین لحظه را ثبت می‌کند (اگر قیمتِ واقعی در دسترس باشد).
 *
 * ⚠️ `upsert` روی کلیدِ زمان: چند تیک در یک بازه‌ی پانزده‌دقیقه‌ای فقط همان یک
 * ردیف را به‌روز می‌کنند. یعنی این تابع را می‌شود بی‌خطر مکرر صدا زد.
 */
export async function recordPricePoint(now = Date.now()) {
  const snap = marketSnapshot();
  if (!snap.gram || !snap.mazne) return { skipped: 'no-real-price' };

  const time = bucket(now);
  const data = { gram: snap.gram, mazne: snap.mazne, usd: snap.usdIrt || null };

  await prisma.priceHistoryPoint.upsert({ where: { time }, create: { time, ...data }, update: data });
  return { time };
}

/** ردیف‌های کهنه — جدا از نوشتن صدا زده می‌شود تا هر تیک یک DELETE نزند. */
export async function prunePriceHistory(now = Date.now()) {
  const cutoff = bucket(now) - RETENTION_DAYS * 24 * 3600;
  const { count } = await prisma.priceHistoryPoint.deleteMany({ where: { time: { lt: cutoff } } });
  return count;
}

/**
 * سری برای نمودارِ کارت.
 *
 * @returns {Promise<{points: number[], changePercent: number|null, hours: number}>}
 *   `points` مقدارِ گرم به تومان است، از قدیم به جدید. اگر داده‌ی کافی نباشد
 *   آرایه‌ی خالی برمی‌گردد — و کارت بی‌نمودار می‌ماند، که بهتر از نمودارِ
 *   دوـنقطه‌ایِ بی‌معنی است.
 */
export async function priceSeries({ hours = 72, minPoints = 6 } = {}) {
  const since = Math.floor(Date.now() / 1000) - hours * 3600;

  // ⚠️ نمودار یک تزئین است، نه محتوا. اگر دیتابیس در دسترس نباشد، صفحه‌ی قیمت
  // باید بدونِ نمودار بالا بیاید — نه اینکه کلِ صفحه‌ی عمومی به‌خاطر نبودِ یک
  // نمودار ۵۰۰ بدهد.
  const rows = await prisma.priceHistoryPoint.findMany({
    where: { time: { gte: since } },
    orderBy: { time: 'asc' },
    select: { gram: true },
  }).catch((err) => {
    console.error('[price-history] خواندنِ سری ناموفق', err?.message);
    return [];
  });

  if (rows.length < minPoints) return { points: [], changePercent: null, hours };

  const points = rows.map((r) => r.gram);
  const first = points[0];
  const last = points[points.length - 1];
  const changePercent = first > 0 ? ((last - first) / first) * 100 : null;

  return { points, changePercent, hours };
}
