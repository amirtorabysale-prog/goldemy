/**
 * Goldemy — مسیر شروع (رابط کاربری)
 *
 * سه نمای یک چیز:
 *   WelcomeGate  — اولین باری که کاربر وارد می‌شود؛ هوگو خودش را معرفی می‌کند
 *                  و کل مسیر را نشان می‌دهد
 *   JourneyCard  — نوار بالای داشبورد در روزهای بعد؛ همان مسیر، جمع‌وجورتر
 *   JourneyPath  — خودِ پلکان، مشترک بین آن دو
 *
 * چرا پلکانِ عمودی و نه چهار کارتِ کنار هم: کارت‌ها هم‌ارزش به نظر می‌رسند و
 * کاربر از وسط شروع می‌کند. پلکان یک جهت دارد و همان جهت، پیام اصلی است —
 * «این‌ها ترتیب دارند».
 *
 * ⚠️ هیچ‌کدام از این‌ها قدمی را «تمام‌شده» اعلام نمی‌کنند. تنها کارشان بردنِ
 * کاربر به بخش درست است؛ بسته شدن قدم با انجام دادن کار واقعی اتفاق می‌افتد
 * (server/services/onboardingJourney.js).
 */

import { AnimatePresence, motion } from 'motion/react';
import { Check, Lock, ChevronLeft, Sparkles, X, Compass } from 'lucide-react';

import { HugoAvatar } from '../hugo/HugoAvatar';
import type { HugoMood } from '../hugo/moods';
import type { JourneyState, JourneyStep } from '../types';
import type { RouteId } from '../router';

/** رنگ‌بندی هر وضعیت — یک جا، تا سه نما دقیقاً یک‌شکل بمانند. */
const NODE = {
  // ⚠️ تمام‌شده طلایی است نه سبز. سبز فقط جهت بازار را می‌گوید؛ اگر پیشرفت
  // هم سبز باشد، کاربر «قدم را رفتم» و «سود کردم» را یک‌جور می‌بیند.
  done:    { ring: 'border-brand/60 bg-brand/15 text-brand',                    line: 'bg-brand/50',       title: 'text-brand' },
  current: { ring: 'border-amber-400 bg-amber-500/20 text-amber-300',          line: 'bg-[#2a2e39]',      title: 'text-white' },
  locked:  { ring: 'border-[#2a2e39] bg-[#131722] text-gray-600',              line: 'bg-[#2a2e39]',      title: 'text-gray-500' },
} as const;

