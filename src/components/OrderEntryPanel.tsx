/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent } from 'react';
import { OrderType } from '../types.js';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface OrderEntryPanelProps {
  currentPrice: number;
  rialBalance: number;
  goldBalance: number;
  onPlaceOrder: (type: OrderType, amount: number, price: number) => void;
  selectedPrice: number | null;
}

export default function OrderEntryPanel({
  currentPrice,
  rialBalance,
  goldBalance,
  onPlaceOrder,
  selectedPrice
}: OrderEntryPanelProps) {
  const [orderMode, setOrderMode] = useState<'LIMIT' | 'MARKET'>('LIMIT');
  const [orderType, setOrderType] = useState<OrderType>('BUY');
  const [amount, setAmount] = useState<string>('5'); // Default 5 grams
  const [price, setPrice] = useState<string>('');    // Limit price
  
  // Advanced Order states
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [leverage, setLeverage] = useState<number>(1); // Default 1x
  const [stopLoss, setStopLoss] = useState<string>('');
  const [takeProfit, setTakeProfit] = useState<string>('');
  
  // Update price input when clicking on price from order book
  useEffect(() => {
    if (selectedPrice !== null) {
      setPrice(selectedPrice.toString());
      setOrderMode('LIMIT');
    }
  }, [selectedPrice]);

  // Sync current price if nothing is set in Limit mode initially
  useEffect(() => {
    if (!price && currentPrice) {
      setPrice(currentPrice.toString());
    }
  }, [currentPrice]);

  const numAmount = parseFloat(amount) || 0;
  const numPrice = orderMode === 'LIMIT' ? (parseFloat(price) || currentPrice) : currentPrice;
  const totalValue = Math.round(numAmount * numPrice);
  const marginRequired = Math.round((totalValue * 0.1) / (leverage || 1)); // Leveraged margin calculation

  const handlePercentageSelect = (pct: number) => {
    if (orderType === 'BUY') {
      // Limit to 95% of Rial Balance to leave room for fees
      const maxPurchasePower = (rialBalance * 0.95);
      const targetSpend = maxPurchasePower * (pct / 100);
      const computedGrams = targetSpend / numPrice;
      setAmount(computedGrams.toFixed(2));
    } else {
      // Use existing gold balance
      const targetGrams = goldBalance * (pct / 100);
      setAmount(targetGrams.toFixed(2));
    }
  };

  const handleAction = (type: OrderType) => {
    if (numAmount <= 0) return;
    const finalPrice = orderMode === 'LIMIT' ? numPrice : 0;
    onPlaceOrder(type, numAmount, finalPrice);
  };

  // Format to Persian digits
  const formatPersian = (num: number, digits = 0) => {
    return new Intl.NumberFormat('fa-IR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(num);
  };

  return (
    <div id="orderentry-container" className="bg-[#171d2b] border border-[#2a2e39] rounded-xl overflow-hidden flex flex-col h-[525px] shadow-lg">
      {/* Title */}
      <div className="border-b border-[#2a2e39] p-4 bg-[#1e222d] flex items-center justify-between">
        <h2 id="orderentry-title" className="text-sm font-bold text-white flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#ffd700]" />
          ثبت سفارش
        </h2>
        <span className="text-[10px] text-gray-400 font-sans">معاملات اهرمی تعهدی طلا</span>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div className="space-y-4">
          {/* Order Mode selector: Limit vs Market */}
          <div className="bg-[#121620] p-1 rounded-lg flex gap-1 border border-[#2a2e39]">
            <button
              type="button"
              onClick={() => setOrderMode('LIMIT')}
              className={`flex-1 py-1.5 text-xs rounded-md transition-colors font-medium ${
                orderMode === 'LIMIT'
                  ? 'bg-[#2a2e39] text-white font-semibold'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              لیمیت (قیمت دلخواه)
            </button>
            <button
              type="button"
              onClick={() => setOrderMode('MARKET')}
              className={`flex-1 py-1.5 text-xs rounded-md transition-colors font-medium ${
                orderMode === 'MARKET'
                  ? 'bg-[#2a2e39] text-white font-semibold'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              مارکت (قیمت بازار)
            </button>
          </div>

          {/* Amount input */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-gray-400">
              <label htmlFor="amount-input">مقدار (گرم):</label>
              <span className="text-[10px] text-amber-500 font-mono">
                موجودی: {formatPersian(goldBalance, 2)} گرم
              </span>
            </div>
            <div className="relative">
              <input
                id="amount-input"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="مقدار طلا به گرم"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-lg py-2.5 px-3 pl-12 text-right text-white font-mono text-sm focus:outline-none focus:border-amber-500 transition-colors"
                required
              />
              <span className="absolute left-3 top-2.5 text-xs text-gray-400 select-none">گرم</span>
            </div>
          </div>

          {/* Percentage Allocation Selectors */}
          <div className="grid grid-cols-4 gap-1.5">
            {[25, 50, 75, 100].map((pct) => (
              <button
                key={`pct-${pct}`}
                type="button"
                onClick={() => handlePercentageSelect(pct)}
                className="bg-[#1e222d] border border-[#2a2e39] text-[11px] text-gray-300 py-1 rounded hover:bg-[#2a2e39] hover:border-gray-500 transition-colors font-mono font-bold"
              >
                {formatPersian(pct)}٪
              </button>
            ))}
          </div>

          {/* Price Input (Disabled for market mode) */}
          <div className="space-y-1.5">
            <label htmlFor="price-input" className="block text-xs text-gray-400">قیمت (تومان):</label>
            <div className="relative">
              {orderMode === 'LIMIT' ? (
                <input
                  id="price-input"
                  type="number"
                  placeholder="قیمت به تومان"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full bg-[#1e222d] border border-[#2a2e39] rounded-lg py-2.5 px-3 pl-14 text-right text-white font-mono text-sm focus:outline-none focus:border-amber-500 transition-colors"
                  required
                />
              ) : (
                <div className="w-full bg-[#121620] border border-[#2a2e39] rounded-lg py-2.5 px-3 text-right text-gray-400 font-sans text-sm select-none">
                  قیمت آنی و مصلحتی بازار
                </div>
              )}
              <span className="absolute left-3 top-2.5 text-xs text-gray-400 select-none">تومان</span>
            </div>
          </div>

          {/* Advanced Collapsible Section */}
          <div className="border border-[#2a2e39]/50 rounded-lg overflow-hidden bg-[#121620]/30">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex justify-between items-center px-3 py-2 text-xs font-semibold text-gray-300 hover:bg-[#2a2e39]/30 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                امکانات پیشرفته معامله (حد سود/ضرر)
              </span>
              {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showAdvanced && (
              <div className="p-3 border-t border-[#2a2e39]/40 space-y-3 bg-[#131722]/60">
                {/* Leverage option */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-gray-400">
                    <span>انتخاب اهرم معامله (Leverage):</span>
                    <span className="text-[#ffd700] font-bold font-mono">{formatPersian(leverage)}x</span>
                  </div>
                  <div className="flex gap-1.5">
                    {[1, 2, 5, 10].map((lev) => (
                      <button
                        key={`lev-${lev}`}
                        type="button"
                        onClick={() => setLeverage(lev)}
                        className={`flex-1 py-1 rounded text-[10px] font-mono font-bold transition-all ${
                          leverage === lev
                            ? 'bg-indigo-500/20 border border-indigo-500/50 text-indigo-400'
                            : 'bg-[#1e222d] border border-[#2a2e39] text-gray-400 hover:text-gray-200'
                        }`}
                      >
                        {formatPersian(lev)}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Take Profit & Stop Loss Grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 block">حد سود (TP):</label>
                    <input
                      type="number"
                      placeholder="قیمت خروج سود"
                      value={takeProfit}
                      onChange={(e) => setTakeProfit(e.target.value)}
                      className="w-full bg-[#1e222d] border border-[#2a2e39] rounded py-1.5 px-2 text-right text-white font-mono text-[11px] focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 block">حد ضرر (SL):</label>
                    <input
                      type="number"
                      placeholder="قیمت خروج ضرر"
                      value={stopLoss}
                      onChange={(e) => setStopLoss(e.target.value)}
                      className="w-full bg-[#1e222d] border border-[#2a2e39] rounded py-1.5 px-2 text-right text-white font-mono text-[11px] focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Order breakdown calculations */}
          <div className="bg-[#121620] p-3 rounded-lg border border-[#2a2e39] text-xs space-y-2 select-none">
            <div className="flex justify-between">
              <span className="text-gray-400">ارزش کل معامله:</span>
              <span className="font-mono text-white font-semibold">
                {formatPersian(totalValue)} <span className="text-[10px] font-sans text-gray-400">تومان</span>
              </span>
            </div>
            
            <div className="flex justify-between border-t border-[#2a2e39] pt-2">
              <span className="text-gray-400">
                بیعانه تعهدی ({leverage > 1 ? `با اهرم ${formatPersian(leverage)}x` : 'بدون اهرم'}):
              </span>
              <span className="font-mono text-amber-500 font-bold">
                {formatPersian(marginRequired)} <span className="text-[10px] font-sans text-gray-400">تومان</span>
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic green/red side-by-side buttons */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <button
            type="button"
            onClick={() => handleAction('BUY')}
            disabled={numAmount <= 0}
            className="bg-[#00ff88] hover:bg-[#00e676] text-[#131722] font-extrabold py-3.5 px-4 rounded-xl text-xs transition-all duration-200 shadow-[0_4px_12px_rgba(0,255,136,0.15)] active:scale-95 disabled:bg-gray-700 disabled:text-gray-500 disabled:shadow-none flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <span className="text-sm font-black">خرید (Buy)</span>
            {numAmount > 0 && (
              <span className="text-[9px] opacity-80 font-mono tracking-wider">{formatPersian(numAmount, 2)} گرم</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleAction('SELL')}
            disabled={numAmount <= 0}
            className="bg-[#ef5350] hover:bg-[#d32f2f] text-white font-extrabold py-3.5 px-4 rounded-xl text-xs transition-all duration-200 shadow-[0_4px_12px_rgba(239,83,80,0.15)] active:scale-95 disabled:bg-gray-700 disabled:text-gray-500 disabled:shadow-none flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <span className="text-sm font-black">فروش (Sell)</span>
            {numAmount > 0 && (
              <span className="text-[9px] opacity-85 font-mono tracking-wider">{formatPersian(numAmount, 2)} گرم</span>
            )}
          </button>
        </div>
      </div>

      <div className="bg-[#121620] px-4 py-2 border-t border-[#2a2e39] text-[10px] text-gray-400 flex justify-between items-center select-none">
        <span>اعتبار ریالی: <strong className="text-white font-mono">{formatPersian(rialBalance)} ت</strong></span>
        <span>اعتبار طلا: <strong className="text-white font-mono">{formatPersian(goldBalance, 2)} گرم</strong></span>
      </div>
    </div>
  );
}
