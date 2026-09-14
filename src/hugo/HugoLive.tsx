/**
 * Goldemy — هوگوی زنده
 *
 * جغدِ طلایی با کلاهِ استوانه‌ای، عینکِ قاب‌مشکی و پرِ سینه‌ی فلس‌فلس — همان
 * شخصیتی که رندرهای سه‌بعدی نشان می‌دهند، این بار *مفصل‌دار*: سر، دو بال،
 * پلک‌ها، مردمک، منقارِ دوتکه، کلاه و پرِ کلاه هرکدام جدا حرکت می‌کنند.
 *
 * ⚠️ چرا جایگزینِ رندر شد: رندر یک عکس است. نمی‌تواند پلک بزند، دست تکان بدهد
 * یا وقتی حرف می‌زند منقارش باز و بسته شود — و «کجی به‌سمتِ اشاره‌گر» که جایش
 * آمده بود فقط یک تکه‌ی ثابت را کج می‌کرد. رندرها برای کارتِ تلگرام می‌مانند
 * (`server/assets/hugo`)، که آن‌جا عکس دقیقاً چیزِ درستی است.
 *
 * ⚠️ نزدیک‌ترین شکل به رندر، نه کپیِ آن. SVG نورِ سه‌بعدی ندارد؛ حجم با
 * گرادیانِ شعاعی ساخته شده. نسبت‌ها از خودِ رندرها برداشته شده‌اند: سرِ پهن‌تر
 * از بدن، عینک تقریباً تمامِ عرضِ صورت، کلاه کمی به راست کج، پرِ کلاه سمتِ راست.
 *
 * ## چه چیزی کِی حرکت می‌کند
 *
 * **همیشه** (فقط اگر `animated` و بدونِ prefers-reduced-motion):
 * نفس کشیدن · تاب خوردن · پلک (مشترک بینِ همه‌ی هوگوها، presence.ts) · نگاه
 * به‌سمتِ اشاره‌گر (فقط با `follow`) · تکانِ گاه‌به‌گاهِ گوش‌ها · تابِ پرِ کلاه
 *
 * **ژست** (`gesture`) — یک‌بار اجرا می‌شود:
 * `wave` دست تکان دادن · `celebrate` پریدن با دو بالِ بالا · `think` بال روی
 * شکم، سرِ کج و سه نقطه‌ی فکر · `point` اشاره · `shrug` شانه بالا انداختن ·
 * `nod` سر تکان دادن · `lookAround` نگاه به اطراف · `flap` بال زدن ·
 * `stretch` کش و قوس · `hop` جست · `ruffle` پر تکاندن
 *
 * **بیکاری** — در حالت‌های آرام (idle، happy، proud، playful) هر ۶ تا ۱۳ ثانیه
 * یکی از شش ژستِ آخر خودبه‌خود اجرا می‌شود، و وقتِ حرف زدن گاهی سر تکان می‌دهد.
 * زیرِ ۴۸ پیکسل نه — آن‌جا هوگو کنارِ متن است و نباید توجه بدزدد.
 *
 * **حالت** (`mood`) — ابرو، پلک، مردمک، منقار و حرکتِ بدن؛ همان واژگانِ
 * `moods.ts`، پس هیچ واکنشی لازم نیست عوض شود.
 *
 * **حرف زدن** (`talking`) — منقار باز و بسته می‌شود.
 *
 * ⚠️ **چرا motion.g نه.** motion روی المانِ SVG مرکزِ چرخش را خودش به‌صورتِ
 * درصدی از جعبه‌ی *خودِ المان* می‌سازد. نسخه‌ی اول با motion.g نوشته شد و بال
 * به‌جای چرخیدن دورِ شانه از روی صورت می‌گذشت؛ `transform-box: view-box` هم
 * درستش نکرد، چون پیکسل‌هایی که motion نوشته بود حالا در دستگاهِ viewBox خوانده
 * می‌شدند. حالا:
 *   - ژست‌ها (بال، پرش، کلاه) با یک rAF ِ کوتاه و ویژگیِ SVG `rotate(a cx cy)` —
 *     مرکز صریح است و هیچ کتابخانه‌ای تفسیرش نمی‌کند.
 *   - حلقه‌های همیشگی (نفس، تاب، پرِ کلاه) با keyframe ِ CSS در index.css —
 *     بدونِ رندرِ React در هر فریم، که کنارِ چارتِ زنده مهم است.
 *   - حالت‌ها (پلک، ابرو، کجیِ سر، نگاه) با transition ِ CSS.
 *
 * ⚠️ یک شنودِ اشاره‌گر و یک تایمرِ پلک برای همه — `useGaze` و `useBlink` در
 * سطحِ ماژول‌اند. یک شنود به‌ازای هر هوگو، کنارِ چارتِ زنده کُند می‌شد.
 */

