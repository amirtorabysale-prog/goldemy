/**
 * Goldemy — حضور هوگو در کل سایت
 *
 * یک Provider که هر جای برنامه بتواند بگوید «این اتفاق افتاد» و هوگو واکنش
 * نشان دهد، به‌علاوه‌ی خودِ ویجت شناوری که او را نشان می‌دهد.
 *
 * چرا context و نه یک کامپوننت در هر صفحه: واکنش‌ها از همه‌جا می‌آیند — از
 * بسته شدن یک معامله در پوسته، از نتیجه‌ی آزمون در مسیر آموزش، از پایان یک
 * تلاش در میدان تصمیم. اگر هر صفحه هوگوی خودش را داشت، کاربر هنگام جابه‌جایی
 * بین صفحه‌ها چند هوگوی ناهماهنگ می‌دید.
 *
 * ⚠️ اولویت، جدی است: یک «حد ضرر نگذاشتی» (اولویت ۸) نباید با یک «هنوز
 * این‌جایی؟» (اولویت ۲) از صفحه پاک شود. واکنشِ کم‌اهمیت‌تر وقتی حرف مهم‌تری
 * روی صفحه است، اصلاً نمایش داده نمی‌شود.
 *
 * ⚠️ قابل خاموش کردن است و انتخابش می‌ماند. یک مربی که نشود ساکتش کرد، از
 * کمک به مزاحمت تبدیل می‌شود — و کاربری که راهی برای ساکت کردنش ندارد، کل
 * سایت را می‌بندد.
 */

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X, Volume2, VolumeX, Volume1 } from 'lucide-react';

import { HugoPortrait } from './HugoPortrait';
import { TONE_STYLE, MOOD_VOICE, moodTone, MOODS, type HugoMood } from './moods';
import {
  hugoReaction, HUGO_EVENTS, type HugoEvent, type HugoReaction, type HugoReactionOverride,
} from './reactions';
import { useTypewriter } from './useTypewriter';
import { useIdle } from './useIdle';
import { useRestingMood } from './presence';
import { playTypeTick } from './typeSound';

/** true وقتی media query برقرار است؛ با تغییرِ اندازه‌ی پنجره به‌روز می‌شود. */
function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}
import { BACKEND_URL } from '../lib/constants';

const MUTE_KEY = 'goldemy_hugo_muted';
/** جدا از MUTE_KEY عمداً: خاموش کردنِ کلِ هوگو با خاموش کردنِ فقط صدای تایپ فرق دارد. */
const SOUND_MUTE_KEY = 'goldemy_hugo_sound_muted';

/**
 * چند دقیقه سکوت یعنی «کاربر گیر کرده یا حواسش جای دیگری است».
 *
 * ⚠️ سه دقیقه عمدی است و کوتاه‌تر نمی‌شود: کسی که دارد یک چارت را تحلیل
 * می‌کند ممکن است یک دقیقه‌ی تمام تکان نخورد و آن سکوت *کارِ درست* است. یک
 * مربی که وسطِ فکر کردن حرف بزند، مزاحم است نه همراه.
 */
const IDLE_AFTER_MS = 3 * 60_000;

type ActionRoute = NonNullable<HugoReaction['action']>['route'];
const ACTION_ROUTES = new Set<string>(['dashboard', 'terminal', 'academy', 'arena', 'ai-mentor', 'profile']);

type Speech = HugoReaction & { id: number };

interface HugoApi {
  /** واکنش به یک رویدادِ شناخته‌شده. */
  react: (event: HugoEvent) => void;
  /** جمله‌ی دلخواه — برای متن‌هایی که از سرور می‌آیند (مثل جمله‌ی قدمِ مسیر). */
  say: (input: { mood: HugoMood; line: string; ttl?: number; priority?: number; action?: HugoReaction['action'] }) => void;
  muted: boolean;
  setMuted: (v: boolean) => void;
  dismiss: () => void;
  /**
   * حضورِ ویجت شناور.
   *
   * ⚠️ جدا از muted است و عمداً: muted انتخابِ کاربر است و می‌ماند، این یکی
   * تصمیمِ صفحه است. در صفحه‌ی ورود و پنل مدیریت، هوگو کاری ندارد جز اینکه
   * جلوی دکمه‌ها را بگیرد — پس همان‌جا برداشته می‌شود، بی‌آنکه انتخاب کاربر
   * دست بخورد.
   */
  setActive: (v: boolean) => void;
  /**
   * کدام تلنگر برای سکوتِ طولانی. `null` یعنی هیچ.
   *
   * ⚠️ `App` تعیینش می‌کند، چون فقط او می‌داند مسیرِ شروع تمام شده یا نه.
   */
  setIdleEvent: (event: HugoEvent | null) => void;
}

