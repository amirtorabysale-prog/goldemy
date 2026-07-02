/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { OrderBook, MarketTick } from '../types.js';

interface OrderBookProps {
  orderBook: OrderBook;
  tick: MarketTick;
  onPriceSelect?: (price: number) => void;
}

export default function OrderBookComponent({ orderBook, tick, onPriceSelect }: OrderBookProps) {
  const prevPriceRef = useRef<number>(tick.price);
  const [priceFlash, setPriceFlash] = useState<'UP' | 'DOWN' | null>(null);

  useEffect(() => {
    if (tick.price > prevPriceRef.current) {
      setPriceFlash('UP');
      const timer = setTimeout(() => setPriceFlash(null), 300);
      prevPriceRef.current = tick.price;
      return () => clearTimeout(timer);
    } else if (tick.price < prevPriceRef.current) {
      setPriceFlash('DOWN');
      const timer = setTimeout(() => setPriceFlash(null), 300);
      prevPriceRef.current = tick.price;
      return () => clearTimeout(timer);
    }
  }, [tick.price]);

  // Calculate spread
  const bestBid = orderBook.bids[0]?.price || 0;
  const bestAsk = orderBook.asks[0]?.price || 0;
  const spread = bestAsk > 0 && bestBid > 0 ? Math.round(bestAsk - bestBid) : 0;
  const spreadPercent = bestBid > 0 ? ((spread / bestBid) * 100).toFixed(3) : '0';

  // Format to Persian digits
  const formatPersian = (num: number, digits = 0) => {
    return new Intl.NumberFormat('fa-IR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(num);
  };

  return (
    <div id="orderbook-container" className="bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden flex flex-col h-[525px] shadow-lg">
      {/* Title */}
      <div className="border-b border-[#2a2e39] p-4 flex justify-between items-center bg-[#1e222d]">
        <h2 id="orderbook-title" className="text-sm font-bold text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
          عمق بازار
        </h2>
        <span className="text-[10px] bg-[#2a2e39] border border-[#383c47] text-[#ffd700] py-0.5 px-2 rounded-full font-mono">
          مظنه: {formatPersian(tick.maznePrice)} تومان
        </span>
      </div>

      {/* Grid Headers */}
      <div className="grid grid-cols-3 text-[11px] text-gray-400 border-b border-[#2a2e39] bg-[#121620]/80 py-2 px-3 font-medium select-none">
        <div className="text-right">قیمت (تومان)</div>
        <div className="text-center">حجم (گرم)</div>
        <div className="text-left">مجموع (گرم)</div>
      </div>

      {/* Content Column Stacked */}
      <div className="flex-1 flex flex-col justify-between overflow-hidden select-none">
        
        {/* TOP HALF: Sells (Asks - Red text) */}
        <div className="flex-1 flex flex-col-reverse justify-end overflow-y-auto scrollbar-none py-1">
          {[...orderBook.asks].slice(0, 8).map((ask, idx) => {
            // Cumulative sum for depth
            const cumVolume = orderBook.asks.slice(0, idx + 1).reduce((sum, item) => sum + item.volume, 0);
            return (
              <button
                key={`ask-${idx}`}
                onClick={() => onPriceSelect?.(ask.price)}
                className="relative w-full py-1 px-3 grid grid-cols-3 text-xs hover:bg-[#ef5350]/10 transition-all duration-100 text-right group"
              >
                {/* Depth bar visualizer */}
                <div 
                  className="absolute left-0 top-0 bottom-0 bg-red-500/5 transition-all duration-300 pointer-events-none" 
                  style={{ width: `${ask.percent}%` }}
                />
                
                <span className="font-mono text-red-400 group-hover:underline text-[12px] text-right z-10">
                  {formatPersian(ask.price)}
                </span>
                <span className="font-mono text-gray-300 text-center z-10">
                  {formatPersian(ask.volume, 1)}
                </span>
                <span className="font-mono text-gray-500 text-left z-10">
                  {formatPersian(cumVolume, 1)}
                </span>
              </button>
            );
          })}
        </div>

        {/* MIDDLE CENTER: Spread & Live Price Bar */}
        <div className="border-t border-b border-[#2a2e39] bg-[#141823] px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className={`text-base font-bold font-mono transition-all duration-300 ${
              priceFlash === 'UP' 
                ? 'text-[#00ff88] scale-105' 
                : priceFlash === 'DOWN' 
                ? 'text-red-400 scale-105' 
                : 'text-white'
            }`}>
              {formatPersian(tick.price)}
            </span>
            <span className={`text-[10px] font-mono ${tick.change24h >= 0 ? 'text-[#00ff88]' : 'text-red-400'}`}>
              {tick.change24h >= 0 ? '▲' : '▼'} {formatPersian(Math.abs(tick.change24h), 2)}٪
            </span>
          </div>

          <div className="text-[10px] text-gray-500 flex gap-2 font-mono">
            <span>اسپرد:</span>
            <span className="text-[#ffd700] font-semibold">{formatPersian(spread)} تومان</span>
          </div>
        </div>

        {/* BOTTOM HALF: Buys (Bids - Green text) */}
        <div className="flex-1 flex flex-col justify-start overflow-y-auto scrollbar-none py-1">
          {orderBook.bids.slice(0, 8).map((bid, idx) => {
            const cumVolume = orderBook.bids.slice(0, idx + 1).reduce((sum, item) => sum + item.volume, 0);
            return (
              <button
                key={`bid-${idx}`}
                onClick={() => onPriceSelect?.(bid.price)}
                className="relative w-full py-1 px-3 grid grid-cols-3 text-xs hover:bg-[#00ff88]/10 transition-all duration-100 text-right group"
              >
                {/* Depth bar visualizer */}
                <div 
                  className="absolute right-0 top-0 bottom-0 bg-emerald-500/5 transition-all duration-300 pointer-events-none" 
                  style={{ width: `${bid.percent}%` }}
                />
                
                <span className="font-mono text-[#00ff88] group-hover:underline text-[12px] text-right z-10">
                  {formatPersian(bid.price)}
                </span>
                <span className="font-mono text-gray-300 text-center z-10">
                  {formatPersian(bid.volume, 1)}
                </span>
                <span className="font-mono text-gray-500 text-left z-10">
                  {formatPersian(cumVolume, 1)}
                </span>
              </button>
            );
          })}
        </div>

      </div>

      {/* Footer Info */}
      <div className="bg-[#121620] px-3 py-2 border-t border-[#2a2e39] text-[9px] text-gray-500 flex justify-between select-none">
        <span>تطبیق سفارشات تعهدی آنی دمو</span>
        <span>کارمزد معامله: ۰.۰۵٪</span>
      </div>
    </div>
  );
}
