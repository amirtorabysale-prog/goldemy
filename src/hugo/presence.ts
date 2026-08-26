/**
 * Goldemy — زندگیِ خردِ هوگو: پلک و نگاه
 *
 * تفاوتِ یک شخصیت با یک آیکن، همین چیزهای ریز است. صورتِ هوگو تا امروز فقط
 * وقتی تکان می‌خورد که یک رویدادِ رسمی رخ می‌داد؛ بینِ رویدادها یک ماسکِ ثابت
 * بود.
 *
 * ⚠️ **هر دو حالت در سطحِ ماژول‌اند، نه در خودِ کامپوننت.** هوگو *یک* شخصیت
 * است و ممکن است هم‌زمان در سه جای صفحه دیده شود (هدر، حبابِ گفت‌وگو، کارت).
 * اگر هرکدام تایمرِ خودش را داشت، سه هوگو با پلک‌های ناهماهنگ می‌دیدی — که
 * دقیقاً همان چیزی است که توهمِ «یک موجود» را می‌شکند. یک تایمر، چند مشترک.
 *
 * ⚠️ و یک شنودِ `pointermove` هست، نه یکی به‌ازای هر آواتار — با throttle روی
 * فریمِ نمایش. شنودِ ماوس روی صفحه‌ای که یک چارتِ زنده دارد، جایی است که
 * سهل‌انگاری مستقیم به کندیِ محسوس تبدیل می‌شود.
 */

import { useEffect, useState } from 'react';

// ══════════════════════════════════════════════
// پلک
// ══════════════════════════════════════════════

/** چقدر چشم بسته می‌ماند. کمتر از این دیده نمی‌شود، بیشتر از این خواب‌آلود است. */
const BLINK_MS = 130;
const BLINK_MIN_GAP = 2800;
const BLINK_MAX_GAP = 7000;

let blinking = false;
const blinkSubs = new Set<(v: boolean) => void>();
let blinkTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleBlink() {
  const gap = BLINK_MIN_GAP + Math.random() * (BLINK_MAX_GAP - BLINK_MIN_GAP);
  blinkTimer = setTimeout(() => {
    setBlink(true);
    blinkTimer = setTimeout(() => {
      setBlink(false);
      // گاهی دوتایی — پلکِ کاملاً منظم، خودش مصنوعی به نظر می‌رسد.
      if (Math.random() < 0.22) {
        blinkTimer = setTimeout(() => {
          setBlink(true);
          blinkTimer = setTimeout(() => { setBlink(false); scheduleBlink(); }, BLINK_MS);
        }, 170);
      } else {
        scheduleBlink();
      }
    }, BLINK_MS);
  }, gap);
}

function setBlink(v: boolean) {
  blinking = v;
  for (const fn of blinkSubs) fn(v);
}

/** @param enabled با حرکتِ خاموش یا `prefers-reduced-motion`، پلکی در کار نیست. */
export function useBlink(enabled: boolean): boolean {
  const [value, setValue] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    blinkSubs.add(setValue);
    setValue(blinking);
    if (blinkSubs.size === 1) scheduleBlink();

    return () => {
      blinkSubs.delete(setValue);
      // آخرین مشترک که رفت، تایمر هم می‌رود. وگرنه در صفحه‌ای که هیچ هوگویی
      // ندارد (پنل ادمین، صفحه‌ی ورود) یک تایمر تا ابد می‌چرخد.
      if (blinkSubs.size === 0 && blinkTimer) {
        clearTimeout(blinkTimer);
        blinkTimer = null;
        blinking = false;
      }
    };
  }, [enabled]);

  return enabled && value;
}

// ══════════════════════════════════════════════
// نگاه
// ══════════════════════════════════════════════

export interface Gaze { x: number; y: number }

const CENTER: Gaze = { x: 0, y: 0 };
/** کمترین تغییری که ارزشِ یک رندر را دارد. */
const GAZE_EPSILON = 0.08;

let gaze: Gaze = CENTER;
const gazeSubs = new Set<(g: Gaze) => void>();
let frame = 0;
let pending: { x: number; y: number } | null = null;

function flushGaze() {
  frame = 0;
  if (!pending) return;

  // ⚠️ نسبت به مرکزِ *پنجره* حساب می‌شود، نه نسبت به قابِ خودِ آواتار. گرفتنِ
  // مختصاتِ هر آواتار یعنی یک خواندنِ layout در هر فریم، برای هر نمونه — و
  // چیزی که به دست می‌آید (اینکه دو هوگوی هم‌زمان کمی متفاوت نگاه کنند) به
  // آن هزینه نمی‌ارزد.
  const nx = (pending.x / window.innerWidth) * 2 - 1;
  const ny = (pending.y / window.innerHeight) * 2 - 1;
  pending = null;

  if (Math.abs(nx - gaze.x) < GAZE_EPSILON && Math.abs(ny - gaze.y) < GAZE_EPSILON) return;

  gaze = { x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) };
  for (const fn of gazeSubs) fn(gaze);
}

function onPointer(e: PointerEvent) {
  pending = { x: e.clientX, y: e.clientY };
  if (!frame) frame = requestAnimationFrame(flushGaze);
}

/**
 * جهتِ نگاه، در بازه‌ی ۱- تا ۱.
 *
 * ⚠️ روی دستگاهِ لمسی عملاً خاموش می‌ماند و این درست است: آن‌جا اشاره‌گری
 * نیست که دنبالش بگردد، و هر لمس چشم‌ها را می‌پراند.
 */
export function useGaze(enabled: boolean): Gaze {
  const [value, setValue] = useState<Gaze>(CENTER);

  useEffect(() => {
    if (!enabled || !window.matchMedia?.('(pointer: fine)').matches) return;

    gazeSubs.add(setValue);
    setValue(gaze);
    if (gazeSubs.size === 1) window.addEventListener('pointermove', onPointer, { passive: true });

    return () => {
      gazeSubs.delete(setValue);
      if (gazeSubs.size === 0) {
        window.removeEventListener('pointermove', onPointer);
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        pending = null;
        gaze = CENTER;
      }
    };
  }, [enabled]);

  return enabled ? value : CENTER;
}
