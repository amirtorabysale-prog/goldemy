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
  { key: 'execution',  label: 'اجرا',    hint: 'چقدر معاملاتت با فرآیند درست انجام شده',        color: 'var(--color-series-1)' },
  { key: 'discipline', label: 'انضباط',  hint: 'حد ضرر گذاشتن، و سر پیمان روزانه ماندن',        color: 'var(--color-series-2)' },
  { key: 'risk',       label: 'کنترل ریسک', hint: 'کنترل اندازه‌ی پوزیشن — امتیاز بالاتر یعنی کنترل بهتر', color: 'var(--color-series-3)' },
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
    <div className="flex-1 min-w-0 bg-surface-raised border border-line rounded-xl p-4 flex flex-col items-center gap-2 text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size/2} cy={size/2} r={r} fill="none" className="stroke-line" strokeWidth={stroke} />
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
        <p className="text-[12px] font-black text-ink">{label}</p>
        {/* اختلاف با ماه قبل، همان چیزی است که «پویا» را از «ثابت» جدا می‌کند */}
        {delta !== null && delta !== undefined && Math.abs(delta) >= 1 ? (
          <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-1 ${delta > 0 ? 'text-brand' : 'text-alert'}`}>
            {delta > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {num(Math.abs(delta))}
          </span>
        ) : <span className="block text-[11px] text-muted mt-1">بدون تغییر</span>}
      </div>
      <p className="text-sm text-ink-2 leading-6">{hint}</p>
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
    <div className="bg-surface-raised border border-line rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-black text-ink">تکامل DNA</p>
        <div className="flex items-center gap-3">
          {SCORE_META.map((m) => (
            <span key={m.key} className="flex items-center gap-1 text-[11px] text-muted">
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
      <div className="flex justify-between text-[11px] text-muted">
        {points.map((p) => <span key={p.period}>{MONTH_LABEL(p.period)}</span>)}
      </div>
    </div>
  );
}

export function DnaProfilePanel({ state }: { state: DnaProfileState }) {
  const p = state.profile;

  // ⚠️ همان الگویی که در میدان تصمیم و مسیر آموزش هم بود: والد فقط چک می‌کند
  // که state خودش null نباشد، ولی اگر پاسخ سرور بدنه‌ی درستی نداشته باشد،
  // profile جا می‌ماند و p.ready کل صفحه را می‌اندازد روی Error Boundary.
  if (!p) return null;

  // ⚠️ این سه در تایپ اختیاری‌اند و کد با ! به کامپایلر می‌گفت «مطمئن باش».
  // نبود: با پاسخی که این کلیدها را نداشت، .length صفحه را می‌انداخت. ! چیزی
  // را تضمین نمی‌کند، فقط بررسی را خاموش می‌کند.
  const strengths = p.strengths ?? [];
  const leaks = p.leaks ?? [];
  const rules = p.rules ?? [];

  if (!p.ready) {
    const target = p.trades + p.needed;
    const percent = target > 0 ? Math.min(100, Math.round((p.trades / target) * 100)) : 0;
    return (
      <div className="bg-surface-raised border border-line rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-black text-ink">DNA {p.period ? MONTH_LABEL(p.period) : 'این ماه'} در حال تکمیل است</p>
            <p className="text-sm text-ink-2 mt-1">{num(p.trades)} از {num(target)} معامله ثبت شده</p>
          </div>
          <Sparkles className="h-7 w-7 text-ai-text shrink-0" />
        </div>
        <div className="h-2.5 rounded-full bg-surface-sunken overflow-hidden" role="progressbar" aria-valuenow={p.trades} aria-valuemin={0} aria-valuemax={target}>
          <motion.div className="h-full rounded-full bg-gradient-to-l from-ai to-ai" initial={{ width: 0 }} animate={{ width: `${percent}%` }} />
        </div>
        {/* ⚠️ صادقانه: DNA از رفتار واقعی می‌آید، پس تا رفتار کافی نباشد عددی
            هم وجود ندارد. عددِ بی‌پشتوانه بدتر از نبودِ عدد است. */}
        <p className="text-sm text-ink-2 leading-6">
          {num(p.needed)} معامله‌ی بسته‌شده‌ی دیگر در این ماه لازم است.
          DNA از رفتار واقعی‌ات ساخته می‌شود، نه از یک آزمون — پس تا داده‌ی کافی نباشد، عددی هم نمی‌سازیم.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* عنوان سبک — یک خط که کل پروفایل را می‌گوید */}
      <div className="rounded-xl border border-brand/30 bg-gradient-to-l from-brand/10 to-transparent p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-brand font-bold">DNA {MONTH_LABEL(p.period!)} · براساس {num(p.trades)} معامله</p>
          {p.confidence != null && <span className="text-xs text-ink-2 bg-white/5 border border-white/10 rounded-full px-3 py-1">پوشش داده: {num(p.confidence)}٪</span>}
        </div>
        <h3 className="text-xl font-black text-ink leading-tight">{p.styleTitle}</h3>
        <p className="text-sm text-ink-2 leading-7">{p.narrative}</p>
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
        <div className="bg-surface-raised border border-line rounded-xl p-4 space-y-2.5">
          <p className="text-[12px] font-black text-ink">ترکیب سبک</p>
          <div className="flex h-2.5 rounded-full overflow-hidden bg-line">
            {([['scalp','var(--color-series-1)'],['intraday','var(--color-series-2)'],['swing','var(--color-series-3)']] as const).map(([k, c]) => (
              <motion.div key={k} style={{ background: c }} initial={{ width: 0 }}
                animate={{ width: `${p.style![k]}%` }} transition={{ duration: 0.8 }} />
            ))}
          </div>
          <div className="flex justify-between text-[11px]">
            <span className="text-series-1">اسکالپ {num(p.style.scalp)}٪</span>
            <span className="text-brand">روزانه {num(p.style.intraday)}٪</span>
            <span className="text-info">چندروزه {num(p.style.swing)}٪</span>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-3">
        <div className="bg-surface-raised border border-brand/20 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-brand">
            <Star className="h-3.5 w-3.5" /><p className="text-[12px] font-black">نقاط قوت</p>
          </div>
          {strengths.length === 0
            ? <p className="text-[11px] text-muted">هنوز الگوی قوی و پایداری شکل نگرفته.</p>
            : strengths.map((s) => (
                <p key={s.id} className="text-[11px] text-ink-2 leading-relaxed flex gap-1.5">
                  <span className="text-brand shrink-0">•</span>{s.text}
                </p>
              ))}
        </div>

        <div className="bg-surface-raised border border-alert/20 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-alert">
            <Zap className="h-3.5 w-3.5" /><p className="text-[12px] font-black">نشت سرمایه</p>
          </div>
          {leaks.length === 0
            ? <p className="text-[11px] text-muted">نشت مشخصی پیدا نشد.</p>
            : leaks.map((l) => (
                <p key={l.id} className="text-[11px] text-ink-2 leading-relaxed flex gap-1.5">
                  <span className="text-alert shrink-0">•</span>{l.text}
                </p>
              ))}
        </div>
      </div>

      {rules.length > 0 && (
        <div className="bg-surface-raised border border-line rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-ink">
            <Shield className="h-3.5 w-3.5 text-brand" /><p className="text-[12px] font-black">قوانین شخصی این ماه</p>
          </div>
          {rules.map((rule, i) => (
            <p key={i} className="text-[12px] text-ink-2 leading-relaxed flex gap-2">
              <span className="font-mono text-brand shrink-0">{num(i + 1)}.</span>{rule}
            </p>
          ))}
        </div>
      )}

      {p.challenge && (
        <div className="rounded-xl border border-ai/35 bg-gradient-to-l from-ai/10 to-transparent p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-ai-text">
            <Trophy className="h-3.5 w-3.5" /><p className="text-[12px] font-black">چالش هفت‌روزه</p>
          </div>
          <p className="text-[13px] text-ink font-bold leading-relaxed">{p.challenge}</p>
          <p className="text-[11px] text-muted">فقط یک عادت. اگر همه‌چیز را هم‌زمان عوض کنی، هیچ‌کدام نمی‌ماند.</p>
        </div>
      )}
    </div>
  );
}
