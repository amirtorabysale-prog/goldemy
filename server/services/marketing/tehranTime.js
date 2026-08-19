/**
 * Goldemy — مرکز بازاریابی هوشمند: کمکِ زمانِ Asia/Tehran
 *
 * ⚠️ اتوماسیونِ مارکتینگ (زمان‌بندی روزانه، برنامه‌ریزیِ هفتگی) باید با روز/ساعتِ
 * تهران کار کند، نه UTC خامِ سرور — وگرنه «شنبه» یا «ساعت ۹ صبح» برای ادمین
 * چیزِ دیگری می‌شود.
 */

const TZ = 'Asia/Tehran';

/** «amount غالب دو رقمی» را از Intl.DateTimeFormat.formatToParts می‌گیرد. */
function partsOf(date) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return parts;
}

const WEEKDAY_TO_JS_DAY = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** روزِ هفته (0=یکشنبه..6=شنبه، هم‌راستا با JS Date#getDay) در Asia/Tehran. */
export function tehranDayOfWeek(date = new Date()) {
  const { weekday } = partsOf(date);
  return WEEKDAY_TO_JS_DAY[weekday];
}

/** کلید روزِ تقویمی «YYYY-MM-DD» در Asia/Tehran — برای idempotency (یک بار در روز). */
export function tehranDateKey(date = new Date()) {
  const { year, month, day } = partsOf(date);
  return `${year}-${month}-${day}`;
}

/** ساعت:دقیقه در Asia/Tehran به شکل «HH:MM». */
export function tehranTimeOfDay(date = new Date()) {
  const { hour, minute } = partsOf(date);
  return `${hour}:${minute}`;
}

/**
 * شروعِ روزِ جاری (نیمه‌شبِ تهران) به‌عنوانِ UTC Date — برای شمارشِ rate-limit روزانه.
 * ⚠️ ایران از سالِ ۱۴۰۰ (۲۰۲۲) دیگر DST ندارد — افستِ ثابتِ +۰۳:۳۰ امن است.
 */
export function tehranDayStart(date = new Date()) {
  const { year, month, day } = partsOf(date);
  return new Date(`${year}-${month}-${day}T00:00:00+03:30`);
}

/**
 * نزدیک‌ترین لحظه‌ی آینده (به‌عنوانِ UTC Date) که ساعتِ تهران برابرِ "HH:MM" باشد —
 * اگر آن ساعت امروز گذشته، فردا در نظر گرفته می‌شود.
 */
export function nextTehranClockTime(hhmm, from = new Date()) {
  const [hour, minute] = String(hhmm || '09:00').split(':').map(Number);
  const { year, month, day } = partsOf(from);
  let candidate = new Date(`${year}-${month}-${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+03:30`);
  if (candidate.getTime() <= from.getTime()) {
    candidate = new Date(candidate.getTime() + 24 * 60 * 60 * 1000);
  }
  return candidate;
}
