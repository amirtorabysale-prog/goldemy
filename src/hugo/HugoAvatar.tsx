/**
 * Goldemy — هوگو
 *
 * جغدِ طلاییِ کلاه‌شاپویی که مربی سایت است. کل شکل یک SVG درون‌خطی است — نه
 * تصویر: سیاست امنیتی صفحه بارگذاری از دامنه‌ی بیرونی را می‌بندد، از ۳۲ پیکسلِ
 * هدر تا ۱۶۰ پیکسلِ مودالِ خوش‌آمد تیز می‌ماند، و مهم‌تر از همه، *قابل انیمیشن
 * شدن از داخل* است. حالت‌ها باید روی همان صورت عوض شوند، وگرنه هر حالت یک
 * فایل تصویر جدا می‌خواست و هوگو عملاً یک اسلایدشو می‌شد.
 *
 * چه چیزی بین حالت‌ها عوض می‌شود:
 *   ابروها (زاویه و ارتفاع) · پلک‌ها (چقدر پایین و به کدام سمت شیب‌دار)
 *   مردمک (جا و اندازه) · منقار (بسته، باز، موجی) · نشانه‌ها (عرق، علامت سؤال)
 *
 * ⚠️ حرکتِ بدنه از MOODS[mood].motion می‌آید، نه از این‌جا. اگر حالت تازه‌ای
 * اضافه شد، فقط کافی است در moods.ts تعریف شود و یک ردیف در FACES بگیرد.
 *
 * ⚠️ prefers-reduced-motion محترم است: با آن، همه‌ی حرکت‌ها خاموش می‌شوند و
 * فقط صورت (که خودش حالت را می‌رساند) باقی می‌ماند.
 */

import { memo, useRef } from 'react';
import { motion, useReducedMotion, type Transition } from 'motion/react';
import { MOODS, type HugoMood } from './moods';
import { useBlink, useGaze, type Gaze } from './presence';

/** آنچه صورت را از حالتی به حالت دیگر می‌برد. */
type Face = {
  /** زاویه‌ی ابروها؛ مثبت یعنی سرِ داخلی پایین (اخم). */
  brow: number;
  /** ارتفاع ابرو نسبت به حالت عادی؛ منفی یعنی بالاتر (تعجب). */
  browY: number;
  /** چقدر از چشم را پلک پوشانده (۰ تا ۱). */
  lid: number;
  /** شیب پلک؛ مثبت یعنی سمت بیرونی پایین‌تر (ناراحتی). */
  lidTilt: number;
  /** جابه‌جایی و اندازه‌ی مردمک. */
  pupil: { x: number; y: number; r: number };
  beak: 'closed' | 'open' | 'wide' | 'wave';
  /** چشم‌ها به شکل کمانِ خنده در می‌آیند (به‌جای دایره). */
  smiling?: boolean;
  /** یک چشم بسته — چشمکِ بازیگوش. */
  wink?: boolean;
  /** قطره‌ی عرق کنار سر — نگرانی. */
  sweat?: boolean;
  /** علامت سؤال بالای سر — سردرگمی. */
  question?: boolean;
  /** رگه‌ی خشم. */
  steam?: boolean;
};

