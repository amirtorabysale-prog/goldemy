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

/**
 * ⚠️ تعهد سبز و قرمز نمی‌گیرد. آن دو رنگ فقط جهت بازار را می‌گویند؛ تعهدِ
 * رعایت‌شده یک دستاورد است (برند) و تعهدِ شکسته یک هشدار رفتاری (نارنجی) —
 * دقیقاً همان نقشی که --color-alert برایش تعریف شده. اگر «رعایت نکردی» هم
 * قرمز باشد، کاربر آن را با «ضرر کردی» یکی می‌بیند، در حالی که ممکن است
 * همان معامله سود هم داده باشد.
 */
export const COMMITMENT_TONE = {
  pending: { border: 'border-muted/35', bg: 'from-muted/10', text: 'text-muted', Icon: Clock,        label: 'در حال سنجش' },
  kept:    { border: 'border-brand/35', bg: 'from-brand/10', text: 'text-brand', Icon: CheckCircle2, label: 'داری رعایتش می‌کنی' },
  broken:  { border: 'border-alert/40', bg: 'from-alert/10', text: 'text-alert', Icon: X,            label: 'رعایت نشده' },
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
        <span className="text-[11px] text-muted shrink-0">{num(evaluation.days)} روز پیش</span>
      </div>
      <p className="text-[13px] text-ink font-bold leading-relaxed">{evaluation.rule}</p>
      <p className={`text-[11px] leading-relaxed ${evaluation.status === 'broken' ? 'text-alert' : 'text-ink-2'}`}>
        {evaluation.detail}
      </p>
      {typeof evaluation.rate === 'number' && (
        <div className="h-1.5 rounded-full bg-line overflow-hidden">
          <motion.div className="h-full rounded-full"
            style={{ background: `var(--color-${evaluation.status === 'kept' ? 'brand' : evaluation.status === 'broken' ? 'alert' : 'muted'})` }}
            initial={{ width: 0 }} animate={{ width: `${evaluation.rate}%` }} transition={{ duration: 0.7 }} />
        </div>
      )}
    </div>
  );
}

