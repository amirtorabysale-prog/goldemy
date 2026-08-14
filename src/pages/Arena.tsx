/**
 * Goldemy — میدان تصمیم
 *
 * سناریوهایی که در پنل ادمین ساخته می‌شوند، اینجا قابل بازی می‌شوند.
 *
 * جریان کار چهار مرحله است: دیدن گذشته، قفل برنامه، میدان تصمیم و نتیجه.
 *
 * برنامه پس از دیدنِ زمینه، اما پیش از دریافت اولین کندل تصمیم قفل می‌شود.
 *
 * ⚠️ نشانگر زمان اینجا نگه‌داری نمی‌شود. هر بار سرور می‌گوید کجاییم و چه
 * کندل‌هایی حق دیدن داریم. این صفحه فقط درخواست «یک قدم جلو» می‌دهد.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Swords, ChevronLeft, Play, TrendingUp, TrendingDown, Hand, Lock,
  Award, AlertTriangle, CheckCircle2, Flag, RefreshCw,
} from 'lucide-react';

import { num } from '../lib/format';
import { ArenaChart, type ArenaCandle } from '../arena/ArenaChart';

const BEHAVIOR_LABEL: Record<string, string> = {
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

const BIAS = [
  { id: 'up', label: 'صعودی — دنبال خرید هستم' },
  { id: 'down', label: 'نزولی — دنبال فروش هستم' },
  { id: 'neutral', label: 'مطمئن نیستم — بسته به شرایط' },
];

type Api = (path: string, init?: RequestInit) => Promise<any>;

export function Arena({ token }: { token: string }) {
  const [list, setList] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestedScenario = new URLSearchParams(window.location.search).get('scenario');
  const fromLesson = new URLSearchParams(window.location.search).get('fromLesson');
  const [active, setActive] = useState<{ scenarioId: string; attemptId?: string } | null>(requestedScenario ? { scenarioId: requestedScenario } : null);

  const api = useCallback<Api>(async (path, init) => {
    const res = await fetch(`/api/arena${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init?.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error: any = new Error(data.error || `پاسخ نامنتظره از سرور (کد ${res.status}).`);
      error.data = data;
      throw error;
    }
    return data;
  }, [token]);

  const load = useCallback(async () => {
    try { setList((await api('/scenarios')).scenarios); setError(null); }
    catch (e: any) { setError(e.message); }
  }, [api]);

  useEffect(() => { load(); }, [load]);

  if (active) {
    return <Session scenarioId={active.scenarioId} initialAttemptId={active.attemptId} fromLesson={fromLesson} api={api} onExit={() => { setActive(null); window.history.replaceState({}, '', '/arena'); load(); }} />;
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

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3">
          <p className="text-[12px] text-red-300">{error}</p>
        </div>
      )}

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
  );
}

// ══════════════════════════════════════════════
// یک تلاش
// ══════════════════════════════════════════════

function Session({ scenarioId, initialAttemptId, fromLesson, api, onExit }: { scenarioId: string; initialAttemptId?: string; fromLesson: string | null; api: Api; onExit: () => void }) {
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
  const creating = useRef(false);

  useEffect(() => {
    if (!initialAttemptId) return;
    api(`/attempts/${initialAttemptId}`).then(setState).catch((e) => setError(e.message));
  }, [api, initialAttemptId]);

  const createAttempt = useCallback(async () => {
    if (creating.current) return;
    creating.current = true;
    setBusy(true); setError(null);
    try {
      const data = await api('/attempts', {
        method: 'POST',
        body: JSON.stringify({ scenarioId }),
      });
      setState(data);
    } catch (e: any) {
      if (e.data?.activeAttemptId) {
        try { setState(await api(`/attempts/${e.data.activeAttemptId}`)); return; } catch { /* پیام اصلی پایین نمایش داده می‌شود */ }
      }
      setError(e.message);
    }
    finally { setBusy(false); creating.current = false; }
  }, [api, scenarioId]);

  useEffect(() => { if (!initialAttemptId && !state) void createAttempt(); }, [createAttempt, initialAttemptId, state]);

  const lockPlan = async () => {
    if (!state) return;
    setBusy(true); setError(null);
    try {
      const data = await api(`/attempts/${state.attemptId}/plan`, { method: 'POST', body: JSON.stringify({ plan: {
        bias, maxRiskPercent: Number(maxRiskPercent), maxTrades: Number(maxTrades),
        entryConditions, invalidationConditions, note,
      } }) });
      setState(data);
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const act = async (path: string, body?: any) => {
    if (!state) return;
    setBusy(true); setError(null);
    try {
      const data = await api(`/attempts/${state.attemptId}${path}`, {
        method: 'POST', body: JSON.stringify(body ?? {}),
      });
      setState((s: any) => ({ ...s, ...data }));
      return data;
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const finish = async () => {
    if (!state) return;
    setBusy(true); setError(null);
    try {
      setResult(await api(`/attempts/${state.attemptId}/finish`, { method: 'POST' }));
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  // ── مرحله ۳: نتیجه ──
  if (result) return <ResultView result={result} onExit={onExit} fromLesson={fromLesson} />;

  // Attempt پیش از نمایش بازار روی سرور ساخته می‌شود تا refresh نمونه‌ی تکراری نسازد.
  if (!state) {
    return <div className="max-w-2xl mx-auto space-y-4"><BackLink onClick={onExit} />{error && <ErrorBox text={error} />}<p className="text-center text-sm text-gray-300">در حال آماده‌کردن بازار…</p></div>;
  }

  if (state.status === 'PLANNING') {
    const context: ArenaCandle[] = state.context ?? [];
    return (
      <div className="space-y-4 max-w-5xl mx-auto" dir="rtl">
        <BackLink onClick={onExit} />
        <Stepper current={1} />
        <div className="space-y-1"><h2 className="text-lg font-bold text-white">گذشته‌ی بازار را ببین، بعد برنامه‌ات را قفل کن</h2>
          <p className="text-sm text-gray-300 leading-7">این کندل‌ها همگی پیش از میدان تصمیم‌اند. هیچ کندلی از آینده هنوز دریافت نشده است.</p></div>
        <ArenaChart candles={context} marks={{}} />
        <div className="rounded-xl border border-dashed border-amber-500/50 bg-amber-500/5 px-4 py-3 text-sm text-amber-200">مرز پایان گذشته — میدان تصمیم پس از قفل برنامه از کندل بعدی آغاز می‌شود.</div>
        {error && <ErrorBox text={error} />}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-4">
          <div className="space-y-1.5">
            <p className="text-[11px] text-gray-400">دیدگاهت چیست؟</p>
            {BIAS.map((b) => (
              <button key={b.id} onClick={() => setBias(b.id)}
                className={`w-full text-right px-3 py-2.5 rounded-xl border text-[12px] leading-6 transition-colors cursor-pointer ${
                  bias === b.id ? 'border-amber-500/50 bg-amber-500/10 text-white' : 'border-[#2a2e39] bg-[#131722] text-gray-300 hover:border-[#3a3f4b]'
                }`}>{b.label}</button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-gray-400">سقف زیان تا حد ضرر (٪ سرمایه)</span>
              <input type="number" value={maxRiskPercent} onChange={(e) => setMaxRiskPercent(e.target.value)} dir="ltr"
                className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-gray-400">حداکثر تعداد ورود</span>
              <input type="number" value={maxTrades} onChange={(e) => setMaxTrades(e.target.value)} dir="ltr"
                className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
            </label>
          </div>

          <label className="space-y-1 block"><span className="text-xs text-gray-300">شرایط ورود</span>
            <textarea value={entryConditions} onChange={(e) => setEntryConditions(e.target.value)} rows={3} placeholder="دقیقاً در چه شرایطی وارد می‌شوی؟"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-7" /></label>
          <label className="space-y-1 block"><span className="text-xs text-gray-300">شرایط ابطال تحلیل</span>
            <textarea value={invalidationConditions} onChange={(e) => setInvalidationConditions(e.target.value)} rows={3} placeholder="چه رخدادی تحلیل تو را باطل می‌کند؟"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-7" /></label>

          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
            placeholder="چرا این دیدگاه را داری؟ (اختیاری — ولی بعداً خواندنش به خودت کمک می‌کند)"
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-relaxed" />

          <button disabled={busy} onClick={lockPlan}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[13px] font-black transition-colors cursor-pointer">
            <Lock className="h-4 w-4" /> {busy ? '…' : 'تأیید، قفل برنامه و شروع میدان'}
          </button>
        </div>
      </div>
    );
  }

  // ── میدان تصمیم ──
  return (
    <Playing
      state={state} busy={busy} error={error}
      onAdvance={(by) => act('/advance', { by })}
      onOpen={(body) => act('/open', body)}
      onClose={() => act('/close')}
      onFinish={finish}
      onExit={onExit}
    />
  );
}

function Playing({ state, busy, error, onAdvance, onOpen, onClose, onFinish, onExit }: {
  state: any; busy: boolean; error: string | null;
  onAdvance: (by: number) => void;
  onOpen: (body: any) => void;
  onClose: () => void;
  onFinish: () => void;
  onExit: () => void;
}) {
  const [percent, setPercent] = useState('10');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');

  // زمینه‌ی پیش از سناریو + کندل‌هایی که تا این لحظه باز شده‌اند. سرور این دو را
  // جدا می‌فرستد و فقط چارت آن‌ها را کنار هم می‌گذارد.
  const candles: ArenaCandle[] = [...(state.context ?? []), ...(state.candles ?? [])];
  const open = (state.trades ?? []).find((t: any) => t.status === 'open') ?? null;
  const price = state.price ?? candles[candles.length - 1]?.close ?? null;
  const done = state.canFinish;
  const plan = state.plan ?? {};
  const used = (state.trades ?? []).length;

  const submitOpen = (type: 'buy' | 'sell') => onOpen({
    type,
    percent: Number(percent),
    stopLoss: stopLoss ? Number(stopLoss) : null,
    takeProfit: takeProfit ? Number(takeProfit) : null,
  });

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <BackLink onClick={onExit} label="خروج از سناریو" />
      <Stepper current={2} />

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

      <ArenaChart candles={candles} boundaryTime={state.candles?.[0]?.time} marks={{
        entry: open?.entryPrice ?? null,
        stopLoss: open?.stopLoss ?? null,
        takeProfit: open?.takeProfit ?? null,
        side: open?.type ?? null,
      }} />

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
          <p className="text-[11px] text-gray-400">حالا می‌توانی نتیجه و تحلیل رفتاری‌ات را ببینی.</p>
          <button disabled={busy} onClick={onFinish}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[13px] font-black transition-colors cursor-pointer">
            {busy ? '…' : 'دیدن نتیجه'}
          </button>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-3">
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
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-gray-400">٪ سرمایه درگیر</span>
                    <input type="number" value={percent} onChange={(e) => setPercent(e.target.value)} dir="ltr"
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-gray-400">حد ضرر</span>
                    <input type="number" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} dir="ltr"
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-gray-400">حد سود</span>
                    <input type="number" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} dir="ltr"
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button disabled={busy} onClick={() => submitOpen('buy')}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer">
                    <TrendingUp className="h-4 w-4" /> خرید
                  </button>
                  <button disabled={busy} onClick={() => submitOpen('sell')}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-red-500 hover:bg-red-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer">
                    <TrendingDown className="h-4 w-4" /> فروش
                  </button>
                </div>

                {state.mode === 'coach' && !stopLoss && (
                  <p className="text-[10px] text-amber-300 leading-relaxed flex items-start gap-1">
                    <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                    بدون حد ضرر وارد می‌شوی. این در نمره‌ی انضباط ریسکت اثر می‌گذارد.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-4 space-y-2">
            <p className="text-[11px] text-gray-400">زمان را جلو ببر</p>
            <div className="grid grid-cols-3 gap-2">
              {[1, 5, 10].map((by) => (
                <button key={by} disabled={busy} onClick={() => onAdvance(by)}
                  className="py-2.5 rounded-xl border border-[#2a2e39] bg-[#131722] text-[12px] font-mono font-bold text-gray-200 hover:text-white hover:border-amber-500/40 disabled:opacity-30 transition-colors cursor-pointer">
                  +{num(by)}
                </button>
              ))}
            </div>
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

function ResultView({ result, onExit, fromLesson }: { result: any; onExit: () => void; fromLesson: string | null }) {
  const b = result.breakdown ?? {};
  const passThreshold = result.passThreshold;
  const good = result.score >= passThreshold;

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <Stepper current={3} />
      <div className={`rounded-2xl border p-6 text-center ${
        good ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'
      }`}>
        <p className={`text-4xl font-black font-mono ${good ? 'text-emerald-400' : 'text-amber-400'}`}>
          {num(result.score)}
        </p>
        <p className="text-[12px] text-gray-300 mt-2">
          سود و زیان این سناریو: <span className="font-mono">{num(result.pnl ?? 0)}</span>
        </p>
        <p className="text-[11px] text-gray-400 mt-1">حد قبولی این درس: {num(passThreshold)}</p>
        {result.scenario?.testedBehavior && (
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
    </div>
  );
}

// ══════════════════════════════════════════════
// اجزای کوچک
// ══════════════════════════════════════════════

function Stepper({ current }: { current: number }) {
  const steps = ['مشاهده بازار', 'ثبت برنامه', 'میدان تصمیم', 'نتیجه'];
  return <ol className="grid grid-cols-4 gap-1" aria-label="مراحل سناریو">
    {steps.map((label, i) => <li key={label} className={`rounded-lg px-1 py-2 text-center text-[10px] sm:text-xs border ${i <= current ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-[#2a2e39] text-gray-500'}`}>
      <span className="font-mono">{num(i + 1)}</span><span className="block mt-1 leading-5">{label}</span>
    </li>)}
  </ol>;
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
