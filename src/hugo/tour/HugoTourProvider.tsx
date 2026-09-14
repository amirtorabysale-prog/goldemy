/**
 * Goldemy — موتور و رابطِ تورهای راهنمای هوگو
 *
 * یک Providerِ context (برای اینکه منوی کاربر بتواند «راهنمای محیط» را صدا
 * بزند) که خودش هم لایه‌ی overlay را رندر می‌کند — چون فقط یک مصرف‌کننده
 * (MainApp) وجود دارد، نیازی به تفکیکِ بیشتر نبود.
 *
 * **یک تور به‌ازای هر بخشِ سایت** را مدیریت می‌کند و تورِ مربوط به مسیرِ
 * جاری را اولین باری که کاربر واقعاً آن‌جا می‌رود باز می‌کند. activeTour
 * مشخص می‌کند کدام‌یک همین الان روی صفحه است — هیچ‌وقت بیش از یکی.
 *
 * 🐛 پیش‌تر دو تورِ *سراسری* بود و موتور با `navigate(step.route)` کاربر را
 * وسطِ تور از داشبورد به ترمینال می‌برد. اگر کاربر همان‌جا می‌بست، کلِ تور
 * `skipped` می‌شد و راهنمای ترمینال برای همیشه دفن — حتی وقتی بعداً خودش به
 * ترمینال می‌رفت. حالا هیچ توری navigate نمی‌کند و بستنِ تورِ یک بخش فقط
 * همان بخش را می‌بندد.
 *
 * ⚠️ خروج از مسیر وسطِ تور «رد کردن» نیست: تور همان‌جا **مکث** می‌کند و
 * وضعیتش `in_progress` می‌ماند، پس دفعه‌ی بعد که کاربر به آن بخش برگردد از
 * همان قدم ادامه می‌دهد.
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
import { STEPS_BY_TOUR, FINALE_STEP_IDS } from './steps';
import { TOUR_IDS, TOUR_ROUTE, FIRST_VISIT_TOURS } from './types';
import type { TourContext, TourStatus, TourState, TourId, HugoTourStep } from './types';
import { loadTourState, saveTourState } from './tourStorage';
import { fetchServerTourState, pushServerTourState, logTourEvent } from './tourApi';
import { useTourTarget } from './useTourTarget';
import { HugoSpotlight } from './HugoSpotlight';
import { HugoPointer, angleToTarget } from './HugoPointer';
import { HugoSpeechBubble } from './HugoSpeechBubble';
import { playTourEnter, playTourWarning, playTourCelebrate } from '../typeSound';
import type { RouteId } from '../../router';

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

const ALL_NOT_STARTED = Object.fromEntries(
  TOUR_IDS.map((id) => [id, 'not_started' as TourStatus]),
) as Record<TourId, TourStatus>;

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
  /**
   * آیا کاربر «کاملاً تازه» است — مسیرِ شروع را باز نکرده و مودالِ خوش‌آمد
   * بسته شده. ⚠️ فقط تورِ **داشبورد** را گیت می‌کند، چون فقط همان با
   * خوش‌آمد و مسیرِ شروع سرِ صفحه دعوا دارد. تورِ بقیه‌ی بخش‌ها با اولین
   * بازدید باز می‌شود، حتی برای کاربرِ قدیمی.
   */
  eligible: boolean;
  /** آیا شرایطِ تورِ ترمینالِ پیشرفته برقرار است — اولین معامله یا اولین درسِ کامل‌شده. */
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
  /** وضعیتِ همه‌ی تورها با هم — یک نگاشت، نه یک state به‌ازای هر بخش. */
  const [statuses, setStatuses] = useState<Record<TourId, TourStatus>>(ALL_NOT_STARTED);
  const [activeTour, setActiveTour] = useState<TourId | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  /** تا این نشود true، نه auto-start می‌زند نه چیزی رندر می‌کند — قبلش هنوز معلوم نیست وضعیتِ واقعیِ حساب چیست. */
  const [stateLoaded, setStateLoaded] = useState(false);
  /**
   * کدام تورها در همین نشست تلاشِ شروعِ خودکار داشته‌اند.
   *
   * ⚠️ به‌ازای هر تور، نه یک پرچمِ سراسری: کاربر در یک نشست از داشبورد به
   * ترمینال و بعد به آکادمی می‌رود و هر سه باید شانسِ شروع داشته باشند.
   */
  const autoStartTried = useRef<Set<TourId>>(new Set());
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const lastSideEffectStepId = useRef<string | null>(null);

  const running = activeTour !== null && index !== null;
  const steps = activeTour ? STEPS_BY_TOUR[activeTour] : STEPS_BY_TOUR.dashboard;
  const step = running ? steps[index!] : null;

  /** وضعیتِ یک تور را هم در state، هم در کشِ محلی، هم روی حساب می‌نشاند. */
  const commit = useCallback((tourId: TourId, state: TourState) => {
    setStatuses((prev) => ({ ...prev, [tourId]: state.status }));
    saveTourState(tourId, state);
    pushServerTourState(authToken, tourId, state);
  }, [authToken]);

  // ── ازسرگیری: اول از حسابِ کاربر می‌خواند (مرجع)، فقط اگر شبکه/سرور در
  // دسترس نبود به کشِ محلیِ همین مرورگر برمی‌گردد.
  //
  // ⚠️ این‌جا هیچ توری *شروع* نمی‌شود، فقط وضعیت‌ها خوانده می‌شوند. تورِ
  // نیمه‌کاره وقتی برمی‌گردد که کاربر به مسیرِ خودش برسد — همان افکتِ بعدی.
  // پیش‌تر ازسرگیری همان لحظه‌ی لود تور را باز می‌کرد، که با «هر بخش سرِ وقتِ
  // خودش» می‌جنگید: کاربری که وسطِ تورِ ترمینال بیرون رفته بود، دفعه‌ی بعد
  // روی داشبورد یک تورِ ترمینال روی صورتش باز می‌شد.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const server = await fetchServerTourState(authToken);
      if (cancelled) return;

      const next = { ...ALL_NOT_STARTED };
      for (const id of TOUR_IDS) {
        const state = server ? server[id] : loadTourState(id);
        // سرور مرجع است — کشِ محلی را هم با آن هماهنگ کن تا اگر بعداً شبکه قطع شد، جا نماند.
        if (server) saveTourState(id, state);

        // قدمِ ناموجود (مثلاً بعد از کوتاه‌سازیِ یک تور) ساکت ریست می‌شود،
        // وگرنه آن تور برای همیشه در حالتِ in_progressِ غیرقابلِ ازسرگیری
        // گیر می‌کند و دیگر هیچ‌وقت auto-start هم نمی‌شود.
        if (state.status === 'in_progress' && state.stepId
          && !STEPS_BY_TOUR[id].some((st) => st.id === state.stepId)) {
          next[id] = 'not_started';
          saveTourState(id, { status: 'not_started', stepId: null });
          pushServerTourState(authToken, id, { status: 'not_started', stepId: null });
          continue;
        }
        next[id] = state.status;
      }

      setStatuses(next);
      setStateLoaded(true);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

  // ── تورِ همین بخش: اولین بازدید شروعش می‌کند، بازدیدِ بعدی ادامه‌اش ──
  //
  // ⚠️ این تنها جایی است که تور باز می‌شود. شرط‌ها به ترتیب: وضعیت خوانده شده
  // باشد، توری روی صفحه نباشد، و تورِ این مسیر یا نیمه‌کاره باشد یا اصلاً
  // شروع نشده و شرطش برقرار باشد.
  useEffect(() => {
    if (!stateLoaded || activeTour !== null) return;

    const candidate = TOUR_IDS.find((id) => {
      if (TOUR_ROUTE[id] !== route) return false;
      const status = statuses[id];
      // نیمه‌کاره: همیشه ادامه پیدا می‌کند، بی‌قید و شرط — کاربر خودش شروعش
      // کرده بود و فقط از صفحه بیرون رفته.
      if (status === 'in_progress') return true;
      if (status !== 'not_started') return false;
      if (autoStartTried.current.has(id)) return false;

      // ⚠️ `eligible` فقط تورِ داشبورد را گیت می‌کند، نه همه را.
      //
      // معنایش «کاربرِ کاملاً تازه» است (مسیرِ شروع را باز نکرده، مودالِ
      // خوش‌آمد بسته شده) و برای ترتیبِ خوش‌آمد ← تور ← سؤال‌ها لازم است. اگر
      // *همه‌ی* تورها را گیت می‌کرد، کسی که مسیرِ شروع را تمام کرده هیچ‌وقت
      // معرفیِ آکادمی یا میدان را نمی‌دید — یعنی دقیقاً همان چیزی که این
      // بازچینی برای رفعش انجام شد.
      if (id === 'dashboard') return eligible;
      if (id === 'terminal-advanced') return advancedTrigger;
      return FIRST_VISIT_TOURS.includes(id);
    });
    if (!candidate) return;

    const tourSteps = STEPS_BY_TOUR[candidate];
    const resumeAt = statuses[candidate] === 'in_progress'
      ? Math.max(0, tourSteps.findIndex((st) => st.id === loadTourState(candidate).stepId))
      : 0;

    const t = setTimeout(() => {
      // ⚠️ پرچم *داخلِ* تایمر ست می‌شود، نه بیرونش.
      //
      // بیرون که بود، هر تغییرِ وابستگی در این ۹۰۰ میلی‌ثانیه cleanup را
      // می‌دواند و تایمر پاک می‌شد، ولی اجرای بعدیِ افکت به‌خاطر همان پرچمِ
      // ست‌شده در همان خط اول برمی‌گشت — یعنی تور برای همیشه در سکوت می‌مرد.
      // حالا اگر شرط لحظه‌ای قطع شود، تایمر لغو و با برگشتنِ شرط دوباره
      // تنظیم می‌شود.
      autoStartTried.current.add(candidate);
      setStatuses((prev) => ({ ...prev, [candidate]: 'in_progress' }));
      setActiveTour(candidate);
      setIndex(resumeAt);
      if (resumeAt === 0) {
        logTourEvent(authToken, {
          tourId: candidate, eventType: 'started',
          stepId: tourSteps[0].id, stepIndex: 1, totalSteps: tourSteps.length,
        });
      }
    }, AUTO_START_DELAY_MS);
    return () => clearTimeout(t);
  }, [stateLoaded, route, statuses, activeTour, eligible, advancedTrigger, authToken]);

  // ── خروج از مسیر وسطِ تور: مکث، نه رد کردن ──
  //
  // ⚠️ عمداً وضعیت را دست نمی‌زند. `in_progress` با قدمِ فعلی روی حساب مانده،
  // پس برگشت به همان بخش از همان‌جا ادامه می‌دهد. ریست‌کردنِ
  // `autoStartTried` هم لازم نیست: آن پرچم فقط جلوی شروعِ *دوباره‌ی* توری را
  // می‌گیرد که کاربر تمامش کرده، و تورِ نیمه‌کاره شرطِ اول را رد می‌کند.
  useEffect(() => {
    if (!activeTour || TOUR_ROUTE[activeTour] === route) return;
    setActiveTour(null);
    setIndex(null);
  }, [route, activeTour]);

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
      else if (step.cta === 'باشه' || FINALE_STEP_IDS.has(step.id)) playTourCelebrate();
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
      commit(activeTour, { status: finalStatus, stepId: null });
      logTourEvent(authToken, {
        tourId: activeTour, eventType: finalStatus, stepId: step?.id ?? null,
        stepIndex: index != null ? index + 1 : undefined, totalSteps: steps.length,
      });
    }
    setActiveTour(null);
    setIndex(null);
  }, [activeTour, step, index, steps, authToken, commit]);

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

  /**
   * «راهنمای محیط گلدمی» در منوی کاربر — تورِ **همین بخشی** که کاربر رویش
   * ایستاده را از اول اجرا می‌کند.
   *
   * ⚠️ عمداً همیشه تورِ داشبورد نیست: کسی که در ترمینال گیر کرده و راهنما
   * می‌خواهد، راهنمای ترمینال لازم دارد نه معرفیِ سایدبار. اگر این بخش توری
   * ندارد، هوگو همان را می‌گوید — به‌جای اینکه دکمه بی‌صدا هیچ کاری نکند.
   */
  const replay = useCallback(() => {
    const tourId = TOUR_IDS.find((id) => TOUR_ROUTE[id] === route);
    if (!tourId) {
      hugo.say({ mood: 'idle', line: 'این بخش راهنمای جداگانه‌ای نداره. از داشبورد یا ترمینال دوباره امتحان کن.', ttl: 6500, priority: 4 });
      return;
    }
    autoStartTried.current.add(tourId);
    setStatuses((prev) => ({ ...prev, [tourId]: 'in_progress' }));
    setActiveTour(tourId);
    setIndex(0);
    logTourEvent(authToken, {
      tourId, eventType: 'started',
      stepId: STEPS_BY_TOUR[tourId][0].id, stepIndex: 1, totalSteps: STEPS_BY_TOUR[tourId].length,
    });
  }, [authToken, route, hugo]);

  // ── Escape برای خروج ──
  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') skip(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, skip]);

  const geometry = useTourTarget(step?.target ?? null, running && !step?.standalone, reduceMotion);

  // ⚠️ status بیرونی معنایِ «تورِ معرفیِ اولیه» را می‌دهد — همان چیزی که
  // App.tsx برای ترتیبِ خوش‌آمد←تور←سؤال‌ها لازم دارد؛ یعنی تورِ داشبورد.
  // ولی وقتی *هر* توری روی صفحه است 'in_progress' می‌شود، وگرنه تورِ ترمینال
  // می‌توانست زیرِ یک مودالِ دیگر گم شود چون بیرون آن را «تمام‌شده» می‌دید.
  const status: TourStatus = running ? 'in_progress' : statuses.dashboard;
  const api = useMemo<HugoTourApi>(() => ({ status, replay }), [status, replay]);

  useEffect(() => { onReady?.(api); }, [api, onReady]);

  const isFinale = !!step && FINALE_STEP_IDS.has(step.id);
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
            // ⚠️ دو دکمه‌ی «اولین تمرینم» / «فعلاً داشبورد» فقط پایانِ تورِ داشبورد است.
            // از وقتی تورها بخش‌به‌بخش شدند، هر تورِ تک‌قدمی هم «قدمِ آخر» حساب
            // می‌شد و همین دو دکمه را در DNA، آکادمی و خودِ میدان نشان می‌داد —
            // یعنی روی صفحه‌ی میدان «اولین تمرینم را شروع کنم» کاربر را به همان
            // میدان می‌فرستاد، و در DNA از صفحه‌ای که تازه آمده بود بیرونش می‌کرد.
            showRouteActions={isFinale && activeTour === 'dashboard'}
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
  step, message, stepIndex, totalSteps, isFinale, showRouteActions, reduceMotion, geometry, bubbleRef,
  onNext, onPrev, onSkip, onGoToArena, onGoToDashboard,
}: {
  step: HugoTourStep;
  message: string;
  stepIndex: number;
  totalSteps: number;
  isFinale: boolean;
  /** فقط پایانِ تورِ داشبورد — بقیه‌ی تورها کاربر را جابه‌جا نمی‌کنند. */
  showRouteActions: boolean;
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
              cta={step.cta ?? (isFinale && !showRouteActions ? 'متوجه شدم' : undefined)}
              finaleActions={showRouteActions ? {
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
