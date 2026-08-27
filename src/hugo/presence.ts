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
const GAZE_EPSILON = 0.06;

/**
 * فاصله‌ای که در آن نگاه به انتها می‌رسد (پیکسل).
 *
 * ⚠️ این عدد بر حسبِ فاصله‌ی *ماوس تا خودِ هوگو* است، نه اندازه‌ی صفحه. با
 * عددی خیلی بزرگ، ماوسِ نزدیک عملاً هیچ حرکتی نمی‌سازد؛ با عددی خیلی کوچک،
 * نگاه همیشه چسبیده به لبه است و دیگر «دنبال کردن» به نظر نمی‌رسد.
 */
const REACH_X = 380;
const REACH_Y = 300;

/** بعد از این مدت بی‌حرکتیِ ماوس، هوگو خودش شروع به نگاه کردن دور و بر می‌کند. */
const WANDER_AFTER = 2600;
const WANDER_MIN_GAP = 1800;
const WANDER_MAX_GAP = 4200;

/** چند وقت یک‌بار جای آواتار دوباره خوانده شود. */
const RECT_TTL = 500;

type Sub = {
  cb: (g: Gaze) => void;
  /** قابِ خودِ آواتار. بدونِ آن، مرکزِ پنجره جایگزین می‌شود. */
  el: () => Element | null;
  rect: { cx: number; cy: number } | null;
  rectAt: number;
  last: Gaze;
};

const gazeSubs = new Set<Sub>();
let frame = 0;
let pointer: { x: number; y: number } | null = null;
let wander: Gaze = CENTER;
let lastPointerAt = 0;
let wanderTimer: ReturnType<typeof setTimeout> | null = null;

function centerOf(sub: Sub, now: number): { cx: number; cy: number } | null {
  if (sub.rect && now - sub.rectAt < RECT_TTL) return sub.rect;
  const el = sub.el();
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return null;
  sub.rect = { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  sub.rectAt = now;
  return sub.rect;
}

const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));

/**
 * 🐛 اینجا بود که «چشم‌ها درست سمتِ موس نمی‌چرخند» از آن در می‌آمد.
 *
 * نسخه‌ی قبلی جهت را نسبت به مرکزِ *پنجره* حساب می‌کرد و توضیحش هم این بود که
 * خواندنِ قابِ هر آواتار در هر فریم گران است. ولی نتیجه‌اش این می‌شد: هوگوی
 * شناور گوشه‌ی پایین-چپ می‌نشیند، ماوس وسطِ صفحه است — یعنی *بالا و راستِ*
 * هوگو — و نگاه صاف به روبه‌رو می‌ماند، چون از نظرِ پنجره ماوس در مرکز است.
 * هر جای صفحه که ماوس می‌رفت، جهتش با آنچه چشم نشان می‌داد فرق داشت.
 *
 * حالا هر آواتار جهتش را از فاصله‌ی ماوس تا *خودش* می‌گیرد. هزینه‌ی آن
 * خواندنِ layout هم واقعی نشد: قاب کش می‌شود و هر نیم‌ثانیه یک‌بار تازه
 * می‌شود، پس در بدترین حالت دو-سه خواندن در ثانیه است، نه یکی در هر فریم.
 */
function recompute() {
  frame = 0;
  const now = Date.now();
  const wandering = !pointer || now - lastPointerAt > WANDER_AFTER;

  for (const sub of gazeSubs) {
    let next: Gaze;

    if (wandering) {
      next = wander;
    } else {
      const c = centerOf(sub, now);
      next = c
        ? { x: clamp1((pointer!.x - c.cx) / REACH_X), y: clamp1((pointer!.y - c.cy) / REACH_Y) }
        // بدونِ قاب (هنوز mount نشده) همان روشِ قدیمی، فقط تا فریمِ بعد.
        : { x: clamp1((pointer!.x / window.innerWidth) * 2 - 1), y: clamp1((pointer!.y / window.innerHeight) * 2 - 1) };
    }

    if (Math.abs(next.x - sub.last.x) < GAZE_EPSILON && Math.abs(next.y - sub.last.y) < GAZE_EPSILON) continue;
    sub.last = next;
    sub.cb(next);
  }
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(recompute);
}

function onPointer(e: PointerEvent) {
  lastPointerAt = Date.now();
  pointer = { x: e.clientX, y: e.clientY };
  schedule();
}