function StepNode({ step, isLast, onGo }: { step: JourneyStep; isLast: boolean; onGo: (r: RouteId) => void }) {
  const tone = NODE[step.status];

  return (
    <div className="flex gap-3">
      {/* ستون پلکان: دایره + خطِ اتصال به قدم بعدی */}
      <div className="flex flex-col items-center shrink-0">
        <motion.div
          initial={false}
          animate={step.status === 'current' ? { scale: [1, 1.06, 1] } : { scale: 1 }}
          transition={step.status === 'current' ? { duration: 2, repeat: Infinity, ease: 'easeInOut' } : undefined}
          className={`w-10 h-10 rounded-2xl border-2 flex items-center justify-center font-black text-sm ${tone.ring}`}
        >
          {step.status === 'done' ? <Check className="h-5 w-5" />
            : step.status === 'locked' ? <Lock className="h-4 w-4" />
            : step.order}
        </motion.div>
        {!isLast && <div className={`w-0.5 flex-1 min-h-[1.5rem] my-1 rounded-full ${tone.line}`} />}
      </div>

      {/* متن قدم */}
      <div className={`flex-1 min-w-0 ${isLast ? 'pb-0' : 'pb-5'}`}>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-bold tracking-widest text-gray-500">{step.kicker}</span>
          {step.status === 'done' && <span className="text-[10px] font-bold text-brand">انجام شد</span>}
        </div>
        <h4 className={`text-sm font-black leading-snug mt-0.5 ${tone.title}`}>{step.title}</h4>

        {step.status !== 'locked' && (
          <p className="text-[11px] text-gray-400 leading-relaxed mt-1.5">{step.description}</p>
        )}

        {step.status === 'current' && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={() => onGo(step.route)}
              className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-black text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer"
            >
              {step.cta} <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="inline-flex items-center gap-1 text-[10px] text-amber-400/80">
              <Sparkles className="h-3 w-3" /> {step.reward}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function JourneyPath({ state, onGo }: { state: JourneyState; onGo: (r: RouteId) => void }) {
  return (
    <div className="flex flex-col">
      {state.steps.map((step, i) => (
        <StepNode key={step.id} step={step} isLast={i === state.steps.length - 1} onGo={onGo} />
      ))}
    </div>
  );
}

/** نوار پیشرفت — همان چیزی که در دولینگو بالای صفحه است. */
function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className="h-1.5 bg-[#131722] rounded-full overflow-hidden">
      <motion.div
        className="h-full bg-gradient-to-l from-amber-400 to-amber-500 rounded-full"
        initial={{ width: 0 }}
        animate={{ width: `${percent}%` }}
        transition={{ type: 'spring', damping: 20, stiffness: 120 }}
      />
    </div>
  );
}

/**
 * کارت داشبورد.
 *
 * جمع‌وجور است ولی مسیر کامل را نشان می‌دهد — کاربر باید همیشه بداند چند قدم
 * مانده، نه فقط قدم بعدی. «مسیر را کنار بگذار» هست چون اجبار، یادگیری را
 * خراب می‌کند؛ ولی برگرداندنش هم یک کلیک است.
 */
export function JourneyCard({
  state, onGo, onSkip,
}: {
  state: JourneyState;
  onGo: (r: RouteId) => void;
  onSkip: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-l from-amber-500/8 via-[#1e222d] to-[#1e222d] p-5 sm:p-6">
      <div className="absolute -top-20 -left-16 w-56 h-56 rounded-full bg-amber-500 blur-3xl opacity-10" />

      <div className="relative">
        <div className="flex items-start gap-3 mb-4">
          <div className="shrink-0 -mt-1">
            <HugoAvatar mood={(state.headline.mood as HugoMood) ?? 'idle'} size={52} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold tracking-widest text-amber-400/80">مسیر شروع با هوگو</p>
              <button
                onClick={onSkip}
                className="text-[11px] text-gray-500 hover:text-gray-300 transition-colors cursor-pointer shrink-0"
              >
                فعلاً نه
              </button>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed mt-1">{state.headline.line}</p>
            <div className="flex items-center gap-2 mt-2.5">
              <div className="flex-1"><ProgressBar percent={state.percent} /></div>
              {/* «از» و نه «/» — در متن راست‌به‌چپ، اسلش دو عدد را جابه‌جا نشان می‌دهد. */}
              <span className="text-[10px] text-gray-400 shrink-0">{state.doneCount} از {state.total}</span>
            </div>
          </div>
        </div>

        <JourneyPath state={state} onGo={onGo} />
      </div>
    </div>
  );
}

/**
 * مودال خوش‌آمد — فقط یک بار، در اولین ورود.
 *
 * ⚠️ عمداً بعد از سؤال‌های آشنایی باز نمی‌شود، بلکه *به‌جای* دیوارِ پرسش،
 * اولین چیزی است که کاربر می‌بیند: اول توضیح بده کجا آمده، بعد سؤال بپرس.
 */
export function WelcomeGate({
  state, name, onStart, onSkip,
}: {
  state: JourneyState;
  name?: string | null;
  onStart: () => void;
  onSkip: () => void;
}) {
  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center sm:p-4" dir="rtl">
        <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />

        <motion.div
          initial={{ y: 30, opacity: 0, scale: 0.97 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 20, opacity: 0 }}
          transition={{ type: 'spring', damping: 22, stiffness: 220 }}
          className="relative w-full sm:max-w-lg bg-[#1e222d] border border-[#2a2e39] rounded-t-3xl sm:rounded-3xl z-10 max-h-[92vh] overflow-y-auto"
        >
          <button
            onClick={onSkip}
            className="absolute top-4 left-4 p-1.5 text-gray-500 hover:text-white rounded-lg cursor-pointer z-10"
            title="بعداً"
          >
            <X className="h-4 w-4" />
          </button>

          {/* معرفی هوگو */}
          <div className="p-6 pb-5 text-center border-b border-[#2a2e39] bg-gradient-to-b from-amber-500/8 to-transparent">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 12, stiffness: 180, delay: 0.1 }}
              className="inline-block"
            >
              <HugoAvatar mood="playful" size={112} />
            </motion.div>

            <h2 className="text-lg font-black text-white mt-3">
              {name ? `سلام ${name}!` : 'سلام!'} من هوگوام
            </h2>
            <p className="text-xs text-gray-300 leading-relaxed mt-2 max-w-sm mx-auto">
              مربی این‌جا. کارم این است که نگذارم گم شوی. چهار قدم برایت چیده‌ام —
              بعد از این چهار تا، کل سایت را بلدی و خودت انتخاب می‌کنی کجا بروی.
            </p>
          </div>

          {/* پلکان */}
          <div className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Compass className="h-4 w-4 text-amber-400" />
              <span className="text-[11px] font-bold tracking-widest text-amber-400/80">مسیر شروع</span>
            </div>

            <JourneyPath state={state} onGo={() => onStart()} />
          </div>

          <div className="p-5 pt-0 space-y-2.5">
            <button
              onClick={onStart}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-black text-sm py-3.5 rounded-xl transition-colors cursor-pointer"
            >
              بزن بریم
            </button>
            <button
              onClick={onSkip}
              className="w-full text-[11px] text-gray-500 hover:text-gray-300 py-2 transition-colors cursor-pointer"
            >
              خودم می‌گردم
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

/**
 * جشنِ پایان مسیر.
 * یک‌بار و کوتاه — سرور با `justCompleted` تضمین می‌کند دوباره تکرار نشود.
 */
export function JourneyFinale({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm cursor-pointer" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 16, stiffness: 200 }}
        className="relative w-full max-w-sm bg-[#1e222d] border border-brand/30 rounded-3xl p-7 text-center z-10"
      >
        <HugoAvatar mood="celebrate" size={120} />
        <h3 className="text-lg font-black text-white mt-3">مسیر شروع تمام شد!</h3>
        <p className="text-xs text-gray-300 leading-relaxed mt-2">
          هر چهار بخش را لمس کردی: خودت را معرفی کردی، تصمیم گرفتی، معامله کردی و
          یک درس را قبول شدی. از این‌جا به بعد من همراهت هستم ولی مسیر را خودت
          انتخاب می‌کنی.
        </p>
        <button
          onClick={onClose}
          className="mt-5 w-full bg-brand hover:bg-brand-soft text-slate-900 font-black text-sm py-3 rounded-xl transition-colors cursor-pointer"
        >
          ادامه می‌دهم
        </button>
      </motion.div>
    </div>
  );
}
