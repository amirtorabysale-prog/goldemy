/**
 * Goldemy — چارت تمرین رسم
 *
 * کاربر دو نقطه می‌زند و خط روند کشیده می‌شود.
 *
 * ⚠️ عمداً از ابزارهای رسمِ چارت اصلی (src/chart/) استفاده نمی‌کند. آن‌ها برای
 * تحلیل آزادانه‌ی چند شکل روی چارت زنده ساخته شده‌اند — با ماندگاری روی سرور،
 * جابه‌جایی، و چند نوع ابزار. اینجا فقط *یک* خط لازم است که سرور بتواند
 * نمره‌اش بدهد، و آوردن آن دستگاه فقط راه‌های تازه‌ای برای خراب شدن باز می‌کرد.
 *
 * ⚠️ خط با یک LineSeries کشیده می‌شود، نه با Primitive. برای یک خط صاف که فقط
 * باید دیده شود این ساده‌ترین راه است و هیچ کد مختصاتی‌ای برای نگه‌داری ندارد.
 */

import { useEffect, useRef, useState } from 'react';
import {
  createChart, CandlestickSeries, LineSeries, ColorType,
  type IChartApi, type ISeriesApi,
} from 'lightweight-charts';
import { CHART_LOCALIZATION, CHART_MARKER, CHART_MARKET, CHART_SURFACE } from '../lib/theme';

export type Candle = { time: number; open: number; high: number; low: number; close: number };
export type Point = { index: number; price: number };
export type Line = { a: Point; b: Point };

/**
 * ⚠️ نقطه با *ایندکس کندل* نگه داشته می‌شود، نه با زمان. سرور هم با همین
 * ایندکس نمره می‌دهد، و دیتاست تمرین ثابت است — پس این‌جا برخلاف چارت اصلی،
 * ایندکس هیچ‌وقت بی‌معنا نمی‌شود و ساده‌ترین زبان مشترک است.
 */
export function DrawChart({
  candles, line, onDraw, highlight,
}: {
  candles: Candle[];
  line: Line | null;
  onDraw: (line: Line) => void;
  /** کندل‌هایی که بعد از نمره‌دهی باید برجسته شوند. */
  highlight?: { hits?: number[]; misses?: number[] };
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const lineRef = useRef<ISeriesApi<'Line'> | null>(null);
  const [pending, setPending] = useState<Point | null>(null);

  // آخرین onDraw در ref نگه داشته می‌شود تا اشتراک رویداد فقط یک بار انجام شود.
  const drawRef = useRef(onDraw);
  drawRef.current = onDraw;
  const candlesRef = useRef(candles);
  candlesRef.current = candles;

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const chart = createChart(box, {
      localization: CHART_LOCALIZATION,
      layout: { background: { type: ColorType.Solid, color: CHART_SURFACE.background }, textColor: CHART_SURFACE.text, fontFamily: 'inherit' },
      grid: { vertLines: { color: CHART_SURFACE.grid }, horzLines: { color: CHART_SURFACE.grid } },
      rightPriceScale: { borderColor: CHART_SURFACE.border, scaleMargins: { top: 0.15, bottom: 0.15 } },
      timeScale: { borderColor: CHART_SURFACE.border, timeVisible: true, secondsVisible: false, barSpacing: 8, minBarSpacing: 2 },
      crosshair: { mode: 0 },
      autoSize: true,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: CHART_MARKET.up, downColor: CHART_MARKET.down,
      borderUpColor: CHART_MARKET.up, borderDownColor: CHART_MARKET.down,
      wickUpColor: CHART_MARKET.up, wickDownColor: CHART_MARKET.down,
      priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
    });

    chartRef.current = chart;
    candleRef.current = series;

    chart.subscribeClick((param) => {
      if (!param.point) return;
      const price = series.coordinateToPrice(param.point.y);
      const logical = chart.timeScale().coordinateToLogical(param.point.x);
      if (price === null || logical === null) return;

      const index = Math.round(logical as number);
      const list = candlesRef.current;
      // کلیک بیرون از داده نادیده گرفته می‌شود، وگرنه نقطه‌ای ساخته می‌شد که
      // سرور بعداً ردش می‌کرد و کاربر نمی‌فهمید چرا.
      if (index < 0 || index >= list.length) return;

      setPending((first) => {
        if (!first) return { index, price: price as number };
        if (first.index === index) return first;   // دو کلیک روی یک کندل خط نمی‌سازد
        drawRef.current(first.index < index
          ? { a: first, b: { index, price: price as number } }
          : { a: { index, price: price as number }, b: first });
        return null;
      });
    });

    return () => { chart.remove(); chartRef.current = null; candleRef.current = null; lineRef.current = null; };
  }, []);

  useEffect(() => {
    const series = candleRef.current;
    if (!series || candles.length === 0) return;
    series.setData(candles.map((c) => ({
      time: c.time as never, open: c.open, high: c.high, low: c.low, close: c.close,
    })));
    chartRef.current?.timeScale().fitContent();
  }, [candles]);

  // نشانه‌گذاری کندل‌های گرفته‌شده و جامانده، بعد از نمره‌دهی
  useEffect(() => {
    const series = candleRef.current;
    if (!series) return;
    const hits = highlight?.hits ?? [];
    const misses = highlight?.misses ?? [];
    series.setData(candles.map((c, i) => ({
      time: c.time as never, open: c.open, high: c.high, low: c.low, close: c.close,
      ...(hits.includes(i) ? { color: CHART_MARKER.preview, wickColor: CHART_MARKER.preview, borderColor: CHART_MARKER.preview } : {}),
      ...(misses.includes(i) ? { color: CHART_MARKER.brand, wickColor: CHART_MARKER.brand, borderColor: CHART_MARKER.brand } : {}),
    })));
  }, [highlight, candles]);

  // خط کاربر
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (lineRef.current) { chart.removeSeries(lineRef.current); lineRef.current = null; }
    if (!line || candles.length === 0) return;

    const { a, b } = line;
    const slope = (b.price - a.price) / (b.index - a.index);
    // خط در سراسر چارت امتداد پیدا می‌کند، نه فقط بین دو نقطه — چون سنجش هم
    // همین‌طور است: خط روند بعد از آخرین کف هم ادامه دارد.
    const series = chart.addSeries(LineSeries, {
      color: CHART_MARKER.brand, lineWidth: 2, priceLineVisible: false, lastValueVisible: false,
    });
    series.setData(candles.map((c, i) => ({
      time: c.time as never, value: a.price + slope * (i - a.index),
    })));
    lineRef.current = series;
  }, [line, candles]);

  return (
    <div className="space-y-2">
      <div ref={boxRef} dir="ltr" className="select-none w-full h-[380px] sm:h-[460px] rounded-xl overflow-hidden border border-line cursor-crosshair" />
      {pending && (
        <p className="text-[11px] text-brand">نقطه‌ی اول ثبت شد. حالا نقطه‌ی دوم را بزن.</p>
      )}
    </div>
  );
}