const FACES: Record<HugoMood, Face> = {
  idle:      { brow:  0, browY:  0, lid: 0.12, lidTilt:  0, pupil: { x: 0, y: 0, r: 5.2 }, beak: 'closed' },
  happy:     { brow: -4, browY: -2, lid: 0,    lidTilt:  0, pupil: { x: 0, y: -1, r: 5.4 }, beak: 'open', smiling: true },
  proud:     { brow: -8, browY: -3, lid: 0.28, lidTilt:  0, pupil: { x: 0, y: -2, r: 5 },  beak: 'closed', smiling: true },
  celebrate: { brow: -10, browY: -5, lid: 0,   lidTilt:  0, pupil: { x: 0, y: -1, r: 5.6 }, beak: 'wide', smiling: true },
  sad:       { brow: -14, browY:  2, lid: 0.5, lidTilt: -12, pupil: { x: 0, y: 2, r: 4.6 }, beak: 'wave' },
  surprised: { brow: -6, browY: -7, lid: 0,    lidTilt:  0, pupil: { x: 0, y: 0, r: 7.4 }, beak: 'wide' },
  angry:     { brow: 18, browY:  3, lid: 0.34, lidTilt:  8, pupil: { x: 0, y: 1, r: 4.4 }, beak: 'closed', steam: true },
  worried:   { brow: -16, browY: -1, lid: 0.2, lidTilt: -8, pupil: { x: 0, y: 2, r: 5.6 }, beak: 'wave', sweat: true },
  confused:  { brow: -12, browY: -4, lid: 0.3, lidTilt:  6, pupil: { x: 2.5, y: -1, r: 5 }, beak: 'closed', question: true },
  playful:   { brow: -6, browY: -3, lid: 0.1,  lidTilt:  0, pupil: { x: 1.5, y: -1, r: 5.4 }, beak: 'open', smiling: true, wink: true },
  thinking:  { brow: -2, browY: -2, lid: 0.26, lidTilt:  4, pupil: { x: -3, y: -2, r: 5 },  beak: 'closed' },
};

type BodyMotion = 'float' | 'bob' | 'shake' | 'tilt' | 'hop' | 'still';

