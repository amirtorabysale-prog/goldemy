/**
 * Goldemy — هوگو در اندازه‌ی بزرگ
 *
 * ⚠️ **دیگر رندر نیست — هوگوی زنده است** (`HugoLive.tsx`). این فایل مانده چون
 * ده جای سایت با همین نام و همین props صدایش می‌زنند؛ تعویض در یک نقطه انجام
 * شد تا هیچ‌کدام عوض نشوند و هیچ‌کدام از قلم نیفتند.
 *
 * پیش‌تر: عکسِ رندرِ سه‌بعدی (`public/hugo/*.png`) با یک کجیِ کلی به‌سمتِ
 * اشاره‌گر به‌جای پلک. رندر نمی‌توانست پلک بزند، دست تکان بدهد یا وقتی حرف
 * می‌زند منقارش تکان بخورد. رندرها هنوز برای کارتِ تلگرام استفاده می‌شوند
 * (`server/assets/hugo`) و `public/hugo` هم دست نخورد تا اسکریپت و تستش سالم
 * بمانند.
 *
 * ژست‌های مستقیمِ `POSES` (سلام، خواب‌آلود، راز، پرحرف) به زبانِ هوگوی زنده
 * ترجمه می‌شوند: «سلام» یعنی دست تکان دادن، «پرحرف» یعنی منقارِ در حالِ حرف.
 */

import { memo } from 'react';

import { HugoLive, type HugoGesture } from './HugoLive';
import { moodTone, type HugoMood } from './moods';
import type { HugoPose } from './portraits';

/**
 * هاله‌ی پشتِ هوگو — رنگش از لحنِ همان حالت می‌آید. روی سطحِ تیره‌ی سایت
 * همان چیزی است که شخصیت را *روی صفحه می‌نشاند*.
 */
const GLOW: Record<ReturnType<typeof moodTone>, string> = {
  neutral: 'bg-brand/10',
  positive: 'bg-brand/15',
  warning: 'bg-alert/12',
  danger: 'bg-alert/20',
};

const POSE_LIVE: Record<HugoPose, { mood: HugoMood; gesture?: HugoGesture; talking?: boolean }> = {
  greeting: { mood: 'happy', gesture: 'wave' },
  sleepy: { mood: 'idle' },
  secret: { mood: 'playful' },
  chatty: { mood: 'happy', talking: true },
};

export const HugoPortrait = memo(function HugoPortrait({
  mood = 'idle',
  pose,
  size = 128,
  className = '',
  glow = true,
  animated = true,
  follow = false,
  talking = false,
  gesture,
  gestureKey,
}: {
  mood?: HugoMood;
  /** ژستِ مستقیم — بر حالت اولویت دارد. */
  pose?: HugoPose;
  size?: number;
  /** از دورانِ رندرها مانده (انتخابِ یکی از چند عکس). هوگوی زنده لازمش ندارد. */
  seed?: number;
  className?: string;
  glow?: boolean;
  /** جایی که هوگو کنارِ یک خطِ متن است و نباید توجه بدزدد. */
  animated?: boolean;
  /** سر و چشم به‌سمتِ اشاره‌گر. */
  follow?: boolean;
  /** منقار در حالِ حرف زدن. */
  talking?: boolean;
  gesture?: HugoGesture;
  gestureKey?: string | number;
}) {
  const live = pose ? POSE_LIVE[pose] : null;
  const effectiveMood = live?.mood ?? mood;

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      {glow && (
        <div
          aria-hidden
          className={`absolute inset-[12%] rounded-full ${size < 80 ? 'blur-md' : 'blur-2xl'} ${GLOW[moodTone(effectiveMood)]}`}
        />
      )}
      <HugoLive
        mood={effectiveMood}
        gesture={gesture ?? live?.gesture}
        gestureKey={gestureKey}
        talking={talking || !!live?.talking}
        size={size}
        animated={animated}
        follow={follow}
        className="relative"
      />
    </div>
  );
});
