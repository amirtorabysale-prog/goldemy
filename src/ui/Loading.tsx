/**
 * حالت‌های انتظار.
 *
 * پیش‌تر همه‌جا یک «صبر کنید...» خاکستری بود. مشکلش فقط زشتی نیست: کاربر نمی‌داند
 * چه چیزی دارد می‌آید و چقدر طول می‌کشد، پس انتظار طولانی‌تر حس می‌شود.
 *
 * دو الگو اینجاست:
 * ۱. اسکلت — وقتی شکل نتیجه از قبل معلوم است (جدول، فرم، چارت). کاربر پیش از
 *    رسیدن داده، چیدمان را می‌بیند و چشمش جای اعداد را پیدا می‌کند.
 * ۲. روایت مرحله‌ای — وقتی کار واقعاً چند ثانیه طول می‌کشد (تحلیل مربی). به‌جای
 *    یک چرخنده‌ی بی‌معنا، همان کاری که دارد انجام می‌شود گفته می‌شود.
 */

import { useEffect, useState } from 'react';
import { HugoAvatar } from '../hugo/HugoAvatar';
import { HugoPortrait } from '../hugo/HugoPortrait';

/** یک نوار درخشانِ خاکستری، پایه‌ی همه‌ی اسکلت‌ها. */
export function Shimmer({ className = '' }: { className?: string }) {
  return <div className={`shimmer rounded-md ${className}`} />;
}

/** اسکلت دفتر سفارشات: همان ساختار ردیف‌های خرید و فروش. */
export function OrderBookSkeleton() {
  return (
    <div className="bg-surface-raised border border-line rounded-xl h-full p-3 flex flex-col gap-2 overflow-hidden">
      <Shimmer className="h-3 w-20 mb-1" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={`ask-${i}`} className="flex justify-between gap-2">
          <Shimmer className="h-2.5 w-10 opacity-60" />
          <Shimmer className="h-2.5 flex-1 max-w-[70px]" />
        </div>
      ))}
      <Shimmer className="h-5 w-full my-1.5" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={`bid-${i}`} className="flex justify-between gap-2">
          <Shimmer className="h-2.5 w-10 opacity-60" />
          <Shimmer className="h-2.5 flex-1 max-w-[70px]" />
        </div>
      ))}
    </div>
  );
}

/** اسکلت فرم سفارش. */
export function OrderEntrySkeleton() {
  return (
    <div className="bg-surface-raised border border-line rounded-xl p-4 space-y-4">
      <div className="flex gap-2">
        <Shimmer className="h-9 flex-1" />
        <Shimmer className="h-9 flex-1" />
      </div>
      <Shimmer className="h-3 w-24" />
      <Shimmer className="h-11 w-full" />
      <Shimmer className="h-11 w-full" />
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => <Shimmer key={i} className="h-7 flex-1" />)}
      </div>
      <Shimmer className="h-12 w-full mt-2" />
    </div>
  );
}

/**
 * اسکلت چارت: کندل‌هایی با ارتفاع‌های متفاوت که یکی‌یکی بالا می‌آیند.
 * ارتفاع‌ها ثابت‌اند نه تصادفی، تا با هر رندر دوباره نپرند.
 */
const SKELETON_BARS = [38, 55, 30, 62, 45, 70, 52, 40, 66, 48, 58, 35, 60, 44, 72, 50];

export function ChartSkeleton({ message, animated = true }: { message: string; animated?: boolean }) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-4 px-6">
      {/* ⚠️ خاکستری، نه طلایی: در ناحیه‌ی چارت طلایی ممنوع است چون با رنگِ کندل
          اشتباه گرفته می‌شود. و وقتی بارگذاری تمام شده ولی داده‌ای نیست، میله‌ها
          ثابت می‌مانند — حرکت یعنی «صبر کن، دارد می‌آید»، و دروغ نمی‌گوید. */}
      <div className="flex items-end gap-1.5 h-24" aria-hidden="true">
        {SKELETON_BARS.map((h, i) => (
          <div
            key={i}
            className={`w-2 rounded-sm bg-gradient-to-t from-line/40 to-line-loud ${animated ? 'candle-rise' : 'opacity-60'}`}
            style={{ height: `${h}%`, animationDelay: `${i * 70}ms` }}
          />
        ))}
      </div>
      <p className="text-muted text-xs text-center leading-relaxed max-w-xs">{message}</p>
    </div>
  );
}

/**
 * انتظارِ تحلیل مربی.
 *
 * جمله‌ها ترتیب واقعیِ کاری را می‌گویند که سرور دارد انجام می‌دهد — خواندن
 * معامله، دیدن چارت، نوشتن نقد. یعنی روایت، نه سرگرمیِ الکی.
 */
const MENTOR_STAGES = [
  'معامله‌ات را می‌خوانم...',
  'قیمت ورود و خروجت را با حرکت بازار مقایسه می‌کنم...',
  'نگاه می‌کنم روی چارت چه کشیده بودی...',
  'الگوی رفتاری‌ات را کنار این معامله می‌گذارم...',
  'دارم نقدم را می‌نویسم...',
];

export function MentorThinking() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      // روی جمله‌ی آخر می‌ماند: اگر بچرخد و از اول شروع کند، حس «گیر کرده» می‌دهد.
      setStage((s) => Math.min(s + 1, MENTOR_STAGES.length - 1));
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 py-6">
      <div className="relative w-14 h-14 flex items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-ai/30 pulse-ring" />
        <span className="absolute inset-0 rounded-full border-2 border-ai/20 pulse-ring" style={{ animationDelay: '900ms' }} />
        <HugoPortrait mood="thinking" size={72} glow={false} />
      </div>

      <p key={stage} className="text-[11px] text-ai-text/90 text-center leading-relaxed fade-swap min-h-[16px]">
        {MENTOR_STAGES[stage]}
      </p>

      <div className="flex gap-1.5" aria-hidden="true">
        {MENTOR_STAGES.map((_, i) => (
          <span
            key={i}
            className={`h-1 rounded-full transition-all duration-500 ${i <= stage ? 'w-5 bg-ai' : 'w-1.5 bg-ai/25'}`}
          />
        ))}
      </div>
    </div>
  );
}

/** چرخنده‌ی کوچک برای دکمه‌ها — وقتی جا برای چیز بزرگ‌تر نیست. */
export function ButtonSpinner({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-block w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin ${className}`}
      aria-hidden="true"
    />
  );
}
