/**
 * Goldemy — تعریف‌های تورِ راهنمای هوگو
 *
 * جدا از src/hugo/moods.ts عمداً: آن فایل حالت‌های *همیشگیِ* هوگو را تعریف
 * می‌کند (برای واکنش به رویدادها)، این‌جا فقط شکلِ یک «قدمِ تور» است — با
 * import از moods.ts برای نوعِ HugoMood، نه تعریفِ دوباره‌اش.
 */

import type { HugoMood } from '../moods';
import type { RouteId } from '../../router';

/** جهتِ اشاره‌ی بالِ هوگو. 'auto' یعنی موتورِ موقعیت‌یابی خودش تصمیم بگیرد. */
export type PointDirection =
  | 'auto' | 'none'
  | 'up' | 'down' | 'left' | 'right'
  | 'up-left' | 'up-right' | 'down-left' | 'down-right';

export interface TourContext {
  /** برای پیامِ شرطیِ قدمِ Trade DNA — «هنوز داده کافی نداری» در برابر معرفیِ عادی. */
  totalTrades: number;
}

export interface HugoTourStep {
  id: string;
  /** اگر این قدم روی مسیرِ دیگری اجرا می‌شود، موتور قبل از نمایش به آن navigate می‌کند. */
  route: RouteId;
  /** CSS selector برای پیدا کردنِ هدف — معمولاً `[data-tour="..."]`. */
  target: string | null;
  mood: HugoMood;
  title?: string;
  message: string | ((ctx: TourContext) => string);
  pointDirection?: PointDirection;
  /**
   * قدمِ بدونِ هدف (مثلاً میان‌پرده‌ی پایانِ مرحله یا فینال) — به‌جای اسپاتلایت
   * روی چیزی، هوگو وسط/پایینِ صفحه می‌نشیند.
   */
  standalone?: boolean;
  /** دکمه‌ی CTA به‌جای دکمه‌ی معمولیِ «بعدی» — برای گذرهای بینِ مرحله‌ای. */
  cta?: string;
  /** برچسبِ گروه — فقط برای گزارش/دیباگ، در UI نشان داده نمی‌شود. */
  group: 'sidebar' | 'interstitial' | 'terminal' | 'positions' | 'finale' | 'advanced';
  /**
   * شناسه‌ی یک اثرِ جانبی که باید پیش از نمایشِ این قدم اجرا شود — مثلاً باز
   * کردنِ تبِ «تاریخچه» پیش از اسپاتلایت‌کردنش. خودِ تابع در steps.ts نیست
   * (این فایل باید داده‌ی خالص بماند)؛ App.tsx نگاشتِ id به تابع را می‌دهد.
   */
  sideEffectId?: string;
}

/** دو تورِ مستقل: شروعِ سریع (همیشه برای کاربرِ تازه) و پیشرفته (بعد از اولین معامله یا اولین درس). */
export type TourId = 'quickstart' | 'advanced';

export type TourStatus = 'not_started' | 'in_progress' | 'completed' | 'skipped';

export interface TourState {
  status: TourStatus;
  /** id قدمِ جاری — برای ازسرگیری از همان‌جا. */
  stepId: string | null;
}
