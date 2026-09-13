/**
 * Goldemy — صفحه‌ی حساب کاربری
 *
 * پروفایل، آواتار، تنظیمات و ریست حساب.
 *
 * ⚠️ همه‌ی وضعیت از بیرون می‌آید. این صفحه هیچ چیزی را خودش واکشی یا ذخیره
 * نمی‌کند — همان قاعده‌ای که کل تفکیک روی آن بنا شده: ماژول‌ها به پوسته وابسته
 * نمی‌شوند، پوسته داده و کنش را به آن‌ها می‌دهد.
 */

import {
  Settings, LogOut, Shield, Volume2, VolumeX, CheckCircle2,
  Sparkles, Lock, User,
} from 'lucide-react';

import type { UserProfile } from '../types';
import { num } from '../lib/format';
import { signTone } from '../lib/tone';
import { Avatar } from '../ui/Avatar';
import { ButtonSpinner, Shimmer } from '../ui/Loading';

export function AccountPage({
  profile, progress, userPhone, totalTrades, winRate, totalPnl, accurateCount,
  nameDraft, emailDraft, onNameChange, onEmailChange, onSave, saving,
  avatarSaving, onChooseAvatar,
  isMuted, onToggleMute,
  confirmReset, onConfirmReset, onCancelReset, onReset, onLogout,
}: {
  profile: UserProfile | null;
  progress: UserProfile['progress'] | null;
  userPhone: string;
  totalTrades: number;
  winRate: number;
  totalPnl: number;
  accurateCount: number;
  nameDraft: string;
  emailDraft: string;
  onNameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onSave: () => void;
  saving: boolean;
  avatarSaving: boolean;
  onChooseAvatar: (id: string) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  confirmReset: boolean;
  onConfirmReset: () => void;
  onCancelReset: () => void;
  onReset: () => void;
  onLogout: () => void;
}) {
  return (
      <div className="workspace-page account-page">
        <header className="workspace-heading account-heading">
          <div><p className="workspace-eyebrow">فضای شخصی تو</p><h1 className="text-2xl font-black text-ink">حساب کاربری</h1><p className="mt-2 text-sm text-muted">هویت، عملکرد و تنظیماتت در یک نگاه.</p></div>
        </header>
        {/* ── سربرگ هویت ── */}
        <section className="account-identity">
          <div className="relative flex items-center gap-4">
            <div className="relative shrink-0">
              <Avatar id={profile?.avatarId} size={64} className="rounded-2xl shadow-lg shadow-amber-500/20" />
              {progress && (
                <span className="absolute -bottom-1.5 -left-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-surface-sunken border-2 border-brand/60 text-brand text-[11px] font-black font-mono flex items-center justify-center">
                  {num(progress.level)}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-black text-ink truncate">
                {profile?.displayName?.trim() || 'معامله‌گر بی‌نام'}
              </h2>
              {progress && (
                <p className="text-xs text-brand font-bold mt-0.5">{progress.title}</p>
              )}
              <p className="text-xs text-muted font-mono mt-0.5" dir="ltr">{profile?.phone || userPhone}</p>
              {profile?.createdAt && (
                <p className="text-[11px] text-muted mt-1.5">
                  عضو گلدِمی از {new Date(profile.createdAt).toLocaleDateString('fa-IR-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' })}
                  {' · '}{num(Math.max(1, Math.ceil((Date.now() - new Date(profile.createdAt).getTime()) / 86400000)))} روز
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ── انتخاب آواتار ── */}
        <section className="account-section account-avatars">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand" /> آواتار
            </h3>
            {progress && (
              <span className="text-[11px] text-muted">
                {num((profile?.avatars || []).filter((a) => a.unlocked).length)} از {num((profile?.avatars || []).length)} باز شده
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted mb-4 leading-relaxed">
            با بالا رفتن سطح، آواتارهای تازه باز می‌شوند.
          </p>

          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
            {(profile?.avatars || []).map((a) => {
              const selected = (profile?.avatarId || 'ingot') === a.id;
              return (
                <button
                  key={a.id}
                  aria-label={a.unlocked ? a.label : `${a.label}؛ سطح ${num(a.minLevel)}`}
                  aria-pressed={selected}
                  disabled={!a.unlocked || avatarSaving}
                  onClick={() => onChooseAvatar(a.id)}
                  title={a.unlocked ? a.label : `با رسیدن به سطح ${a.minLevel} باز می‌شود`}
                  className={`relative aspect-square rounded-2xl flex items-center justify-center transition-all ${
                    selected
                      ? 'ring-2 ring-brand bg-brand/10 scale-105'
                      : a.unlocked
                        ? 'ring-1 ring-line hover:ring-brand/50 hover:scale-105 cursor-pointer'
                        : 'ring-1 ring-line cursor-not-allowed'
                  }`}
                >
                  {/* آواتار قفل‌شده کم‌رنگ می‌شود ولی محو نه: کاربر باید ببیند
                      دارد برای چه چیزی تلاش می‌کند، وگرنه قفل انگیزه نمی‌سازد. */}
                  <Avatar id={a.id} size={44} className={a.unlocked ? '' : 'opacity-70'} />
                  {!a.unlocked && (
                    <span className="absolute inset-0 flex flex-col items-center justify-center bg-surface-sunken/60 rounded-2xl gap-0.5">
                      <Lock className="w-3.5 h-3.5 text-ink-2" />
                      <span className="text-[11px] font-mono font-bold text-ink-2">سطح {num(a.minLevel)}</span>
                    </span>
                  )}
                  {selected && (
                    <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-brand flex items-center justify-center">
                      <CheckCircle2 className="w-3 h-3 text-surface" />
                    </span>
                  )}
                </button>
              );
            })}
            {!profile?.avatars && Array.from({ length: 12 }).map((_, i) => (
              <Shimmer key={i} className="aspect-square rounded-2xl" />
            ))}
          </div>
        </section>

        {/* ── خلاصه‌ی عملکرد ── */}
        <div className="account-performance" aria-label="خلاصه عملکرد">
          {[
            { label: 'معاملات', value: num(totalTrades), color: 'text-ink' },
            { label: 'نرخ برد', value: `${num(winRate)}٪`, color: totalTrades === 0 ? 'text-muted' : winRate >= 50 ? 'text-brand' : 'text-alert' },
            { label: 'سود/زیان کل', value: num(totalPnl), color: signTone(totalPnl, { flat: 'text-ink' }) },
            { label: 'معامله‌ی دقیق', value: `${num(accurateCount)}/${num(totalTrades)}`, color: totalTrades === 0 ? 'text-muted' : 'text-brand' },
          ].map((s) => (
            <div key={s.label} className="account-stat">
              <p dir="ltr" className={`text-xl font-black font-mono tnum ${s.color}`}>{s.value}</p>
              <p className="text-[11px] text-muted mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* ── ویرایش اطلاعات ── */}
        <section className="account-section account-details space-y-4">
          <h3 className="text-sm font-bold text-ink flex items-center gap-2"><User className="w-4 h-4 text-brand" /> اطلاعات شخصی</h3>

          <div>
            <label htmlFor="account-name" className="text-xs text-muted block mb-1.5">نام نمایشی</label>
            <input
              id="account-name" autoComplete="nickname"
              type="text" value={nameDraft} maxLength={60}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="مثلاً: امیر"
              className="w-full bg-surface border border-line rounded-xl px-4 py-3 text-sm text-ink outline-none focus:border-brand/50 transition-colors placeholder:text-muted"
            />
          </div>

          <div>
            <label htmlFor="account-email" className="text-xs text-muted block mb-1.5">ایمیل (اختیاری)</label>
            <input
              id="account-email" autoComplete="email"
              type="email" dir="ltr" value={emailDraft} maxLength={200}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-surface border border-line rounded-xl px-4 py-3 text-sm text-ink text-left outline-none focus:border-brand/50 transition-colors placeholder:text-muted font-mono"
            />
          </div>

          <div>
            <label className="text-[11px] text-muted block mb-1.5">شماره موبایل</label>
            <div className="w-full bg-surface/60 border border-line/60 rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-muted font-mono" dir="ltr">{profile?.phone || userPhone}</span>
              <span className="text-[11px] text-muted flex items-center gap-1"><Lock className="w-3 h-3" /> قابل تغییر نیست</span>
            </div>
          </div>

          <button
            onClick={onSave} disabled={saving}
            className="w-full bg-brand hover:bg-brand text-surface font-black py-3 rounded-xl text-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {saving
              ? <span className="flex items-center justify-center gap-2"><ButtonSpinner /> در حال ذخیره...</span>
              : 'ذخیره‌ی تغییرات'}
          </button>
        </section>

        {/* ── تنظیمات ── */}
        <section className="account-section account-settings space-y-3">
          <h3 className="text-sm font-bold text-ink flex items-center gap-2"><Settings className="w-4 h-4 text-muted" /> تنظیمات</h3>

          <button
            onClick={onToggleMute}
            role="switch" aria-checked={!isMuted}
            className="w-full flex items-center justify-between bg-surface border border-line rounded-xl px-4 py-3 hover:border-line-loud transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-xs text-ink-2">
              {isMuted ? <VolumeX className="w-4 h-4 text-muted" /> : <Volume2 className="w-4 h-4 text-brand" />}
              صدای اعلان‌ها
            </span>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${isMuted ? 'bg-line/50 text-muted' : 'bg-brand/15 text-brand'}`}>
              {isMuted ? 'خاموش' : 'روشن'}
            </span>
          </button>
        </section>

        {/* ── ناحیه‌ی خطر ── */}
        <section className="account-section account-sensitive space-y-3">
          <h3 className="text-sm font-bold text-alert flex items-center gap-2"><Shield className="w-4 h-4" /> ناحیه‌ی حساس</h3>
          <p className="text-[11px] text-muted leading-relaxed">
            ریست حساب، همه‌ی معاملات، ژورنال‌ها و تحلیل رفتاری‌ات را برای همیشه پاک می‌کند و موجودی را به حالت اول برمی‌گرداند. این کار برگشت‌پذیر نیست.
          </p>

          {!confirmReset ? (
            <button
              onClick={onConfirmReset}
              className="w-full bg-alert/10 hover:bg-alert/20 border border-alert/30 text-alert text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              ریست کردن حساب
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={onReset}
                className="flex-1 bg-alert hover:bg-alert text-ink text-xs font-black py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                بله، همه‌چیز پاک شود
              </button>
              <button
                onClick={onCancelReset}
                className="flex-1 bg-surface border border-line text-ink-2 text-xs font-bold py-2.5 rounded-xl hover:text-ink transition-colors cursor-pointer"
              >
                انصراف
              </button>
            </div>
          )}

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 text-xs text-muted hover:text-alert py-2.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> خروج از حساب
          </button>
        </section>
      </div>  );
}
