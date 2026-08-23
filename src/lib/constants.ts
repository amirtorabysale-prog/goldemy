/**
 * Goldemy — ثابت‌های سطح برنامه
 */

import { Zap, Activity, BookOpen, Brain } from 'lucide-react';

/**
 * فرانت‌اند و بک‌اند از یک دامنه سرو می‌شوند، پس مسیر نسبی کافی است.
 * رشته‌ی خالی عمدی است: با آن، همان کد روی localhost و روی دامنه‌ی اصلی کار
 * می‌کند بدون اینکه آدرسی جایی هاردکد شود.
 */
export const BACKEND_URL = '';

/**
 * سرور خودش هر ۱۵ ثانیه قیمت را از منبع اصلی می‌گیرد؛ گزارش کلاینت فقط پشتیبان
 * است، پس نیازی به کوبیدن هر ۱٫۵ ثانیه به APIهای شخص ثالث نیست.
 */
export const REPORT_INTERVAL_MS = 10000;

/** سؤال‌های شروع مکالمه — کاربر تازه‌کار با صفحه‌ی خالی روبه‌رو نشود. */
export const AI_STARTERS = [
  'رفتار معاملاتی من چه ایرادی دارد؟',
  'چطور جلوی معامله‌ی انتقام‌جویانه را بگیرم؟',
  'حد ضرر را کجا بگذارم؟',
  'مظنه چیست و چطور محاسبه می‌شود؟',
];

/**
 * ظاهر کارت «قدم بعدی» بر اساس نوع کاری که پیش روی کاربر است.
 * رنگ اینجا معنا دارد، نه تزئین: کهربایی = شروع کن، سبز = چیزی در جریان است،
 * آبی = وقتِ یادگیری، بنفش = تحلیل رفتاری.
 */
export const NEXT_ACTION_TONE = {
  start: {
    shell: 'bg-gradient-to-l from-brand/12 via-surface-raised to-surface-raised border-brand/30',
    glow: 'bg-brand', badge: 'bg-brand/15 text-brand', kicker: 'text-brand/80',
    cta: 'bg-brand hover:bg-brand text-surface shadow-lg shadow-amber-500/20', icon: Zap,
  },
  live: {
    shell: 'bg-gradient-to-l from-brand/12 via-surface-raised to-surface-raised border-brand/30',
    glow: 'bg-brand', badge: 'bg-brand/15 text-brand', kicker: 'text-brand/80',
    cta: 'bg-brand hover:bg-brand text-surface shadow-lg shadow-emerald-500/20', icon: Activity,
  },
  learn: {
    shell: 'bg-gradient-to-l from-info/12 via-surface-raised to-surface-raised border-info/30',
    glow: 'bg-info', badge: 'bg-info/15 text-info', kicker: 'text-info/80',
    cta: 'bg-info hover:bg-info text-ink shadow-lg shadow-blue-500/20', icon: BookOpen,
  },
  insight: {
    shell: 'bg-gradient-to-l from-ai/12 via-surface-raised to-surface-raised border-ai/30',
    glow: 'bg-ai', badge: 'bg-ai/15 text-ai-text', kicker: 'text-ai-text/80',
    cta: 'bg-ai hover:bg-ai text-ink shadow-lg shadow-purple-500/20', icon: Brain,
  },
} as const;
