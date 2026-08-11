/**
 * آواتارهای انتخابی — یک «گروه شخصیت» از بازار طلا.
 *
 * نسخه‌ی اول یک نماد تخت روی دایره‌ی رنگی بود و به‌درستی ساده و بی‌روح به نظر
 * می‌رسید. حالا هرکدام یک شخصیت‌اند با چهره و حالت: شمش و سکه و کندل چشم دارند،
 * حیوان‌های بازار (گاو، خرس، جغد، روباه) واقعاً حیوان‌اند، و هر آواتار پس‌زمینه‌ی
 * خودش را دارد — نه یک قالب تکراری با رنگ عوض‌شده.
 *
 * همه SVG درون‌خطی‌اند: سیاست امنیتی صفحه بارگذاری تصویر از دامنه‌ی بیرونی را
 * می‌بندد، حجم اضافه‌ای به صفحه تحمیل نمی‌کنند، و از ۲۸ پیکسلِ هدر تا ۶۴ پیکسلِ
 * پروفایل تیز می‌مانند.
 *
 * ⚠️ شناسه‌ها باید با server/services/avatars.js یکی بمانند — آنجا تصمیم گرفته
 * می‌شود هر آواتار در چه سطحی باز شود.
 */

type Palette = {
  /** پس‌زمینه‌ی دایره */
  bg: [string, string];
  /** بدنه‌ی شخصیت: روشن، اصلی، تیره */
  body: [string, string, string];
  /** رنگ خطوط و مردمک */
  ink: string;
};

const PALETTES: Record<string, Palette> = {
  ingot:   { bg: ['#3b2f14', '#171208'], body: ['#fde68a', '#f5b529', '#b57d10'], ink: '#3b2408' },
  coin:    { bg: ['#3d3116', '#191307'], body: ['#fef3c7', '#fbbf24', '#b45309'], ink: '#432a06' },
  candle:  { bg: ['#0f3428', '#07180f'], body: ['#6ee7b7', '#10b981', '#047857'], ink: '#03251a' },
  chart:   { bg: ['#12294d', '#080f1f'], body: ['#93c5fd', '#3b82f6', '#1d4ed8'], ink: '#0a1b3d' },
  scales:  { bg: ['#241f4d', '#0e0b1f'], body: ['#c7d2fe', '#818cf8', '#4338ca'], ink: '#151046' },
  shield:  { bg: ['#0d3330', '#061715'], body: ['#99f6e4', '#2dd4bf', '#0f766e'], ink: '#032220' },
  target:  { bg: ['#3d1414', '#1a0808'], body: ['#fecaca', '#f87171', '#b91c1c'], ink: '#3d0808' },
  owl:     { bg: ['#2a1c4a', '#120a24'], body: ['#ddd6fe', '#a78bfa', '#6d28d9'], ink: '#1e0b3d' },
  bull:    { bg: ['#0d3323', '#05170f'], body: ['#a7f3d0', '#34d399', '#047857'], ink: '#02231a' },
  bear:    { bg: ['#3d1220', '#1a0710'], body: ['#fecdd3', '#fb7185', '#9f1239'], ink: '#3d0413' },
  diamond: { bg: ['#0c3038', '#05171b'], body: ['#a5f3fc', '#22d3ee', '#0e7490'], ink: '#032630' },
  crown:   { bg: ['#3d3009', '#1a1404'], body: ['#fef08a', '#facc15', '#a16207'], ink: '#3b2c05' },
};

/** چشم‌های شخصیت — سفیدی و مردمک و یک برقِ کوچک. */
function Eyes({ cx1, cx2, cy, r = 6, ink }: { cx1: number; cx2: number; cy: number; r?: number; ink: string }) {
  return (
    <>
      {[cx1, cx2].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r={r} fill="#fffdf6" />
          <circle cx={cx + r * 0.16} cy={cy + r * 0.16} r={r * 0.5} fill={ink} />
          <circle cx={cx - r * 0.24} cy={cy - r * 0.3} r={r * 0.2} fill="#fffdf6" />
        </g>
      ))}
    </>
  );
}

