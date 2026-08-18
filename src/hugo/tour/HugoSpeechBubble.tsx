/**
 * Goldemy — حبابِ گفت‌وگوی تور
 *
 * از همان useTypewriter و MOOD_VOICE استفاده می‌کند که حبابِ شناورِ هوگو
 * (HugoProvider) استفاده می‌کند — دو تا نباید دو حسِ متفاوت بدهند.
 */

import { motion } from 'motion/react';
import { ChevronRight, ChevronLeft, X } from 'lucide-react';

import { MOOD_VOICE, type HugoMood } from '../moods';
import { useTypewriter } from '../useTypewriter';
import { playTypeTick } from '../typeSound';

export function HugoSpeechBubble({
  mood, title, message, stepIndex, totalSteps, canGoPrev, isFinale, cta, finaleActions,
  onNext, onPrev, onSkip, reduceMotion, soundMuted,
}: {
  mood: HugoMood;
  title?: string;
  message: string;
  stepIndex: number;
  totalSteps: number;
  canGoPrev: boolean;
  isFinale: boolean;
  /** اگر باشد، به‌جای «بعدی» یک دکمه‌ی CTA بزرگ نشان داده می‌شود. */
  cta?: string;
  /** فقط برای فینال: دو دکمه به‌جای نوارِ معمولیِ قبلی/بعدی/رد کردن. */
  finaleActions?: { primary: { label: string; onClick: () => void }; secondary: { label: string; onClick: () => void } };
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  reduceMotion: boolean;
  soundMuted: boolean;
}) {
  const voice = MOOD_VOICE[mood];
  const VoiceIcon = voice.icon;
  const { shown, done } = useTypewriter(message, {
    enabled: !reduceMotion,
    resetKey: `${stepIndex}-${message}`,
    speed: 22,
    onTick: () => { if (!soundMuted) playTypeTick(); },
  });

  return (
    <motion.div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={title ?? voice.label}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 8 }}
      transition={{ type: 'spring', damping: 20, stiffness: 260 }}
      /* min-w-0 و flex-1: بدونشان حباب در فلکسِ گروه کوچک نمی‌شود و هوگو را
         روی صفحه‌های باریک از لبه‌ی صفحه بیرون هل می‌دهد. */
      className="relative w-[min(19rem,88vw)] min-w-0 flex-1 rounded-2xl border border-amber-500/25 bg-[#1a1d26]/95 backdrop-blur-md p-4 shadow-2xl shadow-black/50"
    >
      {/* 🐛 z-10 لازم است: ردیفِ عنوانِ پایین‌تر با اینکه pl-5 دارد، جعبه‌اش از
          x=0 شروع می‌شود و چون *بعد* از این دکمه می‌آید، رویدادِ اشاره‌گر را
          می‌بلعید و ✕ کلیک‌ناپذیر بود — کاربر فقط با Escape یا دکمه‌ی پاورقی
          می‌توانست تور را ببندد. */}
      <button
        onClick={onSkip}
        className="absolute top-3 left-3 z-10 p-0.5 text-gray-500 hover:text-white cursor-pointer"
        title="رد کردن راهنما"
        aria-label="رد کردن راهنما"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      {/* pl-5: جا برای دکمه‌ی بستنِ absolute (top-3 left-3) — وگرنه شمارنده زیرش گم می‌شود */}
      <div className="flex items-center gap-1.5 mb-1.5 pl-5 opacity-85">
        <VoiceIcon className="h-3.5 w-3.5 shrink-0 text-amber-300" />
        <span className="text-[10px] font-bold text-amber-300">{voice.label}</span>
        {!isFinale && (
          <span className="text-[10px] text-gray-500 mr-auto font-mono" dir="ltr">
            {stepIndex} / {totalSteps}
          </span>
        )}
      </div>

      {title && <h4 className="text-sm font-black text-white mb-1">{title}</h4>}

      <p className="text-[12px] leading-relaxed text-gray-200 min-h-[2.5em]">
        {shown}
        {!done && (
          <span aria-hidden="true" className="inline-block w-[2px] h-[11px] align-middle mr-0.5 bg-amber-300 animate-pulse" />
        )}
      </p>

      {!isFinale && totalSteps > 1 && (
        <div className="h-1 bg-[#131722] rounded-full overflow-hidden mt-3">
          <motion.div
            className="h-full bg-gradient-to-l from-amber-400 to-amber-500 rounded-full"
            initial={false}
            animate={{ width: `${(stepIndex / totalSteps) * 100}%` }}
            transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 22, stiffness: 140 }}
          />
        </div>
      )}

      <div className="flex items-center gap-2 mt-3">
        {finaleActions ? (
          <div className="flex flex-col gap-2 w-full">
            <button
              onClick={finaleActions.primary.onClick}
              className="hugo-tour-primary w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-black text-xs py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              {finaleActions.primary.label}
            </button>
            <button
              onClick={finaleActions.secondary.onClick}
              className="w-full text-[11px] text-gray-400 hover:text-gray-200 py-1.5 transition-colors cursor-pointer"
            >
              {finaleActions.secondary.label}
            </button>
          </div>
        ) : cta ? (
          <button
            onClick={onNext}
            className="hugo-tour-primary flex-1 bg-amber-500 hover:bg-amber-400 text-slate-900 font-black text-xs py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            {cta}
          </button>
        ) : (
          <>
            <button
              onClick={onPrev}
              disabled={!canGoPrev}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-bold text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" /> قبلی
            </button>
            <button
              onClick={onSkip}
              className="text-[11px] text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
            >
              رد کردن راهنما
            </button>
            <button
              onClick={onNext}
              className="hugo-tour-primary mr-auto flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-900 font-black text-[11px] px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
            >
              {isFinale ? 'باشه' : 'بعدی'} <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}
