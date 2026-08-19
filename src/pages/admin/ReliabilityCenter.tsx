/**
 * Goldemy — «سلامت سیستم» (پنل ادمین)
 *
 * ⚠️ این جایگزینِ Sentry نیست — یک داشبوردِ عملیاتیِ ساده روی آن. وضعیت‌ها از
 * سنجه‌های واقعی می‌آیند (server/services/reliability.js: پینگِ دیتابیس،
 * تازگیِ اوراکل، شمارشِ حوادثِ باز)، نه مقادیرِ ثابت.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Activity, AlertTriangle, CheckCircle2, RefreshCw, Server, Database, TrendingUp,
  ShieldCheck, Bot, ExternalLink, X, Clock, Users, Bug,
} from 'lucide-react';
// ⚠️ TEMP — فقط برای تأییدِ زنده‌ی رفعِ باگِ CSP (بعد از تأیید حذف شود؛ ببین SentryVerificationPanel پایین‌تر).
import * as Sentry from '@sentry/react';

type Api = (path: string, init?: RequestInit) => Promise<any>;

const STATUS_STYLE: Record<string, { label: string; dot: string; text: string; ring: string }> = {
  HEALTHY: { label: 'سالم', dot: 'bg-emerald-500', text: 'text-emerald-400', ring: 'border-emerald-500/30 bg-emerald-500/5' },
  DEGRADED: { label: 'کاهش‌کیفیت', dot: 'bg-amber-500', text: 'text-amber-400', ring: 'border-amber-500/30 bg-amber-500/5' },
  CRITICAL: { label: 'بحرانی', dot: 'bg-red-500', text: 'text-red-400', ring: 'border-red-500/30 bg-red-500/5' },
};

const SERVICE_STATUS_STYLE: Record<string, { label: string; className: string }> = {
  healthy: { label: 'سالم', className: 'bg-emerald-500/15 text-emerald-300' },
  degraded: { label: 'کاهش‌کیفیت', className: 'bg-amber-500/15 text-amber-300' },
  critical: { label: 'بحرانی', className: 'bg-red-500/15 text-red-300' },
  not_configured: { label: 'پیکربندی نشده', className: 'bg-gray-500/15 text-gray-400' },
};

const SERVICE_ICON: Record<string, typeof Server> = {
  backend: Server, database: Database, market_data: TrendingUp, auth: ShieldCheck, ai: Bot,
};

const SEVERITY_STYLE: Record<string, string> = {
  CRITICAL: 'border-red-500/40 bg-red-500/10 text-red-300',
  HIGH: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  MEDIUM: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  LOW: 'border-gray-500/40 bg-gray-500/10 text-gray-300',
};

const STATUS_LABEL: Record<string, string> = { NEW: 'جدید', INVESTIGATING: 'در حال بررسی', FIXED: 'رفع‌شده', IGNORED: 'نادیده‌گرفته‌شده' };
const INCIDENT_STATUSES = ['NEW', 'INVESTIGATING', 'FIXED', 'IGNORED'];

const num = (n: number) => new Intl.NumberFormat('fa-IR-u-nu-latn').format(n);
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleString('fa-IR-u-nu-latn', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

function Panel({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[12px] font-black text-gray-100">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function OverallStatus({ status, onRefresh }: { status: string; onRefresh: () => void }) {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.HEALTHY;
  return (
    <div className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${style.ring}`}>
      <div className="flex items-center gap-3">
        <span className={`h-3 w-3 rounded-full ${style.dot} animate-pulse`} />
        <div>
          <p className="text-[10px] text-gray-400">وضعیتِ کلیِ سامانه</p>
          <p className={`text-lg font-black ${style.text}`}>{style.label}</p>
        </div>
      </div>
      <button onClick={onRefresh} className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-white cursor-pointer">
        <RefreshCw className="h-3 w-3" /> تازه‌سازی
      </button>
    </div>
  );
}

function ServicesGrid({ services }: { services: { id: string; label: string; status: string; detail: string }[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {/* فرانت‌اند از سمتِ سرور قابل‌سنجش نیست — همینکه این صفحه رندر شده، خودش
          مدرکِ در حال اجرا بودنِ فرانت‌اند است، نه یک وضعیتِ ساختگی. */}
      <div className="bg-[#131722] border border-[#2a2e39]/60 rounded-xl p-3">
        <div className="flex items-center gap-1.5 mb-1.5">
          <Activity className="h-3.5 w-3.5 text-gray-500" />
          <span className="text-[11px] font-bold text-gray-200">فرانت‌اند</span>
        </div>
        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300">سالم</span>
        <p className="text-[10px] text-gray-500 mt-1">همین صفحه در حال اجراست</p>
      </div>
      {services.map((s) => {
        const Icon = SERVICE_ICON[s.id] ?? Server;
        const style = SERVICE_STATUS_STYLE[s.status] ?? SERVICE_STATUS_STYLE.healthy;
        return (
          <div key={s.id} className="bg-[#131722] border border-[#2a2e39]/60 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Icon className="h-3.5 w-3.5 text-gray-500" />
              <span className="text-[11px] font-bold text-gray-200">{s.label}</span>
            </div>
            <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${style.className}`}>{style.label}</span>
            <p className="text-[10px] text-gray-500 mt-1">{s.detail}</p>
          </div>
        );
      })}
    </div>
  );
}

function IncidentRow({ api, incident, onChanged }: { api: Api; incident: any; onChanged: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [notes, setNotes] = useState(incident.notes || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const sentryIssuesUrl = (import.meta.env.VITE_SENTRY_ISSUES_URL as string | undefined) || '';

  const changeStatus = async (status: string) => {
    setBusy(true); setError('');
    try {
      await api(`/incidents/${incident.id}/status`, { method: 'POST', body: JSON.stringify({ status, notes }) });
      onChanged();
    } catch (e: any) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-xl border border-[#2a2e39] bg-[#131722] p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${SEVERITY_STYLE[incident.severity]}`}>{incident.severity}</span>
            <span className="text-[10px] text-gray-400">{STATUS_LABEL[incident.status]}</span>
            {incident.route && <span dir="ltr" className="text-[10px] text-gray-500 font-mono">{incident.route}</span>}
          </div>
          <p className="text-[12px] text-gray-100 font-bold mt-1 truncate">{incident.title}</p>
        </div>
        <button onClick={() => setExpanded((v) => !v)} className="text-gray-400 hover:text-white text-[10px] cursor-pointer shrink-0">
          {expanded ? 'بستن' : 'جزئیات'}
        </button>
      </div>

      <div className="flex items-center gap-3 text-[10px] text-gray-400 flex-wrap">
        <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> اولین بار {timeLabel(incident.firstSeenAt)}</span>
        <span>آخرین بار {timeLabel(incident.lastSeenAt)}</span>
        <span>{num(incident.occurrences)} بار رخ داده</span>
        <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {num(incident.affectedUsers)} کاربر</span>
        {incident.release && <span dir="ltr" className="font-mono">{incident.release}</span>}
      </div>

      {expanded && (
        <div className="space-y-2 pt-1 border-t border-[#2a2e39]">
          {incident.sentryEventId && (
            <p className="text-[10px] text-gray-400">
              شناسه‌ی رویداد Sentry: <span dir="ltr" className="font-mono text-gray-300">{incident.sentryEventId}</span>
              {sentryIssuesUrl && (
                <a
                  href={`${sentryIssuesUrl}${sentryIssuesUrl.includes('?') ? '&' : '?'}query=${encodeURIComponent(incident.sentryEventId)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mr-2 text-sky-300 hover:text-sky-200"
                >
                  <ExternalLink className="h-3 w-3" /> باز کردن در Sentry
                </a>
              )}
            </p>
          )}
          <textarea
            value={notes} onChange={(e) => setNotes(e.target.value.slice(0, 2000))} rows={2}
            placeholder="یادداشتِ ادمین دربارهٔ این حادثه…"
            className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-lg px-3 py-2 text-[11px] text-white outline-none focus:border-amber-500/50 resize-none"
          />
          {error && <p className="text-[11px] text-red-400">{error}</p>}
          <div className="flex gap-1.5 flex-wrap">
            {INCIDENT_STATUSES.filter((s) => s !== incident.status).map((s) => (
              <button
                key={s} disabled={busy} onClick={() => changeStatus(s)}
                className="px-2.5 py-1.5 rounded-lg border border-[#2a2e39] text-[10px] text-gray-300 hover:text-white hover:border-amber-500/40 disabled:opacity-40 cursor-pointer"
              >
                علامت‌گذاری «{STATUS_LABEL[s]}»
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * ⚠️ TEMP — فقط برای تأییدِ زنده‌بودنِ Sentry فرانت‌اند بعد از رفعِ باگِ CSP
 * (connect-src قبلاً دامنه‌ی ingestِ Sentry را مسدود می‌کرد). بعد از تأیید در
 * داشبورد Sentry، این کامپوننت و ایمپورتِ Sentry بالای فایل حذف می‌شوند.
 */
function SentryVerificationPanel() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <Panel title="TEMP — تأیید Sentry فرانت‌اند">
      <p className="text-[11px] text-gray-400 leading-relaxed">
        این دکمه موقت است — فقط برای تأیید این‌که بعد از رفعِ CSP، مرورگر واقعاً درخواست به Sentry می‌فرستد.
      </p>
      <button
        onClick={() => {
          const eventId = Sentry.captureException(new Error('Goldemy frontend Sentry verification'));
          setSent(eventId);
        }}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20 text-[11px] font-bold transition-colors cursor-pointer"
      >
        <Bug className="h-3.5 w-3.5" /> ارسال خطای آزمایشی به Sentry
      </button>
      {sent && <p dir="ltr" className="text-[10px] text-emerald-300 font-mono mt-2">sent, eventId: {sent}</p>}
    </Panel>
  );
}

export function ReliabilityCenter({ api }: { api: Api }) {
  const [health, setHealth] = useState<any>(null);
  const [healthError, setHealthError] = useState('');
  const [incidents, setIncidents] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [tick, setTick] = useState(0);

  const loadHealth = useCallback(() => {
    api('/reliability/health').then(setHealth).catch((e) => setHealthError(e.message));
  }, [api]);

  const loadIncidents = useCallback(() => {
    const q = new URLSearchParams();
    if (statusFilter) q.set('status', statusFilter);
    if (severityFilter) q.set('severity', severityFilter);
    api(`/incidents?${q.toString()}`).then(setIncidents).catch(() => {});
  }, [api, statusFilter, severityFilter]);

  useEffect(() => { loadHealth(); }, [loadHealth, tick]);
  useEffect(() => { loadIncidents(); }, [loadIncidents, tick]);

  if (!health && !healthError) return <p className="text-[11px] text-gray-400 py-8 text-center">در حال بارگذاری…</p>;

  return (
    <div className="space-y-3">
      {healthError ? (
        <p className="text-[11px] text-red-400 flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5" /> {healthError}</p>
      ) : (
        <>
          <OverallStatus status={health.status} onRefresh={() => setTick((n) => n + 1)} />
          <SentryVerificationPanel />{/* TEMP — حذف بعد از تأیید */}

          <Panel title="سرویس‌ها">
            <ServicesGrid services={health.services} />
          </Panel>

          <Panel title="ابزارهای پایش">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 rounded-lg bg-[#131722] border border-[#2a2e39]/60 px-3 py-2.5">
                {health.monitoring.sentry ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-gray-500" />}
                <span className="text-[11px] text-gray-300">Sentry {health.monitoring.sentry ? 'فعال' : 'پیکربندی نشده'}</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-[#131722] border border-[#2a2e39]/60 px-3 py-2.5">
                {health.monitoring.telegramAlerts ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-gray-500" />}
                <span className="text-[11px] text-gray-300">هشدار تلگرام {health.monitoring.telegramAlerts ? 'فعال' : 'پیکربندی نشده'}</span>
              </div>
            </div>
          </Panel>
        </>
      )}

      <Panel title="حوادثِ اخیر" action={
        <div className="flex gap-1.5">
          <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-1 text-[10px] text-gray-200">
            <option value="">همه‌ی شدت‌ها</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-1 text-[10px] text-gray-200">
            <option value="">همه‌ی وضعیت‌ها</option>
            {INCIDENT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
      }>
        {!incidents ? (
          <p className="text-[11px] text-gray-400 py-6 text-center">در حال بارگذاری…</p>
        ) : incidents.incidents.length === 0 ? (
          <p className="text-[11px] text-gray-400 py-6 text-center">حادثه‌ای ثبت نشده — این یعنی از راه‌اندازیِ این سیستم، خطای مهمی رخ نداده.</p>
        ) : (
          <div className="space-y-2">
            {incidents.incidents.map((incident: any) => (
              <IncidentRow key={incident.id} api={api} incident={incident} onChanged={() => setTick((n) => n + 1)} />
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
