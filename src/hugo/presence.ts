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

import type { HugoMood } from './moods';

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

/** بعد از این مدت بی‌حرکتیِ ماوس، هوگو خودش شروع به نگاه کردن دور و بر می‌کند. */
const WANDER_AFTER = 2600;
const WANDER_MIN_GAP = 1800;
const WANDER_MAX_GAP = 4200;

let gaze: Gaze = CENTER;
const gazeSubs = new Set<(g: Gaze) => void>();
let frame = 0;
let pending: { x: number; y: number } | null = null;
let lastPointerAt = 0;
let wanderTimer: ReturnType<typeof setTimeout> | null = null;

function publish(x: number, y: number) {
  if (Math.abs(x - gaze.x) < GAZE_EPSILON && Math.abs(y - gaze.y) < GAZE_EPSILON) return;
  gaze = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
  for (const fn of gazeSubs) fn(gaze);
}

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
  publish(nx, ny);
}

function onPointer(e: PointerEvent) {
  lastPointerAt = Date.now();
  pending = { x: e.clientX, y: e.clientY };
  if (!frame) frame = requestAnimationFrame(flushGaze);
}

/**
 * نگاهِ خودبه‌خود.
 *
 * ⚠️ بدونِ این، هوگو روی موبایل — که *بیشترِ* کاربران‌اند — کاملاً بی‌حرکت
 * می‌ماند: آن‌جا اشاره‌گری وجود ندارد که دنبالش بگردد. و روی دسکتاپ هم کسی
 * که دارد چارت را می‌خواند، ماوسش را تکان نمی‌دهد؛ دقیقاً همان لحظه‌ای که
 * هوگو باید زنده به نظر برسد، منجمد می‌شد.
 */
function scheduleWander() {
  const gap = WANDER_MIN_GAP + Math.random() * (WANDER_MAX_GAP - WANDER_MIN_GAP);
  wanderTimer = setTimeout(() => {
    if (Date.now() - lastPointerAt > WANDER_AFTER) {
      // بیشتر افقی تا عمودی — نگاهِ بالا و پایینِ زیاد، حواس‌پرت به نظر می‌رسد.
      publish((Math.random() * 2 - 1) * 0.85, (Math.random() * 2 - 1) * 0.5);
    }
    scheduleWander();
  }, gap);
}

/**
 * جهتِ نگاه، در بازه‌ی ۱- تا ۱.
 *
 * روی دستگاهِ اشاره‌گردار دنبالِ ماوس می‌رود؛ در سکوت (و روی لمسی) خودش
 * دور و بر را نگاه می‌کند.
 */
export function useGaze(enabled: boolean): Gaze {
  const [value, setValue] = useState<Gaze>(CENTER);

  useEffect(() => {
    if (!enabled) return;

    gazeSubs.add(setValue);
    setValue(gaze);
    if (gazeSubs.size === 1) {
      if (window.matchMedia?.('(pointer: fine)').matches) {
        window.addEventListener('pointermove', onPointer, { passive: true });
      }
      scheduleWander();
    }

    return () => {
      gazeSubs.delete(setValue);
      if (gazeSubs.size === 0) {
        window.removeEventListener('pointermove', onPointer);
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        if (wanderTimer) { clearTimeout(wanderTimer); wanderTimer = null; }
        pending = null;
        gaze = CENTER;
      }
    };
  }, [enabled]);

  return enabled ? value : CENTER;
}

// ══════════════════════════════════════════════
// حالتِ در حالِ استراحت
// ══════════════════════════════════════════════

/**
 * 🐛 عمیق‌ترین دلیلِ اینکه هوگو مرده به نظر می‌رسید: ویجتِ شناور وقتی حرفی
 * ندارد همیشه `idle` است — یعنی ۹۹ درصدِ وقتی که روی صفحه است، *دقیقاً* یک
 * چهره. پلک زدن روی یک ماسکِ ثابت، هنوز یک ماسکِ ثابت است.
 *
 * ⚠️ فقط حالت‌های آرام. `celebrate` و `angry` و `worried` معنا دارند و باید
 * فقط وقتی بیایند که واقعاً چیزی رخ داده — هوگویی که بی‌دلیل نگران به نظر
 * برسد، در یک اپلیکیشنِ معامله ترسِ واقعی می‌سازد.
 *
 * ⚠️ `idle` دو بار در فهرست است تا وزنش بیشتر باشد: حالتِ پایه باید پایه
 * بماند، نه یکی از پنج‌تا.
 */
const RESTING: HugoMood[] = ['idle', 'idle', 'idle', 'thinking', 'happy', 'playful'];

const RESTING_MIN_GAP = 11_000;
const RESTING_MAX_GAP = 24_000;

let resting: HugoMood = 'idle';
const restSubs = new Set<(m: HugoMood) => void>();
let restTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleRest() {
  const gap = RESTING_MIN_GAP + Math.random() * (RESTING_MAX_GAP - RESTING_MIN_GAP);
  restTimer = setTimeout(() => {
    const next = RESTING[Math.floor(Math.random() * RESTING.length)];
    if (next !== resting) {
      resting = next;
      for (const fn of restSubs) fn(next);
    }
    scheduleRest();
  }, gap);
}

/** @param enabled فقط وقتی هوگو حرفی برای گفتن *ندارد*. */
export function useRestingMood(enabled: boolean): HugoMood {
  const [value, setValue] = useState<HugoMood>('idle');

  useEffect(() => {
    if (!enabled) return;
    restSubs.add(setValue);
    setValue(resting);
    if (restSubs.size === 1) scheduleRest();

    return () => {
      restSubs.delete(setValue);
      if (restSubs.size === 0 && restTimer) {
        clearTimeout(restTimer);
        restTimer = null;
        resting = 'idle';
      }
    };
  }, [enabled]);

  return enabled ? value : 'idle';
}
