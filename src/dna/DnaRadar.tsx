/**
 * Goldemy — نمودار رادار سنجه‌های رفتاری
 *
 * پنج تا هفت سنجه روی یک چندضلعی. تفسیر انسانی هر سنجه از سرور می‌آید
 * (server/services/dnaInsights.js).
 */

import type { DnaMetricInsight } from '../types';

export const TONE_COLORS: Record<string, { text: string; bar: string; ring: string }> = {
  good:    { text: 'text-emerald-400', bar: 'bg-emerald-500', ring: 'border-emerald-500/30' },
  warn:    { text: 'text-amber-400',   bar: 'bg-amber-500',   ring: 'border-amber-500/30' },
  bad:     { text: 'text-red-400',     bar: 'bg-red-500',     ring: 'border-red-500/30' },
  neutral: { text: 'text-gray-400',    bar: 'bg-gray-600',    ring: 'border-[#2a2e39]' },
};

/**
 * نمودار رادار چهار متریک رفتاری — یک نگاه واحد به کل پروفایل، به‌جای چهار نوار جدا.
 * ریسک می‌تواند بالای ۱۰۰٪ باشد، پس برای رسم کراندار می‌شود (عدد واقعی جدا نمایش داده می‌شود).
 */
export function DnaRadar({ metrics }: { metrics: DnaMetricInsight[] }) {
  const size = 310;
  const center = size / 2;
  const maxRadius = 98;
  const rings = [0.25, 0.5, 0.75, 1];

  const pointAt = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / metrics.length - Math.PI / 2;
    return [center + Math.cos(angle) * maxRadius * ratio, center + Math.sin(angle) * maxRadius * ratio];
  };

  // متریکی که به حد نصاب نرسیده عددش جانشین است — رسمش، یک اندازه‌گیریِ ناموجود را واقعی جلوه می‌دهد.
  const ratioOf = (m: DnaMetricInsight) => (m.ready ? Math.min(Math.max(m.value, 0), 100) / 100 : 0);
  const allReady = metrics.every((m) => m.ready);
  const polygon = metrics.map((m, i) => pointAt(i, ratioOf(m)).join(',')).join(' ');

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[320px] mx-auto" role="img" aria-label="نمودار رادار پروفایل رفتاری">
      {rings.map((r) => (
        <polygon
          key={r}
          points={metrics.map((_, i) => pointAt(i, r).join(',')).join(' ')}
          fill="none" stroke="#4b5563" strokeOpacity="0.65" strokeWidth="1"
        />
      ))}
      {metrics.map((_, i) => {
        const [x, y] = pointAt(i, 1);
        return <line key={i} x1={center} y1={center} x2={x} y2={y} stroke="#4b5563" strokeOpacity="0.65" strokeWidth="1" />;
      })}

      {/* وقتی حتی یک محور داده ندارد، چندضلعی رسم نمی‌کنیم؛ نقطه‌ی مرکز نباید
          به اشتباه «امتیاز صفر» دیده شود. کارت‌های عددی پایین، داده‌های آماده را
          جداگانه و صادقانه نشان می‌دهند. */}
      {allReady && <polygon points={polygon} fill="rgba(168,85,247,0.30)" stroke="#c084fc" strokeWidth="2.5" strokeLinejoin="round" />}
      {metrics.map((m, i) => {
        if (!m.ready) return null;
        const [x, y] = pointAt(i, ratioOf(m));
        return <circle key={m.key} cx={x} cy={y} r="4" fill="#c084fc" />;
      })}

      {metrics.map((m, i) => {
        const [x, y] = pointAt(i, 1.32);
        return (
          <text key={m.key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fill={m.ready ? '#e5e7eb' : '#9ca3af'} fontSize="11" fontWeight="700">
            <tspan x={x}>{m.short || m.title}</tspan>
            <tspan x={x} dy="14" fill={m.ready ? '#c084fc' : '#9ca3af'} fontSize="10">{m.ready ? m.display : 'داده ناکافی'}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
