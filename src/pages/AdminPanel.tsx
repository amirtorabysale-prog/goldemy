/**
 * Goldemy — پنل ادمین
 *
 * در فایل جدا نگه داشته شده چون App.tsx از قبل بزرگ است و این بخش هیچ حالت
 * مشترکی با بقیه‌ی سایت ندارد جز توکن.
 *
 * ⚠️ این صفحه هیچ تصمیم امنیتی‌ای نمی‌گیرد. پنهان کردن منو فقط برای تمیزی است؛
 * مجوز واقعی سمت سرور و روی هر درخواست بررسی می‌شود. اگر کسی مستقیم /admin را
 * باز کند، همه‌ی درخواست‌هایش ۴۰۴ می‌گیرند.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Users, Activity, Shield, Search, RefreshCw, Trash2, ChevronLeft,
  AlertTriangle, CheckCircle2, Wifi, Brain, Clock, X, Megaphone, Eye, EyeOff,
  GraduationCap, Download, Database, Flag, BookOpen, Plus, ChevronDown, PenLine,
  LifeBuoy, Gem, Send, Palette, HeartPulse, Bot, Compass, FileText, Settings,
  ArrowUp, ArrowDown,
  type LucideIcon,
} from 'lucide-react';
import { ScenarioRangeChart } from '../arena/ScenarioRangeChart';
import { ContentManager } from './admin/ContentManager';
import { ReliabilityCenter } from './admin/ReliabilityCenter';
import { MarketingCenter } from './admin/MarketingCenter';
import { HugoTourAnalytics } from './admin/HugoTourAnalytics';
import { AdminAccess, allows, type Scopes, type Section } from './admin/AdminAccess';
import { LessonContentEditor, QuestionBulkImport } from './admin/LessonContentEditor';
import { dateTime, dateTimeFull, num } from '../lib/format';
import { NumberInput } from '../ui/NumberInput';


const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('fa-IR-u-nu-latn', { month: 'short', day: 'numeric' });

const timeLabel = (iso: string) =>
  dateTime(iso);

const reportReasonLabel: Record<string, string> = { ambiguous: 'مبهم', incorrect: 'اشتباه', outdated: 'قدیمی', other: 'سایر' };

type Tab = 'overview' | 'quality' | 'users' | 'announce' | 'support' | 'lessons' | 'studio' | 'content' | 'cms' | 'marketing' | 'hugoTour' | 'health' | 'reliability' | 'audit';

const TABS: { id: Tab; label: string; Icon: LucideIcon }[] = [
  { id: 'overview', label: 'داشبورد', Icon: Activity },
  { id: 'quality', label: 'کیفیت آزمون', Icon: Flag },
  { id: 'users', label: 'کاربران', Icon: Users },
  { id: 'announce', label: 'اعلان سراسری', Icon: Megaphone },
  { id: 'support', label: 'پشتیبانی', Icon: LifeBuoy },
  { id: 'lessons', label: 'درس و آزمون', Icon: BookOpen },
  { id: 'content', label: 'مدیریت داده و سناریو', Icon: GraduationCap },
  { id: 'studio', label: 'ساخت سناریو', Icon: PenLine },
  { id: 'cms', label: 'مدیریت محتوا و ظاهر', Icon: Palette },
  { id: 'marketing', label: 'مرکز بازاریابی هوشمند', Icon: Bot },
  { id: 'hugoTour', label: 'تحلیلِ تورِ هوگو', Icon: Compass },
  { id: 'health', label: 'سلامت سامانه', Icon: Wifi },
  { id: 'reliability', label: 'سلامت سیستم', Icon: HeartPulse },
  { id: 'audit', label: 'سیاهه', Icon: Shield },
];

export function AdminPanel({ token, onExit }: { token: string; onExit: () => void }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [studioScenarioId, setStudioScenarioId] = useState<string | null>(null);
  const [openReports, setOpenReports] = useState<number | null>(null);

  const api = useCallback(async (path: string, init?: RequestInit) => {
    const res = await fetch(`/api/admin${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init?.headers || {}) },
    });
    // 🐛 پیش‌تر هر پاسخِ بدونِ فیلد error فقط «خطا در ارتباط با سرور» می‌شد و
    // هیچ سرنخی نمی‌داد. کد وضعیت حداقل می‌گوید مشکل از کجاست.
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error: any = new Error(data.error || `پاسخ نامنتظره از سرور (کد ${res.status}).`);
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  }, [token]);

  const reloadOpenReports = useCallback(() => {
    api('/support/open-count').then((d) => setOpenReports(d.count)).catch(() => {});
  }, [api]);

  // ⚠️ فقط یک‌بار در بازشدنِ پنل، نه با هر تعویض تب — تا نشانِ روی تب همیشه
  // به‌اندازه‌ی کافی تازه باشد بدون اینکه هر کلیک یک درخواست اضافه بزند.
  useEffect(() => { reloadOpenReports(); }, [reloadOpenReports]);

  /**
   * ── دسترسی بخش‌به‌بخش ──
   *
   * ⚠️ فهرستِ بخش‌ها و نگاشتِ تب→بخش از سرور می‌آید، نه از این فایل. اگر کپی
   * می‌شد، اولین بخشی که سمت سرور اضافه یا جابه‌جا می‌شد این‌جا از قلم می‌افتاد
   * و تبی برای همیشه پنهان می‌ماند بدون اینکه کسی بفهمد چرا.
   */
  const [me, setMe] = useState<{ scopes: Scopes; bootstrap: boolean } | null>(null);
  const [sections, setSections] = useState<Section[]>([]);

  useEffect(() => {
    let cancelled = false;
    api('/me').then((d) => {
      if (cancelled) return;
      setMe({ scopes: (d?.admin?.scopes ?? {}) as Scopes, bootstrap: Boolean(d?.admin?.bootstrap) });
      setSections(Array.isArray(d?.sections) ? d.sections : []);
    }).catch(() => {
      // ⚠️ خطا یعنی «هیچ دسترسی‌ای»، نه «همه‌ی دسترسی‌ها». اگر برعکس بود، یک
      // قطعیِ لحظه‌ایِ شبکه همه‌ی تب‌ها را به همه نشان می‌داد.
      if (!cancelled) setMe({ scopes: {}, bootstrap: false });
    });
    return () => { cancelled = true; };
  }, [api]);

  const tabSection = useMemo(
    () => Object.fromEntries(sections.flatMap((s) => (s.tabs ?? [s.id]).map((t) => [t, s.id]))) as Record<string, string>,
    [sections],
  );

  const visibleTabs = useMemo(() => {
    if (!me) return [];
    if (me.bootstrap) return TABS;
    return TABS.filter((t) => allows(me.scopes, tabSection[t.id] ?? null, 'view'));
  }, [me, tabSection]);

  // تبِ فعلی اگر دیگر مجاز نیست، به اولین تبِ مجاز می‌رود — نه اینکه صفحه‌ای
  // بماند که همه‌ی درخواست‌هایش ۴۰۳ می‌گیرند.
  useEffect(() => {
    if (visibleTabs.length && !visibleTabs.some((t) => t.id === tab)) setTab(visibleTabs[0].id);
  }, [visibleTabs, tab]);

  return (
    <div className="min-h-screen bg-[#131722] text-white" dir="rtl">
      <header className="border-b border-[#2a2e39] bg-[#1e222d] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-amber-400" />
          <span className="text-[13px] font-black">پنل مدیریت گلدمی</span>
        </div>
        <button onClick={onExit} className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-white transition-colors cursor-pointer">
          <ChevronLeft className="h-3.5 w-3.5" /> بازگشت به سایت
        </button>
      </header>

      <nav className="border-b border-[#2a2e39] bg-[#1e222d]/60 px-2 flex overflow-x-auto">
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setSelectedUser(null); if (t.id === 'studio') setStudioScenarioId(null); }}
            className={`flex items-center gap-1.5 px-4 py-3 text-[11px] font-bold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              tab === t.id ? 'text-amber-400 border-amber-400' : 'text-gray-400 border-transparent hover:text-white'
            }`}
          >
            <t.Icon className="h-3.5 w-3.5" /> {t.label}
            {t.id === 'support' && Boolean(openReports) && (
              <span className="min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center">{openReports}</span>
            )}
          </button>
        ))}
      </nav>

      <main className="p-4 max-w-6xl mx-auto">
        {/* me هنوز نیامده: نه تب، نه محتوا — وگرنه یک لحظه همه‌ی تب‌ها دیده
            می‌شوند و بعد ناپدید، که شبیهِ خرابی است. */}
        {!me && <p className="py-16 text-center text-[12px] text-gray-400">در حال خواندن دسترسی‌ها…</p>}

        {me && visibleTabs.length === 0 && (
          <div className="mx-auto max-w-md py-16 text-center">
            <p className="text-[13px] font-bold text-white">هنوز به هیچ بخشی دسترسی نداری.</p>
            <p className="mt-2 text-[12px] leading-7 text-gray-400">
              حسابت ادمین هست، ولی مدیر ارشد هنوز مشخص نکرده کدام بخش‌ها را ببینی.
              از او بخواه از تبِ «کاربران» دسترسی‌هایت را بدهد.
            </p>
          </div>
        )}

        {me && visibleTabs.length > 0 && <>
        {tab === 'overview' && <Overview api={api} />}
        {tab === 'quality' && <QuestionQuality api={api} />}
        {tab === 'users' && (selectedUser
          ? <UserDetail api={api} id={selectedUser} onBack={() => setSelectedUser(null)} />
          : <div className="space-y-4">
              {/* فقط ارشد — سرور هم مستقل بررسی می‌کند (SUPER_ONLY) */}
              {me.bootstrap && <AdminAccess api={api} />}
              <UserList api={api} onOpen={setSelectedUser} />
            </div>)}
        {tab === 'announce' && <Announcements api={api} />}
        {tab === 'support' && <SupportReports api={api} onChange={reloadOpenReports} />}
        {tab === 'lessons' && <Lessons api={api} />}
        {tab === 'content' && <Content
          api={api}
          onOpenStudio={() => { setStudioScenarioId(null); setTab('studio'); }}
          onEditScenario={(id) => { setStudioScenarioId(id); setTab('studio'); }}
        />}
        {tab === 'studio' && <ScenarioStudio
          api={api}
          scenarioId={studioScenarioId}
          onNew={() => setStudioScenarioId(null)}
        />}
        {tab === 'cms' && <ContentManager api={api} />}
        {tab === 'marketing' && <MarketingCenter api={api} />}
        {tab === 'health' && <Health api={api} />}
        {tab === 'hugoTour' && <HugoTourAnalytics api={api} />}
        {tab === 'reliability' && <ReliabilityCenter api={api} />}
        {tab === 'audit' && <AuditLog api={api} />}
        </>}
      </main>
    </div>
  );
}

