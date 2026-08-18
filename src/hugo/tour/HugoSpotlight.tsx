/**
 * Goldemy — اسپاتلایتِ تور
 *
 * دو لایه‌ی جدا، عمداً: یکی فقط تیره می‌کند (تصویری، pointer-events: none)،
 * دیگری فقط کلیک‌ها را می‌بلعد (نامرئی، کلِ صفحه). اگر یک لایه هر دو کار را
 * می‌کرد، همان مستطیلِ کوچکِ هدف تنها جایی می‌شد که واقعاً قابل‌کلیک است و
 * بقیه‌ی صفحه (که فقط تیره به‌نظر می‌رسد) هنوز زیرش قابل‌تعامل می‌ماند.
 *
 * تکنیکِ سوراخ: یک باکسِ هم‌اندازه‌ی هدف با box-shadow به شعاعِ ۹۹۹۹px —
 * خودِ باکس همان «سوراخ» است، سایه‌اش تاریکیِ بقیه‌ی صفحه.
 */

import { motion } from 'motion/react';

const PADDING = 10;

export function HugoSpotlight({
  rect, visible, reduceMotion, onScrimClick,
}: {
  rect: DOMRect | null;
  visible: boolean;
  reduceMotion: boolean;
  onScrimClick?: () => void;
}) {
  if (!visible) return null;

  const box = rect
    ? {
        top: Math.max(rect.top - PADDING, 0),
        left: Math.max(rect.left - PADDING, 0),
        width: rect.width + PADDING * 2,
        height: rect.height + PADDING * 2,
      }
    : null;

  return (
    <>
      {/* لایه‌ی بلعندهٔ کلیک — کلِ صفحه، نامرئی */}
      <div
        className="fixed inset-0 z-[140]"
        onClick={onScrimClick}
        aria-hidden="true"
      />
      {/* لایه‌ی تیرگی + سوراخ */}
      <motion.div
        className="fixed z-[141] pointer-events-none rounded-2xl"
        initial={false}
        animate={box ? {
          top: box.top, left: box.left, width: box.width, height: box.height,
          boxShadow: '0 0 0 9999px rgba(6,8,14,0.78)', opacity: 1,
        } : { opacity: 0 }}
        transition={reduceMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeInOut' }}
        style={!box ? { top: '50%', left: '50%', width: 0, height: 0 } : undefined}
      />
    </>
  );
}
