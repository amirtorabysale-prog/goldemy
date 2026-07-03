import { SingleTicker } from "react-ts-tradingview-widgets";

export default function TickerTapeWidget() {
  return (
    <div className="w-full h-[50px] shrink-0 border-b border-[#2a2e39] bg-[#131722] overflow-hidden flex items-center justify-center">
      <SingleTicker symbol="OANDA:XAUUSD" colorTheme="dark" autosize />
    </div>
  );
}