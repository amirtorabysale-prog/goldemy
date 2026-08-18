/**
 * Goldemy — بالِ اشاره‌گرِ هوگو
 *
 * هویتِ بصریِ هوگو (HugoAvatar) دست‌نخورده می‌ماند — به‌جای چرخاندنِ خودِ
 * شکل، یک فلشِ کوچکِ جدا کنارش می‌نشیند و به زاویه‌ی دقیقِ هدف می‌چرخد. زاویه
 * پیوسته است (atan2)، نه گسسته به ۸ جهت — نتیجه دقیق‌تر از چسباندنِ فلش به
 * نزدیک‌ترین جهتِ از‌پیش‌تعریف‌شده است.
 */

import { motion } from 'motion/react';
import { ChevronLeft } from 'lucide-react';

export function HugoPointer({ angleDeg, reduceMotion }: { angleDeg: number; reduceMotion: boolean }) {
  return (
    <motion.div
      className="absolute -inset-3 flex items-center justify-center text-amber-400 pointer-events-none"
      style={{ rotate: angleDeg }}
      animate={reduceMotion ? undefined : { x: [0, -3, 0] }}
      transition={reduceMotion ? undefined : { duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
      aria-hidden="true"
    >
      <ChevronLeft className="h-6 w-6 drop-shadow-[0_0_6px_rgba(251,191,36,0.7)]" strokeWidth={3} />
    </motion.div>
  );
}

/** زاویه‌ی بردار از مرکزِ هوگو به مرکزِ هدف، بر حسب درجه — ۰ یعنی چپ (جهتِ پیش‌فرضِ آیکون). */
export function angleToTarget(from: { x: number; y: number }, to: { x: number; y: number }): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // ChevronLeft پایه به‌سمتِ چپ است (۱۸۰ درجه در مختصاتِ استاندارد) — نسبت به آن می‌چرخانیم
  return (Math.atan2(dy, dx) * 180) / Math.PI + 180;
}
