import { TrendingUp, DollarSign, Globe, Target } from "lucide-react";

export default function TickerTapeWidget() {
  return (
    <div className="w-full h-[50px] shrink-0 border-b border-[#2a2e39] bg-[#1e222d] flex items-center justify-between px-6 mb-6 shadow-sm">
      <div className="flex items-center gap-8">
        {/* Market Data Items */}
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#ffd700]" />
          <span className="text-[11px] text-gray-400">انس جهانی:</span>
          <span className="font-mono text-white text-xs font-bold">۲,۳۴۰.۴</span>
        </div>
        <div className="h-4 w-px bg-[#2a2e39]" />
        <div className="flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-[#ffd700]" />
          <span className="text-[11px] text-gray-400">دلار تهران:</span>
          <span className="font-mono text-white text-xs font-bold">۵۸,۹۹۹</span>
        </div>
        <div className="h-4 w-px bg-[#2a2e39]" />
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-[#ffd700]" />
          <span className="text-[11px] text-gray-400">مظنه طلا:</span>
          <span className="font-mono text-white text-xs font-bold">۱۴,۲۶۰,۴۰۴</span>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <span className="text-[9px] font-bold text-[#00ff88] bg-[#00ff88]/10 px-2 py-0.5 rounded-full border border-[#00ff88]/20">
          ● زنده (Live Feed)
        </span>
      </div>
    </div>
  );
}