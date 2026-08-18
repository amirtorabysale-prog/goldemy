/**
 * Goldemy — موتورِ موقعیت‌یابیِ تور
 *
 * کارش: پیدا کردنِ عنصر هدف، اسکرول‌کردن به آن اگر بیرونِ دید بود، و تصمیم
 * گرفتن دربابِ اینکه هوگو/حباب کدام سمتِ هدف بنشیند تا هم روی هدف نیفتد هم
 * از صفحه بیرون نزند. با resize/scroll دوباره اندازه می‌گیرد.
 *
 * ⚠️ 'scroll' با capture=true روی window: خودِ چارت و بخشِ موقعیت‌ها داخلِ
 * <main className="overflow-y-auto"> اسکرول می‌شوند، نه window. رویدادِ scroll
 * روی عنصر حباب نمی‌زند، ولی چون فازِ capture از window به‌سمتِ پایین طی
 * می‌شود، یک شنونده‌ی capture روی window همان رویداد را هم می‌گیرد.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TourGeometry {
  targetRect: DOMRect | null;
  placement: TourPlacement;
  ready: boolean;
  /** بعد از مهلتِ جست‌وجو پیدا نشد — قدم باید رد شود یا بدونِ هدف نشان داده شود. */
  targetMissing: boolean;
}

const FIND_RETRY_MS = 120;
const FIND_MAX_MS = 2200;
const BUBBLE_W = 300;
const BUBBLE_H = 190;

/**
 * اولین نمونه‌ی *دیده‌شونده‌ی* یک هدف.
 *
 * ⚠️ همه‌ی نمونه‌ها بررسی می‌شوند، نه فقط اولی. یک هدف می‌تواند دو بار در صفحه
 * باشد و هر بار برای یک اندازه‌ی صفحه: مثلاً `nav-terminal` هم در کشوی موبایل
 * است و هم در سایدبارِ دسکتاپ، و `terminal-orderbook` هم ستونِ دسکتاپ است و هم
 * بخشِ جمع‌شونده‌ی موبایل. با querySelector تنها، روی دسکتاپ نمونه‌ی *موبایلِ*
 * پنهان برمی‌گشت، رد می‌شد، و تور هدفش را «پیدانشده» اعلام می‌کرد.
 */
function findVisible(selector: string): HTMLElement | null {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
    return el;
  }
  return null;
}

function bestPlacement(rect: DOMRect): TourPlacement {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const space = { bottom: vh - rect.bottom, top: rect.top, left: rect.left, right: vw - rect.right };
  if (space.bottom >= BUBBLE_H) return 'bottom';
  if (space.top >= BUBBLE_H) return 'top';
  if (space.right >= BUBBLE_W) return 'right';
  if (space.left >= BUBBLE_W) return 'left';
  return space.bottom >= space.top ? 'bottom' : 'top';
}

export function useTourTarget(selector: string | null, active: boolean, reduceMotion: boolean): TourGeometry {
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [placement, setPlacement] = useState<TourPlacement>('bottom');
  const [targetMissing, setTargetMissing] = useState(false);
  const elRef = useRef<HTMLElement | null>(null);

  const measure = useCallback(() => {
    const el = elRef.current;
    if (!el || !el.isConnected) return;
    const rect = el.getBoundingClientRect();
    setTargetRect(rect);
    setPlacement(bestPlacement(rect));
  }, []);

  useEffect(() => {
    if (!active || !selector) {
      setTargetRect(null);
      setTargetMissing(false);
      elRef.current = null;
      return;
    }

    let cancelled = false;
    let elapsed = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    setTargetMissing(false);
    setTargetRect(null);

    const tryFind = () => {
      if (cancelled) return;
      const el = findVisible(selector);
      if (el) {
        elRef.current = el;
        el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center', inline: 'nearest' });
        settleTimer = setTimeout(() => { if (!cancelled) measure(); }, reduceMotion ? 50 : 420);
        return;
      }
      elapsed += FIND_RETRY_MS;
      if (elapsed >= FIND_MAX_MS) { setTargetMissing(true); return; }
      retryTimer = setTimeout(tryFind, FIND_RETRY_MS);
    };
    tryFind();

    const onResizeOrScroll = () => measure();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (settleTimer) clearTimeout(settleTimer);
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
    };
  }, [selector, active, reduceMotion, measure]);

  return { targetRect, placement, ready: !!targetRect, targetMissing };
}
