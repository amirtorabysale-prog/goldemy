/**
 * هوگو در صفحه‌ی فرود و ورود.
 *
 * ⚠️ این‌جا **رندرِ سه‌بعدی** است، نه `HugoAvatar`. قابش ۱۹۲ پیکسل است و
 * CLAUDE.md می‌گوید بالای ~۱۰۰ پیکسل SVG تختیِ خودش را لو می‌دهد. با
 * `HugoPortrait` نسخه‌ی `public/hugo/` (۲۵۶px، ~۶۵KB) می‌آید — نه فایل‌های
 * `server/assets/hugo/` که ۳۲۰ کیلوبایتی‌اند و فقط مالِ کارتِ تلگرام.
 *
 * 🐛 نسخه‌ی اول یک اسلایدشو بود: سه فریم، هر ۴۶۰۰ms یکی، تا ابد. دو ایراد
 * داشت. اول همان چیزی که `MentorThinking` قبلاً درباره‌اش تصمیم گرفته بود —
 * چرخه‌ای که از اول شروع کند حسِ «گیر کرده» می‌دهد. دوم اینکه کنارِ فرمِ ورود
 * می‌نشیند و با کاری که کاربر آمده انجام دهد رقابت می‌کند: جمله‌ای که نصفه
 * خوانده می‌شد، بدونِ هیچ کنترلی می‌رفت.
 *
 * حالا تایمری در کار نیست. هر تعویض یک **دلیل** دارد: قدمِ فرم، فوکوسِ ورودی،
 * کاملِ شدنِ شماره، خطا. یعنی هوگو به‌جای تبلیغ، دارد فرم را همراهی می‌کند —
 * و چون تغییر از اقدامِ کاربر می‌آید، `aria-live` هم به‌جای اسپم، خبرِ مفید
 * می‌دهد.
 */

import { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Loader2, Pause, Play, Sparkles } from 'lucide-react';

import { HugoPortrait } from '../hugo/HugoPortrait';
import { useGaze } from '../hugo/presence';
import type { HugoMood } from '../hugo/moods';
import type { HugoPose } from '../hugo/portraits';

type Frame = {
  /** شناسه‌ی حالت؛ پرتره برای حفظ کراس‌فید روی این کلید دوباره mount نمی‌شود. */
  id: string;
  mood: HugoMood;
  /** ژستِ مستقیم، وقتی حالت به‌تنهایی آن لحظه را نمی‌رساند. */
  pose?: HugoPose;
  /** کدام رندرِ آن حالت. ثابت است تا با هر رندرِ React چهره نپرد. */
  seed?: number;
  eyebrow: string;
  line: string;
  /**
   * ⚠️ آیکون هم باید با فریم عوض شود. نسخه‌ی قبل روی *همه‌ی* فریم‌ها یک تیک
   * می‌گذاشت — یعنی «یک جای کار درست نیست» با علامتِ تأیید کنارش می‌آمد.
   * `alert` توکنِ موجودِ همین کار است، پالتِ تازه‌ای در کار نیست.
   */
  tone?: 'brand' | 'alert';
};

/**
 * ترتیب مهم است: از خاص به عام خوانده می‌شود.
 *
 * ⚠️ خطا بالاتر از «آماده» است. کاربری که کدِ اشتباه زده، شماره‌اش هنوز معتبر
 * است — اگر «آماده» برنده می‌شد، هوگو درست وسطِ خطا لبخند می‌زد.
 */
