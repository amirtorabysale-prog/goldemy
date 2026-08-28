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

import { useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';

import { HugoPortrait } from '../hugo/HugoPortrait';
import { useGaze } from '../hugo/presence';
import type { HugoMood } from '../hugo/moods';
import type { HugoPose } from '../hugo/portraits';

type Frame = {
  /** کلیدِ انیمیشن. تصویر و کارتِ متن هر دو روی همین کلید سوییچ می‌شوند تا
      تعویض یک حرکت دیده شود، نه دو حرکتِ ناهماهنگ. */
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

  /**
   * کجی به‌سمتِ اشاره‌گر.
   *
   * ⚠️ رندر نمی‌تواند پلک بزند یا چشم بچرخاند — آن‌ها مسیرهای SVG اند و فقط
   * در `HugoAvatar` وجود دارند. حسِ «دارد نگاهت می‌کند» این‌جا از متمایل شدنِ
   * خودِ پرتره می‌آید، نه از چشم.
   *
   * `useGaze` عمداً به‌جای یک شنودِ محلی استفاده شده: یک `pointermove` در سطحِ
   * ماژول با چند مشترک، هماهنگ با بقیه‌ی هوگوهای سایت.
   */
  const gaze = useGaze(!reduceMotion, stageRef);
  const frame = frameFor(props);
  const EyebrowIcon = props.loading ? Loader2 : frame.tone === 'alert' ? AlertTriangle : CheckCircle2;

  return (
    <div
      ref={stageRef}
      className="relative mx-auto flex min-h-[290px] w-full max-w-[440px] items-end justify-center overflow-hidden rounded-[2rem] border border-brand/20 bg-[radial-gradient(circle_at_50%_42%,rgba(212,166,42,0.18),transparent_34%),linear-gradient(145deg,rgba(30,34,45,0.92),rgba(13,15,20,0.96))] px-4 pt-8 sm:min-h-[330px]"
    >
      <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:linear-gradient(rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.05)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />

      {/* یک حلقه، نه سه‌تا. نسخه‌ی قبل هم‌زمان یک نبض، یک خط‌چینِ چرخان و یک
          شناور را بی‌نهایت اجرا می‌کرد — پشتِ فرمی که باید آرام باشد. */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 h-44 w-44 rounded-full border border-brand/20 sm:h-52 sm:w-52"
        animate={reduceMotion ? undefined : { scale: [0.96, 1.03, 0.96], opacity: [0.4, 0.65, 0.4] }}
        transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-brand/20 bg-surface-sunken/75 px-2.5 py-1.5 text-[10px] font-bold text-brand backdrop-blur">
        <Sparkles className="h-3 w-3" /> مربی گلدِمی
      </div>

      {/* perspective روی والد است، وگرنه rotateX/Y فقط یک کجیِ تخت می‌شود. */}
      <div className="relative z-10 mb-16 [perspective:900px]">
        <motion.div
          animate={reduceMotion ? undefined : {
            rotateY: gaze.x * 9,
            rotateX: gaze.y * -6,
            x: gaze.x * 10,
            y: gaze.y * 5,
          }}
          transition={{ type: 'spring', stiffness: 90, damping: 18, mass: 0.7 }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={frame.id}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.93, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, scale: 0.97, y: -6 }}
              transition={{ duration: 0.38, ease: 'easeOut' }}
            >
              <HugoPortrait
                mood={frame.mood}
                pose={frame.pose}
                seed={frame.seed ?? 0}
                size={192}
                className="drop-shadow-[0_22px_28px_rgba(0,0,0,.45)]"
              />
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* aria-live فقط از وقتی درست شد که تغییر از اقدامِ کاربر می‌آید. روی
          چرخه‌ی تایمری، همین صفت هر ۴٫۶ ثانیه یک اعلانِ بی‌دلیل می‌ساخت. */}
      <AnimatePresence mode="wait">
        <motion.div
          key={frame.id}
          aria-live="polite"
          className="absolute inset-x-4 bottom-4 z-20 rounded-2xl border border-white/10 bg-surface-raised/90 p-3.5 shadow-xl shadow-black/25 backdrop-blur-xl"
          initial={reduceMotion ? false : { opacity: 0, y: 9 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
          transition={{ duration: 0.38, ease: 'easeOut' }}
        >
          <div className={`mb-1 flex items-center gap-1.5 text-[10px] font-black ${frame.tone === 'alert' ? 'text-alert' : 'text-brand'}`}>
            <EyebrowIcon className={`h-3.5 w-3.5 ${props.loading ? 'animate-spin' : ''}`} />
            {frame.eyebrow}
          </div>
          <p className="text-[11px] leading-6 text-ink-2">{frame.line}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
