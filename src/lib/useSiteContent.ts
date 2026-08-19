/**
 * Goldemy — خواندنِ محتوای «مدیریت محتوا و ظاهر» در فرانت‌اند
 *
 * ⚠️ فال‌بکِ امن دو لایه است:
 *   ۱. سرور همیشه هر کلیدِ رجیستری‌شده را برمی‌گرداند — حتی اگر دیتابیس در
 *      دسترس نباشد، مقدار پیش‌فرضِ کدِ سرور (siteContentRegistry.js) می‌آید.
 *   ۲. اگر خودِ درخواست هم شکست بخورد (قطعیِ کاملِ شبکه)، `items` می‌شود null
 *      و مصرف‌کننده باید از روی همان مقادیرِ هاردکدِ خودش (که این سیستم جایگزینش
 *      کرده) رندر کند — دقیقاً همان چیزی که پیش از این سیستم روی صفحه بود.
 *
 * پس هر کامپوننتِ مصرف‌کننده باید همیشه یک فال‌بکِ محلی برای هر کلید بنویسد؛
 * این هوک هرگز replace کامل نمی‌کند، فقط override می‌کند.
 */

import { useEffect, useState } from 'react';
import { BACKEND_URL } from './constants';

export type SiteContentItems = Record<string, unknown>;

export function useSiteContent(namespace: string) {
  const [items, setItems] = useState<SiteContentItems | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`${BACKEND_URL}/api/content/${namespace}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (!cancelled) setItems(data?.items ?? null); })
      .catch(() => { if (!cancelled) setItems(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [namespace]);

  return { items, loading };
}

/** خواندنِ یک کلید با فال‌بکِ اجباری — الگوی استانداردِ همه‌ی مصرف‌کننده‌ها. */
export function pick<T>(items: SiteContentItems | null, key: string, fallback: T): T {
  if (!items || !(key in items)) return fallback;
  const value = items[key];
  return (value === undefined || value === null ? fallback : (value as T));
}
