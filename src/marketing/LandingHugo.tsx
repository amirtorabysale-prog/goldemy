import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Sparkles } from 'lucide-react';

import { HugoMarketingImage, type HugoMood } from './HugoMarketingImage';

type HugoFrame = { mood: HugoMood; line: string; eyebrow: string };

const PHONE_FRAMES: HugoFrame[] = [
  {
    mood: 'waving-greeting',
    eyebrow: 'سلام، من هوگو هستم',
    line: 'اینجا می‌توانی اشتباه کنی، بدون اینکه سرمایه واقعی‌ات هزینه‌اش را بدهد.',
  },
  {
    mood: 'excited-welcoming',
    eyebrow: 'تمرین، نه سیگنال',
    line: 'من قرار نیست آینده را حدس بزنم؛ کمک می‌کنم تصمیم‌های خودت را بهتر ببینی.',
  },
  {
    mood: 'smug-confident',
    eyebrow: 'هر معامله یک سرنخ است',
    line: 'از روی انتخاب‌هایت، الگوی ترس، طمع، صبر و انضباطت کم‌کم روشن می‌شود.',
  },
];

const OTP_FRAMES: HugoFrame[] = [
  {
    mood: 'focused-attentive',
    eyebrow: 'فقط یک قدم مانده',
    line: 'کد پنج‌رقمی را وارد کن تا زمین تمرینت را با ۲۵ میلیون سرمایه مجازی بسازیم.',
  },
  {
    mood: 'thinking-pondering',
    eyebrow: 'پیامک را پیدا نکردی؟',
    line: 'شماره را دوباره بررسی کن؛ هر زمان خواستی می‌توانی به مرحله قبل برگردی.',
  },
];

const ERROR_FRAME: HugoFrame = {
  mood: 'confused-puzzled',
  eyebrow: 'یک جای کار درست نیست',
  line: 'پیام زیر فرم را ببین؛ شماره یا کد را اصلاح کنیم و دوباره ادامه بدهیم.',
};

export function LandingHugo({ step, loading, hasError }: {
  step: 'phone' | 'otp';
  loading: boolean;
  hasError: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const frames = useMemo(() => hasError ? [ERROR_FRAME] : step === 'otp' ? OTP_FRAMES : PHONE_FRAMES, [hasError, step]);
  const [index, setIndex] = useState(0);

  useEffect(() => { setIndex(0); }, [frames]);
  useEffect(() => {
    if (reduceMotion || frames.length < 2 || loading) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % frames.length), 4600);
    return () => window.clearInterval(timer);
  }, [frames, loading, reduceMotion]);

  const frame = loading
    ? { mood: 'focused-attentive' as const, eyebrow: 'در حال آماده‌سازی', line: 'چند لحظه صبر کن؛ من اینجا هستم.' }
    : frames[index] ?? frames[0];

  return (
    <div className="relative mx-auto flex min-h-[290px] w-full max-w-[440px] items-end justify-center overflow-hidden rounded-[2rem] border border-brand/20 bg-[radial-gradient(circle_at_50%_42%,rgba(212,166,42,0.18),transparent_34%),linear-gradient(145deg,rgba(30,34,45,0.92),rgba(13,15,20,0.96))] px-4 pt-8 sm:min-h-[330px]">
      <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:linear-gradient(rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.05)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 h-44 w-44 rounded-full border border-brand/20 sm:h-52 sm:w-52"
        animate={reduceMotion ? undefined : { scale: [0.94, 1.05, 0.94], opacity: [0.35, 0.7, 0.35] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-[5.25rem] h-36 w-36 rounded-full border border-dashed border-brand/25 sm:h-44 sm:w-44"
        animate={reduceMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
      />

      <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-brand/20 bg-surface-sunken/75 px-2.5 py-1.5 text-[10px] font-bold text-brand backdrop-blur">
        <Sparkles className="h-3 w-3" /> مربی گلدِمی
      </div>

      <motion.div
        className="relative z-10 mb-16 h-48 w-48 sm:h-56 sm:w-56"
        animate={reduceMotion ? undefined : { y: [0, -7, 0], rotate: [0, -0.7, 0.7, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${frame.mood}-${frame.eyebrow}`}
            className="absolute inset-0"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.92, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: -6 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <HugoMarketingImage mood={frame.mood} priority className="h-full w-full drop-shadow-[0_22px_28px_rgba(0,0,0,.45)]" />
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${frame.eyebrow}-${frame.line}`}
          className="absolute inset-x-4 bottom-4 z-20 rounded-2xl border border-white/10 bg-surface-raised/90 p-3.5 shadow-xl shadow-black/25 backdrop-blur-xl"
          initial={reduceMotion ? false : { opacity: 0, y: 9 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
          transition={{ duration: 0.35 }}
        >
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-black text-brand"><CheckCircle2 className="h-3.5 w-3.5" />{frame.eyebrow}</div>
          <p className="text-[11px] leading-6 text-ink-2">{frame.line}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
