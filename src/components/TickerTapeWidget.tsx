import { TickerTape } from "react-ts-tradingview-widgets";

export default function TickerTapeWidget() {
  return (
    <div className="w-full border-b border-[#2a2e39] bg-[#131722] overflow-hidden -mx-4 md:-mx-6 mb-6 px-4 md:px-6">
      <TickerTape
        colorTheme="dark"
        displayMode="compact"
        symbols={[
          { proName: "OANDA:XAUUSD", title: "اونس جهانی طلا" },
          { proName: "OANDA:XAGUSD", title: "اونس نقره" },
          { proName: "FX_IDC:USDCNY", title: "دلار / یوان چین" },
          { proName: "BINANCE:BTCUSDT", title: "بیت‌کوین" },
          { proName: "ECONOMICS:USIR", title: "نرخ بهره آمریکا" }
        ]}
      />
    </div>
  );
}