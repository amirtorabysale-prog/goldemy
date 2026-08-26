/**
 * Goldemy — برنامه‌ی هفتگیِ کانال
 *
 * `MarketingPlanItem` از روزِ اول وجود داشت و `planner.js` هر روز می‌خواندش،
 * ولی **هیچ راهی برای نوشتنش نبود** — نه در بات، نه در پنل. یعنی اتوماسیونِ
 * روزانه در عمل هیچ‌وقت روشن نمی‌شد: کلیدِ «اتوماسیون» روشن می‌شد و هیچ اتفاقی
 * نمی‌افتاد، چون جدولِ برنامه خالی بود و `planItems` همیشه صفر ردیف برمی‌گرداند.
 *
 * ⚠️ `@@unique([channelId, dayOfWeek])` یعنی هر روزِ هفته برای هر کانال دقیقاً
 * یک ردیف دارد. پس «تنظیمِ روز» همیشه upsert است، نه create.
 *
 * ⚠️ `dayOfWeek` همان مقدارِ `Date#getDay()` است که در Asia/Tehran حساب
 * می‌شود (۰=یکشنبه). هفته‌ی *نمایشی* از شنبه شروع می‌شود؛ آن ترتیب فقط در
 * `WEEK_ORDER` زندگی می‌کند و هیچ‌وقت در دیتابیس ننشیند.
 */

import prisma from '../../config/db.js';

export const DAY_NAMES = {
  6: 'شنبه',
  0: 'یک‌شنبه',
  1: 'دوشنبه',
  2: 'سه‌شنبه',
  3: 'چهارشنبه',
  4: 'پنج‌شنبه',
  5: 'جمعه',
};

/** ترتیبِ هفته‌ی ایرانی — فقط برای نمایش. */
export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

export async function listPlan(channelId) {
  const rows = await prisma.marketingPlanItem.findMany({ where: { channelId } });
  return Object.fromEntries(rows.map((r) => [r.dayOfWeek, r]));
}

export async function setPlanDay(channelId, dayOfWeek, contentType) {
  return prisma.marketingPlanItem.upsert({
    where: { channelId_dayOfWeek: { channelId, dayOfWeek } },
    create: { channelId, dayOfWeek, contentType, isActive: true },
    // ⚠️ `isActive: true` در update هم لازم است: روزی که قبلاً خاموش شده،
    // با انتخابِ نوعِ تازه باید دوباره روشن شود — وگرنه ادمین نوع را عوض
    // می‌کند و هیچ اتفاقی نمی‌افتد.
    update: { contentType, isActive: true },
  });
}

export async function clearPlanDay(channelId, dayOfWeek) {
  return prisma.marketingPlanItem
    .delete({ where: { channelId_dayOfWeek: { channelId, dayOfWeek } } })
    .catch(() => null);
}

/**
 * ساعت‌های انتشارِ کانال.
 *
 * ⚠️ اولین ساعت است که برنامه‌ریزِ روزانه برای زمان‌بندیِ خودکار برمی‌دارد
 * (`planner.js` → `nextScheduledAt`). بقیه فقط وقتی به کار می‌آیند که ادمین
 * دکمه‌ی «زمان‌بندی» را بزند و نزدیک‌ترینشان انتخاب شود.
 *
 * @returns {Promise<{ok: true, times: string[]} | {ok: false, error: string}>}
 */
/**
 * «۹:۰۰، 18:30» → `['09:00', '18:30']` — خالص، پس بدونِ دیتابیس تست می‌شود.
 *
 * ⚠️ ورودیِ نامعتبر `null` می‌دهد نه فهرستِ خالی: «هیچ ساعتی ننوشتی» و
 * «چیزی نوشتی که ساعت نبود» دو خبرِ متفاوت‌اند و پاسخِ ادمین به هرکدام فرق
 * می‌کند.
 */
export function parseTimes(raw) {
  const parts = String(raw || '')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .split(/[\s,،]+/)
    .filter(Boolean);
  if (!parts.length) return null;

  const times = [];
  for (const t of parts) {
    const m = t.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h > 23 || min > 59) return null;
    times.push(`${String(h).padStart(2, '0')}:${m[2]}`);
  }
  return [...new Set(times)].sort().slice(0, 10);
}

export async function setPreferredTimes(channelId, raw) {
  const times = parseTimes(raw);
  if (!times) {
    return { ok: false, error: 'ساعت را به شکلِ <code>09:00</code> بنویس. چندتا را با فاصله یا ویرگول جدا کن.' };
  }

  await prisma.marketingChannel.update({
    where: { id: channelId },
    data: { preferredTimes: times },
  });
  return { ok: true, times };
}
