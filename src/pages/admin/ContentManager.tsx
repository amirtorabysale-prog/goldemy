/**
 * Goldemy — «مدیریت محتوا و ظاهر» (پنل ادمین)
 *
 * ویرایشگرِ تایپ‌شده برای محتوای امنِ نمایشی — نه یک ویرایشگر JSON خام.
 * هر فیلد از server/services/siteContentRegistry.js می‌آید: نوع، محدودیت‌ها
 * (حداکثر طول، تعداد مورد، گزینه‌های مجاز) و مقدار پیش‌فرض همه از همان‌جا
 * می‌رسند؛ این کامپوننت فقط بر اساسشان فرم می‌سازد. هیچ راهی برای فرستادن
 * کلید یا مقدار دلخواه وجود ندارد — سرور هر (namespace,key) خارج از رجیستری
 * را ۴۰۰/۴۰۴ می‌کند.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search, RotateCcw, History, X, Save, Check, ExternalLink, Plus, Trash2,
  ChevronUp, ChevronDown, Eye, EyeOff, Layers,
} from 'lucide-react';

type FieldType = 'text' | 'textarea' | 'url' | 'boolean' | 'number' | 'price' | 'enum' | 'stringList' | 'qaList';

interface ContentDef {
  namespace: string;
  key: string;
  type: FieldType;
  label: string;
  group: string;
  default: unknown;
  value: unknown;
  isOverridden: boolean;
  updatedAt: string | null;
  updatedByPhone: string | null;
  optional?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  minItems?: number;
  maxItems?: number;
  itemMaxLength?: number;
  questionMaxLength?: number;
  answerMaxLength?: number;
  options?: { value: string; label: string }[];
}

interface HistoryEntry {
  id: string;
  oldValue: unknown;
  newValue: unknown;
  changedByPhone: string;
  createdAt: string;
}

type Api = (path: string, init?: RequestInit) => Promise<any>;

const TYPE_LABEL: Record<FieldType, string> = {
  text: 'متن کوتاه', textarea: 'متن بلند', url: 'لینک', boolean: 'کلید روشن/خاموش',
  number: 'عدد', price: 'قیمت', enum: 'گزینه‌ای', stringList: 'فهرست', qaList: 'پرسش و پاسخ',
};

const NAMESPACE_LABEL: Record<string, string> = {
  pricing: 'قیمت‌گذاری', footer: 'پابرگ', landing: 'صفحه‌ی ورود', faq: 'پرسش‌های متداول',
  hugo: 'هوگو', onboarding: 'مسیر شروع',
};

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

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={`relative w-10 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${value ? 'bg-emerald-500' : 'bg-[#2a2e39]'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${value ? 'left-[1.125rem]' : 'left-0.5'}`} />
    </button>
  );
}

/** ویرایشگرِ تایپ‌شده — هیچ حالتی خروجی JSON خام یا HTML نمی‌دهد. */
function FieldEditor({ def, value, onChange }: { def: ContentDef; value: any; onChange: (v: any) => void }) {
  const base = 'w-full bg-[#131722] border border-[#2a2e39] rounded-lg px-3 py-2 text-[12px] text-white outline-none focus:border-amber-500/50';

  if (def.type === 'text') {
    return (
      <div className="space-y-1">
        <input value={value ?? ''} maxLength={def.maxLength} onChange={(e) => onChange(e.target.value)} className={base} />
        {def.maxLength && <p dir="ltr" className="text-[10px] text-gray-500 text-left font-mono">{String(value ?? '').length} / {def.maxLength}</p>}
      </div>
    );
  }
  if (def.type === 'textarea') {
    return (
      <div className="space-y-1">
        <textarea value={value ?? ''} maxLength={def.maxLength} rows={3} onChange={(e) => onChange(e.target.value)} className={`${base} resize-none`} />
        {def.maxLength && <p dir="ltr" className="text-[10px] text-gray-500 text-left font-mono">{String(value ?? '').length} / {def.maxLength}</p>}
      </div>
    );
  }
  if (def.type === 'url') {
    return <input value={value ?? ''} dir="ltr" placeholder="https://…" onChange={(e) => onChange(e.target.value)} className={base} />;
  }
  if (def.type === 'boolean') {
    return (
      <div className="flex items-center gap-2">
        <Toggle value={Boolean(value)} onChange={onChange} />
        <span className="text-[11px] text-gray-400">{value ? 'روشن' : 'خاموش'}</span>
      </div>
    );
  }
  if (def.type === 'number' || def.type === 'price') {
    return (
      <div className="space-y-1">
        <input
          type="number" dir="ltr" value={Number(value ?? 0)} min={def.min} max={def.max}
          onChange={(e) => onChange(Math.round(Number(e.target.value) || 0))}
          className={`${base} font-mono`}
        />
        {def.type === 'price' && <p className="text-[10px] text-gray-500">{new Intl.NumberFormat('fa-IR-u-nu-latn').format(Number(value) || 0)} تومان</p>}
      </div>
    );
  }
  if (def.type === 'enum') {
    return (
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={base}>
        {(def.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  if (def.type === 'stringList') {
    const list: string[] = Array.isArray(value) ? value : [];
    const set = (next: string[]) => onChange(next);
    return (
      <div className="space-y-2">
        {list.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <input
              value={item} maxLength={def.itemMaxLength}
              onChange={(e) => set(list.map((x, j) => (j === i ? e.target.value : x)))}
              className={base}
            />
            <button disabled={i === 0} onClick={() => set(list.map((x, j, a) => (j === i - 1 ? a[i] : j === i ? a[i - 1] : x)))}
              className="p-1.5 rounded-lg border border-[#2a2e39] text-gray-400 hover:text-white disabled:opacity-30 cursor-pointer"><ChevronUp className="h-3 w-3" /></button>
            <button disabled={i === list.length - 1} onClick={() => set(list.map((x, j, a) => (j === i ? a[i + 1] : j === i + 1 ? a[i] : x)))}
              className="p-1.5 rounded-lg border border-[#2a2e39] text-gray-400 hover:text-white disabled:opacity-30 cursor-pointer"><ChevronDown className="h-3 w-3" /></button>
            <button disabled={list.length <= (def.minItems ?? 0)} onClick={() => set(list.filter((_, j) => j !== i))}
              className="p-1.5 rounded-lg border border-red-500/30 text-red-400 disabled:opacity-30 cursor-pointer"><Trash2 className="h-3 w-3" /></button>
          </div>
        ))}
        <button disabled={list.length >= (def.maxItems ?? 20)} onClick={() => set([...list, ''])}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#2a2e39] text-[11px] text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer">
          <Plus className="h-3 w-3" /> افزودن مورد
        </button>
      </div>
    );
  }
  if (def.type === 'qaList') {
    const list: { question: string; answer: string }[] = Array.isArray(value) ? value : [];
    const set = (next: typeof list) => onChange(next);
    return (
      <div className="space-y-3">
        {list.map((item, i) => (
          <div key={i} className="rounded-lg border border-[#2a2e39] p-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <input
                value={item.question} maxLength={def.questionMaxLength} placeholder="پرسش"
                onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))}
                className={`${base} font-bold`}
              />
              <button disabled={i === 0} onClick={() => set(list.map((x, j, a) => (j === i - 1 ? a[i] : j === i ? a[i - 1] : x)))}
                className="p-1.5 rounded-lg border border-[#2a2e39] text-gray-400 disabled:opacity-30 cursor-pointer"><ChevronUp className="h-3 w-3" /></button>
              <button disabled={i === list.length - 1} onClick={() => set(list.map((x, j, a) => (j === i ? a[i + 1] : j === i + 1 ? a[i] : x)))}
                className="p-1.5 rounded-lg border border-[#2a2e39] text-gray-400 disabled:opacity-30 cursor-pointer"><ChevronDown className="h-3 w-3" /></button>
              <button onClick={() => set(list.filter((_, j) => j !== i))}
                className="p-1.5 rounded-lg border border-red-500/30 text-red-400 cursor-pointer"><Trash2 className="h-3 w-3" /></button>
            </div>
            <textarea
              value={item.answer} maxLength={def.answerMaxLength} rows={2} placeholder="پاسخ"
              onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))}
              className={`${base} resize-none`}
            />
          </div>
        ))}
        <button disabled={list.length >= (def.maxItems ?? 12)} onClick={() => set([...list, { question: '', answer: '' }])}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#2a2e39] text-[11px] text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer">
          <Plus className="h-3 w-3" /> افزودن پرسش
        </button>
      </div>
    );
  }
  return null;
}

