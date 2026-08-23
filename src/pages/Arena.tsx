/**
 * Goldemy — میدان تصمیم
 *
 * سناریوهایی که در پنل ادمین ساخته می‌شوند، اینجا قابل بازی می‌شوند.
 *
 * جریان کار سه مرحله است و ترتیبش عمدی است:
 *   ۱. برنامه — پیش از دیدنِ *هیچ* کندلی نوشته می‌شود
 *   ۲. بازی — کندل‌ها جلو می‌روند و کاربر تصمیم می‌گیرد
 *   ۳. نتیجه — نمره، تفکیکش، و رفتاری که سنجیده می‌شد
 *
 * ⚠️ چرا برنامه اول: تنها معیاری که کاربر نمی‌تواند بعد از دیدن نتیجه
 * بازنویسی‌اش کند، همان چیزی است که پیش از شروع نوشته. اگر بعداً قابل تغییر
 * بود، «پایبندی به برنامه» بی‌معنا می‌شد.
 *
 * ⚠️ نشانگر زمان اینجا نگه‌داری نمی‌شود. هر بار سرور می‌گوید کجاییم و چه
 * کندل‌هایی حق دیدن داریم. این صفحه فقط درخواست «یک قدم جلو» می‌دهد.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Swords, ChevronLeft, Play, Pause, SkipForward, Gauge, TrendingUp, TrendingDown, Hand, Lock,
  Award, AlertTriangle, CheckCircle2, Flag, RefreshCw, LoaderCircle, Compass, Bot, Sparkles, Telescope,
} from 'lucide-react';

import { num } from '../lib/format';
import { ArenaChart, type ArenaCandle } from '../arena/ArenaChart';
import { percentAtPrice, priceAtPercent } from '../trading/tpSl';
import { PracticeTradeAnalysis, type PracticeTrade } from '../arena/PracticeTradeAnalysis';
import { AttemptAiReview } from '../arena/AttemptAiReview';
import { useHugo } from '../hugo/HugoProvider';

/** برچسب فارسیِ تایم‌فریم‌های قابل انتخاب در تمرین آزاد — باید با INTERVALS در goldHistory.js یکی بماند. */
const INTERVAL_LABEL: Record<string, string> = { '1m': '1 دقیقه', '5m': '5 دقیقه', '15m': '15 دقیقه', '1h': '1 ساعته', '4h': '4 ساعته' };
/** بازه‌های آماده — روز به عقب از همین لحظه. */
const RANGE_PRESETS: { label: string; days: number }[] = [
  { label: '1 روز', days: 1 }, { label: '3 روز', days: 3 }, { label: '7 روز', days: 7 },
  { label: '14 روز', days: 14 }, { label: '30 روز', days: 30 },
];

const BEHAVIOR_LABEL: Record<string, string> = {
  'free-practice': 'تمرین آزاد',
  fomo: 'جا ماندن از حرکت (FOMO)',
  revenge: 'معامله‌ی انتقامی',
  'stop-move': 'جابه‌جا کردن حد ضرر',
  'early-exit': 'خروج زودهنگام',
  overtrading: 'معامله‌ی بیش از حد',
  breakout: 'معامله‌ی شکست',
  pullback: 'ورود در پولبک',
  'risk-size': 'اندازه‌ی ریسک',
  'stay-out': 'بیرون ماندن از بازار',
};

/** برچسبِ فارسیِ تصمیم — هم برای تصمیمِ واقعیِ کاربر هم برای دوقلوی معاملاتی. */
const DECISION_LABEL_FA: Record<string, string> = { BUY: 'خرید', SELL: 'فروش', WAIT: 'صبر' };

const BIAS = [
  { id: 'up', label: 'صعودی — دنبال خرید هستم' },
  { id: 'down', label: 'نزولی — دنبال فروش هستم' },
  { id: 'neutral', label: 'خنثی — منتظر تأیید می‌مانم' },
];

type Api = (path: string, init?: RequestInit) => Promise<any>;

