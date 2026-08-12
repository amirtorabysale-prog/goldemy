/**
 * Goldemy — ماندگاری رسم‌های چارت
 *
 * تحلیلی که کاربر روی چارت می‌کشد با رفرش صفحه از بین می‌رفت. برای کسی که ده
 * دقیقه وقت گذاشته تا خط روند و سطوح را دقیق بگذارد، این یعنی از دست رفتنِ کار،
 * نه یک ناراحتیِ کوچک.
 *
 * چرا localStorage و نه دیتابیس: رسم یک یادداشت شخصیِ لحظه‌ای است و باید آنی
 * ذخیره و آنی خوانده شود — بدون رفت‌وبرگشت شبکه و بدون اینکه قطعیِ لحظه‌ایِ
 * اینترنت تحلیل کاربر را ببرد. هزینه‌اش این است که رسم‌ها بین دستگاه‌ها همگام
 * نمی‌شوند؛ اگر روزی لازم شد، همین شکلِ داده مستقیم به سرور منتقل می‌شود.
 *
 * ⚠️ نقاط با زمان ذخیره می‌شوند نه شماره‌ی کندل (به src/chart/drawings.ts نگاه
 * کن). این تنها دلیلی است که بازخوانی بعد از رفرش اصلاً معنا پیدا می‌کند.
 */

import type { Drawing, DrawingKind } from './drawings';
import { POINTS_NEEDED } from './drawings';

const KEY = 'goldemy_chart_drawings';

/**
 * سقف تعداد رسمِ ذخیره‌شده.
 *
 * localStorage سهمیه‌ی محدودی دارد و پر شدنش کل ذخیره‌سازیِ سایت را می‌شکند، نه
 * فقط رسم‌ها را. قدیمی‌ترین‌ها کنار گذاشته می‌شوند.
 */
const MAX_STORED = 200;

const KINDS: DrawingKind[] = ['trend', 'hline', 'vline', 'rect', 'fib', 'channel', 'measure', 'text'];

/**
 * اعتبارسنجی یک رسمِ خوانده‌شده.
 *
 * داده‌ی localStorage غیرقابل‌اعتماد است: هم می‌تواند از نسخه‌ی قدیمی‌تر برنامه
 * مانده باشد، هم دستکاری شده باشد. یک رکورد خراب نباید کل چارت را بشکند، پس
 * هرچه از این فیلتر رد نشود بی‌صدا کنار گذاشته می‌شود.
 */
function isValid(value: unknown): value is Drawing {
  if (!value || typeof value !== 'object') return false;
  const d = value as Record<string, unknown>;
  if (typeof d.id !== 'string' || !KINDS.includes(d.kind as DrawingKind)) return false;
  if (!Array.isArray(d.points) || d.points.length !== POINTS_NEEDED[d.kind as DrawingKind]) return false;

  return d.points.every((p: unknown) => {
    if (!p || typeof p !== 'object') return false;
    const point = p as Record<string, unknown>;
    // 🐛 نسخه‌ی قبلی به‌جای time فیلد logical داشت. آن رکوردها اینجا رد می‌شوند
    // — بازگرداندنشان ممکن نیست چون شماره‌ی کندل بدون آرایه‌ی همان لحظه معنا ندارد.
    return Number.isFinite(point.time) && Number.isFinite(point.price);
  });
}

export function loadDrawings(): Drawing[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValid).slice(-MAX_STORED) : [];
  } catch {
    return [];
  }
}

export function saveDrawings(drawings: Drawing[]): void {
  try {
    if (drawings.length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(drawings.slice(-MAX_STORED)));
  } catch {
    // سهمیه‌ی پر یا حالت ناشناس مرورگر — نبودِ ذخیره نباید رسم کردن را بشکند
  }
}
