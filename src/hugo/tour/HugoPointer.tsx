/**
 * Goldemy — بالِ اشاره‌گرِ هوگو
 *
 * هویتِ بصریِ هوگو (HugoAvatar) دست‌نخورده می‌ماند — به‌جای چرخاندنِ خودِ
 * شکل، یک فلشِ کوچکِ جدا کنارش می‌نشیند و به زاویه‌ی دقیقِ هدف می‌چرخد. زاویه
 * پیوسته است (atan2)، نه گسسته به ۸ جهت — نتیجه دقیق‌تر از چسباندنِ فلش به
 * نزدیک‌ترین جهتِ از‌پیش‌تعریف‌شده است.
 *
 * 🐛 پیش‌تر فلش دقیقاً روی مرکزِ صورتِ هوگو می‌نشست (inset منفیِ یکسان در هر
 * چهار طرف، بعد چرخش دورِ همان مرکز) — یعنی در بیشترِ زاویه‌ها از روی چشم و
 * منقارش رد می‌شد. حالا لایه‌ی چرخنده هم‌اندازه‌ی خودِ آواتار می‌ماند (نه
 * inset منفی)، و فلش با `right: 100%` کاملاً بیرون از آن — کنارش، نه رویش —
 * جا می‌گیرد؛ چرخش فقط جهتش را عوض می‌کند، نه اینکه ببردش روی صورت.
 */

import { motion } from 'motion/react';
import { ChevronLeft } from 'lucide-react';

const POINTER_GAP = 8;

export function HugoPointer({ angleDeg, reduceMotion }: { angleDeg: number; reduceMotion: boolean }) {
  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ transform: `rotate(${angleDeg}deg)` }}
      aria-hidden="true"
    >
      <motion.div
        className="absolute top-1/2 text-brand"
        style={{ right: '100%', y: '-50%', x: -POINTER_GAP }}
        animate={reduceMotion ? undefined : { x: [-POINTER_GAP, -POINTER_GAP - 4, -POINTER_GAP] }}
        transition={reduceMotion ? undefined : { duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ChevronLeft className="h-6 w-6 drop-shadow-[0_0_6px_color-mix(in_srgb,var(--color-brand)_70%,transparent)]" strokeWidth={3} />
      </motion.div>
    </div>
  );
}

/** زاویه‌ی بردار از مرکزِ هوگو به مرکزِ هدف، بر حسب درجه — ۰ یعنی چپ (جهتِ پیش‌فرضِ آیکون). */
export function angleToTarget(from: { x: number; y: number }, to: { x: number; y: number }): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // ChevronLeft پایه به‌سمتِ چپ است (۱۸۰ درجه در مختصاتِ استاندارد) — نسبت به آن می‌چرخانیم
  return (Math.atan2(dy, dx) * 180) / Math.PI + 180;
}