/** لبخندِ کوچک. */
function Smile({ cx, cy, w = 10, ink }: { cx: number; cy: number; w?: number; ink: string }) {
  return (
    <path
      d={`M ${cx - w / 2} ${cy} Q ${cx} ${cy + w * 0.55} ${cx + w / 2} ${cy}`}
      fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round"
    />
  );
}

function Character({ id, p }: { id: string; p: Palette }) {
  const [light, main, dark] = p.body;
  const ink = p.ink;

  switch (id) {
    // ── شمش: یک شمش خوش‌خنده با سطح بالاییِ روشن‌تر ──
    case 'ingot':
      return (
        <>
          <path d="M 22 72 L 31 46 L 69 46 L 78 72 Z" fill={main} />
          <path d="M 31 46 L 69 46 L 65 37 L 35 37 Z" fill={light} />
          <path d="M 22 72 L 31 46 L 35 46 L 27 72 Z" fill={dark} opacity="0.5" />
          <Eyes cx1={41} cx2={59} cy={58} r={5.5} ink={ink} />
          <Smile cx={50} cy={66} w={11} ink={ink} />
        </>
      );

    // ── سکه: رینگ برجسته با نقشِ «G» و چهره ──
    case 'coin':
      return (
        <>
          <circle cx={50} cy={52} r={27} fill={dark} />
          <circle cx={50} cy={49} r={27} fill={main} />
          <circle cx={50} cy={49} r={21} fill={light} opacity="0.45" />
          <circle cx={50} cy={49} r={21} fill="none" stroke={dark} strokeWidth={1.6} opacity="0.6" />
          <Eyes cx1={42} cx2={58} cy={46} r={5} ink={ink} />
          <Smile cx={50} cy={57} w={12} ink={ink} />
          {/* برقِ سطح سکه */}
          <path d="M 33 36 Q 40 28 52 27" fill="none" stroke="#fffdf6" strokeWidth={3} strokeLinecap="round" opacity="0.55" />
        </>
      );

    // ── کندل صعودی: بدنه با فتیله، و دو دست بالا ──
    case 'candle':
      return (
        <>
          <path d="M 50 18 V 30 M 50 70 V 84" stroke={dark} strokeWidth={4.5} strokeLinecap="round" />
          <rect x={34} y={30} width={32} height={40} rx={7} fill={main} />
          <rect x={34} y={30} width={12} height={40} rx={6} fill={light} opacity="0.55" />
          <Eyes cx1={43} cx2={57} cy={45} r={5.5} ink={ink} />
          <Smile cx={50} cy={56} w={12} ink={ink} />
          {/* دست‌های بالا رفته — کندلِ سبزِ خوشحال */}
          <path d="M 32 40 L 22 30 M 68 40 L 78 30" stroke={main} strokeWidth={5} strokeLinecap="round" />
        </>
      );

    // ── نمودار: خط صعودی که سرش یک شخصیت است ──
    case 'chart':
      return (
        <>
          <path d="M 20 72 L 36 58 L 48 65 L 70 38" fill="none" stroke={dark} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
          <path d="M 20 70 L 36 56 L 48 63 L 70 36" fill="none" stroke={main} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 58 32 L 76 30 L 74 48 Z" fill={light} />
          <circle cx={36} cy={56} r={4} fill={light} />
          <circle cx={48} cy={63} r={4} fill={light} />
          <Eyes cx1={66} cx2={75} cy={37} r={3.6} ink={ink} />
        </>
      );

    // ── ترازو: تیر و دو کفه‌ی آویزان، و خودِ ترازو یک شخصیت ──
    case 'scales':
      return (
        <>
          <path d="M 18 34 H 82" stroke={main} strokeWidth={5} strokeLinecap="round" />
          <path d="M 22 34 V 44 M 78 34 V 44" stroke={dark} strokeWidth={2.4} />
          <path d="M 10 44 H 34 L 28 58 H 16 Z" fill={light} />
          <path d="M 66 44 H 90 L 84 58 H 72 Z" fill={light} />
          <path d="M 50 34 V 40" stroke={dark} strokeWidth={3} strokeLinecap="round" />
          <circle cx={50} cy={58} r={19} fill={main} />
          <circle cx={50} cy={58} r={19} fill={light} opacity="0.25" />
          <Eyes cx1={43} cx2={57} cy={55} r={4.8} ink={ink} />
          <Smile cx={50} cy={66} w={10} ink={ink} />
        </>
      );

    // ── سپر: نگهبانِ ریسک ──
    case 'shield':
      return (
        <>
          <path d="M 50 20 L 76 30 V 52 C 76 68 64 78 50 84 C 36 78 24 68 24 52 V 30 Z" fill={dark} />
          <path d="M 50 24 L 72 32 V 52 C 72 65 62 74 50 79 C 38 74 28 65 28 52 V 32 Z" fill={main} />
          <path d="M 50 24 L 50 79 C 38 74 28 65 28 52 V 32 Z" fill={light} opacity="0.35" />
          <Eyes cx1={42} cx2={58} cy={48} r={5.5} ink={ink} />
          <Smile cx={50} cy={60} w={11} ink={ink} />
        </>
      );

    // ── هدف: حلقه‌ها با تیری که وسطش نشسته ──
    case 'target':
      return (
        <>
          <circle cx={46} cy={54} r={27} fill={light} />
          <circle cx={46} cy={54} r={20} fill={main} />
          <circle cx={46} cy={54} r={12} fill={light} />
          <circle cx={46} cy={54} r={5.5} fill={dark} />
          {/* تیر: میله از مرکز تا بیرون، با پرِ چسبیده به انتهایش */}
          <path d="M 46 54 L 84 20" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
          <path d="M 84 20 L 72 22 L 74 32 Z" fill="#fffdf6" opacity="0.9" />
          <path d="M 84 20 L 78 21 L 79 27 Z" fill={dark} opacity="0.8" />
        </>
      );

    // ── جغد: چشم‌های درشت، منقار، گوش‌های تیز ──
    case 'owl':
      return (
        <>
          <path d="M 28 34 L 34 20 L 44 32 M 72 34 L 66 20 L 56 32" fill={main} />
          <ellipse cx={50} cy={54} rx={26} ry={28} fill={main} />
          <ellipse cx={50} cy={58} rx={17} ry={20} fill={light} opacity="0.4" />
          <circle cx={40} cy={47} r={11} fill="#fffdf6" />
          <circle cx={60} cy={47} r={11} fill="#fffdf6" />
          <circle cx={41} cy={48} r={5.5} fill={ink} />
          <circle cx={59} cy={48} r={5.5} fill={ink} />
          <circle cx={39} cy={45.5} r={2} fill="#fffdf6" />
          <circle cx={57} cy={45.5} r={2} fill="#fffdf6" />
          <path d="M 50 57 L 45 64 H 55 Z" fill={dark} />
          <path d="M 26 60 Q 22 72 32 78" fill="none" stroke={dark} strokeWidth={3.5} strokeLinecap="round" />
          <path d="M 74 60 Q 78 72 68 78" fill="none" stroke={dark} strokeWidth={3.5} strokeLinecap="round" />
        </>
      );

    // ── گاو: شاخ‌ها از دو گوشه‌ی بالای سر بیرون می‌زنند، نه اینکه روی سر بیفتند ──
    case 'bull':
      return (
        <>
          <path d="M 34 48 C 24 45 17 37 18 26" fill="none" stroke={light} strokeWidth={7} strokeLinecap="round" />
          <path d="M 66 48 C 76 45 83 37 82 26" fill="none" stroke={light} strokeWidth={7} strokeLinecap="round" />
          <path d="M 31 46 H 69 V 62 C 69 75 61 83 50 83 C 39 83 31 75 31 62 Z" fill={main} />
          <path d="M 31 46 H 69 V 53 H 31 Z" fill={dark} opacity="0.3" />
          <ellipse cx={50} cy={71} rx={13} ry={9.5} fill={light} />
          <circle cx={45} cy={70} r={2.3} fill={ink} />
          <circle cx={55} cy={70} r={2.3} fill={ink} />
          <Eyes cx1={41} cx2={59} cy={58} r={5} ink={ink} />
        </>
      );

    // ── خرس: گوش‌های گرد و پوزه ──
    case 'bear':
      return (
        <>
          <circle cx={30} cy={32} r={12} fill={main} />
          <circle cx={70} cy={32} r={12} fill={main} />
          <circle cx={30} cy={32} r={6} fill={dark} opacity="0.5" />
          <circle cx={70} cy={32} r={6} fill={dark} opacity="0.5" />
          <ellipse cx={50} cy={56} rx={27} ry={25} fill={main} />
          <ellipse cx={50} cy={66} rx={15} ry={12} fill={light} />
          <path d="M 50 60 L 45 65 H 55 Z" fill={ink} />
          <path d="M 50 65 V 70" stroke={ink} strokeWidth={2} strokeLinecap="round" />
          <Eyes cx1={40} cx2={60} cy={50} r={5} ink={ink} />
        </>
      );

    // ── الماس: وجه‌های تراش‌خورده و برق ──
    case 'diamond':
      return (
        <>
          <path d="M 50 20 L 80 44 L 50 84 L 20 44 Z" fill={main} />
          <path d="M 50 20 L 80 44 L 50 44 Z" fill={light} />
          <path d="M 50 20 L 20 44 L 50 44 Z" fill={light} opacity="0.55" />
          <path d="M 20 44 L 50 44 L 50 84 Z" fill={dark} opacity="0.35" />
          <Eyes cx1={42} cx2={58} cy={54} r={5} ink={ink} />
          <Smile cx={50} cy={64} w={10} ink={ink} />
          <path d="M 30 30 L 36 24" stroke="#fffdf6" strokeWidth={3} strokeLinecap="round" opacity="0.8" />
        </>
      );

    // ── تاج: شخصیتِ سطح آخر، با نگین ──
    case 'crown':
      return (
        <>
          <ellipse cx={50} cy={62} rx={24} ry={22} fill={main} />
          <path d="M 24 40 L 24 18 L 37 30 L 50 14 L 63 30 L 76 18 L 76 40 Z" fill={light} />
          <path d="M 24 40 H 76 V 46 H 24 Z" fill={dark} />
          <circle cx={37} cy={26} r={3.2} fill="#fff" opacity="0.9" />
          <circle cx={50} cy={22} r={3.6} fill="#fff" opacity="0.9" />
          <circle cx={63} cy={26} r={3.2} fill="#fff" opacity="0.9" />
          <Eyes cx1={42} cx2={58} cy={60} r={5} ink={ink} />
          <Smile cx={50} cy={71} w={11} ink={ink} />
        </>
      );

    default:
      return <circle cx={50} cy={50} r={20} fill={main} />;
  }
}

