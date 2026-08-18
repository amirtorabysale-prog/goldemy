/**
 * Goldemy — حالت‌های هوگو
 *
 * هوگو مربیِ سایت است و در همه‌ی بخش‌ها حضور دارد. برای اینکه حضورش «زنده»
 * باشد و نه یک آیکن ثابت، هر واکنشش یک حالت دارد: خوشحال، ناراحت، متعجب،
 * خشمگین، نگران، سردرگم، بازیگوش، متفکر، مغرور، جشن.
 *
 * ⚠️ این فایل فقط *تعریف* حالت‌هاست — نه شکل، نه انیمیشن. شکل در HugoAvatar.tsx
 * ساخته می‌شود و انتخابِ حالت در reactions.ts. این تفکیک عمدی است: افزودن یک
 * واکنش تازه نباید به دست بردن در SVG نیاز داشته باشد.
 *
 * ⚠️ شناسه‌ها نباید عوض شوند — در واکنش‌ها و تست‌ها به همین نام‌ها ارجاع می‌شود.
 */

export type HugoMood =
  | 'idle'
  | 'happy'
  | 'proud'
  | 'celebrate'
  | 'sad'
  | 'surprised'
  | 'angry'
  | 'worried'
  | 'confused'
  | 'playful'
  | 'thinking';

/** لحن هر حالت — رنگ حباب گفت‌وگو از روی همین انتخاب می‌شود، نه سلیقه‌ای. */
export type HugoTone = 'neutral' | 'positive' | 'warning' | 'danger';

export interface MoodSpec {
  /** برچسب فارسی — برای دسترس‌پذیری (aria-label) و پنل ادمین */
  label: string;
  tone: HugoTone;
  /** حرکت بدنه: هر کدام در HugoAvatar به یک انیمیشن وصل است. */
  motion: 'float' | 'bob' | 'shake' | 'tilt' | 'hop' | 'still';
}

export const MOODS: Record<HugoMood, MoodSpec> = {
  idle:      { label: 'آرام',    tone: 'neutral',  motion: 'float' },
  happy:     { label: 'خوشحال',  tone: 'positive', motion: 'bob' },
  proud:     { label: 'راضی',    tone: 'positive', motion: 'bob' },
  celebrate: { label: 'سرِ ذوق', tone: 'positive', motion: 'hop' },
  sad:       { label: 'ناراحت',  tone: 'warning',  motion: 'still' },
  surprised: { label: 'متعجب',   tone: 'neutral',  motion: 'hop' },
  angry:     { label: 'خشمگین',  tone: 'danger',   motion: 'shake' },
  worried:   { label: 'نگران',   tone: 'warning',  motion: 'tilt' },
  confused:  { label: 'سردرگم',  tone: 'neutral',  motion: 'tilt' },
  playful:   { label: 'بازیگوش', tone: 'positive', motion: 'hop' },
  thinking:  { label: 'متفکر',   tone: 'neutral',  motion: 'float' },
};

/** رنگ‌بندی حباب گفت‌وگو بر اساس لحن — یک جا تعریف می‌شود تا همه‌جا یکی باشد. */
export const TONE_STYLE: Record<HugoTone, { bubble: string; text: string; ring: string; dot: string }> = {
  neutral:  { bubble: 'bg-[#1e222d] border-[#2a2e39]',              text: 'text-gray-200',    ring: 'ring-amber-500/20',   dot: 'bg-amber-400' },
  positive: { bubble: 'bg-emerald-950/80 border-emerald-500/30',    text: 'text-emerald-100', ring: 'ring-emerald-500/25', dot: 'bg-emerald-400' },
  warning:  { bubble: 'bg-amber-950/80 border-amber-500/30',        text: 'text-amber-100',   ring: 'ring-amber-500/25',   dot: 'bg-amber-400' },
  danger:   { bubble: 'bg-red-950/80 border-red-500/30',            text: 'text-red-100',     ring: 'ring-red-500/25',     dot: 'bg-red-400' },
};

export const moodTone = (mood: HugoMood): HugoTone => MOODS[mood]?.tone ?? 'neutral';
