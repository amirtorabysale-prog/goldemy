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
    shell: 'bg-gradient-to-l from-amber-500/12 via-[#1e222d] to-[#1e222d] border-amber-500/30',
    glow: 'bg-amber-500', badge: 'bg-amber-500/15 text-amber-400', kicker: 'text-amber-400/80',
    cta: 'bg-amber-500 hover:bg-amber-400 text-slate-900 shadow-lg shadow-amber-500/20', icon: Zap,
  },
  live: {
    shell: 'bg-gradient-to-l from-emerald-500/12 via-[#1e222d] to-[#1e222d] border-emerald-500/30',
    glow: 'bg-emerald-500', badge: 'bg-emerald-500/15 text-emerald-400', kicker: 'text-emerald-400/80',
    cta: 'bg-emerald-500 hover:bg-emerald-400 text-slate-900 shadow-lg shadow-emerald-500/20', icon: Activity,
  },
  learn: {
    shell: 'bg-gradient-to-l from-blue-500/12 via-[#1e222d] to-[#1e222d] border-blue-500/30',
    glow: 'bg-blue-500', badge: 'bg-blue-500/15 text-blue-400', kicker: 'text-blue-400/80',
    cta: 'bg-blue-500 hover:bg-blue-400 text-white shadow-lg shadow-blue-500/20', icon: BookOpen,
  },
  insight: {
    shell: 'bg-gradient-to-l from-purple-500/12 via-[#1e222d] to-[#1e222d] border-purple-500/30',
    glow: 'bg-purple-500', badge: 'bg-purple-500/15 text-purple-400', kicker: 'text-purple-400/80',
    cta: 'bg-purple-500 hover:bg-purple-400 text-white shadow-lg shadow-purple-500/20', icon: Brain,
  },
} as const;