/** جای آواتار با اسکرول و تغییرِ اندازه عوض می‌شود؛ قابِ کش‌شده باطل است. */
function invalidateRects() {
  for (const sub of gazeSubs) sub.rect = null;
  schedule();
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
      wander = { x: (Math.random() * 2 - 1) * 0.85, y: (Math.random() * 2 - 1) * 0.5 };
      schedule();
    }
    scheduleWander();
  }, gap);
}

/**
 * جهتِ نگاه، در بازه‌ی ۱- تا ۱ — نسبت به *همین* آواتار.
 *
 * @param ref قابِ آواتار. اگر داده نشود، جهت نسبت به مرکزِ پنجره حساب می‌شود
 *   که تقریباً همیشه اشتباه است؛ فقط برای آواتاری که ref ندارد.
 *
 * ⚠️ شنودِ pointermove روی *هر* دستگاهی نصب می‌شود، نه فقط `pointer: fine`.
 *   نسخه‌ی قبلی به `matchMedia('(pointer: fine)')` مشروط بود و روی هر چیزی که
 *   خودش را coarse معرفی می‌کند (تبلت، لپ‌تاپِ لمسی، ابزارِ توسعه‌دهنده در حالتِ
 *   موبایل) هوگو کاملاً منجمد می‌شد. شنود یکی است و passive، و در نبودِ ماوس
 *   هیچ‌وقت صدا زده نمی‌شود.
 */
export function useGaze(enabled: boolean, ref?: { current: Element | null }): Gaze {
  const [value, setValue] = useState<Gaze>(CENTER);

  useEffect(() => {
    if (!enabled) return;

    const sub: Sub = {
      cb: setValue,
      el: () => ref?.current ?? null,
      rect: null,
      rectAt: 0,
      last: CENTER,
    };
    gazeSubs.add(sub);

    if (gazeSubs.size === 1) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('resize', invalidateRects, { passive: true });
      // capture لازم است: اسکرول در یک ظرفِ داخلی به window bubble نمی‌شود.
      window.addEventListener('scroll', invalidateRects, { passive: true, capture: true });
      scheduleWander();
    }
    schedule();

    return () => {
      gazeSubs.delete(sub);
      if (gazeSubs.size === 0) {
        window.removeEventListener('pointermove', onPointer);
        window.removeEventListener('resize', invalidateRects);
        window.removeEventListener('scroll', invalidateRects, { capture: true });
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        if (wanderTimer) { clearTimeout(wanderTimer); wanderTimer = null; }
        pointer = null;
        wander = CENTER;
      }
    };
  }, [enabled, ref]);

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
 * 🐛 و دلیلِ اینکه بارِ اول «هیچ تغییری حس نشد»: `idle` سه بار در فهرست بود و
 * انتخاب هم می‌توانست همان حالتِ فعلی را بیاورد. یعنی نیمی از تیک‌ها اصلاً
 * چیزی عوض نمی‌کردند و با فاصله‌ی ۱۱ تا ۲۴ ثانیه، اولین تغییرِ *دیدنی* گاهی
 * نزدیک یک دقیقه طول می‌کشید — بیشتر از مدتی که کسی به یک آواتار خیره می‌ماند.
 *
 * حالا دو چیز فرق دارد: انتخاب هیچ‌وقت همان حالتِ فعلی نیست (پس هر تیک یک
 * تغییرِ واقعی است)، و فاصله کوتاه‌تر شده. وزنِ `idle` هم مانده — ولی به‌عنوان
 * حالتی که *به آن برمی‌گردد*، نه حالتی که در آن گیر می‌کند.
 */
const RESTING: HugoMood[] = ['idle', 'idle', 'thinking', 'happy', 'playful', 'proud'];

const RESTING_MIN_GAP = 6_000;
const RESTING_MAX_GAP = 13_000;

let resting: HugoMood = 'idle';
const restSubs = new Set<(m: HugoMood) => void>();
let restTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleRest() {
  const gap = RESTING_MIN_GAP + Math.random() * (RESTING_MAX_GAP - RESTING_MIN_GAP);
  restTimer = setTimeout(() => {
    // فقط از بینِ حالت‌هایی که *الان نیستیم* — وگرنه تیک بی‌اثر می‌شود.
    const options = RESTING.filter((m) => m !== resting);
    resting = options[Math.floor(Math.random() * options.length)];
    for (const fn of restSubs) fn(resting);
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
