import { useEffect, useMemo, useRef, useState } from 'react';

export type DemoCandle = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
};

export type DemoChartTool = 'cursor' | 'trend' | 'level';
type Point = { x: number; y: number };
type Drawing = { type: 'trend'; a: Point; b: Point } | { type: 'level'; y: number };

const WIDTH = 940;
const HEIGHT = 430;
const PAD = { top: 28, right: 76, bottom: 42, left: 22 };

export const DEMO_CANDLES: DemoCandle[] = [
  { time: '09:00', open: 2342, high: 2348, low: 2338, close: 2346 },
  { time: '09:05', open: 2346, high: 2350, low: 2342, close: 2344 },
  { time: '09:10', open: 2344, high: 2352, low: 2343, close: 2350 },
  { time: '09:15', open: 2350, high: 2354, low: 2347, close: 2352 },
  { time: '09:20', open: 2352, high: 2355, low: 2345, close: 2348 },
  { time: '09:25', open: 2348, high: 2351, low: 2341, close: 2344 },
  { time: '09:30', open: 2344, high: 2349, low: 2340, close: 2347 },
  { time: '09:35', open: 2347, high: 2355, low: 2345, close: 2353 },
  { time: '09:40', open: 2353, high: 2359, low: 2350, close: 2357 },
  { time: '09:45', open: 2357, high: 2361, low: 2352, close: 2355 },
  { time: '09:50', open: 2355, high: 2363, low: 2354, close: 2361 },
  { time: '09:55', open: 2361, high: 2366, low: 2358, close: 2364 },
  { time: '10:00', open: 2364, high: 2369, low: 2360, close: 2362 },
  { time: '10:05', open: 2362, high: 2368, low: 2359, close: 2366 },
  { time: '10:10', open: 2366, high: 2371, low: 2363, close: 2369 },
  { time: '10:15', open: 2369, high: 2372, low: 2364, close: 2367 },
  { time: '10:20', open: 2367, high: 2370, low: 2361, close: 2364 },
  { time: '10:25', open: 2364, high: 2369, low: 2362, close: 2368 },
  { time: '10:30', open: 2368, high: 2372, low: 2365, close: 2370 },
  { time: '10:35', open: 2370, high: 2373, low: 2366, close: 2368 },
  { time: '10:40', open: 2368, high: 2371, low: 2363, close: 2365 },
  { time: '10:45', open: 2365, high: 2369, low: 2361, close: 2367 },
  { time: '10:50', open: 2367, high: 2371, low: 2364, close: 2369 },
  { time: '10:55', open: 2369, high: 2378, low: 2368, close: 2376 },
  { time: '11:00', open: 2376, high: 2381, low: 2372, close: 2379 },
  { time: '11:05', open: 2379, high: 2380, low: 2371, close: 2373 },
  { time: '11:10', open: 2373, high: 2376, low: 2368, close: 2370 },
  { time: '11:15', open: 2370, high: 2376, low: 2367, close: 2374 },
  { time: '11:20', open: 2374, high: 2378, low: 2370, close: 2376 },
  { time: '11:25', open: 2376, high: 2381, low: 2373, close: 2379 },
  // آینده؛ تا زدن پخش نمایش داده نمی‌شود.
  { time: '11:30', open: 2379, high: 2384, low: 2376, close: 2382 },
  { time: '11:35', open: 2382, high: 2387, low: 2379, close: 2385 },
  { time: '11:40', open: 2385, high: 2388, low: 2381, close: 2383 },
  { time: '11:45', open: 2383, high: 2390, low: 2382, close: 2388 },
  { time: '11:50', open: 2388, high: 2393, low: 2386, close: 2391 },
  { time: '11:55', open: 2391, high: 2397, low: 2389, close: 2395 },
  { time: '12:00', open: 2395, high: 2400, low: 2392, close: 2398 },
];

export const INITIAL_VISIBLE_CANDLES = 30;

