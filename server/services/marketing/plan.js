/**
 * Goldemy — برنامه‌ی هفتگیِ کانال
 *
 * `MarketingPlanItem` از روزِ اول وجود داشت و `planner.js` هر روز می‌خواندش،
 * ولی **هیچ راهی برای نوشتنش نبود** — نه در بات، نه در پنل. یعنی اتوماسیونِ
 * روزانه در عمل هیچ‌وقت روشن نمی‌شد: کلیدِ «اتوماسیون» روشن می‌شد و هیچ اتفاقی
 * نمی‌افتاد، چون جدولِ برنامه خالی بود.
 *
 * 🐛 و بعد یک سقفِ نامرئی داشت: `@@unique([channelId, dayOfWeek])` یعنی هر
 * روز **دقیقاً یک** پست. «شش پست در روز» نه سخت بود، از نظرِ ساختارِ داده
 * ناممکن بود. حالا کلید `[channelId, dayOfWeek, timeOfDay]` است: هر روز چند
 * اسلات، ولی دو اسلات سرِ یک ساعت نه.
 *
 * ⚠️ ساعت روی خودِ اسلات نشست، نه روی کانال. پیش‌تر `channel.preferredTimes`
 * بود و برنامه‌ریز فقط `times[0]` را برمی‌داشت — یعنی هرچند ساعت که ادمین
 * می‌نوشت، همه‌ی پست‌ها سرِ ساعتِ اول منتشر می‌شدند.
 *
 * ⚠️ `dayOfWeek` همان مقدارِ `Date#getDay()` است که در Asia/Tehran حساب
 * می‌شود (۰=یکشنبه). هفته‌ی *نمایشی* از شنبه شروع می‌شود؛ آن ترتیب فقط در
 * `WEEK_ORDER` زندگی می‌کند و هیچ‌وقت در دیتابیس نمی‌نشیند.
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

/**
 * سقفِ اسلات در یک روز.
 *
 * ⚠️ این عدد جلوی «اشتباهِ ادمین» را می‌گیرد نه جلوی نیازِ واقعی را. سقفِ
 * *انتشار* جای دیگری است: `channel.maxPostsPerDay` که `isRateLimited` اعمالش
 * می‌کند. اگر اسلات‌ها از آن سقف بیشتر باشند، پیش‌نویس ساخته می‌شود ولی
 * منتشر نمی‌شود — و آن سکوت گیج‌کننده است، پس `planWarnings` هشدارش می‌دهد.
 */
export const MAX_SLOTS_PER_DAY = 8;

/** "9:5" → "09:05" · ورودیِ نامعتبر → null (نه رشته‌ی خالی: دو خبرِ متفاوت‌اند). */
export function normalizeTime(raw) {
  const t = String(raw || '')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .trim();
  const m = t.match(/^(\d{1,2}):(\d{1,2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/**
 * «۹:۰۰، 18:30» → `['09:00', '18:30']` — خالص، پس بدونِ دیتابیس تست می‌شود.
 *
 * ⚠️ ورودیِ نامعتبر `null` می‌دهد نه فهرستِ خالی: «هیچ ساعتی ننوشتی» و
 * «چیزی نوشتی که ساعت نبود» دو خبرِ متفاوت‌اند و پاسخِ ادمین به هرکدام فرق
 * می‌کند.
 */
export function parseTimes(raw) {
  const parts = String(raw || '').split(/[\s,،]+/).filter(Boolean);
  if (!parts.length) return null;

  const times = [];
  for (const part of parts) {
    const t = normalizeTime(part);
    if (!t) return null;
    times.push(t);
  }
  return [...new Set(times)].sort().slice(0, MAX_SLOTS_PER_DAY);
}

/**
 * برنامه‌ی یک کانال، گروه‌بندی‌شده بر اساسِ روز و مرتب بر اساسِ ساعت.
 *
 * ⚠️ خروجی حالا **آرایه به‌ازای هر روز** است، نه یک ردیف. هر مصرف‌کننده‌ای که
 * `plan[day].contentType` می‌خواند باید عوض شود — همین یک تغییرِ شکل، دلیلِ
 * وجودِ `tests/marketingPlan.test.js` است.
 */
export async function listPlan(channelId) {
  const rows = await prisma.marketingPlanItem.findMany({
    where: { channelId },
    orderBy: [{ dayOfWeek: 'asc' }, { timeOfDay: 'asc' }],
  });

  const byDay = {};
  for (const day of WEEK_ORDER) byDay[day] = [];
  for (const row of rows) (byDay[row.dayOfWeek] ??= []).push(row);
  return byDay;
}

/**
 * یک اسلات را می‌نشاند یا به‌روز می‌کند.
 *
 * @returns {Promise<{ok:true,item:object}|{ok:false,error:string}>}
 */
export async function upsertPlanSlot(channelId, dayOfWeek, rawTime, contentType, topic) {
  const timeOfDay = normalizeTime(rawTime);
  if (!timeOfDay) {
    return { ok: false, error: 'ساعت را به شکلِ <code>09:00</code> بنویس.' };
  }

  const existing = await prisma.marketingPlanItem.count({ where: { channelId, dayOfWeek } });
  const isNew = !(await prisma.marketingPlanItem.findUnique({
    where: { channelId_dayOfWeek_timeOfDay: { channelId, dayOfWeek, timeOfDay } },
    select: { id: true },
  }));
  if (isNew && existing >= MAX_SLOTS_PER_DAY) {
    return { ok: false, error: `هر روز حداکثر ${MAX_SLOTS_PER_DAY} اسلات می‌گیرد. اول یکی را بردار.` };
  }

  const item = await prisma.marketingPlanItem.upsert({
    where: { channelId_dayOfWeek_timeOfDay: { channelId, dayOfWeek, timeOfDay } },
    create: { channelId, dayOfWeek, timeOfDay, contentType, topic: topic || null, isActive: true },
    // ⚠️ `isActive: true` در update هم لازم است: اسلاتی که قبلاً خاموش شده،
    // با انتخابِ نوعِ تازه باید دوباره روشن شود — وگرنه ادمین نوع را عوض
    // می‌کند و هیچ اتفاقی نمی‌افتد.
    update: { contentType, topic: topic || null, isActive: true },
  });
  return { ok: true, item };
}

export async function removePlanSlot(itemId) {
  return prisma.marketingPlanItem.delete({ where: { id: itemId } }).catch(() => null);
}

/** همه‌ی اسلات‌های یک روز را برمی‌دارد. */
export async function clearPlanDay(channelId, dayOfWeek) {
  return prisma.marketingPlanItem.deleteMany({ where: { channelId, dayOfWeek } });
}

/**
 * هشدارهایی که ادمین باید ببیند — تابعِ خالص، پس بدونِ دیتابیس تست می‌شود.
 *
 * ⚠️ مهم‌ترینش تناقضِ «اسلات بیشتر از سقفِ انتشار» است. بدونِ این هشدار،
 * ادمین شش اسلات می‌گذارد، شش پیش‌نویس می‌بیند، و بعد فقط سه‌تا منتشر
 * می‌شوند — بدونِ هیچ توضیحی.
 */
export function planWarnings(byDay, channel) {
  const cap = channel?.maxPostsPerDay ?? 3;
  const out = [];
  for (const day of WEEK_ORDER) {
    const slots = (byDay[day] || []).filter((s) => s.isActive);
    if (slots.length > cap) {
      out.push(`${DAY_NAMES[day]}: ${slots.length} اسلات دارد ولی سقفِ انتشارِ کانال ${cap} است.`);
    }
  }
  return out;
}
