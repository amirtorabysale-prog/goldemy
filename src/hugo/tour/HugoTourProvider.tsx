/**
 * Goldemy — موتور و رابطِ تورهای راهنمای هوگو
 *
 * یک Providerِ context (برای اینکه منوی کاربر بتواند «راهنمای محیط» را صدا
 * بزند) که خودش هم لایه‌ی overlay را رندر می‌کند — چون فقط یک مصرف‌کننده
 * (MainApp) وجود دارد، نیازی به تفکیکِ بیشتر نبود.
 *
 * دو تورِ مستقل را مدیریت می‌کند، نه یکی: quickstart (برای کاربرِ تازه) و
 * advanced (بعد از اولین معامله یا اولین درسِ کامل‌شده). activeTour مشخص
 * می‌کند کدام‌یک همین الان روی صفحه است — هیچ‌وقت هر دو هم‌زمان.
 *
 * ⚠️ وضعیتِ resume به حساب کاربر بسته است، نه فقط مرورگر (tourApi.ts →
 * /api/user/hugo-tour-state): با ورود، اول از سرور خوانده می‌شود؛ تا آن لحظه
 * (stateLoaded) نه auto-start می‌زند نه چیزی رندر می‌کند — وگرنه لحظه‌ای با
 * حالتِ محلیِ کهنه (یا حتی مالِ حسابِ قبلیِ همین مرورگر) شروع می‌شد. localStorage
 * (tourStorage.ts) فقط یک کش می‌ماند: برای رسمِ آنیِ همان تب و برای وقتی شبکه
 * در دسترس نیست.
 *
 * ⚠️ eligible/advancedTrigger از بیرون می‌آیند: این فایل نمی‌داند «کاربرِ
 * تازه» یا «اولین معامله» یعنی چه — App.tsx تصمیم می‌گیرد، این‌جا فقط اجرا
 * می‌کند. همان جدایی‌ای که خودِ HugoProvider بین «چه اتفاقی افتاد» و «چطور
 * نشان داده شود» دارد.
 */

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { HugoPortrait } from '../HugoPortrait';
import { useHugo } from '../HugoProvider';
import { QUICKSTART_STEPS, ADVANCED_STEPS, FINALE_STEP_ID } from './steps';
import type { TourContext, TourStatus, TourState, TourId, HugoTourStep } from './types';
import { loadTourState, saveTourState } from './tourStorage';
import { fetchServerTourState, pushServerTourState, logTourEvent } from './tourApi';
import { useTourTarget } from './useTourTarget';
import { HugoSpotlight } from './HugoSpotlight';
import { HugoPointer, angleToTarget } from './HugoPointer';
import { HugoSpeechBubble } from './HugoSpeechBubble';
import { playTourEnter, playTourWarning, playTourCelebrate } from '../typeSound';
import type { RouteId } from '../../router';

const STEPS_BY_TOUR: Record<TourId, typeof QUICKSTART_STEPS> = {
  quickstart: QUICKSTART_STEPS,
  advanced: ADVANCED_STEPS,
};

/** همان کلیدی که HugoProvider برای سکوتِ صدای تایپ استفاده می‌کند — یک تنظیمِ صوتیِ واحد برای کل هوگو. */
const SOUND_MUTE_KEY = 'goldemy_hugo_sound_muted';
const AUTO_START_DELAY_MS = 900;
/**
 * پهنای گروهِ هوگو+حباب.
 *
 * 🐛 پیش‌تر یک عددِ ثابتِ ۳۸۰ بود و روی موبایل کلِ گروه از صفحه بیرون می‌زد:
 * سقفِ clamp می‌شد `innerWidth - 380 - 12` که روی یک گوشیِ ۳۹۰ پیکسلی منفی
 * است، پس Math.min همیشه همان عددِ منفی را برمی‌گرداند و هوگو نصفه بیرون
 * می‌ماند. حالا روی صفحه‌های باریک، گروه به اندازه‌ی صفحه جمع می‌شود.
 */
