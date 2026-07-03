import { AdvancedRealTimeChart } from "react-ts-tradingview-widgets";

export default function TradingViewWidget() {
  return (
    <div className="w-full h-full">
      <AdvancedRealTimeChart
        symbol="OANDA:XAUUSD"
        theme="dark"
        autosize={true}
        allow_symbol_change={true}
        save_image={false}
        hide_side_toolbar={false}
        locale="fa_IR"
        timezone="Asia/Tehran"
      />
    </div>
  );
}