export function Avatar({ id, size = 40, className = '' }: { id?: string | null; size?: number; className?: string }) {
  const key = id && PALETTES[id] ? id : 'ingot';
  const p = PALETTES[key];
  // شناسه‌ها بر اساس نوع آواتارند نه هر نمونه: دو آواتارِ هم‌نوع در یک صفحه
  // گرادیانِ یکسان دارند، پس اشتراکشان مشکلی نمی‌سازد.
  const bgId = `av-bg-${key}`;
  const glowId = `av-glow-${key}`;
  const clipId = `av-clip-${key}`;

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label="آواتار">
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={p.bg[0]} />
          <stop offset="100%" stopColor={p.bg[1]} />
        </linearGradient>
        <radialGradient id={glowId} cx="0.5" cy="0.32" r="0.62">
          <stop offset="0%" stopColor={p.body[1]} stopOpacity="0.34" />
          <stop offset="100%" stopColor={p.body[1]} stopOpacity="0" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <circle cx="50" cy="50" r="50" fill={`url(#${bgId})`} />
        {/* هاله‌ی رنگیِ پشتِ شخصیت — عمق می‌دهد بدون اینکه شلوغ کند */}
        <circle cx="50" cy="50" r="50" fill={`url(#${glowId})`} />
        <Character id={key} p={p} />
      </g>

      {/* حلقه‌ی نازکِ داخلی، تا لبه روی هر پس‌زمینه‌ای تعریف‌شده بماند */}
      <circle cx="50" cy="50" r="49" fill="none" stroke={p.body[1]} strokeWidth="1.6" opacity="0.35" />
    </svg>
  );
}
