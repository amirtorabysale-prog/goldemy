/**
 * Goldemy — پروفایل پویای Trading DNA
 *
 * سه نمره (اجرا، انضباط، کنترل ریسک) و تکاملشان در ماه‌های گذشته. همه‌ی
 * محاسبه‌ها سمت سرور است (server/services/dnaProfile.js) و تا رسیدن به حداقل
 * تعداد معامله، هیچ نمره‌ای ادعا نمی‌شود.
 */

import { motion } from 'motion/react';
import {
  Shield,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Zap,
  Star,
  Trophy,
} from 'lucide-react';

import type { DnaProfileState, DnaScores } from '../types';
import { num } from '../lib/format';

export const SCORE_META: { key: keyof DnaScores; label: string; hint: string; color: string }[] = [
  { key: 'execution',  label: 'اجرا',    hint: 'چقدر معاملاتت با فرآیند درست انجام شده',        color: '#f59e0b' },
  { key: 'discipline', label: 'انضباط',  hint: 'حد ضرر گذاشتن، و سر پیمان روزانه ماندن',        color: '#10b981' },
  { key: 'risk',       label: 'کنترل ریسک', hint: 'کنترل اندازه‌ی پوزیشن — امتیاز بالاتر یعنی کنترل بهتر', color: '#60a5fa' },
];

export const MONTH_LABEL = (period: string) => {
  const [y, m] = period.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('fa-IR-u-nu-latn', { month: 'long' });
};

/** یک نمره با حلقه و اختلافش نسبت به ماه قبل. */
export function ScoreDial({ label, hint, value, delta, color }: {
  label: string; hint: string; value: number | null; delta: number | null | undefined; color: string;
}) {
  const size = 76, stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const shown = value ?? 0;

  return (
    <div className="flex-1 min-w-0 bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 flex flex-col items-center gap-2 text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#2a2e39" strokeWidth={stroke} />
          <motion.circle
            cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - shown / 100) }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono font-black text-lg" style={{ color }}>
          {value === null ? '—' : num(value)}
        </span>
      </div>
      <div>
        <p className="text-[12px] font-black text-gray-100">{label}</p>
        {/* اختلاف با ماه قبل، همان چیزی است که «پویا» را از «ثابت» جدا می‌کند */}
        {delta !== null && delta !== undefined && Math.abs(delta) >= 1 ? (
          <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-1 ${delta > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {delta > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {num(Math.abs(delta))}
          </span>
        ) : <span className="block text-[11px] text-gray-400 mt-1">بدون تغییر</span>}
      </div>
      <p className="text-sm text-gray-300 leading-6">{hint}</p>
    </div>
  );
}

