/**
 * انیمیشن جابه‌جایی بین صفحه‌ها — بر پایه‌ی خودِ نشان گلدِمی.
 *
 * ایده از داخل لوگو آمده، نه از یک افکت آماده: توی «G» یک آدم هست که رو به بالا
 * خیز برداشته. همان خیز، در بازار طلا، دقیقاً شکل یک خط قیمتِ صعودی است. پس
 * انیمیشن همین را روایت می‌کند: حلقه‌ی G مثل یک چرخه‌ی بازار دور خودش کشیده
 * می‌شود، و آدم از پایینِ چپ رو به بالا باز می‌شود — انگار خطی روی چارت رسم
 * می‌شود — و سر در انتها مثل آخرین نقطه‌ی داده سر جایش می‌نشیند.
 *
 * ⚠️ چرا SVG و نه همان فایل PNG؟ برای متحرک کردنِ جداگانه‌ی حلقه و بدن و سر،
 * هر کدام باید یک مسیر مستقل باشند. مختصات همه از روی خودِ public/logo-mark.png
 * اندازه‌گیری شده تا شکل با نشانِ اصلی یکی بماند: مرکز (۵۰،۵۰)، شعاع میانی حلقه
 * ۳۳٫۵ با ضخامت ۱۱٫۷، دهانه‌ی G بین ۳۱۵ تا ۳۴۸ درجه، سر به مرکز (۳۸٫۲، ۴۷٫۲) و
 * شعاع ۵، و دو تیغه‌ی بدن از روی پهنای واقعیِ هر سطر تصویر ساخته شده‌اند — برای
 * همین از دو سر باریک می‌شوند، دقیقاً مثل اصل.
 */

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

/** کل رفت‌وبرگشتِ پرده. کوتاه نگه داشته شده: انیمیشنِ جابه‌جایی که حس کندی بدهد، خرابکاری است. */
export const TRANSITION_MS = 560;

/** محور خیزِ آدم — از نوکِ پایینِ تیغه‌ی بلند تا نوکِ بالایش. */
const RISE_ORIGIN = { x: 26.2, y: 84.8 };
const RISE_ANGLE = -50.6;

const BLADE_LONG =
  'M 59.0 44.8 L 56.5 46.0 L 52.6 47.8 L 49.2 49.7 L 46.4 51.5 L 43.5 53.4 L 41.2 55.2 L 39.0 57.1 ' +
  'L 37.0 59.0 L 35.3 60.8 L 33.8 62.7 L 32.2 64.5 L 30.9 66.4 L 30.0 68.2 L 28.1 71.0 L 26.2 74.1 ' +
  'L 24.6 77.2 L 23.4 80.2 L 24.7 83.0 L 26.2 84.8 L 28.7 83.0 L 31.3 80.2 L 32.2 77.2 L 33.4 74.1 ' +
  'L 34.9 71.0 L 36.2 68.2 L 37.4 66.4 L 38.5 64.5 L 39.8 62.7 L 41.2 60.8 L 43.0 59.0 L 44.6 57.1 ' +
  'L 46.4 55.2 L 48.5 53.4 L 50.6 51.5 L 52.8 49.7 L 55.2 47.8 L 57.7 46.0 Z';

const BLADE_SHORT =
  'M 47.6 61.4 L 46.5 62.7 L 44.9 64.5 L 43.6 66.4 L 42.5 68.2 L 41.9 70.1 L 41.1 71.9 L 40.4 73.8 ' +
  'L 41.1 75.6 L 42.1 77.4 L 43.3 79.2 L 45.9 80.6 L 47.5 79.2 L 47.5 77.4 L 47.1 75.6 L 46.4 73.8 ' +
  'L 46.3 71.9 L 46.1 70.1 L 46.2 68.2 L 46.6 66.4 L 47.1 64.5 L 47.7 62.7 Z';

/** کاربرانی که حرکت کمتر خواسته‌اند، هیچ‌کدام از این‌ها را نمی‌بینند. */
function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

let markSeq = 0;

/**
 * نشان گلدِمی، متحرک.
 * `play` را که false بدهی، کامل و ساکن کشیده می‌شود.
 */