import { memo, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';

import { MOODS, type HugoMood } from './moods';
import { useBlink, useGaze } from './presence';

export type HugoGesture =
  | 'none' | 'wave' | 'celebrate' | 'think' | 'point' | 'shrug'
  | 'nod' | 'lookAround' | 'flap' | 'stretch' | 'hop' | 'ruffle';

// ──────────────────────────────────────────────────────────────
// پالت — رنگِ *تصویر* است، نه سیستمِ طراحی (CLAUDE.md، فاز ۴: HugoAvatar و
// Avatar هم به همین دلیل توکنی نشدند).
// ──────────────────────────────────────────────────────────────

const C = {
  bodyHi: '#F6E6C4',
  body: '#E6CB98',
  bodyLo: '#B98E55',
  featherHi: '#F0C45A',
  feather: '#D29B34',
  featherLo: '#8F6419',
  featherLine: '#7A5412',
  face: '#F8EBCF',
  brow: '#D7A137',
  beakHi: '#F7B546',
  beak: '#E08A22',
  beakLo: '#A85C12',
  foot: '#E39A33',
  footLo: '#A8631A',
  claw: '#4A3A2C',
  hat: '#1B1B1D',
  hatHi: '#3A3A3E',
  hatBand: '#2C2622',
  hatFeather: '#4C4C52',
  frame: '#141414',
  sclera: '#FFFBF1',
  iris: '#C07D2B',
  irisLo: '#6A3C10',
  pupil: '#170F07',
  sweat: '#8FD3FF',
  mark: '#FFFFFF',
};

// ──────────────────────────────────────────────────────────────
// صورت در هر حالت
// ──────────────────────────────────────────────────────────────

type Face = {
  /** زاویه‌ی ابرو؛ مثبت = سرِ داخلی پایین (اخم). */
  brow: number;
  /** جابه‌جاییِ عمودیِ ابرو؛ منفی = بالاتر. */
  browY: number;
  /** پوششِ پلکِ بالا، ۰ تا ۱. */
  lid: number;
  /** پلکِ پایین برای چشمِ خندان، ۰ تا ۱. */
  smile: number;
  /** اندازه‌ی مردمک نسبت به عادی. */
  pupil: number;
  /** جهتِ نگاهِ ثابتِ این حالت (جدا از اشاره‌گر). */
  look: { x: number; y: number };
  /** بازیِ منقار، ۰ بسته تا ۱ کاملاً باز. */
  beak: number;
  /** کجیِ سر به درجه. */
  tilt: number;
  wink?: boolean;
  sweat?: boolean;
  question?: boolean;
  steam?: boolean;
};

const FACES: Record<HugoMood, Face> = {
  idle:      { brow: 0,   browY: 0,  lid: 0.08, smile: 0,    pupil: 1,    look: { x: 0, y: 0 },       beak: 0,    tilt: 0 },
  happy:     { brow: -6,  browY: -2, lid: 0,    smile: 0.55, pupil: 1.05, look: { x: 0, y: -0.2 },    beak: 0.35, tilt: -4 },
  proud:     { brow: -10, browY: -3, lid: 0.38, smile: 0.35, pupil: 0.95, look: { x: 0.2, y: -0.4 },  beak: 0,    tilt: -7 },
  celebrate: { brow: -12, browY: -5, lid: 0,    smile: 0.7,  pupil: 1.1,  look: { x: 0, y: -0.5 },    beak: 0.8,  tilt: 0 },
  sad:       { brow: -16, browY: 3,  lid: 0.45, smile: 0,    pupil: 0.9,  look: { x: 0, y: 0.6 },     beak: 0.1,  tilt: 6 },
  surprised: { brow: -6,  browY: -8, lid: 0,    smile: 0,    pupil: 1.35, look: { x: 0, y: 0 },       beak: 0.9,  tilt: 0 },
  angry:     { brow: 20,  browY: 3,  lid: 0.32, smile: 0,    pupil: 0.8,  look: { x: 0, y: 0.1 },     beak: 0.15, tilt: 0, steam: true },
  worried:   { brow: -18, browY: -1, lid: 0.12, smile: 0,    pupil: 1.1,  look: { x: -0.3, y: 0.3 },  beak: 0.2,  tilt: 5, sweat: true },
  confused:  { brow: -12, browY: -4, lid: 0.22, smile: 0,    pupil: 1,    look: { x: 0.5, y: -0.3 },  beak: 0,    tilt: 10, question: true },
  playful:   { brow: -8,  browY: -2, lid: 0,    smile: 0.45, pupil: 1.05, look: { x: 0.3, y: 0 },     beak: 0.3,  tilt: -8, wink: true },
  thinking:  { brow: 6,   browY: -3, lid: 0.28, smile: 0,    pupil: 0.95, look: { x: -0.2, y: -0.7 }, beak: 0,    tilt: 0 },
};

/** ژستِ پیش‌فرضِ هر حالت، وقتی `gesture` داده نشده. */
const MOOD_GESTURE: Partial<Record<HugoMood, HugoGesture>> = {
  celebrate: 'celebrate',
  thinking: 'think',
  confused: 'shrug',
};

// ──────────────────────────────────────────────────────────────
// هندسه‌ی ثابت
// ──────────────────────────────────────────────────────────────

const EYE_L = { x: 75, y: 84 };
const EYE_R = { x: 125, y: 84 };
const SCLERA = 17;

/**
 * یک پر، در دستگاهِ خودش: ریشه روی (0,0)، نوک روی (0,len). دو لبه‌ی کمی
 * نامتقارن و نوکِ نرم — نه U ِ هندسی. «ساده و پیش‌پاافتاده» بودنِ نسخه‌ی اول از
 * همین بود: همه‌ی پرها یک قوسِ یکسان، یک اندازه، در ردیف‌های صاف.
 */
const featherPath = (len: number, w: number, lean = 0) => {
  const h = w / 2;
  return `M${-h * 0.55} 0 C${-h * 1.05} ${len * 0.3} ${-h * 0.8 + lean} ${len * 0.78} ${lean} ${len} C${h * 0.75 + lean} ${len * 0.8} ${h * 1.05} ${len * 0.32} ${h * 0.55} 0 C${h * 0.2} ${len * 0.1} ${-h * 0.2} ${len * 0.1} ${-h * 0.55} 0 Z`;
};

/** عددِ شبه‌تصادفیِ ثابت — هر بار همان پر، همان تفاوتِ کوچک. */
const jitter = (i: number) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;

type Feather = { x: number; y: number; len: number; w: number; rot: number; lean: number; tone: number };

/**
 * پرهای سینه — ردیف‌های پلکانی که هم‌پوشانی دارند.
 * ⚠️ از پایین به بالا کشیده می‌شوند: روی بدنِ پرنده پرِ بالایی روی پرِ پایینی
 * می‌افتد (مثلِ سفالِ بام). ردیف‌ها کمانی‌اند، پرهای کناری کوچک‌تر و به بیرون
 * متمایل، و هر پر اندکی اندازه و رنگش فرق دارد.
 */
const CHEST: Feather[] = (() => {
  const out: Feather[] = [];
  let k = 0;
  for (let r = 5; r >= 0; r--) {
    const y = 126 + r * 14.5;
    // نیم‌پهنای سینه در این ارتفاع — بیضیِ (100,170) با شعاع‌های 44×58
    const t = (y + 6 - 170) / 58;
    const half = 44 * Math.sqrt(Math.max(0, 1 - t * t));
    const step = 16;
    const offset = r % 2 ? step / 2 : 0;
    for (let x = 100 - half + offset; x <= 100 + half + 0.1; x += step) {
      const dx = (x - 100) / Math.max(1, half);
      const j = jitter(++k);
      out.push({
        x: x + (j - 0.5) * 2,
        y: y + 5 * (1 - dx * dx) + (j - 0.5) * 1.5,
        len: (19 + 3 * (1 - Math.abs(dx))) * (0.92 + j * 0.16),
        w: 17 - 4 * Math.abs(dx),
        rot: dx * 18,
        lean: dx * 1.2,
        tone: j,
      });
    }
  }
  return out;
})();

/** نسخه‌ی کم‌جزئیاتِ سینه برای اندازه‌های کوچک — سه ردیف نوارِ جغدیِ پلکانی. */
const CHEST_MARKS = [
  { x: 88, y: 146 }, { x: 112, y: 146 },
  { x: 76, y: 170 }, { x: 100, y: 172 }, { x: 124, y: 170 },
  { x: 88, y: 196 }, { x: 112, y: 196 },
];

/** یقه‌ی پرِ زیرِ صورت — مرزِ سر و بدن را نرم می‌کند، به‌جای یک لبه‌ی تیز. */
const RUFF: Feather[] = Array.from({ length: 9 }, (_, i) => {
  const dx = (i - 4) / 4;
  return { x: 100 + dx * 46, y: 121 + 6 * (1 - dx * dx), len: 13 - 3 * Math.abs(dx), w: 13, rot: dx * 30, lean: dx * 2, tone: 0.1 + jitter(i + 50) * 0.2 };
});

/** سه رنگِ پر، از روشن (۰) تا تیره (۱). */
const featherFill = (tone: number) => (tone < 0.45 ? C.feather : tone < 0.8 ? C.featherHi : C.featherLo);

// ──────────────────────────────────────────────────────────────
// ژست‌ها — زاویه‌ی بال‌ها (درجه)، پرشِ بدن و کلاه (واحدِ viewBox)
// ──────────────────────────────────────────────────────────────

type Track = number | number[];
type Pose = {
  wingL?: Track; wingR?: Track;
  /** پرشِ بدن (منفی = بالا). */
  lift?: Track;
  /** پرشِ کلاه. */
  hat?: Track;
  /** چرخشِ سر به درجه — جدا از کجیِ حالت. */
  head?: Track;
  /** نگاهِ افقی، ۱- تا ۱. */
  look?: Track;
  /** کجیِ کلِ بدن دورِ پاها — پر تکاندن. */
  lean?: Track;
  dur: number;
};

/**
 * ⚠️ بالِ «راست» یعنی سمتِ راستِ *بیننده* — همان بالی که در رندرِ «سلام» بالا
 * رفته. **برای بالِ راست زاویه‌ی منفی یعنی بیرون و بالا، مثبت یعنی داخل و
 * روی سینه؛ بالِ چپ برعکس.** چرخش دورِ شانه، در مختصاتِ viewBox.
 *
 * ⚠️ این علامت‌ها یک بار *غلط* تعیین شدند: وقتی مرکزِ چرخش را motion می‌ساخت،
 * بال روی عینک می‌رفت و شبیهِ «علامت برعکس است» به‌نظر می‌رسید، ولی مشکل از
 * محور بود. اگر شکلِ بال عوض شد، اول محور را چک کن، بعد علامت را.
 */
const POSES: Record<Exclude<HugoGesture, 'none'>, Pose> = {
  wave:       { wingR: [0, -142, -122, -148, -122, -144, 0], head: [0, -4, -4, -4, 0], dur: 2.6 },
  celebrate:  { wingL: [0, 132, 116, 132, 0], wingR: [0, -132, -116, -132, 0], lift: [0, -16, 0, -10, 0], hat: [0, -9, 0, -6, 0], dur: 1.6 },
  // 🐛 نسخه‌ی اول بال را ۱۰۴ درجه می‌چرخاند و بال درست روی صورت و عینک می‌نشست —
  // «پرش توی صورتشه، معنی نمی‌ده». حالا بال روی شکم جمع می‌شود (دست به سینه)،
  // سر کج و نگاه بالا می‌رود، و سه نقطه‌ی فکر بالای سر روشن می‌شوند. صورت آزاد می‌ماند.
  think:      { wingR: [0, 24, 19, 24, 19, 22], head: [0, -6, -8, -6, -8, -7], look: [0, -0.7, -0.8, -0.7, -0.8, -0.75], dur: 2.4 },
  point:      { wingR: [0, -92, -88, -92], head: [0, -5, -5, -5], look: [0, 0.8, 0.8, 0.8], dur: 0.9 },
  shrug:      { wingL: [0, 30, 30, 0], wingR: [0, -30, -30, 0], lift: [0, -4, -4, 0], head: [0, 6, 6, 0], dur: 1.3 },
  nod:        { head: [0, 8, -2, 7, 0], lift: [0, 1, 0, 1, 0], dur: 0.9 },
  lookAround: { head: [0, -10, -10, -10, 9, 9, 9, 0], look: [0, -1, -1, -1, 1, 1, 1, 0], dur: 2.6 },
  flap:       { wingL: [0, 26, 6, 30, 6, 0], wingR: [0, -26, -6, -30, -6, 0], lift: [0, -4, 0, -5, 0, 0], dur: 1 },
  stretch:    { wingL: [0, 62, 74, 74, 62, 0], wingR: [0, -62, -74, -74, -62, 0], lift: [0, -3, -4, -4, -3, 0], head: [0, -6, -8, -8, -6, 0], dur: 2 },
  hop:        { lift: [0, -11, 0, -7, 0], hat: [0, -4, 0, -3, 0], wingL: [0, 14, 0, 10, 0], wingR: [0, -14, 0, -10, 0], dur: 0.95 },
  ruffle:     { lean: [0, 4, -4, 3, -3, 2, 0], head: [0, -3, 3, -2, 2, 0], dur: 0.75 },
};

/**
 * زندگیِ خرد وقتی هوگو بیکار است — «فقط دست تکان دادن» نباشد. هر چند ثانیه
 * یکی، با وزن: نگاه به اطراف و سر تکان دادن بیشتر، کش و قوس کمتر.
 */
const IDLE_POOL: { g: HugoGesture; w: number }[] = [
  { g: 'lookAround', w: 3 }, { g: 'nod', w: 2 }, { g: 'flap', w: 2 },
  { g: 'ruffle', w: 2 }, { g: 'hop', w: 1 }, { g: 'stretch', w: 1 },
];
const pickIdle = (avoid: HugoGesture): HugoGesture => {
  const pool = IDLE_POOL.filter((x) => x.g !== avoid);
  let r = Math.random() * pool.reduce((n, x) => n + x.w, 0);
  for (const x of pool) { r -= x.w; if (r <= 0) return x.g; }
  return pool[0].g;
};
/** حالت‌هایی که زندگیِ خرد برایشان مناسب است — نه وسطِ نگرانی یا عصبانیت. */
const IDLE_MOODS = new Set<HugoMood>(['idle', 'happy', 'proud', 'playful']);

type PoseFrame = { wingL: number; wingR: number; lift: number; hat: number; head: number; look: number; lean: number };
const REST: PoseFrame = { wingL: 0, wingR: 0, lift: 0, hat: 0, head: 0, look: 0, lean: 0 };
const TRACKS = Object.keys(REST) as (keyof PoseFrame)[];
const last = (t: Track | undefined) => (t == null ? 0 : typeof t === 'number' ? t : t[t.length - 1]);
/** ژستی که آخرین فریمش صفر نیست (مثلِ «فکر») در همان حالت می‌ماند. */
const holds = (pose: Pose) => TRACKS.some((k) => last(pose[k]) !== 0);

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function sample(frames: number | number[] | undefined, p: number): number {
  if (frames == null) return 0;
  if (typeof frames === 'number') return frames;
  const segs = frames.length - 1;
  if (segs <= 0) return frames[0] ?? 0;
  const x = Math.max(0, Math.min(0.99999, p)) * segs;
  const i = Math.floor(x);
  return frames[i] + (frames[i + 1] - frames[i]) * easeInOut(x - i);
}

/**
 * پخشِ ژست — یک rAF، فقط در طولِ ژست؛ بعدش هیچ رندری در هر فریم نیست.
 *
 * ⚠️ ژستی که آخرین فریمش صفر نیست (مثلِ «فکر» که بال زیرِ چانه می‌ماند) در همان
 * حالت می‌ماند تا ژست عوض شود.
 */
function usePose(gesture: HugoGesture, runKey: string, enabled: boolean, idle: { on: boolean; talking: boolean }): { frame: PoseFrame; playing: HugoGesture } {
  const [frame, setFrame] = useState<PoseFrame>(REST);
  const [playing, setPlaying] = useState<HugoGesture>('none');
  const [idleRun, setIdleRun] = useState<{ g: HugoGesture; n: number }>({ g: 'none', n: 0 });
  const busyRef = useRef(false);
  const lastIdleRef = useRef<HugoGesture>('none');

  const play = (name: HugoGesture) => {
    if (name === 'none') { setFrame(REST); setPlaying('none'); busyRef.current = false; return () => {}; }
    const pose = POSES[name];
    const start = performance.now();
    let raf = 0;
    busyRef.current = true;
    setPlaying(name);
    const tick = (now: number) => {
      // ⚠️ max(0): زمانِ rAF شروعِ *فریم* است و می‌تواند کمی پیش از performance.now()
      // ِ لحظه‌ی شروعِ ژست باشد. بدونِ آن p منفی می‌شد و زاویه NaN.
      const p = Math.max(0, Math.min(1, (now - start) / (pose.dur * 1000)));
      const next = { ...REST };
      for (const k of TRACKS) next[k] = sample(pose[k], p);
      setFrame(next);
      if (p < 1) raf = requestAnimationFrame(tick);
      else busyRef.current = holds(pose);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  };

  // ژستِ صریح (از حالت یا از والد)
  useEffect(() => {
    if (!enabled) { setFrame(REST); setPlaying('none'); return; }
    return play(gesture);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gesture, runKey, enabled]);

  // ژستِ بیکاری — فقط وقتی ژستِ دیگری در حالِ اجرا یا نگه‌داشته نیست
  useEffect(() => {
    if (idleRun.g === 'none' || !enabled) return;
    return play(idleRun.g);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idleRun]);

  useEffect(() => {
    if (!enabled || !idle.on) return;
    let t: ReturnType<typeof setTimeout>;
    const schedule = () => {
      // وقتِ حرف زدن فقط گاهی سر تکان می‌دهد، و زودتر؛ بیکار، هر چند ثانیه یک کارِ کوچک.
      const wait = idle.talking ? 2600 + Math.random() * 2600 : 6500 + Math.random() * 7000;
      t = setTimeout(() => {
        if (!busyRef.current && document.visibilityState !== 'hidden') {
          const g = idle.talking ? 'nod' : pickIdle(lastIdleRef.current);
          lastIdleRef.current = g;
          setIdleRun((r) => ({ g, n: r.n + 1 }));
        }
        schedule();
      }, wait);
    };
    schedule();
    return () => clearTimeout(t);
  }, [enabled, idle.on, idle.talking]);

  return { frame, playing };
}

/** مرکزِ تبدیلِ CSS در دستگاهِ viewBox. فقط برای CSS — motion این‌جا نیست. */
const vb = (x: number, y: number): CSSProperties => ({ transformBox: 'view-box', transformOrigin: `${x}px ${y}px` });

const BODY_LOOP: Record<(typeof MOODS)[HugoMood]['motion'], string> = {
  float: 'hugo-sway',
  bob: 'hugo-sway',
  shake: 'hugo-shake',
  hop: 'hugo-hop',
  tilt: 'hugo-tilt',
  still: '',
};

// ──────────────────────────────────────────────────────────────

export const HugoLive = memo(function HugoLive({
  mood = 'idle',
  gesture,
  gestureKey,
  talking = false,
  size = 128,
  animated = true,
  follow = false,
  className = '',
  title,
}: {
  mood?: HugoMood;
  /** ژستِ یک‌باره. اگر ندهی، از حالت می‌آید (مثلاً جشن ← پریدن). */
  gesture?: HugoGesture;
  /** با عوض شدنش همان ژست دوباره اجرا می‌شود (مثلاً سلامِ دوباره). */
  gestureKey?: string | number;
  /** منقار باز و بسته می‌شود. */
  talking?: boolean;
  /** ضلعِ قابِ مربع به پیکسل. */
  size?: number;
  animated?: boolean;
  /** سر و چشم به‌سمتِ اشاره‌گر. */
  follow?: boolean;
  className?: string;
  title?: string;
}) {
  const reduce = useReducedMotion();
  const alive = animated && !reduce;
  const boxRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `hl-${uid}-${name}`;

  const blink = useBlink(alive);
  const gaze = useGaze(alive && follow, boxRef);
  const face = FACES[mood] ?? FACES.idle;
  const spec = MOODS[mood] ?? MOODS.idle;
  const activeGesture: HugoGesture = gesture ?? MOOD_GESTURE[mood] ?? 'none';
  const { frame: pose, playing } = usePose(activeGesture, `${mood}|${gestureKey ?? ''}`, alive, {
    on: IDLE_MOODS.has(mood) && size >= 48,
    talking,
  });
  const thinking = mood === 'thinking' || playing === 'think';
  // جزئیاتِ پر فقط وقتی دیده می‌شود؛ در اندازه‌ی کوچک همان خط‌ها نویز می‌شوند.
  const detailed = size >= 140;

  // ── منقارِ حرف‌زن: ضربانِ نامنظم، نه نوسانِ مکانیکی ──
  const [chatter, setChatter] = useState(0);
  useEffect(() => {
    if (!alive || !talking) { setChatter(0); return; }
    let t: ReturnType<typeof setTimeout>;
    const step = () => {
      setChatter((v) => (v > 0.2 ? 0.05 : 0.45 + Math.random() * 0.45));
      t = setTimeout(step, 70 + Math.random() * 90);
    };
    step();
    return () => clearTimeout(t);
  }, [alive, talking]);

  // ── گوش‌ها گاهی تکان می‌خورند ──
  const [twitch, setTwitch] = useState(0);
  useEffect(() => {
    if (!alive) return;
    let t: ReturnType<typeof setTimeout>;
    const next = () => { t = setTimeout(() => { setTwitch((v) => v + 1); next(); }, 5000 + Math.random() * 9000); };
    next();
    return () => clearTimeout(t);
  }, [alive]);

  const beakOpen = Math.max(face.beak, chatter);
  const lookX = (face.look.x + gaze.x * 0.9 + pose.look) * 3.2;
  const lookY = (face.look.y + gaze.y * 0.7) * 2.6;
  const lidL = blink || face.wink ? 1 : face.lid;
  const lidR = blink ? 1 : face.lid;
  const headTilt = face.tilt + (alive ? gaze.x * 5 : 0);
  const loop = (name: string) => (alive ? name : '');

  const eye = (side: 'L' | 'R') => {
    const e = side === 'L' ? EYE_L : EYE_R;
    const lid = side === 'L' ? lidL : lidR;
    const clip = id(`eye${side}`);
    return (
      <g>
        <clipPath id={clip}><circle cx={e.x} cy={e.y} r={SCLERA} /></clipPath>
        <circle cx={e.x} cy={e.y} r={SCLERA} fill={`url(#${id('sclera')})`} />
        <g clipPath={`url(#${clip})`}>
          <g style={{ transform: `translate(${lookX}px, ${lookY}px)`, transition: 'transform 260ms cubic-bezier(.2,.8,.2,1)' }}>
            <circle cx={e.x} cy={e.y} r={10.5} fill={`url(#${id('iris')})`} />
            <circle cx={e.x} cy={e.y} r={5.6 * face.pupil} fill={C.pupil} style={{ transition: 'r 300ms' }} />
            <circle cx={e.x - 3.4} cy={e.y - 3.8} r={2.6} fill={C.mark} opacity={0.95} />
            <circle cx={e.x + 3} cy={e.y + 3.4} r={1.1} fill={C.mark} opacity={0.6} />
          </g>
          {/* پلکِ بالا: lid=0 لبه‌ی پایینش روی لبه‌ی بالای چشم، lid=1 تا لبه‌ی پایین */}
          <rect
            x={e.x - 20} y={e.y - SCLERA - 40} width={40} height={40} fill={C.face}
            style={{ transform: `translateY(${lid * SCLERA * 2}px)`, transition: `transform ${blink ? 70 : 240}ms ease-out` }}
          />
          {/* چشمِ خندان: پلکِ پایین که کمانی بالا می‌آید */}
          <ellipse
            cx={e.x} cy={e.y + SCLERA + 16} rx={22} ry={16} fill={C.face}
            style={{ transform: `translateY(${-face.smile * 18}px)`, transition: 'transform 300ms cubic-bezier(.2,.8,.2,1)' }}
          />
        </g>
        {lid > 0.85 && (
          <path d={`M${e.x - 13} ${e.y + 2} Q${e.x} ${e.y + 7} ${e.x + 13} ${e.y + 2}`} stroke={C.featherLine} strokeWidth={2.2} fill="none" strokeLinecap="round" />
        )}
      </g>
    );
  };

  const wing = (side: 'L' | 'R') => {
    // هندسه برای بالِ چپ نوشته شده؛ بالِ راست آینه‌ی آن دورِ x=100 است.
    const m = (x: number) => (side === 'L' ? x : 200 - x);
    const sx = m(52);
    const sy = 116;
    const angle = side === 'L' ? pose.wingL : pose.wingR;
    const shape = `M${m(58)} 108 C${m(40)} 116 ${m(28)} 140 ${m(26)} 168 C${m(25)} 188 ${m(30)} 206 ${m(40)} 214 C${m(46)} 208 ${m(52)} 200 ${m(56)} 190 C${m(62)} 170 ${m(66)} 136 ${m(58)} 108 Z`;
    const rot = (deg: number) => (side === 'L' ? deg : -deg);
    // پرهای بلندِ پرواز — بادبزنی از لبه‌ی پایینِ بال، پشتِ بدنه‌ی بال.
    const primaries = [0, 1, 2, 3, 4].map((i) => ({
      x: 31 + i * 4.6, y: 168 + i * 5.5, len: 46 - i * 4 + jitter(i + 20) * 3, w: 11.5 - i * 0.6, a: 9 - i * 5,
    }));
    // پوش‌پرهای کوتاهِ روی بال — سه ردیف، ردیفِ بالا آخر (روی بقیه).
    const coverts: Feather[] = [];
    [[31, 170, 3], [30, 152, 3], [33, 134, 3], [42, 117, 2]].forEach(([x0, y0, n], row) => {
      for (let i = 0; i < n; i++) {
        const j = jitter(row * 7 + i + (side === 'L' ? 0 : 31));
        coverts.push({ x: x0 + i * 10 + (j - 0.5) * 2, y: y0 - i * 2.5, len: 17 + j * 4 - row, w: 11.5, rot: 10 - i * 4, lean: 1, tone: 0.2 + row * 0.12 + j * 0.2 });
      }
    });
    const clip = id(`wing${side}`);
    return (
      <g transform={`rotate(${angle} ${sx} ${sy})`}>
        {primaries.map((p, i) => (
          <g key={i} transform={`translate(${m(p.x)} ${p.y}) rotate(${rot(p.a)})`}>
            <path d={featherPath(p.len, p.w, rot(1.5))} fill={i % 2 ? C.featherLo : C.feather} stroke={C.featherLine} strokeWidth={0.7} strokeOpacity={0.5} />
            <path d={`M0 2 Q${rot(0.8)} ${p.len * 0.5} ${rot(1.2)} ${p.len * 0.9}`} stroke={C.featherHi} strokeWidth={0.7} fill="none" opacity={0.45} />
          </g>
        ))}
        <clipPath id={clip}><path d={shape} /></clipPath>
        <path d={shape} fill={`url(#${id('wing')})`} stroke={C.featherLine} strokeWidth={1.1} strokeOpacity={0.45} />
        <g clipPath={`url(#${clip})`}>
          {detailed ? [...coverts].reverse().map((f, i) => (
            <g key={i} transform={`translate(${m(f.x)} ${f.y}) rotate(${rot(f.rot)})`}>
              <path d={featherPath(f.len, f.w, rot(f.lean))} fill={featherFill(f.tone)} stroke={C.featherLine} strokeWidth={0.6} strokeOpacity={0.35} />
            </g>
          )) : [0, 1, 2].map((i) => (
            <path key={i} d={`M${m(32 + i * 2)} ${136 + i * 20} Q${m(44)} ${147 + i * 20} ${m(58)} ${140 + i * 20}`} stroke={C.featherLo} strokeWidth={2.4} fill="none" strokeLinecap="round" opacity={0.6} />
          ))}
        </g>
        <path d={`M${m(52)} 114 C${m(40)} 136 ${m(33)} 166 ${m(36)} 200`} stroke={C.featherHi} strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.6} />
      </g>
    );
  };

  const brow = (side: 'L' | 'R') => {
    const e = side === 'L' ? EYE_L : EYE_R;
    const y = e.y - 26;
    return (
      <path
        d={`M${e.x - 16} ${y + 2} Q${e.x} ${y - 5} ${e.x + 16} ${y + 2}`}
        stroke={C.featherLo} strokeWidth={4.2} strokeLinecap="round" fill="none"
        style={{ ...vb(e.x, y), transform: `translateY(${face.browY}px) rotate(${face.brow * (side === 'L' ? 1 : -1)}deg)`, transition: 'transform 320ms cubic-bezier(.2,.8,.2,1)' }}
      />
    );
  };

  return (
    <div
      ref={boxRef}
      className={`relative inline-flex items-end justify-center ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={title ?? `هوگو — ${spec.label}`}
    >
      <svg viewBox="0 -30 200 270" width={size} height={size} style={{ overflow: 'visible' }} aria-hidden="true">
        <defs>
          <radialGradient id={id('body')} cx="42%" cy="35%" r="75%">
            <stop offset="0%" stopColor={C.bodyHi} /><stop offset="60%" stopColor={C.body} /><stop offset="100%" stopColor={C.bodyLo} />
          </radialGradient>
          <radialGradient id={id('head')} cx="45%" cy="30%" r="80%">
            <stop offset="0%" stopColor={C.bodyHi} /><stop offset="65%" stopColor={C.body} /><stop offset="100%" stopColor={C.bodyLo} />
          </radialGradient>
          <linearGradient id={id('wing')} x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor={C.featherHi} /><stop offset="55%" stopColor={C.feather} /><stop offset="100%" stopColor={C.featherLo} />
          </linearGradient>
          <clipPath id={id('chest')}><ellipse cx={100} cy={170} rx={46} ry={58} /></clipPath>
          <linearGradient id={id('beak')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.beakHi} /><stop offset="100%" stopColor={C.beak} />
          </linearGradient>
          <radialGradient id={id('iris')} cx="40%" cy="38%" r="70%">
            <stop offset="0%" stopColor="#E3A24A" /><stop offset="55%" stopColor={C.iris} /><stop offset="100%" stopColor={C.irisLo} />
          </radialGradient>
          <radialGradient id={id('sclera')} cx="45%" cy="40%" r="65%">
            <stop offset="0%" stopColor={C.sclera} /><stop offset="100%" stopColor="#EADFC8" />
          </radialGradient>
          <linearGradient id={id('hat')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={C.hat} /><stop offset="35%" stopColor={C.hatHi} /><stop offset="100%" stopColor={C.hat} />
          </linearGradient>
          <linearGradient id={id('foot')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.foot} /><stop offset="100%" stopColor={C.footLo} />
          </linearGradient>
        </defs>

        {/* سایه‌ی زمین — با پریدن کوچک و کم‌رنگ می‌شود */}
        <ellipse
          cx={100} cy={233} rx={50} ry={6} fill="#000"
          opacity={0.35 + pose.lift / 80}
          transform={`translate(100 233) scale(${1 + pose.lift / 60} 1) translate(-100 -233)`}
        />

        {/* پرشِ ژست و پر تکاندن (کجی دورِ پاها) */}
        <g transform={`translate(0 ${pose.lift}) rotate(${pose.lean} 100 228)`}>
          {/* حرکتِ بدن بر اساسِ حالت */}
          <g className={alive ? BODY_LOOP[spec.motion] : ''} style={vb(100, 230)}>
            {/* پاها */}
            {[80, 120].map((fx) => (
              <g key={fx}>
                {[-9, 0, 9].map((dx, i) => (
                  <g key={i}>
                    <path d={`M${fx + dx * 0.35} 212 Q${fx + dx} 221 ${fx + dx * 1.15} 229`} stroke={`url(#${id('foot')})`} strokeWidth={8} strokeLinecap="round" fill="none" />
                    <path d={`M${fx + dx * 1.15 - 2} 228 q${dx >= 0 ? 3 : -3} 4 ${dx >= 0 ? 5 : -1} 5`} stroke={C.claw} strokeWidth={2.4} strokeLinecap="round" fill="none" />
                  </g>
                ))}
              </g>
            ))}

            {/* نفس کشیدن — بدن و سر با هم، از پایین */}
            <g className={loop('hugo-breathe')} style={vb(100, 222)}>
              <path d="M100 96 C150 96 164 142 160 178 C156 212 130 224 100 224 C70 224 44 212 40 178 C36 142 50 96 100 96 Z" fill={`url(#${id('body')})`} />
              {/* پرهای سینه — لایه‌لایه، از پایین به بالا */}
              <g clipPath={`url(#${id('chest')})`}>
                <ellipse cx={100} cy={172} rx={46} ry={56} fill={C.bodyHi} opacity={0.35} />
                {/* ⚠️ زیرِ ۱۴۰ پیکسل (سایدبار ۱۰۴، مودالِ خوش‌آمد ۹۶) سی پرِ ریز با لبه
                    به «اکلیل» تبدیل می‌شد. آن‌جا فقط چند نوارِ جغدیِ درشت می‌ماند. */}
                {!detailed && CHEST_MARKS.map((m, i) => (
                  <path key={i} d={`M${m.x - 6} ${m.y} L${m.x} ${m.y + 5} L${m.x + 6} ${m.y}`}
                    stroke={C.feather} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.75} />
                ))}
                {detailed && CHEST.map((f, i) => (
                  <g key={i} transform={`translate(${f.x} ${f.y}) rotate(${f.rot})`}>
                    <path d={featherPath(f.len, f.w, f.lean)} fill={f.tone > 0.5 ? C.bodyHi : C.body} stroke={C.bodyLo} strokeWidth={0.7} strokeOpacity={0.45} />
                    {/* نوارِ جغدی — یک «۷» ِ کم‌رنگ نزدیکِ نوکِ پر، نه روی همه */}
                    {i % 3 !== 1 && (
                      <path d={`M${-f.w * 0.22} ${f.len * 0.5} L${f.lean * 0.5} ${f.len * 0.74} L${f.w * 0.22} ${f.len * 0.5}`}
                        stroke={C.feather} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.7} />
                    )}
                  </g>
                ))}
              </g>

              {/* سر — چرخشِ ژست (بی transition، فریم‌به‌فریم) دورِ گردن */}
              <g transform={`rotate(${pose.head} 100 122)`}>
              {/* کجیِ حالت و نگاه به اشاره‌گر */}
              <g style={{ ...vb(100, 118), transform: `rotate(${headTilt}deg) translateY(${alive ? gaze.y * 1.5 : 0}px)`, transition: 'transform 520ms cubic-bezier(.2,.8,.2,1)' }}>
                {/* یقه‌ی پر — زیرِ سر، روی سینه */}
                {RUFF.map((f, i) => (
                  <g key={`ruff${i}`} transform={`translate(${f.x} ${f.y}) rotate(${f.rot})`}>
                    <path d={featherPath(f.len, f.w, f.lean)} fill={i % 2 ? C.body : C.bodyHi} stroke={C.bodyLo} strokeWidth={0.6} strokeOpacity={0.5} />
                  </g>
                ))}
                {(['L', 'R'] as const).map((side) => {
                  const flip = side === 'L' ? 1 : -1;
                  const bx = side === 'L' ? 46 : 154;
                  return (
                    <path
                      key={`${side}-${twitch}`}
                      d={`M${bx} 60 C${bx - 6 * flip} 40 ${bx - 4 * flip} 22 ${bx + 2 * flip} 14 C${bx + 12 * flip} 26 ${bx + 20 * flip} 40 ${bx + 26 * flip} 52 Z`}
                      fill={`url(#${id('wing')})`}
                      className={twitch > 0 && alive ? (side === 'L' ? 'hugo-ear-l' : 'hugo-ear-r') : ''}
                      style={vb(bx + 10 * flip, 56)}
                    />
                  );
                })}

                <path d="M100 26 C150 26 172 56 170 88 C168 116 142 132 100 132 C58 132 32 116 30 88 C28 56 50 26 100 26 Z" fill={`url(#${id('head')})`} />

                {/* نقابِ طلاییِ دورِ چشم‌ها — «ابروی پر» ِ رندر */}
                <path d="M100 58 C88 44 62 42 48 56 C38 68 42 96 60 104 C74 110 92 104 100 94 C108 104 126 110 140 104 C158 96 162 68 152 56 C138 42 112 44 100 58 Z" fill={C.brow} opacity={0.9} />
                <ellipse cx={EYE_L.x} cy={EYE_L.y + 2} rx={23} ry={21} fill={C.face} />
                <ellipse cx={EYE_R.x} cy={EYE_R.y + 2} rx={23} ry={21} fill={C.face} />

                {eye('L')}
                {eye('R')}
                {brow('L')}
                {brow('R')}

                {/* عینک */}
                <g>
                  <rect x={49} y={62} width={52} height={44} rx={13} fill="#FFFFFF" fillOpacity={0.05} stroke={C.frame} strokeWidth={6} />
                  <rect x={99} y={62} width={52} height={44} rx={13} fill="#FFFFFF" fillOpacity={0.05} stroke={C.frame} strokeWidth={6} />
                  <path d="M96 76 Q100 72 104 76" stroke={C.frame} strokeWidth={5} fill="none" strokeLinecap="round" />
                  <path d="M49 76 L33 72" stroke={C.frame} strokeWidth={5} strokeLinecap="round" />
                  <path d="M151 76 L167 72" stroke={C.frame} strokeWidth={5} strokeLinecap="round" />
                  <path d="M56 70 L64 66" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={2.4} strokeLinecap="round" />
                  <path d="M106 70 L114 66" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={2.4} strokeLinecap="round" />
                </g>

                {/* منقار — فکِ پایین با حرف زدن پایین می‌رود */}
                <g>
                  <path
                    d="M92 108 Q100 128 108 108 Q100 112 92 108 Z"
                    fill={C.beakLo}
                    style={{ ...vb(100, 109), transform: `translateY(${beakOpen * 7}px) scaleY(${0.6 + beakOpen * 0.4})`, transition: 'transform 70ms linear' }}
                  />
                  <path d="M88 100 Q100 92 112 100 Q108 116 100 124 Q92 116 88 100 Z" fill={`url(#${id('beak')})`} />
                  <path d="M93 101 Q100 97 105 100" stroke="#FFE3A8" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.7} />
                </g>

                {face.sweat && <path className={loop('hugo-sweat')} d="M164 66 C158 76 158 84 164 86 C170 84 170 76 164 66 Z" fill={C.sweat} style={vb(164, 76)} />}
                {face.question && <text className={loop('hugo-bob')} x={168} y={34} fontSize={34} fontWeight={800} fill={C.brow} style={vb(176, 24)}>?</text>}
                {face.steam && (
                  <g className={loop('hugo-steam')}>
                    <path d="M160 30 l8 -8 M168 36 l10 -4 M156 22 l2 -10" stroke="#FF6B4A" strokeWidth={4} strokeLinecap="round" />
                  </g>
                )}

                {/* کلاه — کمی به راست کج، مثلِ رندر؛ با جشن بالا می‌پرد */}
                <g transform={`translate(0 ${pose.hat}) rotate(6 104 32)`}>
                  <path d="M74 32 L78 -12 Q104 -18 130 -12 L134 32 Z" fill={`url(#${id('hat')})`} />
                  <rect x={76} y={18} width={56} height={10} fill={C.hatBand} />
                  <ellipse cx={104} cy={33} rx={46} ry={9} fill={C.hat} />
                  <ellipse cx={104} cy={31} rx={44} ry={6} fill={C.hatHi} opacity={0.35} />
                  <g className={loop('hugo-feather')} style={vb(128, 24)}>
                    <path d="M126 26 C130 8 140 -10 152 -20 C150 -2 142 14 130 26 Z" fill={C.hatFeather} />
                    <path d="M128 25 C136 10 144 -6 151 -18" stroke="#8A8A92" strokeWidth={1.2} fill="none" />
                  </g>
                </g>
              </g>
              </g>

              {/* سه نقطه‌ی فکر — جای بالی که قبلاً روی صورت می‌رفت */}
              {thinking && (
                <g>
                  {[[50, 10, 3.2], [37, -4, 4.2], [21, -20, 5.4]].map(([cx, cy, r], i) => (
                    <circle key={i} cx={cx} cy={cy} r={r} fill={C.bodyHi} stroke={C.bodyLo} strokeWidth={1}
                      className={loop('hugo-think-dot')} style={{ ...vb(cx, cy), animationDelay: `${i * 0.22}s` }} />
                  ))}
                </g>
              )}

              {/* بال‌ها روی بدن، دو طرف — همان‌طور که در رندر آویزان‌اند */}
              {wing('L')}
              {wing('R')}
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
});
