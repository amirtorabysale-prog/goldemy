/**
 * Goldemy — پیمان روزانه
 *
 * چیزی که کاربر *پیش از* اولین معامله‌ی روز تعیین می‌کند: جهت، سقف زیان، تعداد
 * ورود. سنجه‌های زنده و گزارش پایان روز از سرور می‌آیند
 * (server/services/dailyPlan.js) و اینجا فقط نمایش داده می‌شوند.
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import {
  TrendingUp,
  ArrowDownRight,
  Minus,
  Shield,
  CheckCircle2,
  X,
  Target,
  Flame,
  Clock,
  Info,
  type LucideIcon,
} from 'lucide-react';

import type { DayBias, DailyPlan, PlanStatus, DayReview } from '../types';
import { num, REPORT_DATE } from '../lib/format';

export const BIAS_META: Record<DayBias, { label: string; hint: string; Icon: LucideIcon; accent: string; ring: string }> = {
  up:         { label: 'صعودی می‌بینم',       hint: 'انتظار دارم قیمت بالا برود',       Icon: TrendingUp,      accent: 'text-emerald-400', ring: 'border-emerald-500/50 bg-emerald-500/10' },
  down:       { label: 'نزولی می‌بینم',        hint: 'انتظار دارم قیمت پایین بیاید',     Icon: ArrowDownRight,  accent: 'text-red-400',     ring: 'border-red-500/50 bg-red-500/10' },
  neutral:    { label: 'بی‌جهت / رنج',         hint: 'جهت مشخصی ندارم؛ فقط ستاپ خوب',   Icon: Minus,           accent: 'text-sky-400',     ring: 'border-sky-500/50 bg-sky-500/10' },
  'stay-out': { label: 'امروز معامله نمی‌کنم', hint: 'شرایط مناسب نیست',                 Icon: Shield,          accent: 'text-violet-300',  ring: 'border-violet-500/50 bg-violet-500/10' },
};

/** یک سنجه‌ی مصرف — چقدر از بودجه‌ی امروز رفته. */
export function BudgetMeter({ label, used, total, breached, format = (n: number) => num(n) }: {
  label: string; used: number; total: number; breached: boolean; format?: (n: number) => string;
}) {
  const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
  const color = breached ? '#ef4444' : pct > 66 ? '#f59e0b' : '#10b981';
  return (
    <div className="flex-1 min-w-0 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-gray-400 whitespace-nowrap">{label}</span>
        <span className="text-[11px] font-mono truncate" style={{ color }}>
          {format(used)}<span className="text-gray-400">/{format(total)}</span>
        </span>
      </div>
      <div className="h-1 rounded-full bg-[#2a2e39] overflow-hidden">
        <motion.div className="h-full rounded-full" style={{ background: color }}
          initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
      </div>
    </div>
  );
}

/**
 * نوار پیمان — بالای فرم سفارش، همیشه در دید.
 *
 * بدون این، پیمان صبح تا شب فراموش می‌شود و گزارش پایان روز به یک سورپرایز
 * تبدیل می‌شود به‌جای یک یادآوری.
 */