function frameFor({ step, loading, hasError, ready, focused }: LandingHugoProps): Frame {
  if (loading) {
    return {
      id: 'loading',
      mood: 'thinking',
      seed: 0,
      eyebrow: 'در حال آماده‌سازی',
      line: 'چند لحظه صبر کن؛ من همین‌جا هستم.',
    };
  }

  if (hasError) {
    return {
      id: 'error',
      mood: 'confused',
      seed: 0,
      tone: 'alert',
      eyebrow: 'یک جای کار درست نیست',
      line: 'پیام زیرِ فرم را ببین؛ شماره یا کد را اصلاح کنیم و دوباره ادامه بدهیم.',
    };
  }

  if (ready) {
    return step === 'otp'
      ? {
        id: 'otp-ready',
        mood: 'celebrate',
        seed: 1,
        eyebrow: 'همین بود',
        line: 'کد کامل شد. بزن بریم تا زمینِ تمرینت را باز کنم.',
      }
      : {
        id: 'phone-ready',
        mood: 'proud',
        seed: 0,
        eyebrow: 'شماره‌ات درست است',
        line: 'کدِ ورود را برایت می‌فرستم؛ هیچ کارت بانکی و هیچ هزینه‌ای در کار نیست.',
      };
  }

  if (focused) {
    return step === 'otp'
      ? {
        id: 'otp-focus',
        mood: 'thinking',
        seed: 1,
        eyebrow: 'دارم نگاه می‌کنم',
        line: 'کدِ پنج‌رقمی را وارد کن — همان چیزی که همین الان برایت آمد.',
      }
      : {
        id: 'phone-focus',
        mood: 'thinking',
        seed: 1,
        eyebrow: 'دارم نگاه می‌کنم',
        line: 'شماره را با 09 شروع کن؛ فقط برای همین یک‌بار ورود لازمش دارم.',
      };
  }

  if (step === 'otp') {
    return {
      id: 'otp',
      mood: 'thinking',
      seed: 1,
      eyebrow: 'فقط یک قدم مانده',
      line: 'کدِ پنج‌رقمی را وارد کن تا زمینِ تمرینت را با 25 میلیون سرمایه‌ی مجازی بسازم.',
    };
  }

  return {
    id: 'welcome',
    mood: 'happy',
    pose: 'greeting',
    eyebrow: 'سلام، من هوگو هستم',
    line: 'این‌جا می‌توانی اشتباه کنی، بدون اینکه سرمایه‌ی واقعی‌ات هزینه‌اش را بدهد.',
  };
}

type LandingHugoProps = {
  step: 'phone' | 'otp';
  loading: boolean;
  hasError: boolean;
  /** ورودیِ همین قدم معتبر و کامل است. */
  ready: boolean;
  /** کاربر همین حالا داخلِ یکی از ورودی‌هاست. */
  focused: boolean;
};

export function LandingHugo(props: LandingHugoProps) {
  const reduceMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.2 });
  const [paused, setPaused] = useState(false);
  const alive = !reduceMotion && !paused && inView;
  const gaze = useGaze(alive, stageRef);
  const frame = frameFor(props);
  const EyebrowIcon = props.loading ? Loader2 : frame.tone === 'alert' ? AlertTriangle : CheckCircle2;

  return (
    <div ref={stageRef} className="hugo-stage">
      <div className="hugo-stage-toolbar">
        <span className="flex items-center gap-2 text-xs text-brand"><Sparkles className="h-3.5 w-3.5" /> مربی گلدِمی</span>
        {!reduceMotion && (
          <button type="button" className="hugo-motion-toggle" onClick={() => setPaused(value => !value)} aria-pressed={paused} aria-label="توقف حرکت هوگو">
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? 'ادامه حرکت' : 'توقف حرکت'}
          </button>
        )}
      </div>
      <div className="hugo-stage-character">
        <span className="hugo-ground-shadow" aria-hidden="true" />
        <motion.div
          animate={{ rotateY: alive ? gaze.x * 5 : 0, rotateX: alive ? gaze.y * -3 : 0, x: alive ? gaze.x * 4 : 0 }}
          transition={alive ? { type: 'spring', stiffness: 90, damping: 18, mass: 0.7 } : { duration: 0 }}
        >
          {/* A small grounded breath replaces floating. The portrait stays mounted
              so its existing crossfade handles expression changes without a blank frame. */}
          <motion.div
            style={{ transformOrigin: '50% 90%' }}
            animate={alive ? { scaleY: [1, 1.018, 1], rotate: [0, 0.35, 0] } : { scaleY: 1, rotate: 0 }}
            transition={alive ? { duration: 4.8, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
          >
            <HugoPortrait mood={frame.mood} pose={frame.pose} seed={frame.seed ?? 0} size={192} animated={false} className="drop-shadow-[0_22px_28px_rgba(0,0,0,.45)]" />
          </motion.div>
        </motion.div>
      </div>
      <div aria-live="polite" aria-atomic="true" className="hugo-stage-speech">
        <div className={`mb-1 flex items-center gap-1.5 text-xs font-bold ${frame.tone === 'alert' ? 'text-alert' : 'text-ai-text'}`}>
          <EyebrowIcon className={`h-3.5 w-3.5 ${props.loading && alive ? 'animate-spin' : ''}`} />
          {frame.eyebrow}
        </div>
        <p className="text-xs leading-6 text-ink-2">{frame.line}</p>
      </div>
    </div>
  );
}
