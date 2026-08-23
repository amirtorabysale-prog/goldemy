/**
 * Goldemy — توکن‌های چارت
 *
 * ⚠️ چرا این فایل جدا از src/index.css است:
 * lightweight-charts رنگ را به‌صورت مقدار جاوااسکریپت در آبجکت کانفیگ
 * می‌گیرد و هیچ‌وقت کلاس CSS یا متغیر @theme را نمی‌بیند. پس رنگ چارت
 * ناگزیر باید در TypeScript زندگی کند. این دوگانگی عمدی است — تلاش برای
 * «توکن کردنِ» رنگ چارت با کلاس تیلویند، بی‌نتیجه است.
 *
 * مقادیر اینجا باید با src/index.css هم‌خوان بمانند. هر جا اختلافی هست،
 * با کامنت علامت خورده.
 *
 * پیش از این، هر دو چارت (MazneChart و ArenaChart) این مقادیر را عیناً
 * تکرار می‌کردند؛ عوض کردن یکی و جا ماندن دیگری فقط وقت می‌خواست.
 */

import { ColorType } from 'lightweight-charts';

/** سطوح — همان مقادیر --color-* در index.css. */
export const CHART_SURFACE = {
  /** زمینه‌ی خودِ بوم. کمی از --color-surface-raised تیره‌تر تا چارت از کارت جدا شود. */
  background: '#171d2b',
  /** خطوط شبکه — روی --color-surface-raised نشسته‌اند. */
  grid: '#1e222d',
  /** مرز محورها — برابر --color-line. */
  border: '#2a2e39',
  /** خط نشانگر (crosshair) — برابر --color-line-loud با یک پله تیرگی بیشتر. */
  crosshair: '#3a3f4d',
  /** متن محورها — برابر --color-muted. */
  text: '#8e929e',
} as const;

/**
 * جهت بازار.
 *
 * ⚠️ اختلاف شناخته‌شده با سیستم طراحی: --color-up در index.css برابر
 * #22c55e است ولی کندل‌ها #10b981 (emerald) هستند. این اختلاف عمداً در
 * فاز ۰ حل نشد، چون یکی‌کردنشان رنگ کندل را عوض می‌کند و فاز ۰ قرار است
 * هیچ تغییر بصری ندهد. در فاز ۴ (اعمال توکن روی ناحیه‌ی چارت) یکی می‌شوند.
 */
export const CHART_MARKET = {
  up: '#10b981',
  down: '#ef4444',
} as const;

/** نشانگرها و خطوط راهنما روی چارت. */
export const CHART_MARKER = {
  /** خط قیمت ورود و اعلان‌های برند — برابر --color-brand در خانواده‌ی amber. */
  brand: '#f59e0b',
} as const;

/**
 * کانفیگ آماده‌ی چارت — همان چیزی که هر دو چارت به createChart می‌دهند.
 *
 * ⚠️ فقط لایه‌ی ظاهری. رفتار (اسکرول، مقیاس، تعامل) در خودِ کامپوننت
 * می‌ماند، چون بین دو چارت فرق دارد: چارت میدان تصمیم نباید بگذارد کاربر
 * آینده را ببیند.
 */
export const chartLayout = () => ({
  layout: {
    background: { type: ColorType.Solid, color: CHART_SURFACE.background },
    textColor: CHART_SURFACE.text,
    // قلم چارت از بدنه‌ی سایت ارث می‌برد تا عددهای محور با عددهای بقیه‌ی
    // صفحه یک‌شکل باشند.
    fontFamily: 'inherit',
  },
  grid: {
    vertLines: { color: CHART_SURFACE.grid },
    horzLines: { color: CHART_SURFACE.grid },
  },
  crosshair: {
    mode: 1 as const,
    vertLine: { color: CHART_SURFACE.crosshair, labelBackgroundColor: CHART_SURFACE.border },
    horzLine: { color: CHART_SURFACE.crosshair, labelBackgroundColor: CHART_SURFACE.border },
  },
});

/**
 * رنگ‌بندی سری کندل — هر شش خاصیت، یکسان در هر دو چارت.
 * بدنه و مرز و سایه عمداً یک رنگ‌اند: مرزِ متفاوت، کندل‌های باریک را
 * در زوم کم به یک لکه‌ی مبهم تبدیل می‌کند.
 */
export const candleColors = () => ({
  upColor: CHART_MARKET.up,
  downColor: CHART_MARKET.down,
  borderUpColor: CHART_MARKET.up,
  borderDownColor: CHART_MARKET.down,
  wickUpColor: CHART_MARKET.up,
  wickDownColor: CHART_MARKET.down,
});
