/**
 * Goldemy — «مرکز بازاریابی هوشمند» (پنل ادمین)
 *
 * تولید/تأیید/زمان‌بندی/انتشارِ محتوای تلگرام برای چند کانال. Goldemy مالکِ
 * داده و منطق است؛ انتشارِ واقعی مستقیم با باتِ خودِ گلدمی انجام می‌شود
 * (server/services/marketing/telegramPublisher.js).
 *
 * ⚠️ هیچ‌جا توکنِ بات نمایش داده نمی‌شود — فقط وضعیتِ اتصال (lastTestOk).
 * ⚠️ کلیدِ سراسری (Kill Switch) همیشه بالای صفحه دیده می‌شود، مستقل از زیرتب.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot, Radio, Sparkles, ListChecks, CalendarDays, CalendarClock, Power,
  Plus, Trash2, Pencil, Check, X, Send, RefreshCw, AlertTriangle, Clock,
  type LucideIcon,
} from 'lucide-react';
import { dateTime, num } from '../../lib/format';

type Api = (path: string, init?: RequestInit) => Promise<any>;

const timeLabel = (iso: string) => dateTime(iso);
const dateLabel = (iso: string) => new Date(iso).toLocaleDateString('fa-IR-u-nu-latn', { month: 'short', day: 'numeric' });

const WEEKDAY_LABEL = ['یک‌شنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];

const STATUS_LABEL: Record<string, string> = {
  DRAFT: 'پیش‌نویس', REVIEW: 'منتظرِ تأیید', APPROVED: 'تأییدشده', SCHEDULED: 'زمان‌بندی‌شده',
  PUBLISHING: 'در حالِ انتشار', PUBLISHED: 'منتشرشده', FAILED: 'ناموفق', CANCELLED: 'لغوشده',
};

const AUTO_MODE_LABEL: Record<string, string> = { MANUAL: 'دستی', APPROVAL: 'تأییدی', FULL_AUTO: 'کاملاً خودکار' };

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
        <h3 className="text-[12px] font-black text-gray-100">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Loading({ error, loading }: { error: string | null; loading: boolean }) {
  if (error) return <p className="text-[11px] text-red-400 py-6 text-center">{error}</p>;
  if (loading) return <p className="text-[11px] text-gray-400 py-6 text-center">در حال بارگذاری…</p>;
  return null;
}

function Toggle({ value, onChange, disabled }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      disabled={disabled}
      onClick={() => onChange(!value)}
      className={`relative w-10 h-6 rounded-full transition-colors cursor-pointer shrink-0 disabled:opacity-40 ${value ? 'bg-emerald-500' : 'bg-[#2a2e39]'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${value ? 'left-[1.125rem]' : 'left-0.5'}`} />
    </button>
  );
}

function Stat({ label, value, tone = 'text-white' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="bg-[#131722] border border-[#2a2e39]/60 rounded-xl p-3">
      <p className={`font-mono font-black text-lg ${tone} truncate`}>{value}</p>
      <p className="text-[11px] text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

function QualityBadge({ score, threshold }: { score: number | null | undefined; threshold: number }) {
  if (score == null) return null;
  const tone = score >= threshold ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-amber-400 border-amber-500/30 bg-amber-500/10';
  return <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${tone}`}>کیفیت {num(score)}/۱۰۰</span>;
}

// ══════════════════════════════════════════════
// ریشه
// ══════════════════════════════════════════════

type SubTab = 'dashboard' | 'channels' | 'generate' | 'queue' | 'plan' | 'calendar';

const SUB_TABS: { id: SubTab; label: string; Icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'داشبورد', Icon: Bot },
  { id: 'channels', label: 'کانال‌ها', Icon: Radio },
  { id: 'generate', label: 'تولید محتوا', Icon: Sparkles },
  { id: 'queue', label: 'صف انتشار', Icon: ListChecks },
  { id: 'plan', label: 'برنامه‌ریزی محتوا', Icon: CalendarDays },
  { id: 'calendar', label: 'تقویم محتوا', Icon: CalendarClock },
];

export function MarketingCenter({ api }: { api: Api }) {
  const [subTab, setSubTab] = useState<SubTab>('dashboard');
  const settings = useResource<{ automationEnabled: boolean }>(api, '/marketing/settings');
  const meta = useResource<any>(api, '/marketing/meta');

  return (
    <div className="space-y-3">
      <KillSwitchBanner api={api} data={settings.data} loading={settings.loading} reload={settings.reload} />

      <nav className="flex flex-wrap gap-1.5">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              subTab === t.id ? 'bg-amber-500 text-slate-900' : 'bg-[#1e222d] border border-[#2a2e39] text-gray-400 hover:text-white'
            }`}
          >
            <t.Icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </nav>

      {subTab === 'dashboard' && <Dashboard api={api} />}
      {subTab === 'channels' && <Channels api={api} />}
      {subTab === 'generate' && <Generate api={api} meta={meta.data} />}
      {subTab === 'queue' && <Queue api={api} meta={meta.data} />}
      {subTab === 'plan' && <Planner api={api} meta={meta.data} />}
      {subTab === 'calendar' && <ContentCalendar api={api} />}
    </div>
  );
}

function KillSwitchBanner({ api, data, loading, reload }: { api: Api; data: { automationEnabled: boolean } | null; loading: boolean; reload: () => void }) {
  const [busy, setBusy] = useState(false);

  const toggle = async (next: boolean) => {
    setBusy(true);
    try { await api('/marketing/settings', { method: 'POST', body: JSON.stringify({ automationEnabled: next }) }); await reload(); }
    finally { setBusy(false); }
  };

  const on = Boolean(data?.automationEnabled);

  return (
    <div className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${on ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
      <div className="flex items-center gap-2 min-w-0">
        <Power className={`h-4 w-4 shrink-0 ${on ? 'text-emerald-400' : 'text-red-400'}`} />
        <div className="min-w-0">
          <p className={`text-[12px] font-black ${on ? 'text-emerald-300' : 'text-red-300'}`}>
            اتوماسیونِ مارکتینگ: {loading ? '…' : on ? 'روشن' : 'خاموش'}
          </p>
          <p className="text-[10px] text-gray-400 leading-relaxed mt-0.5">
            خاموش‌کردن فقط انتشارِ زمان‌بندی‌شده/خودکار را متوقف می‌کند؛ «انتشار الآن» و «تست اتصال» همچنان با تأییدِ دستیِ خودت ممکن است.
          </p>
        </div>
      </div>
      <Toggle value={on} onChange={toggle} disabled={busy || loading} />
    </div>
  );
}

// ══════════════════════════════════════════════
// داشبورد
// ══════════════════════════════════════════════

function Dashboard({ api }: { api: Api }) {
  const { data, error, loading } = useResource<any>(api, '/marketing/dashboard');
  const channels = useResource<any>(api, '/marketing/channels');
  if (!data) return <Loading error={error} loading={loading} />;

  const channelName = (id: string) => channels.data?.channels?.find((c: any) => c.id === id)?.name ?? id;

  return (
    <div className="space-y-3">
      <Panel title="امروز">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Stat label="پیش‌نویس" value={num(data.today.drafts)} />
          <Stat label="منتظرِ تأیید" value={num(data.today.waitingApproval)} tone="text-amber-400" />
          <Stat label="زمان‌بندی‌شده" value={num(data.today.scheduled)} tone="text-sky-300" />
          <Stat label="منتشرشده" value={num(data.today.published)} tone="text-emerald-400" />
          <Stat label="ناموفق" value={num(data.today.failed)} tone="text-red-400" />
        </div>
      </Panel>

      <Panel title="این هفته">
        <div className="grid grid-cols-2 gap-3">
          <Stat label="کل منتشرشده" value={num(data.week.published)} tone="text-emerald-400" />
          <Stat label="نوعِ محتوای غالب" value={data.week.byType?.[0]?.type ? STATUS_LABEL[data.week.byType[0].type] ?? data.week.byType[0].type : '—'} />
        </div>
        {Object.keys(data.week.perChannel || {}).length > 0 && (
          <div className="space-y-1.5 pt-1">
            {Object.entries(data.week.perChannel).map(([channelId, count]) => (
              <div key={channelId} className="flex items-center justify-between text-[11px]">
                <span className="text-gray-300">{channelName(channelId)}</span>
                <span className="font-mono text-gray-400">{num(count as number)} پست</span>
              </div>
            ))}
          </div>
        )}
        {data.week.byType?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#2a2e39]/60">
            {data.week.byType.map((row: any) => (
              <span key={row.type} className="px-2 py-1 rounded-lg bg-[#131722] border border-[#2a2e39] text-[10px] text-gray-300">
                {row.type} · {num(row.count)}
              </span>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

// ══════════════════════════════════════════════
// کانال‌ها
// ══════════════════════════════════════════════

const EMPTY_CHANNEL = {
  name: '', slug: '', telegramChatId: '', telegramUsername: '', description: '',
  contentCategory: '', tone: 'friendly', autoPublishMode: 'APPROVAL', maxPostsPerDay: 3,
  maxLength: 700, emojiLevel: 'normal', allowHashtags: false, defaultCta: '', goldemyLinkPath: '',
  forbiddenWords: '', forbiddenTopics: '', toneNotes: '', aiPromptTemplate: '',
};

function Channels({ api }: { api: Api }) {
  const { data, error, loading, reload } = useResource<any>(api, '/marketing/channels');
  const [editing, setEditing] = useState<any | null>(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const act = async (fn: () => Promise<any>, ok?: string) => {
    try { await fn(); if (ok) setMessage(ok); await reload(); }
    catch (e: any) { setMessage(e.message); }
  };

  return (
    <div className="space-y-3">
      {message && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2">
          <p className="text-[11px] text-amber-200">{message}</p>
          <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <Panel title="کانال‌ها" action={
        <button onClick={() => { setCreating(true); setEditing(null); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-900 text-[11px] font-black transition-colors cursor-pointer">
          <Plus className="h-3.5 w-3.5" /> کانال تازه
        </button>
      }>
        {!data ? <Loading error={error} loading={loading} /> : data.channels.length === 0 ? (
          <p className="text-[11px] text-gray-400 py-4 text-center">هنوز هیچ کانالی ساخته نشده.</p>
        ) : (
          <div className="space-y-2">
            {data.channels.map((c: any) => (
              <div key={c.id} className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12px] font-black text-gray-100">{c.name}</span>
                      <span className="text-[10px] text-gray-500 font-mono" dir="ltr">@{c.slug}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${c.isActive ? 'text-emerald-400 bg-emerald-500/10' : 'text-gray-500 bg-gray-500/10'}`}>
                        {c.isActive ? 'فعال' : 'غیرفعال'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-sky-300 bg-sky-500/10">{AUTO_MODE_LABEL[c.autoPublishMode]}</span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1">{c.contentCategory} · حداکثر {num(c.maxPostsPerDay)} پست در روز · {num(c._count?.contents ?? 0)} محتوا</p>
                    <p className="text-[10px] text-gray-500 mt-1">
                      وضعیتِ اتصال: {c.lastTestAt ? (c.lastTestOk ? <span className="text-emerald-400">موفق ({timeLabel(c.lastTestAt)})</span> : <span className="text-red-400">ناموفق ({timeLabel(c.lastTestAt)})</span>) : 'تست نشده'}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={() => { setEditing(c); setCreating(false); }} className="p-1.5 rounded-lg border border-[#2a2e39] text-gray-300 hover:text-white cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                    <button onClick={() => act(() => api(`/marketing/channels/${c.id}/disable`, { method: 'POST' }))} className="p-1.5 rounded-lg border border-[#2a2e39] text-gray-300 hover:text-white cursor-pointer"><Power className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
                <button
                  onClick={() => act(() => api(`/marketing/channels/${c.id}/test-connection`, { method: 'POST' }), 'پیامِ تست فرستاده شد.')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#2a2e39] text-[10px] text-gray-300 hover:text-white cursor-pointer">
                  <Send className="h-3 w-3" /> تست اتصال
                </button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {(creating || editing) && (
        <ChannelForm
          initial={editing ?? EMPTY_CHANNEL}
          isNew={creating}
          onCancel={() => { setCreating(false); setEditing(null); }}
          onSubmit={async (payload) => {
            if (editing) await act(() => api(`/marketing/channels/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) }), 'کانال به‌روزرسانی شد.');
            else await act(() => api('/marketing/channels', { method: 'POST', body: JSON.stringify(payload) }), 'کانال ساخته شد.');
            setCreating(false); setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ChannelForm({ initial, isNew, onCancel, onSubmit }: {
  initial: any; isNew: boolean; onCancel: () => void; onSubmit: (payload: any) => Promise<void>;
}) {
  const [form, setForm] = useState({
    ...initial,
    forbiddenWords: Array.isArray(initial.forbiddenWords) ? initial.forbiddenWords.join('، ') : (initial.forbiddenWords || ''),
    forbiddenTopics: Array.isArray(initial.forbiddenTopics) ? initial.forbiddenTopics.join('، ') : (initial.forbiddenTopics || ''),
    preferredTimes: Array.isArray(initial.preferredTimes) ? initial.preferredTimes.join('، ') : '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const input = 'w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50 placeholder:text-gray-500';

  const submit = async () => {
    setBusy(true);
    try {
      await onSubmit({
        ...form,
        maxPostsPerDay: Number(form.maxPostsPerDay),
        maxLength: Number(form.maxLength),
        forbiddenWords: String(form.forbiddenWords || '').split(/[،,]/).map((s) => s.trim()).filter(Boolean),
        forbiddenTopics: String(form.forbiddenTopics || '').split(/[،,]/).map((s) => s.trim()).filter(Boolean),
        preferredTimes: String(form.preferredTimes || '').split(/[،,]/).map((s) => s.trim()).filter(Boolean),
      });
    } finally { setBusy(false); }
  };

  return (
    <Panel title={isNew ? 'کانال تازه' : `ویرایشِ ${initial.name}`} action={<button onClick={onCancel} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <label className="space-y-1"><span className="text-[10px] text-gray-400">نام کانال</span><input value={form.name} onChange={(e) => set('name', e.target.value)} className={input} /></label>
        <label className="space-y-1"><span className="text-[10px] text-gray-400">شناسه (slug — لاتین)</span><input value={form.slug} dir="ltr" onChange={(e) => set('slug', e.target.value)} className={input} disabled={!isNew} /></label>
        <label className="space-y-1"><span className="text-[10px] text-gray-400">Chat ID تلگرام</span><input value={form.telegramChatId} dir="ltr" onChange={(e) => set('telegramChatId', e.target.value)} className={input} /></label>
        <label className="space-y-1"><span className="text-[10px] text-gray-400">یوزرنیمِ کانال (اختیاری)</span><input value={form.telegramUsername || ''} dir="ltr" onChange={(e) => set('telegramUsername', e.target.value)} className={input} /></label>
        <label className="space-y-1 md:col-span-2"><span className="text-[10px] text-gray-400">موضوعِ اصلی کانال</span><input value={form.contentCategory} onChange={(e) => set('contentCategory', e.target.value)} placeholder="مثلاً: آموزش ترید" className={input} /></label>
        <label className="space-y-1 md:col-span-2"><span className="text-[10px] text-gray-400">توضیح</span><textarea value={form.description || ''} rows={2} onChange={(e) => set('description', e.target.value)} className={`${input} resize-none`} /></label>

        <label className="space-y-1"><span className="text-[10px] text-gray-400">حالتِ انتشار</span>
          <select value={form.autoPublishMode} onChange={(e) => set('autoPublishMode', e.target.value)} className={input}>
            <option value="MANUAL">دستی</option><option value="APPROVAL">تأییدی</option><option value="FULL_AUTO">کاملاً خودکار</option>
          </select>
        </label>
        <label className="space-y-1"><span className="text-[10px] text-gray-400">حداکثر پست در روز</span><input type="number" lang="en" min={1} max={20} value={form.maxPostsPerDay} onChange={(e) => set('maxPostsPerDay', e.target.value)} className={input} /></label>

        <label className="space-y-1"><span className="text-[10px] text-gray-400">لحن</span><input value={form.tone} onChange={(e) => set('tone', e.target.value)} className={input} /></label>
        <label className="space-y-1"><span className="text-[10px] text-gray-400">حداکثر طولِ متن</span><input type="number" lang="en" min={50} max={4096} value={form.maxLength} onChange={(e) => set('maxLength', e.target.value)} className={input} /></label>

        <label className="space-y-1"><span className="text-[10px] text-gray-400">سطحِ ایموجی</span>
          <select value={form.emojiLevel} onChange={(e) => set('emojiLevel', e.target.value)} className={input}>
            <option value="none">هیچ</option><option value="low">کم</option><option value="normal">معمولی</option><option value="high">زیاد</option>
          </select>
        </label>
        <label className="flex items-center gap-2 pt-4"><Toggle value={Boolean(form.allowHashtags)} onChange={(v) => set('allowHashtags', v)} /><span className="text-[11px] text-gray-300">هشتگ مجاز است</span></label>

        <label className="space-y-1"><span className="text-[10px] text-gray-400">CTA پیش‌فرض</span><input value={form.defaultCta || ''} onChange={(e) => set('defaultCta', e.target.value)} className={input} /></label>
        <label className="space-y-1"><span className="text-[10px] text-gray-400">مسیرِ لینکِ گلدمی (مثلاً /pricing)</span><input value={form.goldemyLinkPath || ''} dir="ltr" onChange={(e) => set('goldemyLinkPath', e.target.value)} className={input} /></label>

        <label className="space-y-1 md:col-span-2"><span className="text-[10px] text-gray-400">ساعت‌های ترجیحیِ انتشار (با کاما — HH:MM)</span><input value={form.preferredTimes} dir="ltr" placeholder="09:00، 18:30" onChange={(e) => set('preferredTimes', e.target.value)} className={input} /></label>
        <label className="space-y-1 md:col-span-2"><span className="text-[10px] text-gray-400">کلماتِ ممنوع (با کاما)</span><input value={form.forbiddenWords} onChange={(e) => set('forbiddenWords', e.target.value)} className={input} /></label>
        <label className="space-y-1 md:col-span-2"><span className="text-[10px] text-gray-400">موضوعاتِ ممنوع (با کاما)</span><input value={form.forbiddenTopics} onChange={(e) => set('forbiddenTopics', e.target.value)} className={input} /></label>
        <label className="space-y-1 md:col-span-2"><span className="text-[10px] text-gray-400">نکاتِ لحنِ اختصاصی</span><textarea value={form.toneNotes || ''} rows={2} onChange={(e) => set('toneNotes', e.target.value)} className={`${input} resize-none`} /></label>
        <label className="space-y-1 md:col-span-2"><span className="text-[10px] text-gray-400">دستورِ اختصاصیِ AI برای این کانال (اختیاری)</span><textarea value={form.aiPromptTemplate || ''} rows={2} onChange={(e) => set('aiPromptTemplate', e.target.value)} className={`${input} resize-none`} /></label>
      </div>

      <div className="flex gap-2 pt-1">
        <button onClick={onCancel} className="flex-1 py-2 rounded-lg bg-[#131722] border border-[#2a2e39] text-gray-300 text-[11px] font-bold cursor-pointer">انصراف</button>
        <button disabled={busy || !form.name || !form.slug || !form.telegramChatId || !form.contentCategory} onClick={submit}
          className="flex-[2] py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[11px] font-black cursor-pointer">
          {busy ? '…' : isNew ? 'ساختِ کانال' : 'ذخیره‌ی تغییرات'}
        </button>
      </div>
    </Panel>
  );
}

// ══════════════════════════════════════════════
// تولید محتوا
// ══════════════════════════════════════════════

function Generate({ api, meta }: { api: Api; meta: any }) {
  const channels = useResource<any>(api, '/marketing/channels');
  const [channelId, setChannelId] = useState('');
  const [type, setType] = useState('');
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState('');
  const [length, setLength] = useState('');
  const [busy, setBusy] = useState(false);
  const [variants, setVariants] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setBusy(true); setError(null); setVariants(null);
    try {
      const res = await api('/marketing/content/generate', {
        method: 'POST',
        body: JSON.stringify({ channelId, type, topic: topic || undefined, tone: tone || undefined, length: length ? Number(length) : undefined }),
      });
      setVariants(res.variants);
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const discard = async (id: string) => {
    await api(`/marketing/content/${id}`, { method: 'DELETE' });
    setVariants((v) => v?.filter((x) => x.id !== id) ?? null);
  };

  const input = 'w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50';

  return (
    <div className="space-y-3">
      <Panel title="تولید محتوا با هوش مصنوعی">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <label className="space-y-1"><span className="text-[10px] text-gray-400">کانال</span>
            <select value={channelId} onChange={(e) => setChannelId(e.target.value)} className={input}>
              <option value="">انتخاب کن…</option>
              {channels.data?.channels?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="space-y-1"><span className="text-[10px] text-gray-400">نوعِ محتوا</span>
            <select value={type} onChange={(e) => setType(e.target.value)} className={input}>
              <option value="">انتخاب کن…</option>
              {meta?.contentTypes?.map((t: any) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          <label className="space-y-1 md:col-span-2"><span className="text-[10px] text-gray-400">موضوعِ مشخص (اختیاری — خالی بگذار تا AI خودش انتخاب کند)</span>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} className={input} />
          </label>
          <label className="space-y-1"><span className="text-[10px] text-gray-400">لحنِ سفارشی (اختیاری)</span><input value={tone} onChange={(e) => setTone(e.target.value)} className={input} /></label>
          <label className="space-y-1"><span className="text-[10px] text-gray-400">طولِ تقریبی (اختیاری)</span><input type="number" lang="en" value={length} onChange={(e) => setLength(e.target.value)} className={input} /></label>
        </div>
        <button disabled={busy || !channelId || !type} onClick={generate}
          className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer flex items-center justify-center gap-1.5">
          <Sparkles className="h-4 w-4" /> {busy ? 'در حال تولید…' : 'تولید 3 نسخه'}
        </button>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </Panel>

      {variants && (
        <Panel title="نسخه‌های پیشنهادی">
          {variants.length === 0 ? <p className="text-[11px] text-gray-400">همه‌ی نسخه‌ها حذف شدند.</p> : (
            <div className="space-y-2">
              {variants.map((v) => (
                <div key={v.id} className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    {v.title && <p className="text-[12px] font-bold text-gray-100">{v.title}</p>}
                    <QualityBadge score={v.qualityScore} threshold={meta?.qualityThreshold ?? 70} />
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed whitespace-pre-line">{v.body}</p>
                  {v.cta && <p className="text-[10px] text-sky-300">🔗 {v.cta}</p>}
                  {v.qualityIssues?.length > 0 && (
                    <ul className="text-[10px] text-amber-300 space-y-0.5">
                      {v.qualityIssues.map((iss: any, i: number) => <li key={i}>• {iss.message}</li>)}
                    </ul>
                  )}
                  <button onClick={() => discard(v.id)} className="flex items-center gap-1 text-[10px] text-red-400 hover:text-red-300 cursor-pointer">
                    <Trash2 className="h-3 w-3" /> حذف این نسخه
                  </button>
                </div>
              ))}
              <p className="text-[10px] text-gray-500">همه‌ی نسخه‌ها به‌عنوانِ پیش‌نویس در «صف انتشار» ذخیره شدند — از آن‌جا ویرایش/تأیید/زمان‌بندی کن.</p>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════
// صف انتشار
// ══════════════════════════════════════════════

type QueueTab = 'DRAFT' | 'REVIEW,APPROVED' | 'SCHEDULED,PUBLISHING' | 'PUBLISHED' | 'FAILED';

const QUEUE_TABS: { id: QueueTab; label: string }[] = [
  { id: 'DRAFT', label: 'پیش‌نویس' },
  { id: 'REVIEW,APPROVED', label: 'منتظرِ تأیید' },
  { id: 'SCHEDULED,PUBLISHING', label: 'زمان‌بندی‌شده' },
  { id: 'PUBLISHED', label: 'منتشرشده' },
  { id: 'FAILED', label: 'ناموفق' },
];

function Queue({ api, meta }: { api: Api; meta: any }) {
  const [tab, setTab] = useState<QueueTab>('DRAFT');
  const [page, setPage] = useState(1);
  const [tick, setTick] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const resource = useResource<any>(api, `/marketing/content?status=${tab}&page=${page}`, [tab, page, tick]);
  const rows = resource.data?.contents ?? [];

  const refresh = () => setTick((n) => n + 1);
  const act = async (fn: () => Promise<any>, ok?: string) => {
    try { await fn(); if (ok) setMessage(ok); refresh(); }
    catch (e: any) { setMessage(e.message); }
  };

  return (
    <div className="space-y-3">
      {message && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2">
          <p className="text-[11px] text-amber-200">{message}</p>
          <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {QUEUE_TABS.map((t) => (
          <button key={t.id} onClick={() => { setTab(t.id); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              tab === t.id ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-[#1e222d] border border-[#2a2e39] text-gray-400 hover:text-white'
            }`}>{t.label}</button>
        ))}
      </div>

      {!resource.data ? <Loading error={resource.error} loading={resource.loading} /> : rows.length === 0 ? (
        <p className="text-[11px] text-gray-400 py-6 text-center">محتوایی در این وضعیت نیست.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((c: any) => <ContentCard key={c.id} api={api} content={c} meta={meta} act={act} />)}
        </div>
      )}

      {resource.data && resource.data.total > resource.data.pageSize && (
        <div className="flex justify-between pt-1">
          <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="text-[11px] text-gray-400 disabled:opacity-30 cursor-pointer">قبلی</button>
          <span className="text-[11px] text-gray-500">صفحه {num(page)}</span>
          <button disabled={page * resource.data.pageSize >= resource.data.total} onClick={() => setPage((p) => p + 1)} className="text-[11px] text-gray-400 disabled:opacity-30 cursor-pointer">بعدی</button>
        </div>
      )}
    </div>
  );
}

function ContentCard({ api, content: c, meta, act }: {
  api: Api; content: any; meta: any; act: (fn: () => Promise<any>, ok?: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(c.body);
  const [title, setTitle] = useState(c.title || '');
  const [cta, setCta] = useState(c.cta || '');
  const [scheduling, setScheduling] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');
  const [confirmPublish, setConfirmPublish] = useState(false);

  const editable = ['DRAFT', 'REVIEW', 'APPROVED'].includes(c.status);
  const typeLabel = meta?.contentTypes?.find((t: any) => t.id === c.type)?.label ?? c.type;

  return (
    <div className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3 space-y-2">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-[11px] font-bold text-gray-100">{c.channel?.name}</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#1e222d] text-gray-300 border border-[#2a2e39]">{typeLabel}</span>
          {c.aiGenerated && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-300">AI</span>}
          <QualityBadge score={c.qualityScore} threshold={meta?.qualityThreshold ?? 70} />
        </div>
        <span className="text-[10px] text-gray-500 shrink-0">{timeLabel(c.updatedAt)}</span>
      </div>

      {editing ? (
        <div className="space-y-1.5">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان (اختیاری)" className="w-full bg-[#0e1017] border border-[#2a2e39] rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} className="w-full bg-[#0e1017] border border-[#2a2e39] rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none resize-none" />
          <input value={cta} onChange={(e) => setCta(e.target.value)} placeholder="CTA (اختیاری)" className="w-full bg-[#0e1017] border border-[#2a2e39] rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none" />
          <div className="flex gap-2">
            <button onClick={() => setEditing(false)} className="flex-1 py-1.5 rounded-lg bg-[#0e1017] border border-[#2a2e39] text-gray-300 text-[10px] cursor-pointer">انصراف</button>
            <button
              onClick={() => act(() => api(`/marketing/content/${c.id}`, { method: 'PUT', body: JSON.stringify({ title: title || null, body, cta: cta || null }) }), 'ذخیره شد.').then(() => setEditing(false))}
              className="flex-1 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-900 text-[10px] font-bold cursor-pointer">ذخیره</button>
          </div>
        </div>
      ) : (
        <>
          {c.title && <p className="text-[12px] font-bold text-gray-100">{c.title}</p>}
          <p className="text-[11px] text-gray-300 leading-relaxed whitespace-pre-line">{c.body}</p>
          {c.cta && <p className="text-[10px] text-sky-300">🔗 {c.cta}</p>}
        </>
      )}

      {c.qualityIssues?.length > 0 && (
        <ul className="text-[10px] text-amber-300 space-y-0.5">
          {c.qualityIssues.map((iss: any, i: number) => <li key={i}>• {iss.message}</li>)}
        </ul>
      )}

      {c.status === 'SCHEDULED' && c.scheduledAt && <p className="text-[10px] text-sky-300">زمانِ انتشار: {timeLabel(c.scheduledAt)}</p>}
      {c.status === 'PUBLISHED' && c.publishedAt && <p className="text-[10px] text-emerald-400">منتشرشده در {timeLabel(c.publishedAt)}{c.telegramMessageId ? ` · پیامِ #${c.telegramMessageId}` : ''}</p>}
      {c.status === 'FAILED' && (
        <div className="flex items-center gap-1.5 text-[10px] text-red-400">
          <AlertTriangle className="h-3 w-3 shrink-0" /> {c.failureMessage || 'خطای نامشخص'} {c.retryCount > 0 && `(تلاشِ ${c.retryCount + 1}ام)`}
        </div>
      )}

      {scheduling && (
        <div className="flex items-center gap-2">
          <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} dir="ltr"
            className="flex-1 bg-[#0e1017] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-[11px] text-white outline-none" />
          <button disabled={!scheduledAt}
            onClick={() => act(() => api(`/marketing/content/${c.id}/schedule`, { method: 'POST', body: JSON.stringify({ scheduledAt: new Date(scheduledAt).toISOString() }) }), 'زمان‌بندی شد.').then(() => setScheduling(false))}
            className="px-2.5 py-1.5 rounded-lg bg-amber-500 disabled:opacity-30 text-slate-900 text-[10px] font-bold cursor-pointer">ثبت</button>
        </div>
      )}

      {confirmPublish && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-2 space-y-1.5">
          <p className="text-[10px] text-red-300">مطمئنی؟ این محتوا همین حالا مستقیم در کانال منتشر می‌شود.</p>
          <div className="flex gap-2">
            <button onClick={() => setConfirmPublish(false)} className="flex-1 py-1.5 rounded-lg bg-[#0e1017] border border-[#2a2e39] text-gray-300 text-[10px] cursor-pointer">انصراف</button>
            <button onClick={() => act(() => api(`/marketing/content/${c.id}/publish-now`, { method: 'POST' }), 'در حالِ انتشار…').then(() => setConfirmPublish(false))}
              className="flex-1 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white text-[10px] font-bold cursor-pointer">بله، منتشر کن</button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 pt-1">
        {editable && !editing && <button onClick={() => setEditing(true)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#2a2e39] text-[10px] text-gray-300 hover:text-white cursor-pointer"><Pencil className="h-3 w-3" /> ویرایش</button>}
        {['DRAFT', 'REVIEW'].includes(c.status) && <button onClick={() => act(() => api(`/marketing/content/${c.id}/approve`, { method: 'POST' }), 'تأیید شد.')} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 text-emerald-400 text-[10px] font-bold cursor-pointer"><Check className="h-3 w-3" /> تأیید</button>}
        {!['PUBLISHING', 'PUBLISHED', 'CANCELLED'].includes(c.status) && <button onClick={() => act(() => api(`/marketing/content/${c.id}/reject`, { method: 'POST' }), 'رد شد.')} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/30 text-red-400 text-[10px] font-bold cursor-pointer"><X className="h-3 w-3" /> رد</button>}
        {['DRAFT', 'REVIEW', 'APPROVED'].includes(c.status) && <button onClick={() => setScheduling((s) => !s)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-500/30 text-sky-300 text-[10px] font-bold cursor-pointer"><Clock className="h-3 w-3" /> زمان‌بندی</button>}
        {['DRAFT', 'REVIEW', 'APPROVED', 'SCHEDULED'].includes(c.status) && <button onClick={() => setConfirmPublish(true)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/30 text-amber-400 text-[10px] font-bold cursor-pointer"><Send className="h-3 w-3" /> انتشار الآن</button>}
        {c.status === 'FAILED' && <button onClick={() => act(() => api(`/marketing/content/${c.id}/retry`, { method: 'POST' }), 'دوباره در صف قرار گرفت.')} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/30 text-amber-400 text-[10px] font-bold cursor-pointer"><RefreshCw className="h-3 w-3" /> تلاشِ مجدد</button>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════
// برنامه‌ریزی محتوا (هفتگی)
// ══════════════════════════════════════════════

/** یک اسلات در حافظه‌ی فرم — هنوز ذخیره نشده، پس id ندارد. */
type Slot = { timeOfDay: string; contentType: string; topic: string; isActive: boolean };

