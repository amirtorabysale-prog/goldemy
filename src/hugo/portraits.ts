/**
 * Goldemy — پرتره‌های هوگو
 *
 * سایت دو هوگو دارد و این عمدی است:
 *
 * - **`HugoAvatar`** (SVG درون‌خطی) برای هر جایی که کوچک است یا باید حرکت کند:
 *   هدر، حبابِ گفت‌وگو، کنارِ یک خطِ متن. در ۲۸ پیکسل تیز می‌ماند، صفر بایت
 *   وزن دارد، و بینِ حالت‌ها *مورف* می‌شود.
 * - **`HugoPortrait`** (رندرِ سه‌بعدی) برای صحنه‌های بزرگ: مودالِ خوش‌آمد،
 *   پایانِ مسیر، تحلیلِ میدان، حالت‌های خالی. بالای صد پیکسل، رندر از SVG
 *   جان‌دارتر است — همان تصویری که کانالِ تلگرام هم نشان می‌دهد.
 *
 * ⚠️ عکسِ این دو غلط است: رندر در ۲۸ پیکسل یک لکه‌ی قهوه‌ای می‌شود، و SVG در
 * ۱۶۰ پیکسل تختیِ خودش را لو می‌دهد.
 *
 * ⚠️ فایل‌ها با `node scripts/marketing/hugo-web.mjs` ساخته می‌شوند و همان
 * اسکریپت *همین فایل* را می‌خواند تا بفهمد کدام‌ها لازم‌اند. اگر حالتی این‌جا
 * اضافه شد، اسکریپت باید دوباره اجرا شود وگرنه تصویر ۴۰۴ می‌گیرد و
 * `HugoPortrait` بی‌صدا به SVG برمی‌گردد.
 */

import type { HugoMood } from './moods';

/**
 * چند رندر برای هر حالت.
 *
 * ⚠️ دلیلِ چندتایی بودن همان دلیلِ چندجمله‌ای بودنِ واکنش‌هاست: کاربری که سه
 * بار پشت‌سرهم ضرر می‌کند نباید سه بار عینِ همان تصویر را ببیند. انتخاب در
 * `HugoPortrait` انجام می‌شود، نه این‌جا.
 */
export const PORTRAITS: Record<HugoMood, readonly string[]> = {
  idle:      ['pleasant-friendly', 'peaceful-relaxed'],
  happy:     ['winkingcheerful', 'joyful-laughing'],
  proud:     ['smug-confident'],
  celebrate: ['victorious-celebrating', 'excited-welcoming'],
  sad:       ['dejected-sulking', 'crying-tearful'],
  surprised: ['shocked-surprised'],
  angry:     ['angry-furious', 'serious-stern'],
  worried:   ['frantic-stressed', 'terrified-panicked'],
  confused:  ['confused-puzzled', 'suspicious-skeptical'],
  playful:   ['playful-wink', 'mischievous-smirking'],
  thinking:  ['thinking-pondering', 'focused-attentive'],
};

/**
 * ژست‌هایی که به هیچ *حالتی* وصل نیستند و مستقیم صدا زده می‌شوند.
 *
 * ⚠️ اینها حالت نیستند و نباید به `HugoMood` اضافه شوند: «سلام» یک احساس
 * نیست، یک لحظه‌ی مشخص در محصول است. اگر حالت می‌شدند، `reactions.ts` باید
 * برایشان جمله می‌داشت و پنل ادمین قابلِ ویرایششان نشان می‌داد — در حالی که
 * هیچ رویدادی به آن‌ها نمی‌رسد.
 */
export const POSES = {
  /** مودالِ خوش‌آمد و اولین ورود. */
  greeting: 'waving-greeting',
  /** بی‌فعالیتیِ طولانی. */
  sleepy: 'yawning-sleep',
  /** یک نکته‌ی «بینِ خودمان بماند». */
  secret: 'shushing-secretive',
  /** حالتِ خالی که دعوت به اقدام است، نه اطلاعیه. */
  chatty: 'chatty',
} as const;

export type HugoPose = keyof typeof POSES;

/** مسیرِ عمومیِ یک رندر. با `public/hugo/` سرو می‌شود. */
export const portraitSrc = (name: string) => `/hugo/${name}.png`;

/**
 * یک رندر برای این حالت.
 *
 * ⚠️ `seed` عمدی است و تصادفی نیست: با یک seedِ ثابت (مثلاً شناسه‌ی معامله)
 * تصویر بینِ رندرهای React عوض نمی‌شود. اگر هر بار `Math.random()` بود، هر
 * تغییرِ بی‌ربطِ state چهره‌ی هوگو را می‌پراند.
 */
export function portraitFor(mood: HugoMood, seed = 0): string {
  const list = PORTRAITS[mood] ?? PORTRAITS.idle;
  return list[Math.abs(seed) % list.length];
}