export function PublicArenaChart({
  visibleCount,
  tool,
  clearNonce,
  decision,
}: {
  visibleCount: number;
  tool: DemoChartTool;
  clearNonce: number;
  decision: 'buy' | 'sell' | 'wait' | null;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [pending, setPending] = useState<Point | null>(null);
  const [hover, setHover] = useState<Point | null>(null);
  useEffect(() => {
    setDrawings([]);
    setPending(null);
  }, [clearNonce]);

  const shown = DEMO_CANDLES.slice(0, visibleCount);
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const minPrice = 2332;
  const maxPrice = 2404;
  const bodyWidth = Math.max(6, Math.min(15, plotWidth / DEMO_CANDLES.length - 5));

  const xAt = (index: number) => PAD.left + (index + 0.5) * (plotWidth / DEMO_CANDLES.length);
  const yAt = (price: number) => PAD.top + ((maxPrice - price) / (maxPrice - minPrice)) * plotHeight;
  const priceAt = (y: number) => maxPrice - ((y - PAD.top) / plotHeight) * (maxPrice - minPrice);

  const ticks = useMemo(() => [2335, 2350, 2365, 2380, 2395], []);
  const latest = shown[shown.length - 1];

  const localPoint = (event: React.PointerEvent<SVGSVGElement>): Point | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const matrix = svg.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (p.x < PAD.left || p.x > WIDTH - PAD.right || p.y < PAD.top || p.y > HEIGHT - PAD.bottom) return null;
    return { x: p.x, y: p.y };
  };

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    const point = localPoint(event);
    if (!point || tool === 'cursor') return;
    if (tool === 'level') {
      setDrawings((current) => [...current, { type: 'level', y: point.y }]);
      return;
    }
    if (!pending) setPending(point);
    else {
      setDrawings((current) => [...current, { type: 'trend', a: pending, b: point }]);
      setPending(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111722] shadow-2xl shadow-black/30">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-black text-white">XAUUSD</span>
          <span className="rounded-md bg-white/5 px-2 py-1 font-mono text-[10px] text-gray-400">5m · نمونه آموزشی</span>
        </div>
        <div className="flex items-baseline gap-2" aria-live="polite">
          <span className="text-[10px] text-gray-500">آخرین قیمت</span>
          <span className={`font-mono text-sm font-black ${latest.close >= latest.open ? 'text-emerald-400' : 'text-red-400'}`}>{latest.close.toFixed(2)}</span>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className={`block h-auto w-full touch-none ${tool === 'cursor' ? 'cursor-crosshair' : 'cursor-cell'}`}
        role="img"
        aria-label="نمودار شمعی ثابت برای تمرین تحلیل طلا"
        onPointerDown={onPointerDown}
        onPointerMove={(event) => setHover(localPoint(event))}
        onPointerLeave={() => setHover(null)}
      >
        <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="#111722" />

        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={yAt(tick)} y2={yAt(tick)} stroke="#242b39" strokeWidth="1" />
            <text x={WIDTH - PAD.right + 10} y={yAt(tick) + 4} fill="#7d8596" fontSize="11" fontFamily="monospace">{tick}</text>
          </g>
        ))}
        {[0, 6, 12, 18, 24, 30, 36].map((index) => (
          <g key={index}>
            <line x1={xAt(index)} x2={xAt(index)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="#1c2330" strokeWidth="1" />
            {DEMO_CANDLES[index] && <text x={xAt(index)} y={HEIGHT - 15} textAnchor="middle" fill="#697183" fontSize="10">{DEMO_CANDLES[index].time}</text>}
          </g>
        ))}

        {shown.map((candle, index) => {
          const up = candle.close >= candle.open;
          const color = up ? '#22c990' : '#f15b64';
          const top = yAt(Math.max(candle.open, candle.close));
          const bottom = yAt(Math.min(candle.open, candle.close));
          return (
            <g key={candle.time}>
              <line x1={xAt(index)} x2={xAt(index)} y1={yAt(candle.high)} y2={yAt(candle.low)} stroke={color} strokeWidth="2" />
              <rect x={xAt(index) - bodyWidth / 2} y={top} width={bodyWidth} height={Math.max(2, bottom - top)} rx="1.5" fill={color} />
            </g>
          );
        })}

        {drawings.map((drawing, index) => drawing.type === 'level' ? (
          <g key={`level-${index}`}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={drawing.y} y2={drawing.y} stroke="#f6c453" strokeWidth="2" strokeDasharray="7 5" />
            <text x={WIDTH - PAD.right - 6} y={drawing.y - 6} textAnchor="end" fill="#f6c453" fontSize="10">سطح {priceAt(drawing.y).toFixed(1)}</text>
          </g>
        ) : (
          <line key={`trend-${index}`} x1={drawing.a.x} y1={drawing.a.y} x2={drawing.b.x} y2={drawing.b.y} stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" />
        ))}

        {pending && hover && <line x1={pending.x} y1={pending.y} x2={hover.x} y2={hover.y} stroke="#60a5fa" strokeWidth="2" strokeDasharray="5 5" />}

        {decision && decision !== 'wait' && (
          <>
            <PriceLine y={yAt(2379)} label={decision === 'buy' ? 'ورود خرید' : 'ورود فروش'} color="#60a5fa" />
            <PriceLine y={yAt(decision === 'buy' ? 2364 : 2394)} label="حد ضرر" color="#f15b64" />
            <PriceLine y={yAt(decision === 'buy' ? 2394 : 2364)} label="حد سود" color="#22c990" />
          </>
        )}

        {hover && (
          <g pointerEvents="none">
            <line x1={hover.x} x2={hover.x} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="#818b9f" strokeWidth="1" strokeDasharray="3 4" opacity="0.65" />
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={hover.y} y2={hover.y} stroke="#818b9f" strokeWidth="1" strokeDasharray="3 4" opacity="0.65" />
            <rect x={WIDTH - PAD.right} y={hover.y - 12} width={PAD.right} height="24" fill="#273043" />
            <text x={WIDTH - PAD.right + 8} y={hover.y + 4} fill="#e5e7eb" fontSize="10" fontFamily="monospace">{priceAt(hover.y).toFixed(2)}</text>
          </g>
        )}
      </svg>
    </div>
  );
}

function PriceLine({ y, label, color }: { y: number; label: string; color: string }) {
  return (
    <g>
      <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} stroke={color} strokeWidth="1.8" strokeDasharray="8 5" />
      <rect x={WIDTH - PAD.right - 73} y={y - 20} width="70" height="18" rx="5" fill={color} opacity="0.92" />
      <text x={WIDTH - PAD.right - 38} y={y - 8} textAnchor="middle" fill="#0b0e14" fontSize="9" fontWeight="700">{label}</text>
    </g>
  );
}
