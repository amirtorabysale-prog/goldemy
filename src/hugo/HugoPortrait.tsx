/**
 * Goldemy — هوگو در اندازه‌ی بزرگ
 *
 * همان رندری که کانالِ تلگرام نشان می‌دهد، این‌بار روی خودِ سایت. چراییِ
 * تقسیمِ کار با `HugoAvatar` در `portraits.ts` نوشته شده.
 *
 * ⚠️ **اگر تصویر نیاید، SVG جایش می‌نشیند.** این یک احتیاطِ تزئینی نیست:
 * فایل‌ها با یک اسکریپت ساخته می‌شوند و اگر کسی حالتی به `portraits.ts` اضافه
 * کند و اسکریپت را اجرا نکند، آن حالت ۴۰۴ می‌گیرد. بدونِ این fallback، نتیجه
 * یک آیکنِ شکسته‌ی مرورگر وسطِ مودالِ خوش‌آمد است — با بیلدِ کاملاً سبز.
 *
 * ⚠️ **مرزِ اندازه پایین آمد، ولی حذف نشد.** جدولِ CLAUDE.md می‌گفت زیرِ ~۶۰
 * پیکسل SVG. با نگاه کردن به خودِ رندر در اندازه‌های واقعیِ محصول معلوم شد
 * هشدارِ «لکه‌ی قهوه‌ای» مالِ ۲۸ است نه ۵۶: کلاه، عینک و بال تا ۳۶ خوانده
 * می‌شوند. پس ویجتِ شناور (۵۶)، تورِ راهنما (۴۴/۵۶)، مسیرِ شروع (۵۲) و
 * صفحه‌ی Trade DNA (۳۶) رندر گرفتند. **زیرِ ۳۶ هنوز SVG است** — حبابِ پیامِ
 * مربی، داشبورد و صفحه‌ی مربی در ۲۸ و ۳۰ می‌مانند.
 *
 * ⚠️ چیزی که در این تعویض *از دست رفت* پلک است: `useBlink` مسیرهای SVG را
 * می‌بندد و روی یک PNG کاری نمی‌تواند بکند. جایش `follow` آمد — کجیِ کلِ
 * پرتره به‌سمتِ اشاره‌گر. در ۵۶ پیکسل حرکتِ چشم چند پیکسل است و عملاً دیده
 * نمی‌شود، ولی متمایل شدنِ بدن کاملاً دیده می‌شود؛ یعنی در این اندازه معامله
 * به سود ماست.
 */

import { memo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { HugoAvatar } from './HugoAvatar';
import { MOODS, moodTone, type HugoMood } from './moods';
import { useGaze } from './presence';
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
  animated = true,
  follow = false,
}: {
  mood?: HugoMood;
  /** ژستِ مستقیم — بر حالت اولویت دارد. */
  pose?: HugoPose;
  size?: number;
  /** با seedِ ثابت، تصویر بینِ رندرهای React نمی‌پرد. */
  seed?: number;
  className?: string;
  glow?: boolean;
  /** مثلِ `HugoAvatar`: جایی که هوگو کنارِ یک خطِ متن است و نباید توجه بدزدد. */
  animated?: boolean;
  /** کجی به‌سمتِ اشاره‌گر. فقط برای هوگویی که کاربر واقعاً نگاهش می‌کند. */
  follow?: boolean;
}) {
  const reduce = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const alive = animated && !reduce;
  /**
   * ⚠️ عمداً `useGaze` و نه یک شنودِ محلی: یک `pointermove` در سطحِ ماژول با
   * چند مشترک. یک شنود به‌ازای هر آواتار، روی صفحه‌ای که چارتِ زنده دارد
   * مستقیم به کندیِ محسوس تبدیل می‌شود.
   */
  const gaze = useGaze(alive && follow, boxRef);

  const spec = MOODS[mood] ?? MOODS.idle;
  const name = pose ? POSES[pose] : portraitFor(mood, seed);

  // ⚠️ اندازه دست‌نخورده به SVG می‌رود: جایگزین باید *همان* جا را بگیرد،
  // وگرنه لحظه‌ی ۴۰۴ کلِ چیدمانِ صفحه می‌پرد.
  if (failed) return <HugoAvatar mood={mood} size={size} className={className} animated={animated} />;

  // شناوری و کجی باید با اندازه مقیاس بگیرند: ۴ پیکسل روی ۱۹۲ نامحسوس است و
  // روی ۳۶ یک پرش. همان نسبتِ قبلی (۴ بر ۱۲۸) پایه گرفته شد.
  const floatBy = Math.max(1.5, size * 0.031);

  return (
    <motion.div
      ref={boxRef}
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size, perspective: size * 5 }}
      animate={alive && follow ? { rotateY: gaze.x * 9, rotateX: gaze.y * -6, x: gaze.x * (size * 0.05) } : undefined}
      transition={{ type: 'spring', stiffness: 90, damping: 18, mass: 0.7 }}
    >
      {glow && (
        <div
          aria-hidden
          // شعاعِ محو هم باید با اندازه بخواند: `blur-2xl` روی یک قابِ ۵۶
          // پیکسلی یک لکه‌ی بزرگ‌تر از خودِ هوگو می‌سازد.
          className={`absolute inset-0 rounded-full ${size < 80 ? 'blur-md' : 'blur-2xl'} ${GLOW[moodTone(mood)]}`}
        />
      )}

      {/* کراس‌فید بینِ حالت‌ها. SVG بینِ حالت‌ها مورف می‌شود و رندر نمی‌تواند؛
          نزدیک‌ترین چیز، دو تصویرِ هم‌پوشان است — نه یک جایگزینیِ ناگهانی.
          ⚠️ mode="wait" نه: با آن یک لحظه هیچ هوگویی روی صفحه نیست. */}
      <AnimatePresence initial={false}>
        <motion.img
          key={name}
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
          className="absolute inset-0 select-none"
          style={{ width: size, height: size, objectFit: 'contain' }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
          animate={alive ? { opacity: 1, scale: 1, y: [0, -floatBy, 0] } : { opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={alive ? {
            opacity: { duration: 0.35 },
            scale: { duration: 0.35 },
            // شناوریِ آرام — همان کاری که `float` در SVG می‌کند.
            y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 0.35 },
          } : { duration: 0.25 }}
        />
      </AnimatePresence>
    </motion.div>
  );
});