const HugoContext = createContext<HugoApi | null>(null);

/** خارج از Provider هم نباید چیزی بشکند — مثلاً در تست یا در صفحه‌ی لندینگ. */
const NOOP: HugoApi = {
  react: () => {}, say: () => {}, muted: false,
  setMuted: () => {}, dismiss: () => {}, setActive: () => {}, setIdleEvent: () => {},
};

export function useHugo(): HugoApi {
  return useContext(HugoContext) ?? NOOP;
}

export function HugoProvider({
  children,
  onNavigate,
  enabled = true,
}: {
  children: ReactNode;
  /** برای دکمه‌های پیشنهادیِ هوگو. */
  onNavigate?: (route: string) => void;
  /** در صفحه‌ی ورود و پنل ادمین، هوگو حضور ندارد. */
  enabled?: boolean;
}) {
  const [speech, setSpeech] = useState<Speech | null>(null);
  const [muted, setMutedState] = useState(() => localStorage.getItem(MUTE_KEY) === 'true');
  const [active, setActive] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);
  /** بازنویسیِ هر رویداد از پنل ادمین (جمله‌ها، حالت، شدت، مدتِ نمایش، دکمه‌ی
   *  اقدام) — نبودش (خطای شبکه یا هنوز نیامده) یعنی جدولِ reactions.ts
   *  دقیقاً مثل قبل استفاده می‌شود. هر فیلد جداگانه اعتبارسنجی می‌شود؛ فیلدِ
   *  نامعتبر فقط همان یکی را نادیده می‌گیرد، نه کلِ رویداد را. */
  const [hugoOverrides, setHugoOverrides] = useState<Partial<Record<HugoEvent, HugoReactionOverride>>>({});

  useEffect(() => {
    let cancelled = false;
    fetch(`${BACKEND_URL}/api/content/hugo`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.items) return;
        const items = data.items as Record<string, unknown>;
        const next: Partial<Record<HugoEvent, HugoReactionOverride>> = {};
        for (const event of HUGO_EVENTS) {
          const override: HugoReactionOverride = {};

          const lines = items[event];
          if (Array.isArray(lines) && lines.length > 0 && lines.every((l) => typeof l === 'string')) {
            override.lines = lines;
          }
          const mood = items[`${event}.mood`];
          if (typeof mood === 'string' && MOODS[mood as HugoMood]) override.mood = mood as HugoMood;
          const priority = items[`${event}.priority`];
          if (typeof priority === 'number' && Number.isFinite(priority)) override.priority = priority;
          const ttl = items[`${event}.ttl`];
          if (typeof ttl === 'number' && Number.isFinite(ttl)) override.ttl = ttl;

          const actionLabel = items[`${event}.actionLabel`];
          const actionRoute = items[`${event}.actionRoute`];
          if (typeof actionRoute === 'string') {
            const label = typeof actionLabel === 'string' ? actionLabel.trim() : '';
            if (actionRoute !== 'none' && ACTION_ROUTES.has(actionRoute) && label) {
              override.action = { label, route: actionRoute as ActionRoute };
            } else {
              // ادمین صریحاً دکمه را برداشته (یا برچسبش را خالی گذاشته) — نه اینکه دست‌نخورده مانده باشد.
              override.action = null;
            }
          }

          if (Object.keys(override).length > 0) next[event] = override;
        }
        setHugoOverrides(next);
      })
      .catch(() => { /* شبکه در دسترس نبود — جدولِ پیش‌فرض همین‌طور می‌ماند */ });
    return () => { cancelled = true; };
  }, []);
  // برای مقایسه‌ی اولویت بدون وابسته کردن useCallback به speech — وگرنه هر
  // جمله‌ی تازه، تابع react را می‌سازد و افکت‌های وابسته دوباره اجرا می‌شوند.
  const live = useRef<Speech | null>(null);

  const clearTimer = () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
  };

  const dismiss = useCallback(() => {
    clearTimer();
    live.current = null;
    setSpeech(null);
  }, []);

  const push = useCallback((r: HugoReaction) => {
    if (!enabled || muted || !r.line) return;
    // حرف مهم‌تر روی صفحه است؟ حرف کم‌اهمیت‌تر اصلاً نوبت نمی‌گیرد.
    if (live.current && live.current.priority > r.priority) return;

    clearTimer();
    const next: Speech = { ...r, id: ++counter.current };
    live.current = next;
    setSpeech(next);
    if (r.ttl > 0) {
      timer.current = setTimeout(() => {
        // فقط همین جمله را پاک کن؛ اگر در این فاصله جمله‌ی تازه‌ای آمده، دست نزن.
        if (live.current?.id === next.id) { live.current = null; setSpeech(null); }
      }, r.ttl);
    }
  }, [enabled, muted]);

  const react = useCallback(
    (event: HugoEvent) => { push(hugoReaction(event, undefined, hugoOverrides[event])); },
    [push, hugoOverrides],
  );

  const say = useCallback<HugoApi['say']>((input) => {
    push({
      mood: input.mood,
      line: input.line,
      ttl: input.ttl ?? 9000,
      priority: input.priority ?? 5,
      ...(input.action ? { action: input.action } : {}),
    });
  }, [push]);

  const setMuted = useCallback((v: boolean) => {
    setMutedState(v);
    localStorage.setItem(MUTE_KEY, String(v));
    if (v) dismiss();
  }, [dismiss]);

  useEffect(() => clearTimer, []);

  // ⚠️ جمله‌ی جاری عمداً در این شیء نیست.
  //
  // اگر بود، با هر حرفی که هوگو می‌زند هویت api عوض می‌شد و هر افکتی که به آن
  // وابسته است دوباره اجرا می‌شد — یعنی یک واکنش می‌توانست خودش را دوباره
  // صدا بزند و در حلقه بیفتد. مصرف‌کننده‌ها فقط «بگو این اتفاق افتاد» را لازم
  // دارند؛ نمایشِ جمله کار خودِ ویجت است.

  /**
   * سکوتِ طولانی — همان دو واکنشی که از روزِ اول متن داشتند و هیچ‌وقت صدا
   * زده نشدند.
   *
   * ⚠️ کدامشان، به «کجای کار است» بستگی دارد و آن را فقط `App` می‌داند: تا
   * وقتی مسیرِ شروع تمام نشده، جمله باید درباره‌ی همان مسیر باشد
   * (`journey_idle`)؛ بعدش یک تلنگرِ عمومی (`idle_nudge`). `null` یعنی
   * اصلاً تلنگر نده.
   *
   * ⚠️ اولویتشان در `reactions.ts` پایین است، پس هشدارِ «حد ضرر نگذاشتی»
   * هیچ‌وقت با «هنوز این‌جایی؟» از صفحه پاک نمی‌شود.
   */
  const idleEventRef = useRef<HugoEvent | null>('idle_nudge');
  const setIdleEvent = useCallback((event: HugoEvent | null) => { idleEventRef.current = event; }, []);

  const onIdle = useCallback(() => {
    const event = idleEventRef.current;
    // ⚠️ وقتی همین حالا حرفی روی صفحه است، تلنگر نامربوط است: کاربر ساکت
    // نیست، دارد همان جمله را می‌خواند.
    if (event && !live.current) react(event);
  }, [react]);

  useIdle(IDLE_AFTER_MS, onIdle, enabled && active && !muted);

  const api = useMemo<HugoApi>(() => ({
    react, say, muted, setMuted, dismiss, setActive, setIdleEvent,
  }), [react, say, muted, setMuted, dismiss, setIdleEvent]);

  return (
    <HugoContext.Provider value={api}>
      {children}
      {enabled && active && (
        <HugoCompanion speech={speech} muted={muted} setMuted={setMuted} dismiss={dismiss} onNavigate={onNavigate} />
      )}
    </HugoContext.Provider>
  );
}

