/**
 * Goldemy — دفتر سفارش
 *
 * عمق بازار سمت خرید و فروش. کلیک روی هر ردیف، قیمت را به فرم سفارش می‌برد.
 */

import type { OrderBook, MarketTick } from '../types';

export function OrderBookPanel({ orderBook, tick, onPriceSelect, compact = false }: {
  orderBook: OrderBook; tick: MarketTick; onPriceSelect: (p: number) => void;
  /** نسخه‌ی فشرده برای موبایل: چند سطح اول، بدون ارتفاع ثابت. */
  compact?: boolean;
}) {
  const depth = compact ? 5 : Infinity;
  const asks = [...(orderBook?.asks || [])].slice(0, depth).reverse();
  const bids = (orderBook?.bids || []).slice(0, depth);

  return (
    <div className={`bg-[#1e222d] border border-[#2a2e39] rounded-xl overflow-hidden flex flex-col ${compact ? '' : 'h-[500px] sm:h-[550px]'}`}>
      <div className="border-b border-[#2a2e39] px-3 py-2.5 flex justify-between items-center bg-[#131722]/50">
        <span className="text-[11px] font-bold text-gray-400 flex items-center gap-1.5">
          دفتر سفارشات
          {/* ⚠️ این ارقام با Math.random ساخته می‌شوند و عمق واقعی بازار نیستند.
              تا وقتی از سفارش‌های واقعی کاربران ساخته نشده، کاربر باید بداند. */}
          <span className="text-[11px] text-gray-400 border border-[#2a2e39] rounded px-1 py-0.5">شبیه‌سازی</span>
        </span>
        <span className={`text-[11px] font-mono font-bold ${tick.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{tick.change >= 0 ? '▲' : '▼'} {Math.abs(tick.change).toLocaleString('fa-IR-u-nu-latn')}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 text-[11px] font-mono">
        {asks.map((a, i) => {
          const amt = Number(a.volume ?? 0); const prc = Number(a.price ?? 0);
          return (
            <div key={`a-${i}`} className="flex justify-between py-1.5 px-2 rounded hover:bg-white/5 cursor-pointer relative group" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-red-500/10 rounded opacity-50" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, right: 0 }} />
              <span className="text-red-400 relative z-10 font-bold">{amt.toFixed(1)}</span>
              <span className="text-gray-300 relative z-10 group-hover:text-white">{prc.toLocaleString('fa-IR-u-nu-latn')}</span>
            </div>
          );
        })}
        <div className="text-center py-2 border-y border-[#2a2e39] my-1 bg-[#131722]">
          <span className={`font-bold text-sm ${tick.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{tick.price.toLocaleString('fa-IR-u-nu-latn')}</span>
        </div>
        {bids.map((b, i) => {
          const amt = Number(b.volume ?? 0); const prc = Number(b.price ?? 0);
          return (
            <div key={`b-${i}`} className="flex justify-between py-1.5 px-2 rounded hover:bg-white/5 cursor-pointer relative group" onClick={() => onPriceSelect(prc)}>
              <div className="absolute inset-0 bg-emerald-500/10 rounded opacity-50" style={{ width: `${Math.min((amt / 50) * 100, 100)}%`, right: 0 }} />
              <span className="text-emerald-400 relative z-10 font-bold">{amt.toFixed(1)}</span>
              <span className="text-gray-300 relative z-10 group-hover:text-white">{prc.toLocaleString('fa-IR-u-nu-latn')}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