export function PlanStrip({ plan, status, streak, onOpenReview, onEdit }: {
  plan: DailyPlan; status: PlanStatus; streak: number; onOpenReview: () => void; onEdit: () => void;
}) {
  const meta = BIAS_META[plan.bias];
  const breached = status.lossBreached || status.tradesBreached || status.offBias > 0;

  return (
    <div className={`rounded-xl border p-3 space-y-2.5 transition-colors ${breached ? 'border-red-500/40 bg-red-500/5' : 'border-[#2a2e39] bg-[#1e222d]'}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <meta.Icon className={`h-3.5 w-3.5 shrink-0 ${meta.accent}`} />
          <span className={`text-[11px] font-bold truncate ${meta.accent}`}>{meta.label}</span>
          {streak > 0 && (
            <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full shrink-0" title="روزهای پیاپی که به پیمانت پایبند بودی">
              <Flame className="h-2.5 w-2.5" />{num(streak)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onOpenReview} className="text-[11px] text-gray-400 hover:text-amber-400 transition-colors cursor-pointer">گزارش روز</button>
          <span className="text-gray-700 text-[11px]">·</span>
          <button onClick={onEdit} className="text-[11px] text-gray-400 hover:text-amber-400 transition-colors cursor-pointer">ویرایش</button>
        </div>
      </div>

      {/* ⚠️ کنار هم نه: ستون فرم سفارش باریک است و عددی مثل ۱٬۴۰۰٬۰۰۰/۵۰۰٬۰۰۰
          بریده می‌شد. روی هم، هر دو همیشه کامل خوانده می‌شوند. */}
      <div className="space-y-2">
        <BudgetMeter label="ورود" used={status.tradesUsed} total={plan.maxTrades} breached={status.tradesBreached} />
        <BudgetMeter label="سقف زیان" used={status.lossUsed} total={plan.maxLoss} breached={status.lossBreached} />
      </div>

      {plan.note && <p className="text-[11px] text-gray-400 leading-relaxed border-r-2 border-[#2a2e39] pr-2">{plan.note}</p>}
    </div>
  );
}

const LOSS_PRESETS = [500_000, 1_000_000, 2_500_000, 5_000_000];
const TRADE_PRESETS = [1, 2, 3, 5];

/** چک‌این صبح — عمداً یک صفحه است، نه ویزارد چندمرحله‌ای. باید ۹۰ ثانیه باشد. */
export function DailyCheckIn({ initial, onSubmit, onSkip, saving, error }: {
  initial: DailyPlan | null;
  onSubmit: (plan: { bias: DayBias; maxLoss: number; maxTrades: number; note: string }) => void;
  onSkip: () => void; saving: boolean; error: string | null;
}) {
  const [bias, setBias] = useState<DayBias | null>(initial?.bias ?? null);
  const [maxLoss, setMaxLoss] = useState(initial ? String(initial.maxLoss) : '1000000');
  const [maxTrades, setMaxTrades] = useState(initial ? String(initial.maxTrades) : '3');
  const [note, setNote] = useState(initial?.note ?? '');

  const stayOut = bias === 'stay-out';

  return (
    <div className="fixed inset-0 z-[119] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}
        className="relative w-full max-w-lg bg-[#1e222d] border border-[#2a2e39] rounded-2xl z-10 overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 pt-5 pb-4 border-b border-[#2a2e39] bg-gradient-to-l from-amber-500/10 via-transparent to-transparent">
          <div className="flex items-center gap-2 text-amber-400">
            <Clock className="h-4 w-4" />
            <span className="text-[11px] font-black">پیش از بازار · 90 ثانیه</span>
          </div>
          <p className="text-sm text-gray-100 font-bold mt-2 leading-relaxed">
            امروز با چه برنامه‌ای وارد می‌شوی؟
          </p>
          <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">
            شب، همین حرف‌ها را با کاری که واقعاً کردی مقایسه می‌کنیم — با معیار خودت، نه معیار ما.
          </p>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          <div className="space-y-2">
            <p className="text-[11px] text-gray-400 font-bold">سناریوی امروز</p>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(BIAS_META) as DayBias[]).map((key) => {
                const meta = BIAS_META[key];
                const active = bias === key;
                return (
                  <button key={key} onClick={() => setBias(key)}
                    className={`text-right p-3 rounded-xl border transition-all cursor-pointer ${active ? meta.ring : 'border-[#2a2e39] bg-[#131722] hover:border-[#3a3f4d]'}`}>
                    <div className="flex items-center gap-1.5">
                      <meta.Icon className={`h-3.5 w-3.5 ${active ? meta.accent : 'text-gray-400'}`} />
                      <span className={`text-[11px] font-bold ${active ? meta.accent : 'text-gray-300'}`}>{meta.label}</span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">{meta.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* در روزِ «معامله نمی‌کنم» سقف‌ها بی‌معنا می‌شوند، ولی حذفشان یعنی اگر
              کاربر نظرش عوض شد هیچ محافظی ندارد — پس فقط کم‌رنگ می‌شوند. */}
          <div className={`space-y-4 transition-opacity ${stayOut ? 'opacity-40' : ''}`}>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-gray-400 font-bold">سقف زیان امروز</p>
                <span className="text-[11px] text-gray-400">وقتی به آن رسیدی، دست نگه دار</span>
              </div>
              <div className="bg-[#131722] border border-[#2a2e39] rounded-xl flex items-center px-3 py-2.5 focus-within:border-amber-500/50 transition-colors">
                <input type="number" dir="ltr" value={maxLoss} onChange={(e) => setMaxLoss(e.target.value)}
                  className="flex-1 w-full bg-transparent text-white text-sm font-mono text-left outline-none" />
                <span className="text-gray-400 text-[11px] mr-2">تومان</span>
              </div>
              <div className="flex gap-1.5">
                {LOSS_PRESETS.map((v) => (
                  <button key={v} onClick={() => setMaxLoss(String(v))}
                    className={`flex-1 rounded-lg py-1.5 text-[11px] border transition-colors cursor-pointer ${String(v) === maxLoss ? 'border-amber-500/50 bg-amber-500/10 text-amber-400' : 'border-[#2a2e39] bg-[#131722] text-gray-400 hover:text-white'}`}>
                    {num(v)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] text-gray-400 font-bold">حداکثر تعداد ورود</p>
              <div className="flex gap-1.5">
                {TRADE_PRESETS.map((v) => (
                  <button key={v} onClick={() => setMaxTrades(String(v))}
                    className={`flex-1 rounded-lg py-2 text-[11px] font-bold border transition-colors cursor-pointer ${String(v) === maxTrades ? 'border-amber-500/50 bg-amber-500/10 text-amber-400' : 'border-[#2a2e39] bg-[#131722] text-gray-400 hover:text-white'}`}>
                    {num(v)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] text-gray-400 font-bold">چه چیزی باعث می‌شود امروز اصلاً معامله نکنی؟</p>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={160}
              placeholder="مثلاً: اگر تا ساعت 11 جهت مشخص نشد، بی‌خیال"
              className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-3 py-2.5 text-[11px] text-white outline-none focus:border-amber-500/50 transition-colors placeholder:text-gray-500" />
          </div>

          {error && <p className="text-[11px] text-red-400 leading-relaxed">{error}</p>}

          <div className="flex gap-2">
            <button
              disabled={!bias || saving}
              onClick={() => onSubmit({ bias: bias!, maxLoss: parseInt(maxLoss) || 0, maxTrades: parseInt(maxTrades) || 0, note })}
              className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 text-slate-900 text-[12px] font-black transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving ? 'در حال ثبت…' : 'پیمان امروز را ثبت کن'}
            </button>
            <button onClick={onSkip} className="px-4 py-3 rounded-xl bg-[#131722] border border-[#2a2e39] text-gray-400 hover:text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap">
              بعداً
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const VERDICT_META = {
  kept:    { label: 'پایبند ماندی', tone: 'text-emerald-400', bg: 'from-emerald-500/15', Icon: CheckCircle2 },
  slipped: { label: 'انحراف جزئی',  tone: 'text-amber-400',   bg: 'from-amber-500/15',   Icon: Info },
  broken:  { label: 'خارج از برنامه', tone: 'text-red-400',   bg: 'from-red-500/15',     Icon: X },
} as const;

/** گزارش پایان روز. */
export function DayReviewModal({ review, streak, onClose }: { review: DayReview; streak: number; onClose: () => void }) {
  const meta = VERDICT_META[review.verdict];

  return (
    <div className="fixed inset-0 z-[118] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm cursor-pointer" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}
        className="relative w-full max-w-md bg-[#1e222d] border border-[#2a2e39] rounded-2xl z-10 overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className={`relative px-5 pt-5 pb-4 border-b border-[#2a2e39] bg-gradient-to-l ${meta.bg} via-transparent to-transparent`}>
          <button onClick={onClose} className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors cursor-pointer"><X className="h-4 w-4" /></button>
          <div className={`flex items-center gap-2 ${meta.tone}`}>
            <meta.Icon className="h-4 w-4" />
            <span className="text-[11px] font-black">{meta.label}</span>
            {streak > 0 && (
              <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full">
                <Flame className="h-2.5 w-2.5" />{num(streak)} روز
              </span>
            )}
          </div>
          {/* ⚠️ کلید تاریخ (2026-08-11) در متن راست‌به‌چپ برعکس دیده می‌شود.
              همان قالبی که گزارش هفتگی دارد، هم خواناتر است هم این مشکل را ندارد. */}
          <p className="text-[11px] text-gray-400 mt-1">گزارش پایان روز · {REPORT_DATE(`${review.date}T00:00:00`)}</p>
          <p className="text-sm text-gray-100 leading-relaxed mt-3 font-bold">{review.headline}</p>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* سه چک — همان سه چیزی که صبح تعیین شده بود، به همان ترتیب */}
          <div className="space-y-2">
            {review.checks.map((check) => (
              <div key={check.key}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${check.state === 'pass' ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
                <div className="flex items-center gap-2 min-w-0">
                  {check.state === 'pass'
                    ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    : <X className="h-3.5 w-3.5 text-red-400 shrink-0" />}
                  <span className="text-[11px] font-bold text-gray-200 whitespace-nowrap">{check.label}</span>
                </div>
                <span className={`text-[11px] font-mono truncate ${check.state === 'pass' ? 'text-gray-400' : 'text-red-400'}`}>{check.detail}</span>
              </div>
            ))}
          </div>

          {review.note && (
            <div className="rounded-xl border border-[#2a2e39] bg-[#131722] p-3">
              <p className="text-[11px] text-gray-400 mb-1">شرطی که صبح گذاشته بودی</p>
              <p className="text-[11px] text-gray-300 leading-relaxed">{review.note}</p>
            </div>
          )}

          {review.biggestMistake && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-400">
                <Target className="h-3.5 w-3.5" />
                <span className="text-[11px] font-black">بزرگ‌ترین خطای امروز: {review.biggestMistake.label}</span>
              </div>
              <p className="text-[11px] text-gray-300">در {num(review.biggestMistake.misses)} معامله امتیازش را کامل نگرفتی.</p>
              {review.biggestMistake.hint && (
                <p className="text-[11px] text-gray-400 leading-relaxed border-r-2 border-amber-500/30 pr-2">{review.biggestMistake.hint}</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'ورود', value: num(review.trades), tone: 'text-gray-200' },
              { label: 'دقت', value: review.accuracy === null ? '—' : num(review.accuracy), tone: review.accuracy === null ? 'text-gray-400' : 'text-amber-400' },
              { label: 'سود/زیان', value: num(review.realized), tone: review.realized >= 0 ? 'text-emerald-400' : 'text-red-400' },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#131722] border border-[#2a2e39]/60 rounded-xl p-3 text-center">
                <p className={`font-mono font-black text-sm ${stat.tone} truncate`}>{stat.value}</p>
                <p className="text-[11px] text-gray-400 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>

          <button onClick={onClose} className="w-full py-3 rounded-xl bg-[#131722] border border-[#2a2e39] text-gray-300 hover:text-white text-[12px] font-bold transition-colors cursor-pointer">
            بستن
          </button>
        </div>
      </motion.div>
    </div>
  );
}