function QuestionQuality({ api }: { api: Api }) {
  const [page, setPage] = useState(1); const [status, setStatus] = useState(''); const [tick, setTick] = useState(0);
  const [versions, setVersions] = useState<any[] | null>(null);
  const resource = useResource<any>(api, `/questions/quality?page=${page}&status=${encodeURIComponent(status)}`, [page, status, tick]);
  const rows = resource.data?.questions ?? [];
  return <div className="space-y-3"><Panel title="داشبورد کیفیت آزمون" action={<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-1 text-xs"><option value="">همه</option><option value="published">فعال</option><option value="archived">غیرفعال</option></select>}>
    {!resource.data ? <Loading loading={resource.loading} error={resource.error} /> : <div className="space-y-2">{rows.map((q: any) => <article key={q.id} className={`rounded-xl border p-3 ${q.metrics.ambiguity ? 'border-amber-500/50 bg-amber-500/5' : 'border-[#2a2e39] bg-[#131722]'}`}>
      <div className="flex items-start gap-2"><p className="flex-1 text-xs leading-6">{q.question}</p>{q.metrics.ambiguity && <span className="text-[10px] text-amber-300">مشکوک به ابهام</span>}</div>
      <p className="text-[10px] text-gray-500">{q.lessonTitles?.length ? q.lessonTitles.join('، ') : 'به هیچ درسی وصل نیست'} · v{q.version} · {q.status}</p>
      <div className="mt-2 grid grid-cols-2 sm:grid-cols-6 gap-1 text-center">{[
        ['نمایش', num(q.metrics.impressions)], ['صحیح', q.metrics.correctRate == null ? '—' : `${num(q.metrics.correctRate, 1)}٪`], ['رهاکردن', `${num(q.metrics.abandonRate, 1)}٪`],
        ['زمان میانگین', q.metrics.averageResponseMs == null ? '—' : `${num(q.metrics.averageResponseMs / 1000, 1)} ث`], ['دشواری واقعی', q.metrics.actualDifficulty == null ? '—' : `${num(q.metrics.actualDifficulty, 1)}٪`], ['گزارش', num(q.metrics.reports)],
      ].map(([label, value]) => <div key={label} className="rounded-lg bg-black/20 p-2"><div className="text-[9px] text-gray-500">{label}</div><div className="mt-1 text-xs font-bold">{value}</div></div>)}</div>
      <div className="mt-2 flex gap-3 text-[10px]"><button onClick={async () => { const d = await api(`/questions/${q.id}/versions`); setVersions(d.versions); }} className="text-sky-300">تاریخچه نسخه‌ها</button>{q.status !== 'archived' && <button onClick={async () => { await api(`/questions/${q.id}/disable`, { method: 'POST' }); setTick((n) => n + 1); }} className="text-red-300">غیرفعال‌کردن سریع</button>}</div>
      {q.reports?.length > 0 && <details className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-2 text-[11px]"><summary className="cursor-pointer text-amber-300">مشاهده دلیل و توضیحات {num(q.reports.length)} گزارش</summary><div className="mt-2 space-y-2">{q.reports.map((report: any) => <div key={report.id} className="border-t border-white/5 pt-2"><span className="font-bold">{reportReasonLabel[report.reason] ?? report.reason}</span><span className="mr-2 text-gray-500">{timeLabel(report.createdAt)}</span><p className="mt-1 text-gray-300">{report.detail || 'بدون توضیح'}</p></div>)}</div></details>}
    </article>)}</div>}
    {resource.data && <div className="flex justify-between"><button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>قبلی</button><span className="text-xs text-gray-500">صفحه {num(page)}</span><button disabled={page * resource.data.pageSize >= resource.data.total} onClick={() => setPage((p) => p + 1)}>بعدی</button></div>}
  </Panel>{versions && <Panel title="تاریخچه نسخه‌ها" action={<button onClick={() => setVersions(null)}><X className="h-4 w-4" /></button>}>{versions.length ? versions.map((v) => <div key={v.id} className="rounded-lg border border-[#2a2e39] p-3 text-xs"><b>نسخه {num(v.version)}</b><span className="mr-2 text-gray-500">{timeLabel(v.createdAt)} · {v.changedBy}</span><p className="mt-1 text-gray-300">{v.snapshot.question}</p></div>) : <p className="text-xs text-gray-500">نسخه قبلی ثبت نشده است.</p>}</Panel>}</div>;
}

type Api = (path: string, init?: RequestInit) => Promise<any>;

/** بارگذاری با حالت خطا — هر بخش پنل خودش مسئول خطای خودش است. */
function useResource<T>(api: Api, path: string, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try { setData(await api(path)); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, [api, path]);

  useEffect(() => { reload(); }, [reload, ...deps]);
  return { data, error, loading, reload };
}

function Panel({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[12px] font-black text-gray-100">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/**
 * mono فقط برای عدد است. فونت مونواسپیس روی متن فارسی حرف‌ها را از هم باز می‌کند
 * و کلمه را تقریباً ناخوانا می‌کند — «کاربر» شبیه «ک ا ر ب ر» می‌شود.
 */
function Stat({ label, value, hint, tone = 'text-white', mono = true }: {
  label: string; value: string; hint?: string; tone?: string; mono?: boolean;
}) {
  return (
    <div className="bg-[#131722] border border-[#2a2e39]/60 rounded-xl p-3">
      <p className={`${mono ? 'font-mono' : ''} font-black text-lg ${tone} truncate`}>{value}</p>
      <p className="text-[11px] text-gray-400 mt-0.5">{label}</p>
      {hint && <p className="text-[10px] text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

/**
 * یک میله‌ی نمودار.
 *
 * روزی که واقعاً یک ثبت‌نام داشته هیچ‌وقت صفر دیده نمی‌شود: کف ۴ درصدی می‌گیرد.
 * فرقِ «یک نفر» با «هیچ‌کس» مهم‌ترین تفاوتِ این نمودار است.
 */
function Bar({ value, max, className }: { value: number; max: number; className: string }) {
  const pct = value === 0 ? 0 : Math.max(4, (value / max) * 100);
  return (
    <motion.div
      className={`w-full rounded-t ${className}`}
      initial={{ height: 0 }}
      animate={{ height: `${pct}%` }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    />
  );
}

function Loading({ error, loading }: { error: string | null; loading: boolean }) {
  if (error) return <p className="text-[11px] text-red-400 py-6 text-center">{error}</p>;
  if (loading) return <p className="text-[11px] text-gray-400 py-6 text-center">در حال بارگذاری…</p>;
  return null;
}

// ══════════════════════════════════════════════
// داشبورد
// ══════════════════════════════════════════════

function Overview({ api }: { api: Api }) {
  const { data, error, loading } = useResource<any>(api, '/overview');
  if (!data) return <Loading error={error} loading={loading} />;

  const { overview: o, series } = data;
  const maxSignups = Math.max(1, ...series.map((d: any) => d.signups));
  const maxTrades = Math.max(1, ...series.map((d: any) => d.trades));

  return (
    <div className="space-y-4">
      {/* نگه‌داشت اول می‌آید چون تنها عددی است که می‌گوید محصول کار می‌کند؛
          بقیه‌ی آمارها حجم را نشان می‌دهند نه ارزش. */}
      <div className="rounded-xl border border-amber-500/30 bg-gradient-to-l from-amber-500/10 to-transparent p-4">
        <p className="text-[11px] text-amber-400 font-bold mb-1">نگه‌داشت کاربران تازه</p>
        {o.retention.rate === null ? (
          <p className="text-[12px] text-gray-300">هنوز کاربری که هفته‌ی پیش ثبت‌نام کرده باشد وجود ندارد.</p>
        ) : (
          <>
            <p className="text-2xl font-black font-mono text-white">{num(o.retention.rate)}٪</p>
            <p className="text-[11px] text-gray-300 mt-1">
              از {num(o.retention.cohort)} کاربری که هفته‌ی پیش ثبت‌نام کردند، {num(o.retention.retained)} نفر این هفته هم معامله کرده‌اند.
            </p>
          </>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="کل کاربران" value={num(o.users.total)} hint={`${num(o.users.today)} امروز · ${num(o.users.week)} این هفته`} />
        <Stat label="فعال امروز" value={num(o.activity.dau)} hint={`${num(o.activity.wau)} این هفته · ${num(o.activity.mau)} این ماه`} tone="text-emerald-400" />
        <Stat label="معامله‌ی امروز" value={num(o.trades.today)} hint={`${num(o.trades.total)} کل · ${num(o.trades.open)} باز`} />
        <Stat label="تحلیل AI امروز" value={num(o.ai.today)} hint={`${num(o.ai.uniqueUsersToday)} کاربر · ${num(o.ai.total)} کل`} tone="text-purple-300" />
      </div>

      <Panel title="14 روز گذشته">
        {/* ⚠️ items-stretch لازم است: با items-end هر ستون به اندازه‌ی محتوایش جمع
            می‌شود و ارتفاعِ درصدیِ میله‌ها روی یک جعبه‌ی صفرپیکسلی حساب می‌شود —
            یعنی نمودار کاملاً خالی دیده می‌شود. */}
        {/* خط کف: روز بی‌داده باید «صفر» خوانده شود، نه «داده نداریم». */}
        <div className="flex items-stretch gap-1 h-32 border-b border-[#2a2e39]">
          {series.map((d: any) => (
            <div key={d.date} className="flex-1 flex items-end justify-center gap-[2px]" title={`${d.date} — ${d.signups} ثبت‌نام، ${d.trades} معامله`}>
              <Bar value={d.signups} max={maxSignups} className="bg-amber-500/80" />
              <Bar value={d.trades} max={maxTrades} className="bg-emerald-500/70" />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-gray-400">
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />ثبت‌نام</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />معامله</span>
          </span>
          <span className="font-mono text-gray-400">{series[0]?.date} … {series[series.length - 1]?.date}</span>
        </div>
      </Panel>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="معامله‌ی اهرمی" value={num(o.trades.leveraged)} tone="text-violet-300" />
        <Stat label="با حد ضرر" value={`${Math.round((o.trades.withStop / Math.max(1, o.trades.total)) * 100)}٪`} tone="text-emerald-400" />
        <Stat label="کاربر تأییدشده" value={num(o.users.verified)} />
        <Stat label="ادمین" value={num(o.users.admins)} tone="text-amber-400" />
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// کاربران
// ══════════════════════════════════════════════

function UserList({ api, onOpen }: { api: Api; onOpen: (id: string) => void }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [term, setTerm] = useState('');
  const path = useMemo(() => `/users?page=${page}&q=${encodeURIComponent(term)}`, [page, term]);
  const { data, error, loading } = useResource<any>(api, path);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); setTerm(q.trim()); }}
        className="flex gap-2"
      >
        <div className="flex-1 flex items-center gap-2 bg-[#1e222d] border border-[#2a2e39] rounded-xl px-3 py-2.5 focus-within:border-amber-500/50 transition-colors">
          <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو با شماره یا نام"
            className="flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-gray-500" />
        </div>
        <button type="submit" className="px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-900 text-[11px] font-black transition-colors cursor-pointer">جستجو</button>
      </form>

      {!data ? <Loading error={error} loading={loading} /> : (
        <>
          <p className="text-[11px] text-gray-400">{num(data.total)} کاربر</p>
          <div className="space-y-2">
            {data.users.map((u: any) => (
              <button key={u.id} onClick={() => onOpen(u.id)}
                className="w-full text-right bg-[#1e222d] border border-[#2a2e39] hover:border-amber-500/40 rounded-xl p-3 transition-colors cursor-pointer">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[12px] text-white">{u.phone}</span>
                    {u.role === 'admin' && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 shrink-0">ادمین</span>}
                    {u.plan && u.plan !== 'free' && (!u.planExpiresAt || new Date(u.planExpiresAt) > new Date()) && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-500/15 text-sky-300 shrink-0">{PLAN_LABEL[u.plan] ?? u.plan}</span>
                    )}
                    {u.displayName && <span className="text-[11px] text-gray-400 truncate">{u.displayName}</span>}
                  </div>
                  <span className="text-[10px] text-gray-400 shrink-0">{dateLabel(u.createdAt)}</span>
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-[10px] text-gray-400">
                  <span>{num(u._count.trades)} معامله</span>
                  <span>{num(u._count.tradeAnalyses)} تحلیل</span>
                  {u.tradingDNA && <span>انضباط {num(u.tradingDNA.disciplineScore)}</span>}
                </div>
              </button>
            ))}
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg bg-[#1e222d] border border-[#2a2e39] text-[11px] text-gray-300 disabled:opacity-30 cursor-pointer">قبلی</button>
              <span className="text-[11px] text-gray-400 font-mono">{num(page)} / {num(pages)}</span>
              <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg bg-[#1e222d] border border-[#2a2e39] text-[11px] text-gray-300 disabled:opacity-30 cursor-pointer">بعدی</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * کارهای خطرناک تأیید دومرحله‌ای می‌خواهند.
 *
 * ریست و حذف برگشت‌ناپذیرند و یک کلیک اشتباه می‌تواند کل تاریخچه‌ی یک کاربر را
 * ببرد؛ پس عمداً نوشتن شماره‌ی کاربر لازم است، نه فقط یک «مطمئنی؟».
 */
function DangerAction({ label, phone, description, confirmLabel, onConfirm, Icon }: {
  label: string; phone: string; description: string; confirmLabel: string;
  onConfirm: () => Promise<void>; Icon: LucideIcon;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/30 bg-red-500/5 text-red-400 hover:bg-red-500/15 text-[11px] font-bold transition-colors cursor-pointer">
        <Icon className="h-3.5 w-3.5" /> {label}
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-red-500/40 bg-red-500/5 p-3 space-y-2.5">
      <div className="flex items-center gap-2 text-red-400">
        <AlertTriangle className="h-3.5 w-3.5" />
        <p className="text-[11px] font-black">{label}</p>
      </div>
      <p className="text-[11px] text-gray-300 leading-relaxed">{description}</p>
      <p className="text-[11px] text-gray-400">برای تأیید، شماره‌ی کاربر را بنویس: <span className="font-mono text-gray-200">{phone}</span></p>
      <input value={typed} onChange={(e) => setTyped(e.target.value)} dir="ltr"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] font-mono text-white outline-none focus:border-red-500/50" />
      <div className="flex gap-2">
        <button onClick={() => { setOpen(false); setTyped(''); }}
          className="flex-[2] py-2 rounded-lg bg-[#131722] border border-[#2a2e39] text-gray-300 text-[11px] font-bold cursor-pointer">انصراف</button>
        <button
          disabled={typed.trim() !== phone || busy}
          onClick={async () => { setBusy(true); try { await onConfirm(); setOpen(false); setTyped(''); } finally { setBusy(false); } }}
          className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-400 disabled:opacity-30 text-white text-[11px] font-black transition-colors cursor-pointer whitespace-nowrap"
        >{busy ? '…' : confirmLabel}</button>
      </div>
    </div>
  );
}

const PLAN_LABEL: Record<string, string> = { free: 'رایگان', silver: 'نقره‌ای', gold: 'طلایی' };

/**
 * فعال‌سازی دستیِ پلن — تنها راهِ خرید اشتراک تا وقتی درگاه پرداختی وصل نشده.
 * ادمین صرف‌نظر از این فیلد همیشه سقفِ همه‌ی پلن‌ها را دارد (server/services/plans.js)،
 * پس این فرم روی خودِ ادمین بی‌اثر است — دقیقاً برای همین طراحی شده.
 */
function PlanEditor({ user, act }: { user: any; act: (path: string, init: RequestInit, ok: string) => Promise<void> }) {
  const [plan, setPlan] = useState(user.plan ?? 'free');
  const [expiresAt, setExpiresAt] = useState(user.planExpiresAt ? new Date(user.planExpiresAt).toISOString().slice(0, 10) : '');
  const [busy, setBusy] = useState(false);

  const active = user.plan && user.plan !== 'free' && (!user.planExpiresAt || new Date(user.planExpiresAt) > new Date());

  const submit = async () => {
    setBusy(true);
    try {
      await act('/users/' + user.id + '/plan', {
        method: 'POST',
        body: JSON.stringify({ plan, expiresAt: expiresAt || null }),
      }, `پلن به «${PLAN_LABEL[plan]}» تغییر کرد.`);
    } finally { setBusy(false); }
  };

  return (
    <Panel title="اشتراک">
      <div className="flex items-center gap-2">
        <Gem className="h-3.5 w-3.5 text-amber-400" />
        <p className="text-[11px] text-gray-300">
          پلن فعلی: <span className={`font-bold ${active ? 'text-amber-400' : 'text-gray-400'}`}>{PLAN_LABEL[user.plan] ?? 'رایگان'}</span>
          {active && user.planExpiresAt && <span className="text-gray-500"> — تا {dateLabel(user.planExpiresAt)}</span>}
          {active && !user.planExpiresAt && <span className="text-gray-500"> — همیشگی</span>}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2 mt-2">
        <label className="space-y-1">
          <span className="text-[10px] text-gray-400 block">پلن تازه</span>
          <select value={plan} onChange={(e) => setPlan(e.target.value)}
            className="bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-xs">
            {Object.entries(PLAN_LABEL).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[10px] text-gray-400 block">انقضا (خالی = همیشگی)</span>
          <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} dir="ltr"
            className="bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-xs text-white" />
        </label>
        <button disabled={busy} onClick={submit}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 text-[11px] font-black transition-colors cursor-pointer">
          <Send className="h-3.5 w-3.5" /> ثبت پلن
        </button>
      </div>
    </Panel>
  );
}

function UserDetail({ api, id, onBack }: { api: Api; id: string; onBack: () => void }) {
  const { data, error, loading, reload } = useResource<any>(api, `/users/${id}`);
  const [message, setMessage] = useState<string | null>(null);

  const act = async (path: string, init: RequestInit, ok: string) => {
    try {
      await api(path, init);
      setMessage(ok);
      await reload();
    } catch (e: any) { setMessage(e.message); }
  };

  if (!data) return <Loading error={error} loading={loading} />;
  const { user, portfolio, trades, plans, commitment, patterns, analysesCount } = data;

  return (
    <div className="space-y-3">
      <button onClick={onBack} className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-white transition-colors cursor-pointer">
        <ChevronLeft className="h-3.5 w-3.5" /> فهرست کاربران
      </button>

      {message && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2">
          <p className="text-[11px] text-amber-200">{message}</p>
          <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <Panel title="مشخصات">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="شماره" value={user.phone} />
          <Stat label="نقش" mono={false} value={user.role === 'admin' ? 'ادمین' : 'کاربر'} tone={user.role === 'admin' ? 'text-amber-400' : 'text-white'} />
          <Stat label="عضویت" mono={false} value={dateLabel(user.createdAt)} />
          <Stat label="تحلیل AI" value={num(analysesCount)} tone="text-purple-300" />
        </div>
      </Panel>

      <PlanEditor user={user} act={act} />

      <Panel title="پرتفو">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="موجودی ریالی" value={num(portfolio.rialBalance)} />
          <Stat label="موجودی طلا (گرم)" value={num(portfolio.goldBalance, 2)} />
          <Stat label="وجه تضمین قفل‌شده" value={num(portfolio.blockedMargin)} tone="text-violet-300" />
          <Stat label="پوزیشن باز" value={num(portfolio.openPositions)} />
        </div>
      </Panel>

      {commitment?.evaluation && (
        <Panel title="تعهد فعال">
          <p className="text-[12px] text-gray-100 font-bold">{commitment.rule}</p>
          <p className={`text-[11px] ${commitment.evaluation.status === 'broken' ? 'text-red-400' : commitment.evaluation.status === 'kept' ? 'text-emerald-400' : 'text-amber-400'}`}>
            {commitment.evaluation.detail}
          </p>
        </Panel>
      )}

      {patterns?.ready && patterns.patterns.length > 0 && (
        <Panel title="الگوهای رفتاری">
          {patterns.patterns.map((p: any) => (
            <p key={p.id} className="text-[11px] text-gray-300 leading-relaxed">
              <span className="text-gray-100 font-bold">{p.title}:</span> {p.detail}
            </p>
          ))}
        </Panel>
      )}

      <Panel title="پیمان‌های اخیر">
        {plans.length === 0 ? <p className="text-[11px] text-gray-400">پیمانی ثبت نشده.</p> : (
          <div className="space-y-1.5">
            {plans.map((p: any) => (
              <div key={p.id} className="flex items-center justify-between text-[11px]">
                <span className="text-gray-400 font-mono">{p.date}</span>
                <span className="text-gray-300">{p.bias} · سقف {num(p.maxLoss)} · {num(p.maxTrades)} ورود</span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="معاملات اخیر" action={trades.length > 0 ? <span className="text-[10px] text-gray-400 font-mono">{num(trades.length)}</span> : undefined}>
        {trades.length === 0 ? <p className="text-[11px] text-gray-400">معامله‌ای ثبت نشده.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-[11px] min-w-[420px]">
              <thead className="text-gray-400"><tr className="border-b border-[#2a2e39]">
                <th className="pb-2 font-medium">نوع</th><th className="pb-2 font-medium">حجم</th>
                <th className="pb-2 font-medium">ورود</th><th className="pb-2 font-medium">سود/زیان</th>
                <th className="pb-2 font-medium">وضعیت</th>
              </tr></thead>
              <tbody>
                {trades.slice(0, 20).map((t: any) => (
                  <tr key={t.id} className="border-b border-[#2a2e39]/30">
                    <td className="py-2 text-gray-300">{t.type === 'BUY' ? 'خرید' : 'فروش'}{(t.leverage ?? 1) > 1 && <span className="text-violet-300"> ×{t.leverage}</span>}</td>
                    <td className="py-2 font-mono text-gray-300">{t.goldAmount}</td>
                    <td className="py-2 font-mono text-gray-300">{num(t.entryPrice)}</td>
                    <td className={`py-2 font-mono font-bold ${(t.pnl || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{t.pnl === null ? '—' : num(t.pnl)}</td>
                    <td className="py-2 text-gray-400">{t.status === 'open' ? 'باز' : 'بسته'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="عملیات">
        {user.bootstrap && (
          <p className="text-[11px] text-amber-200/90 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3 py-2 leading-relaxed">
            این شماره در متغیر محیطی ADMIN_PHONES تعریف شده. نقش و حذفش از اینجا ممکن نیست — فقط با
            ویرایش همان متغیر در تنظیمات سرور. این عمدی است: یک کلیک اشتباه نباید بتواند آخرین ادمین
            سامانه را از بین ببرد.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {!user.bootstrap && (
            <button
              onClick={() => act(`/users/${id}/role`, { method: 'POST', body: JSON.stringify({ role: user.role === 'admin' ? 'user' : 'admin' }) },
                user.role === 'admin' ? 'دسترسی ادمین گرفته شد.' : 'دسترسی ادمین داده شد.')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-500/30 bg-amber-500/5 text-amber-400 hover:bg-amber-500/15 text-[11px] font-bold transition-colors cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5" /> {user.role === 'admin' ? 'گرفتن دسترسی ادمین' : 'دادن دسترسی ادمین'}
            </button>
          )}

          <DangerAction
            label="ریست حساب" Icon={RefreshCw} phone={user.phone} confirmLabel="ریست کن"
            description="همه‌ی معاملات، پیمان‌ها، تعهدها، تحلیل‌ها و پروفایل رفتاری این کاربر پاک می‌شود و موجودی به حالت اول برمی‌گردد. خودِ حساب باقی می‌ماند."
            onConfirm={() => act(`/users/${id}/reset`, { method: 'POST' }, 'حساب کاربر ریست شد.')}
          />

          {!user.bootstrap && (
            <DangerAction
              label="حذف کاربر" Icon={Trash2} phone={user.phone} confirmLabel="حذف کن"
              description="کل حساب و همه‌ی داده‌هایش برای همیشه پاک می‌شود. این کار برگشت‌پذیر نیست."
              onConfirm={async () => { await act(`/users/${id}`, { method: 'DELETE' }, 'کاربر حذف شد.'); onBack(); }}
            />
          )}
        </div>
      </Panel>
    </div>
  );
}

// ══════════════════════════════════════════════
// اعلان سراسری
// ══════════════════════════════════════════════

const TONES: { id: string; label: string; ring: string; dot: string }[] = [
  { id: 'info', label: 'خبر', ring: 'border-sky-500/50 bg-sky-500/10 text-sky-300', dot: 'bg-sky-400' },
  { id: 'warning', label: 'هشدار', ring: 'border-amber-500/50 bg-amber-500/10 text-amber-300', dot: 'bg-amber-400' },
  { id: 'success', label: 'قابلیت تازه', ring: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300', dot: 'bg-emerald-400' },
];

const TITLE_MAX = 80;
const BODY_MAX = 400;

function Announcements({ api }: { api: Api }) {
  const { data, error, loading, reload } = useResource<any>(api, '/announcements');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tone, setTone] = useState('info');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const act = async (fn: () => Promise<any>) => {
    setBusy(true);
    try { await fn(); await reload(); }
    catch (e: any) { setMessage(e.message); }
    finally { setBusy(false); }
  };

  const publish = () => act(async () => {
    await api('/announcements', { method: 'POST', body: JSON.stringify({ title: title.trim(), body: body.trim(), tone }) });
    setTitle(''); setBody('');
    setMessage('اعلان منتشر شد و از همین حالا بالای سایت دیده می‌شود.');
  });

  const activeTone = TONES.find((t) => t.id === tone)!;
  const canPublish = title.trim().length > 0 && body.trim().length > 0 && !busy;

  return (
    <div className="space-y-3">
      <Panel title="اعلان تازه">
        <p className="text-[11px] text-gray-400 leading-relaxed">
          این نوار بالای سایت به همه‌ی کاربران نشان داده می‌شود. هر بار فقط یک اعلان فعال است؛
          با انتشار اعلان تازه، قبلی خودبه‌خود خاموش می‌شود.
        </p>

        <div className="flex gap-2">
          {TONES.map((t) => (
            <button key={t.id} onClick={() => setTone(t.id)}
              className={`flex-1 py-2 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                tone === t.id ? t.ring : 'border-[#2a2e39] bg-[#131722] text-gray-400 hover:text-white'
              }`}>{t.label}</button>
          ))}
        </div>

        <div className="space-y-1">
          <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, TITLE_MAX))} placeholder="عنوان کوتاه"
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />
          <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, BODY_MAX))} rows={3} placeholder="متن اعلان"
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 resize-none placeholder:text-gray-500" />
          {/* dir=ltr لازم است: در RTL شمارنده وارونه خوانده می‌شود («۴۰۰ / ۰»). */}
          <p dir="ltr" className="text-[10px] text-gray-400 text-left font-mono">{num(body.length)} / {num(BODY_MAX)}</p>
        </div>

        {/* پیش‌نمایش دقیقاً همان چیزی است که کاربر می‌بیند — تا اعلان کج‌وکوله منتشر نشود. */}
        {(title.trim() || body.trim()) && (
          <div className={`rounded-xl border px-3 py-2.5 ${activeTone.ring}`}>
            <p className="text-[12px] font-black">{title.trim() || 'عنوان'}</p>
            <p className="text-[11px] opacity-90 leading-relaxed mt-0.5">{body.trim() || 'متن اعلان'}</p>
          </div>
        )}

        <button disabled={!canPublish} onClick={publish}
          className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer">
          {busy ? '…' : 'انتشار برای همه'}
        </button>

        {message && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2">
            <p className="text-[11px] text-amber-200">{message}</p>
            <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
          </div>
        )}
      </Panel>

      <Panel title="اعلان‌های پیشین">
        {!data ? <Loading error={error} loading={loading} /> : data.announcements.length === 0 ? (
          <p className="text-[11px] text-gray-400">هنوز اعلانی منتشر نشده.</p>
        ) : (
          <div className="space-y-2">
            {data.announcements.map((a: any) => {
              const t = TONES.find((x) => x.id === a.tone) ?? TONES[0];
              return (
                <div key={a.id} className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${a.active ? t.dot : 'bg-gray-600'}`} />
                      <span className="text-[12px] font-bold text-gray-100 truncate">{a.title}</span>
                      {a.active && <span className="text-[10px] text-emerald-400 shrink-0">فعال</span>}
                    </div>
                    <span className="text-[10px] text-gray-400 shrink-0">{timeLabel(a.createdAt)}</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed mt-1">{a.body}</p>
                  <div className="flex gap-2 mt-2">
                    <button disabled={busy} onClick={() => act(() => api(`/announcements/${a.id}/toggle`, { method: 'POST' }))}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#2a2e39] text-[10px] text-gray-300 hover:text-white disabled:opacity-40 cursor-pointer">
                      {a.active ? <><EyeOff className="h-3 w-3" /> خاموش کن</> : <><Eye className="h-3 w-3" /> روشن کن</>}
                    </button>
                    <button disabled={busy} onClick={() => act(() => api(`/announcements/${a.id}`, { method: 'DELETE' }))}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/30 text-[10px] text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer">
                      <Trash2 className="h-3 w-3" /> حذف
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}


// ══════════════════════════════════════════════
// 🆘 پشتیبانی
// ══════════════════════════════════════════════

const REPORT_CATEGORY: Record<string, { label: string; className: string }> = {
  bug: { label: 'مشکل', className: 'border-red-500/40 bg-red-500/10 text-red-300' },
  subscription: { label: 'اشتراک', className: 'border-amber-500/40 bg-amber-500/10 text-amber-300' },
  other: { label: 'سایر', className: 'border-sky-500/40 bg-sky-500/10 text-sky-300' },
};

const REPORT_STATUS: Record<string, string> = { open: 'باز', reviewed: 'بررسی‌شده', resolved: 'حل‌شده' };

/**
 * گزارش‌هایی که کاربران از هر صفحه‌ای می‌فرستند (src/shell/SupportWidget.tsx).
 * عکس/فیلم اینجا نیست — اگر کاربر فرستاده باشد، دستی در تلگرام و با همین
 * trackingCode پیدا می‌شود.
 */
function SupportReports({ api, onChange }: { api: Api; onChange: () => void }) {
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const resource = useResource<any>(api, `/support/reports?status=${status}&page=${page}`, [status, page, tick]);
  const rows = resource.data?.reports ?? [];

  const setReportStatus = async (id: string, next: string) => {
    await api(`/support/reports/${id}/status`, { method: 'POST', body: JSON.stringify({ status: next }) });
    setTick((n) => n + 1);
    onChange();
  };

  return (
    <div className="space-y-3">
      <Panel title="گزارش‌های پشتیبانی" action={
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-1 text-xs">
          <option value="open">باز</option>
          <option value="reviewed">بررسی‌شده</option>
          <option value="resolved">حل‌شده</option>
          <option value="">همه</option>
        </select>
      }>
        {!resource.data ? <Loading loading={resource.loading} error={resource.error} /> : rows.length === 0 ? (
          <p className="text-[11px] text-gray-400 py-6 text-center">گزارشی در این وضعیت نیست.</p>
        ) : (
          <div className="space-y-2">
            {rows.map((r: any) => {
              const cat = REPORT_CATEGORY[r.category] ?? REPORT_CATEGORY.other;
              return (
                <div key={r.id} className="rounded-xl border border-[#2a2e39] bg-[#131722] p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${cat.className}`}>{cat.label}</span>
                      <span className="text-[11px] text-gray-300 font-bold truncate">{r.page}</span>
                      <span className="text-[10px] text-gray-500 font-mono" dir="ltr">{r.trackingCode}</span>
                    </div>
                    <span className="text-[10px] text-gray-500 shrink-0">{timeLabel(r.createdAt)}</span>
                  </div>
                  <p className="text-[11px] text-gray-200 leading-relaxed whitespace-pre-line">{r.message}</p>
                  <p className="text-[10px] text-gray-500 font-mono">{r.user?.phone}{r.user?.displayName ? ` · ${r.user.displayName}` : ''}</p>
                  {/* بافتارِ سلامت سیستم — برای وصل‌کردن این گزارش به خطای واقعی در Sentry/لاگ سرور. */}
                  {(r.correlationId || r.appRelease || r.userAgent) && (
                    <div className="text-[10px] text-gray-500 space-y-0.5 border-t border-[#2a2e39]/60 pt-1.5">
                      {r.correlationId && <p dir="ltr" className="font-mono">correlationId: {r.correlationId}</p>}
                      {r.appRelease && <p dir="ltr" className="font-mono">{r.appRelease}</p>}
                      {r.userAgent && <p className="truncate" title={r.userAgent}>{r.userAgent}</p>}
                    </div>
                  )}
                  <div className="flex gap-1.5 flex-wrap">
                    {(['open', 'reviewed', 'resolved'] as const).filter((s) => s !== r.status).map((s) => (
                      <button key={s} onClick={() => setReportStatus(r.id, s)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#2a2e39] text-[10px] text-gray-300 hover:text-white hover:border-amber-500/40 cursor-pointer">
                        علامت‌گذاری «{REPORT_STATUS[s]}»
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {resource.data && resource.data.total > resource.data.pageSize && (
          <div className="flex justify-between pt-1">
            <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="text-[11px] text-gray-400 disabled:opacity-30 cursor-pointer">قبلی</button>
            <span className="text-[11px] text-gray-500">صفحه {num(page)}</span>
            <button disabled={page * resource.data.pageSize >= resource.data.total} onClick={() => setPage((p) => p + 1)} className="text-[11px] text-gray-400 disabled:opacity-30 cursor-pointer">بعدی</button>
          </div>
        )}
      </Panel>
    </div>
  );
}


// ══════════════════════════════════════════════
// 🎓 محتوای آموزشی — دیتاست و سناریو
// ══════════════════════════════════════════════

/** رفتارهایی که سناریو می‌سنجد — باید با TESTED_BEHAVIORS در سرور یکی بماند. */
const BEHAVIORS: { id: string; label: string }[] = [
  { id: 'fomo', label: 'جا ماندن از حرکت (FOMO)' },
  { id: 'revenge', label: 'معامله‌ی انتقامی' },
  { id: 'stop-move', label: 'جابه‌جا کردن حد ضرر' },
  { id: 'early-exit', label: 'خروج زودهنگام' },
  { id: 'overtrading', label: 'بیش‌معامله‌گری' },
  { id: 'breakout', label: 'شکست واقعی یا کاذب' },
  { id: 'pullback', label: 'پولبک به سطح' },
  { id: 'risk-size', label: 'انتخاب حجم زیر فشار' },
  { id: 'stay-out', label: 'تصمیم به معامله نکردن' },
];

/** تاریخ محلی به ثانیه‌ی یونیکس — ورودی datetime-local زمان محلی می‌دهد. */
const toEpoch = (value: string) => (value ? Math.floor(new Date(value).getTime() / 1000) : NaN);
const fromEpoch = (sec: number) => dateTimeFull(sec * 1000);

/**
 * ابزار نوشتن درس و آزمون.
 *
 * ⚠️ این تنها جای سایت است که پاسخ درست را نشان می‌دهد، و پشت requireAdmin
 * است. مسیر کاربر هیچ‌وقت `correct` را نمی‌فرستد.
 */
function Lessons({ api }: { api: Api }) {
  const [tick, setTick] = useState(0);
  const reload = () => setTick((n) => n + 1);
  const courses = useResource<any>(api, '/courses', [tick]);
  const skills = useResource<any>(api, '/skills');
  const datasets = useResource<any>(api, '/datasets', [tick]);
  const [message, setMessage] = useState<string | null>(null);
  const done = (m: string) => { setMessage(m); reload(); };

  const rows = courses.data?.courses ?? [];

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-4">
        <p className="text-[12px] text-sky-200 font-bold mb-1">این‌ها در «مسیر آموزش مهارت» دیده می‌شوند</p>
        <p className="text-[11px] text-gray-300 leading-relaxed">
          درس فقط وقتی به کاربر نشان داده می‌شود که هم خودش منتشر شده باشد و هم دوره‌اش. در متن درس،
          خط خالی پاراگراف‌ها را جدا می‌کند و خطی که با «# » شروع شود سرتیتر می‌شود.
        </p>
      </div>

      {message && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2">
          <p className="text-[11px] text-amber-200">{message}</p>
          <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <CourseForm api={api} onDone={done} />
      <MehdiTestSeed api={api} onDone={done} hasIt={rows.some((c: any) => String(c.slug).startsWith('mehdi-ch'))} />
      <QuestionBank api={api} tick={tick} onDone={done} />

      {!courses.data ? <Loading error={courses.error} loading={courses.loading} /> : rows.length === 0 ? (
        <Panel title="دوره‌ها"><p className="text-[11px] text-gray-400">هنوز دوره‌ای ساخته نشده.</p></Panel>
      ) : rows.map((c: any, i: number) => (
        <CourseBlock key={c.id} course={c} api={api} skills={skills.data?.skills ?? []}
          datasets={datasets.data?.datasets ?? []} blockTypes={skills.data?.blockTypes ?? []} onDone={done}
          prev={rows[i - 1]} next={rows[i + 1]} />
      ))}
    </div>
  );
}

function QuestionBank({ api, tick, onDone }: { api: Api; tick: number; onDone: (m: string) => void }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [topic, setTopic] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSource, setEditSource] = useState('');
  const [editExplanation, setEditExplanation] = useState('');
  const [busy, setBusy] = useState(false);
  const bank = useResource<any>(api, `/questions?q=${encodeURIComponent(query)}&status=${encodeURIComponent(status)}`, [tick, query, status]);
  // ⚠️ فیلترِ موضوع سمتِ کلاینت است چون سرور پارامترش را ندارد. با چند صد سؤال
  // مشکلی نیست؛ اگر بانک بزرگ شد باید به کوئری منتقل شود.
  const allRows = bank.data?.questions ?? [];
  const rows = topic.trim()
    ? allRows.filter((q: any) => String(q.topic ?? '').includes(topic.trim()) || String(q.skill ?? '').includes(topic.trim()))
    : allRows;

  const toggle = (id: string, on: boolean) => setSelected((ids) => (on ? [...ids, id] : ids.filter((x) => x !== id)));
  // ⚠️ هر کارِ گروهی فقط روی انتخاب‌های *دیده‌شده* اجرا می‌شود. فیلترِ موضوع
  // ردیف‌ها را پنهان می‌کند ولی انتخاب را پاک نمی‌کند: «همه» را بزن، فیلتر را
  // عوض کن، «حذف» را بزن — و سؤال‌هایی پاک می‌شدند که دیگر روی صفحه نبودند.
  const visibleIds = new Set(rows.map((q: any) => q.id));
  const picked = selected.filter((id) => visibleIds.has(id));
  const allSelected = rows.length > 0 && rows.every((q: any) => selected.includes(q.id));

  /** آرشیو و حذفِ گروهی — یکی برگشت‌پذیر، یکی نه. */
  const bulk = async (kind: 'archive' | 'delete') => {
    if (!picked.length) return;
    // ⚠️ حذف برگشت ندارد، پس بدونِ تأیید اجرا نمی‌شود — مثلِ بقیه‌ی کارهای
    // برگشت‌ناپذیرِ همین پنل.
    if (kind === 'delete' && !confirm(`${num(picked.length)} سؤال برای همیشه پاک شود؟ این کار برگشت ندارد — اگر فقط می‌خواهی از آزمون بیرون برود، «آرشیو» را بزن.`)) return;
    setBusy(true);
    try {
      if (kind === 'archive') {
        const r = await api('/questions/bulk-archive', { method: 'POST', body: JSON.stringify({ ids: picked }) });
        setSelected([]);
        onDone(`${num(r.archived)} سؤال آرشیو شد — از آزمون کاربر بیرون رفت ولی پاک نشد.`);
        return;
      }
      const r = await api('/questions/bulk-delete', { method: 'POST', body: JSON.stringify({ ids: picked }) });
      const skipped: { id: string; answers: number }[] = r.skipped ?? [];
      if (!skipped.length) {
        setSelected([]);
        onDone(`${num(r.deleted)} سؤال برای همیشه پاک شد.`);
        return;
      }

      // ⚠️ سؤالی که کاربران به آن جواب داده‌اند فقط با تأییدِ دوم و صریح پاک
      // می‌شود: با آن، آمارِ کیفیتش هم برای همیشه می‌رود. نسخه‌ی اول پیام می‌داد
      // «دوباره با تأیید بزن» ولی هیچ دکمه‌ای `force` نمی‌فرستاد و انتخاب هم پاک
      // شده بود — دستوری که اجرا شدنی نبود.
      const answers = skipped.reduce((sum, q) => sum + (q.answers || 0), 0);
      const forceIt = confirm(`${num(r.deleted)} سؤال پاک شد. ${num(skipped.length)} سؤال دیگر ${num(answers)} پاسخ از کاربران دارند و با حذفشان آمارِ کیفیتشان هم می‌رود.\n\nآن‌ها هم پاک شوند؟ (انصراف = انتخاب‌شده می‌مانند تا آرشیوشان کنی)`);
      if (!forceIt) {
        setSelected(skipped.map((q) => q.id));
        onDone(`${num(r.deleted)} سؤال پاک شد. ${num(skipped.length)} سؤالی که کاربران جواب داده‌اند انتخاب‌شده ماندند — می‌توانی آرشیوشان کنی.`);
        return;
      }
      const forced = await api('/questions/bulk-delete', { method: 'POST', body: JSON.stringify({ ids: skipped.map((q) => q.id), force: true }) });
      setSelected([]);
      onDone(`${num(r.deleted + forced.deleted)} سؤال برای همیشه پاک شد.`);
    } catch (e: any) { onDone(e.message); } finally { setBusy(false); }
  };
  const statusLabel: Record<string, string> = {
    draft: 'پیش‌نویس',
    published: 'منتشرشده',
    archived: 'آرشیو',
  };
  const missingFields = (q: any) => [
    !String(q.source || '').trim() ? 'منبع' : null,
    !String(q.explanation || '').trim() ? 'توضیح آموزشی پاسخ' : null,
  ].filter(Boolean) as string[];

  const publishSelected = async () => {
    setBusy(true);
    try {
      const result = await api('/questions/bulk-publish', {
        method: 'POST',
        body: JSON.stringify({ ids: picked }),
      });
      setSelected([]);
      const firstSkipped = result.skipped?.[0];
      onDone(result.updated > 0
        ? `${num(result.updated)} سؤال منتشر شد${result.skipped?.length ? `؛ ${num(result.skipped.length)} سؤال ناقص ماند.` : '.'}`
        : firstSkipped
          ? `هیچ سؤالی منتشر نشد؛ ابتدا ${firstSkipped.missing.join(' و ')} را تکمیل کن.`
          : 'هیچ سؤال قابل انتشاری انتخاب نشده بود.');
    } catch (e: any) {
      onDone(e.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (q: any) => {
    setEditingId(q.id);
    setEditSource(q.source || 'تألیف Goldemy');
    setEditExplanation(q.explanation || '');
  };

  const save = async (q: any, publish: boolean) => {
    setBusy(true);
    try {
      await api(`/questions/${q.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          source: editSource.trim(),
          explanation: editExplanation.trim(),
          status: publish ? 'published' : q.status,
        }),
      });
      setEditingId(null);
      onDone(publish ? 'سؤال ذخیره و منتشر شد؛ اکنون در آزمون کاربر نمایش داده می‌شود.' : 'اطلاعات سؤال ذخیره شد.');
    } catch (e: any) {
      onDone(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="بانک سؤال" action={
      <span className="flex flex-wrap items-center gap-1.5">
        <button disabled={!picked.length || busy} onClick={publishSelected}
          className="rounded-lg border border-emerald-500/30 px-2.5 py-1.5 text-[10px] font-bold text-emerald-300 disabled:opacity-30">
          انتشار ({num(picked.length)})
        </button>
        <button disabled={!picked.length || busy} onClick={() => bulk('archive')}
          className="rounded-lg border border-[#2a2e39] px-2.5 py-1.5 text-[10px] font-bold text-gray-300 disabled:opacity-30">
          آرشیو ({num(picked.length)})
        </button>
        <button disabled={!picked.length || busy} onClick={() => bulk('delete')}
          className="rounded-lg border border-red-500/30 px-2.5 py-1.5 text-[10px] font-bold text-red-300 disabled:opacity-30">
          حذف ({num(picked.length)})
        </button>
      </span>
    }>
      <div className="rounded-lg border border-sky-500/25 bg-sky-500/5 px-3 py-2 text-[10px] leading-relaxed text-sky-200">
        فقط سؤال‌های «منتشرشده» در آزمون کاربر می‌آیند. سؤال پیش‌نویس را از همین‌جا تکمیل و منتشر کن.
      </div>
      <div className="grid sm:grid-cols-3 gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجوی صورت سؤال"
          className="bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white" />
        <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="موضوع یا مهارت"
          className="bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white" />
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-xs text-white">
          <option value="">همه وضعیت‌ها</option>
          <option value="draft">پیش‌نویس</option>
          <option value="published">منتشرشده</option>
          <option value="archived">آرشیو</option>
        </select>
      </div>

      {rows.length > 0 && (
        <label className="flex items-center gap-2 text-[11px] text-gray-300">
          <input type="checkbox" checked={allSelected}
            onChange={(e) => setSelected(e.target.checked ? rows.map((q: any) => q.id) : [])} />
          انتخاب همه‌ی {num(rows.length)} سؤالِ این فهرست
          {picked.length > 0 && <span className="text-gray-500">· {num(picked.length)} انتخاب‌شده</span>}
        </label>
      )}

      {!bank.data ? <Loading error={bank.error} loading={bank.loading} /> : (
        <div className="space-y-2">
          {rows.map((q: any) => {
            const missing = missingFields(q);
            const editing = editingId === q.id;
            return (
              <div key={q.id} className="rounded-lg border border-[#2a2e39] bg-[#131722] p-3 text-xs">
                <div className="flex items-start gap-2">
                  {/* ⚠️ پیش‌تر فقط سؤالِ پیش‌نویس قابلِ انتخاب بود، چون تنها
                      عملیاتِ گروهی «انتشار» بود. حالا آرشیو و حذفِ گروهی هم
                      هست و به هر وضعیتی می‌خورد. */}
                  <input type="checkbox" aria-label="انتخاب این سؤال" checked={selected.includes(q.id)}
                    onChange={(e) => toggle(q.id, e.target.checked)} />
                  <p className="flex-1 text-gray-100 leading-5">{q.question}</p>
                  <span className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] ${
                    q.status === 'published' ? 'border-emerald-500/30 text-emerald-300'
                      : q.status === 'draft' ? 'border-amber-500/30 text-amber-300'
                        : 'border-gray-700 text-gray-500'
                  }`}>{statusLabel[q.status] ?? q.status} · v{q.version}</span>
                </div>
                <p className="mt-1 text-gray-500">
                  {q.lessons?.length ? `${num(q.lessons.length)} درس: ${q.lessons.map((l: any) => l.title).join('، ')}` : 'به هیچ درسی وصل نیست'} · {q.skill ?? 'بدون مهارت'} · {q.topic ?? 'بدون موضوع'} · {q.difficulty}
                </p>

                {q.status === 'draft' && missing.length > 0 && !editing && (
                  <p className="mt-2 rounded-lg bg-amber-500/5 px-2 py-1.5 text-[10px] text-amber-200">
                    برای انتشار ناقص است: {missing.join('، ')}
                  </p>
                )}

                {editing && (
                  <div className="mt-3 space-y-2 rounded-lg border border-sky-500/25 bg-sky-500/5 p-2.5">
                    <input value={editSource} onChange={(e) => setEditSource(e.target.value)}
                      placeholder="منبع — مثلاً تألیف Goldemy"
                      className="w-full rounded-lg border border-[#2a2e39] bg-[#0f131c] px-3 py-2 text-[11px] text-white outline-none" />
                    <textarea value={editExplanation} onChange={(e) => setEditExplanation(e.target.value)}
                      rows={2} placeholder="توضیح آموزشی پاسخ صحیح"
                      className="w-full rounded-lg border border-[#2a2e39] bg-[#0f131c] px-3 py-2 text-[11px] leading-relaxed text-white outline-none" />
                    <div className="flex flex-wrap gap-2">
                      <button disabled={busy} onClick={() => save(q, false)}
                        className="rounded-lg border border-sky-500/30 px-2.5 py-1.5 text-[10px] text-sky-300 disabled:opacity-40">
                        ذخیره پیش‌نویس
                      </button>
                      <button disabled={busy || !editSource.trim() || !editExplanation.trim()} onClick={() => save(q, true)}
                        className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[10px] font-black text-slate-950 disabled:opacity-35">
                        ذخیره و انتشار
                      </button>
                      <button disabled={busy} onClick={() => setEditingId(null)}
                        className="px-2.5 py-1.5 text-[10px] text-gray-400">انصراف</button>
                    </div>
                  </div>
                )}

                {!editing && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button onClick={() => alert(`${q.question}\n\n${q.options.map((o: any) => o.label).join('\n')}\n\nپاسخ: ${q.correct}\n${q.explanation ?? ''}`)}
                      className="text-sky-300">پیش‌نمایش</button>
                    {q.status === 'draft' && (
                      <button onClick={() => {
                        if (missing.length > 0) return startEdit(q);
                        setEditSource(q.source);
                        setEditExplanation(q.explanation);
                        setEditingId(q.id);
                      }} className="font-bold text-emerald-300">
                        {missing.length > 0 ? 'تکمیل و انتشار' : 'بررسی و انتشار'}
                      </button>
                    )}
                    <button onClick={async () => {
                      try { await api(`/questions/${q.id}/copy`, { method: 'POST' }); onDone('کپی پیش‌نویس ساخته شد.'); }
                      catch (e: any) { onDone(e.message); }
                    }} className="text-amber-300">کپی</button>
                    {q.status !== 'archived' && (
                      <button onClick={async () => {
                        try { await api(`/questions/${q.id}`, { method: 'PUT', body: JSON.stringify({ status: 'archived' }) }); onDone('سؤال آرشیو شد.'); }
                        catch (e: any) { onDone(e.message); }
                      }} className="text-gray-300">آرشیو</button>
                    )}
                    {/* ⚠️ حذف برگشت‌ناپذیر است و آمارِ پاسخ‌های کاربران را هم
                        با خودش می‌برد. سرور جلوی سؤالِ جواب‌داده‌شده را
                        می‌گیرد مگر با تأیید دوم. */}
                    <button onClick={async () => {
                      try {
                        const r = await api('/questions/bulk-delete', { method: 'POST', body: JSON.stringify({ ids: [q.id] }) });
                        onDone(r.deleted
                          ? 'سؤال برای همیشه پاک شد.'
                          : 'پاک نشد: کاربران به این سؤال جواب داده‌اند و با حذفش آمارش هم می‌رود. آرشیوش کن.');
                      } catch (e: any) { onDone(e.message); }
                    }} className="text-red-300">حذف</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function CourseForm({ api, onDone }: { api: Api; onDone: (m: string) => void }) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      await api('/courses', { method: 'POST', body: JSON.stringify({ title: title.trim(), slug: slug.trim(), description, published: true }) });
      onDone(`دوره «${title.trim()}» ساخته شد.`);
      setTitle(''); setSlug(''); setDescription('');
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Panel title="دوره‌ی تازه">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان دوره — مثلاً: پایه‌های مدیریت ریسک"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />
      <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="شناسه لاتین — مثلاً: risk-basics" dir="ltr"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] font-mono text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="توضیح کوتاه دوره"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-relaxed" />
      {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}
      <button disabled={!title.trim() || !slug.trim() || busy} onClick={submit}
        className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer">
        <Plus className="h-3.5 w-3.5" /> {busy ? '…' : 'ساخت دوره'}
      </button>
    </Panel>
  );
}

/**
 * دکمه‌ی ساختِ دوره‌ی آزمایشیِ استاد مهدی. هیچ‌چیز منتشر نمی‌شود؛ ادمین بعد از
 * دیدنِ هر فصل، خودش روشنش می‌کند.
 */
function MehdiTestSeed({ api, onDone, hasIt }: { api: Api; onDone: (m: string) => void; hasIt: boolean }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const { summary: s } = await api('/courses/seed-mehdi-test', { method: 'POST' });
      const made = `${num(s.courses)} فصل، ${num(s.lessons)} درس، ${num(s.questions)} سؤال، ${num(s.exercises)} تمرین و ${num(s.scenarios)} سناریو ساخته شد`;
      onDone(`${made} — همه پیش‌نویس‌اند.${s.skipped?.length ? ` رد شد: ${s.skipped.join(' · ')}` : ''}`);
    } catch (e: any) { onDone(e.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2a2e39] bg-[#1e222d] px-4 py-3">
      <div className="min-w-0">
        <p className="text-[12px] font-bold text-gray-100">دوره‌ی آزمایشیِ استاد مهدی</p>
        <p className="text-[11px] leading-relaxed text-gray-400">
          چهار فصل با سؤالِ تصویری، جای خالی و درست/نادرست، تمرین و سناریو روی چارتِ واقعیِ PAXG. پیش‌نویس ساخته می‌شود؛ اجرای دوباره چیزی را تکرار نمی‌کند.
        </p>
      </div>
      <button onClick={run} disabled={busy}
        className="shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-200 disabled:opacity-40 cursor-pointer">
        {busy ? 'در حال ساخت…' : hasIt ? 'تکمیلِ بخش‌های ناقص' : 'ساختِ دوره‌ی آزمایشی'}
      </button>
    </div>
  );
}

function CourseBlock({ course, api, skills, datasets, blockTypes, onDone, prev, next }: { course: any; api: Api; skills: string[]; datasets: any[]; blockTypes: any[]; onDone: (m: string) => void; prev?: any; next?: any }) {
  const [open, setOpen] = useState(false);

  const togglePublish = async () => {
    try {
      await api(`/courses/${course.id}`, { method: 'PUT', body: JSON.stringify({ published: !course.published }) });
      onDone(course.published ? 'دوره پیش‌نویس شد.' : 'دوره منتشر شد.');
    } catch (e: any) { onDone(e.message); }
  };

  // جابه‌جایی با همسایه = عوض کردنِ order ِ دو دوره. اگر هر دو order ِ یکسان
  // داشتند (دوره‌های قدیمی همه صفرند) عوض کردن کاری نمی‌کرد؛ پس یکی جلوتر می‌رود.
  const swapWith = async (other: any, dir: -1 | 1) => {
    if (!other) return;
    const mine = course.order ?? 0;
    const theirs = other.order ?? 0;
    const [a, b] = mine === theirs ? [theirs + dir, theirs] : [theirs, mine];
    try {
      await api(`/courses/${course.id}`, { method: 'PUT', body: JSON.stringify({ order: a }) });
      await api(`/courses/${other.id}`, { method: 'PUT', body: JSON.stringify({ order: b }) });
      onDone(`«${course.title}» جابه‌جا شد.`);
    } catch (e: any) { onDone(e.message); }
  };

  return (
    <Panel
      title={course.title}
      action={
        <span className="flex items-center gap-2">
          <button onClick={() => swapWith(prev, -1)} disabled={!prev} aria-label="انتقال به بالا" className="text-gray-400 hover:text-white disabled:opacity-20 cursor-pointer">
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => swapWith(next, 1)} disabled={!next} aria-label="انتقال به پایین" className="text-gray-400 hover:text-white disabled:opacity-20 cursor-pointer">
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button onClick={togglePublish}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] cursor-pointer ${
              course.published ? 'border-emerald-500/30 text-emerald-400' : 'border-[#2a2e39] text-gray-400'
            }`}>
            {course.published ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {course.published ? 'منتشرشده' : 'پیش‌نویس'}
          </button>
          <button onClick={() => setOpen((o) => !o)} className="text-gray-400 hover:text-white cursor-pointer">
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </span>
      }
    >
      <p className="text-[10px] text-gray-400 font-mono" dir="ltr">{course.slug}</p>

      <div className="space-y-2">
        {(course.lessons ?? []).map((l: any) => (
          <LessonBlock key={l.id} lesson={l} api={api} datasets={datasets} blockTypes={blockTypes} onDone={onDone} />
        ))}
        {(course.lessons ?? []).length === 0 && (
          <p className="text-[11px] text-gray-400">این دوره هنوز درسی ندارد.</p>
        )}
      </div>

      {open && <LessonForm api={api} courseId={course.id} skills={skills} onDone={onDone} />}
      {!open && (
        <button onClick={() => setOpen(true)}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#2a2e39] text-[11px] text-gray-300 hover:text-white transition-colors cursor-pointer">
          <Plus className="h-3.5 w-3.5" /> افزودن درس به این دوره
        </button>
      )}
    </Panel>
  );
}

function LessonForm({ api, courseId, skills, onDone }: { api: Api; courseId: string; skills: string[]; onDone: (m: string) => void }) {
  const [title, setTitle] = useState('');
  const [skill, setSkill] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [objectives, setObjectives] = useState('');
  const [minutes, setMinutes] = useState('10');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (!skill && skills.length > 0) setSkill(skills[0]); }, [skills, skill]);

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      await api('/lessons', {
        method: 'POST',
        body: JSON.stringify({ courseId, title: title.trim(), skill, summary, body, videoUrl: videoUrl || null, objectives: objectives.split('\n').map((x) => x.trim()).filter(Boolean), estimatedMinutes: Number(minutes), quizPassScore: 80, exercisePassScore: 70, arenaPassScore: 70, published: false }),
      });
      onDone(`درس «${title.trim()}» ساخته شد. تا وقتی منتشر نشده به کاربران نشان داده نمی‌شود.`);
      setTitle(''); setSummary(''); setBody('');
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3 space-y-2">
      <p className="text-[11px] font-bold text-gray-200">درس تازه</p>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان درس"
        className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />
      <select value={skill} onChange={(e) => setSkill(e.target.value)}
        className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50 cursor-pointer" dir="ltr">
        {skills.map((sk) => <option key={sk} value={sk}>{sk}</option>)}
      </select>
      <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} placeholder="خلاصه — همان چیزی که روی کارت درس دیده می‌شود"
        className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-relaxed" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} placeholder={'متن درس.\n\nخط خالی یعنی پاراگراف تازه.\n\n# خطی که با علامت شارپ شروع شود، سرتیتر است'}
        className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-relaxed" />
      <textarea value={objectives} onChange={(e) => setObjectives(e.target.value)} rows={3} placeholder="اهداف یادگیری؛ هر هدف در یک خط" className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50" />
      <div className="grid grid-cols-[1fr_100px] gap-2"><input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="لینک HTTPS ویدئو" dir="ltr" className="bg-[#1e222d] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white" /><NumberInput value={minutes} onChange={(e) => setMinutes(e.target.value)} aria-label="زمان تقریبی به دقیقه" className="bg-[#1e222d] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white" /></div>
      {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}
      <button disabled={!title.trim() || !skill || busy} onClick={submit}
        className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[11px] font-black transition-colors cursor-pointer">
        {busy ? '…' : 'ساخت درس'}
      </button>
    </div>
  );
}

/**
 * یک درس در پنل.
 *
 * ⚠️ بسته، فقط عنوان. باز، همه‌چیز — ولی یک بخش در هر لحظه.
 *
 * نسخه‌ی قبلی همه‌ی درس‌ها را همیشه باز نشان می‌داد: شمارش‌ها، سه هشدار، و یک
 * ردیف دکمه به‌ازای *هر* درس. با ده درس، صفحه دیوارِ متن می‌شد و پیدا کردنِ
 * درسی که دنبالش بودی خودش کار داشت.
 */
type LessonSection = 'content' | 'questions' | 'exercises' | 'settings';

function LessonBlock({ lesson, api, datasets, blockTypes, onDone }: { lesson: any; api: Api; datasets: any[]; blockTypes: any[]; onDone: (m: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [section, setSection] = useState<LessonSection>('content');
  const questions = lesson.questions ?? [];
  const exercises = lesson.exercises ?? [];
  const scenarios = lesson.scenarios ?? [];
  const [order, setOrder] = useState(String(lesson.order ?? 0));
  const [minutes, setMinutes] = useState(String(lesson.estimatedMinutes ?? 10));
  const [quizPass, setQuizPass] = useState(String(lesson.quizPassScore ?? 80));
  const [practicePass, setPracticePass] = useState(String(lesson.exercisePassScore ?? 70));
  const [arenaPass, setArenaPass] = useState(String(lesson.arenaPassScore ?? 70));
  const [exerciseRequired, setExerciseRequired] = useState(lesson.exerciseRequired !== false);
  const [arenaRequired, setArenaRequired] = useState(lesson.arenaRequired !== false);

  const togglePublish = async () => {
    try {
      await api(`/lessons/${lesson.id}`, { method: 'PUT', body: JSON.stringify({ published: !lesson.published }) });
      onDone(lesson.published ? 'درس پیش‌نویس شد.' : 'درس منتشر شد.');
    } catch (e: any) { onDone(e.message); }
  };

  const warnings = [
    // ⚠️ درسِ بدون سؤال منتشرشدنی است ولی برای کاربر بن‌بست است: متن را
    // می‌خواند و هیچ راهی برای سنجش ندارد.
    lesson.published && questions.length === 0 ? 'این درس منتشر شده ولی سؤالی ندارد — کاربر متن را می‌خواند و آزمونی نمی‌بیند.' : null,
    lesson.exerciseRequired !== false && exercises.length === 0 ? 'تمرین الزامی است ولی هنوز تمرینی متصل نشده.' : null,
    lesson.arenaRequired !== false && scenarios.filter((s: any) => s.published).length === 0 ? 'میدان تصمیم الزامی است ولی سناریوی منتشرشده‌ای متصل نیست.' : null,
  ].filter(Boolean) as string[];

  const SECTIONS: { id: LessonSection; label: string; Icon: LucideIcon }[] = [
    { id: 'content', label: 'محتوای درس', Icon: FileText },
    { id: 'questions', label: `سؤال‌ها (${num(questions.length)})`, Icon: Plus },
    { id: 'exercises', label: `تمرین‌ها (${num(exercises.length)})`, Icon: PenLine },
    { id: 'settings', label: 'تنظیم مسیر', Icon: Settings },
  ];

  return (
    <div className="bg-[#131722] border border-[#2a2e39] rounded-xl">
      {/* سرِ بسته: فقط عنوان و وضعیت. همه‌چیزِ دیگر پشتِ یک کلیک است. */}
      <button
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-2 p-3 text-right cursor-pointer"
      >
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-gray-500 transition-transform ${expanded ? '' : '-rotate-90'}`} />
        <BookOpen className={`h-3.5 w-3.5 shrink-0 ${lesson.published ? 'text-emerald-400' : 'text-gray-500'}`} />
        <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-gray-100">{lesson.title}</span>
        {warnings.length > 0 && !expanded && (
          <span className="shrink-0 rounded-md border border-amber-500/30 px-1.5 py-0.5 text-[10px] text-amber-300">{num(warnings.length)} هشدار</span>
        )}
        <span className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] ${lesson.published ? 'border-emerald-500/30 text-emerald-400' : 'border-[#2a2e39] text-gray-400'}`}>
          {lesson.published ? 'منتشرشده' : 'پیش‌نویس'}
        </span>
      </button>

      {expanded && <div className="space-y-2 border-t border-[#2a2e39] p-3">
      <p className="text-[10px] text-gray-400">
        <span className="font-mono" dir="ltr">{lesson.skill}</span> · {num(questions.length)} سؤال · {num(exercises.length)} تمرین · {num(scenarios.length)} سناریو
      </p>

      {warnings.map((w) => <p key={w} className="text-[10px] text-amber-300 leading-relaxed">{w}</p>)}

      <div className="flex items-center gap-2 flex-wrap">
        <button onClick={togglePublish}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] cursor-pointer ${
            lesson.published ? 'border-emerald-500/30 text-emerald-400' : 'border-[#2a2e39] text-gray-400'
          }`}>
          {lesson.published ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          {lesson.published ? 'پیش‌نویس کن' : 'منتشر کن'}
        </button>
        <button
          onClick={async () => {
            try { await api(`/lessons/${lesson.id}`, { method: 'DELETE' }); onDone('درس حذف شد.'); }
            catch (e: any) { onDone(e.message); }
          }}
          className="flex items-center gap-1 px-2 py-1 rounded-lg border border-red-500/30 text-[10px] text-red-400 hover:bg-red-500/10 cursor-pointer">
          <Trash2 className="h-3 w-3" /> حذف درس
        </button>
      </div>

      {/* یک بخش در هر لحظه — نه چند پنلِ باز روی هم */}
      <div className="flex flex-wrap gap-1 border-b border-[#2a2e39]">
        {SECTIONS.map((s) => (
          <button key={s.id} onClick={() => setSection(s.id)}
            className={`flex items-center gap-1 px-2.5 py-2 text-[10px] font-bold border-b-2 cursor-pointer transition-colors ${
              section === s.id ? 'text-amber-400 border-amber-400' : 'text-gray-400 border-transparent hover:text-white'
            }`}>
            <s.Icon className="h-3 w-3" /> {s.label}
          </button>
        ))}
      </div>

      {section === 'content' && (
        <LessonContentEditor api={api} lesson={lesson} blockTypes={blockTypes} onDone={onDone} />
      )}

      {section === 'settings' && <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 border-t border-[#2a2e39] pt-3">
        {[['ترتیب', order, setOrder], ['زمان (دقیقه)', minutes, setMinutes], ['قبولی آزمون', quizPass, setQuizPass], ['قبولی تمرین', practicePass, setPracticePass], ['قبولی میدان', arenaPass, setArenaPass]].map(([label, value, setter]: any) => <label key={label} className="text-[10px] text-gray-400">{label}<NumberInput value={value} onChange={(e) => setter(e.target.value)} className="mt-1 w-full rounded-lg border border-[#2a2e39] bg-[#1e222d] px-2 py-1.5 text-xs text-white" /></label>)}
        <label className="flex items-center gap-2 text-xs text-gray-300"><input type="checkbox" checked={exerciseRequired} onChange={(e) => setExerciseRequired(e.target.checked)} /> تمرین الزامی</label>
        <label className="flex items-center gap-2 text-xs text-gray-300"><input type="checkbox" checked={arenaRequired} onChange={(e) => setArenaRequired(e.target.checked)} /> میدان الزامی</label>
        <button onClick={async () => { try { await api(`/lessons/${lesson.id}`, { method: 'PUT', body: JSON.stringify({ order: Number(order), estimatedMinutes: Number(minutes), quizPassScore: Number(quizPass), exercisePassScore: Number(practicePass), arenaPassScore: Number(arenaPass), exerciseRequired, arenaRequired }) }); onDone('تنظیمات مسیر درس ذخیره شد.'); } catch (e: any) { onDone(e.message); } }} className="col-span-2 sm:col-span-3 rounded-lg bg-amber-500 px-3 py-2 text-xs font-black text-slate-900">ذخیره تنظیمات</button>
      </div>}

      {section === 'questions' && (
        <div className="space-y-2 pt-1 border-t border-[#2a2e39]">
          <QuestionBulkImport api={api} lesson={lesson} onDone={onDone} />
          {questions.map((q: any, i: number) => (
            <div key={q.id} className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-2.5 space-y-1">
              <p className="text-[11px] text-gray-100 leading-6">
                <span className="text-gray-500 font-mono ml-1">{num(i + 1)}.</span>{q.question}
              </p>
              {(q.options ?? []).map((o: any) => (
                <p key={o.value} className={`text-[10px] leading-5 ${o.value === q.correct ? 'text-emerald-400' : 'text-gray-400'}`}>
                  {o.value === q.correct ? '✓ ' : '• '}{o.label}
                </p>
              ))}
              <button
                onClick={async () => {
                  try { await api(`/lessons/${lesson.id}/questions/${q.id}`, { method: 'DELETE' }); onDone('سؤال از این درس جدا شد — خودش در بانک باقی ماند.'); }
                  catch (e: any) { onDone(e.message); }
                }}
                className="text-[10px] text-red-400 hover:underline cursor-pointer">جدا کردن از این درس</button>
            </div>
          ))}
          <LessonQuestionPicker api={api} lessonId={lesson.id} skill={lesson.skill} onDone={onDone} />
          <QuestionForm api={api} lessonId={lesson.id} nextOrder={questions.length} onDone={onDone} />
        </div>
      )}

      {section === 'exercises' && (
        <div className="space-y-2 pt-1 border-t border-[#2a2e39]">
          {exercises.map((ex: any) => (
            <div key={ex.id} className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-2.5 space-y-1">
              <p className="text-[11px] text-gray-100">{ex.title} <span className="text-gray-500">· {RUBRIC_KIND_LABELS[ex.kind] ?? (ex.kind === 'draw-trendline' ? 'رسم' : ex.kind)}</span></p>
              <p className="text-[10px] text-gray-400 font-mono" dir="ltr">
                {ex.kind === 'draw-trendline'
                  ? `${ex.criteria?.direction} · pivots: ${(ex.criteria?.pivots ?? []).join(', ')} · ±${ex.criteria?.tolerancePercent}%`
                  : (ex.criteria?.rubric ?? []).map((r: any) => `${r.labelFa}=${r.expected}±${r.tolerance}`).join(' · ')}
              </p>
              <button
                onClick={async () => {
                  try { await api(`/exercises/${ex.id}`, { method: 'DELETE' }); onDone('تمرین حذف شد.'); }
                  catch (e: any) { onDone(e.message); }
                }}
                className="text-[10px] text-red-400 hover:underline cursor-pointer">حذف تمرین</button>
            </div>
          ))}
          <ExerciseForm api={api} lessonId={lesson.id} datasets={datasets} nextOrder={exercises.length} onDone={onDone} />
        </div>
      )}
      </div>}
    </div>
  );
}

/**
 * ساخت تمرین رسم.
 *
 * ⚠️ نقاط کلیدی همان جواب تمرین‌اند. اینجا نوشته می‌شوند و هیچ‌وقت به کاربر
 * فرستاده نمی‌شوند — مسیر کاربر فقط تعدادشان را می‌گوید.
 */
/** برچسبِ فارسیِ انواع تمرینِ رقمی — خودِ kind روی نمره‌دهی اثر ندارد (هر هفت‌تا
 * از همان موتور rubric عمومی استفاده می‌کنند)، فقط برچسبِ موضوعی است. */
const RUBRIC_KIND_LABELS: Record<string, string> = {
  'stop-loss': 'حد ضرر', 'take-profit': 'حد سود', 'position-size': 'حجم پوزیشن',
  entry: 'نقطه‌ی ورود', 'valid-breakout': 'شکست معتبر', channel: 'کانال قیمتی', 'support-resistance': 'حمایت/مقاومت',
};

type RubricRow = { key: string; labelFa: string; unit: string; expected: string; tolerance: string; weight: string };
const emptyRubricRow = (): RubricRow => ({ key: '', labelFa: '', unit: '', expected: '', tolerance: '', weight: '1' });

function ExerciseForm({ api, lessonId, datasets, nextOrder, onDone }: { api: Api; lessonId: string; datasets: any[]; nextOrder: number; onDone: (m: string) => void }) {
  const [kind, setKind] = useState<'draw-trendline' | string>('draw-trendline');
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [datasetId, setDatasetId] = useState('');
  const [direction, setDirection] = useState('up');
  const [pivots, setPivots] = useState('');
  const [tolerance, setTolerance] = useState('0.45');
  const [rubricRows, setRubricRows] = useState<RubricRow[]>([emptyRubricRow()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDraw = kind === 'draw-trendline';
  const chosen = datasets.find((d) => d.id === datasetId);
  const parsed = pivots.split(/[,،\s]+/).map((x) => Number(x.trim())).filter((n) => Number.isInteger(n) && n >= 0);
  const outside = chosen ? parsed.filter((p) => p >= (chosen.candleCount ?? 0)) : [];
  const validRubricRows = rubricRows.filter((r) => r.key.trim() && r.labelFa.trim() && r.expected !== '' && Number(r.tolerance) > 0);

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      await api(`/lessons/${lessonId}/exercises`, {
        method: 'POST',
        body: JSON.stringify(isDraw ? {
          title: title.trim(), prompt, datasetId, order: nextOrder, kind,
          criteria: { direction, pivots: parsed, tolerancePercent: Number(tolerance) },
        } : {
          title: title.trim(), prompt, datasetId: datasetId || undefined, order: nextOrder, kind,
          criteria: { rubric: validRubricRows.map((r) => ({ key: r.key.trim(), labelFa: r.labelFa.trim(), unit: r.unit.trim() || undefined, expected: Number(r.expected), tolerance: Number(r.tolerance), weight: Number(r.weight) || 1 })) },
        }),
      });
      onDone('تمرین اضافه شد.');
      setTitle(''); setPrompt(''); setPivots(''); setRubricRows([emptyRubricRow()]);
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const ready = isDraw
    ? Boolean(title.trim() && datasetId && parsed.length >= 2 && outside.length === 0)
    : Boolean(title.trim() && validRubricRows.length > 0);

  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-2.5 space-y-2">
      <p className="text-[11px] font-bold text-gray-200">تمرین تازه</p>

      <select value={kind} onChange={(e) => setKind(e.target.value)}
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 cursor-pointer">
        <option value="draw-trendline">رسم روی چارت — خط روند یا حمایت/مقاومت (خط افقی)</option>
        {Object.entries(RUBRIC_KIND_LABELS).map(([k, label]) => <option key={k} value={k}>فرم رقمی — {label}</option>)}
      </select>

      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان تمرین"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} placeholder="توضیح تمرین برای کاربر"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-relaxed" />

      {isDraw ? (
        datasets.length === 0 ? (
          <p className="text-[11px] text-gray-400">اول در تب «سناریو و داده» یک دیتاست وارد کن.</p>
        ) : (
          <>
            <select value={datasetId} onChange={(e) => setDatasetId(e.target.value)}
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 cursor-pointer">
              <option value="">— دیتاست تمرین —</option>
              {datasets.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.candleCount} کندل)</option>)}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <select value={direction} onChange={(e) => setDirection(e.target.value)}
                className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 cursor-pointer">
                <option value="up">روند صعودی (کف‌ها)</option>
                <option value="down">روند نزولی (سقف‌ها)</option>
                <option value="any">بدون جهت — مثلاً خط افقی حمایت/مقاومت</option>
              </select>
              <input value={tolerance} onChange={(e) => setTolerance(e.target.value)} dir="ltr" placeholder="تلورانس ٪"
                className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
            </div>

            <input value={pivots} onChange={(e) => setPivots(e.target.value)} dir="ltr" placeholder="شماره‌ی کندل‌های کلیدی — مثلاً: 8, 34, 62"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />

            <p className="text-[10px] text-gray-500 leading-relaxed">
              این‌ها کف‌ها (یا سقف‌های) کلیدی‌اند که خط کاربر باید لمسشان کند. برای حمایت/مقاومت (خط افقی)، همه‌ی
              نقاط را روی قیمتِ تقریباً یکسان و جهت را «بدون جهت» بگذار. جواب تمرین‌اند و هیچ‌وقت به کاربر نشان
              داده نمی‌شوند — او فقط می‌بیند چند تا هستند.
            </p>
            {outside.length > 0 && <p className="text-[11px] text-red-400">این شماره‌ها بیرون از دیتاست‌اند: {outside.join('، ')}</p>}
          </>
        )
      ) : (
        <>
          <select value={datasetId} onChange={(e) => setDatasetId(e.target.value)}
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 cursor-pointer">
            <option value="">— بدون چارت، فقط توضیح متنی —</option>
            {datasets.map((d) => <option key={d.id} value={d.id}>{d.title} ({d.candleCount} کندل)</option>)}
          </select>

          <div className="space-y-2">
            {rubricRows.map((row, i) => (
              <div key={i} className="rounded-lg border border-[#2a2e39] bg-[#131722] p-2 space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <input value={row.labelFa} onChange={(e) => setRubricRows((rows) => rows.map((r, j) => j === i ? { ...r, labelFa: e.target.value } : r))}
                    placeholder="برچسب فارسی — مثلاً حد ضرر پیشنهادی"
                    className="bg-[#1e222d] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-[11px] text-white outline-none" />
                  <input value={row.key} onChange={(e) => setRubricRows((rows) => rows.map((r, j) => j === i ? { ...r, key: e.target.value.replace(/\s+/g, '_') } : r))}
                    dir="ltr" placeholder="کلید لاتین — مثلاً stopLoss"
                    className="bg-[#1e222d] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-[11px] font-mono text-white outline-none" />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <NumberInput value={row.expected} onChange={(e) => setRubricRows((rows) => rows.map((r, j) => j === i ? { ...r, expected: e.target.value } : r))}
                    dir="ltr" placeholder="مقدار درست"
                    className="bg-[#1e222d] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-[11px] font-mono text-white outline-none" />
                  <NumberInput value={row.tolerance} onChange={(e) => setRubricRows((rows) => rows.map((r, j) => j === i ? { ...r, tolerance: e.target.value } : r))}
                    dir="ltr" placeholder="تلورانس"
                    className="bg-[#1e222d] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-[11px] font-mono text-white outline-none" />
                  <input value={row.unit} onChange={(e) => setRubricRows((rows) => rows.map((r, j) => j === i ? { ...r, unit: e.target.value } : r))}
                    placeholder="واحد — مثلاً تومان"
                    className="bg-[#1e222d] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-[11px] text-white outline-none" />
                </div>
                {rubricRows.length > 1 && (
                  <button onClick={() => setRubricRows((rows) => rows.filter((_, j) => j !== i))}
                    className="text-[10px] text-red-400 hover:underline cursor-pointer">حذف این ردیف</button>
                )}
              </div>
            ))}
            <button onClick={() => setRubricRows((rows) => [...rows, emptyRubricRow()])}
              className="w-full py-1.5 rounded-lg border border-[#2a2e39] text-[10px] text-gray-300 hover:text-white cursor-pointer">+ ردیف معیار دیگر</button>
          </div>
          <p className="text-[10px] text-gray-500 leading-relaxed">
            «مقدار درست» و «تلورانس» جواب تمرین‌اند و هیچ‌وقت به کاربر نشان داده نمی‌شوند — او فقط برچسب و واحد را
            می‌بیند و یک عدد وارد می‌کند. تلورانس یعنی چقدر فاصله از مقدار درست هنوز قبول است.
          </p>
        </>
      )}

      {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}

      <button disabled={!ready || busy} onClick={submit}
        className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[11px] font-black transition-colors cursor-pointer">
        {busy ? '…' : 'افزودن تمرین'}
      </button>
    </div>
  );
}

/**
 * پیشنهادهای بانک — سؤال‌های هم‌مهارتی که هنوز به این درس وصل نشده‌اند.
 * به‌جای نوشتن سؤال از صفر برای هر درس، ادمین از بانکِ مشترک انتخاب می‌کند؛
 * سؤالِ وصل‌شده کپی نمی‌شود، همان ردیف در چند درس هم‌زمان قابل استفاده است.
 */
function LessonQuestionPicker({ api, lessonId, skill, onDone }: { api: Api; lessonId: string; skill: string; onDone: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const suggested = useResource<any>(api, `/lessons/${lessonId}/questions/suggested`, [tick, open]);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const rows = suggested.data?.questions ?? [];

  const attach = async () => {
    setBusy(true);
    try {
      const result = await api(`/lessons/${lessonId}/questions/attach`, { method: 'POST', body: JSON.stringify({ questionIds: selected }) });
      setSelected([]); setTick((n) => n + 1);
      onDone(`${num(result.attached)} سؤال از بانک به این درس وصل شد.`);
    } catch (e: any) { onDone(e.message); }
    finally { setBusy(false); }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-sky-500/30 text-[11px] text-sky-300 hover:text-white transition-colors cursor-pointer">
        <Plus className="h-3.5 w-3.5" /> انتخاب از بانک سؤال (مهارت: {skill})
      </button>
    );
  }

  return (
    <div className="bg-[#1e222d] border border-sky-500/25 rounded-lg p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold text-gray-200">پیشنهادهای بانک برای مهارت «{skill}»</p>
        <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
      </div>
      {!suggested.data ? <Loading error={suggested.error} loading={suggested.loading} /> : rows.length === 0 ? (
        <p className="text-[11px] text-gray-400">سؤال هم‌مهارتِ وصل‌نشده‌ای در بانک نیست — از فرم زیر سؤال تازه بساز.</p>
      ) : (
        <div className="space-y-1.5 max-h-72 overflow-y-auto">
          {rows.map((q: any) => (
            <label key={q.id} className="flex items-start gap-2 rounded-lg border border-[#2a2e39] bg-[#131722] p-2 text-[11px] cursor-pointer">
              <input type="checkbox" className="mt-0.5" checked={selected.includes(q.id)}
                onChange={(e) => setSelected((ids) => e.target.checked ? [...ids, q.id] : ids.filter((id) => id !== q.id))} />
              <span className="flex-1 text-gray-200 leading-5">
                {q.question}
                <span className="block mt-0.5 text-[10px] text-gray-500">{q.topic ?? 'بدون موضوع'} · {q.difficulty} · {q.status === 'published' ? 'منتشرشده' : 'پیش‌نویس'}</span>
              </span>
            </label>
          ))}
        </div>
      )}
      <button disabled={!selected.length || busy} onClick={attach}
        className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-30 text-slate-900 text-[11px] font-black transition-colors cursor-pointer">
        {busy ? '…' : `وصل کردن ${selected.length ? `(${num(selected.length)})` : ''}`}
      </button>
    </div>
  );
}

/**
 * ساخت سؤال.
 *
 * گزینه‌ها خط‌به‌خط نوشته می‌شوند چون ساده‌ترین چیزی است که بدون آموزش قابل
 * استفاده است. پاسخ درست از میان همان خط‌ها انتخاب می‌شود، نه تایپ — وگرنه یک
 * اشتباه تایپی سؤالی می‌ساخت که هیچ جوابش درست نبود.
 */
function QuestionForm({ api, lessonId, nextOrder, onDone }: { api: Api; lessonId: string; nextOrder: number; onDone: (m: string) => void }) {
  const [question, setQuestion] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [correct, setCorrect] = useState('');
  const [explanation, setExplanation] = useState('');
  const [source, setSource] = useState('تألیف Goldemy');
  const [publishNow, setPublishNow] = useState(true);
  const [type, setType] = useState<'single-choice' | 'true-false' | 'fill-blank'>('single-choice');
  const [imageUrl, setImageUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // درست/نادرست گزینه‌ی نوشتنی ندارد — دو دکمه‌ی ثابت با مقدارهای `true` و `false`
  // که سرور همین‌ها را می‌خواهد.
  const trueFalse = type === 'true-false';
  const lines = trueFalse ? ['درست', 'نادرست'] : optionsText.split('\n').map((l) => l.trim()).filter(Boolean);
  const valueOf = (line: string) => (trueFalse ? (line === 'درست' ? 'true' : 'false') : line);
  const blankOk = type !== 'fill-blank' || question.split('____').length === 2;

  // اگر گزینه‌ی انتخاب‌شده دیگر در متن نباشد، انتخاب باید پاک شود.
  useEffect(() => { if (correct && !lines.includes(correct)) setCorrect(''); }, [optionsText]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const created = await api(`/lessons/${lessonId}/questions`, {
        method: 'POST',
        body: JSON.stringify({
          question: question.trim(),
          type,
          options: lines.map((l) => ({ value: valueOf(l), label: l })),
          correct: valueOf(correct),
          media: imageUrl.trim() ? { kind: 'image', url: imageUrl.trim(), alt: question.trim().slice(0, 140) } : null,
          explanation: explanation.trim(),
          source: source.trim(),
          order: nextOrder,
        }),
      });
      if (publishNow) {
        await api(`/questions/${created.question.id}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'published' }),
        });
      }
      onDone(publishNow
        ? 'سؤال ذخیره و منتشر شد؛ اکنون در آزمون این درس نمایش داده می‌شود.'
        : 'سؤال به‌صورت پیش‌نویس ذخیره شد.');
      setQuestion('');
      setOptionsText('');
      setCorrect('');
      setExplanation('');
      setImageUrl('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const ready = Boolean(
    question.trim()
    && lines.length >= 2
    && correct
    && blankOk
    && (!publishNow || (source.trim() && explanation.trim()))
  );

  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-lg p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold text-gray-200">سؤال تازه</p>
        <span className={`rounded-md border px-2 py-1 text-[10px] ${
          publishNow ? 'border-emerald-500/30 text-emerald-300' : 'border-amber-500/30 text-amber-300'
        }`}>{publishNow ? 'بعد از ذخیره منتشر می‌شود' : 'پیش‌نویس می‌ماند'}</span>
      </div>
      <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label="نوع سؤال">
        {([['single-choice', 'چندگزینه‌ای'], ['true-false', 'درست/نادرست'], ['fill-blank', 'جای خالی']] as const).map(([value, label]) => (
          <button key={value} type="button" role="radio" aria-checked={type === value} onClick={() => { setType(value); setCorrect(''); }}
            className={`rounded-lg border px-2 py-1.5 text-[11px] transition-colors cursor-pointer ${type === value ? 'border-amber-500/50 bg-amber-500/10 text-amber-200' : 'border-[#2a2e39] bg-[#131722] text-gray-300'}`}>
            {label}
          </button>
        ))}
      </div>
      <input value={question} onChange={(e) => setQuestion(e.target.value)}
        placeholder={type === 'fill-blank' ? 'جمله با یک ____ — مثلاً: در روند صعودی کف‌ها ____ می‌شوند' : type === 'true-false' ? 'یک جمله‌ی خبری که درست یا نادرست است' : 'صورت سؤال'}
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />
      {type === 'fill-blank' && !blankOk && question.trim() && (
        <p className="text-[10px] text-amber-300">صورت سؤال باید دقیقاً یک «____» (چهار زیرخط) داشته باشد تا گزینه همان‌جا بنشیند.</p>
      )}
      {!trueFalse && (
        <textarea value={optionsText} onChange={(e) => setOptionsText(e.target.value)} rows={3} placeholder={type === 'fill-blank' ? 'واژه‌هایی که می‌توانند جای خالی را پر کنند — هر کدام در یک خط' : 'هر گزینه در یک خط'}
          className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-relaxed" />
      )}
      <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} dir="ltr" placeholder="https://… نشانیِ تصویر (اختیاری) — اسکرین‌شاتِ چارت برای سؤالِ تصویری"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />
      {imageUrl.trim() && !/^https:\/\/\S+$/.test(imageUrl.trim()) && (
        <p className="text-[10px] text-amber-300">نشانیِ تصویر باید با https:// شروع شود.</p>
      )}

      {lines.length >= 2 && (
        <div className="space-y-1">
          <p className="text-[10px] text-gray-400">پاسخ درست کدام است؟</p>
          {lines.map((line) => (
            <button key={line} onClick={() => setCorrect(line)}
              className={`w-full text-right px-2.5 py-1.5 rounded-lg border text-[11px] leading-5 transition-colors cursor-pointer ${
                correct === line ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200' : 'border-[#2a2e39] bg-[#131722] text-gray-300'
              }`}>{line}</button>
          ))}
        </div>
      )}

      <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={2}
        placeholder="توضیح آموزشی پاسخ صحیح — بعد از آزمون به کاربر نشان داده می‌شود"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500 leading-relaxed" />
      <input value={source} onChange={(e) => setSource(e.target.value)}
        placeholder="منبع سؤال — مثلاً تألیف Goldemy یا نام کتاب"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />

      <label className="flex items-center gap-2 rounded-lg border border-[#2a2e39] px-2.5 py-2 text-[10px] text-gray-300 cursor-pointer">
        <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
        بلافاصله بعد از ذخیره منتشر شود و در آزمون کاربر نمایش داده شود
      </label>

      {publishNow && (!explanation.trim() || !source.trim()) && (
        <p className="text-[10px] text-amber-300">برای انتشار، توضیح آموزشی پاسخ و منبع را کامل کن.</p>
      )}
      {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}
      <button disabled={!ready || busy} onClick={submit}
        className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[11px] font-black transition-colors cursor-pointer">
        {busy ? 'در حال ذخیره…' : publishNow ? 'ذخیره و انتشار سؤال' : 'ذخیره پیش‌نویس'}
      </button>
    </div>
  );
}

function Content({ api, onOpenStudio, onEditScenario }: { api: Api; onOpenStudio: () => void; onEditScenario: (id: string) => void }) {
  const [tick, setTick] = useState(0);
  const reload = () => setTick((n) => n + 1);
  const datasets = useResource<any>(api, '/datasets', [tick]);
  const scenarios = useResource<any>(api, '/scenarios', [tick]);
  const courses = useResource<any>(api, '/courses', [tick]);
  const options = useResource<any>(api, '/history/options');
  const [message, setMessage] = useState<string | null>(null);
  const testCleanup = Boolean(
    datasets.data?.capabilities?.testCleanup
    || scenarios.data?.capabilities?.testCleanup
  );

  return (
    <div className="space-y-3">
      {testCleanup && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4">
          <p className="text-[12px] font-black text-red-200">حالت پاک‌سازی پیش از انتشار فعال است</p>
          <p className="mt-1 text-[11px] leading-relaxed text-red-100/80">
            دکمه «حذف کامل تستی» سناریو و تمام تلاش‌ها، رویدادها و معاملات تمرینی متصل را برای همیشه پاک می‌کند.
            پیش از عمومی‌شدن سایت، ADMIN_TEST_CLEANUP را در Railway روی false بگذار یا حذف کن.
          </p>
        </div>
      )}
      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[12px] text-amber-200 font-black">مسیر سریع ساخت سناریو</p>
            <p className="mt-1 text-[11px] text-gray-300 leading-relaxed">
              ۱) داده را وارد کن · ۲) کیفیت و وابستگی را ببین · ۳) سناریو را در استودیو بساز · ۴) نسخه را منتشر کن
            </p>
          </div>
          <button onClick={onOpenStudio}
            className="shrink-0 flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-[11px] font-black text-slate-950 hover:bg-amber-400 cursor-pointer">
            <PenLine className="h-3.5 w-3.5" /> رفتن به ساخت سناریو
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-4">
        <p className="text-[12px] text-sky-200 font-bold mb-1">منبع فعلی: انس جهانی، نه مظنه</p>
        <p className="text-[11px] text-gray-300 leading-relaxed">
          بایگانی مظنه از حالا در حال انباشت است ولی تا پر شدنش ماه‌ها طول می‌کشد. تا آن موقع
          سناریوها از تاریخچه‌ی رایگان انس ساخته می‌شوند. منبع و کیفیت واقعی هر دیتاست روی کارت آن مشخص است.
        </p>
      </div>

      {message && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2">
          <p className="text-[11px] text-amber-200">{message}</p>
          <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <ImportForm api={api} options={options.data} onDone={(m) => { setMessage(m); reload(); }} />
      <DatasetList data={datasets} api={api} onDone={(m) => { setMessage(m); reload(); }} />
      <ScenarioList
        data={scenarios}
        lessons={(courses.data?.courses ?? []).flatMap((c: any) => c.lessons ?? [])}
        api={api}
        onEditScenario={onEditScenario}
        onDone={(m) => { setMessage(m); reload(); }}
      />
    </div>
  );
}


function ImportForm({ api, options, onDone }: { api: Api; options: any; onDone: (m: string) => void }) {
  const [title, setTitle] = useState('');
  const [interval, setInterval] = useState('5m');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [probe, setProbe] = useState<any[] | null>(null);
  const [probing, setProbing] = useState(false);

  const runProbe = async () => {
    setProbing(true); setError(null);
    try {
      const res = await api('/history/probe');
      setProbe(res.sources);
    } catch (e: any) { setError(e.message); }
    finally { setProbing(false); }
  };

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const res = await api('/history/import', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(), interval,
          startTime: toEpoch(from), endTime: toEpoch(to),
        }),
      });
      onDone(`دیتاست «${res.dataset.title}» با ${num(res.dataset.candleCount)} کندل از ${res.source} ساخته شد.`);
      setTitle(''); setFrom(''); setTo('');
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const ready = title.trim() && from && to && !busy;

  return (
    <Panel title="واردکردن تاریخچه">
      <p className="text-[11px] text-gray-400 leading-relaxed">
        یک بازه‌ی تاریخی بگیر و به‌عنوان دیتاست ذخیره کن. بین {num(options?.minCandles ?? 20)} تا{' '}
        {num(options?.maxCandles ?? 5000)} کندل در هر دیتاست — برای بازه‌ی بلند تایم‌فریم بزرگ‌تر بگیر،
        و بازه را دست‌کم چند برابرِ کف انتخاب کن چون منابع در تایم‌فریم‌های ریز حفره دارند.
      </p>

      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان دیتاست — مثلاً: ریزش شدید مهر 1405"
        className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />

      <div className="flex flex-wrap gap-1.5">
        {(options?.intervals ?? ['1m', '5m', '15m', '1h', '4h']).map((iv: string) => (
          <button key={iv} onClick={() => setInterval(iv)}
            className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold font-mono transition-colors cursor-pointer ${
              interval === iv ? 'border-amber-500/50 bg-amber-500/10 text-amber-400' : 'border-[#2a2e39] bg-[#131722] text-gray-400 hover:text-white'
            }`}>{iv}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-gray-400">از</span>
          <input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} dir="ltr"
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50" />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-gray-400">تا</span>
          <input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} dir="ltr"
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50" />
        </label>
      </div>

      {/* پیام خطا با حفظ خط‌های جدید — دلیلِ شکستِ هر منبع در سطر خودش می‌آید */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2.5">
          <p className="text-[11px] text-red-300 leading-relaxed whitespace-pre-line">{error}</p>
        </div>
      )}

      <button disabled={!ready} onClick={submit}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer">
        <Download className="h-3.5 w-3.5" /> {busy ? 'در حال گرفتن…' : 'واردکردن'}
      </button>

      {/* ⚠️ شبکه‌ی سرور با شبکه‌ی مرورگر فرق دارد و از بیرون قابل حدس زدن نیست.
          این دکمه تنها راهی است که بشود فهمید کدام منبع از خودِ سرور کار می‌کند. */}
      <div className="pt-1 border-t border-[#2a2e39] space-y-2">
        <button onClick={runProbe} disabled={probing}
          className="flex items-center gap-1.5 text-[11px] text-gray-400 hover:text-white transition-colors cursor-pointer disabled:opacity-40">
          <Wifi className="h-3.5 w-3.5" /> {probing ? 'در حال آزمایش…' : 'آزمایش دسترسی به منابع'}
        </button>

        {probe && (
          <div className="space-y-1">
            {probe.map((s: any) => (
              <div key={s.id} className="flex items-start justify-between gap-2 text-[11px]">
                <span className="flex items-center gap-1.5 min-w-0">
                  {s.ok
                    ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    : <X className="h-3.5 w-3.5 text-red-400 shrink-0 mt-0.5" />}
                  <span className="text-gray-200">{s.label}</span>
                </span>
                <span className={`shrink-0 text-[10px] ${s.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                  {s.ok ? `کار می‌کند (${num(s.sample)} کندل)` : s.reason}
                </span>
              </div>
            ))}
            {probe.every((s: any) => !s.ok) && (
              <p className="text-[10px] text-amber-300 leading-relaxed pt-1">
                هیچ منبعی از این سرور در دسترس نیست. این را به من بگو تا منبع دیگری اضافه کنم.
              </p>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}

function DatasetList({ data, api, onDone }: { data: any; api: Api; onDone: (m: string) => void }) {
  const rows = data.data?.datasets ?? [];
  const testCleanup = Boolean(data.data?.capabilities?.testCleanup);
  const [query, setQuery] = useState('');
  const [showArchivedOnly, setShowArchivedOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const normalized = query.trim().toLocaleLowerCase('fa');
  const visible = rows.filter((d: any) => {
    if (!showArchivedOnly && d.archivedOnly) return false;
    if (!normalized) return true;
    return `${d.title} ${d.source} ${d.symbol}`.toLocaleLowerCase('fa').includes(normalized);
  });

  const removeDataset = async (d: any) => {
    const force = testCleanup && Number(d.attemptCount || 0) > 0;
    if (Number(d.exerciseCount || 0) > 0) {
      onDone(`این دیتاست در ${num(d.exerciseCount)} تمرین استفاده شده است. ابتدا دیتاست تمرین‌ها را عوض کن.`);
      return;
    }
    if (!d.canDelete && !force) {
      onDone(`این دیتاست ${num(d.attemptCount)} سابقه کاربر دارد و برای حفظ نتایج قابل حذف نیست.`);
      return;
    }

    const attached = Number(d.scenarioCount || 0);
    const warning = force
      ? `پاک‌سازی تستی دیتاست «${d.title}» انجام شود؟ ${num(attached)} سناریو و ${num(d.attemptCount)} تلاش آزمایشی همراه رویدادها و معاملات تمرینی برای همیشه حذف می‌شوند.`
      : attached > 0
        ? `دیتاست «${d.title}» و ${num(attached)} سناریوی متصل به آن برای همیشه حذف شوند؟`
        : `دیتاست «${d.title}» برای همیشه حذف شود؟`;
    if (!confirm(warning)) return;

    setBusyId(d.id);
    try {
      const params = new URLSearchParams();
      if (attached > 0) params.set('cascade', 'true');
      if (force) params.set('force', 'true');
      const suffix = params.size > 0 ? `?${params.toString()}` : '';
      const result = await api(`/datasets/${d.id}${suffix}`, { method: 'DELETE' });
      onDone(result.forceDeleted
        ? `پاک‌سازی انجام شد: ${num(result.removedScenarios)} سناریو و ${num(result.removedAttempts)} تلاش آزمایشی حذف شدند.`
        : result.removedScenarios
          ? `دیتاست و ${num(result.removedScenarios)} سناریوی بدون سابقه حذف شدند.`
          : 'دیتاست حذف شد.');
    } catch (e: any) {
      onDone(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Panel title="دیتاست‌ها" action={<span className="text-[10px] text-gray-400 font-mono">{num(rows.length)}</span>}>
      {!data.data ? <Loading error={data.error} loading={data.loading} /> : rows.length === 0 ? (
        <p className="text-[11px] text-gray-400">هنوز دیتاستی وارد نشده.</p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="flex flex-1 items-center gap-2 rounded-lg border border-[#2a2e39] bg-[#131722] px-2.5 py-2">
              <Search className="h-3.5 w-3.5 text-gray-500" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجوی نام یا منبع…"
                className="min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-gray-600" />
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-[#2a2e39] px-2.5 py-2 text-[10px] text-gray-300 cursor-pointer">
              <input type="checkbox" checked={showArchivedOnly} onChange={(e) => setShowArchivedOnly(e.target.checked)} />
              نمایش دیتاست‌های فقط آرشیوی
            </label>
          </div>

          {visible.length === 0 ? (
            <p className="py-3 text-center text-[11px] text-gray-500">موردی با این فیلتر پیدا نشد.</p>
          ) : (
            <div className="space-y-2">
              {visible.map((d: any) => {
                const qualityOk = Boolean(d.quality?.acceptable);
                const coverage = Math.round(Number(d.quality?.coverageRatio || 0) * 100);
                const forceCleanup = testCleanup && Number(d.attemptCount || 0) > 0 && Number(d.exerciseCount || 0) === 0;
                const blocked = !d.canDelete && !forceCleanup;
                return (
                  <div key={d.id} className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="flex items-center gap-2">
                          <Database className="h-3.5 w-3.5 text-sky-300 shrink-0" />
                          <span className="text-[12px] font-bold text-gray-100 truncate">{d.title}</span>
                        </span>
                        <p className="text-[10px] text-gray-400 mt-1">
                          {d.source || 'منبع نامشخص'} · {num(d.timeframe)} دقیقه · {fromEpoch(d.startTime)} تا {fromEpoch(d.endTime)}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-md border px-2 py-1 text-[10px] ${qualityOk
                        ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300'
                        : 'border-red-500/30 bg-red-500/5 text-red-300'}`}>
                        {qualityOk ? `کیفیت مناسب · پوشش ${num(coverage)}٪` : 'کیفیت نامناسب'}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-gray-400">
                      <span>{num(d.candleCount)} کندل</span>
                      <span>{num(d.draftCount)} پیش‌نویس</span>
                      <span>{num(d.publishedCount)} منتشرشده</span>
                      <span>{num(d.archivedCount)} آرشیوی</span>
                      <span>{num(d.attemptCount)} سابقه کاربر</span>
                      <span>{num(d.exerciseCount)} تمرین</span>
                    </div>

                    {!qualityOk && d.quality?.reasons?.length > 0 && (
                      <p className="mt-2 rounded-lg bg-red-500/5 px-2 py-1.5 text-[10px] leading-relaxed text-red-300">
                        {d.quality.reasons.join('؛ ')}
                      </p>
                    )}

                    {d.scenarios?.length > 0 && (
                      <details className="mt-2 rounded-lg border border-[#2a2e39] px-2.5 py-2">
                        <summary className="text-[10px] text-gray-300 cursor-pointer">دیدن سناریوهای متصل</summary>
                        <div className="mt-2 space-y-1">
                          {d.scenarios.map((sc: any) => (
                            <div key={sc.id} className="flex items-center justify-between gap-2 text-[10px] text-gray-400">
                              <span className="truncate">{sc.title}</span>
                              <span className="shrink-0">{sc.status} · {num(sc.attempts)} سابقه</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className={`text-[10px] ${blocked ? 'text-amber-300' : 'text-gray-500'}`}>
                        {d.exerciseCount > 0
                          ? 'ابتدا ارتباط این دیتاست را از تمرین‌ها بردار.'
                          : forceCleanup
                            ? 'حالت تست فعال است؛ سناریوها و تمام نتایج آزمایشی متصل حذف می‌شوند.'
                            : d.attemptCount > 0
                              ? 'برای حفظ نتایج کاربران حذف نمی‌شود؛ موارد فقط آرشیوی به‌صورت پیش‌فرض مخفی‌اند.'
                              : d.scenarioCount > 0
                                ? 'با حذف دیتاست، سناریوهای بدون سابقه‌ی متصل هم حذف می‌شوند.'
                                : 'بدون وابستگی و آماده حذف است.'}
                      </p>
                      <button
                        disabled={busyId === d.id || blocked}
                        onClick={() => removeDataset(d)}
                        className="flex shrink-0 items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-[10px] text-red-400 hover:bg-red-500/10 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer">
                        <Trash2 className="h-3 w-3" /> {busyId === d.id ? 'در حال حذف…' : forceCleanup ? 'حذف کامل تستی' : d.scenarioCount > 0 ? 'حذف کامل' : 'حذف'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Panel>
  );
}


function ScenarioStudio({ api, scenarioId, onNew }: { api: Api; scenarioId: string | null; onNew: () => void }) {
  const datasets = useResource<any>(api, '/datasets');
  const courses = useResource<any>(api, '/courses');
  const options = useResource<any>(api, '/history/options');
  const [datasetId, setDatasetId] = useState('');
  const [candles, setCandles] = useState<any[]>([]);
  const [loadingChart, setLoadingChart] = useState(false);
  const [title, setTitle] = useState(''); const [description, setDescription] = useState('');
  const [behavior, setBehavior] = useState('fomo'); const [lessonId, setLessonId] = useState('');
  const [difficulty, setDifficulty] = useState('medium'); const [passThreshold, setPassThreshold] = useState(70);
  const [maxBars, setMaxBars] = useState<number | ''>(''); const [contextBars, setContextBars] = useState(60);
  const [startIndex, setStartIndex] = useState(0); const [endIndex, setEndIndex] = useState(1);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<0 | 1 | 2 | 3>(0);
  const [criticalPoints, setCriticalPoints] = useState<any[]>([]); const [violations, setViolations] = useState<any[]>([]);
  const [weights, setWeights] = useState({ skill: 35, discipline: 25, riskManagement: 25, outcome: 15 });
  const [selectedRuleId, setSelectedRuleId] = useState(''); const [dirty, setDirty] = useState(false);
  const [loadingScenario, setLoadingScenario] = useState(false);
  const [placingCriticalPoint, setPlacingCriticalPoint] = useState(false);
  useEffect(() => { const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);
  const rows = datasets.data?.datasets ?? [];
  const lessons = (courses.data?.courses ?? []).flatMap((c: any) => c.lessons ?? []);
  const chosen = rows.find((d: any) => d.id === datasetId);
  const min = options.data?.minCandles ?? 20;
  const selected = endIndex - startIndex + 1;
  const validRange = (value: any, integer = false) => value
    && Number.isFinite(Number(value.start))
    && Number.isFinite(Number(value.end))
    && Number(value.start) <= Number(value.end)
    && (!integer || (
      Number.isInteger(Number(value.start))
      && Number.isInteger(Number(value.end))
      && Number(value.start) >= 0
      && Number(value.end) < candles.length
    ));
  const rulesComplete = criticalPoints.every((point) =>
    Boolean(point.title?.trim())
    && Boolean(point.descriptionFa?.trim())
    && Boolean(point.testedBehavior)
    && validRange(point.candleRange, true)
    && (point.acceptableDecisions ?? []).every((decision: any) =>
      ['BUY', 'SELL', 'CLOSE', 'STAY_OUT'].includes(decision.action)
      && validRange(decision.candleRange, true)
      && validRange(decision.priceRange)
      && validRange(decision.stopLossRange)
      && validRange(decision.takeProfitRange)
      && Number.isFinite(Number(decision.maxRisk))
      && Number(decision.maxRisk) >= 0
      && Number.isFinite(Number(decision.score))
      && Boolean(decision.educationalMessageFa?.trim())))
    && violations.every((violation) =>
      Boolean(violation.type?.trim())
      && ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(violation.severity)
      && validRange(violation.candleRange, true)
      && Number.isFinite(Number(violation.penalty))
      && Number.isFinite(Number(violation.scoreCap))
      && Boolean(violation.educationalMessageFa?.trim()));
  const checklistItems = [
    { key: 'datasetRange', label: 'بازه معتبر دیتاست', ok: candles.length > 0 && startIndex >= 0 && endIndex < candles.length && startIndex < endIndex },
    { key: 'lesson', label: 'درس مرتبط', ok: Boolean(lessonId) },
    { key: 'context', label: 'توضیح سناریو و کندل‌های زمینه', ok: contextBars > 0 && Boolean(description.trim()) },
    { key: 'criticalPoint', label: 'حداقل یک نقطه حساس', ok: criticalPoints.length > 0 },
    { key: 'acceptableDecision', label: 'حداقل یک تصمیم قابل قبول', ok: criticalPoints.some((point) => point.acceptableDecisions?.length > 0) },
    { key: 'weights', label: 'قوانین و مجموع وزن‌های امتیازدهی', ok: rulesComplete && Object.values(weights).reduce((a, b) => a + Number(b), 0) === 100 },
    { key: 'passThreshold', label: 'حد قبولی بین 0 تا 100', ok: passThreshold >= 0 && passThreshold <= 100 },
    {
      key: 'educationalMessages',
      label: 'پیام‌های آموزشی فارسی',
      ok: criticalPoints.length > 0
        && criticalPoints.every((point) => Boolean(point.descriptionFa?.trim())
          && (point.acceptableDecisions ?? []).every((decision: any) => Boolean(decision.educationalMessageFa?.trim())))
        && violations.every((violation) => Boolean(violation.educationalMessageFa?.trim())),
    },
  ];
  const checklistCompleted = checklistItems.filter((item) => item.ok).length;
  const checklistReady = checklistCompleted === checklistItems.length;
  const errors = [
    !title.trim() && 'عنوان فارسی را بنویس.', !behavior && 'رفتار هدف را انتخاب کن.', !lessonId && 'درس مرتبط را انتخاب کن.',
    !datasetId && 'دیتاست را انتخاب کن.', datasetId && !chosen?.quality?.acceptable && 'کیفیت این دیتاست برای سناریوی قابل اتکا کافی نیست.',
    startIndex >= endIndex && 'نقطه شروع باید پیش از پایان باشد.',
    selected < min && `حداقل ${num(min)} کندل برای سناریو لازم است.`,
    endIndex >= candles.length && 'بازه خارج از دیتاست است.',
    Object.values(weights).reduce((a, b) => a + b, 0) !== 100 && 'مجموع وزن‌ها باید دقیقاً 100 باشد.',
  ].filter(Boolean) as string[];
  const choose = async (id: string) => {
    setDatasetId(id); setMessage(null); setCandles([]);
    if (!id) return;
    setLoadingChart(true);
    try {
      const result = await api(`/datasets/${id}/candles`);
      // Let React paint the loading state before handing a large array to the chart.
      await new Promise((resolve) => requestAnimationFrame(resolve));
      setCandles(result.candles ?? []);
      const length = result.candles?.length ?? 0;
      const start = Math.min(Math.max(10, Math.floor(length * .15)), Math.max(0, length - min));
      setStartIndex(start); setContextBars(60); setEndIndex(Math.min(length - 1, start + Math.max(min - 1, 30)));
    } catch (e: any) { setMessage(e.message); } finally { setLoadingChart(false); }
  };
  useEffect(() => {
    if (!scenarioId) return;
    let cancelled = false;
    const loadScenario = async () => {
      setLoadingScenario(true); setMessage(null); setCandles([]);
      try {
        const result = await api(`/scenarios/${scenarioId}`);
        const scenario = result.scenario;
        if (scenario.status !== 'DRAFT') throw new Error('فقط پیش‌نویس را می‌توان مستقیم در استودیو ویرایش کرد.');
        const datasetResult = await api(`/datasets/${scenario.datasetId}/candles`);
        if (cancelled) return;
        setDatasetId(scenario.datasetId);
        setCandles(datasetResult.candles ?? []);
        setTitle(scenario.title ?? '');
        setDescription(scenario.description ?? '');
        setBehavior(scenario.testedBehavior ?? 'fomo');
        setLessonId(scenario.lessonId ?? '');
        setDifficulty(scenario.difficulty ?? 'medium');
        setPassThreshold(Number(scenario.passThreshold ?? 70));
        setMaxBars(scenario.maxBars ?? '');
        setContextBars(Number(scenario.contextBars ?? 60));
        setStartIndex(Number(scenario.startIndex ?? 0));
        setEndIndex(Number(scenario.endIndex ?? 1));
        setCriticalPoints(Array.isArray(scenario.criticalPoints) ? scenario.criticalPoints : []);
        setViolations(Array.isArray(scenario.violations) ? scenario.violations : []);
        setWeights(scenario.scoringWeights ?? { skill: 35, discipline: 25, riskManagement: 25, outcome: 15 });
        setSelectedRuleId(scenario.criticalPoints?.[0]?.ruleId ?? '');
        setDirty(false);
      } catch (e: any) {
        if (!cancelled) setMessage(e.message);
      } finally {
        if (!cancelled) setLoadingScenario(false);
      }
    };
    loadScenario();
    return () => { cancelled = true; };
  }, [api, scenarioId]);

  const addCriticalPoint = (index: number) => {
    const ruleId = `cp_${crypto.randomUUID()}`;
    setCriticalPoints((old) => [...old, {
      ruleId,
      title: `نقطه حساس ${old.length + 1}`,
      descriptionFa: '',
      testedBehavior: behavior,
      importance: 3,
      candleRange: { start: index, end: Math.min(index + 1, candles.length - 1) },
      acceptableDecisions: [],
    }]);
    setSelectedRuleId(ruleId);
    setPlacingCriticalPoint(false);
    setDirty(true);
    setMessage('نقطه حساس ساخته شد. حالا در بخش «قوانین ارزیابی» توضیح و تصمیم قابل قبول را وارد کن.');
    window.setTimeout(() => document.getElementById('scenario-rule-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };

  const startNew = () => {
    setDatasetId(''); setCandles([]); setTitle(''); setDescription('');
    setBehavior('fomo'); setLessonId(''); setDifficulty('medium'); setPassThreshold(70);
    setMaxBars(''); setContextBars(60); setStartIndex(0); setEndIndex(1);
    setCriticalPoints([]); setViolations([]);
    setWeights({ skill: 35, discipline: 25, riskManagement: 25, outcome: 15 });
    setSelectedRuleId(''); setMessage(null); setDirty(false); setPlacingCriticalPoint(false);
    onNew();
  };

  const save = async () => {
    if (errors.length) return; setBusy(true); setMessage(null);
    try {
      const payload = { datasetId, title: title.trim(), description: description.trim(), testedBehavior: behavior, lessonId, difficulty, passThreshold, maxBars: maxBars || null, contextBars, startIndex, endIndex, criticalPoints, violations, scoringWeights: weights };
      await api(scenarioId ? `/scenarios/${scenarioId}` : '/scenarios', {
        method: scenarioId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setMessage(scenarioId
        ? 'پیش‌نویس با موفقیت به‌روزرسانی شد؛ وضعیت چک‌لیست هم تازه شد.'
        : 'سناریو با موفقیت به‌صورت پیش‌نویس ذخیره شد؛ هنوز منتشر نشده است.');
      setDirty(false);
    } catch (e: any) { setMessage(e.message); } finally { setBusy(false); }
  };
  return <div className="space-y-3" data-testid="scenario-studio">
    <Panel title={scenarioId ? 'Scenario Studio · تکمیل و ویرایش پیش‌نویس' : 'Scenario Studio · ساخت تصویری سناریو'} action={
      <div className="flex items-center gap-2">
        {scenarioId && <button type="button" onClick={startNew} className="rounded-lg border border-[#2a2e39] px-2.5 py-1.5 text-[10px] text-gray-300 hover:text-white cursor-pointer">سناریوی جدید</button>}
        <span className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px] text-amber-300">{scenarioId ? 'ویرایش DRAFT' : 'فقط DRAFT'}</span>
      </div>
    }>
      <p className="text-[11px] leading-6 text-gray-400">{loadingScenario ? 'در حال بارگذاری پیش‌نویس…' : 'ابتدا دیتاست را انتخاب کنید، سپس دستگیره‌های سبز و قرمز را مستقیماً روی چارت بکشید.'}</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((d: any) => <button type="button" key={d.id} onClick={() => choose(d.id)} className={`rounded-xl border p-3 text-right ${datasetId === d.id ? 'border-amber-400 bg-amber-400/10' : 'border-[#2a2e39] bg-[#131722]'}`}>
          <b className="text-xs">{d.symbol} · {d.title}</b><p className="mt-1 text-[10px] text-gray-400">{d.source || 'نامشخص'} · {num(d.timeframe)} دقیقه · {num(d.candleCount)} کندل</p>
          <p className="mt-1 text-[10px] text-gray-500">{dateLabel(new Date(d.startTime * 1000).toISOString())} تا {dateLabel(new Date(d.endTime * 1000).toISOString())}</p>
          <span className={d.quality?.acceptable ? 'text-emerald-400 text-[10px]' : 'text-red-400 text-[10px]'}>{d.quality?.acceptable ? `کیفیت: آماده · ${num(Math.round(d.quality.coverageRatio * 100))}٪ پوشش` : 'کیفیت: ناکافی'}</span>
        </button>)}
      </div>
    </Panel>
    {datasetId && <Panel title={loadingChart ? 'در حال آماده‌سازی چارت…' : `انتخاب بازه · ${chosen?.title ?? ''}`}>
      {loadingChart ? <div className="h-72 animate-pulse rounded-xl bg-[#131722]" /> : candles.length > 1 && <ScenarioRangeChart
        candles={candles}
        startIndex={startIndex}
        endIndex={endIndex}
        contextBars={contextBars}
        criticalPoints={criticalPoints}
        selectedRuleId={selectedRuleId}
        placementMode={placingCriticalPoint}
        onChartClick={addCriticalPoint}
        onChange={(s, e) => { setStartIndex(s); setEndIndex(e); setDirty(true); }}
      />}
      <div className={`mt-2 flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${placingCriticalPoint ? 'border-fuchsia-400/60 bg-fuchsia-500/10' : 'border-[#2a2e39] bg-[#131722]'}`}>
        <div>
          <p className={`text-[11px] font-bold ${placingCriticalPoint ? 'text-fuchsia-200' : 'text-gray-200'}`}>
            {placingCriticalPoint ? 'حالت انتخاب فعال است؛ یک‌بار روی کندل موردنظر کلیک کن.' : 'برای تعریف لحظه مهم، ابتدا حالت انتخاب را فعال کن.'}
          </p>
          <p className="mt-1 text-[10px] text-gray-400">بعد از انتخاب کندل، فرم نقطه حساس و تصمیم قابل قبول پایین صفحه باز می‌شود.</p>
        </div>
        <button type="button" onClick={() => setPlacingCriticalPoint((value) => !value)}
          className={`shrink-0 rounded-lg px-3 py-2 text-[11px] font-bold cursor-pointer ${placingCriticalPoint ? 'bg-fuchsia-400 text-slate-950' : 'border border-fuchsia-500/40 text-fuchsia-300 hover:bg-fuchsia-500/10'}`}>
          {placingCriticalPoint ? 'لغو انتخاب' : '+ افزودن نقطه حساس روی چارت'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="text-[10px] text-gray-400">startIndex<NumberInput aria-label="startIndex" value={startIndex} onChange={(e) => setStartIndex(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#2a2e39] bg-[#131722] p-2 text-white" /></label>
        <label className="text-[10px] text-gray-400">endIndex<NumberInput aria-label="endIndex" value={endIndex} onChange={(e) => setEndIndex(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#2a2e39] bg-[#131722] p-2 text-white" /></label>
        <label className="text-[10px] text-gray-400">کندل زمینه<NumberInput min="0" max={startIndex} value={contextBars} onChange={(e) => setContextBars(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#2a2e39] bg-[#131722] p-2 text-white" /></label>
        <div className="rounded-lg bg-[#131722] p-2 text-[11px]"><b>{num(selected)} کندل</b><p className="mt-1 text-gray-400">مدت: {num(selected * (chosen?.timeframe ?? 1))} دقیقه</p></div>
      </div>
    </Panel>}
    {datasetId && <ScenarioRuleEditor points={criticalPoints} setPoints={(value: any[]) => { setCriticalPoints(value); setDirty(true); }} selected={selectedRuleId} setSelected={setSelectedRuleId} violations={violations} setViolations={(value: any[]) => { setViolations(value); setDirty(true); }} weights={weights} setWeights={(value: any) => { setWeights(value); setDirty(true); }} candleCount={candles.length} candles={candles} />}
    <Panel title="آمادگی برای انتشار" action={
      <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${checklistReady ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-300'}`}>
        {num(checklistCompleted)} از {num(checklistItems.length)} تکمیل
      </span>
    }>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#131722]">
        <div className={`h-full rounded-full transition-all ${checklistReady ? 'bg-emerald-400' : 'bg-amber-400'}`}
          style={{ width: `${(checklistCompleted / checklistItems.length) * 100}%` }} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {checklistItems.map((item) => (
          <div key={item.key} className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[10px] ${item.ok
            ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-300'
            : 'border-amber-500/25 bg-amber-500/5 text-amber-200'}`}>
            {item.ok ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
            {item.label}
          </div>
        ))}
      </div>
      <p className="text-[10px] leading-relaxed text-gray-400">
        پیش‌نویس را هر زمان می‌توانی ذخیره کنی؛ انتشار فقط وقتی فعال می‌شود که هر ۸ مورد سبز باشند.
      </p>
    </Panel>
    <Panel title="اطلاعات پایه سناریو"><div className="grid gap-2 sm:grid-cols-2">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان فارسی *" className="rounded-lg border border-[#2a2e39] bg-[#131722] p-2.5 text-xs" />
      <select value={behavior} onChange={(e) => setBehavior(e.target.value)} className="rounded-lg border border-[#2a2e39] bg-[#131722] p-2.5 text-xs">{BEHAVIORS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select>
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="توضیح کوتاه" className="rounded-lg border border-[#2a2e39] bg-[#131722] p-2.5 text-xs sm:col-span-2" />
      <select value={lessonId} onChange={(e) => setLessonId(e.target.value)} className="rounded-lg border border-[#2a2e39] bg-[#131722] p-2.5 text-xs"><option value="">درس مرتبط *</option>{lessons.map((l: any) => <option value={l.id} key={l.id}>{l.title}</option>)}</select>
      <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="rounded-lg border border-[#2a2e39] bg-[#131722] p-2.5 text-xs"><option value="easy">آسان</option><option value="medium">متوسط</option><option value="hard">سخت</option></select>
      <label className="text-[10px] text-gray-400">حد قبولی<NumberInput min="0" max="100" value={passThreshold} onChange={(e) => setPassThreshold(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[#2a2e39] bg-[#131722] p-2 text-white" /></label>
      <label className="text-[10px] text-gray-400">حداکثر زمان / کندل<NumberInput value={maxBars} onChange={(e) => setMaxBars(e.target.value ? Number(e.target.value) : '')} className="mt-1 w-full rounded-lg border border-[#2a2e39] bg-[#131722] p-2 text-white" /></label>
    </div>
    {errors.length > 0 && <ul className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-[11px] text-red-300">{errors.map((e) => <li key={e}>• {e}</li>)}</ul>}
    {message && <p className={`rounded-lg p-3 text-[11px] ${message.includes('موفقیت') ? 'bg-emerald-500/10 text-emerald-300' : 'bg-red-500/10 text-red-300'}`}>{message}</p>}
    <div className="flex flex-col gap-2 sm:flex-row"><button disabled={errors.length > 0 || busy} onClick={save} className="flex-1 rounded-lg bg-amber-400 p-2.5 text-xs font-black text-slate-900 disabled:opacity-30">{busy ? 'در حال ذخیره…' : scenarioId ? 'ذخیره تغییرات پیش‌نویس' : 'ذخیره به‌صورت DRAFT'}</button><button disabled={errors.length > 0} onClick={() => setPreview(1)} className="flex-1 rounded-lg border border-sky-500/40 p-2.5 text-xs text-sky-300 disabled:opacity-30">پیش‌نمایش به‌عنوان کاربر</button></div>
    </Panel>
    {preview > 0 && <div role="dialog" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3"><div className="w-full max-w-lg rounded-2xl border border-[#2a2e39] bg-[#1e222d] p-5 text-center">
      <div className="mb-4 flex justify-center gap-2 text-[10px]">{['مشاهده زمینه', 'ثبت برنامه', 'میدان تصمیم'].map((s, i) => <span key={s} className={`rounded-full px-2 py-1 ${preview === i + 1 ? 'bg-sky-500 text-white' : 'bg-[#131722] text-gray-500'}`}>{s}</span>)}</div>
      <h3 className="font-black">{preview === 1 ? 'کندل‌های زمینه' : preview === 2 ? 'برنامه‌ی معاملاتی‌ات را ثبت کن' : 'میدان تصمیم آغاز شد'}</h3><p className="my-4 text-xs text-gray-400">این پیش‌نمایش آزمایشی است و هیچ Attempt، امتیاز یا پیشرفت درسی ایجاد نمی‌کند.</p>
      <div className="flex gap-2"><button onClick={() => setPreview(0)} className="flex-1 rounded-lg border border-[#2a2e39] p-2 text-xs">بستن</button>{preview < 3 && <button onClick={() => setPreview((preview + 1) as any)} className="flex-1 rounded-lg bg-sky-500 p-2 text-xs font-bold">مرحله بعد</button>}</div>
    </div></div>}
  </div>;
}

function ScenarioRuleEditor({ points, setPoints, selected, setSelected, violations, setViolations, weights, setWeights, candleCount, candles }: any) {
  const updatePoint = (ruleId: string, patch: any) =>
    setPoints(points.map((point: any) => point.ruleId === ruleId ? { ...point, ...patch } : point));
  const updateDecision = (point: any, index: number, patch: any) => {
    const decisions = [...(point.acceptableDecisions ?? [])];
    decisions[index] = { ...decisions[index], ...patch };
    updatePoint(point.ruleId, { acceptableDecisions: decisions });
  };
  const removeDecision = (point: any, index: number) =>
    updatePoint(point.ruleId, { acceptableDecisions: point.acceptableDecisions.filter((_: any, i: number) => i !== index) });
  const addDecision = (point: any) => {
    const candle = candles?.[point.candleRange.start] ?? {};
    const low = Number(candle.low ?? candle.close ?? 0);
    const high = Number(candle.high ?? candle.close ?? low);
    const spread = Math.max(high - low, Math.abs(high || 1) * 0.001);
    updatePoint(point.ruleId, {
      acceptableDecisions: [...(point.acceptableDecisions ?? []), {
        ruleId: `decision_${crypto.randomUUID()}`,
        action: 'BUY',
        candleRange: { ...point.candleRange },
        priceRange: { start: low, end: high },
        maxRisk: 1,
        stopLossRange: { start: low - spread, end: low },
        takeProfitRange: { start: high, end: high + spread * 2 },
        score: 20,
        educationalMessageFa: '',
      }],
    });
  };
  const actionLabel: Record<string, string> = {
    BUY: 'خرید',
    SELL: 'فروش',
    CLOSE: 'بستن معامله',
    STAY_OUT: 'عدم معامله',
  };

  return <div id="scenario-rule-editor">
    <Panel title="قوانین ارزیابی سناریو" action={
      <span className="text-[10px] text-gray-400">{num(points.length)} نقطه حساس · {num(points.reduce((sum: number, point: any) => sum + (point.acceptableDecisions?.length ?? 0), 0))} تصمیم قابل قبول</span>
    }>
      {points.length === 0 ? (
        <div className="rounded-xl border border-dashed border-fuchsia-500/30 bg-fuchsia-500/5 p-4 text-center">
          <p className="text-[11px] font-bold text-fuchsia-200">هنوز نقطه حساسی ساخته نشده است.</p>
          <p className="mt-1 text-[10px] text-gray-400">بالای صفحه دکمه «افزودن نقطه حساس روی چارت» را بزن و سپس یک‌بار روی کندل کلیک کن.</p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[1fr_2fr]">
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-gray-400">۱. نقطه حساس را انتخاب کن</p>
            {points.map((point: any) => (
              <button type="button" key={point.ruleId} onClick={() => setSelected(point.ruleId)}
                className={`w-full rounded-lg border p-2 text-right text-xs cursor-pointer ${selected === point.ruleId ? 'border-fuchsia-400 bg-fuchsia-500/10' : 'border-[#2a2e39]'}`}>
                <b>{point.title}</b>
                <small className="block text-gray-400">کندل {num(point.candleRange.start)} تا {num(point.candleRange.end)} · {num(point.acceptableDecisions?.length ?? 0)} تصمیم</small>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {!selected && <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[10px] text-amber-200">برای ویرایش، یکی از نقاط حساس سمت راست را انتخاب کن.</p>}
            {points.filter((point: any) => point.ruleId === selected).map((point: any) => (
              <div key={point.ruleId} className="space-y-4 rounded-xl bg-[#131722] p-3">
                <section>
                  <p className="mb-2 text-[11px] font-black text-fuchsia-200">۲. مشخصات نقطه حساس</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="text-[10px] text-gray-400">عنوان نقطه حساس
                      <input value={point.title} onChange={(event) => updatePoint(point.ruleId, { title: event.target.value })} className="mt-1 w-full rounded border border-[#2a2e39] bg-[#0f131c] p-2 text-white" />
                    </label>
                    <label className="text-[10px] text-gray-400">رفتار مورد سنجش
                      <input value={point.testedBehavior} onChange={(event) => updatePoint(point.ruleId, { testedBehavior: event.target.value })} className="mt-1 w-full rounded border border-[#2a2e39] bg-[#0f131c] p-2 text-white" />
                    </label>
                    <label className="text-[10px] text-gray-400 sm:col-span-2">توضیح آموزشی این لحظه
                      <textarea value={point.descriptionFa} onChange={(event) => updatePoint(point.ruleId, { descriptionFa: event.target.value })} placeholder="مثلاً: بعد از شکست، منتظر تثبیت قیمت بمان." className="mt-1 w-full rounded border border-[#2a2e39] bg-[#0f131c] p-2 text-white" />
                    </label>
                    <label className="text-[10px] text-gray-400">شروع محدوده
                      <NumberInput min="0" max={candleCount - 1} value={point.candleRange.start} onChange={(event) => updatePoint(point.ruleId, { candleRange: { ...point.candleRange, start: Number(event.target.value) } })} className="mt-1 w-full rounded bg-[#0f131c] p-2 text-white" />
                    </label>
                    <label className="text-[10px] text-gray-400">پایان محدوده
                      <NumberInput min="0" max={candleCount - 1} value={point.candleRange.end} onChange={(event) => updatePoint(point.ruleId, { candleRange: { ...point.candleRange, end: Number(event.target.value) } })} className="mt-1 w-full rounded bg-[#0f131c] p-2 text-white" />
                    </label>
                    <label className="text-[10px] text-gray-400 sm:col-span-2">درجه اهمیت: {num(point.importance)}
                      <input type="range" min="1" max="5" value={point.importance} onChange={(event) => updatePoint(point.ruleId, { importance: Number(event.target.value) })} className="mt-1 w-full" />
                    </label>
                  </div>
                </section>

                <section className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-black text-emerald-300">۳. تصمیم‌های قابل قبول</p>
                      <p className="mt-1 text-[10px] text-gray-400">کاری که کاربر در این لحظه مجاز است انجام دهد را تعریف کن.</p>
                    </div>
                    <button type="button" onClick={() => addDecision(point)} className="shrink-0 rounded-lg bg-emerald-500 px-3 py-2 text-[10px] font-black text-slate-950 cursor-pointer">
                      + افزودن تصمیم قابل قبول
                    </button>
                  </div>

                  {(point.acceptableDecisions ?? []).length === 0 && (
                    <p className="mt-3 rounded-lg border border-dashed border-emerald-500/30 p-3 text-center text-[10px] text-emerald-200">
                      هنوز تصمیمی تعیین نشده؛ روی دکمه بالا بزن.
                    </p>
                  )}

                  <div className="mt-3 space-y-3">
                    {(point.acceptableDecisions ?? []).map((decision: any, index: number) => (
                      <div key={decision.ruleId} className="rounded-lg border border-emerald-500/20 bg-[#0f131c] p-3">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <b className="text-[11px] text-emerald-300">تصمیم {num(index + 1)}: {actionLabel[decision.action] ?? decision.action}</b>
                          <button type="button" onClick={() => removeDecision(point, index)} className="text-[10px] text-red-300 hover:text-red-200 cursor-pointer">حذف تصمیم</button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <label className="text-[10px] text-gray-400 sm:col-span-2">نوع تصمیم
                            <select value={decision.action} onChange={(event) => updateDecision(point, index, { action: event.target.value })} className="mt-1 w-full rounded bg-[#131722] p-2 text-white">
                              {Object.entries(actionLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                          </label>
                          {[
                            ['شروع مجاز', 'candleRange', 'start'],
                            ['پایان مجاز', 'candleRange', 'end'],
                            ['کمینه ورود', 'priceRange', 'start'],
                            ['بیشینه ورود', 'priceRange', 'end'],
                            ['کمینه حد ضرر', 'stopLossRange', 'start'],
                            ['بیشینه حد ضرر', 'stopLossRange', 'end'],
                            ['کمینه حد سود', 'takeProfitRange', 'start'],
                            ['بیشینه حد سود', 'takeProfitRange', 'end'],
                          ].map(([label, key, edge]) => (
                            <label key={label} className="text-[10px] text-gray-400">{label}
                              <NumberInput value={decision[key][edge]} onChange={(event) => updateDecision(point, index, { [key]: { ...decision[key], [edge]: Number(event.target.value) } })} className="mt-1 w-full rounded bg-[#131722] p-2 text-white" />
                            </label>
                          ))}
                          <label className="text-[10px] text-gray-400">حداکثر ریسک (%)
                            <NumberInput min="0" value={decision.maxRisk} onChange={(event) => updateDecision(point, index, { maxRisk: Number(event.target.value) })} className="mt-1 w-full rounded bg-[#131722] p-2 text-white" />
                          </label>
                          <label className="text-[10px] text-gray-400">امتیاز
                            <NumberInput value={decision.score} onChange={(event) => updateDecision(point, index, { score: Number(event.target.value) })} className="mt-1 w-full rounded bg-[#131722] p-2 text-white" />
                          </label>
                          <label className="text-[10px] text-gray-400 sm:col-span-4">پیام آموزشی فارسی
                            <textarea value={decision.educationalMessageFa} onChange={(event) => updateDecision(point, index, { educationalMessageFa: event.target.value })} placeholder="مثلاً: ورود بعد از تأیید، تصمیم منضبط و قابل قبول بود." className="mt-1 w-full rounded bg-[#131722] p-2 text-white" />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <button type="button" onClick={() => { setPoints(points.filter((item: any) => item.ruleId !== point.ruleId)); setSelected(''); }}
                  className="rounded-lg border border-red-500/30 px-3 py-2 text-[10px] text-red-300 cursor-pointer">حذف این نقطه حساس</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 rounded-xl border border-[#2a2e39] p-3">
        <b className="text-xs">وزن‌های امتیازدهی (مجموع: {num(Object.values(weights).reduce((sum: any, value: any) => sum + value, 0) as number)})</b>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[['skill', 'مهارت'], ['discipline', 'انضباط'], ['riskManagement', 'مدیریت ریسک'], ['outcome', 'نتیجه']].map(([key, label]) => (
            <label key={key} className="text-[10px]">{label}
              <NumberInput min="0" value={weights[key]} onChange={(event) => setWeights({ ...weights, [key]: Number(event.target.value) })} className="w-full rounded bg-[#131722] p-2" />
            </label>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <button type="button" onClick={() => setViolations([...violations, { ruleId: `violation_${crypto.randomUUID()}`, type: 'OVER_RISK', candleRange: { start: 0, end: Math.max(0, candleCount - 1) }, severity: 'HIGH', penalty: 10, scoreCap: 80, educationalMessageFa: '' }])} className="rounded border border-red-500/30 px-3 py-2 text-xs text-red-300 cursor-pointer">افزودن تخلف</button>
        {violations.map((violation: any, index: number) => (
          <div key={violation.ruleId} className="mt-2 grid gap-2 rounded bg-red-500/5 p-2 sm:grid-cols-4">
            <input value={violation.type} onChange={(event) => { const next = [...violations]; next[index] = { ...violation, type: event.target.value }; setViolations(next); }} placeholder="نوع تخلف" className="rounded bg-[#131722] p-2" />
            <select value={violation.severity} onChange={(event) => { const next = [...violations]; next[index] = { ...violation, severity: event.target.value }; setViolations(next); }} className="rounded bg-[#131722] p-2">{['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((value) => <option key={value}>{value}</option>)}</select>
            <NumberInput value={violation.penalty} onChange={(event) => { const next = [...violations]; next[index] = { ...violation, penalty: Number(event.target.value) }; setViolations(next); }} placeholder="جریمه" className="rounded bg-[#131722] p-2" />
            <NumberInput value={violation.scoreCap} onChange={(event) => { const next = [...violations]; next[index] = { ...violation, scoreCap: Number(event.target.value) }; setViolations(next); }} placeholder="سقف نمره" className="rounded bg-[#131722] p-2" />
            <textarea value={violation.educationalMessageFa} onChange={(event) => { const next = [...violations]; next[index] = { ...violation, educationalMessageFa: event.target.value }; setViolations(next); }} placeholder="پیام آموزشی فارسی" className="rounded bg-[#131722] p-2 sm:col-span-4" />
          </div>
        ))}
      </div>
    </Panel>
  </div>;
}

function ScenarioForm({ api, datasets, lessons, options, onDone }: { api: Api; datasets: any[]; lessons: any[]; options: any; onDone: (m: string) => void }) {
  const [datasetId, setDatasetId] = useState('');
  const [title, setTitle] = useState('');
  const [behavior, setBehavior] = useState('fomo');
  const [lessonId, setLessonId] = useState('');
  const [startIndex, setStartIndex] = useState('0');
  const [endIndex, setEndIndex] = useState('');
  const [allowEarlyFinish, setAllowEarlyFinish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const min = options?.minCandles ?? 20;
  const chosen = datasets.find((d) => d.id === datasetId);
  const usable = datasets.filter((d) => (d.candleCount ?? 0) >= min);

  /**
   * 🐛 وقتی دیتاست عوض می‌شود «تا کندل» باید خودش پر شود.
   * قبلاً خالی می‌ماند و ادمین باید حدس می‌زد چه عددی مجاز است — همان جایی که
   * «حداکثر ۱۷» و «حداقل ۲۰» روبه‌روی هم قرار می‌گرفتند و کار قفل می‌شد.
   */
  const pickDataset = (id: string) => {
    setDatasetId(id);
    setError(null);
    const d = datasets.find((x) => x.id === id);
    setStartIndex('0');
    setEndIndex(d?.candleCount ? String(d.candleCount - 1) : '');
  };

  // شمارش همان‌طور که سرور می‌شمارد: هر دو سر بازه داخل حساب‌اند.
  const selected = chosen && endIndex !== '' ? Number(endIndex) - Number(startIndex) + 1 : 0;
  const tooShort = Boolean(chosen) && endIndex !== '' && selected < min;

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      await api('/scenarios', {
        method: 'POST',
        body: JSON.stringify({
          datasetId, lessonId: lessonId || null, title: title.trim(), testedBehavior: behavior,
          startIndex: Number(startIndex), endIndex: Number(endIndex),
          allowEarlyFinish,
        }),
      });
      onDone(`سناریو «${title.trim()}» ساخته شد. تا وقتی منتشر نشده به کاربران نشان داده نمی‌شود.`);
      setTitle(''); setEndIndex('');
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const ready = datasetId && title.trim() && endIndex && !tooShort && !busy;

  return (
    <Panel title="سناریوی تازه">
      {datasets.length === 0 ? (
        <p className="text-[11px] text-gray-400">اول یک دیتاست وارد کن.</p>
      ) : usable.length === 0 ? (
        <p className="text-[11px] text-gray-400 leading-relaxed">
          هیچ‌کدام از دیتاست‌های موجود به {num(min)} کندل نمی‌رسند، پس نمی‌شود از آن‌ها سناریو ساخت.
          یک بازه‌ی بلندتر وارد کن و دیتاست‌های کوتاه را حذف کن.
        </p>
      ) : (
        <>
          <select value={datasetId} onChange={(e) => pickDataset(e.target.value)}
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 cursor-pointer">
            <option value="">— دیتاست را انتخاب کن —</option>
            {/* دیتاست کوتاه پنهان نمی‌شود، غیرفعال می‌شود: اگر ناپدید شود ادمین
                فکر می‌کند واردکردن انجام نشده و دوباره امتحان می‌کند. */}
            {datasets.map((d) => (
              <option key={d.id} value={d.id} disabled={(d.candleCount ?? 0) < min}>
                {d.title} ({d.candleCount} کندل){(d.candleCount ?? 0) < min ? ' — کوتاه‌تر از حد لازم' : ''}
              </option>
            ))}
          </select>

          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان سناریو"
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500" />

          <select value={behavior} onChange={(e) => setBehavior(e.target.value)}
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 cursor-pointer">
            {BEHAVIORS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>

          <select value={lessonId} onChange={(e) => setLessonId(e.target.value)}
            className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2.5 text-[12px] text-white outline-none focus:border-amber-500/50 cursor-pointer">
            <option value="">— بدون درس (سناریوی مستقل) —</option>
            {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-gray-400">از کندل</span>
              <NumberInput value={startIndex} onChange={(e) => setStartIndex(e.target.value)} dir="ltr"
                className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-gray-400">تا کندل{chosen ? ` (حداکثر ${chosen.candleCount - 1})` : ''}</span>
              <NumberInput value={endIndex} onChange={(e) => setEndIndex(e.target.value)} dir="ltr"
                className="w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] font-mono text-white outline-none focus:border-amber-500/50" />
            </label>
          </div>

          <label className="flex items-start gap-2 rounded-lg border border-[#2a2e39] bg-[#131722] p-3 cursor-pointer">
            <input type="checkbox" checked={allowEarlyFinish} onChange={(e) => setAllowEarlyFinish(e.target.checked)} className="mt-0.5" />
            <span className="text-[11px] text-gray-300 leading-5">اجازه‌ی پایان زودهنگام (فقط برای سناریویی که خروج زودتر بخشی از طراحی آن است)</span>
          </label>

          {/* شمارنده‌ی زنده — تا ادمین پیش از زدنِ دکمه بداند چند کندل انتخاب کرده. */}
          {chosen && endIndex !== '' && (
            <p className={`text-[11px] ${tooShort ? 'text-red-400' : 'text-gray-400'}`}>
              {tooShort
                ? `${num(selected)} کندل انتخاب شده؛ دست‌کم ${num(min)} کندل لازم است.`
                : `${num(selected)} کندل انتخاب شده.`}
            </p>
          )}

          {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}

          <button disabled={!ready} onClick={submit}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer">
            {busy ? '…' : 'ساخت سناریو'}
          </button>
        </>
      )}
    </Panel>
  );
}

function ScenarioList({ data, lessons, api, onDone, onEditScenario }: { data: any; lessons: any[]; api: Api; onDone: (m: string) => void; onEditScenario: (id: string) => void }) {
  const rows = data.data?.scenarios ?? [];
  const testCleanup = Boolean(data.data?.capabilities?.testCleanup);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [busyId, setBusyId] = useState<string | null>(null);
  const label = (id: string) => BEHAVIORS.find((b) => b.id === id)?.label ?? id;
  const normalized = query.trim().toLocaleLowerCase('fa');
  const visible = rows.filter((sc: any) => {
    if (status === 'ACTIVE' && sc.status === 'ARCHIVED') return false;
    if (status !== 'ACTIVE' && status !== 'ALL' && sc.status !== status) return false;
    if (!normalized) return true;
    return `${sc.title} ${sc.dataset?.title} ${sc.lesson?.title || ''}`.toLocaleLowerCase('fa').includes(normalized);
  });

  const run = async (id: string, action: () => Promise<any>, success: (result: any) => string) => {
    setBusyId(id);
    try {
      const result = await action();
      onDone(success(result));
    } catch (e: any) {
      onDone(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Panel title="سناریوها" action={<span className="text-[10px] text-gray-400 font-mono">{num(rows.length)}</span>}>
      {!data.data ? <Loading error={data.error} loading={data.loading} /> : rows.length === 0 ? (
        <p className="text-[11px] text-gray-400">هنوز سناریویی ساخته نشده.</p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="flex flex-1 items-center gap-2 rounded-lg border border-[#2a2e39] bg-[#131722] px-2.5 py-2">
              <Search className="h-3.5 w-3.5 text-gray-500" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجوی سناریو، دیتاست یا درس…"
                className="min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-gray-600" />
            </label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}
              className="rounded-lg border border-[#2a2e39] bg-[#131722] px-2.5 py-2 text-[10px] text-white">
              <option value="ACTIVE">فعال‌ها</option>
              <option value="DRAFT">پیش‌نویس‌ها</option>
              <option value="PUBLISHED">منتشرشده‌ها</option>
              <option value="ARCHIVED">آرشیوی‌ها</option>
              <option value="ALL">همه</option>
            </select>
          </div>

          {visible.length === 0 ? <p className="py-3 text-center text-[11px] text-gray-500">موردی پیدا نشد.</p> : (
            <div className="space-y-2">
              {visible.map((sc: any) => {
                const attempts = Number(sc._count?.attempts || 0);
                const draft = sc.status === 'DRAFT';
                const published = sc.status === 'PUBLISHED';
                const archived = sc.status === 'ARCHIVED';
                const busy = busyId === sc.id;
                const checklist = sc.checklist ?? { ok: false, completed: 0, total: 8, missing: ['وضعیت چک‌لیست در دسترس نیست'] };
                const checklistPercent = checklist.total ? (checklist.completed / checklist.total) * 100 : 0;
                return (
                  <div key={sc.id} className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <Flag className={`h-3.5 w-3.5 shrink-0 ${published ? 'text-emerald-400' : archived ? 'text-gray-600' : 'text-amber-400'}`} />
                        <span className="text-[12px] font-bold text-gray-100 truncate">{sc.title}</span>
                      </span>
                      <span className={`shrink-0 rounded-md border px-2 py-1 text-[10px] ${published
                        ? 'border-emerald-500/30 text-emerald-300'
                        : archived ? 'border-gray-700 text-gray-500' : 'border-amber-500/30 text-amber-300'}`}>
                        {published ? 'منتشرشده' : archived ? 'آرشیوی' : 'پیش‌نویس'}
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] text-gray-300">{label(sc.testedBehavior)}</p>
                    <p className="mt-0.5 text-[10px] text-gray-400">
                      {sc.dataset?.title} · کندل {num(sc.startIndex)} تا {num(sc.endIndex)}
                      {' · '}{num(attempts)} سابقه کاربر
                    </p>

                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="text-[10px] text-gray-400">
                        درس مرتبط
                        <select value={sc.lessonId ?? ''} disabled={!draft || busy} onChange={(e) => run(
                          sc.id,
                          () => api(`/scenarios/${sc.id}`, { method: 'PUT', body: JSON.stringify({ lessonId: e.target.value || null }) }),
                          () => 'درس سناریو به‌روز شد.',
                        )} className="mt-1 w-full bg-[#0f131c] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-[10px] text-white disabled:opacity-45">
                          <option value="">بدون درس</option>
                          {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
                        </select>
                      </label>
                      <label className={`mt-5 flex items-center gap-2 text-[10px] ${draft ? 'text-gray-300 cursor-pointer' : 'text-gray-600'}`}>
                        <input type="checkbox" checked={Boolean(sc.allowEarlyFinish)} disabled={!draft || busy} onChange={(e) => run(
                          sc.id,
                          () => api(`/scenarios/${sc.id}`, { method: 'PUT', body: JSON.stringify({ allowEarlyFinish: e.target.checked }) }),
                          () => 'تنظیم پایان زودهنگام به‌روز شد.',
                        )} />
                        پایان زودهنگام مجاز است
                      </label>
                    </div>

                    {draft && (
                      <div className={`mt-3 rounded-lg border p-2.5 ${checklist.ok ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-amber-500/25 bg-amber-500/5'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[10px] font-bold ${checklist.ok ? 'text-emerald-300' : 'text-amber-200'}`}>
                            آمادگی انتشار: {num(checklist.completed)} از {num(checklist.total)}
                          </span>
                          <span className="text-[10px] text-gray-500">{checklist.ok ? 'آماده انتشار' : 'نیاز به تکمیل'}</span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#131722]">
                          <div className={`h-full rounded-full ${checklist.ok ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ width: `${checklistPercent}%` }} />
                        </div>
                        {!checklist.ok && (
                          <div className="mt-2 space-y-1 text-[10px] leading-relaxed text-amber-200">
                            <p>ناقص: {(checklist.missing ?? []).join('، ')}</p>
                            {checklist.error && <p className="text-red-300">خطای دقیق: {checklist.error}</p>}
                          </div>
                        )}
                      </div>
                    )}

                    {!draft && (
                      <p className="mt-2 text-[10px] text-gray-500">
                        نسخه‌های منتشرشده و آرشیوی مستقیم ویرایش نمی‌شوند؛ برای تغییر، یک پیش‌نویس مستقل بساز.
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 mt-2">
                      {draft && (
                        <button disabled={busy || !checklist.ok} title={!checklist.ok ? 'ابتدا موارد ناقص چک‌لیست را تکمیل کن.' : undefined} onClick={() => {
                          if (!confirm('چک‌لیست انتشار در سرور بررسی می‌شود. این پیش‌نویس منتشر شود؟')) return;
                          run(sc.id, () => api(`/scenarios/${sc.id}/publish`, { method: 'POST' }), () => 'نسخه منتشرشده ساخته شد و پیش‌نویس دست‌نخورده ماند.');
                        }} className="flex items-center gap-1 rounded-lg border border-emerald-500/30 px-2.5 py-1.5 text-[10px] text-emerald-300 disabled:opacity-40 cursor-pointer">
                          <Eye className="h-3 w-3" /> {checklist.ok ? 'منتشر کن' : 'انتشار قفل است'}
                        </button>
                      )}
                      {draft && (
                        <button disabled={busy} onClick={() => onEditScenario(sc.id)}
                          className="flex items-center gap-1 rounded-lg border border-amber-500/30 px-2.5 py-1.5 text-[10px] text-amber-300 hover:bg-amber-500/10 disabled:opacity-40 cursor-pointer">
                          <PenLine className="h-3 w-3" /> {checklist.ok ? 'ویرایش در استودیو' : 'تکمیل و ویرایش'}
                        </button>
                      )}
                      <button disabled={busy} onClick={() => run(
                        sc.id,
                        () => api(`/scenarios/${sc.id}/clone`, { method: 'POST' }),
                        () => 'یک پیش‌نویس مستقل ساخته شد.',
                      )} className="rounded-lg border border-sky-500/30 px-2.5 py-1.5 text-[10px] text-sky-300 disabled:opacity-40 cursor-pointer">
                        {draft ? 'کپی به پیش‌نویس' : 'ساخت نسخه جدید'}
                      </button>
                      <button disabled={busy} onClick={() => {
                        const force = testCleanup && attempts > 0;
                        const message = force
                          ? `سناریوی «${sc.title}» و تمام ${num(attempts)} تلاش آزمایشی، رویدادها و معاملات تمرینی آن برای همیشه حذف شوند؟`
                          : attempts > 0
                            ? 'این سناریو سابقه کاربر دارد و به‌جای حذف، آرشیو می‌شود. ادامه می‌دهید؟'
                            : `سناریوی «${sc.title}» برای همیشه حذف شود؟`;
                        if (!confirm(message)) return;
                        run(
                          sc.id,
                          () => api(`/scenarios/${sc.id}${force ? '?force=true' : ''}`, { method: 'DELETE' }),
                          (result) => result.forceDeleted
                            ? `سناریو و ${num(result.removedAttempts)} تلاش آزمایشی حذف شدند.`
                            : result.archived ? 'سناریو به‌دلیل داشتن سابقه آرشیو شد.' : 'سناریو حذف شد.',
                        );
                      }} className="flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-[10px] text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer">
                        <Trash2 className="h-3 w-3" /> {busy ? 'در حال انجام…' : testCleanup && attempts > 0 ? 'حذف کامل تستی' : attempts > 0 ? 'آرشیو' : 'حذف'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

// ══════════════════════════════════════════════
// سلامت سامانه
// ══════════════════════════════════════════════

function ConfigRow({ label, ok, hint }: { label: string; ok: boolean; hint: string }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <div className="flex items-center gap-2 min-w-0">
        {ok ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> : <X className="h-3.5 w-3.5 text-red-400 shrink-0" />}
        <span className="text-[11px] text-gray-200">{label}</span>
      </div>
      <span className={`text-[10px] shrink-0 ${ok ? 'text-emerald-400' : 'text-red-400'}`}>{ok ? 'تنظیم شده' : hint}</span>
    </div>
  );
}

function MarketHistoryPanel({ api }: { api: Api }) {
  const resource = useResource<any>(api, '/market-history/coverage');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const rebuild = async () => {
    setBusy(true); setMessage('');
    try {
      const result = await api('/market-history/backfill', {
        method: 'POST',
        body: JSON.stringify({ days: 365 }),
      });
      const saved = (result.results ?? []).reduce((sum: number, item: any) => sum + Number(item.saved || 0), 0);
      setMessage(`${num(saved)} کندل تاریخی ذخیره شد.`);
      resource.reload();
    } catch (err: any) {
      setMessage(err?.message || 'بازسازی تاریخچه ناموفق بود.');
    } finally {
      setBusy(false);
    }
  };

  const coverage = resource.data?.coverage;
  const range = (item: any) => item?.firstTime
    ? `${new Date(item.firstTime * 1000).toLocaleDateString('fa-IR-u-nu-latn')} تا ${new Date(item.lastTime * 1000).toLocaleDateString('fa-IR-u-nu-latn')}`
    : 'بدون داده';

  return (
    <Panel title="پوشش تاریخچهٔ چارت" action={
      <button onClick={rebuild} disabled={busy}
        className="flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/15 disabled:opacity-50 cursor-pointer">
        <Download className={`h-3 w-3 ${busy ? 'animate-pulse' : ''}`} />
        {busy ? 'در حال دریافت…' : 'بازسازی یک‌ساله'}
      </button>
    }>
      {!coverage ? <Loading error={resource.error} loading={resource.loading} /> : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Stat label="زندهٔ Goldemy" value={num(coverage.live.count)} hint={range(coverage.live)} />
            <Stat label="آرشیو 15 دقیقه" value={num(coverage.archive?.[15]?.count)} hint={range(coverage.archive?.[15])} tone="text-sky-300" />
            <Stat label="آرشیو 1 ساعت" value={num(coverage.archive?.[60]?.count)} hint={range(coverage.archive?.[60])} tone="text-violet-300" />
          </div>
          <p className="text-[10px] text-gray-400 leading-relaxed">
            آرشیو بلندمدت از انس جهانی ساخته می‌شود و فقط برای شکل تاریخی نمودار است؛
            در بازهٔ هم‌پوشان، کندل زندهٔ خود Goldemy همیشه اولویت دارد.
          </p>
          {message && <p className={`text-[11px] ${message.includes('ناموفق') ? 'text-red-300' : 'text-emerald-300'}`}>{message}</p>}
        </>
      )}
    </Panel>
  );
}

function Health({ api }: { api: Api }) {
  const { data, error, loading, reload } = useResource<any>(api, '/health');
  const usage = useResource<any>(api, '/ai-usage');
  if (!data) return <Loading error={error} loading={loading} />;

  return (
    <div className="space-y-3">
      <Panel title="اوراکل قیمت" action={
        <button onClick={reload} className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-white cursor-pointer">
          <RefreshCw className="h-3 w-3" /> تازه‌سازی
        </button>
      }>
        {data.oracle.stale && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2">
            <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0" />
            <p className="text-[11px] text-red-300">قیمت بیش از ۵ دقیقه به‌روز نشده. منبع قیمت را بررسی کن.</p>
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="مظنه" value={num(data.oracle.maznePrice)} />
          <Stat label="هر گرم" value={num(data.oracle.gramPrice)} />
          <Stat label="اونس جهانی" value={num(data.oracle.globalGoldSpot, 2)} />
          <Stat label="دلار" value={num(data.oracle.usdIrtPrice)} />
        </div>
        <p className="text-[10px] text-gray-400">
          آخرین به‌روزرسانی: {data.oracle.lastTickTime ? timeLabel(new Date(data.oracle.lastTickTime).toISOString()) : 'هرگز'}
        </p>
      </Panel>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="اتصال زنده" value={num(data.websocket.connected)} tone="text-emerald-400" />
        <Stat label="کندل ذخیره‌شده" value={num(data.tables.candles)} />
        <Stat label="پیمان ثبت‌شده" value={num(data.tables.plans)} />
        <Stat label="تعهد ثبت‌شده" value={num(data.tables.commitments)} />
      </div>

      <MarketHistoryPanel api={api} />

      <Panel title="پیکربندی">
        {/* ⚠️ فقط «تنظیم شده یا نه» — هیچ‌وقت خودِ مقدار. */}
        <ConfigRow label="کلید Gemini (مربی هوشمند)" ok={data.config.geminiKey} hint="تنظیم نشده — مربی کار نمی‌کند" />
        <ConfigRow label="کلید نواسان (قیمت دلار)" ok={data.config.navasanKey} hint="تنظیم نشده — از منابع رایگان" />
        <ConfigRow label="درگاه پیامک" ok={data.config.smsKey} hint="تنظیم نشده — کد ورود فقط در لاگ" />
        <ConfigRow label={`شماره‌های ادمین (${num(data.config.adminPhones)})`} ok={data.config.adminPhones > 0} hint="تنظیم نشده" />
      </Panel>

      <Panel title="مصرف AI در 30 روز گذشته">
        {!usage.data ? <Loading error={usage.error} loading={usage.loading} /> : (
          <>
            <div className="flex items-center gap-2 mb-2">
              <Brain className="h-3.5 w-3.5 text-purple-300" />
              <span className="text-[12px] font-mono font-black text-purple-300">{num(usage.data.total)}</span>
              <span className="text-[11px] text-gray-400">تحلیل — این تنها بخشی است که هزینه‌ی واقعی دارد</span>
            </div>
            {usage.data.heaviest.length === 0 ? <p className="text-[11px] text-gray-400">هنوز تحلیلی انجام نشده.</p> : (
              <div className="space-y-1">
                {usage.data.heaviest.map((h: any) => (
                  <div key={h.user.id} className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-gray-300">{h.user.phone ?? h.user.id}</span>
                    <span className="text-purple-300 font-mono">{num(h.count)}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}

// ══════════════════════════════════════════════
// سیاهه
// ══════════════════════════════════════════════

const ACTION_LABEL: Record<string, string> = {
  'role.change': 'تغییر نقش',
  'user.reset': 'ریست حساب',
  'user.delete': 'حذف کاربر',
  'announcement.create': 'انتشار اعلان',
  'announcement.toggle': 'روشن/خاموش کردن اعلان',
  'announcement.delete': 'حذف اعلان',
  'market-history.backfill': 'بازسازی تاریخچهٔ چارت',
};

const DETAIL_LABEL: Record<string, string> = {
  from: 'از', to: 'به', role: 'نقش', tradesRemoved: 'معامله‌ی پاک‌شده',
  title: 'عنوان', tone: 'نوع', active: 'وضعیت', id: 'شناسه',
};

const VALUE_WORD: Record<string, string> = {
  admin: 'ادمین', user: 'کاربر', info: 'خبر', warning: 'هشدار', success: 'قابلیت تازه',
};

function detailValue(v: unknown): string {
  if (typeof v === 'boolean') return v ? 'روشن' : 'خاموش';
  if (typeof v === 'number') return num(v);
  const s = String(v);
  return VALUE_WORD[s] ?? s;
}

function AuditLog({ api }: { api: Api }) {
  const [page, setPage] = useState(1);
  const { data, error, loading } = useResource<any>(api, `/audit?page=${page}`);
  if (!data) return <Loading error={error} loading={loading} />;

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-gray-400">
        {num(data.total)} رویداد — هر عملیات تغییردهنده اینجا ثبت می‌شود و پاک‌کردنی نیست.
      </p>
      {data.logs.length === 0 ? (
        <p className="text-[11px] text-gray-400 py-6 text-center">هنوز عملیاتی انجام نشده.</p>
      ) : (
        <div className="space-y-2">
          {data.logs.map((l: any) => (
            <div key={l.id} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-gray-100">{ACTION_LABEL[l.action] ?? l.action}</span>
                <span className="flex items-center gap-1 text-[10px] text-gray-400 shrink-0">
                  <Clock className="h-3 w-3" />{timeLabel(l.createdAt)}
                </span>
              </div>
              <p className="text-[11px] text-gray-400 mt-1">
                <span className="font-mono">{l.actorPhone}</span>
                {l.targetPhone && <> ← <span className="font-mono">{l.targetPhone}</span></>}
              </p>
              {/* جزئیات به‌صورت زوجِ کلید-مقدار، نه JSON خام: در RTL یک رشته‌ی JSON
                  که هم لاتین دارد هم فارسی، به‌هم‌ریخته و ناخوانا رندر می‌شود. */}
              {l.detail && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5">
                  {Object.entries(l.detail as Record<string, unknown>).map(([k, v]) => (
                    <span key={k} className="text-[10px] text-gray-400">
                      {DETAIL_LABEL[k] ?? k}: <span className="text-gray-300">{detailValue(v)}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {data.total > 50 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1.5 rounded-lg bg-[#1e222d] border border-[#2a2e39] text-[11px] text-gray-300 disabled:opacity-30 cursor-pointer">قبلی</button>
          <span className="text-[11px] text-gray-400 font-mono">{num(page)}</span>
          <button disabled={page * 50 >= data.total} onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg bg-[#1e222d] border border-[#2a2e39] text-[11px] text-gray-300 disabled:opacity-30 cursor-pointer">بعدی</button>
        </div>
      )}
    </div>
  );
}
