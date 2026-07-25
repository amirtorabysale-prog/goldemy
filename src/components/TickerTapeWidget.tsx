import { TrendingUp, DollarSign, Target, RefreshCw } from "lucide-react";
import { useState, useEffect } from "react";

/**
 * 🟢 TickerTapeWidget - Live Prices
 * TSETMC (طلا)، Metals.live (اونس)، ExchangeRate (دلار)
 * ہر 10 سیکنڈ تازہ شدہ، دقیق قیمتیں
 */
export default function TickerTapeWidget() {
  const [prices, setPrices] = useState({
    maznePrice: 4250000,
    goldSpot: 2340.0,
    usdIrtPrice: 59000,
    lastUpdate: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [priceColors, setPriceColors] = useState({
    mazne: "#ffffff",
    spot: "#ffffff",
    usd: "#ffffff",
  });

  const prevPrices = React.useRef(prices);

  /**
   * 📡 حقیقی قیمتیں سرور سے لیں
   */
  const fetchLivePrices = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch("/api/live-prices");
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const json = await response.json();

      if (json.success && json.data) {
        const newPrices = {
          maznePrice: Math.round(json.data.maznePrice),
          goldSpot: parseFloat(json.data.goldSpot),
          usdIrtPrice: Math.round(json.data.usdIrtPrice),
          lastUpdate: json.data.lastUpdate || new Date().toLocaleString("fa-IR"),
        };

        // تبدیلیوں کو رنگین کریں (سبز = اوپر، سرخ = نیچے)
        const colors: any = { mazne: "#ffffff", spot: "#ffffff", usd: "#ffffff" };

        if (newPrices.maznePrice > prevPrices.current.maznePrice) {
          colors.mazne = "#00ff88"; // Green
        } else if (newPrices.maznePrice < prevPrices.current.maznePrice) {
          colors.mazne = "#ef5350"; // Red
        }

        if (newPrices.goldSpot > prevPrices.current.goldSpot) {
          colors.spot = "#00ff88";
        } else if (newPrices.goldSpot < prevPrices.current.goldSpot) {
          colors.spot = "#ef5350";
        }

        if (newPrices.usdIrtPrice > prevPrices.current.usdIrtPrice) {
          colors.usd = "#00ff88";
        } else if (newPrices.usdIrtPrice < prevPrices.current.usdIrtPrice) {
          colors.usd = "#ef5350";
        }

        setPriceColors(colors);
        setPrices(newPrices);
        prevPrices.current = newPrices;

        // رنگ کو 800ms بعد سفید کریں
        setTimeout(() => {
          setPriceColors({ mazne: "#ffffff", spot: "#ffffff", usd: "#ffffff" });
        }, 800);
      }

      setIsLoading(false);
    } catch (err: any) {
      console.error("[TickerTape] Error fetching prices:", err.message);
      setError(err.message);
      setIsLoading(false);
    }
  };

  // شروع میں ایک بار لیں
  useEffect(() => {
    fetchLivePrices();
  }, []);

  // ہر 10 سیکنڈ میں خودکار تازہ‌کاری
  useEffect(() => {
    const interval = setInterval(() => {
      fetchLivePrices();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  /**
   * 📌 فارمیٹ کردہ قیمتیں (فارسی اعداد)
   */
  const formatPrice = (num: number, decimals = 0) => {
    return new Intl.NumberFormat("fa-IR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
  };

  return (
    <div className="w-full h-auto border-b border-[#2a2e39] bg-gradient-to-r from-[#1e222d] via-[#1a1e27] to-[#1e222d] flex flex-col gap-3 px-6 py-3 shadow-sm">
      {/* ۱. ردیف - قیمتیں */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-8 flex-wrap">
          {/* انس جهانی */}
          <div className="flex items-center gap-2 hover:bg-[#2a2e39]/50 px-2 py-1 rounded transition">
            <TrendingUp className="h-4 w-4 text-[#ffd700]" />
            <span className="text-[11px] text-gray-400">📈 انس جهانی (USD):</span>
            <span
              className="font-mono text-xs font-bold transition-colors duration-200"
              style={{ color: priceColors.spot }}
            >
              ${formatPrice(prices.goldSpot, 2)}
            </span>
          </div>

          <div className="h-4 w-px bg-[#2a2e39]/50" />

          {/* دلار تهران */}
          <div className="flex items-center gap-2 hover:bg-[#2a2e39]/50 px-2 py-1 rounded transition">
            <DollarSign className="h-4 w-4 text-[#ffd700]" />
            <span className="text-[11px] text-gray-400">💵 دلار (ریالی):</span>
            <span
              className="font-mono text-xs font-bold transition-colors duration-200"
              style={{ color: priceColors.usd }}
            >
              {formatPrice(prices.usdIrtPrice)} ت
            </span>
          </div>

          <div className="h-4 w-px bg-[#2a2e39]/50" />

          {/* مظنه طلا */}
          <div className="flex items-center gap-2 hover:bg-[#2a2e39]/50 px-2 py-1 rounded transition">
            <Target className="h-4 w-4 text-[#ffd700]" />
            <span className="text-[11px] text-gray-400">🏆 طلا (ریالی/گ):</span>
            <span
              className="font-mono text-xs font-bold transition-colors duration-200"
              style={{ color: priceColors.mazne }}
            >
              {formatPrice(prices.maznePrice)} ت
            </span>
          </div>
        </div>

        {/* تازہ‌کاری بٹن */}
        <div className="flex items-center gap-2">
          <button
            onClick={fetchLivePrices}
            disabled={isLoading}
            className="p-1 hover:bg-[#2a2e39] rounded transition disabled:opacity-50"
            title="تازہ‌کاری"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#ffd700] ${isLoading ? "animate-spin" : ""}`}
            />
          </button>

          <span className="text-[9px] font-bold text-[#00ff88] bg-[#00ff88]/10 px-2 py-0.5 rounded-full border border-[#00ff88]/20">
            ● {isLoading ? "...بروز‌رسانی" : "زنده"}
          </span>
        </div>
      </div>

      {/* ۲. ردیف - معلومات */}
      <div className="flex items-center justify-between text-[9px] text-gray-500">
        <div className="flex items-center gap-4">
          <span>⏰ آخری بروز‌رسانی: {prices.lastUpdate}</span>
          <span className="text-[#00ff88]">✓ منابع: TSETMC + Metals.live + ExchangeRate</span>
        </div>
        {error && (
          <span className="text-red-400 animate-pulse">⚠️ {error}</span>
        )}
      </div>
    </div>
  );
}

// import React حد ود اول میں شامل کریں
import React from "react";