/** حرکتِ بدنه برای هر نوع motion — همان چیزی که هوگو را زنده نشان می‌دهد. */
const BODY_MOTION: Record<BodyMotion, { animate: Record<string, number[]>; transition: Transition }> = {
  float: { animate: { y: [0, -3, 0] },                     transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' } },
  bob:   { animate: { y: [0, -5, 0] },                     transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' } },
  hop:   { animate: { y: [0, -9, 0], scaleY: [1, 0.96, 1] }, transition: { duration: 0.75, repeat: Infinity, ease: 'easeOut' } },
  shake: { animate: { x: [0, -3, 3, -2, 2, 0] },           transition: { duration: 0.42, repeat: Infinity, repeatDelay: 0.9 } },
  tilt:  { animate: { rotate: [0, -5, 0, 5, 0] },          transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' } },
  still: { animate: { y: [0, 1.5, 0] },                    transition: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' } },
};

/** یک چشم: کاسه‌ی سفید، مردمک، پلک، و قابِ عینک روی همه. */
function Eye({ cx, face, closed, gaze }: { cx: number; face: Face; closed: boolean; gaze: Gaze }) {
  const cy = 62;
  const r = 13;
  const shut = closed || (face.wink && cx > 60);
  // ⚠️ نگاه به مردمکِ همان حالت *اضافه* می‌شود، جایش را نمی‌گیرد: «متفکر»
  // عمداً به بالا-چپ نگاه می‌کند و اگر نگاه بازنویسی‌اش کند، آن حالت از بین
  // می‌رود.
  //
  // 🐛 دامنه اولش ۲.۶ واحد بود و «محتاطانه» به نظر می‌رسید — تا وقتی معلوم شد
  // هوگوی شناور ۵۶ پیکسل است: ۲.۶ واحد در بومِ ۱۲۰ واحدی یعنی **۱.۲ پیکسل
  // روی صفحه**، که هیچ‌کس نمی‌بیندش. حالا تا لبه‌ی جایی که مردمک در کاسه جا
  // دارد می‌رود و همان‌جا بریده می‌شود.
  const room = r - face.pupil.r - 1.2;
  const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
  const px = cx + clamp(face.pupil.x + gaze.x * room, room);
  const py = cy + clamp(face.pupil.y + gaze.y * room * 0.7, room * 0.7);

  if (face.smiling && !shut) {
    // چشم خندان: کمانِ رو به بالا به‌جای کاسه — همان چیزی که لبخند را به صورت می‌آورد
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill="#fffdf6" />
        <path
          d={`M ${cx - 8} ${cy + 3} Q ${cx} ${cy - 8} ${cx + 8} ${cy + 3}`}
          fill="none" stroke="#2a1c05" strokeWidth={3.6} strokeLinecap="round"
        />
      </g>
    );
  }

  // چشمِ بسته: یک کمانِ رو به پایین، نه یک ورقِ تمام‌پُر. ورقِ پر در اندازه‌ی
  // کوچک شبیه چشم‌بند می‌شد، نه چشمک.
  if (shut) {
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill="#e8c877" />
        <path
          d={`M ${cx - 8} ${cy - 2} Q ${cx} ${cy + 7} ${cx + 8} ${cy - 2}`}
          fill="none" stroke="#2a1c05" strokeWidth={3.4} strokeLinecap="round"
        />
      </g>
    );
  }

  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#fffdf6" />
      <circle cx={px} cy={py} r={face.pupil.r} fill="#2a1c05" />
      <circle cx={px - face.pupil.r * 0.34} cy={py - face.pupil.r * 0.4} r={face.pupil.r * 0.28} fill="#fffdf6" />

      {/* پلک: یک ورقِ هم‌رنگ بدن که از بالا پایین می‌آید و می‌تواند شیب‌دار باشد */}
      {face.lid > 0 && (
        <g transform={`rotate(${face.lidTilt} ${cx} ${cy})`}>
          <path
            d={`M ${cx - r - 1} ${cy - r - 1} H ${cx + r + 1} V ${cy - r + face.lid * 2 * r} H ${cx - r - 1} Z`}
            fill="#e8c877"
          />
          <path
            d={`M ${cx - r - 1} ${cy - r + face.lid * 2 * r} H ${cx + r + 1}`}
            stroke="#a97b16" strokeWidth={1.4}
          />
        </g>
      )}
    </g>
  );
}

function Beak({ kind }: { kind: Face['beak'] }) {
  switch (kind) {
    case 'open':
      return (
        <g>
          <path d="M 52 76 H 68 L 60 84 Z" fill="#e39a12" />
          <path d="M 53.5 84 Q 60 96 66.5 84 Z" fill="#8c3a2a" />
        </g>
      );
    case 'wide':
      return (
        <g>
          <path d="M 52 75 H 68 L 60 81 Z" fill="#e39a12" />
          <ellipse cx={60} cy={88} rx={8} ry={9} fill="#8c3a2a" />
          <ellipse cx={60} cy={92} rx={4.5} ry={4} fill="#d4636b" />
        </g>
      );
    case 'wave':
      // منقارِ لرزان — همان خطِ موجی که ناراحتی را بی‌نیاز از توضیح می‌کند
      return (
        <g>
          <path d="M 52 76 H 68 L 60 84 Z" fill="#e39a12" />
          <path d="M 52 90 q 4 -4 8 0 q 4 4 8 0" fill="none" stroke="#8c3a2a" strokeWidth={2.6} strokeLinecap="round" />
        </g>
      );
    default:
      return <path d="M 51 75 H 69 L 60 86 Z" fill="#e39a12" />;
  }
}

export const HugoAvatar = memo(function HugoAvatar({
  mood = 'idle',
  size = 96,
  className = '',
  animated = true,
}: {
  mood?: HugoMood;
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  const reduce = useReducedMotion();
  const face = FACES[mood] ?? FACES.idle;
  const spec = MOODS[mood] ?? MOODS.idle;
  const move = animated && !reduce;
  const body = BODY_MOTION[spec.motion];

  // ⚠️ هر دو زیرِ همان شرطِ `move` اند. `animated={false}` جاهایی استفاده
  // می‌شود که هوگو کنارِ یک خطِ متن نشسته و نباید توجه بدزدد؛ پلک زدن آن‌جا
  // دقیقاً همان دزدیدنِ توجه است.
  const blinking = useBlink(move);
  // ⚠️ ref لازم است: بدونِ آن جهتِ نگاه نسبت به مرکزِ پنجره حساب می‌شود، نه
  // نسبت به جایی که خودِ هوگو نشسته — و هوگوی شناور گوشه‌ی صفحه است، نه وسط.
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gaze = useGaze(move, svgRef);

  return (
    <motion.svg
      ref={svgRef}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={`هوگو — ${spec.label}`}
      animate={move ? body.animate : undefined}
      transition={move ? body.transition : undefined}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <linearGradient id="hugo-body" x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#fdf3d9" />
          <stop offset="35%" stopColor="#f6dfa0" />
          <stop offset="70%" stopColor="#e7bd5e" />
          <stop offset="100%" stopColor="#c8922e" />
        </linearGradient>
        <linearGradient id="hugo-ear" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f2d998" />
          <stop offset="100%" stopColor="#c99a3e" />
        </linearGradient>
        <linearGradient id="hugo-wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#dcae52" />
          <stop offset="100%" stopColor="#a97b22" />
        </linearGradient>
        <radialGradient id="hugo-glow" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
        {/* درخشش نرمِ بالا-چپ روی بدنه — همان چیزی که پرِ صاف را به سطحِ براقِ فیگور نزدیک می‌کند */}
        <radialGradient id="hugo-sheen" cx="0.32" cy="0.22" r="0.5">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hugo-hat" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#3d414c" />
          <stop offset="100%" stopColor="#1b1d24" />
        </linearGradient>
        <linearGradient id="hugo-band" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8a6c2e" />
          <stop offset="50%" stopColor="#d4b05a" />
          <stop offset="100%" stopColor="#8a6c2e" />
        </linearGradient>
      </defs>

      <circle cx="60" cy="66" r="56" fill="url(#hugo-glow)" />

      {/* ── گوش‌ها — دسته‌ی پَر به‌جای مثلثِ ساده، مثل کاکل‌های عکسِ مرجع ── */}
      <g fill="url(#hugo-ear)">
        <path d="M 30 52 L 21 23 L 33 34 L 39 18 L 44 38 Z" />
        <path d="M 90 52 L 99 23 L 87 34 L 81 18 L 76 38 Z" />
      </g>

      {/* ── بدنه ── */}
      <ellipse cx="60" cy="74" rx="39" ry="42" fill="url(#hugo-body)" />

      {/* بال‌ها: دو ورقِ تیره‌تر روی لبه‌ی بدنه که به آن عمق می‌دهند */}
      <path d="M 25 66 Q 16 90 28 108 Q 36 92 36 68 Z" fill="url(#hugo-wing)" />
      <path d="M 95 66 Q 104 90 92 108 Q 84 92 84 68 Z" fill="url(#hugo-wing)" />

      {/* درخششِ نرمِ بالا-چپِ سر — عمقِ فیگورِ سه‌بعدی را بدون لمسِ حالت‌ها اضافه می‌کند */}
      <ellipse cx="46" cy="46" rx="27" ry="21" fill="url(#hugo-sheen)" />

      {/* پرهای سینه — دو ردیف پیکانِ طلایی */}
      <g fill="none" stroke="#c8992f" strokeWidth="3" strokeLinecap="round" opacity="0.75">
        <path d="M 48 96 l 6 6 l 6 -6 M 60 96 l 6 6 l 6 -6" />
        <path d="M 42 106 l 6 6 l 6 -6 M 54 106 l 6 6 l 6 -6 M 66 106 l 6 6 l 6 -6" />
      </g>

      {/* ── صورت ──
          ⚠️ کلِ صورت (چشم، عینک، ابرو، منقار) با نگاه کمی جابه‌جا می‌شود، نه
          فقط مردمک. در ۵۶ پیکسل حرکتِ مردمکِ تنها تقریباً دیده نمی‌شود؛ همین
          پارالاکسِ خفیف است که «سر را چرخاند» را می‌رساند. عمداً کسری از
          حرکتِ مردمک است — بیشتر از این، عینک از روی چشم‌ها سُر می‌خورد. */}
      <g transform={`translate(${gaze.x * 2.2} ${gaze.y * 1.4})`}>
        <Eye cx={44} face={face} closed={blinking} gaze={gaze} />
        <Eye cx={76} face={face} closed={blinking} gaze={gaze} />

        {/* عینکِ نشانه‌ی هوگو — روی چشم‌ها، با پلِ وسط */}
        <g fill="none" stroke="#23252d" strokeWidth="5" strokeLinejoin="round">
          <rect x={26} y={47} width={33} height={30} rx={11} />
          <rect x={61} y={47} width={33} height={30} rx={11} />
          <path d="M 59 60 H 61" strokeWidth="4.4" />
          <path d="M 26 57 L 17 53" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 94 57 L 103 53" strokeWidth="3.4" strokeLinecap="round" />
        </g>
        {/* درخششِ شیشه — یک خطِ مورّبِ نور روی هر عدسی، بدون این‌که چشم‌ها را بپوشاند */}
        <g stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2.2" strokeLinecap="round">
          <path d="M 32 54 L 40 49" />
          <path d="M 67 54 L 75 49" />
        </g>

        {/* ابروها — بیشترین سهم را در خواندنِ حالت دارند؛ دو خطِ هم‌مرکز برای حسِ پرپشت */}
        <g strokeLinecap="round">
          <g stroke="#6e4a0c" strokeWidth="5.4">
            <line x1={32} y1={41 + face.browY} x2={53} y2={41 + face.browY}
                  transform={`rotate(${face.brow} 43 ${41 + face.browY})`} />
            <line x1={67} y1={41 + face.browY} x2={88} y2={41 + face.browY}
                  transform={`rotate(${-face.brow} 77 ${41 + face.browY})`} />
          </g>
          <g stroke="#a97b1e" strokeWidth="2.2" opacity="0.85">
            <line x1={33} y1={39.5 + face.browY} x2={51} y2={39.5 + face.browY}
                  transform={`rotate(${face.brow} 43 ${41 + face.browY})`} />
            <line x1={69} y1={39.5 + face.browY} x2={87} y2={39.5 + face.browY}
                  transform={`rotate(${-face.brow} 77 ${41 + face.browY})`} />
          </g>
        </g>

        <Beak kind={face.beak} />
      </g>

      {/* ── کلاه شاپو ──
          کمی کج نشسته، مثل تصویر مرجع. کلِ کلاه در یک گروه چرخانده می‌شود تا
          لبه و تاج و نوار با هم بمانند و به هم نریزند. */}
      <g transform="rotate(-5 60 40)">
        {/* تاج */}
        <path d="M 40 40 L 42 12 Q 60 7 78 12 L 80 40 Z" fill="url(#hugo-hat)" />
        {/* سایه‌ی سمت راستِ تاج — بدون آن، کلاه یک مستطیلِ تخت است */}
        <path d="M 66 10 L 68 40 L 80 40 L 78 12 Z" fill="#14161b" opacity="0.85" />
        {/* بالای تاج */}
        <ellipse cx="60" cy="12" rx="18" ry="5" fill="#474c58" />
        {/* نوار — طلایی، مثل نوارِ عکسِ مرجع */}
        <path d="M 40 30 Q 60 36 80 30 L 80 38 Q 60 44 40 38 Z" fill="url(#hugo-band)" />
        {/* لبه */}
        <ellipse cx="60" cy="40" rx="32" ry="7.5" fill="#1c1e24" />
        <ellipse cx="60" cy="38.5" rx="32" ry="7.5" fill="#2c3038" />
        {/* پر — داخل قاب می‌ماند تا در اندازه‌های کوچک بریده نشود */}
        <path d="M 76 28 Q 88 20 90 8" fill="none" stroke="#8a6c31" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 90 8 q 4 4 -1 7" fill="none" stroke="#d4af57" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* ── نشانه‌های حالت ── */}
      {face.sweat && (
        <motion.path
          d="M 100 52 q 5 8 0 11 q -5 -3 0 -11 Z"
          fill="#7dd3fc"
          animate={move ? { y: [0, 4, 0], opacity: [0.9, 0.5, 0.9] } : undefined}
          transition={move ? { duration: 1.6, repeat: Infinity } : undefined}
        />
      )}
      {face.question && (
        <motion.text
          x="99" y="34" fontSize="26" fontWeight="900" fill="#fbbf24"
          animate={move ? { y: [0, -4, 0], rotate: [0, 8, 0] } : undefined}
          transition={move ? { duration: 2, repeat: Infinity, ease: 'easeInOut' } : undefined}
        >
          ؟
        </motion.text>
      )}
      {face.steam && (
        <motion.g
          stroke="#f87171" strokeWidth="3" strokeLinecap="round" fill="none"
          animate={move ? { opacity: [0.4, 1, 0.4] } : undefined}
          transition={move ? { duration: 0.9, repeat: Infinity } : undefined}
        >
          <path d="M 101 40 q 6 -6 2 -12" />
          <path d="M 109 46 q 7 -5 4 -12" />
        </motion.g>
      )}
    </motion.svg>
  );
});