/** روند نمره‌ها در ماه‌های گذشته — تکاملِ DNA. */
export function DnaTrend({ history }: { history: DnaProfileState['history'] }) {
  const points = history.filter((h) => h.ready && h.scores);
  if (points.length < 2) return null;

  const W = 320, H = 90, PAD = 6;
  const step = (W - PAD * 2) / (points.length - 1);
  const y = (v: number) => H - PAD - (v / 100) * (H - PAD * 2);

  return (
    <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-black text-gray-100">تکامل DNA</p>
        <div className="flex items-center gap-3">
          {SCORE_META.map((m) => (
            <span key={m.key} className="flex items-center gap-1 text-[11px] text-gray-400">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />{m.label}
            </span>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24" preserveAspectRatio="none">
        {SCORE_META.map((m) => {
          const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${PAD + i * step} ${y(p.scores![m.key] ?? 0)}`).join(' ');
          return (
            // ⚠️ اینجا عمداً انیمیشن pathLength نیست: با preserveAspectRatio="none"
            // مسیر به‌صورت غیریکنواخت کشیده می‌شود و dasharray که pathLength
            // می‌سازد، خط را تکه‌تکه نشان می‌دهد. محو شدن ساده همان کار را می‌کند
            // بدون آن عارضه.
            <motion.path key={m.key} d={d} fill="none" stroke={m.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }}
              vectorEffect="non-scaling-stroke" />
          );
        })}
      </svg>
      <div className="flex justify-between text-[11px] text-gray-400">
        {points.map((p) => <span key={p.period}>{MONTH_LABEL(p.period)}</span>)}
      </div>
    </div>
  );
}

export function DnaProfilePanel({ state }: { state: DnaProfileState }) {
  const p = state.profile;

  if (!p.ready) {
    const target = p.trades + p.needed;
    const percent = target > 0 ? Math.min(100, Math.round((p.trades / target) * 100)) : 0;
    return (
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-black text-gray-100">DNA {p.period ? MONTH_LABEL(p.period) : 'این ماه'} در حال تکمیل است</p>
            <p className="text-sm text-gray-300 mt-1">{num(p.trades)} از {num(target)} معامله ثبت شده</p>
          </div>
          <Sparkles className="h-7 w-7 text-purple-400 shrink-0" />
        </div>
        <div className="h-2.5 rounded-full bg-[#0d0f14] overflow-hidden" role="progressbar" aria-valuenow={p.trades} aria-valuemin={0} aria-valuemax={target}>
          <motion.div className="h-full rounded-full bg-gradient-to-l from-purple-400 to-violet-600" initial={{ width: 0 }} animate={{ width: `${percent}%` }} />
        </div>
        {/* ⚠️ صادقانه: DNA از رفتار واقعی می‌آید، پس تا رفتار کافی نباشد عددی
            هم وجود ندارد. عددِ بی‌پشتوانه بدتر از نبودِ عدد است. */}
        <p className="text-sm text-gray-300 leading-6">
          {num(p.needed)} معامله‌ی بسته‌شده‌ی دیگر در این ماه لازم است.
          DNA از رفتار واقعی‌ات ساخته می‌شود، نه از یک آزمون — پس تا داده‌ی کافی نباشد، عددی هم نمی‌سازیم.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* عنوان سبک — یک خط که کل پروفایل را می‌گوید */}
      <div className="rounded-xl border border-amber-500/30 bg-gradient-to-l from-amber-500/10 to-transparent p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-amber-400 font-bold">DNA {MONTH_LABEL(p.period!)} · براساس {num(p.trades)} معامله</p>
          {p.confidence != null && <span className="text-xs text-gray-200 bg-white/5 border border-white/10 rounded-full px-3 py-1">پوشش داده: {num(p.confidence)}٪</span>}
        </div>
        <h3 className="text-xl font-black text-white leading-tight">{p.styleTitle}</h3>
        <p className="text-sm text-gray-200 leading-7">{p.narrative}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {SCORE_META.map((m) => (
          <ScoreDial key={m.key} label={m.label} hint={m.hint} color={m.color}
            value={p.scores![m.key]} delta={p.delta?.[m.key]} />
        ))}
      </div>

      <DnaTrend history={state.history} />

      {/* ترکیب سبک — نشان می‌دهد رفتار واقعی چقدر با یک برچسب ساده فرق دارد */}
      {p.style?.dominant && (
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-2.5">
          <p className="text-[12px] font-black text-gray-100">ترکیب سبک</p>
          <div className="flex h-2.5 rounded-full overflow-hidden bg-[#2a2e39]">
            {([['scalp','#f472b6'],['intraday','#f59e0b'],['swing','#60a5fa']] as const).map(([k, c]) => (
              <motion.div key={k} style={{ background: c }} initial={{ width: 0 }}
                animate={{ width: `${p.style![k]}%` }} transition={{ duration: 0.8 }} />
            ))}
          </div>
          <div className="flex justify-between text-[11px]">
            <span className="text-pink-400">اسکالپ {num(p.style.scalp)}٪</span>
            <span className="text-amber-400">روزانه {num(p.style.intraday)}٪</span>
            <span className="text-blue-400">چندروزه {num(p.style.swing)}٪</span>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-3">
        <div className="bg-[#1e222d] border border-emerald-500/20 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-400">
            <Star className="h-3.5 w-3.5" /><p className="text-[12px] font-black">نقاط قوت</p>
          </div>
          {p.strengths!.length === 0
            ? <p className="text-[11px] text-gray-400">هنوز الگوی قوی و پایداری شکل نگرفته.</p>
            : p.strengths!.map((s) => (
                <p key={s.id} className="text-[11px] text-gray-200 leading-relaxed flex gap-1.5">
                  <span className="text-emerald-400 shrink-0">•</span>{s.text}
                </p>
              ))}
        </div>

        <div className="bg-[#1e222d] border border-red-500/20 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-red-400">
            <Zap className="h-3.5 w-3.5" /><p className="text-[12px] font-black">نشت سرمایه</p>
          </div>
          {p.leaks!.length === 0
            ? <p className="text-[11px] text-gray-400">نشت مشخصی پیدا نشد.</p>
            : p.leaks!.map((l) => (
                <p key={l.id} className="text-[11px] text-gray-200 leading-relaxed flex gap-1.5">
                  <span className="text-red-400 shrink-0">•</span>{l.text}
                </p>
              ))}
        </div>
      </div>

      {p.rules!.length > 0 && (
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-gray-100">
            <Shield className="h-3.5 w-3.5 text-amber-400" /><p className="text-[12px] font-black">قوانین شخصی این ماه</p>
          </div>
          {p.rules!.map((rule, i) => (
            <p key={i} className="text-[12px] text-gray-200 leading-relaxed flex gap-2">
              <span className="font-mono text-amber-400 shrink-0">{num(i + 1)}.</span>{rule}
            </p>
          ))}
        </div>
      )}

      {p.challenge && (
        <div className="rounded-xl border border-violet-500/35 bg-gradient-to-l from-violet-500/10 to-transparent p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-violet-300">
            <Trophy className="h-3.5 w-3.5" /><p className="text-[12px] font-black">چالش هفت‌روزه</p>
          </div>
          <p className="text-[13px] text-gray-100 font-bold leading-relaxed">{p.challenge}</p>
          <p className="text-[11px] text-gray-400">فقط یک عادت. اگر همه‌چیز را هم‌زمان عوض کنی، هیچ‌کدام نمی‌ماند.</p>
        </div>
      )}
    </div>
  );
}
