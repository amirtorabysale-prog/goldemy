import type { OrderType } from '../types';

/**
 * یک فاصله‌ی درصدی را به قیمت خروج تبدیل می‌کند.
 * خرید: سود بالا و ضرر پایین است؛ فروش دقیقاً برعکس.
 */
export function priceAtPercent(basePrice: number, percent: number, side: OrderType, kind: 'profit' | 'loss'): number | undefined {
  if (!(basePrice > 0) || !(percent > 0) || !Number.isFinite(percent)) return undefined;
  const direction = side === 'BUY'
    ? (kind === 'profit' ? 1 : -1)
    : (kind === 'profit' ? -1 : 1);
  const price = Math.round(basePrice * (1 + direction * percent / 100));
  return price > 0 ? price : undefined;
}