const MAX_SLOTS_PER_DAY = 8;

function Planner({ api, meta }: { api: Api; meta: any }) {
  const channels = useResource<any>(api, '/marketing/channels');
  const [channelId, setChannelId] = useState('');
  const plan = useResource<any>(api, channelId ? `/marketing/plan?channelId=${channelId}` : '/marketing/plan?channelId=none', [channelId]);
  /**
   * 🐛 قبلاً `Record<number, Slot>` بود — یعنی هر روز دقیقاً یک برنامه، و
   * ساعت اصلاً در این صفحه وجود نداشت. ساعت روی *کانال* بود و برنامه‌ریز فقط
   * اولینش را برمی‌داشت، پس همه‌ی پست‌ها سرِ یک ساعت می‌رفتند.
   */
  const [rows, setRows] = useState<Record<number, Slot[]>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const channel = channels.data?.channels?.find((c: any) => c.id === channelId);
  const cap = channel?.maxPostsPerDay ?? 3;

  useEffect(() => {
    const next: Record<number, Slot[]> = {};
    for (const item of plan.data?.items ?? []) {
      (next[item.dayOfWeek] ??= []).push({
        timeOfDay: item.timeOfDay || '09:00',
        contentType: item.contentType,
        topic: item.topic || '',
        isActive: item.isActive,
      });
    }
    for (const day of Object.keys(next)) next[Number(day)].sort((a, b) => a.timeOfDay.localeCompare(b.timeOfDay));
    setRows(next);
  }, [plan.data]);

  const edit = (dow: number, index: number, patch: Partial<Slot>) => setRows((r) => ({
    ...r,
    [dow]: (r[dow] || []).map((s, i) => (i === index ? { ...s, ...patch } : s)),
  }));

  const addSlot = (dow: number) => setRows((r) => {
    const list = r[dow] || [];
    if (list.length >= MAX_SLOTS_PER_DAY) return r;
    // ساعتِ پیشنهادی: دو ساعت بعد از آخرین اسلات، تا دو اسلات روی هم نیفتند.
    const last = list.length ? Number(list[list.length - 1].timeOfDay.slice(0, 2)) : 7;
    const hour = String(Math.min(23, last + 2)).padStart(2, '0');
    return { ...r, [dow]: [...list, { timeOfDay: `${hour}:00`, contentType: '', topic: '', isActive: true }] };
  });

  const removeSlot = (dow: number, index: number) => setRows((r) => ({
    ...r, [dow]: (r[dow] || []).filter((_, i) => i !== index),
  }));

  const save = async () => {
    if (!channelId) return;
    setBusy(true);
    setMessage(null);
    try {
      const items = Object.entries(rows).flatMap(([dayOfWeek, list]) =>
        list.filter((s) => s.contentType && s.timeOfDay).map((s) => ({ dayOfWeek: Number(dayOfWeek), ...s })));
      await api('/marketing/plan', { method: 'PUT', body: JSON.stringify({ channelId, items }) });
      setMessage(`برنامه ذخیره شد — ${num(items.length)} اسلات در هفته.`);
      plan.reload?.();
    } catch (e: any) { setMessage(e.message); }
    finally { setBusy(false); }
  };

  const input = 'w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-2 py-1.5 text-[11px] text-white outline-none';

  return (
    <div className="space-y-3">
      <Panel title="برنامه‌ریزیِ هفتگیِ محتوا">
        <label className="space-y-1 block max-w-xs">
          <span className="text-[10px] text-gray-400">کانال</span>
          <select value={channelId} onChange={(e) => setChannelId(e.target.value)} className={input}>
            <option value="">انتخاب کن…</option>
            {channels.data?.channels?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>

        {channelId && (
          <div className="space-y-3 pt-3">
            <p className="text-[11px] leading-6 text-gray-400">
              هر روز می‌تواند چند اسلات داشته باشد و هر اسلات ساعتِ خودش را دارد.
              سرِ ساعتِ هر اسلات، محتوا ساخته و برای تأیید فرستاده می‌شود.
            </p>

            {WEEKDAY_LABEL.map((label, dow) => {
              const list = rows[dow] || [];
              const active = list.filter((s) => s.isActive && s.contentType).length;
              return (
                <div key={dow} className="bg-[#131722] border border-[#2a2e39] rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-200">{label}</span>
                    <div className="flex items-center gap-2">
                      {/* ⚠️ تناقضِ «اسلات بیشتر از سقفِ انتشار» باید همین‌جا دیده
                          شود. وگرنه ادمین شش اسلات می‌گذارد و بعد فقط سه‌تا
                          منتشر می‌شوند، بدونِ هیچ توضیحی. */}
                      {active > cap && (
                        <span className="text-[10px] text-alert">{num(active)} اسلات · سقفِ کانال {num(cap)}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => addSlot(dow)}
                        disabled={list.length >= MAX_SLOTS_PER_DAY}
                        className="text-[10px] px-2 py-1 rounded-md border border-[#363a45] text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      >+ اسلات</button>
                    </div>
                  </div>

                  {list.length === 0 && <p className="text-[10px] text-gray-500">این روز چیزی ساخته نمی‌شود.</p>}

                  {list.map((slot, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        value={slot.timeOfDay} dir="ltr" placeholder="09:00" maxLength={5}
                        onChange={(e) => edit(dow, i, { timeOfDay: e.target.value })}
                        className={`${input} w-20 shrink-0 text-center font-mono`}
                      />
                      <select value={slot.contentType} onChange={(e) => edit(dow, i, { contentType: e.target.value })} className={input}>
                        <option value="">— نوع را انتخاب کن —</option>
                        {meta?.contentTypes?.map((t: any) => <option key={t.id} value={t.id}>{t.label}</option>)}
                      </select>
                      <input
                        value={slot.topic} placeholder="موضوعِ ثابت (اختیاری)"
                        onChange={(e) => edit(dow, i, { topic: e.target.value })}
                        className={input}
                      />
                      <Toggle value={slot.isActive} onChange={(v) => edit(dow, i, { isActive: v })} />
                      <button
                        type="button" aria-label="برداشتنِ اسلات"
                        onClick={() => removeSlot(dow, i)}
                        className="shrink-0 px-2 py-1 rounded-md text-[11px] text-gray-500 hover:text-down-text cursor-pointer"
                      >✕</button>
                    </div>
                  ))}
                </div>
              );
            })}

            <button disabled={busy} onClick={save} className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[11px] font-black cursor-pointer">
              {busy ? '…' : 'ذخیره‌ی برنامه'}
            </button>
            {message && <p className="text-[11px] text-amber-200">{message}</p>}
          </div>
        )}
      </Panel>
    </div>
  );
}

// ══════════════════════════════════════════════
// تقویمِ محتوا (لیستِ گروه‌بندی‌شده — نه گریدِ کامل، طبقِ ساده‌سازیِ MVP)
// ══════════════════════════════════════════════

function ContentCalendar({ api }: { api: Api }) {
  const { data, error, loading } = useResource<any>(api, '/marketing/calendar');
  if (!data) return <Loading error={error} loading={loading} />;

  const groups: Record<string, any[]> = {};
  for (const item of data.items) {
    const when = item.scheduledAt || item.publishedAt;
    const key = when ? dateLabel(when) : '—';
    (groups[key] ||= []).push(item);
  }

  return (
    <Panel title="تقویمِ محتوا (7 روزِ آینده)">
      {Object.keys(groups).length === 0 ? <p className="text-[11px] text-gray-400 py-6 text-center">محتوایی زمان‌بندی یا منتشرشده در این بازه نیست.</p> : (
        <div className="space-y-3">
          {Object.entries(groups).map(([date, items]) => (
            <div key={date}>
              <p className="text-[11px] font-black text-amber-400 mb-1.5">{date}</p>
              <div className="space-y-1.5">
                {items.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${c.status === 'PUBLISHED' ? 'bg-emerald-400' : 'bg-sky-400'}`} />
                      <span className="text-[11px] text-gray-200 truncate">{c.title || c.topic || c.body.slice(0, 40)}</span>
                    </div>
                    <span className="text-[10px] text-gray-500 shrink-0">{c.channel?.name} · {timeLabel(c.scheduledAt || c.publishedAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
