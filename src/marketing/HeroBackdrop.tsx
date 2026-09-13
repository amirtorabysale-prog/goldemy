/**
 * Goldemy — پس‌زمینه‌ی متحرکِ بخشِ اولِ صفحه‌ی فرود
 *
 * سایه‌ی کم‌رنگی از کندل‌ها و خطوطِ شبکه که آرام از یک سو به سوی دیگر
 * می‌لغزند — همان حسِ «بازار زیرِ این صفحه در جریان است» که صفحه‌ی اولِ
 * صرافی‌های بزرگ دارد، بدونِ اینکه با متن رقابت کند.
 *
 * ⚠️ **تک‌رنگ، عمداً.** سبز و قرمز یعنی جهتِ واقعیِ قیمت (CLAUDE.md)؛ کندلِ
 * تزئینیِ سبز روی صفحه‌ی فرود یعنی ادعای یک روندِ صعودی که وجود ندارد. و طلایی
 * هم نه — کندلِ طلایی با برند اشتباه گرفته می‌شود.
 *
 * ⚠️ یک SVG ِ ثابت با حرکتِ CSS؛ هیچ JS در هر فریم. داده ساختگی و قطعی است (با
 * seed)، تا هر بار همان شکل باشد و SSR/هیدریشن پرش نداشته باشد.
 * reduced-motion: ثابت.
 */

const W = 1200;
const H = 420;
const N = 48;

const CANDLES = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  let y = H * 0.62;
  const out: { x: number; o: number; c: number; h: number; l: number }[] = [];
  for (let i = 0; i < N; i++) {
    const drift = (rnd() - 0.46) * 34;
    const o = y;
    const c = Math.max(60, Math.min(H - 60, y - drift));
    const h = Math.min(o, c) - rnd() * 22;
    const l = Math.max(o, c) + rnd() * 22;
    out.push({ x: (i + 0.5) * (W / N), o, c, h, l });
    y = c;
  }
  return out;
})();

function Layer() {
  const w = (W / N) * 0.46;
  return (
    <g>
      {CANDLES.map((k, i) => (
        <g key={i}>
          <line x1={k.x} x2={k.x} y1={k.h} y2={k.l} stroke="currentColor" strokeWidth={1.2} />
          <rect x={k.x - w / 2} y={Math.min(k.o, k.c)} width={w} height={Math.max(2, Math.abs(k.o - k.c))} fill={k.c < k.o ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.2} rx={1} />
        </g>
      ))}
    </g>
  );
}

export function HeroBackdrop() {
  return (
    <div className="hero-backdrop pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg className="hero-backdrop-grid absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <defs>
          <pattern id="hero-grid" width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M56 0H0V56" fill="none" stroke="currentColor" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-grid)" />
      </svg>
      {/* دو لایه‌ی پشتِ‌سرِهم برای حلقه‌ی بی‌درز */}
      <div className="hero-backdrop-candles absolute inset-y-0 flex">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-full shrink-0" style={{ aspectRatio: `${W} / ${H}` }}><Layer /></svg>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-full shrink-0" style={{ aspectRatio: `${W} / ${H}` }}><Layer /></svg>
      </div>
    </div>
  );
}
