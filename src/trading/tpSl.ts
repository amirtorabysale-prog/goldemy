import type { OrderType } from '../types';

/**
 * یک فاصله‌ی درصدی را به قیمت خروج تبدیل می‌کند.
 * خرید: سود بالا و ضرر پایین است؛ فروش دقیقاً برعکس.
 */
export function priceAtPercent(basePrice: number, percent: number, side: OrderType, kind: 'profit' | 'loss', precision = 0): number | undefined {
  if (!(basePrice > 0) || !(percent > 0) || !Number.isFinite(percent)) return undefined;
  const direction = side === 'BUY'
    ? (kind === 'profit' ? 1 : -1)
    : (kind === 'profit' ? -1 : 1);
  const factor = 10 ** Math.max(0, Math.min(8, Math.floor(precision)));
  const price = Math.round(basePrice * (1 + direction * percent / 100) * factor) / factor;
  return price > 0 ? price : undefined;
}

/** فاصله‌ی یک سطح قیمتی از ورود را به درصد تبدیل می‌کند. */
export function percentAtPrice(basePrice: number, levelPrice: number, precision = 2): number | undefined {
  if (!(basePrice > 0) || !(levelPrice > 0) || !Number.isFinite(levelPrice)) return undefined;
  const factor = 10 ** Math.max(0, Math.min(8, Math.floor(precision)));
  return Math.round(Math.abs(levelPrice - basePrice) / basePrice * 100 * factor) / factor;
}
