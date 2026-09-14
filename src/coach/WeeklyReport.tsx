/**
 * Goldemy — گزارش هفتگی
 *
 * هفته از شنبه‌ی تهران شروع می‌شود و گزارش همیشه مربوط به هفته‌ی *تمام‌شده* است
 * (server/services/weeklyReport.js). خودِ گزارش ذخیره نمی‌شود؛ هر بار از روی
 * معاملات واقعی ساخته می‌شود تا هیچ‌وقت بیات نشود.
 */

import { motion } from 'motion/react';
import {
  X,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Award,
  Activity,
} from 'lucide-react';

import type { WeeklyReport, WeeklyReportTrade } from '../types';
import { num, REPORT_DATE } from '../lib/format';
import { directionOf, signTone } from '../lib/tone';
import { AccuracyRing, toneOf } from './Accuracy';

/** روند دقت در طول هفته. یک خط ساده، بدون محور — قرار است حس بدهد نه دقت عددی. */
export function AccuracySparkline({ points }: { points: { at: string; score: number }[] }) {
  if (points.length < 2) return null;
  const W = 300, H = 56, PAD = 4;
  const step = (W - PAD * 2) / (points.length - 1);
  const y = (score: number) => H - PAD - (score / 100) * (H - PAD * 2);
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${PAD + i * step} ${y(p.score)}`).join(' ');
  const area = `${path} L ${PAD + (points.length - 1) * step} ${H} L ${PAD} ${H} Z`;

  // text-brand روی ریشه لازم است: پرکردنِ گرادیان از currentColor می‌آید و
  // gradient stop رنگش را با کلاس نمی‌گیرد.
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-14 text-brand" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* خط ۸۵: مرز «عالی». بدون یک مرجع، بالا و پایین شدن خط معنایی ندارد. */}
      <line x1={PAD} y1={y(85)} x2={W - PAD} y2={y(85)} stroke="currentColor" className="text-line" strokeWidth="1" strokeDasharray="3 3" />
      <path d={area} fill="url(#sparkFill)" />
      <motion.path
        d={path} fill="none" className="stroke-brand" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: 'easeOut' }}
        vectorEffect="non-scaling-stroke"
      />
      {points.map((p, i) => (
        <circle key={i} cx={PAD + i * step} cy={y(p.score)} r="2.5" className="fill-brand" />
      ))}
    </svg>
  );
}

export function ReportTradeCard({ trade, label }: { trade: WeeklyReportTrade; label: string }) {
  const palette = toneOf(trade.tone);
  return (
    <div className={`rounded-xl border ${palette.border} ${palette.bg} p-3 space-y-2`}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-muted">{label}</span>
        <AccuracyRing score={trade.score} tone={trade.tone} size={28} />
      </div>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-ink-2">{trade.type === 'BUY' ? 'خرید' : 'فروش'} {trade.amount} گرم</span>
        <span className={`font-mono font-bold ${signTone(trade.pnl)}`}>{num(trade.pnl)}</span>
      </div>
    </div>
  );
}

export function WeeklyReportModal({ report, onClose }: { report: WeeklyReport; onClose: () => void }) {
  const delta = report.accuracyDelta;
  const tone = report.accuracy === null ? 'poor'
    : report.accuracy >= 85 ? 'great' : report.accuracy >= 70 ? 'good' : report.accuracy >= 50 ? 'ok' : 'poor';
  const palette = toneOf(tone);

  return (
    <div className="fixed inset-0 z-[118] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm cursor-pointer" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }}
        className="relative w-full max-w-lg bg-surface-raised border border-line rounded-2xl z-10 overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* سرصفحه: تنها جایی از سایت که یک بازه‌ی زمانیِ بسته را گزارش می‌کند */}
        <div className="relative px-5 pt-5 pb-4 border-b border-line bg-gradient-to-l from-brand/10 via-transparent to-transparent">
          <button onClick={onClose} aria-label="بستن" className="absolute top-4 left-4 text-muted hover:text-ink transition-colors cursor-pointer"><X className="h-4 w-4" /></button>
          <div className="flex items-center gap-2 text-brand">
            <Award className="h-4 w-4" />
            <span className="text-[11px] font-black">گزارش هفتگی</span>
          </div>
          <p className="text-[11px] text-muted mt-1 font-mono">
            {REPORT_DATE(report.start)} تا {REPORT_DATE(report.end)}
          </p>
          <p className="text-sm text-ink leading-relaxed mt-3 font-bold">{report.headline}</p>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {report.isEmpty ? (
            <div className="text-center py-6 space-y-2">
              <Activity className="h-8 w-8 text-muted mx-auto" />
              <p className="text-[11px] text-muted leading-relaxed">
                هفته‌ی بعد حتی یک معامله هم کافی است تا اولین گزارشت ساخته شود.
              </p>
            </div>
          ) : (
            <>
              {/* قهرمانِ صفحه: دقت، نه سود. ترتیب اینجا خودش یک درس است. */}
              <div className="flex items-center gap-5">
                <AccuracyRing score={report.accuracy ?? 0} tone={tone} size={88} stroke={6} />
                <div className="space-y-1.5 min-w-0">
                  <p className="text-[11px] text-muted">میانگین دقتِ هفته</p>
                  {delta !== null && (
                    <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold ${signTone(delta, { up: 'bg-brand/10 text-brand', down: 'bg-alert/10 text-alert', flat: 'bg-white/5 text-muted' })}`}>
                      {directionOf(delta) === 'down' ? <ArrowDownRight className="h-3 w-3" /> : directionOf(delta) === 'up' ? <ArrowUpRight className="h-3 w-3" /> : null}
                      {num(Math.abs(delta))} واحد نسبت به هفته‌ی قبل
                    </div>
                  )}
                  {delta === null && <p className="text-[11px] text-muted">اولین هفته‌ای است که گزارش داری.</p>}
                  <p className={`text-[11px] ${palette.text}`}>{num(report.trades)} معامله‌ی بسته‌شده</p>
                </div>
              </div>

              {report.trend.length > 1 && (
                <div className="space-y-1">
                  <p className="text-[11px] text-muted">روند دقت در طول هفته</p>
                  <AccuracySparkline points={report.trend} />
                </div>
              )}

              {/* آنچه باید تغییر کند، قبل از آمار عمومی می‌آید */}
              {report.biggestMistake && (
                <div className="rounded-xl border border-brand/30 bg-brand/5 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-brand">
                    <Target className="h-3.5 w-3.5" />
                    <span className="text-[11px] font-black">تمرکز هفته‌ی بعد: {report.biggestMistake.label}</span>
                  </div>
                  <p className="text-[11px] text-ink-2 leading-relaxed">
                    در {num(report.biggestMistake.misses)} معامله از {num(report.biggestMistake.total)} معامله امتیازش را کامل نگرفتی.
                  </p>
                  {report.biggestMistake.hint && (
                    <p className="text-[11px] text-muted leading-relaxed border-r-2 border-brand/30 pr-2 mt-2">
                      {report.biggestMistake.hint}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'با حد ضرر', value: `${num(report.stopLossRate)}٪`, tone: report.stopLossRate >= 80 ? 'text-up' : report.stopLossRate >= 50 ? 'text-brand' : 'text-down-text' },
                  { label: 'نرخ برد', value: `${num(report.winRate)}٪`, tone: 'text-ink-2' },
                  { label: 'سود/زیان', value: num(report.netPnl), tone: signTone(report.netPnl) },
                ].map((stat) => (
                  <div key={stat.label} className="bg-surface border border-line/60 rounded-xl p-3 text-center">
                    <p className={`font-mono font-black text-sm ${stat.tone} truncate`}>{stat.value}</p>
                    <p className="text-[11px] text-muted mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>

              {(report.bestTrade || report.worstTrade) && (
                <div className="grid grid-cols-2 gap-2">
                  {report.bestTrade && <ReportTradeCard trade={report.bestTrade} label="بهترین اجرا" />}
                  {report.worstTrade && <ReportTradeCard trade={report.worstTrade} label="ضعیف‌ترین اجرا" />}
                </div>
              )}
            </>
          )}

          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-brand hover:bg-brand text-surface text-[12px] font-black transition-colors cursor-pointer"
          >
            دیدم
          </button>
        </div>
      </motion.div>
    </div>
  );
}

