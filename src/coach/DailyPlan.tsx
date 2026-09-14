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
import { signTone } from '../lib/tone';
import { NumberInput } from '../ui/NumberInput';

export const BIAS_META: Record<DayBias, { label: string; hint: string; Icon: LucideIcon; accent: string; ring: string }> = {
  up:         { label: 'صعودی می‌بینم',       hint: 'انتظار دارم قیمت بالا برود',       Icon: TrendingUp,      accent: 'text-up', ring: 'border-up/50 bg-up/10' },
  down:       { label: 'نزولی می‌بینم',        hint: 'انتظار دارم قیمت پایین بیاید',     Icon: ArrowDownRight,  accent: 'text-down-text',     ring: 'border-down/50 bg-down/10' },
  neutral:    { label: 'بی‌جهت / رنج',         hint: 'جهت مشخصی ندارم؛ فقط ستاپ خوب',   Icon: Minus,           accent: 'text-info',     ring: 'border-info/50 bg-info/10' },
  'stay-out': { label: 'امروز معامله نمی‌کنم', hint: 'شرایط مناسب نیست',                 Icon: Shield,          accent: 'text-alert',  ring: 'border-alert/50 bg-alert/10' },
};

/** یک سنجه‌ی مصرف — چقدر از بودجه‌ی امروز رفته. */
export function BudgetMeter({ label, used, total, breached, format = (n: number) => num(n) }: {
  label: string; used: number; total: number; breached: boolean; format?: (n: number) => string;
}) {
  const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
  // ⚠️ سنجه‌ی محدودیت ریسک است، نه سود و زیان. --color-alert دقیقاً برای
  // همین تعریف شده. «هنوز جا داری» حالتِ عادی است و رنگ نمی‌خواهد؛ طولِ
  // خودِ نوار می‌گوید چقدر مانده.
  const color = breached || pct > 66 ? 'var(--color-alert)' : 'var(--color-muted)';
  return (
    <div className="flex-1 min-w-0 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted whitespace-nowrap">{label}</span>
        <span className="text-[11px] font-mono truncate" style={{ color }}>
          {format(used)}<span className="text-muted">/{format(total)}</span>
        </span>
      </div>
      <div className="h-1 rounded-full bg-line overflow-hidden">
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
    <div className={`rounded-xl border p-3 space-y-2.5 transition-colors ${breached ? 'border-down/40 bg-down/5' : 'border-line bg-surface-raised'}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <meta.Icon className={`h-3.5 w-3.5 shrink-0 ${meta.accent}`} />
          <span className={`text-[11px] font-bold truncate ${meta.accent}`}>{meta.label}</span>
          {streak > 0 && (
            <span className="flex items-center gap-0.5 text-[11px] font-bold text-brand bg-brand/10 px-1.5 py-0.5 rounded-full shrink-0" title="روزهای پیاپی که به پیمانت پایبند بودی">
              <Flame className="h-2.5 w-2.5" />{num(streak)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onOpenReview} className="text-[11px] text-muted hover:text-brand transition-colors cursor-pointer">گزارش روز</button>
          <span className="text-line-loud text-[11px]">·</span>
          <button onClick={onEdit} className="text-[11px] text-muted hover:text-brand transition-colors cursor-pointer">ویرایش</button>
        </div>
      </div>

      {/* ⚠️ کنار هم نه: ستون فرم سفارش باریک است و عددی مثل ۱٬۴۰۰٬۰۰۰/۵۰۰٬۰۰۰
          بریده می‌شد. روی هم، هر دو همیشه کامل خوانده می‌شوند. */}
      <div className="space-y-2">
        <BudgetMeter label="ورود" used={status.tradesUsed} total={plan.maxTrades} breached={status.tradesBreached} />
        <BudgetMeter label="سقف زیان" used={status.lossUsed} total={plan.maxLoss} breached={status.lossBreached} />
      </div>

      {plan.note && <p className="text-[11px] text-muted leading-relaxed border-r-2 border-line pr-2">{plan.note}</p>}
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
        className="relative w-full max-w-lg bg-surface-raised border border-line rounded-2xl z-10 overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 pt-5 pb-4 border-b border-line bg-gradient-to-l from-brand/10 via-transparent to-transparent">
          <div className="flex items-center gap-2 text-brand">
            <Clock className="h-4 w-4" />
            <span className="text-[11px] font-black">پیش از بازار · 90 ثانیه</span>
          </div>
          <p className="text-sm text-ink font-bold mt-2 leading-relaxed">
            امروز با چه برنامه‌ای وارد می‌شوی؟
          </p>
          <p className="text-[11px] text-muted mt-1 leading-relaxed">
            شب، همین حرف‌ها را با کاری که واقعاً کردی مقایسه می‌کنیم — با معیار خودت، نه معیار ما.
          </p>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          <div className="space-y-2">
            <p className="text-[11px] text-muted font-bold">سناریوی امروز</p>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(BIAS_META) as DayBias[]).map((key) => {
                const meta = BIAS_META[key];
                const active = bias === key;
                return (
                  <button key={key} onClick={() => setBias(key)}
                    className={`text-right p-3 rounded-xl border transition-all cursor-pointer ${active ? meta.ring : 'border-line bg-surface hover:border-line-loud'}`}>
                    <div className="flex items-center gap-1.5">
                      <meta.Icon className={`h-3.5 w-3.5 ${active ? meta.accent : 'text-muted'}`} />
                      <span className={`text-[11px] font-bold ${active ? meta.accent : 'text-ink-2'}`}>{meta.label}</span>
                    </div>
                    <p className="text-[11px] text-muted mt-1 leading-relaxed">{meta.hint}</p>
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
                <p className="text-[11px] text-muted font-bold">سقف زیان امروز</p>
                <span className="text-[11px] text-muted">وقتی به آن رسیدی، دست نگه دار</span>
              </div>
              <div className="bg-surface border border-line rounded-xl flex items-center px-3 py-2.5 focus-within:border-brand/50 transition-colors">
                <NumberInput dir="ltr" aria-label="سقف زیان امروز به تومان" value={maxLoss ? num(Number(maxLoss)) : ''} onChange={(e) => setMaxLoss(e.target.value.replace(/\D/g, ''))}
                  className="flex-1 w-full bg-transparent text-ink text-sm font-mono text-left outline-none" />
                <span className="text-muted text-[11px] mr-2">تومان</span>
              </div>
              <div className="flex gap-1.5">
                {LOSS_PRESETS.map((v) => (
                  <button key={v} onClick={() => setMaxLoss(String(v))}
                    className={`flex-1 rounded-lg py-1.5 text-[11px] border transition-colors cursor-pointer ${String(v) === maxLoss ? 'border-brand/50 bg-brand/10 text-brand' : 'border-line bg-surface text-muted hover:text-ink'}`}>
                    {num(v)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] text-muted font-bold">حداکثر تعداد ورود</p>
              <div className="flex gap-1.5">
                {TRADE_PRESETS.map((v) => (
                  <button key={v} onClick={() => setMaxTrades(String(v))}
                    className={`flex-1 rounded-lg py-2 text-[11px] font-bold border transition-colors cursor-pointer ${String(v) === maxTrades ? 'border-brand/50 bg-brand/10 text-brand' : 'border-line bg-surface text-muted hover:text-ink'}`}>
                    {num(v)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] text-muted font-bold">چه چیزی باعث می‌شود امروز اصلاً معامله نکنی؟</p>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={160}
              placeholder="مثلاً: اگر تا ساعت 11 جهت مشخص نشد، بی‌خیال"
              className="w-full bg-surface border border-line rounded-xl px-3 py-2.5 text-[11px] text-ink outline-none focus:border-brand/50 transition-colors placeholder:text-muted" />
          </div>

          {error && <p className="text-[11px] text-down-text leading-relaxed">{error}</p>}
        </div>

        {/* 🐛 دکمه‌ها داخلِ ناحیه‌ی اسکرول بودند: روی ارتفاعِ 647 پیکسل «ثبت» زیرِ
            اسکرول می‌رفت و کاربر فقط سؤال‌ها را می‌دید. حالا پایینِ مودال ثابت‌اند. */}
        <div className="flex gap-2 border-t border-line px-5 py-4">
            <button
              disabled={!bias || saving}
              onClick={() => onSubmit({ bias: bias!, maxLoss: parseInt(maxLoss) || 0, maxTrades: parseInt(maxTrades) || 0, note })}
              className="flex-1 py-3 rounded-xl bg-brand hover:bg-brand disabled:opacity-30 text-surface text-[12px] font-black transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving ? 'در حال ثبت…' : 'پیمان امروز را ثبت کن'}
            </button>
            <button onClick={onSkip} className="px-4 py-3 rounded-xl bg-surface border border-line text-muted hover:text-ink text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap">
              بعداً
            </button>
        </div>
      </motion.div>
    </div>
  );
}

const VERDICT_META = {
  kept:    { label: 'پایبند ماندی', tone: 'text-up', bg: 'from-up/15', Icon: CheckCircle2 },
  slipped: { label: 'انحراف جزئی',  tone: 'text-brand',   bg: 'from-brand/15',   Icon: Info },
  broken:  { label: 'خارج از برنامه', tone: 'text-down-text',   bg: 'from-down/15',     Icon: X },
} as const;

/** گزارش پایان روز. */
export function DayReviewModal({ review, streak, onClose }: { review: DayReview; streak: number; onClose: () => void }) {
  const meta = VERDICT_META[review.verdict];

  return (
    <div className="fixed inset-0 z-[118] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm cursor-pointer" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}
        className="relative w-full max-w-md bg-surface-raised border border-line rounded-2xl z-10 overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className={`relative px-5 pt-5 pb-4 border-b border-line bg-gradient-to-l ${meta.bg} via-transparent to-transparent`}>
          <button onClick={onClose} aria-label="بستن" className="absolute top-4 left-4 text-muted hover:text-ink transition-colors cursor-pointer"><X className="h-4 w-4" /></button>
          <div className={`flex items-center gap-2 ${meta.tone}`}>
            <meta.Icon className="h-4 w-4" />
            <span className="text-[11px] font-black">{meta.label}</span>
            {streak > 0 && (
              <span className="flex items-center gap-0.5 text-[11px] font-bold text-brand bg-brand/10 px-1.5 py-0.5 rounded-full">
                <Flame className="h-2.5 w-2.5" />{num(streak)} روز
              </span>
            )}
          </div>
          {/* ⚠️ کلید تاریخ (2026-08-11) در متن راست‌به‌چپ برعکس دیده می‌شود.
              همان قالبی که گزارش هفتگی دارد، هم خواناتر است هم این مشکل را ندارد. */}
          <p className="text-[11px] text-muted mt-1">گزارش پایان روز · {REPORT_DATE(`${review.date}T00:00:00`)}</p>
          <p className="text-sm text-ink leading-relaxed mt-3 font-bold">{review.headline}</p>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* سه چک — همان سه چیزی که صبح تعیین شده بود، به همان ترتیب */}
          <div className="space-y-2">
            {review.checks.map((check) => (
              <div key={check.key}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${check.state === 'pass' ? 'border-up/20 bg-up/5' : 'border-down/30 bg-down/5'}`}>
                <div className="flex items-center gap-2 min-w-0">
                  {check.state === 'pass'
                    ? <CheckCircle2 className="h-3.5 w-3.5 text-up shrink-0" />
                    : <X className="h-3.5 w-3.5 text-down-text shrink-0" />}
                  <span className="text-[11px] font-bold text-ink-2 whitespace-nowrap">{check.label}</span>
                </div>
                <span className={`text-[11px] font-mono truncate ${check.state === 'pass' ? 'text-muted' : 'text-down-text'}`}>{check.detail}</span>
              </div>
            ))}
          </div>

          {review.note && (
            <div className="rounded-xl border border-line bg-surface p-3">
              <p className="text-[11px] text-muted mb-1">شرطی که صبح گذاشته بودی</p>
              <p className="text-[11px] text-ink-2 leading-relaxed">{review.note}</p>
            </div>
          )}

          {review.biggestMistake && (
            <div className="rounded-xl border border-brand/30 bg-brand/5 p-3 space-y-1.5">
              <div className="flex items-center gap-2 text-brand">
                <Target className="h-3.5 w-3.5" />
                <span className="text-[11px] font-black">بزرگ‌ترین خطای امروز: {review.biggestMistake.label}</span>
              </div>
              <p className="text-[11px] text-ink-2">در {num(review.biggestMistake.misses)} معامله امتیازش را کامل نگرفتی.</p>
              {review.biggestMistake.hint && (
                <p className="text-[11px] text-muted leading-relaxed border-r-2 border-brand/30 pr-2">{review.biggestMistake.hint}</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'ورود', value: num(review.trades), tone: 'text-ink-2' },
              { label: 'دقت', value: review.accuracy === null ? '—' : num(review.accuracy), tone: review.accuracy === null ? 'text-muted' : 'text-brand' },
              { label: 'سود/زیان', value: num(review.realized), tone: signTone(review.realized) },
            ].map((stat) => (
              <div key={stat.label} className="bg-surface border border-line/60 rounded-xl p-3 text-center">
                <p className={`font-mono font-black text-sm ${stat.tone} truncate`}>{stat.value}</p>
                <p className="text-[11px] text-muted mt-1">{stat.label}</p>
              </div>
            ))}
          </div>

          <button onClick={onClose} className="w-full py-3 rounded-xl bg-surface border border-line text-ink-2 hover:text-ink text-[12px] font-bold transition-colors cursor-pointer">
            بستن
          </button>
        </div>
      </motion.div>
    </div>
  );
}

