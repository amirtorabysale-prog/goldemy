/**
 * Goldemy — نوار اعلان سراسری
 *
 * تنها راهی که صاحب سایت با همه‌ی کاربران حرف می‌زند. از پنل ادمین منتشر
 * می‌شود و هر بار فقط یک اعلان فعال است.
 */

import { motion } from 'motion/react';
import { Info, AlertTriangle, Sparkles, X, type LucideIcon } from 'lucide-react';

/**
 * نوار اعلان سراسری — تنها راهی که صاحب سایت با همه‌ی کاربران حرف می‌زند.
 *
 * عمداً بسته‌شدنی است و روی چیدمان صفحه نمی‌نشیند: اعلانی که نشود بستش، خیلی زود
 * تبدیل به چیزی می‌شود که کاربر یاد می‌گیرد نبیندش.
 */
export type Announcement = { id: string; title: string; body: string; tone: string };

const ANNOUNCE_TONE: Record<string, { border: string; bg: string; text: string; Icon: LucideIcon }> = {
  info:    { border: 'border-info/40',     bg: 'from-info/10',     text: 'text-info',     Icon: Info },
  warning: { border: 'border-brand/40',   bg: 'from-brand/10',   text: 'text-brand',   Icon: AlertTriangle },
  success: { border: 'border-brand/40', bg: 'from-brand/10', text: 'text-brand', Icon: Sparkles },
};

export function AnnouncementBanner({ announcement, onDismiss }: { announcement: Announcement | null; onDismiss: () => void }) {
  if (!announcement) return null;
  const tone = ANNOUNCE_TONE[announcement.tone] ?? ANNOUNCE_TONE.info;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`mb-4 rounded-xl border ${tone.border} bg-gradient-to-l ${tone.bg} to-transparent px-4 py-3 flex items-start gap-3`}
    >
      <tone.Icon className={`h-4 w-4 shrink-0 mt-0.5 ${tone.text}`} />
      <div className="min-w-0 flex-1">
        <p className={`text-[12px] font-black ${tone.text}`}>{announcement.title}</p>
        <p className="text-[12px] text-ink-2 leading-relaxed mt-0.5">{announcement.body}</p>
      </div>
      <button onClick={onDismiss} aria-label="بستن اعلان"
        className="text-muted hover:text-ink transition-colors cursor-pointer shrink-0">
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

