/**
 * Goldemy — تعهد فعال کاربر
 *
 * فقط رفتارِ *بعد از* ثبت تعهد سنجیده می‌شود (server/services/commitments.js) —
 * وگرنه کاربر برای کاری که قبلاً کرده بازخواست می‌شد.
 */

import { motion } from 'motion/react';
import { Clock, CheckCircle2, X } from 'lucide-react';

import type { CommitmentEvaluation } from '../types';
import { num } from '../lib/format';

export const COMMITMENT_TONE = {
  pending: { border: 'border-amber-500/35',   bg: 'from-amber-500/10',   text: 'text-amber-400',   Icon: Clock,        label: 'در حال سنجش' },
  kept:    { border: 'border-emerald-500/35', bg: 'from-emerald-500/10', text: 'text-emerald-400', Icon: CheckCircle2, label: 'داری رعایتش می‌کنی' },
  broken:  { border: 'border-red-500/40',     bg: 'from-red-500/10',     text: 'text-red-400',     Icon: X,            label: 'رعایت نشده' },
} as const;

export function CommitmentCard({ evaluation }: { evaluation: CommitmentEvaluation }) {
  const tone = COMMITMENT_TONE[evaluation.status];
  return (
    <div className={`rounded-xl border ${tone.border} bg-gradient-to-l ${tone.bg} to-transparent p-4 space-y-2`}>
      <div className="flex items-center justify-between gap-2">
        <div className={`flex items-center gap-2 ${tone.text}`}>
          <tone.Icon className="h-3.5 w-3.5" />
          <span className="text-[11px] font-black">تعهد فعال · {tone.label}</span>
        </div>
        <span className="text-[11px] text-gray-400 shrink-0">{num(evaluation.days)} روز پیش</span>
      </div>
      <p className="text-[13px] text-gray-100 font-bold leading-relaxed">{evaluation.rule}</p>
      <p className={`text-[11px] leading-relaxed ${evaluation.status === 'broken' ? 'text-red-300' : 'text-gray-300'}`}>
        {evaluation.detail}
      </p>
      {typeof evaluation.rate === 'number' && (
        <div className="h-1.5 rounded-full bg-[#2a2e39] overflow-hidden">
          <motion.div className="h-full rounded-full"
            style={{ background: evaluation.status === 'kept' ? '#10b981' : evaluation.status === 'broken' ? '#ef4444' : '#f59e0b' }}
            initial={{ width: 0 }} animate={{ width: `${evaluation.rate}%` }} transition={{ duration: 0.7 }} />
        </div>
      )}
    </div>
  );
}

