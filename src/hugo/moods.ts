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

import { AlertTriangle, CheckCircle2, GraduationCap, Droplets, Brain, type LucideIcon } from 'lucide-react';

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
  neutral:  { bubble: 'bg-surface-raised border-line',              text: 'text-ink-2',    ring: 'ring-brand/20',   dot: 'bg-brand' },
  positive: { bubble: 'bg-brand/10 border-brand/30',  text: 'text-ink-2', ring: 'ring-brand/25', dot: 'bg-brand' },
  warning:  { bubble: 'bg-alert/10 border-alert/30',  text: 'text-ink-2', ring: 'ring-alert/25', dot: 'bg-alert' },
  danger:   { bubble: 'bg-alert/15 border-alert/45', text: 'text-ink',   ring: 'ring-alert/35', dot: 'bg-alert' },
};

export const moodTone = (mood: HugoMood): HugoTone => MOODS[mood]?.tone ?? 'neutral';

/**
 * لحنِ گفت‌وگو — آیکون و برچسبی که بالای حبابِ گفت‌وگو نشان داده می‌شود.
 *
 * از TONE_STYLE جداست چون آن‌جا فقط ۴ تُنِ رنگی هست، ولی گفت‌وگو باید پنج حسِ
 * جدا را نشان بدهد: هشدار، موفقیت، نگران، در حال فکر، و «مربی» — لحنِ
 * پیش‌فرضی که بقیه‌ی حالت‌ها (آرام، متعجب، سردرگم، بازیگوش) به آن برمی‌گردند.
 */
export interface MoodVoice { label: string; icon: LucideIcon }

const COACH: MoodVoice = { label: 'مربی', icon: GraduationCap };
const SUCCESS: MoodVoice = { label: 'موفقیت', icon: CheckCircle2 };
const WARNING: MoodVoice = { label: 'هشدار', icon: AlertTriangle };

export const MOOD_VOICE: Record<HugoMood, MoodVoice> = {
  idle: COACH,
  happy: SUCCESS,
  proud: SUCCESS,
  celebrate: SUCCESS,
  sad: WARNING,
  surprised: COACH,
  angry: WARNING,
  worried: { label: 'نگران', icon: Droplets },
  confused: COACH,
  playful: COACH,
  thinking: { label: 'در حال فکر', icon: Brain },
};