export function AnimatedLogoMark({ size = 96, play = true }: { size?: number; play?: boolean }) {
  // شناسه‌ها باید در هر نمونه یکتا باشند، وگرنه چند نشان در یک صفحه ماسک هم را می‌دزدند
  const uid = useRef(`gm${++markSeq}`).current;
  const gradientId = `${uid}-grad`;
  const clipId = `${uid}-rise`;

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" overflow="visible">
      <defs>
        <linearGradient id={gradientId} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="55%" stopColor="#f0b429" />
          <stop offset="100%" stopColor="#a9760f" />
        </linearGradient>

        {/* پرده‌ای که در راستای خیزِ آدم باز می‌شود: تیغه‌ها و سر، به‌ترتیبِ
            بالا آمدن ظاهر می‌شوند نه همه با هم. */}
        <clipPath id={clipId}>
          <motion.rect
            x={RISE_ORIGIN.x} y={RISE_ORIGIN.y - 32} height={64}
            transform={`rotate(${RISE_ANGLE} ${RISE_ORIGIN.x} ${RISE_ORIGIN.y})`}
            initial={{ width: play ? 0 : 60 }}
            animate={{ width: 60 }}
            transition={{ duration: play ? 0.34 : 0, delay: play ? 0.12 : 0, ease: [0.32, 0, 0.24, 1] }}
          />
        </clipPath>
      </defs>

      {/* ۱. حلقه‌ی G — از لبه‌ی پایینِ دهانه شروع می‌کند و دور می‌زند.
          دهانه بین ۳۱۵ تا ۳۵۱ درجه است؛ این عدد در چند شعاعِ نوارِ حلقه
          (۲۱۰، ۲۳۰، ۲۴۵ پیکسل روی تصویر اصلی) یکسان اندازه‌گیری شد. */}
      <motion.path
        d="M 83.3 44.7 A 33.7 33.7 0 1 1 73.8 26.2"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={11.4}
        initial={{ pathLength: play ? 0 : 1 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: play ? 0.44 : 0, ease: [0.6, 0, 0.3, 1] }}
      />

      {/* ۲. تیرک افقی G */}
      <motion.path
        d="M 58.6 49.6 L 88.5 49.6"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={10}
        initial={{ pathLength: play ? 0 : 1 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: play ? 0.18 : 0, delay: play ? 0.3 : 0, ease: 'easeOut' }}
      />

      {/* ۳. آدم — زیر پرده‌ی خیز، از پایینِ چپ رو به بالا باز می‌شود */}
      <g clipPath={`url(#${clipId})`} fill={`url(#${gradientId})`}>
        <path d={BLADE_LONG} />
        <path d={BLADE_SHORT} />
      </g>

      {/* ۴. سر — آخرین نقطه‌ی داده، با یک جهشِ کوچک سر جایش می‌نشیند */}
      <motion.circle
        cx={38.2} cy={47.2} r={5}
        fill={`url(#${gradientId})`}
        initial={{ scale: play ? 0 : 1, opacity: play ? 0 : 1 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{ transformOrigin: '38.2px 47.2px' }}
        transition={play
          ? { type: 'spring', stiffness: 540, damping: 15, delay: 0.36 }
          : { duration: 0 }}
      />
    </svg>
  );
}

/**
 * پرده‌ی جابه‌جایی.
 *
 * با هر تغییر مسیر یک‌بار پخش می‌شود و خودش را برمی‌دارد. عمداً روی بار اولِ
 * باز شدن صفحه پخش نمی‌شود: آنجا کاربر منتظر دیدن محتواست، نه تماشای نشان.
 */
export function RouteTransition({ routeKey }: { routeKey: string }) {
  const [playing, setPlaying] = useState(false);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (prefersReducedMotion()) return;

    setPlaying(true);
    const timer = setTimeout(() => setPlaying(false), TRANSITION_MS);
    return () => clearTimeout(timer);
  }, [routeKey]);

  return (
    <AnimatePresence>
      {playing && (
        <motion.div
          key="route-veil"
          // pointer-events-none: پرده نباید کلیک کاربر را در نیمِ ثانیه بخورد
          className="fixed inset-0 z-[200] pointer-events-none flex items-center justify-center overflow-hidden"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.1 }}
        >
          {/* پرده از سمت راست می‌آید و از چپ می‌رود — هم‌جهت با خوانشِ راست‌چین */}
          <motion.div
            className="absolute inset-0 bg-[#0d0f14]"
            initial={{ x: '100%' }}
            animate={{ x: ['100%', '0%', '0%', '-100%'] }}
            transition={{
              duration: TRANSITION_MS / 1000,
              times: [0, 0.3, 0.6, 1],
              ease: [0.76, 0, 0.24, 1],
            }}
          />

          <motion.div
            className="absolute w-72 h-72 rounded-full bg-amber-500/20 blur-3xl"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: [0.4, 1.1, 1.1, 0.7], opacity: [0, 0.9, 0.9, 0] }}
            transition={{ duration: TRANSITION_MS / 1000, times: [0, 0.4, 0.6, 1], ease: 'easeOut' }}
          />

          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.94, 1, 1, 1.14] }}
            transition={{ duration: TRANSITION_MS / 1000, times: [0, 0.3, 0.64, 1], ease: 'easeOut' }}
          >
            <AnimatedLogoMark size={108} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * محتوای صفحه، با یک بالا آمدنِ کوتاه.
 * زیر پرده اجرا می‌شود، پس کاربر فقط نتیجه‌اش را حس می‌کند نه خودش را.
 */
export function PageFade({ routeKey, children }: { routeKey: string; children: React.ReactNode }) {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.06, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
