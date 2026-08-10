/**
 * آواتارهای انتخابی — SVG درون‌خطی، نه فایل تصویری.
 *
 * سه دلیل: سیاست امنیتی صفحه بارگذاری از دامنه‌ی بیرونی را می‌بندد، حجم اضافه‌ای
 * به صفحه تحمیل نمی‌کنند، و در هر اندازه‌ای — از ۲۸ پیکسلِ هدر تا ۶۴ پیکسلِ
 * پروفایل — تیز می‌مانند.
 *
 * فهرست و شرط باز شدنشان در server/services/avatars.js است؛ اینجا فقط ظاهرشان.
 * شناسه‌ها باید بین این دو یکی بمانند.
 */

type Palette = { from: string; to: string; ink: string };

const PALETTES: Record<string, Palette> = {
  ingot:   { from: '#fbbf24', to: '#b45309', ink: '#3b2408' },
  coin:    { from: '#fcd34d', to: '#d97706', ink: '#432a06' },
  candle:  { from: '#34d399', to: '#047857', ink: '#03251a' },
  chart:   { from: '#60a5fa', to: '#1d4ed8', ink: '#0a1b3d' },
  scales:  { from: '#a5b4fc', to: '#4338ca', ink: '#151046' },
  shield:  { from: '#5eead4', to: '#0f766e', ink: '#032220' },
  target:  { from: '#fca5a5', to: '#b91c1c', ink: '#3d0808' },
  owl:     { from: '#c4b5fd', to: '#6d28d9', ink: '#1e0b3d' },
  bull:    { from: '#6ee7b7', to: '#065f46', ink: '#02231a' },
  bear:    { from: '#fda4af', to: '#9f1239', ink: '#3d0413' },
  diamond: { from: '#67e8f9', to: '#0e7490', ink: '#032630' },
  crown:   { from: '#fde68a', to: '#a16207', ink: '#3b2c05' },
};

/** فقط شکلِ داخل دایره. مختصات در فضای ۱۰۰×۱۰۰ با مرکز (۵۰،۵۰). */
function Glyph({ id, ink }: { id: string; ink: string }) {
  const solid = { fill: ink };
  const stroke = { fill: 'none', stroke: ink, strokeWidth: 7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

  switch (id) {
    case 'ingot': // شمش: ذوزنقه با یک نوار روشن
      return (
        <>
          <path d="M30 62 L36 40 L64 40 L70 62 Z" {...solid} />
          <path d="M38 47 H62" stroke={ink} strokeWidth="4" opacity="0.35" strokeLinecap="round" />
        </>
      );

    case 'coin': // سکه: حلقه با هلال داخلی
      return (
        <>
          <circle cx="50" cy="50" r="20" {...stroke} strokeWidth="6" />
          <circle cx="50" cy="50" r="9" {...solid} />
        </>
      );

    case 'candle': // کندل صعودی با فتیله
      return (
        <>
          <path d="M50 26 V74" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <rect x="41" y="37" width="18" height="27" rx="4" {...solid} />
        </>
      );

    case 'chart': // خط شکسته‌ی صعودی
      return (
        <>
          <path d="M28 64 L42 50 L54 58 L72 34" {...stroke} />
          <circle cx="72" cy="34" r="6" {...solid} />
        </>
      );

    case 'scales': // ترازو: تیر افقی و دو کفه
      return (
        <>
          <path d="M50 30 V66 M32 34 H68" {...stroke} strokeWidth="6" />
          <path d="M24 36 L32 52 H16 Z" {...solid} />
          <path d="M68 36 L76 52 H60 Z" {...solid} />
          <path d="M38 68 H62" {...stroke} strokeWidth="6" />
        </>
      );

    case 'shield': // سپر
      return <path d="M50 26 L72 34 V52 C72 64 62 72 50 76 C38 72 28 64 28 52 V34 Z" {...solid} />;

    case 'target': // هدف با مرکز پر
      return (
        <>
          <circle cx="50" cy="50" r="22" {...stroke} strokeWidth="6" />
          <circle cx="50" cy="50" r="12" {...stroke} strokeWidth="6" />
          <circle cx="50" cy="50" r="4" {...solid} />
        </>
      );

    case 'owl': // جغد: دو چشم درشت و گوش‌های تیز
      return (
        <>
          <path d="M30 34 L36 22 L44 32 M70 34 L64 22 L56 32" {...stroke} strokeWidth="6" />
          <circle cx="40" cy="47" r="11" {...solid} />
          <circle cx="60" cy="47" r="11" {...solid} />
          <path d="M50 58 L45 66 H55 Z" {...solid} />
        </>
      );

    case 'bull': // گاو: شاخ‌های رو به بالا
      return (
        <>
          <path d="M26 34 C24 50 34 56 40 56 M74 34 C76 50 66 56 60 56" {...stroke} strokeWidth="7" />
          <path d="M38 52 H62 V64 C62 72 56 78 50 78 C44 78 38 72 38 64 Z" {...solid} />
        </>
      );

    case 'bear': // خرس: گوش‌های گرد
      return (
        <>
          <circle cx="32" cy="34" r="10" {...solid} />
          <circle cx="68" cy="34" r="10" {...solid} />
          <path d="M32 52 H68 V62 C68 72 60 78 50 78 C40 78 32 72 32 62 Z" {...solid} />
        </>
      );

    case 'diamond': // الماس
      return (
        <>
          <path d="M50 24 L74 46 L50 78 L26 46 Z" {...solid} />
          <path d="M26 46 H74" stroke={ink} strokeWidth="3" opacity="0.3" />
        </>
      );

    case 'crown': // تاج
      return (
        <>
          <path d="M26 62 L26 36 L38 48 L50 30 L62 48 L74 36 L74 62 Z" {...solid} />
          <path d="M28 70 H72" stroke={ink} strokeWidth="7" strokeLinecap="round" />
        </>
      );

    default:
      return <circle cx="50" cy="50" r="18" {...solid} />;
  }
}

export function Avatar({ id, size = 40, className = '' }: { id?: string | null; size?: number; className?: string }) {
  const key = id && PALETTES[id] ? id : 'ingot';
  const palette = PALETTES[key];
  // شناسه‌ی گرادیان باید در هر نمونه یکتا باشد، وگرنه چند آواتار در یک صفحه
  // همگی رنگِ اولی را می‌گیرند.
  const gradientId = `av-${key}`;

  return (
    <svg
      viewBox="0 0 100 100" width={size} height={size} className={className}
      role="img" aria-label="آواتار"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.from} />
          <stop offset="100%" stopColor={palette.to} />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill={`url(#${gradientId})`} />
      <Glyph id={key} ink={palette.ink} />
    </svg>
  );
}
