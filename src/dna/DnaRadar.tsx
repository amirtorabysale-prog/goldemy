/**
 * Goldemy — نمودار رادار سنجه‌های رفتاری
 *
 * پنج تا هفت سنجه روی یک چندضلعی. تفسیر انسانی هر سنجه از سرور می‌آید
 * (server/services/dnaInsights.js).
 */

import type { DnaMetricInsight } from '../types';

/**
 * ⚠️ متریک‌های رفتاری سبز و قرمز نمی‌گیرند. این چهار محور می‌گویند چطور
 * معامله می‌کنی، نه بازار به کدام سمت رفته — و همان تفکیک، کل حرفِ صفحه‌ی
 * DNA است. مقیاس: برند برای «خوب»، نارنجی برای «نیاز به توجه» و «بد»، و
 * خاکستری برای وقتی داده کافی نیست.
 *
 * warn و bad هر دو نارنجی‌اند ولی هم‌شکل نیستند: طولِ خودِ نوار و برچسبِ
 * کنارش شدت را می‌رسانند.
 */
export const TONE_COLORS: Record<string, { text: string; bar: string; ring: string }> = {
  good:    { text: 'text-brand', bar: 'bg-brand', ring: 'border-brand/30' },
  warn:    { text: 'text-alert', bar: 'bg-alert/70', ring: 'border-alert/25' },
  bad:     { text: 'text-alert', bar: 'bg-alert', ring: 'border-alert/40' },
  neutral: { text: 'text-muted', bar: 'bg-line', ring: 'border-line' },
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
          fill="none" className="stroke-line-loud" strokeOpacity="0.65" strokeWidth="1"
        />
      ))}
      {metrics.map((_, i) => {
        const [x, y] = pointAt(i, 1);
        return <line key={i} x1={center} y1={center} x2={x} y2={y} className="stroke-line-loud" strokeOpacity="0.65" strokeWidth="1" />;
      })}

      {/* وقتی حتی یک محور داده ندارد، چندضلعی رسم نمی‌کنیم؛ نقطه‌ی مرکز نباید
          به اشتباه «امتیاز صفر» دیده شود. کارت‌های عددی پایین، داده‌های آماده را
          جداگانه و صادقانه نشان می‌دهند. */}
      {allReady && <polygon points={polygon} className="fill-ai/30 stroke-ai-text" strokeWidth="2.5" strokeLinejoin="round" />}
      {metrics.map((m, i) => {
        if (!m.ready) return null;
        const [x, y] = pointAt(i, ratioOf(m));
        return <circle key={m.key} cx={x} cy={y} r="4" className="fill-ai-text" />;
      })}

      {metrics.map((m, i) => {
        const [x, y] = pointAt(i, 1.32);
        return (
          <text key={m.key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className={m.ready ? "fill-ink-2" : "fill-muted"} fontSize="11" fontWeight="700">
            <tspan x={x}>{m.short || m.title}</tspan>
            <tspan x={x} dy="14" className={m.ready ? "fill-ai-text" : "fill-muted"} fontSize="10">{m.ready ? m.display : 'داده ناکافی'}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