const GROUP_W_MAX = 380;
const groupWidth = () => Math.min(GROUP_W_MAX, window.innerWidth - 24);

export interface HugoTourApi {
  status: TourStatus;
  /** برای «راهنمای محیط گلدمی» در منوی کاربر — همیشه از قدمِ اول. */
  replay: () => void;
}

const HugoTourContext = createContext<HugoTourApi | null>(null);

export function useHugoTourControls(): HugoTourApi {
  return useContext(HugoTourContext) ?? { status: 'not_started', replay: () => {} };
}

export function HugoTourProvider({
  children, route, navigate, eligible, advancedTrigger, authToken, context, sideEffects, onReady,
}: {
  children: ReactNode;
  route: RouteId;
  navigate: (next: RouteId) => void;
  /** آیا شرایطِ شروعِ خودکارِ تورِ شروعِ سریع برقرار است — journey.doneCount === 0 و مانند آن. */
  eligible: boolean;
  /** آیا شرایطِ شروعِ خودکارِ تورِ پیشرفته برقرار است — اولین معامله یا اولین درسِ کامل‌شده. */
  advancedTrigger: boolean;
  /** برای خواندن/نوشتنِ وضعیت روی حساب کاربر و ثبتِ رویدادهای تحلیلی (tourApi.ts). */
  authToken: string;
  context: TourContext;
  /** نگاشتِ sideEffectId → تابعِ واقعی (مثلاً باز کردنِ تبِ تاریخچه)، چون steps.ts داده‌ی خالص می‌ماند. */
  sideEffects: Record<string, () => void>;
  /**
   * چون این Provider خودش داخلِ درختِ MainApp نصب می‌شود، MainApp نمی‌تواند
   * useHugoTourControls را صدا بزند (Context فقط به فرزندان می‌رسد، نه به
   * والدی که خودش Provider را رندر کرده). برای دکمه‌ی «راهنمای محیط» در منوی
   * کاربر، api از همین callback به بیرون داده می‌شود.
   */
  onReady?: (api: HugoTourApi) => void;
}) {
  const hugo = useHugo();
  const reduceMotion = !!useReducedMotion();
  const [quickStatus, setQuickStatus] = useState<TourStatus>('not_started');
  const [advancedStatus, setAdvancedStatus] = useState<TourStatus>('not_started');
  const [activeTour, setActiveTour] = useState<TourId | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  /** تا این نشود true، نه auto-start می‌زند نه چیزی رندر می‌کند — قبلش هنوز معلوم نیست وضعیتِ واقعیِ حساب چیست. */
  const [stateLoaded, setStateLoaded] = useState(false);
  const quickAutoStartTried = useRef(false);
  const advancedAutoStartTried = useRef(false);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const lastSideEffectStepId = useRef<string | null>(null);

  const running = activeTour !== null && index !== null;
  const steps = activeTour ? STEPS_BY_TOUR[activeTour] : QUICKSTART_STEPS;
  const step = running ? steps[index!] : null;

  // ── ازسرگیری: اول از حسابِ کاربر می‌خواند (مرجع)، فقط اگر شبکه/سرور در
  // دسترس نبود به کشِ محلیِ همین مرورگر برمی‌گردد. اولویتِ ازسرگیری با
  // quickstart است — اگر آن هنوز نیمه‌کاره باشد، advanced (که خودش فقط بعد از
  // تمام‌شدنِ quickstart شروع می‌شود) اصلاً نباید هم‌زمان برگردد.
  useEffect(() => {
    let cancelled = false;

    /** یک تور را از یک TourState ازسر می‌گیرد؛ قدمِ ناموجود (مثلاً بعد از کوتاه‌سازیِ تور) را ساکت ریست می‌کند. */
    const resumeFrom = (tourId: TourId, tourSteps: HugoTourStep[], state: TourState, setStatus: (s: TourStatus) => void) => {
      setStatus(state.status);
      if (state.status !== 'in_progress' || !state.stepId) return null;
      const i = tourSteps.findIndex((s) => s.id === state.stepId);
      if (i >= 0) return { tourId, index: i };
      setStatus('not_started');
      saveTourState(tourId, { status: 'not_started', stepId: null });
      pushServerTourState(authToken, tourId, { status: 'not_started', stepId: null });
      return null;
    };

    (async () => {
      const server = await fetchServerTourState(authToken);
      if (cancelled) return;

      let resumed: { tourId: TourId; index: number } | null;
      if (server) {
        // سرور مرجع است — کشِ محلی را هم با آن هماهنگ کن تا اگر بعداً شبکه قطع شد، جا نماند.
        saveTourState('quickstart', server.quickstart);
        saveTourState('advanced', server.advanced);
        const q = resumeFrom('quickstart', QUICKSTART_STEPS, server.quickstart, setQuickStatus);
        const a = resumeFrom('advanced', ADVANCED_STEPS, server.advanced, setAdvancedStatus);
        resumed = q ?? a;
      } else {
        const q = resumeFrom('quickstart', QUICKSTART_STEPS, loadTourState('quickstart'), setQuickStatus);
        const a = resumeFrom('advanced', ADVANCED_STEPS, loadTourState('advanced'), setAdvancedStatus);
        resumed = q ?? a;
      }
      if (resumed) { setActiveTour(resumed.tourId); setIndex(resumed.index); }
      setStateLoaded(true);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

  // ── شروعِ خودکارِ تورِ شروعِ سریع برای کاربرِ تازه — فقط یک‌بار در این نشست ──
  useEffect(() => {
    if (quickAutoStartTried.current) return;
    if (!stateLoaded || !eligible || quickStatus !== 'not_started' || activeTour !== null) return;
    const t = setTimeout(() => {
      // ⚠️ پرچم *داخلِ* تایمر ست می‌شود، نه بیرونش.
      //
      // بیرون که بود، هر تغییرِ وابستگی در این ۹۰۰ میلی‌ثانیه cleanup را
      // می‌دواند و تایمر پاک می‌شد، ولی اجرای بعدیِ افکت به‌خاطر همان پرچمِ
      // ست‌شده در همان خط اول برمی‌گشت — یعنی تور برای همیشه در سکوت می‌مرد.
      // حالا اگر شرط لحظه‌ای قطع شود، تایمر لغو و با برگشتنِ شرط دوباره
      // تنظیم می‌شود.
      quickAutoStartTried.current = true;
      setQuickStatus('in_progress');
      setActiveTour('quickstart');
      setIndex(0);
      logTourEvent(authToken, {
        tourId: 'quickstart', eventType: 'started',
        stepId: QUICKSTART_STEPS[0].id, stepIndex: 1, totalSteps: QUICKSTART_STEPS.length,
      });
    }, AUTO_START_DELAY_MS);
    return () => clearTimeout(t);
  }, [stateLoaded, eligible, quickStatus, activeTour, authToken]);

  // ── شروعِ خودکارِ تورِ پیشرفته — فقط بعد از اینکه quickstart تمام یا رد شده باشد ──
  useEffect(() => {
    if (advancedAutoStartTried.current) return;
    if (!stateLoaded || !advancedTrigger || advancedStatus !== 'not_started' || activeTour !== null) return;
    if (quickStatus === 'in_progress' || (quickStatus === 'not_started' && eligible)) return;
    const t = setTimeout(() => {
      advancedAutoStartTried.current = true;
      setAdvancedStatus('in_progress');
      setActiveTour('advanced');
      setIndex(0);
      logTourEvent(authToken, {
        tourId: 'advanced', eventType: 'started',
        stepId: ADVANCED_STEPS[0].id, stepIndex: 1, totalSteps: ADVANCED_STEPS.length,
      });
    }, AUTO_START_DELAY_MS);
    return () => clearTimeout(t);
  }, [stateLoaded, advancedTrigger, advancedStatus, activeTour, quickStatus, eligible, authToken]);

  // ── هر قدم روی مسیرِ خودش ──
  useEffect(() => {
    if (!step) return;
    if (step.route !== route) navigate(step.route);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.id]);

  // ── اثرِ جانبیِ قدم (مثلاً باز کردنِ تبِ درست پیش از اسپاتلایت) ──
  useEffect(() => {
    if (!step || !step.sideEffectId) return;
    if (lastSideEffectStepId.current === step.id) return;
    lastSideEffectStepId.current = step.id;
    sideEffects[step.sideEffectId]?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.id]);

  // ── صدا و ماندگاری با هر تغییرِ قدم ──
  useEffect(() => {
    if (!step || !activeTour) return;
    saveTourState(activeTour, { status: 'in_progress', stepId: step.id });
    pushServerTourState(authToken, activeTour, { status: 'in_progress', stepId: step.id });
    logTourEvent(authToken, {
      tourId: activeTour, eventType: 'step_viewed', stepId: step.id,
      stepIndex: index! + 1, totalSteps: steps.length,
    });
    const soundMuted = localStorage.getItem(SOUND_MUTE_KEY) === 'true';
    if (!soundMuted) {
      if (step.mood === 'worried') playTourWarning();
      else if (step.cta === 'باشه' || step.id === FINALE_STEP_ID) playTourCelebrate();
      else playTourEnter();
    }
    // فوکوس روی دکمه‌ی اصلیِ حباب — برای کاربرِ صفحه‌کلید
    const t = setTimeout(() => {
      bubbleRef.current?.querySelector<HTMLButtonElement>('button.hugo-tour-primary')?.focus();
    }, reduceMotion ? 0 : 380);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.id]);

  const finish = useCallback((finalStatus: 'completed' | 'skipped') => {
    if (activeTour) {
      if (activeTour === 'advanced') setAdvancedStatus(finalStatus);
      else setQuickStatus(finalStatus);
      saveTourState(activeTour, { status: finalStatus, stepId: null });
      pushServerTourState(authToken, activeTour, { status: finalStatus, stepId: null });
      logTourEvent(authToken, {
        tourId: activeTour, eventType: finalStatus, stepId: step?.id ?? null,
        stepIndex: index != null ? index + 1 : undefined, totalSteps: steps.length,
      });
    }
    setActiveTour(null);
    setIndex(null);
  }, [activeTour, step, index, steps, authToken]);

  const next = useCallback(() => {
    setIndex((i) => {
      if (i === null || !activeTour) return i;
      if (i >= STEPS_BY_TOUR[activeTour].length - 1) { finish('completed'); return null; }
      return i + 1;
    });
  }, [finish, activeTour]);

  const prev = useCallback(() => {
    setIndex((i) => (i === null ? i : Math.max(0, i - 1)));
  }, []);

  const skip = useCallback(() => {
    hugo.say({
      mood: 'idle',
      line: 'هر وقت خواستی از بخش راهنما می‌تونی دوباره منو صدا بزنی.',
      ttl: 6500,
      priority: 4,
    });
    finish('skipped');
  }, [hugo, finish]);

  /** همیشه تورِ شروعِ سریع را از اول اجرا می‌کند — همان معنایِ «راهنمای محیط» در منو. */
  const replay = useCallback(() => {
    setQuickStatus('in_progress');
    setActiveTour('quickstart');
    setIndex(0);
    logTourEvent(authToken, {
      tourId: 'quickstart', eventType: 'started',
      stepId: QUICKSTART_STEPS[0].id, stepIndex: 1, totalSteps: QUICKSTART_STEPS.length,
    });
  }, [authToken]);

  // ── Escape برای خروج ──
  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') skip(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, skip]);

  const geometry = useTourTarget(step?.target ?? null, running && !step?.standalone, reduceMotion);

  // ⚠️ status بیرونی همیشه معنایِ quickstart را می‌دهد (همان چیزی که App.tsx
  // برای ترتیبِ خوش‌آمد←تور←سؤال‌ها استفاده می‌کند)، مگر وقتی *هرکدام* از دو
  // تور در حالِ اجراست که 'in_progress' می‌شود — وگرنه تورِ پیشرفته می‌توانست
  // زیرِ یک مودالِ دیگر گم شود چون بیرون آن را «تمام‌شده» می‌دید.
  const status: TourStatus = running ? 'in_progress' : quickStatus;
  const api = useMemo<HugoTourApi>(() => ({ status, replay }), [status, replay]);

  useEffect(() => { onReady?.(api); }, [api, onReady]);

  const isFinale = step?.id === FINALE_STEP_ID;
  const message = step ? (typeof step.message === 'function' ? step.message(context) : step.message) : '';

  return (
    <HugoTourContext.Provider value={api}>
      {children}

      <AnimatePresence>
        {running && step && (
          <TourOverlay
            key={step.id}
            step={step}
            message={message}
            stepIndex={index! + 1}
            totalSteps={steps.length}
            isFinale={isFinale}
            reduceMotion={reduceMotion}
            geometry={geometry}
            bubbleRef={bubbleRef}
            onNext={next}
            onPrev={prev}
            onSkip={skip}
            onGoToArena={() => { finish('completed'); navigate('arena'); }}
            onGoToDashboard={() => { finish('completed'); navigate('dashboard'); }}
          />
        )}
      </AnimatePresence>
    </HugoTourContext.Provider>
  );
}

/** لایه‌ی overlay — جدا شده تا HugoTourProvider خودش را با هر رندر دوباره نسازد. */
function TourOverlay({
  step, message, stepIndex, totalSteps, isFinale, reduceMotion, geometry, bubbleRef,
  onNext, onPrev, onSkip, onGoToArena, onGoToDashboard,
}: {
  step: HugoTourStep;
  message: string;
  stepIndex: number;
  totalSteps: number;
  isFinale: boolean;
  reduceMotion: boolean;
  geometry: ReturnType<typeof useTourTarget>;
  bubbleRef: React.RefObject<HTMLDivElement | null>;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onGoToArena: () => void;
  onGoToDashboard: () => void;
}) {
  const { targetRect, placement, targetMissing } = geometry;
  const standalone = !!step.standalone;

  // قدمِ بدونِ هدف پیدا نشد؟ به‌جای گیر افتادن، همان‌جا وسطِ پایینِ صفحه نشان بده — تور نباید بشکند.
  const showCentered = standalone || (step.target && targetMissing);
  // ⚠️ left به‌صورت پیکسل، نه '50%' + transform: translateX. Framer Motion
  // خودش transform را از روی animate={{scale}} می‌سازد و هر transform خامی
  // که این‌جا در style بگذاریم را overwrite می‌کند — یعنی وسط‌چینی با
  // درصد+ترنسفرم در عمل کار نمی‌کند.
  const GROUP_W = groupWidth();
  const centeredLeft = Math.max(12, window.innerWidth / 2 - GROUP_W / 2);

  let anchorStyle: React.CSSProperties;
  if (showCentered) {
    anchorStyle = { left: centeredLeft, bottom: '5vh' };
  } else if (targetRect) {
    const GROUP_H = 210;
    // ⚠️ هدف می‌تواند از خودِ ویوپورت بلندتر باشد (مثلاً بخشی که پیش از
    // مرکز کردنش هنوز کاملاً اسکرول نشده) — بدونِ این clamp، rect.top/bottom
    // می‌تواند بیرون از صفحه بیفتد و حباب اصلاً قابل‌کلیک نشود.
    // ⚠️ سقفِ clamp خودش با max(12, …) محافظت می‌شود: اگر گروه از صفحه پهن‌تر
    // باشد، سقف منفی می‌شود و بدونِ این محافظ، عنصر به بیرونِ صفحه پرت می‌شد.
    const clampLeft = (l: number) => Math.min(Math.max(l, 12), Math.max(12, window.innerWidth - GROUP_W - 12));
    const clampTop = (t: number) => Math.min(Math.max(t, 12), window.innerHeight - GROUP_H - 12);
    if (placement === 'bottom') {
      anchorStyle = { top: clampTop(targetRect.bottom + 22), left: clampLeft(targetRect.left + targetRect.width / 2 - GROUP_W / 2) };
    } else if (placement === 'top') {
      anchorStyle = { top: clampTop(targetRect.top - 210), left: clampLeft(targetRect.left + targetRect.width / 2 - GROUP_W / 2) };
    } else if (placement === 'right') {
      anchorStyle = { top: clampTop(targetRect.top + targetRect.height / 2 - 40), left: clampLeft(targetRect.right + 22) };
    } else {
      anchorStyle = { top: clampTop(targetRect.top + targetRect.height / 2 - 40), left: clampLeft(targetRect.left - GROUP_W - 22) };
    }
  } else {
    // هنوز در حالِ پیدا کردنِ هدف — چیزی نشان نده تا لحظه‌ای که آماده شود (نه پیش از رسیدنِ اسکرول).
    anchorStyle = { opacity: 0, left: centeredLeft, bottom: '5vh' };
  }

  const avatarCenter = targetRect && !showCentered
    ? { x: (anchorStyle.left as number) + 32, y: (anchorStyle.top as number ?? 0) + 32 }
    : null;
  const angle = avatarCenter && targetRect
    ? angleToTarget(avatarCenter, { x: targetRect.left + targetRect.width / 2, y: targetRect.top + targetRect.height / 2 })
    : 0;

  const soundMuted = typeof window !== 'undefined' && localStorage.getItem(SOUND_MUTE_KEY) === 'true';
  const ready = showCentered || !!targetRect;

  return (
    <>
      <HugoSpotlight
        rect={standalone ? null : targetRect}
        visible={!standalone && !targetMissing}
        reduceMotion={reduceMotion}
        onScrimClick={undefined}
      />

      {ready && (
        <motion.div
          className="fixed z-[145] flex items-start gap-2"
          dir="ltr"
          style={{ width: GROUP_W, ...anchorStyle }}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
          transition={{ type: 'spring', damping: 18, stiffness: 240 }}
        >
          <div className="relative shrink-0">
            <div className="rounded-full bg-surface-raised/90 backdrop-blur border border-brand/25 ring-4 ring-brand/20 shadow-xl shadow-black/40 p-1">
              <HugoPortrait mood={step.mood} size={GROUP_W < 340 ? 44 : 56} />
            </div>
            {!showCentered && targetRect && <HugoPointer angleDeg={angle} reduceMotion={reduceMotion} />}
          </div>

          <div ref={bubbleRef} onKeyDown={(e) => trapTab(e, bubbleRef.current)}>
            <HugoSpeechBubble
              mood={step.mood}
              title={step.title}
              message={message}
              stepIndex={stepIndex}
              totalSteps={totalSteps}
              canGoPrev={stepIndex > 1}
              isFinale={isFinale}
              cta={step.cta}
              finaleActions={isFinale ? {
                primary: { label: 'اولین تمرینم رو شروع کنم', onClick: onGoToArena },
                secondary: { label: 'فعلاً داشبورد رو ببینم', onClick: onGoToDashboard },
              } : undefined}
              onNext={onNext}
              onPrev={onPrev}
              onSkip={onSkip}
              reduceMotion={reduceMotion}
              soundMuted={soundMuted}
            />
          </div>
        </motion.div>
      )}
    </>
  );
}

/** تلهٔ سادهٔ Tab: فوکوس داخل حباب می‌ماند تا زمانی که کاربر با دکمه‌ای خارج شود. */
function trapTab(e: React.KeyboardEvent, container: HTMLElement | null) {
  if (e.key !== 'Tab' || !container) return;
  const focusables = Array.from(container.querySelectorAll<HTMLElement>('button:not(:disabled)'));
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
