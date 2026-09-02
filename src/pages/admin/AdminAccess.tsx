/**
 * Goldemy — سطح‌بندی دسترسی ادمین‌ها
 *
 * فقط مدیر ارشد این را می‌بیند. سرور هم مستقل از رابط بررسی می‌کند
 * (`SUPER_ONLY` در `server/services/adminScopes.js`)، پس پنهان کردنِ این
 * کارت یک تصمیم امنیتی نیست — فقط نشان ندادنِ چیزی است که به کار بقیه نمی‌آید.
 *
 * ⚠️ فهرستِ بخش‌ها و پیش‌تنظیم‌ها از سرور می‌آید، نه از این فایل. اگر این‌جا
 * کپی می‌شد، اولین بخشی که به سرور اضافه می‌شد در رابط غایب می‌ماند و کسی
 * نمی‌فهمید چرا دسترسی‌اش قابل دادن نیست.
 */

import { useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, Crown, Loader2, ShieldCheck } from 'lucide-react';

export type Level = 'none' | 'view' | 'edit';
export type Scopes = Record<string, Level>;

export type Section = { id: string; label: string; maxLevel: Level; tabs?: string[]; note?: string };
type Preset = { id: string; label: string; description: string; scopes: Scopes };
type Admin = {
  id: string; phone: string; displayName: string | null;
  bootstrap: boolean; scopes: Scopes; createdAt: string;
};

const RANK: Record<Level, number> = { none: 0, view: 1, edit: 2 };

/** آیا این نقشه اجازه‌ی `level` روی `section` را می‌دهد؟ قرینه‌ی `allows` سمت سرور. */
export function allows(scopes: Scopes | null | undefined, section: string | null, level: Level) {
  if (!section) return false;
  return RANK[scopes?.[section] ?? 'none'] >= RANK[level];
}

const LEVEL_LABEL: Record<Level, string> = { none: 'بسته', view: 'دیدن', edit: 'دستکاری' };

