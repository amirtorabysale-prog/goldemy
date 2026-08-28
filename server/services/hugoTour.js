/**
 * Goldemy — وضعیت و تحلیلِ تورهای راهنمای هوگو
 *
 * ⚠️ چرا به حساب کاربر، نه فقط localStorage: پیش‌تر وضعیتِ تور فقط در مرورگر
 * بود — کاربری که دستگاه عوض می‌کرد یا مرورگرش را پاک می‌کرد، دوباره از اول
 * می‌دید، و روی یک مرورگرِ مشترک (کافی‌نت، کامپیوتر خانواده) وضعیتِ حساب قبلی
 * برای حساب تازه هم می‌ماند. حالا وضعیتِ resume همین‌جا، روی خودِ User، ذخیره
 * می‌شود؛ localStorage فقط یک کش برای رسمِ آنیِ همان تب می‌ماند
 * (src/hugo/tour/tourStorage.ts).
 *
 * ⚠️ چرا وضعیت (برای resume) و رویداد (برای تحلیل) دو چیز جدا هستند: وضعیت
 * فقط «آخرین جا» را می‌داند، رویداد افزوده‌شونده است و تاریخچه‌ی کامل را نگه
 * می‌دارد — همان تفکیکی که SiteContent/SiteContentHistory دارند.
 */

import prisma from '../config/db.js';

/**
 * یک تور به‌ازای هر بخشِ سایت. باید با TOUR_ROUTE در src/hugo/tour/types.ts
 * بخواند — tests/hugoTourState.test.js نگهبانِ همین است.
 *
 * ⚠️ 'quickstart' و 'advanced' تورهای *قدیمی*‌اند و دیگر ساخته نمی‌شوند، ولی
 * در فهرست مانده‌اند: جدولِ HugoTourEvent هنوز ردیف‌های آن‌ها را دارد و
 * summarizeTourAnalytics باید بتواند نشانشان بدهد.
 */
export const TOUR_IDS = [
  'dashboard', 'terminal', 'terminal-advanced', 'academy', 'arena', 'profile',
];
export const LEGACY_TOUR_IDS = ['quickstart', 'advanced'];
export const ALL_TOUR_IDS = [...TOUR_IDS, ...LEGACY_TOUR_IDS];
export const TOUR_STATUSES = ['not_started', 'in_progress', 'completed', 'skipped'];
/** started: شروعِ خودکار یا replay · step_viewed: هر قدم که دیده شد · completed/skipped: پایانِ تور. */
export const EVENT_TYPES = ['started', 'step_viewed', 'completed', 'skipped'];

const MAX_STEP_ID_LEN = 80;

/**
 * وضعیتِ تورها برای فرانت.
 *
 * ⚠️ ترجمه‌ی تورهای قدیمی. کاربری که quickstart را تمام کرده بود، معرفیِ
 * سایدبار و پایه‌های ترمینال را *دیده است* — اگر آن را نادیده بگیریم، با
 * اولین ورودش بعد از این تغییر هر دو تور دوباره روی صورتش باز می‌شوند. پس
 * وضعیتِ تمام‌شده‌ی تورِ قدیمی به بخش‌هایی که پوشش می‌داد منتقل می‌شود.
 *
 * فقط وقتی که هنوز hugoTourState ننوشته‌ایم؛ از اولین نوشتن به بعد، همان
 * JSON مرجع است و ستون‌های قدیمی دیگر خوانده نمی‌شوند.
 */
const LEGACY_COVERAGE = {
  quickstart: ['dashboard', 'terminal'],
  advanced: ['academy', 'arena', 'profile', 'terminal-advanced'],
};