export function Arena({ token }: { token: string }) {
  const [list, setList] = useState<any[] | null>(null);
  const [practiceSessions, setPracticeSessions] = useState<any[] | null>(null);
  const [intervals, setIntervals] = useState<string[]>(['1m', '5m', '15m', '1h', '4h']);
  // پیش‌فرض‌ها دقیقاً با INTERVALS/MAX_DATASET_CANDLES/MIN_SCENARIO_CANDLES در
  // server/services/goldHistory.js یکی‌اند؛ با رسیدن پاسخ /practice به‌روز می‌شوند
  // تا کلاینت بدون حدس زدن بداند کدام ترکیبِ تایم‌فریم/بازه اصلاً ممکن است.
  const [intervalSteps, setIntervalSteps] = useState<Record<string, number>>({ '1m': 60, '5m': 300, '15m': 900, '1h': 3600, '4h': 14400 });
  const [candleBounds, setCandleBounds] = useState({ min: 20, max: 5000 });
  const [error, setError] = useState<string | null>(null);
  const requestedScenario = new URLSearchParams(window.location.search).get('scenario');
  const fromLesson = new URLSearchParams(window.location.search).get('fromLesson');
  const [active, setActive] = useState<{ scenarioId: string; attemptId?: string; free?: boolean } | null>(requestedScenario ? { scenarioId: requestedScenario } : null);

  const api = useCallback<Api>(async (path, init) => {
    const res = await fetch(`/api/arena${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init?.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error: any = new Error(data.error || `پاسخ نامنتظره از سرور (کد ${res.status}).`);
      error.data = data;
      error.status = res.status;
      throw error;
    }
    return data;
  }, [token]);

  const load = useCallback(async () => {
    try {
      const [scenarios, practice] = await Promise.all([api('/scenarios'), api('/practice')]);
      // 🐛 نرمال‌سازی لازم است. اینجا null یعنی «هنوز نیامده» و آرایه یعنی
      // «آمد»؛ ولی اگر پاسخ بدنه‌ی درستی نداشته باشد، setList(undefined)
      // می‌نشست — و چون undefined !== null، شرطِ «آمد» رد می‌شد و بعد
      // list.length کل صفحه را می‌انداخت روی Error Boundary.
      setList(Array.isArray(scenarios?.scenarios) ? scenarios.scenarios : []);
      setPracticeSessions(Array.isArray(practice?.sessions) ? practice.sessions : []);
      if (Array.isArray(practice.intervals) && practice.intervals.length) setIntervals(practice.intervals);
      if (practice.intervalSteps) setIntervalSteps(practice.intervalSteps);
      if (practice.maxDatasetCandles || practice.minScenarioCandles) {
        setCandleBounds((b) => ({
          min: practice.minScenarioCandles ?? b.min,
          max: practice.maxDatasetCandles ?? b.max,
        }));
      }
      setError(null);
    } catch (e: any) { setError(e.message); }
  }, [api]);

  useEffect(() => { load(); }, [load]);

  if (active) {
    return <Session scenarioId={active.scenarioId} initialAttemptId={active.attemptId} free={Boolean(active.free)} fromLesson={fromLesson} api={api} token={token}
      onExit={() => { setActive(null); window.history.replaceState({}, '', '/arena'); load(); }} />;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Swords className="h-6 w-6 text-amber-400" /> میدان تصمیم
        </h2>
        <p className="text-sm text-gray-300 mt-2 leading-6">
          یک بازه‌ی واقعی از بازار، کندل‌به‌کندل جلو می‌رود و تو تصمیم می‌گیری. آینده را نمی‌بینی —
          دقیقاً مثل بازار واقعی. در پایان نمره می‌گیری، ولی نمره‌ات بیشتر از روی نظم و پایبندی به
          برنامه‌ات می‌آید تا از روی سود و زیان.
        </p>
      </div>

      {/* ⚠️ نارنجیِ هشدار، نه قرمز. قرمز یعنی «ضرر کردی»؛ این یک خطای
          سیستمی است و نباید با جهت بازار قاطی شود.
          متن سه چیز را می‌گوید: چه شد، تقصیر که بود، حالا چه کند. */}
      {error && (
        <div className="rounded-xl border border-alert/30 bg-alert/5 px-4 py-3 space-y-2" role="alert">
          <p className="text-[13px] font-bold text-alert">سناریوها الان در دسترس نیستند</p>
          <p className="text-[12px] text-gray-300 leading-6">
            از سمت ما مشکلی پیش آمده، نه از سمت تو. می‌توانی دوباره تلاش کنی؛ اگر باز هم نشد،
            تمرین آزاد پایین‌تر مستقل از این کار می‌کند.
          </p>
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-lg border border-alert/40 bg-alert/10 px-3 py-1.5 text-[12px] font-bold text-alert transition-colors hover:bg-alert/20 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> تلاش دوباره
          </button>
        </div>
      )}

      <PracticeStarter api={api} intervals={intervals} intervalSteps={intervalSteps} candleBounds={candleBounds} sessions={practiceSessions}
        onStarted={(scenarioId, attemptId) => setActive({ scenarioId, attemptId, free: true })} />

      <div>
        <h3 className="text-sm font-bold text-white mb-3">سناریوهای آموزشی</h3>

        {list === null && !error && <p className="text-[12px] text-gray-400">در حال بارگذاری…</p>}

        {list !== null && list.length === 0 && (
          <div className="rounded-2xl border border-[#2a2e39] bg-[#1e222d] p-8 text-center">
            <Flag className="h-8 w-8 text-gray-600 mx-auto mb-3" />
            <p className="text-[13px] text-gray-300 font-bold">هنوز سناریویی منتشر نشده</p>
            <p className="text-[11px] text-gray-400 mt-1.5">به‌زودی اولین سناریوها اینجا اضافه می‌شوند.</p>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {(list ?? []).map((s) => (
            <motion.button key={s.id} whileHover={s.locked ? undefined : { y: -2 }} disabled={s.locked}
              onClick={() => setActive({ scenarioId: s.id, attemptId: s.activeAttemptId ?? undefined })}
              className={`text-right bg-[#1e222d] border rounded-2xl p-4 transition-colors flex flex-col gap-2 ${s.locked ? 'border-[#2a2e39] opacity-70 cursor-not-allowed' : 'border-[#2a2e39] hover:border-amber-500/40 cursor-pointer'}`}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-bold text-white leading-6">{s.title}</span>
                {s.locked ? <Lock className="h-4 w-4 text-gray-500 shrink-0 mt-1" /> : s.bestScore != null && <Award className="h-4 w-4 text-emerald-400 shrink-0 mt-1" />}
              </div>
              {s.lesson && <p className="text-[11px] text-sky-300">مرتبط با درس: {s.lesson.title}</p>}
              {s.locked && <p className="text-[11px] text-amber-300 leading-5">قفل‌شده — {s.lockReason}</p>}
              <div className="flex items-center gap-2 flex-wrap mt-auto pt-1">
                <span className="text-[10px] text-gray-500">{num(s.length)} کندل</span>
                {s.bestScore != null
                  ? <span className="text-[10px] font-bold text-emerald-400">بهترین نمره {num(s.bestScore)}</span>
                  : <span className="text-[10px] text-amber-300">هنوز امتحان نکرده‌ای</span>}
                {s.activeAttemptId && <span className="text-xs font-bold text-amber-300">ادامه تلاش نیمه‌تمام</span>}
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// تمرین آزاد
// ══════════════════════════════════════════════

/**
 * کاربر خودش بازه و تایم‌فریم را انتخاب می‌کند؛ چارت PAXG (همان منبعی که
 * سناریوهای ادمین هم استفاده می‌کنند) برای آن بازه لود می‌شود و بلافاصله یک
 * تلاش تازه شروع می‌شود — با همان چارت، همان ابزارهای رسم، و همان مربی که
 * ترمینال دارد.
 */
/** YYYY-MM-DD محلی — برای مقدار پیش‌فرضِ ورودی‌های <input type="date">. */
const toDateInput = (date: Date) => {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, '0'), d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

function PracticeStarter({ api, intervals, intervalSteps, candleBounds, sessions, onStarted }: {
  api: Api; intervals: string[]; intervalSteps: Record<string, number>; candleBounds: { min: number; max: number };
  sessions: any[] | null;
  onStarted: (scenarioId: string, attemptId: string) => void;
}) {
  const [interval, setInterval_] = useState('15m');
  const [days, setDays] = useState<number | null>(3);
  const [customStart, setCustomStart] = useState(() => toDateInput(new Date(Date.now() - 3 * 86400_000)));
  const [customEnd, setCustomEnd] = useState(() => toDateInput(new Date()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const step = intervalSteps[interval] ?? 900;
  const customDays = Math.max(1, Math.round(
    (new Date(`${customEnd}T23:59:59`).getTime() - new Date(`${customStart}T00:00:00`).getTime()) / 86400_000
  ));
  const activeDays = days ?? customDays;
  // تخمینِ تعداد کندل — دقیقاً همان چیزی که سرور با آن رد یا قبول می‌کند
  // (server/services/goldHistory.js:validateImportRequest)، تا کاربر پیش از
  // فرستادنِ درخواست بفهمد این ترکیب اصلاً ممکن است یا نه.
  const estimatedCandles = Math.ceil((activeDays * 86400) / step);
  const tooMany = estimatedCandles > candleBounds.max;
  const tooFew = estimatedCandles < candleBounds.min;
  const rangeInvalid = tooMany || tooFew;

  const start = async () => {
    if (rangeInvalid) return;
    setBusy(true); setError('');
    try {
      const now = Math.floor(Date.now() / 1000);
      // days=null یعنی کاربر بازه‌ی دلخواهش را با تاریخ مشخص کرده، نه یکی از پیش‌فرض‌ها.
      const startTime = days != null ? now - days * 86400 : Math.floor(new Date(`${customStart}T00:00:00`).getTime() / 1000);
      const endTime = days != null ? now : Math.floor(new Date(`${customEnd}T23:59:59`).getTime() / 1000);
      const data = await api('/practice', {
        method: 'POST',
        body: JSON.stringify({ interval, startTime, endTime }),
      });
      onStarted(data.scenario.id, data.attemptId);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  const resume = (s: any) => { if (s.attemptId) onStarted(s.id, s.attemptId); };

  return (
    <div className="bg-[#1e222d] border border-amber-500/20 rounded-2xl p-4 space-y-4">
      <div className="flex items-start gap-2.5">
        <Compass className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-white">تمرین آزاد</p>
          <p className="text-[12px] text-gray-400 leading-6 mt-1">
            خودت بازه و تایم‌فریم را انتخاب کن. چارت PAXG (طلای توکنیزه) با همه‌ی ابزارهای تحلیل لود می‌شود؛
            تحلیل می‌کنی، معامله باز می‌کنی، و مربی هوشمند همان‌جا نقدش را می‌گوید — بدون سناریوی از‌پیش‌نوشته و بدون رفتار خاصی که سنجیده شود.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-gray-400">تایم‌فریم</span>
          <select value={interval} onChange={(e) => setInterval_(e.target.value)}
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white">
            {intervals.map((iv) => <option key={iv} value={iv}>{INTERVAL_LABEL[iv] ?? iv}</option>)}
          </select>
        </label>
        <div className="space-y-1">
          <span className="text-[11px] text-gray-400 block">بازه</span>
          <div className="flex gap-1.5 flex-wrap">
            {RANGE_PRESETS.map((r) => {
              const candles = Math.ceil((r.days * 86400) / step);
              const disabled = candles > candleBounds.max || candles < candleBounds.min;
              return (
                <button key={r.days} type="button" disabled={disabled} onClick={() => setDays(r.days)}
                  title={disabled ? (candles > candleBounds.max ? 'با این تایم‌فریم خیلی زیاد است' : 'با این تایم‌فریم خیلی کم است') : undefined}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors ${disabled ? 'cursor-not-allowed opacity-30 border-[#2a2e39] bg-[#131722] text-gray-500' : 'cursor-pointer'} ${!disabled && days === r.days ? 'border-amber-500/60 bg-amber-500/15 text-amber-300' : !disabled ? 'border-[#2a2e39] bg-[#131722] text-gray-400 hover:text-white' : ''}`}>
                  {r.label}
                </button>
              );
            })}
            <button type="button" onClick={() => setDays(null)}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors cursor-pointer ${days === null ? 'border-amber-500/60 bg-amber-500/15 text-amber-300' : 'border-[#2a2e39] bg-[#131722] text-gray-400 hover:text-white'}`}>
              دلخواه
            </button>
          </div>
        </div>
      </div>

      {days === null && (
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-gray-400">از تاریخ</span>
            <input type="date" value={customStart} max={customEnd} onChange={(e) => setCustomStart(e.target.value)} dir="ltr"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-gray-400">تا تاریخ</span>
            <input type="date" value={customEnd} min={customStart} max={toDateInput(new Date())} onChange={(e) => setCustomEnd(e.target.value)} dir="ltr"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white" />
          </label>
        </div>
      )}

      {/* تخمینِ کندل، همیشه دیده می‌شود — تا کاربر پیش از زدنِ دکمه بفهمد این
          ترکیب جواب می‌دهد یا نه، نه اینکه فقط بعد از خطا متوجه شود. */}
      <p className={`text-[11px] ${rangeInvalid ? 'text-amber-300' : 'text-gray-500'}`}>
        {tooMany && `این بازه با تایم‌فریم ${INTERVAL_LABEL[interval] ?? interval} حدود ${num(estimatedCandles)} کندل می‌شود — بیشتر از سقفِ ${num(candleBounds.max)}. تایم‌فریم را بزرگ‌تر کن یا بازه را کوتاه‌تر.`}
        {tooFew && `این بازه با تایم‌فریم ${INTERVAL_LABEL[interval] ?? interval} فقط حدود ${num(estimatedCandles)} کندل می‌شود — کمتر از حداقلِ ${num(candleBounds.min)}. بازه را بلندتر بگیر یا تایم‌فریم را کوچک‌تر.`}
        {!rangeInvalid && `≈ ${num(estimatedCandles)} کندل`}
      </p>

      {error && <p className="text-[11px] text-red-300 leading-relaxed whitespace-pre-line">{error}</p>}

      <button disabled={busy || rangeInvalid} onClick={start}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer">
        {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
        {busy ? 'در حال آماده‌سازی چارت…' : 'شروع تمرین آزاد'}
      </button>

      {sessions != null && sessions.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-[#2a2e39]">
          <p className="text-[11px] text-gray-400 pt-2">تمرین‌های آزاد قبلی</p>
          {sessions.slice(0, 5).map((s) => (
            <button key={s.id} onClick={() => resume(s)} disabled={!s.attemptId}
              className="w-full flex items-center justify-between gap-2 rounded-lg bg-[#131722] border border-[#2a2e39] px-3 py-2 text-[11px] text-gray-300 hover:border-amber-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer">
              <span className="truncate">{s.title}</span>
              {s.finished
                ? <span className="text-emerald-400 font-bold shrink-0">نمره {num(s.score ?? 0)}</span>
                : <span className="text-amber-300 shrink-0">ادامه</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════
// یک تلاش
// ══════════════════════════════════════════════

function Session({ scenarioId, initialAttemptId, free = false, fromLesson, api, token, onExit }: {
  scenarioId: string; initialAttemptId?: string; free?: boolean; fromLesson: string | null; api: Api; token: string; onExit: () => void;
}) {
  const hugo = useHugo();
  const [state, setState] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [bias, setBias] = useState('up');
  const [maxRiskPercent, setMaxRiskPercent] = useState('1');
  const [maxTrades, setMaxTrades] = useState('2');
  const [entryConditions, setEntryConditions] = useState('');
  const [invalidationConditions, setInvalidationConditions] = useState('');
  const [note, setNote] = useState('');
  // React state updates are asynchronous. A ref closes the tiny window in which
  // two fast clicks could send the plan twice before busy disables the button.
  const planRequestRef = useRef(false);
  const actionRequestRef = useRef(false);
  // آخرین رسم‌های میدان تصمیم — فقط در پایان تلاش یک‌جا به سرور فرستاده می‌شوند.
  // همان ref در لحظه‌ی درخواستِ تحلیل مربی هم خوانده می‌شود (فقط در تمرین آزاد).
  const drawingsRef = useRef<unknown[]>([]);
  /** معامله‌ای که همین حالا مربی روی آن نظر می‌دهد — فقط در تمرین آزاد فعال است. */
  const [analyzing, setAnalyzing] = useState<PracticeTrade | null>(null);

  useEffect(() => {
    let cancelled = false;
    const request = initialAttemptId
      ? api(`/attempts/${initialAttemptId}`)
      : api('/attempts', { method: 'POST', body: JSON.stringify({ scenarioId }) });
    request.then((data) => { if (!cancelled) setState(data); }).catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [api, initialAttemptId, scenarioId]);

  const lockPlan = async () => {
    if (!state || planRequestRef.current) return;
    planRequestRef.current = true;
    setBusy(true); setError(null);
    try {
      setState(await api(`/attempts/${state.attemptId}/plan`, { method: 'POST', body: JSON.stringify({ plan: {
        bias, maxRiskPercent: Number(maxRiskPercent), maxTrades: Number(maxTrades),
        entryConditions, invalidationConditions, note,
      } }) }));
    } catch (e: any) {
      // The server may have committed the lock while the response was lost.
      // A 409 therefore means "synchronise", not "strand the user on step 1".
      if (e.status === 409 || e.message?.includes('قبلاً قفل شده')) {
        try {
          const fresh = await api(`/attempts/${state.attemptId}`);
          setState(fresh);
          if (fresh.status === 'PLANNING') setError(e.message);
        } catch (refreshError: any) {
          setError(refreshError.message || e.message);
        }
      } else {
        setError(e.message);
      }
    } finally {
      planRequestRef.current = false;
      setBusy(false);
    }
  };

  const act = async (path: string, body?: any) => {
    if (!state || actionRequestRef.current) return;
    actionRequestRef.current = true;
    setBusy(true); setError(null);
    try {
      const data = await api(`/attempts/${state.attemptId}${path}`, { method: 'POST', body: JSON.stringify(body ?? {}) });
      setState((old: any) => ({ ...old, ...data })); return data;
    } catch (e: any) { setError(e.message); } finally { actionRequestRef.current = false; setBusy(false); }
  };
  const finish = async () => {
    if (!state || actionRequestRef.current) return;
    actionRequestRef.current = true;
    setBusy(true); setError(null);
    try {
      const done = await api(`/attempts/${state.attemptId}/finish`, {
        method: 'POST', body: JSON.stringify({ drawings: drawingsRef.current }),
      });
      setResult(done);
      // ⚠️ تمرین آزاد قبولی/ردی ندارد، پس هوگو هم دربارهٔ نمره‌اش قضاوت نمی‌کند —
      // همان قاعده‌ای که ResultView برای رنگ‌بندی دارد.
      if (done?.scenario?.testedBehavior !== 'free-practice' && typeof done?.passThreshold === 'number') {
        hugo.react(done.score >= done.passThreshold ? 'arena_good' : 'arena_weak');
      }
    }
    catch (e: any) { setError(e.message); } finally { actionRequestRef.current = false; setBusy(false); }
  };

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (state?.status === 'ACTIVE' && !state?.finished) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [state?.status, state?.finished]);

  if (result) return <ResultView result={result} onExit={onExit} fromLesson={fromLesson} token={token} />;
  if (!state) return <div className="space-y-4 max-w-2xl mx-auto"><BackLink onClick={onExit} />{error ? <ErrorBox text={error} /> : <p className="text-sm text-gray-300">در حال آماده‌سازی بازار…</p>}</div>;

  if (state.status === 'PLANNING') return <div className="space-y-5 max-w-5xl mx-auto" dir="rtl">
    <BackLink onClick={onExit} /><ArenaStepper current={1} />
    <div><h2 className="text-lg font-bold text-white">ابتدا گذشته‌ی بازار را ببین</h2><p className="text-[13px] text-gray-300 mt-2 leading-6">این کندل‌ها همگی پیش از میدان تصمیم‌اند؛ هیچ کندلی از محدوده تصمیم یا آینده هنوز نمایش داده نشده است.</p></div>
    <ArenaChart candles={state.context ?? []} marks={{}} contextCount={(state.context ?? []).length}
      timeframe={state.scenario?.timeframe ?? 1} analysisKey={state.attemptId} planning />
    <p className="flex items-center gap-2 text-xs text-amber-300"><Lock className="h-4 w-4" /> خط مرزی، شروع میدان تصمیم را نشان می‌دهد.</p>
    {error && <ErrorBox text={error} />}
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-3">
      <p className="text-sm font-bold text-white">Pre-plan خود را ثبت کن</p>
      <div className="space-y-1.5"><p className="text-[11px] text-gray-400">جهت مورد انتظار</p>{BIAS.map((item) => <button key={item.id} onClick={() => setBias(item.id)} className={`w-full text-right px-3 py-2.5 rounded-xl border text-xs ${bias === item.id ? 'border-amber-500/50 bg-amber-500/10 text-white' : 'border-[#2a2e39] bg-[#131722] text-gray-300'}`}>{item.label}</button>)}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="space-y-1"><span className="text-[11px] text-gray-400">حداکثر ریسک مجاز (٪ سرمایه)</span><input type="number" value={maxRiskPercent} onChange={(e) => setMaxRiskPercent(e.target.value)} dir="ltr" className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white" /></label>
        <label className="space-y-1"><span className="text-[11px] text-gray-400">حداکثر تعداد معاملات</span><input type="number" value={maxTrades} onChange={(e) => setMaxTrades(e.target.value)} dir="ltr" className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white" /></label>
      </div>
      <label className="space-y-1 block"><span className="text-[11px] text-gray-400">شرایط ورود</span><textarea value={entryConditions} onChange={(e) => setEntryConditions(e.target.value)} rows={3} placeholder="دقیقاً در چه شرایطی وارد می‌شوی؟" className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white leading-6" /></label>
      <label className="space-y-1 block"><span className="text-[11px] text-gray-400">شرایط ابطال تحلیل</span><textarea value={invalidationConditions} onChange={(e) => setInvalidationConditions(e.target.value)} rows={3} placeholder="چه اتفاقی تحلیل تو را باطل می‌کند؟" className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white leading-6" /></label>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="یادداشت اختیاری" className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white" />
      <p className="text-[11px] text-amber-200">پس از تأیید، برنامه در سرور قفل می‌شود و قابل ویرایش نیست.</p>
      <button disabled={busy || !entryConditions.trim() || !invalidationConditions.trim()} onClick={lockPlan} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 disabled:opacity-30 text-slate-900 text-sm font-black"><Play className="h-4 w-4" />{busy ? '…' : 'قفل برنامه و شروع میدان'}</button>
    </div>
  </div>;

  return (
    <>
      <Playing state={state} busy={busy} error={error} free={free} onAdvance={(by) => act('/advance', { by })} onOpen={(body) => act('/open', body)} onClose={() => act('/close')} onLevels={(body) => act('/levels', body)} onNoTrade={() => act('/no-trade')} onRecover={async () => setState(await api(`/attempts/${state.attemptId}`))} onFinish={finish} onExit={onExit} onDrawingsChange={(d) => { drawingsRef.current = d; }}
        onAnalyzeTrade={(trade) => setAnalyzing(trade)}
        onAnalyzeTradeDeep={() => hugo.say({
          mood: 'thinking',
          line: 'تحلیل عمیق داره آماده می‌شه — با نقطه‌ی ورود دقیق‌تر و نقاط پیشنهادی. فعلاً از «ساده» استفاده کن.',
          ttl: 9000,
          priority: 5,
        })} />
      <AnimatePresence>
        {analyzing && (
          <PracticeTradeAnalysis token={token} trade={analyzing} timeframe={state.scenario?.timeframe ?? 1}
            drawings={drawingsRef.current as any} onClose={() => setAnalyzing(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

function Playing({ state, busy, error, free = false, onAdvance, onOpen, onClose, onFinish, onExit, onLevels, onNoTrade, onRecover, onDrawingsChange, onAnalyzeTrade, onAnalyzeTradeDeep }: {
  state: any; busy: boolean; error: string | null;
  /** تمرین آزاد است، نه سناریوی ادمین — فقط این حالت دکمه‌های تحلیل را نشان می‌دهد. */
  free?: boolean;
  onAdvance: (by: number) => void;
  onOpen: (body: any) => void;
  onClose: () => void;
  onLevels: (body: any) => void; onNoTrade: () => void; onRecover: () => void;
  onFinish: () => void;
  onExit: () => void;
  onDrawingsChange: (drawings: unknown[]) => void;
  onAnalyzeTrade: (trade: PracticeTrade) => void;
  /** تحلیل عمیق — هنوز به API دقیق وصل نیست، فقط پیامِ «به‌زودی» می‌دهد. */
  onAnalyzeTradeDeep: (trade: PracticeTrade) => void;
}) {
  const [percent, setPercent] = useState('10');
  const [leverage, setLeverage] = useState('1');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [stopLossPercent, setStopLossPercent] = useState('');
  const [takeProfitPercent, setTakeProfitPercent] = useState('');
  const [levelMode, setLevelMode] = useState<'percent' | 'price'>('percent');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [online, setOnline] = useState(navigator.onLine);

  // زمینه‌ی پیش از سناریو + کندل‌هایی که تا این لحظه باز شده‌اند. سرور این دو را
  // جدا می‌فرستد و فقط چارت آن‌ها را کنار هم می‌گذارد.
  const candles: ArenaCandle[] = [...(state.context ?? []), ...(state.candles ?? [])];
  const open = (state.trades ?? []).find((t: any) => t.status === 'open') ?? null;
  const price = state.price ?? candles[candles.length - 1]?.close ?? null;
  const done = state.canFinish;
  const plan = state.plan ?? {};
  const used = (state.trades ?? []).length;
  const noTradeRegistered = (state.events ?? []).some((event: any) => event.kind === 'no-trade');

  useEffect(() => {
    if (!playing || busy || done || !online) return;
    const timer = window.setTimeout(() => onAdvance(1), 1000 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, busy, done, online, speed, state.cursor, onAdvance]);
  useEffect(() => {
    const down = () => { setOnline(false); setPlaying(false); };
    const up = () => { setOnline(true); onRecover(); };
    window.addEventListener('offline', down); window.addEventListener('online', up);
    return () => { window.removeEventListener('offline', down); window.removeEventListener('online', up); };
  }, [onRecover]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.matches('input,textarea,select,[contenteditable="true"]')) return;
      if (e.code === 'Space' && !busy && !done && online) { e.preventDefault(); setPlaying(v => !v); }
      if (e.key === 'ArrowRight' && !busy && !playing && !done) onAdvance(1);
      // B/S فقط جهت را انتخاب می‌کنند. ثبت سفارش همیشه از همان دکمه‌ی واحد
      // انجام می‌شود تا بین «جهت انتخاب‌شده» و دکمه‌ی اجرا تناقض نسازیم.
      if (e.key.toLowerCase() === 'b' && !open && !busy) setSide('buy');
      if (e.key.toLowerCase() === 's' && !open && !busy) setSide('sell');
      if (e.key.toLowerCase() === 'c' && open && !busy) onClose();
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  });

  const orderSide = side === 'buy' ? 'BUY' : 'SELL';
  const stopLevel = levelMode === 'percent'
    ? priceAtPercent(Number(price), Number(stopLossPercent), orderSide, 'loss')
    : (stopLoss ? Math.round(Number(stopLoss)) : undefined);
  const targetLevel = levelMode === 'percent'
    ? priceAtPercent(Number(price), Number(takeProfitPercent), orderSide, 'profit')
    : (takeProfit ? Math.round(Number(takeProfit)) : undefined);
  const stopPercentPreview = levelMode === 'price' && stopLevel ? percentAtPrice(Number(price), stopLevel) : undefined;
  const targetPercentPreview = levelMode === 'price' && targetLevel ? percentAtPrice(Number(price), targetLevel) : undefined;
  const margin = (state.balance ?? 0) * Number(percent || 0) / 100;
  const amount = price ? margin * Number(leverage || 1) / price : 0;
  const distance = stopLevel && price ? Math.abs(price - stopLevel) : 0;
  const risk = distance * amount;
  const reward = targetLevel && price ? Math.abs(targetLevel - price) * amount : 0;
  const riskPct = state.balance ? risk / state.balance * 100 : 0;
  const levelError = !stopLevel
    ? 'حد ضرر برای ورود الزامی است.'
    : (side === 'buy' ? stopLevel >= Number(price) : stopLevel <= Number(price))
      ? 'حد ضرر در سمت زیان‌ده قیمت قرار ندارد.'
      : targetLevel && (side === 'buy' ? targetLevel <= Number(price) : targetLevel >= Number(price))
        ? 'حد سود در سمت سودده قیمت قرار ندارد.'
        : riskPct > Number(plan.maxRiskPercent ?? 1)
          ? `ریسک از سقف برنامه (${num(plan.maxRiskPercent ?? 1, 2)}٪) بیشتر است.`
          : null;

  const chooseSide = (next: 'buy' | 'sell') => {
    if (next === side) return;
    setSide(next);
    // سطح قیمتِ خرید برای فروش معنای برعکس دارد. پاک‌کردن شفاف‌تر از تبدیل
    // پنهانی است و جلوی ارسال حد ضرر در سمت اشتباه را می‌گیرد.
    setStopLoss(''); setTakeProfit(''); setStopLossPercent(''); setTakeProfitPercent('');
  };

  const submitOpen = () => onOpen({
    type: side,
    percent: Number(percent),
    stopLoss: stopLevel ?? null,
    takeProfit: targetLevel ?? null,
    leverage: Number(leverage),
  });

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <BackLink onClick={onExit} label="خروج از سناریو" />
      <ArenaStepper current={2} />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/20 bg-[#171d2b] px-4 py-3 text-xs">
        <b className="text-white">{state.scenario?.title ?? 'نماد طلا'}</b><span>منبع: {state.scenario?.source}</span><span>{num(state.scenario?.timeframe)} دقیقه</span><span>{state.scenario?.historicalDate ? new Date(state.scenario.historicalDate * 1000).toLocaleDateString('fa-IR') : 'تاریخی'}</span>
        <span className={online ? 'text-emerald-400' : 'text-red-400'}>{online ? 'متصل' : 'قطع اتصال — توقف خودکار'}</span>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[#1e222d] border border-[#2a2e39] rounded-2xl px-4 py-3">
        <Stat label="کندل" value={`${num(state.cursor + 1)} / ${num(state.scenario?.length ?? 0)}`} />
        <Stat label="موجودی" value={num(state.balance ?? 0)} />
        {open && <Stat label="سود/زیان باز" value={num(state.unrealized ?? 0)}
          tone={(state.unrealized ?? 0) >= 0 ? 'up' : 'down'} />}
        <Stat label="ورودها" value={`${num(used)} / ${num(plan.maxTrades ?? 0)}`}
          tone={used > (plan.maxTrades ?? 0) ? 'down' : undefined} />
      </div>

      {/* یادآوری برنامه، همیشه جلوی چشم. کل ایده این است که وسط هیجان یادت
          نرود چه قولی به خودت داده بودی. */}
      <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 px-4 py-2.5">
        <p className="text-[11px] text-sky-200">
          برنامه‌ات: {BIAS.find((b) => b.id === plan.bias)?.label ?? plan.bias}
          {plan.note ? ` — «${plan.note}»` : ''}
        </p>
      </div>

      {error && <ErrorBox text={error} />}

      <ArenaChart candles={candles} contextCount={(state.context ?? []).length} trades={state.trades ?? []} events={state.events ?? []}
        timeframe={state.scenario?.timeframe ?? 1} analysisKey={state.attemptId} cursor={state.cursor} onDrawingsChange={onDrawingsChange}
        onLevelsChange={(level) => open && onLevels({ stopLoss: level.stopLoss ?? open.stopLoss, takeProfit: level.takeProfit ?? open.takeProfit })} marks={{
        entry: open?.entryPrice ?? null,
        stopLoss: open?.stopLoss ?? null,
        takeProfit: open?.takeProfit ?? null,
        side: open?.type ?? null,
      }} />

      <div className={`rounded-2xl border p-3 transition-all duration-300 ${playing ? 'border-amber-500/50 bg-amber-500/[0.07] shadow-[0_0_24px_rgba(245,158,11,0.10)]' : 'border-[#2a2e39] bg-[#1e222d]'}`} aria-label="کنترل بازپخش">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-[135px]">
            <span className={`h-2.5 w-2.5 rounded-full ${playing ? 'bg-amber-400 animate-pulse shadow-[0_0_10px_rgba(251,191,36,0.9)]' : busy ? 'bg-sky-400 animate-pulse' : 'bg-gray-600'}`} />
            <div>
              <p className={`text-[11px] font-black ${playing ? 'text-amber-300' : 'text-gray-200'}`}>{busy ? 'در حال دریافت کندل…' : playing ? 'بازپخش در حال اجراست' : 'بازپخش متوقف است'}</p>
              <p className="text-[9px] text-gray-500 mt-0.5">{num(state.cursor + 1)} از {num(state.scenario?.length ?? 0)} کندل</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPlaying((value) => !value)}
              disabled={busy || done || !online}
              aria-pressed={playing}
              className={`min-w-[116px] flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-[11px] font-black transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${playing ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.25)]' : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'}`}>
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
              {playing ? 'توقف' : 'شروع پخش'}
            </button>
            <button onClick={() => onAdvance(1)} disabled={busy || playing || done}
              className="flex items-center gap-1.5 rounded-xl border border-[#343a48] bg-[#131722] px-3 py-2.5 text-[11px] font-bold text-gray-200 transition-all hover:border-sky-500/50 hover:text-sky-300 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed">
              <SkipForward className="h-4 w-4" /> کندل بعدی
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#2a2e39] bg-[#131722] p-1" aria-label="سرعت بازپخش">
            <Gauge className="h-3.5 w-3.5 text-gray-500 mx-1" />
            {[1,2,5].map(x => <button key={x} onClick={() => setSpeed(x)} aria-pressed={speed === x}
              className={`min-w-9 rounded-lg px-2 py-1.5 text-[10px] font-black transition-all active:scale-95 ${speed === x ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>{x}x</button>)}
          </div>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#131722]">
          <div className={`h-full rounded-full transition-[width] duration-300 ${playing ? 'bg-amber-400' : 'bg-sky-500/70'}`}
            style={{ width: `${Math.min(100, Math.max(0, ((state.cursor + 1) / Math.max(1, state.scenario?.length ?? 1)) * 100))}%` }} />
        </div>
      </div>

      {state.closedBy && (
        <div className={`rounded-xl border px-4 py-2.5 ${
          state.closedBy === 'stop' ? 'border-red-500/30 bg-red-500/5' : 'border-emerald-500/30 bg-emerald-500/5'
        }`}>
          <p className={`text-[11px] ${state.closedBy === 'stop' ? 'text-red-300' : 'text-emerald-300'}`}>
            {state.closedBy === 'stop' ? 'حد ضررت خورد و معامله بسته شد.' : 'حد سودت خورد و معامله بسته شد.'}
          </p>
        </div>
      )}

      {done ? (
        <div className="bg-[#1e222d] border border-amber-500/30 rounded-2xl p-4 space-y-2 text-center">
          <p className="text-[13px] text-white font-bold">سناریو به پایان رسید</p>
          <p className="text-[11px] text-gray-400">{used === 0 ? 'اگر آگاهانه وارد نشدی، تصمیمت را ثبت کن؛ بعد نتیجه را ببین.' : 'حالا می‌توانی نتیجه و تحلیل رفتاری‌ات را ببینی.'}</p>
          {used === 0 && (
            <button disabled={busy || noTradeRegistered} onClick={onNoTrade}
              className={`w-full rounded-xl border py-2.5 text-[11px] font-bold transition-all active:scale-[0.99] disabled:cursor-not-allowed ${noTradeRegistered ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/15'}`}>
              {noTradeRegistered ? '✓ تصمیم «عدم معامله» ثبت شد' : 'ثبت تصمیم: این موقعیت مناسب معامله نبود'}
            </button>
          )}
          <button disabled={busy} onClick={onFinish}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[13px] font-black transition-colors cursor-pointer">
            {busy ? '…' : 'دیدن نتیجه'}
          </button>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[1fr_340px]">
          <div className="order-panel bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-3">
            <p className="text-[11px] text-gray-400">
              قیمت این لحظه: <span className="font-mono text-white">{price != null ? num(price, 2) : '—'}</span>
            </p>

            {open ? (
              <>
                <p className="text-[12px] text-gray-200">
                  معامله‌ی باز: {open.type === 'buy' ? 'خرید' : 'فروش'} از {num(open.entryPrice, 2)}
                </p>
                <button disabled={busy} onClick={onClose}
                  className="w-full py-2.5 rounded-xl border border-[#2a2e39] bg-[#131722] text-[12px] font-bold text-gray-200 hover:text-white disabled:opacity-30 transition-colors cursor-pointer">
                  بستن معامله
                </button>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#131722] p-1" role="group" aria-label="جهت معامله">
                  <button type="button" onClick={() => chooseSide('buy')} aria-pressed={side === 'buy'}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-[11px] font-black transition-all active:scale-[0.98] ${side === 'buy' ? 'bg-emerald-500 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.22)]' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                    <TrendingUp className="h-4 w-4" /> خرید
                  </button>
                  <button type="button" onClick={() => chooseSide('sell')} aria-pressed={side === 'sell'}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-[11px] font-black transition-all active:scale-[0.98] ${side === 'sell' ? 'bg-red-500 text-white shadow-[0_0_14px_rgba(239,68,68,0.22)]' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                    <TrendingDown className="h-4 w-4" /> فروش
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-gray-400">٪ سرمایه درگیر</span>
                    <input type="number" value={percent} onChange={(e) => setPercent(e.target.value)} dir="ltr"
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
                  </label>
                  <label className="space-y-1"><span className="text-[10px] text-gray-400">اهرم</span><select value={leverage} onChange={e => setLeverage(e.target.value)} className="arena-input">{[1,2,3,4,5].map(x => <option key={x}>{x}</option>)}</select></label>
                </div>

                <div className="space-y-3 rounded-xl border border-[#2a2e39] bg-[#171b25] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-gray-200">حد سود و ضرر</span>
                    <div className="flex rounded-lg bg-[#0f131c] p-0.5 text-[11px]">
                      {(['percent', 'price'] as const).map((mode) => <button key={mode} type="button" onClick={() => {
                        if (mode === levelMode) return;
                        setLevelMode(mode); setStopLoss(''); setTakeProfit(''); setStopLossPercent(''); setTakeProfitPercent('');
                      }} className={`rounded-md px-2.5 py-1.5 font-bold transition-colors ${levelMode === mode ? 'bg-[#2a2e39] text-white' : 'text-gray-500 hover:text-gray-300'}`}>{mode === 'percent' ? 'درصد' : 'قیمت'}</button>)}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="space-y-1.5 rounded-xl border border-red-500/20 bg-red-500/[0.03] p-2.5">
                      <span className="flex items-center justify-between text-[11px]"><b className="text-red-300">حد ضرر</b><span className="text-gray-500">{levelMode === 'percent' ? 'درصد از ورود' : 'قیمت خروج'}</span></span>
                      {levelMode === 'percent' ? (
                        <div className="flex items-center rounded-lg border border-[#2a2e39] bg-[#131722] px-2 focus-within:border-red-500/50"><input type="number" value={stopLossPercent} onChange={(e) => setStopLossPercent(e.target.value)} dir="ltr" min="0.01" step="0.1" placeholder="1" className="w-full bg-transparent py-2 text-[13px] font-mono text-white outline-none" /><span className="text-[11px] text-gray-500">٪</span></div>
                      ) : (
                        <input type="number" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} dir="ltr" className="w-full rounded-lg border border-[#2a2e39] bg-[#131722] px-2 py-2 text-[13px] font-mono text-white outline-none focus:border-red-500/50" />
                      )}
                      <p className="text-[11px] text-red-300/80">{stopLevel ? `قیمت ${num(stopLevel, 2)}${stopPercentPreview != null ? ` · ${num(stopPercentPreview, 2)}٪` : ''}` : 'سطحی تعیین نشده'}</p>
                    </label>

                    <label className="space-y-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-2.5">
                      <span className="flex items-center justify-between text-[11px]"><b className="text-emerald-300">حد سود</b><span className="text-gray-500">{levelMode === 'percent' ? 'درصد از ورود' : 'قیمت خروج'}</span></span>
                      {levelMode === 'percent' ? (
                        <div className="flex items-center rounded-lg border border-[#2a2e39] bg-[#131722] px-2 focus-within:border-emerald-500/50"><input type="number" value={takeProfitPercent} onChange={(e) => setTakeProfitPercent(e.target.value)} dir="ltr" min="0.01" step="0.1" placeholder="2" className="w-full bg-transparent py-2 text-[13px] font-mono text-white outline-none" /><span className="text-[11px] text-gray-500">٪</span></div>
                      ) : (
                        <input type="number" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} dir="ltr" className="w-full rounded-lg border border-[#2a2e39] bg-[#131722] px-2 py-2 text-[13px] font-mono text-white outline-none focus:border-emerald-500/50" />
                      )}
                      <p className="text-[11px] text-emerald-300/80">{targetLevel ? `قیمت ${num(targetLevel, 2)}${targetPercentPreview != null ? ` · ${num(targetPercentPreview, 2)}٪` : ''}` : 'سطحی تعیین نشده'}</p>
                    </label>
                  </div>
                  {levelMode === 'percent' && <div className="grid grid-cols-4 gap-1.5">{[0.5, 1, 2, 3].map((value) => <button key={value} type="button" onClick={() => { setStopLossPercent(String(value)); setTakeProfitPercent(String(value * 2)); }} className="rounded-lg border border-[#2a2e39] bg-[#131722] py-1.5 text-[11px] text-gray-400 transition-colors hover:border-amber-500/40 hover:text-amber-300">ریسک {value}٪</button>)}</div>}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#131722] p-3 text-[11px] text-gray-400"><span>ورود: <b className="text-white">{num(price,2)}</b></span><span>حجم: <b className="text-white">{num(amount,3)}</b></span><span>ریسک: <b className={riskPct > Number(plan.maxRiskPercent) ? 'text-red-400' : 'text-white'}>{num(risk)} ({num(riskPct,2)}٪)</b></span><span>فاصله حد ضرر: <b className="text-white">{num(distance,2)}</b></span><span>سود احتمالی: <b className="text-emerald-400">{num(reward)}</b></span><span>ریسک به ریوارد: <b className="text-amber-300">{risk ? `1 : ${num(reward/risk,2)}` : '—'}</b></span></div>

                {levelError && <p className="flex items-center gap-1.5 text-[11px] text-amber-300"><AlertTriangle className="h-3.5 w-3.5 shrink-0" />{levelError}</p>}
                <button disabled={busy || Boolean(levelError)} onClick={submitOpen}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[12px] font-black transition-all active:scale-[0.99] disabled:opacity-30 ${side === 'buy' ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.15)]' : 'bg-red-500 text-white hover:bg-red-400 shadow-[0_0_18px_rgba(239,68,68,0.15)]'}`}>
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : side === 'buy' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                  {busy ? 'در حال ثبت…' : `ثبت سفارش ${side === 'buy' ? 'خرید' : 'فروش'}`}
                </button>

              </>
            )}
          </div>

          {free && (state.trades ?? []).some((t: any) => t.status === 'closed') && (
            <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-2">
              <p className="text-[11px] text-gray-400">معاملات بسته‌شده</p>
              <div className="space-y-1.5">
                {(state.trades ?? []).filter((t: any) => t.status === 'closed').map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#131722] p-2 text-[11px]">
                    <span className={t.type === 'buy' ? 'text-emerald-400' : 'text-red-400'}>{t.type === 'buy' ? 'خرید' : 'فروش'} · {num(t.pnl ?? 0)} تومان</span>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => onAnalyzeTrade({ id: t.id, type: t.type, goldAmount: t.goldAmount, entryPrice: t.entryPrice, exitPrice: t.exitPrice, pnl: t.pnl })}
                        className="flex items-center gap-1 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2 py-1 text-[10px] font-bold text-purple-300 hover:bg-purple-500/20 transition-colors cursor-pointer">
                        <Sparkles className="h-3 w-3" /> ساده
                      </button>
                      <button onClick={() => onAnalyzeTradeDeep({ id: t.id, type: t.type, goldAmount: t.goldAmount, entryPrice: t.entryPrice, exitPrice: t.exitPrice, pnl: t.pnl })}
                        title="تحلیل عمیق — با نقطه‌ی ورود دقیق و نقاط پیشنهادی (به‌زودی)"
                        className="flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10px] font-bold text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer">
                        <Telescope className="h-3 w-3" /> عمیق
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-2">
            <p className="text-[11px] text-gray-400">تاریخچه Attempt</p>
            <div className="max-h-48 space-y-1 overflow-auto">{(state.events ?? []).map((event:any) => <div key={event.id} className="rounded bg-[#131722] p-2 text-[10px] text-gray-300">کندل {num(event.atCursor+1)} · {{open:'سفارش',close:'خروج / سود و زیان',modify:'تغییر Stop/Target',advance:'کندل بعدی','no-trade':'عدم معامله'}[event.kind] ?? event.kind}{event.payload?.pnl != null ? ` · ${num(event.payload.pnl)}` : ''}</div>)}</div>
            <p className="text-[10px] text-gray-500 leading-relaxed flex items-start gap-1">
              <Hand className="h-3 w-3 shrink-0 mt-0.5" />
              صبر کردن هم یک تصمیم است. لازم نیست در هر کندل کاری بکنی.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════
// نتیجه
// ══════════════════════════════════════════════

function ResultView({ result, onExit, fromLesson, token }: { result: any; onExit: () => void; fromLesson: string | null; token: string }) {
  const [showAiReview, setShowAiReview] = useState(false);
  const b = result.breakdown ?? {};
  const passThreshold = result.passThreshold;
  // تمرین آزاد قبولی/ردی ندارد — کاربر برای خودش تمرین می‌کند، نه برای رسیدن
  // به یک آستانه‌ی ادمینی. نمره همچنان به‌عنوان بازخورد نشان داده می‌شود، فقط
  // بدون رنگ‌بندیِ قضاوت‌کننده و بدون خط «حد قبولی».
  const isFreePractice = result.scenario?.testedBehavior === 'free-practice';
  const good = result.score >= passThreshold;

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <ArenaStepper current={3} />
      <div className={`rounded-2xl border p-6 text-center ${
        isFreePractice ? 'border-sky-500/30 bg-sky-500/5' : good ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'
      }`}>
        <p className={`text-4xl font-black font-mono ${isFreePractice ? 'text-sky-400' : good ? 'text-emerald-400' : 'text-amber-400'}`}>
          {num(result.score)}
        </p>
        <p className="text-[12px] text-gray-300 mt-2">
          سود و زیان این سناریو: <span className="font-mono">{num(result.pnl ?? 0)}</span>
        </p>
        {isFreePractice
          ? <p className="text-[11px] text-gray-400 mt-1">این عدد فقط بازخورد است؛ تمرین آزاد قبولی یا ردی ندارد.</p>
          : <p className="text-[11px] text-gray-400 mt-1">حد قبولی این درس: {num(passThreshold)}</p>}
        {result.scenario?.testedBehavior && result.scenario.testedBehavior !== 'free-practice' && (
          <p className="text-[12px] text-sky-300 mt-3">
            رفتاری که سنجیده می‌شد: {BEHAVIOR_LABEL[result.scenario.testedBehavior] ?? result.scenario.testedBehavior}
          </p>
        )}
      </div>

      {/* تفکیک نمره — بدون این، عدد بالا فقط یک قضاوت است نه یک بازخورد. */}
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-3">
        <p className="text-[12px] font-bold text-white">نمره از کجا آمد</p>
        <Bar label="پایبندی به برنامه" value={b.discipline ?? 0} weight={b.weights?.discipline} />
        <Bar label="انضباط ریسک" value={b.risk ?? 0} weight={b.weights?.risk} />
        <Bar label="نتیجه" value={b.outcome ?? 0} weight={b.weights?.outcome} />
        <p className="text-[10px] text-gray-500 leading-relaxed pt-1">
          وزن نتیجه عمداً کم است. معامله‌گری که با نظم کار می‌کند و این بار بازار خلافش رفته،
          بهتر از کسی است که بی‌برنامه وارد شده و شانس آورده.
        </p>
      </div>

      {(result.notes ?? []).length > 0 && (
        <div className="space-y-2">
          {result.notes.map((n: any) => (
            <div key={n.flag} className={`rounded-xl border px-4 py-3 flex items-start gap-2 ${
              n.flag === 'stayed-out' ? 'border-emerald-500/25 bg-[#1e222d]' : 'border-amber-500/25 bg-[#1e222d]'
            }`}>
              {n.flag === 'stayed-out'
                ? <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                : <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />}
              <p className="text-[12px] text-gray-200 leading-6">{n.text}</p>
            </div>
          ))}
        </div>
      )}

      {/* دوقلوی معاملاتی — تصمیمِ شبیه‌سازی‌شده از روی DNA رفتاریِ واقعیِ کاربر،
          در کنارِ تصمیمِ واقعی‌اش در همین سناریو. کاملاً جدا از نمره‌ی رسمی. */}
      {result.twin && <TwinCard twin={result.twin} />}

      {/* نمره‌ی تحلیل جدا از نمره‌ی نهایی است — فقط بازخورد است، در قبولی/عدم‌قبولی
          سناریو دخالتی ندارد. اگر کاربر اصلاً خطی نکشیده و معامله‌ای هم نکرده،
          چیزی برای سنجش نیست. */}
      {result.analysis?.score != null && (
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-bold text-white">تحلیلت را چقدر جدی گرفتی</p>
            <button onClick={() => setShowAiReview(true)}
              className="flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1.5 text-[11px] font-bold text-purple-300 hover:bg-purple-500/20 transition-colors cursor-pointer">
              <Bot className="h-3.5 w-3.5" /> نظر هوش مصنوعی
            </button>
          </div>
          <Bar label="کیفیت تحلیل" value={result.analysis.analysisQuality ?? result.analysis.quality ?? 0} />
          {result.analysis.alignment != null && <Bar label="پایبندی به تحلیل" value={result.analysis.alignment} />}
          {(result.analysis.notes ?? []).map((n: any) => (
            <div key={n.flag} className={`rounded-xl border px-4 py-3 flex items-start gap-2 ${
              n.flag === 'aligned' ? 'border-emerald-500/25 bg-[#171d2b]' : 'border-sky-500/25 bg-[#171d2b]'
            }`}>
              {n.flag === 'aligned'
                ? <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                : <AlertTriangle className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />}
              <p className="text-[12px] text-gray-200 leading-6">{n.text}</p>
            </div>
          ))}
        </div>
      )}

      {(result.breakdown?.risks ?? []).length > 0 && (
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-2">
          <p className="text-sm font-bold text-white">ریسک واقعی معاملات</p>
          {result.breakdown.risks.map((risk: any, i: number) => (
            <p key={risk.tradeId ?? i} className="text-sm text-gray-300">
              معامله {num(i + 1)}: {risk.percent == null ? 'بدون حد ضرر؛ قابل محاسبه نیست' : `${num(risk.amount)} تومان · ${num(risk.percent, 2)}٪ سرمایه`}
            </p>
          ))}
        </div>
      )}

      <button onClick={onExit}
        className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 text-[13px] font-black transition-colors cursor-pointer">
        <RefreshCw className="h-4 w-4" /> بازگشت به میدان
      </button>
      {fromLesson && (
        <button onClick={() => { window.location.href = `/academy?lesson=${encodeURIComponent(fromLesson)}&stage=summary`; }}
          className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-900 text-sm font-black">
          دیدن جمع‌بندی مهارت
        </button>
      )}
      <AnimatePresence>
        {showAiReview && result.attemptId && (
          <AttemptAiReview token={token} attemptId={result.attemptId} score={result.score} pnl={result.pnl ?? 0}
            onClose={() => setShowAiReview(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

// ══════════════════════════════════════════════
// اجزای کوچک
// ══════════════════════════════════════════════

function ArenaStepper({ current }: { current: number }) {
  const steps = ['مشاهده بازار', 'ثبت برنامه', 'میدان تصمیم', 'نتیجه'];
  return <ol dir="rtl" className="grid grid-cols-4 gap-1 rounded-xl border border-[#2a2e39] bg-[#1e222d] p-2" aria-label="مراحل سناریو">{steps.map((label, index) => <li key={label} className={`rounded-lg px-1 py-2 text-center text-[10px] sm:text-xs ${index <= current ? 'bg-amber-500/10 text-amber-300 font-bold' : 'text-gray-500'}`}><span className="block font-mono">{num(index + 1)}</span>{label}</li>)}</ol>;
}

function BackLink({ onClick, label = 'بازگشت به میدان' }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1 text-[12px] text-gray-400 hover:text-white transition-colors cursor-pointer">
      <ChevronLeft className="h-4 w-4" /> {label}
    </button>
  );
}

function ErrorBox({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3">
      <p className="text-[12px] text-red-300 leading-relaxed">{text}</p>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'up' | 'down' }) {
  const color = tone === 'up' ? 'text-emerald-400' : tone === 'down' ? 'text-red-400' : 'text-white';
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="text-[10px] text-gray-400">{label}</span>
      <span className={`text-[12px] font-mono font-bold ${color}`}>{value}</span>
    </span>
  );
}

function Bar({ label, value, weight }: { label: string; value: number; weight?: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-gray-300">{label}{weight ? ` · وزن ${num(weight * 100)}٪` : ''}</span>
        <span className="font-mono text-white">{num(value)}</span>
      </div>
      <div className="h-1.5 bg-[#131722] rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${value >= 70 ? 'bg-emerald-500' : value >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
          style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

/**
 * دوقلوی معاملاتی — تصمیمِ واقعی کاربر در برابرِ تصمیمی که DNA رفتاریِ فعلی‌اش
 * معمولاً می‌گرفت. تصمیمِ دوقلو عمداً وقتی نمونه یا اطمینان کافی نباشد null
 * است؛ آن حالت را به‌جای یک برچسبِ ساختگی، صریحاً «اطمینان کم» نشان می‌دهیم.
 */
function TwinCard({ twin }: { twin: any }) {
  const hasDecision = !twin.insufficientData && twin.twinDecision;
  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-bold text-white">دوقلوی معاملاتی</p>
        {!twin.insufficientData && (
          <span className="text-[10px] font-mono text-gray-400">اطمینان {num(twin.confidence)}٪</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-[#2a2e39] bg-[#131722] p-3 text-center">
          <p className="text-[10px] text-gray-400 mb-1">تصمیمِ تو</p>
          <p className="text-sm font-black text-sky-300">{DECISION_LABEL_FA[twin.userDecision] ?? twin.userDecision}</p>
        </div>
        <div className="rounded-xl border border-[#2a2e39] bg-[#131722] p-3 text-center">
          <p className="text-[10px] text-gray-400 mb-1">دوقلوی معاملاتی</p>
          <p className={`text-sm font-black ${hasDecision ? 'text-purple-300' : 'text-gray-400'}`}>
            {hasDecision ? DECISION_LABEL_FA[twin.twinDecision] ?? twin.twinDecision : 'اطمینان کم'}
          </p>
        </div>
      </div>

      <p className="text-[12px] text-gray-200 leading-6">هوگو: «{twin.explanation}»</p>

      {/* توضیح‌پذیری — چرا این تصمیم؟ فقط وقتی اطمینان کافی است؛ زیر آستانه،
          به‌جای عامل‌های ساختگی صریحاً می‌گوییم هنوز مطمئن نیستیم. */}
      <div className="pt-3 border-t border-[#2a2e39]/60">
        <p className="text-[11px] font-bold text-gray-300 mb-2">چرا دوقلوی من این تصمیم را گرفت؟</p>
        {twin.insufficientData || !(twin.topSignals?.length > 0) ? (
          <p className="text-[11px] text-gray-400 leading-relaxed">اطمینان کافی نیست — با معاملاتِ واقعیِ بیشتر، این بخش کامل‌تر می‌شود.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {twin.topSignals.map((signal: any) => (
              <span key={signal.id} className="inline-flex items-center gap-1 rounded-lg border border-[#2a2e39] bg-[#131722] px-2 py-1 text-[10px] text-gray-300">
                {signal.effect === 'up'
                  ? <TrendingUp className="h-3 w-3 text-amber-400 shrink-0" />
                  : signal.effect === 'down'
                    ? <TrendingDown className="h-3 w-3 text-sky-400 shrink-0" />
                    : null}
                <span>{signal.label}</span>
                <span className="text-gray-500">· {signal.level}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
