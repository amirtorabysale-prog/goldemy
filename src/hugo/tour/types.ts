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
  /** CSS selector برای پیدا کردنِ هدف — معمولاً `[data-tour="..."]`. */
  target: string | null;
  mood: HugoMood;
  title?: string;
  message: string | ((ctx: TourContext) => string);
  pointDirection?: PointDirection;
  /**
   * قدمِ بدونِ هدف (مثلاً معرفیِ کلیِ یک بخش یا میان‌پرده‌ی پایانی) — به‌جای
   * اسپاتلایت روی چیزی، هوگو وسط/پایینِ صفحه می‌نشیند.
   */
  standalone?: boolean;
  /** دکمه‌ی CTA به‌جای دکمه‌ی معمولیِ «بعدی». */
  cta?: string;
  /**
   * شناسه‌ی یک اثرِ جانبی که باید پیش از نمایشِ این قدم اجرا شود — مثلاً باز
   * کردنِ تبِ «تاریخچه» پیش از اسپاتلایت‌کردنش. خودِ تابع در steps.ts نیست
   * (این فایل باید داده‌ی خالص بماند)؛ App.tsx نگاشتِ id به تابع را می‌دهد.
   */
  sideEffectId?: string;
}

/**
 * یک تور به‌ازای هر بخشِ سایت.
 *
 * 🐛 قبلاً دو تورِ *سراسری* بود: `quickstart` و `advanced`. هر کدام قدم‌هایی
 * روی چند مسیر داشتند و موتور با `navigate(step.route)` کاربر را وسطِ تور از
 * داشبورد به ترمینال می‌برد. دو ایراد داشت:
 *
 *   ۱. کاربر را از جایی که خودش انتخاب کرده بود می‌کند و جای دیگری می‌برد.
 *   ۲. اگر کاربر همان‌جا تور را می‌بست، *کلِ* تور `skipped` می‌شد — یعنی
 *      راهنمای ترمینال هم با آن دفن می‌شد و دیگر هیچ‌وقت اجرا نمی‌شد، حتی
 *      وقتی کاربر بعداً خودش به ترمینال می‌رفت.
 *
 * حالا هر بخش تورِ خودش را دارد و **اولین باری که کاربر واقعاً به آن بخش
 * می‌رود** اجرا می‌شود. هیچ توری کاربر را جابه‌جا نمی‌کند؛ به همین دلیل
 * `route` از خودِ قدم برداشته شد و روی *تور* نشست — یعنی قدمِ بین‌مسیری از
 * نظر تایپ هم غیرممکن است، نه اینکه فقط قرار باشد ننویسیمش.
 *
 * ⚠️ `terminal-advanced` تنها استثناست: همان بخشِ ترمینال، ولی قدم‌هایی که
 * ارزششان را فقط بعد از چند معامله می‌فهمی. با شرطِ `advancedTrigger` باز
 * می‌شود، نه با اولین بازدید.
 */
export type TourId =
  | 'dashboard'
  | 'terminal'
  | 'terminal-advanced'
  | 'academy'
  | 'arena'
  | 'profile';

/** هر تور روی کدام مسیر زندگی می‌کند — تنها جایی که تور و مسیر به هم وصل می‌شوند. */
export const TOUR_ROUTE: Record<TourId, RouteId> = {
  dashboard: 'dashboard',
  terminal: 'terminal',
  'terminal-advanced': 'terminal',
  academy: 'academy',
  arena: 'arena',
  profile: 'profile',
};

export const TOUR_IDS = Object.keys(TOUR_ROUTE) as TourId[];

/** تورهایی که با اولین بازدید باز می‌شوند. بقیه شرطِ خودشان را دارند. */
export const FIRST_VISIT_TOURS: TourId[] = TOUR_IDS.filter((id) => id !== 'terminal-advanced');

export type TourStatus = 'not_started' | 'in_progress' | 'completed' | 'skipped';

export interface TourState {
  status: TourStatus;
  /** id قدمِ جاری — برای ازسرگیری از همان‌جا. */
  stepId: string | null;
}