export function readTourState(user) {
  const stored = user?.hugoTourState && typeof user.hugoTourState === 'object' ? user.hugoTourState : null;
  const out = Object.fromEntries(TOUR_IDS.map((id) => [id, { status: 'not_started', stepId: null }]));

  if (stored) {
    for (const id of TOUR_IDS) {
      const row = stored[id];
      if (!row || !TOUR_STATUSES.includes(row.status)) continue;
      out[id] = { status: row.status, stepId: row.stepId ?? null };
    }
    return out;
  }

  // ⚠️ فقط 'completed' و 'skipped' منتقل می‌شوند، نه 'in_progress': قدم‌های
  // تورِ قدیمی id هایی دارند که در تورهای تازه لزوماً وجود ندارند، و یک
  // stepId ناموجود کاربر را در حالتی گیر می‌اندازد که هیچ‌وقت باز نمی‌شود.
  for (const [legacyId, covered] of Object.entries(LEGACY_COVERAGE)) {
    const status = legacyId === 'quickstart' ? user?.hugoQuickTourStatus : user?.hugoAdvTourStatus;
    if (status !== 'completed' && status !== 'skipped') continue;
    for (const id of covered) out[id] = { status, stepId: null };
  }
  return out;
}

/** JSONِ تازه، با یک تور به‌روزشده روی وضعیتِ فعلی. */
export function stateUpdateData(user, tourId, status, stepId) {
  const current = readTourState(user);
  return {
    hugoTourState: {
      ...current,
      [tourId]: { status, stepId: stepId == null ? null : String(stepId).slice(0, MAX_STEP_ID_LEN) },
    },
  };
}

const asStepId = (v) => (v == null ? null : String(v).slice(0, MAX_STEP_ID_LEN));
const asSmallInt = (v) => (Number.isInteger(v) && v >= 0 && v <= 999 ? v : null);

export async function logTourEvent(userId, { tourId, eventType, stepId, stepIndex, totalSteps }) {
  await prisma.hugoTourEvent.create({
    data: {
      userId,
      tourId,
      eventType,
      stepId: asStepId(stepId),
      stepIndex: asSmallInt(stepIndex),
      totalSteps: asSmallInt(totalSteps),
    },
  });
}

/**
 * خلاصه‌ی تحلیلی برای پنل ادمین: به‌ازای هر تور، چند نفر شروع/تمام/رد کرده‌اند
 * و رویدادهای هر قدم چند بار دیده یا رویش رد شده‌اند.
 *
 * ⚠️ شمارشِ قدم‌ها بر اساسِ ردیف است، نه کاربرِ یکتا — یک کاربر که با دکمه‌ی
 * «قبلی» به یک قدم چند بار برگردد، چند بار شمرده می‌شود. برای «کجا بیشتر گیر
 * می‌کنند» همین کافی است؛ برای نرخِ دقیقِ کاربرِ یکتا باید DISTINCT خام نوشت که
 * فعلاً توجیهش را ندارد.
 */
export async function summarizeTourAnalytics() {
  const [totals, steps] = await Promise.all([
    prisma.hugoTourEvent.groupBy({
      by: ['tourId', 'eventType'],
      _count: { _all: true },
    }),
    prisma.hugoTourEvent.groupBy({
      by: ['tourId', 'stepId', 'eventType'],
      where: { eventType: { in: ['step_viewed', 'skipped'] }, stepId: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const byTour = Object.fromEntries(ALL_TOUR_IDS.map((id) => [id, {
    started: 0, completed: 0, skipped: 0,
    steps: {},
  }]));

  for (const row of totals) {
    const bucket = byTour[row.tourId];
    if (!bucket || !(row.eventType in bucket)) continue;
    bucket[row.eventType] = row._count._all;
  }
  for (const row of steps) {
    const bucket = byTour[row.tourId];
    if (!bucket) continue;
    const stepBucket = bucket.steps[row.stepId] ?? { viewed: 0, closedHere: 0 };
    if (row.eventType === 'step_viewed') stepBucket.viewed = row._count._all;
    else if (row.eventType === 'skipped') stepBucket.closedHere = row._count._all;
    bucket.steps[row.stepId] = stepBucket;
  }

  return ALL_TOUR_IDS.map((tourId) => {
    const b = byTour[tourId];
    return {
      tourId,
      started: b.started,
      completed: b.completed,
      skipped: b.skipped,
      completionRate: b.started > 0 ? b.completed / b.started : null,
      steps: Object.entries(b.steps)
        .map(([stepId, s]) => ({ stepId, ...s }))
        .sort((a, c) => c.viewed - a.viewed),
    };
  });
}