/** پیش‌نمایشِ عملی — نه بازسازیِ پیکسل‌به‌پیکسلِ صفحه، فقط تصویرِ قابل‌فهمی از این‌که این مقدار چطور دیده می‌شود. */
function FieldPreview({ def, value }: { def: ContentDef; value: any }) {
  if (def.type === 'boolean') {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold ${value ? 'bg-emerald-500/15 text-emerald-300' : 'bg-gray-500/15 text-gray-400'}`}>
        {value ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />} {value ? 'روشن' : 'خاموش'}
      </span>
    );
  }
  if (def.type === 'url') {
    if (!value) return <span className="text-[11px] text-gray-500">— بدون لینک —</span>;
    return (
      <a href={String(value)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:text-sky-200">
        <ExternalLink className="h-3 w-3" /> {String(value)}
      </a>
    );
  }
  if (def.type === 'price') {
    return <p className="text-lg font-black font-mono text-amber-300">{new Intl.NumberFormat('fa-IR-u-nu-latn').format(Number(value) || 0)} <span className="text-[10px] text-gray-400 font-normal">تومان</span></p>;
  }
  if (def.type === 'enum') {
    const opt = (def.options ?? []).find((o) => o.value === value);
    return <span className="inline-block px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold">{opt?.label ?? String(value)}</span>;
  }
  if (def.type === 'stringList') {
    const list: string[] = Array.isArray(value) ? value : [];
    return (
      <ul className="space-y-1">
        {list.map((f, i) => (
          <li key={i} className="flex items-start gap-1.5 text-[11px] text-gray-300"><Check className="h-3 w-3 mt-0.5 text-amber-400 shrink-0" /> {f}</li>
        ))}
      </ul>
    );
  }
  if (def.type === 'qaList') {
    const list: { question: string; answer: string }[] = Array.isArray(value) ? value : [];
    return (
      <div className="space-y-2">
        {list.slice(0, 3).map((f, i) => (
          <div key={i} className="rounded-lg border border-[#2a2e39] bg-[#131722] p-2.5">
            <p className="text-[11px] font-bold text-gray-100">{f.question}</p>
            <p className="text-[10px] text-gray-400 mt-1 leading-relaxed">{f.answer}</p>
          </div>
        ))}
        {list.length > 3 && <p className="text-[10px] text-gray-500">و {list.length - 3} مورد دیگر…</p>}
      </div>
    );
  }
  // text / textarea
  return <p className="text-[12px] text-gray-200 leading-relaxed whitespace-pre-line rounded-lg bg-[#131722] border border-[#2a2e39] p-3">{String(value ?? '') || '—'}</p>;
}

function HistoryDrawer({
  api, item, onClose, onRestored,
}: { api: Api; item: ContentDef; onClose: () => void; onRestored: () => void }) {
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    api(`/content/${item.namespace}/${item.key}/history`).then((d) => setEntries(d.history)).catch(() => setEntries([]));
  }, [api, item.namespace, item.key]);

  const restore = async (id: string) => {
    setBusyId(id);
    try {
      await api(`/content/${item.namespace}/${item.key}/revert/${id}`, { method: 'POST' });
      onRestored();
    } finally { setBusyId(null); }
  };

  return (
    <Panel title={`تاریخچه — ${item.label}`} action={<button onClick={onClose} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>}>
      {entries === null ? (
        <p className="text-[11px] text-gray-400 py-4 text-center">در حال بارگذاری…</p>
      ) : entries.length === 0 ? (
        <p className="text-[11px] text-gray-400 py-4 text-center">هنوز تغییری ثبت نشده.</p>
      ) : (
        <div className="space-y-2">
          {entries.map((h) => (
            <div key={h.id} className="rounded-lg border border-[#2a2e39] bg-[#131722] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-gray-400 font-mono">{timeLabel(h.createdAt)} · {h.changedByPhone}</span>
                <button
                  disabled={busyId === h.id}
                  onClick={() => restore(h.id)}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-500/30 text-amber-300 text-[10px] font-bold hover:bg-amber-500/10 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> بازگردانی به این نسخه
                </button>
              </div>
              <FieldPreview def={item} value={h.newValue} />
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

function EditorPanel({
  api, item, onClose, onSaved,
}: { api: Api; item: ContentDef; onClose: () => void; onSaved: () => void }) {
  const [draft, setDraft] = useState<any>(item.value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => { setDraft(item.value); setError(null); }, [item]);

  const save = async () => {
    setSaving(true); setError(null);
    try {
      await api(`/content/${item.namespace}/${item.key}`, { method: 'PUT', body: JSON.stringify({ value: draft }) });
      onSaved();
    } catch (e: any) {
      setError(e.message || 'ذخیره ناموفق بود.');
    } finally { setSaving(false); }
  };

  const revertDefault = async () => {
    setSaving(true); setError(null);
    try {
      await api(`/content/${item.namespace}/${item.key}/revert`, { method: 'POST' });
      onSaved();
    } catch (e: any) {
      setError(e.message || 'بازگردانی ناموفق بود.');
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-3">
      <Panel
        title={item.label}
        action={<button onClick={onClose} className="text-gray-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>}
      >
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-gray-400">
          <span className="px-2 py-0.5 rounded-full bg-[#131722] border border-[#2a2e39]">{NAMESPACE_LABEL[item.namespace] ?? item.namespace}</span>
          <span className="px-2 py-0.5 rounded-full bg-[#131722] border border-[#2a2e39]">{TYPE_LABEL[item.type]}</span>
          <span dir="ltr" className="font-mono">{item.namespace}.{item.key}</span>
          {item.isOverridden
            ? <span className="text-amber-300">ویرایش‌شده · {item.updatedAt && timeLabel(item.updatedAt)} · {item.updatedByPhone}</span>
            : <span className="text-gray-500">مقدار پیش‌فرض</span>}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-1">
          <div>
            <p className="text-[10px] font-bold text-gray-500 mb-1.5">ویرایش</p>
            <FieldEditor def={item} value={draft} onChange={setDraft} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-gray-500 mb-1.5">پیش‌نمایش</p>
            <FieldPreview def={item} value={draft} />
          </div>
        </div>

        {error && <p className="text-[11px] text-red-400">{error}</p>}

        <div className="flex flex-wrap gap-2 pt-1">
          <button disabled={saving} onClick={save}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 text-[11px] font-black transition-colors cursor-pointer">
            <Save className="h-3.5 w-3.5" /> {saving ? '…' : 'ذخیره'}
          </button>
          <button disabled={saving || !item.isOverridden} onClick={revertDefault}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2a2e39] text-gray-300 hover:text-white disabled:opacity-30 text-[11px] font-bold transition-colors cursor-pointer">
            <RotateCcw className="h-3.5 w-3.5" /> بازگردانی به پیش‌فرض
          </button>
          <button onClick={() => setShowHistory((v) => !v)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2a2e39] text-gray-300 hover:text-white text-[11px] font-bold transition-colors cursor-pointer">
            <History className="h-3.5 w-3.5" /> تاریخچه
          </button>
        </div>
      </Panel>

      {showHistory && (
        <HistoryDrawer api={api} item={item} onClose={() => setShowHistory(false)} onRestored={() => { onSaved(); }} />
      )}
    </div>
  );
}

export function ContentManager({ api }: { api: Api }) {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [namespace, setNamespace] = useState('');
  const [items, setItems] = useState<ContentDef[] | null>(null);
  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ namespace: string; key: string } | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(() => {
    const query = new URLSearchParams();
    if (namespace) query.set('namespace', namespace);
    if (term) query.set('q', term);
    api(`/content?${query.toString()}`)
      .then((d) => { setItems(d.items); setNamespaces(d.namespaces); })
      .catch((e) => setError(e.message));
  }, [api, namespace, term]);

  useEffect(() => { load(); }, [load, tick]);

  const grouped = useMemo(() => {
    const map = new Map<string, ContentDef[]>();
    for (const item of items ?? []) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return [...map.entries()];
  }, [items]);

  const selectedItem = items?.find((i) => i.namespace === selected?.namespace && i.key === selected?.key) ?? null;

  return (
    <div className="space-y-3">
      <Panel title="جست‌وجو و فیلتر">
        <div className="flex flex-wrap gap-2">
          <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }} className="flex-1 min-w-[220px] flex items-center gap-2 bg-[#131722] border border-[#2a2e39] rounded-xl px-3 py-2.5 focus-within:border-amber-500/50 transition-colors">
            <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجو بر اساس عنوان یا متن"
              className="flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-gray-500" />
          </form>
          <select value={namespace} onChange={(e) => setNamespace(e.target.value)} className="bg-[#131722] border border-[#2a2e39] rounded-xl px-3 text-xs text-gray-200">
            <option value="">همه‌ی بخش‌ها</option>
            {namespaces.map((ns) => <option key={ns} value={ns}>{NAMESPACE_LABEL[ns] ?? ns}</option>)}
          </select>
        </div>
      </Panel>

      {error && <p className="text-[11px] text-red-400 px-1">{error}</p>}

      {selectedItem && (
        <EditorPanel
          api={api} item={selectedItem}
          onClose={() => setSelected(null)}
          onSaved={() => { setTick((n) => n + 1); }}
        />
      )}

      {!items ? (
        <p className="text-[11px] text-gray-400 py-8 text-center">در حال بارگذاری…</p>
      ) : items.length === 0 ? (
        <p className="text-[11px] text-gray-400 py-8 text-center">چیزی پیدا نشد.</p>
      ) : (
        grouped.map(([group, list]) => (
          <Panel key={group} title={group}>
            <div className="space-y-1.5">
              {list.map((item) => (
                <button
                  key={`${item.namespace}.${item.key}`}
                  onClick={() => setSelected({ namespace: item.namespace, key: item.key })}
                  className={`w-full text-right flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    selected?.namespace === item.namespace && selected?.key === item.key
                      ? 'border-amber-500/50 bg-amber-500/5'
                      : 'border-[#2a2e39] bg-[#131722] hover:border-amber-500/30'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="h-3.5 w-3.5 text-gray-500 shrink-0" />
                    <span className="text-[12px] font-bold text-gray-100 truncate">{item.label}</span>
                    <span className="text-[10px] text-gray-500 shrink-0">{TYPE_LABEL[item.type]}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.isOverridden
                      ? <span className="text-[10px] text-amber-300">ویرایش‌شده</span>
                      : <span className="text-[10px] text-gray-500">پیش‌فرض</span>}
                  </div>
                </button>
              ))}
            </div>
          </Panel>
        ))
      )}
    </div>
  );
}
