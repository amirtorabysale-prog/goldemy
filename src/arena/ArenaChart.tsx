/**
 * Goldemy — چارت میدان تصمیم
 *
 * ⚠️ عمداً از MazneChart جدا است. آن چارت به قیمت زنده، ابزار رسم و ماندگاری
 * روی سرور گره خورده؛ اینجا هیچ‌کدام لازم نیست و آوردنشان فقط راه‌های تازه‌ای
 * برای خراب شدن باز می‌کرد. این چارت یک کار می‌کند: کندل‌هایی که سرور اجازه
 * داده را نشان می‌دهد، به‌علاوه‌ی خط ورود و حد ضرر و حد سود.
 *
 * ⚠️ فقط همان کندل‌هایی رسم می‌شوند که در props آمده‌اند. سرور آینده را
 * نمی‌فرستد، پس اینجا هم چیزی برای لو دادن وجود ندارد.
 */

import { useEffect, useRef } from 'react';
import {
  createChart, createSeriesMarkers, CandlestickSeries, ColorType,
  type IChartApi, type ISeriesApi, type IPriceLine,
} from 'lightweight-charts';

export type ArenaCandle = { time: number; open: number; high: number; low: number; close: number };

export type PriceMarks = {
  entry?: number | null;
  stopLoss?: number | null;
  takeProfit?: number | null;
  side?: 'buy' | 'sell' | null;
};

export function ArenaChart({ candles, marks, contextCount = 0, planning = false }: { candles: ArenaCandle[]; marks: PriceMarks; contextCount?: number; planning?: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const linesRef = useRef<IPriceLine[]>([]);
  const markersRef = useRef<ReturnType<typeof createSeriesMarkers> | null>(null);
  const fittedRef = useRef(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const chart = createChart(box, {
      layout: { background: { type: ColorType.Solid, color: '#171d2b' }, textColor: '#8e929e', fontFamily: 'inherit' },
      grid: { vertLines: { color: '#1e222d' }, horzLines: { color: '#1e222d' } },
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.15, bottom: 0.15 } },
      timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, barSpacing: 8, minBarSpacing: 2 },
      crosshair: { mode: 1 },
      autoSize: true,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981', downColor: '#ef4444',
      borderUpColor: '#10b981', borderDownColor: '#ef4444',
      wickUpColor: '#10b981', wickDownColor: '#ef4444',
      priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
    });

    chartRef.current = chart;
    seriesRef.current = series;
    return () => { chart.remove(); chartRef.current = null; seriesRef.current = null; };
  }, []);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;

    // ⚠️ زمان‌های تکراری یا نزولی باعث خطای کتابخانه می‌شوند و چارت را کاملاً
    // خالی می‌کنند. داده‌ی تاریخی همیشه تمیز نیست، پس اینجا نگهبانی می‌شود.
    const clean = candles
      .filter((c) => Number.isFinite(c.time) && c.time > 0)
      .sort((a, b) => a.time - b.time)
      .filter((c, i, arr) => i === 0 || c.time > arr[i - 1].time);

    series.setData(clean.map((c) => ({
      time: c.time as never, open: c.open, high: c.high, low: c.low, close: c.close,
    })));

    const decision = !planning && contextCount < clean.length ? clean[contextCount] : null;
    const markers = decision ? [{ time: decision.time as never, position: 'aboveBar' as const, color: '#f59e0b', shape: 'arrowDown' as const, text: 'شروع میدان تصمیم' }] : [];
    if (!markersRef.current) markersRef.current = createSeriesMarkers(series, markers);
    else markersRef.current.setMarkers(markers);

    // فقط بار اول قاب تنظیم می‌شود. اگر با هر کندل تازه دوباره fit می‌شد، زوم
    // کاربر مدام پرت می‌شد — همان چیزی که خواندن حرکت را غیرممکن می‌کند.
    if (!fittedRef.current && clean.length > 0) {
      chartRef.current?.timeScale().fitContent();
      fittedRef.current = true;
    } else {
      chartRef.current?.timeScale().scrollToRealTime();
    }
  }, [candles, contextCount, planning]);

  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;

    for (const line of linesRef.current) series.removePriceLine(line);
    linesRef.current = [];

    const add = (price: number, color: string, title: string) =>
      linesRef.current.push(series.createPriceLine({
        price, color, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title,
      }));

    if (marks.entry != null) add(marks.entry, marks.side === 'sell' ? '#f59e0b' : '#38bdf8', 'ورود');
    if (marks.stopLoss != null) add(marks.stopLoss, '#ef4444', 'حد ضرر');
    if (marks.takeProfit != null) add(marks.takeProfit, '#10b981', 'حد سود');
  }, [marks.entry, marks.stopLoss, marks.takeProfit, marks.side]);

  return <div className="relative">
    <div ref={boxRef} className="w-full h-[360px] sm:h-[440px] rounded-xl overflow-hidden border border-[#2a2e39]" />
    {planning && <div className="pointer-events-none absolute inset-y-0 left-0 border-l-2 border-dashed border-amber-400"><span className="absolute left-2 top-3 whitespace-nowrap rounded bg-amber-500 px-2 py-1 text-[10px] font-bold text-slate-900">شروع میدان تصمیم</span></div>}
  </div>;
}
