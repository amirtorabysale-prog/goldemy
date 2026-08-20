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

export const TOUR_IDS = ['quickstart', 'advanced'];
export const TOUR_STATUSES = ['not_started', 'in_progress', 'completed', 'skipped'];
/** started: شروعِ خودکار یا replay · step_viewed: هر قدم که دیده شد · completed/skipped: پایانِ تور. */
export const EVENT_TYPES = ['started', 'step_viewed', 'completed', 'skipped'];

const MAX_STEP_ID_LEN = 80;

/** چهار ستونِ خامِ User را به شکلِ دو-تورِ frontend تبدیل می‌کند؛ null یعنی «هنوز شروع نشده». */
export function readTourState(user) {
  return {
    quickstart: {
      status: user?.hugoQuickTourStatus || 'not_started',
      stepId: user?.hugoQuickTourStepId ?? null,
    },
    advanced: {
      status: user?.hugoAdvTourStatus || 'not_started',
      stepId: user?.hugoAdvTourStepId ?? null,
    },
  };
}

/** فیلدهایی که برای prisma.user.update لازم است — بسته به اینکه کدام تور عوض شده. */
export function stateUpdateData(tourId, status, stepId) {
  const stepIdValue = stepId == null ? null : String(stepId).slice(0, MAX_STEP_ID_LEN);
  return tourId === 'quickstart'
    ? { hugoQuickTourStatus: status, hugoQuickTourStepId: stepIdValue }
    : { hugoAdvTourStatus: status, hugoAdvTourStepId: stepIdValue };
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

  const byTour = Object.fromEntries(TOUR_IDS.map((id) => [id, {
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

  return TOUR_IDS.map((tourId) => {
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
