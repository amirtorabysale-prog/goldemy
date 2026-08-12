/**
 * Goldemy — امتیاز دقت معامله
 *
 * امتیاز از سرور می‌آید (server/services/accuracy.js) و کاملاً قطعی است: سود
 * هیچ امتیازی نمی‌دهد، فقط کیفیت اجرا. این فایل فقط نمایش می‌دهد و هیچ
 * محاسبه‌ای انجام نمی‌دهد.
 */

import { motion } from 'motion/react';
import { X, Sparkles } from 'lucide-react';

import type { TradeAccuracy, AccuracyFactor, CompletedTrade } from '../types';
import { num } from '../lib/format';

export const ACCURACY_TONES: Record<string, { ring: string; text: string; bg: string; border: string; glow: string }> = {
  great: { ring: '#10b981', text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', glow: 'rgba(16,185,129,0.35)' },
  good:  { ring: '#84cc16', text: 'text-lime-400',    bg: 'bg-lime-500/10',    border: 'border-lime-500/30',    glow: 'rgba(132,204,22,0.30)' },
  ok:    { ring: '#f59e0b', text: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   glow: 'rgba(245,158,11,0.30)' },
  poor:  { ring: '#ef4444', text: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/30',     glow: 'rgba(239,68,68,0.30)' },
};

export const toneOf = (tone?: string) => ACCURACY_TONES[tone || 'poor'] || ACCURACY_TONES.poor;

/** حلقه‌ی امتیاز. کمان از بالا شروع می‌شود و با ورود، پر شدنش انیمیت می‌شود. */
export function AccuracyRing({ score, tone, size = 32, stroke = 3, showLabel = true }: {
  score: number; tone: string; size?: number; stroke?: number; showLabel?: boolean;
}) {
  const palette = toneOf(tone);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#2a2e39" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={palette.ring} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - Math.max(0, Math.min(100, score)) / 100) }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      {showLabel && (
        <span
          className={`absolute inset-0 flex items-center justify-center font-mono font-black ${palette.text}`}
          style={{ fontSize: size * 0.34 }}
        >
          {score}
        </span>
      )}
    </div>
  );
}

/** نشانِ فشرده‌ی جدول تاریخچه. */
export function AccuracyBadge({ accuracy, onClick }: { accuracy: TradeAccuracy; onClick: () => void }) {
  const palette = toneOf(accuracy.tone);
  return (
    <button
      onClick={onClick}
      title={`${accuracy.grade} — برای دیدن جزئیات کلیک کن`}
      className="flex items-center gap-2 group cursor-pointer"
    >
      <AccuracyRing score={accuracy.score} tone={accuracy.tone} size={30} />
      <span className={`text-[11px] font-bold ${palette.text} opacity-70 group-hover:opacity-100 transition-opacity hidden sm:inline`}>
        {accuracy.grade}
      </span>
    </button>
  );
}

/** یک عامل، به‌صورت نوار پرشده — تا معلوم باشد امتیاز از کجا رفته. */
export function FactorBar({ factor }: { factor: AccuracyFactor }) {
  const full = factor.earned >= factor.max;
  const empty = factor.earned === 0;
  const color = full ? '#10b981' : empty ? '#ef4444' : '#f59e0b';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-gray-200">{factor.label}</span>
        <span className="text-[11px] font-mono shrink-0" style={{ color }}>
          {factor.earned}<span className="text-gray-400">/{factor.max}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-[#2a2e39] overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${(factor.earned / factor.max) * 100}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>
      <p className="text-[11px] text-gray-400 leading-relaxed">{factor.verdict}</p>
      {factor.hint && <p className="text-[11px] text-gray-400 leading-relaxed border-r-2 border-[#2a2e39] pr-2">{factor.hint}</p>}
    </div>
  );
}

/** پنجره‌ی جزئیات امتیاز یک معامله. */
export function AccuracyDetail({ trade, onClose, onAnalyze }: {
  trade: CompletedTrade; onClose: () => void; onAnalyze: () => void;
}) {
  const accuracy = trade.accuracy!;
  const palette = toneOf(accuracy.tone);
  const profitable = (trade.pnl || 0) >= 0;

  return (
    <div className="fixed inset-0 z-[115] flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm cursor-pointer" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
        className="relative w-full max-w-md bg-[#1e222d] border border-[#2a2e39] rounded-2xl z-10 overflow-hidden max-h-[88vh] flex flex-col"
      >
        <div
          className={`relative p-5 border-b border-[#2a2e39] ${palette.bg}`}
          style={{ boxShadow: `inset 0 -40px 60px -50px ${palette.glow}` }}
        >
          <button onClick={onClose} className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors cursor-pointer"><X className="h-4 w-4" /></button>
          <div className="flex items-center gap-4">
            <AccuracyRing score={accuracy.score} tone={accuracy.tone} size={72} stroke={5} />
            <div className="min-w-0">
              <p className={`text-lg font-black ${palette.text}`}>{accuracy.grade}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">امتیاز دقتِ این معامله</p>
              {/* ⚠️ این جمله عمداً همیشه هست: بدون آن، کاربر عدد را با سود اشتباه می‌گیرد. */}
              <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
                این عدد به سود کاری ندارد — می‌گوید چقدر <span className="text-gray-300">درست</span> معامله کردی.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between text-[11px] bg-[#131722] rounded-lg px-3 py-2 border border-[#2a2e39]/50">
            <span className="text-gray-400">{trade.type === 'BUY' ? 'خرید' : 'فروش'} {trade.amount} گرم</span>
            <span className="font-mono text-gray-400">{num(trade.entryPrice)} ← {num(trade.exitPrice)}</span>
            <span className={`font-mono font-bold ${profitable ? 'text-emerald-400' : 'text-red-400'}`}>{num(trade.pnl)}</span>
          </div>

          <div className="space-y-3.5">
            {accuracy.factors.map((f) => <FactorBar key={f.key} factor={f} />)}
          </div>

          <button
            onClick={onAnalyze}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 hover:border-purple-500/60 transition-colors cursor-pointer text-[11px] font-bold"
          >
            <Sparkles className="h-3.5 w-3.5" /> مربی این معامله را کامل تحلیل کند
          </button>
        </div>
      </motion.div>
    </div>
  );
}

