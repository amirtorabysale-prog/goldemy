/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickSeries } from 'lightweight-charts';
import { Candle } from '../types.js';

interface TradingChartProps {
  candles: Candle[];
}

export default function TradingChart({ candles }: TradingChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Create TradingView Lightweight Chart
    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height: 450,
      layout: {
        background: { color: '#131722' },
        textColor: '#d1d4dc',
        fontFamily: 'Vazirmatn, sans-serif',
      },
      grid: {
        vertLines: { color: '#1e222d' },
        horzLines: { color: '#1e222d' },
      },
      crosshair: {
        mode: 0, // Normal crosshair
        vertLine: {
          color: '#5f6470',
          width: 1,
          style: 1, // Dashed
        },
        horzLine: {
          color: '#5f6470',
          width: 1,
          style: 1,
        },
      },
      rightPriceScale: {
        borderColor: '#2a2e39',
        visible: true,
        autoScale: true,
      },
      timeScale: {
        borderColor: '#2a2e39',
        timeVisible: true,
        secondsVisible: true,
      },
      localization: {
        locale: 'fa-IR',
        priceFormatter: (price: number) => {
          return new Intl.NumberFormat('fa-IR', {
            style: 'decimal',
            maximumFractionDigits: 0
          }).format(price) + ' ت';
        },
        timeFormatter: (timestamp: number) => {
          const date = new Date(timestamp * 1000);
          return date.toLocaleTimeString('fa-IR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          });
        },
      },
    });

    // Add Candlestick Series using lightweight-charts v5 API
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#00ff88',
      downColor: '#ef5350',
      borderUpColor: '#00ff88',
      borderDownColor: '#ef5350',
      wickUpColor: '#00ff88',
      wickDownColor: '#ef5350',
    });

    chartRef.current = chart;
    seriesRef.current = candlestickSeries;

    // Set initial data
    if (candles.length > 0) {
      candlestickSeries.setData(candles as any);
      chart.timeScale().fitContent();
    }

    // Set up ResizeObserver for canvas container responsiveness
    const resizeObserver = new ResizeObserver((entries) => {
      if (entries.length === 0 || !entries[0]) return;
      const { width } = entries[0].contentRect;
      chart.resize(width, 450);
    });
    
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, []);

  // Ref to track previous candles length
  const prevCandlesLengthRef = useRef<number>(0);

  // Sync data updates incrementally
  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return;
    const series = seriesRef.current;

    const lastCandle = candles[candles.length - 1];

    // On initial load or if there's a major change, load the full dataset
    if (prevCandlesLengthRef.current === 0 || Math.abs(candles.length - prevCandlesLengthRef.current) > 2) {
      series.setData(candles as any);
      chartRef.current?.timeScale().fitContent();
    } else {
      // Smooth real-time candlestick series update
      if (lastCandle) {
        series.update(lastCandle as any);
      }
    }

    prevCandlesLengthRef.current = candles.length;
  }, [candles]);

  return (
    <div className="w-full relative bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden p-2">
      <div className="flex items-center justify-between border-b border-[#2a2e39] pb-2 mb-2 px-2">
        <div className="flex items-center gap-2">
          <span className="flex h-3.5 w-3.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
          </span>
          <h2 id="chart-section-title" className="text-sm font-semibold text-white tracking-wide">
            چارت زنده مظنه طلا (۱۸ عیار)
          </h2>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="text-gray-400">
            بازه شمع‌ها: <span className="text-amber-400 font-mono font-bold">۱۰ ثانیه</span>
          </div>
          <div className="text-gray-400">
            مکان: <span className="text-amber-400">اتاق معاملاتی سبزه میدان</span>
          </div>
        </div>
      </div>
      
      <div 
        id="tradingview-gold-chart" 
        ref={containerRef} 
        className="w-full"
        style={{ minHeight: '450px' }}
      />
      
      <div className="flex justify-between items-center text-[10px] text-gray-500 px-3 mt-1 font-sans">
        <div>بومی‌سازی شده بر اساس زمان تهران (GMT+3:30)</div>
        <div>بروزرسانی درگاه مبادلات طلا ثانیه‌ای</div>
      </div>
    </div>
  );
}
