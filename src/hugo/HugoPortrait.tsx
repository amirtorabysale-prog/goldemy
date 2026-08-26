/**
 * Goldemy — هوگو در اندازه‌ی بزرگ
 *
 * همان رندری که کانالِ تلگرام نشان می‌دهد، این‌بار روی خودِ سایت. فقط برای
 * صحنه‌های بزرگ؛ چراییِ تقسیمِ کار با `HugoAvatar` در `portraits.ts` نوشته شده.
 *
 * ⚠️ **اگر تصویر نیاید، SVG جایش می‌نشیند.** این یک احتیاطِ تزئینی نیست:
 * فایل‌ها با یک اسکریپت ساخته می‌شوند و اگر کسی حالتی به `portraits.ts` اضافه
 * کند و اسکریپت را اجرا نکند، آن حالت ۴۰۴ می‌گیرد. بدونِ این fallback، نتیجه
 * یک آیکنِ شکسته‌ی مرورگر وسطِ مودالِ خوش‌آمد است — با بیلدِ کاملاً سبز.
 */

import { memo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

import { HugoAvatar } from './HugoAvatar';
import { MOODS, moodTone, type HugoMood } from './moods';
import { POSES, portraitFor, portraitSrc, type HugoPose } from './portraits';

/**
 * هاله‌ی پشتِ تصویر — رنگش از لحنِ همان حالت می‌آید.
 *
 * ⚠️ رندرها پس‌زمینه‌ی شفاف دارند و روی سطحِ تیره‌ی سایت بی‌وزن به نظر
 * می‌رسند؛ هاله همان چیزی است که آن‌ها را روی صفحه *می‌نشاند*. رنگ‌ها از
 * توکن‌های موجودند، نه یک پالتِ تازه.
 */
const GLOW: Record<ReturnType<typeof moodTone>, string> = {
  neutral: 'bg-brand/10',
  positive: 'bg-brand/15',
  warning: 'bg-alert/12',
  danger: 'bg-alert/20',
};

export const HugoPortrait = memo(function HugoPortrait({
  mood = 'idle',
  pose,
  size = 128,
  seed = 0,
  className = '',
  glow = true,
}: {
  mood?: HugoMood;
  /** ژستِ مستقیم — بر حالت اولویت دارد. */
  pose?: HugoPose;
  size?: number;
  /** با seedِ ثابت، تصویر بینِ رندرهای React نمی‌پرد. */
  seed?: number;
  className?: string;
  glow?: boolean;
}) {
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState(false);

  const spec = MOODS[mood] ?? MOODS.idle;
  const name = pose ? POSES[pose] : portraitFor(mood, seed);

  // ⚠️ اندازه دست‌نخورده به SVG می‌رود: جایگزین باید *همان* جا را بگیرد،
  // وگرنه لحظه‌ی ۴۰۴ کلِ چیدمانِ صفحه می‌پرد.
  if (failed) return <HugoAvatar mood={mood} size={size} className={className} />;

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      {glow && (
        <div
          aria-hidden
          className={`absolute inset-0 rounded-full blur-2xl ${GLOW[moodTone(mood)]}`}
        />
      )}
      <motion.img
        src={portraitSrc(name)}
        alt={`هوگو — ${spec.label}`}
        width={size}
        height={size}
        // ⚠️ تصویرِ بزرگ همیشه پایینِ صفحه نیست (مودالِ خوش‌آمد بالای همه‌چیز
        // است)، پس lazy نمی‌گیرد؛ ولی async decode جلوی پرشِ اولین فریم را
        // می‌گیرد.
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        className="relative select-none"
        style={{ width: size, height: size, objectFit: 'contain' }}
        initial={reduce ? undefined : { opacity: 0, scale: 0.94 }}
        animate={reduce ? undefined : { opacity: 1, scale: 1, y: [0, -4, 0] }}
        transition={reduce ? undefined : {
          opacity: { duration: 0.35 },
          scale: { duration: 0.35 },
          // شناوریِ آرام — همان کاری که `float` در SVG می‌کند.
          y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 0.35 },
        }}
      />
    </div>
  );
});
