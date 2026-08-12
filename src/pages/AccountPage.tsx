/**
 * Goldemy — صفحه‌ی حساب کاربری
 *
 * پروفایل، آواتار، تنظیمات و ریست حساب.
 *
 * ⚠️ همه‌ی وضعیت از بیرون می‌آید. این صفحه هیچ چیزی را خودش واکشی یا ذخیره
 * نمی‌کند — همان قاعده‌ای که کل تفکیک روی آن بنا شده: ماژول‌ها به پوسته وابسته
 * نمی‌شوند، پوسته داده و کنش را به آن‌ها می‌دهد.
 */

import { motion } from 'motion/react';
import {
  Settings, LogOut, Shield, Volume2, VolumeX, Trophy, AlertTriangle, CheckCircle2,
  Sparkles, Lock, User,
} from 'lucide-react';

import type { UserProfile } from '../types';
import { num } from '../lib/format';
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
      <div className="space-y-5 max-w-3xl mx-auto">
        {/* ── سربرگ هویت ── */}
        <div className="relative overflow-hidden bg-gradient-to-l from-amber-500/10 via-[#1e222d] to-[#1e222d] border border-amber-500/20 rounded-2xl p-6">
          <div className="absolute -top-20 -left-10 w-56 h-56 bg-amber-500 rounded-full blur-3xl opacity-10" />
          <div className="relative flex items-center gap-4">
            <div className="relative shrink-0">
              <Avatar id={profile?.avatarId} size={64} className="rounded-2xl shadow-lg shadow-amber-500/20" />
              {progress && (
                <span className="absolute -bottom-1.5 -left-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-[#0d0f14] border-2 border-amber-500/60 text-amber-400 text-[11px] font-black font-mono flex items-center justify-center">
                  {num(progress.level)}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-black text-white truncate">
                {profile?.displayName?.trim() || 'معامله‌گر بی‌نام'}
              </h2>
              {progress && (
                <p className="text-xs text-amber-400 font-bold mt-0.5">{progress.title}</p>
              )}
              <p className="text-xs text-gray-400 font-mono mt-0.5" dir="ltr">{profile?.phone || userPhone}</p>
              {profile?.createdAt && (
                <p className="text-[11px] text-gray-400 mt-1.5">
                  عضو گلدِمی از {new Date(profile.createdAt).toLocaleDateString('fa-IR-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' })}
                  {' · '}{num(Math.max(1, Math.ceil((Date.now() - new Date(profile.createdAt).getTime()) / 86400000)))} روز
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ── انتخاب آواتار ── */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> آواتار
            </h3>
            {progress && (
              <span className="text-[11px] text-gray-400">
                {num((profile?.avatars || []).filter((a) => a.unlocked).length)} از {num((profile?.avatars || []).length)} باز شده
              </span>
            )}
          </div>
          <p className="text-[11px] text-gray-400 mb-4 leading-relaxed">
            با بالا رفتن سطح، آواتارهای تازه باز می‌شوند.
          </p>

          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
            {(profile?.avatars || []).map((a) => {
              const selected = (profile?.avatarId || 'ingot') === a.id;
              return (
                <button
                  key={a.id}
                  disabled={!a.unlocked || avatarSaving}
                  onClick={() => onChooseAvatar(a.id)}
                  title={a.unlocked ? a.label : `با رسیدن به سطح ${a.minLevel} باز می‌شود`}
                  className={`relative aspect-square rounded-2xl flex items-center justify-center transition-all ${
                    selected
                      ? 'ring-2 ring-amber-400 bg-amber-500/10 scale-105'
                      : a.unlocked
                        ? 'ring-1 ring-[#2a2e39] hover:ring-amber-500/50 hover:scale-105 cursor-pointer'
                        : 'ring-1 ring-[#2a2e39] cursor-not-allowed'
                  }`}
                >
                  {/* آواتار قفل‌شده کم‌رنگ می‌شود ولی محو نه: کاربر باید ببیند
                      دارد برای چه چیزی تلاش می‌کند، وگرنه قفل انگیزه نمی‌سازد. */}
                  <Avatar id={a.id} size={44} className={a.unlocked ? '' : 'opacity-70'} />
                  {!a.unlocked && (
                    <span className="absolute inset-0 flex flex-col items-center justify-center bg-[#0d0f14]/60 rounded-2xl gap-0.5">
                      <Lock className="w-3.5 h-3.5 text-gray-300" />
                      <span className="text-[11px] font-mono font-bold text-gray-300">سطح {num(a.minLevel)}</span>
                    </span>
                  )}
                  {selected && (
                    <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center">
                      <CheckCircle2 className="w-3 h-3 text-slate-900" />
                    </span>
                  )}
                </button>
              );
            })}
            {!profile?.avatars && Array.from({ length: 12 }).map((_, i) => (
              <Shimmer key={i} className="aspect-square rounded-2xl" />
            ))}
          </div>
        </div>

        {/* ── خلاصه‌ی عملکرد ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'معاملات', value: num(totalTrades), color: 'text-white' },
            { label: 'نرخ برد', value: `${num(winRate)}٪`, color: winRate >= 50 ? 'text-emerald-400' : 'text-red-400' },
            { label: 'سود/زیان کل', value: num(totalPnl), color: totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400' },
            { label: 'معامله‌ی دقیق', value: `${num(accurateCount)}/${num(totalTrades)}`, color: 'text-amber-400' },
          ].map((s) => (
            <div key={s.label} className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 text-center">
              <p className={`text-base font-black font-mono ${s.color}`}>{s.value}</p>
              <p className="text-[11px] text-gray-400 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* ── ویرایش اطلاعات ── */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2"><User className="w-4 h-4 text-amber-400" /> اطلاعات شخصی</h3>

          <div>
            <label className="text-[11px] text-gray-400 block mb-1.5">نام نمایشی</label>
            <input
              type="text" value={nameDraft} maxLength={60}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="مثلاً: امیر"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-amber-500/50 transition-colors placeholder:text-gray-500"
            />
          </div>

          <div>
            <label className="text-[11px] text-gray-400 block mb-1.5">ایمیل (اختیاری)</label>
            <input
              type="email" dir="ltr" value={emailDraft} maxLength={200}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 text-sm text-white text-left outline-none focus:border-amber-500/50 transition-colors placeholder:text-gray-500 font-mono"
            />
          </div>

          <div>
            <label className="text-[11px] text-gray-400 block mb-1.5">شماره موبایل</label>
            <div className="w-full bg-[#131722]/60 border border-[#2a2e39]/60 rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-gray-400 font-mono" dir="ltr">{profile?.phone || userPhone}</span>
              <span className="text-[11px] text-gray-400 flex items-center gap-1"><Lock className="w-3 h-3" /> قابل تغییر نیست</span>
            </div>
          </div>

          <button
            onClick={onSave} disabled={saving}
            className="w-full bg-amber-500 hover:bg-amber-400 text-slate-900 font-black py-3 rounded-xl text-sm transition-all cursor-pointer disabled:opacity-50"
          >
            {saving
              ? <span className="flex items-center justify-center gap-2"><ButtonSpinner /> در حال ذخیره...</span>
              : 'ذخیره‌ی تغییرات'}
          </button>
        </div>

        {/* ── تنظیمات ── */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2"><Settings className="w-4 h-4 text-gray-400" /> تنظیمات</h3>

          <button
            onClick={onToggleMute}
            className="w-full flex items-center justify-between bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-3 hover:border-[#3a3f4d] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-xs text-gray-300">
              {isMuted ? <VolumeX className="w-4 h-4 text-gray-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              صدای اعلان‌ها
            </span>
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${isMuted ? 'bg-gray-700/50 text-gray-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
              {isMuted ? 'خاموش' : 'روشن'}
            </span>
          </button>
        </div>

        {/* ── ناحیه‌ی خطر ── */}
        <div className="bg-red-500/[0.04] border border-red-500/25 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-red-400 flex items-center gap-2"><Shield className="w-4 h-4" /> ناحیه‌ی حساس</h3>
          <p className="text-[11px] text-gray-400 leading-relaxed">
            ریست حساب، همه‌ی معاملات، ژورنال‌ها و تحلیل رفتاری‌ات را برای همیشه پاک می‌کند و موجودی را به حالت اول برمی‌گرداند. این کار برگشت‌پذیر نیست.
          </p>

          {!confirmReset ? (
            <button
              onClick={onConfirmReset}
              className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              ریست کردن حساب
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={onReset}
                className="flex-1 bg-red-500 hover:bg-red-400 text-white text-xs font-black py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                بله، همه‌چیز پاک شود
              </button>
              <button
                onClick={onCancelReset}
                className="flex-1 bg-[#131722] border border-[#2a2e39] text-gray-300 text-xs font-bold py-2.5 rounded-xl hover:text-white transition-colors cursor-pointer"
              >
                انصراف
              </button>
            </div>
          )}

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-red-400 py-2.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> خروج از حساب
          </button>
        </div>
      </div>  );
}