export function AdminAccess({ api }: { api: (path: string, init?: RequestInit) => Promise<any> }) {
  const [data, setData] = useState<{ admins: Admin[]; sections: Section[]; presets: Preset[] } | null>(null);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Scopes>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const load = useCallback(() => {
    setError('');
    api('/admins')
      .then(setData)
      .catch((e: any) => setError(e?.message || 'فهرست ادمین‌ها نیامد.'));
  }, [api]);

  useEffect(() => { load(); }, [load]);

  const open = (admin: Admin) => {
    if (openId === admin.id) { setOpenId(null); return; }
    setOpenId(admin.id);
    setDraft({ ...admin.scopes });
    setSaved(null);
  };

  const save = async (admin: Admin) => {
    setSaving(true);
    setError('');
    try {
      await api(`/users/${admin.id}/scopes`, { method: 'POST', body: JSON.stringify({ scopes: draft }) });
      setSaved(admin.id);
      load();
    } catch (e: any) {
      setError(e?.message || 'ذخیره نشد.');
    } finally {
      setSaving(false);
    }
  };

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-line bg-surface-raised p-5">
        <p className="text-body text-ink-2">فهرست ادمین‌ها نیامد.</p>
        <p className="mt-1 text-caption text-muted">{error}</p>
        <button onClick={load} className="mt-3 rounded-lg border border-line px-3 py-2 text-caption text-ink-2 hover:border-line-loud">
          دوباره امتحان کن
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface-raised p-5 text-caption text-muted">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> در حال خواندن…
      </div>
    );
  }

  const scoped = data.admins.filter((a) => !a.bootstrap);

  return (
    <section className="rounded-2xl border border-line bg-surface-raised p-5">
      <div className="mb-1 flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-brand" />
        <h2 className="text-heading text-ink">دسترسی ادمین‌ها</h2>
      </div>
      <p className="mb-4 text-caption leading-6 text-muted">
        هر بخش را جدا بده: <strong className="text-ink-2">دیدن</strong> یعنی فقط تماشا،
        {' '}<strong className="text-ink-2">دستکاری</strong> یعنی می‌تواند عوضش کند.
        کسی که ادمین نیست، اول باید در همین تب نقشش ادمین شود.
      </p>

      {error && <p className="mb-3 rounded-lg border border-alert/40 bg-alert/10 px-3 py-2 text-caption text-alert" role="alert">{error}</p>}

      {scoped.length === 0 && (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-caption leading-7 text-muted">
          هنوز هیچ ادمینِ محدودی نداری.
          <br />
          کاربر را از فهرست پایین باز کن، نقشش را «ادمین» کن، بعد همین‌جا دسترسی‌هایش را بده.
        </p>
      )}

      <ul className="space-y-2">
        {data.admins.map((admin) => {
          const isOpen = openId === admin.id;
          const granted = Object.entries(admin.scopes);
          return (
            <li key={admin.id} className="rounded-xl border border-line bg-surface-sunken">
              <button
                onClick={() => !admin.bootstrap && open(admin)}
                disabled={admin.bootstrap}
                aria-expanded={isOpen}
                className={`flex w-full items-center gap-3 px-4 py-3 text-right ${admin.bootstrap ? 'cursor-default' : 'cursor-pointer hover:bg-surface-raised/50'}`}
              >
                {admin.bootstrap
                  ? <Crown className="h-4 w-4 shrink-0 text-brand" aria-hidden />
                  : (isOpen ? <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden /> : <ChevronLeft className="h-4 w-4 shrink-0 text-muted" aria-hidden />)}
                <span className="min-w-0 flex-1">
                  <span className="block text-body text-ink">{admin.displayName || 'بی‌نام'}</span>
                  <span className="block text-caption tnum text-muted" dir="ltr">{admin.phone}</span>
                </span>
                <span className="shrink-0 text-caption text-muted">
                  {admin.bootstrap
                    ? <span className="text-brand">مدیر ارشد — همه‌ی دسترسی‌ها</span>
                    : granted.length === 0
                      ? 'هیچ دسترسی‌ای ندارد'
                      : `${granted.length} بخش`}
                </span>
              </button>

              {admin.bootstrap && (
                <p className="border-t border-line px-4 py-2 text-caption leading-6 text-muted">
                  دسترسی‌اش از <code className="text-ink-2">ADMIN_PHONES</code> می‌آید، نه از دیتابیس — پس از اینجا قابل تغییر نیست.
                </p>
              )}

              {isOpen && !admin.bootstrap && (
                <div className="border-t border-line p-4">
                  <div className="mb-4">
                    <p className="mb-2 text-caption text-muted">شروع سریع:</p>
                    <div className="flex flex-wrap gap-2">
                      {data.presets.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setDraft({ ...p.scopes })}
                          title={p.description}
                          className="rounded-lg border border-line px-3 py-2 text-caption text-ink-2 transition-colors hover:border-brand/40 hover:text-brand"
                        >
                          {p.label}
                        </button>
                      ))}
                      <button
                        onClick={() => setDraft({})}
                        className="rounded-lg border border-line px-3 py-2 text-caption text-muted transition-colors hover:border-line-loud"
                      >
                        همه را ببند
                      </button>
                    </div>
                  </div>

                  <ul className="space-y-1.5">
                    {data.sections.map((section) => {
                      const current = draft[section.id] ?? 'none';
                      const levels: Level[] = section.maxLevel === 'edit' ? ['none', 'view', 'edit'] : ['none', 'view'];
                      return (
                        <li key={section.id} className="flex flex-wrap items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-surface-raised/40">
                          <span className="min-w-[9rem] flex-1">
                            <span className="block text-body text-ink-2">{section.label}</span>
                            {section.note && <span className="block text-caption leading-5 text-muted">{section.note}</span>}
                          </span>
                          <span className="flex shrink-0 overflow-hidden rounded-lg border border-line" role="group" aria-label={`دسترسی ${section.label}`}>
                            {levels.map((level) => (
                              <button
                                key={level}
                                onClick={() => setDraft((d) => {
                                  const next = { ...d };
                                  if (level === 'none') delete next[section.id];
                                  else next[section.id] = level;
                                  return next;
                                })}
                                aria-pressed={current === level}
                                className={`px-3 py-1.5 text-caption transition-colors ${
                                  current === level ? 'bg-brand text-surface font-bold' : 'text-muted hover:text-ink-2'
                                }`}
                              >
                                {LEVEL_LABEL[level]}
                              </button>
                            ))}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-4 flex items-center gap-3">
                    <button
                      onClick={() => save(admin)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-caption font-bold text-surface transition-colors hover:bg-brand-soft disabled:opacity-60"
                    >
                      {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      ذخیره‌ی دسترسی‌ها
                    </button>
                    {saved === admin.id && !saving && <span className="text-caption text-brand">ذخیره شد.</span>}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