/**
 * هوگوی همراه.
 *
 * **موبایل:** شناور، پایین-چپ، در قابِ گرد — جای ثابتی که کاربر بداند هوگو
 * کجاست.
 *
 * **دسکتاپ (md+):** پایینِ سایدبار، تمام‌قد و بی‌قاب، روی «زمینِ» سایدبار؛
 * حباب به‌سمتِ چپ و روی لبه‌ی محتوا باز می‌شود.
 *
 * ⚠️ چرا از گوشه‌ی پایین-چپ رفت: در RTL ستونِ «عملیات» ِ هر جدول سمتِ چپ است.
 * در ترمینال حبابِ «حد ضرر نگذاشتی» درست روی دکمه‌ی «تسویه» ِ پوزیشن‌ها
 * می‌نشست — یعنی هشداری که می‌گفت ریسک کن کمتر، دکمه‌ی بستنِ همان ریسک را
 * پوشانده بود. زیرِ سایدبار هیچ اقدامی نیست.
 */
function HugoCompanion({
  speech, muted, setMuted, dismiss, onNavigate,
}: {
  speech: Speech | null;
  muted: boolean;
  setMuted: (v: boolean) => void;
  dismiss: () => void;
  onNavigate?: (route: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [soundMuted, setSoundMuted] = useState(() => localStorage.getItem(SOUND_MUTE_KEY) === 'true');
  const reduceMotion = useReducedMotion();

  // 🐛 پیش از این این خط `speech?.mood ?? 'idle'` بود — یعنی در تمامِ مدتی که
  // هوگو حرفی ندارد (که تقریباً همیشه است) دقیقاً یک چهره داشت. پلک و نگاه
  // روی یک ماسکِ ثابت، هنوز یک ماسکِ ثابت است.
  const resting = useRestingMood(!speech && !reduceMotion);
  const desktop = useMediaQuery('(min-width: 768px)');
  const mood = speech?.mood ?? resting;
  const tone = TONE_STYLE[moodTone(mood)];
  const voice = MOOD_VOICE[mood];
  const VoiceIcon = voice.icon;

  const toggleSound = useCallback(() => {
    setSoundMuted((v) => {
      const next = !v;
      localStorage.setItem(SOUND_MUTE_KEY, String(next));
      return next;
    });
  }, []);

  // ⚠️ resetKey جدا از line است: دو رویدادِ پشتِ‌سرهم می‌توانند عیناً همان
  // جمله را بگویند (مثلاً «journey_complete» یک جمله‌ی ثابت دارد). بدونِ
  // resetKey، هوک متن را «قبلاً تایپ شده» می‌دید و یک‌جا نشانش می‌داد.
  const { shown, done } = useTypewriter(speech?.line ?? '', {
    enabled: !!speech && !reduceMotion,
    resetKey: speech?.id,
    onTick: (ch) => { if (!soundMuted) playTypeTick(ch); },
  });

  if (muted) {
    return (
      <button
        onClick={() => setMuted(false)}
        title="روشن کردن هوگو"
        className="fixed bottom-20 left-5 md:left-auto md:bottom-[96px] md:right-[90px] z-[60] w-10 h-10 rounded-full bg-surface-raised border border-line text-muted hover:text-brand flex items-center justify-center shadow-lg cursor-pointer"
      >
        <VolumeX className="h-4 w-4" />
      </button>
    );
  }

  return (
    // ⚠️ این ظرف عمداً ltr است، هرچند متنِ داخلش فارسی است: هوگو باید به لبه‌ی
    // چپِ صفحه بچسبد و حباب از او به سمت راست باز شود. در ظرفِ rtl، اولین فرزند
    // به راست می‌رود و هوگو وسطِ صفحه معلق می‌ماند. خودِ حباب dir="rtl" دارد.
    <div
      className="fixed bottom-20 left-4 sm:left-5 md:left-auto md:bottom-[72px] md:right-[58px] md:flex-row-reverse z-[60] flex items-end gap-2 max-w-[calc(100vw-2rem)]"
      dir="ltr"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative shrink-0">
        {/* ⚠️ خودِ هوگو حالا درِ ورودِ مربی هوشمند هم هست — قبلاً یک ردیفِ جدا در
            سایدبار بود؛ یک راهِ ورود برای یک قابلیت، به‌جای دو تا. */}
        <motion.button
          key={speech?.id ?? 'idle'}
          type="button"
          data-tour="hugo-companion"
          onClick={() => onNavigate?.('ai-mentor')}
          title="با مربی هوشمند صحبت کن"
          aria-label="با مربی هوشمند صحبت کن"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 14, stiffness: 220 }}
          className={`rounded-full bg-surface-raised/90 backdrop-blur border border-brand/20 ring-4 ${tone.ring} shadow-xl shadow-black/40 p-1 cursor-pointer md:rounded-2xl md:bg-transparent md:backdrop-blur-none md:border-0 md:ring-0 md:shadow-none md:p-0`}
        >
          {/* ⚠️ منقار فقط تا وقتی تایپ‌رایتر می‌نویسد تکان می‌خورد — حرف زدن یعنی
              همان لحظه‌ی نوشته شدن، نه تمامِ مدتی که حباب باز است. هر پیامِ تازه
              هم با یک دست تکان دادن شروع می‌شود، مگر حالتش ژستِ خودش را داشته باشد. */}
          <HugoPortrait
            mood={mood}
            size={desktop ? 104 : 56}
            glow={!desktop}
            follow
            talking={!!speech && !done}
            gesture={speech && (mood === 'idle' || mood === 'happy') ? 'wave' : undefined}
            gestureKey={speech?.id}
          />
        </motion.button>

        {/* دکمه‌ی ساکت کردن — فقط وقتی موس روی هوگوست، تا در حالت عادی شلوغ نکند */}
        <AnimatePresence>
          {hovered && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => setMuted(true)}
              title="ساکت کردن هوگو"
              className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-surface border border-line text-muted hover:text-ink flex items-center justify-center cursor-pointer"
            >
              <Volume2 className="h-3 w-3" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {speech && (
          <motion.div
            key={speech.id}
            dir="rtl"
            initial={{ opacity: 0, x: -14, y: 6, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: -14, scale: 0.94 }}
            transition={{ type: 'spring', damping: 18, stiffness: 260 }}
            className={`relative w-[13.5rem] sm:w-64 shrink rounded-2xl rounded-bl-sm md:rounded-bl-2xl md:rounded-br-sm md:mb-10 border backdrop-blur-md p-3 pl-10 shadow-xl shadow-black/40 ${tone.bubble}`}
          >
            <div className="absolute top-2 left-2 flex items-center gap-2">
              <button
                onClick={toggleSound}
                className="p-0.5 text-muted hover:text-ink cursor-pointer"
                title={soundMuted ? 'روشن کردن صدای تایپ' : 'ساکت کردن صدای تایپ'}
              >
                {soundMuted ? <VolumeX className="h-3 w-3" /> : <Volume1 className="h-3 w-3" />}
              </button>
              <button
                onClick={dismiss}
                className="p-0.5 text-muted hover:text-ink cursor-pointer"
                title="بستن"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 mb-1 opacity-80">
              <VoiceIcon className={`h-3 w-3 shrink-0 ${tone.text}`} />
              <span className={`text-[10px] font-bold ${tone.text}`}>{voice.label}</span>
            </div>

            <p className={`text-[11px] leading-relaxed font-medium ${tone.text}`}>
              {shown}
              {!done && (
                <span
                  aria-hidden="true"
                  className={`inline-block w-[2px] h-[11px] align-middle mr-0.5 ${tone.text} bg-current animate-pulse`}
                />
              )}
            </p>

            {speech.action && onNavigate && done && (
              <motion.button
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => { onNavigate(speech.action!.route); dismiss(); }}
                className="mt-2.5 w-full text-[11px] font-bold py-1.5 rounded-lg bg-brand hover:bg-brand text-surface transition-colors cursor-pointer"
              >
                {speech.action.label}
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
