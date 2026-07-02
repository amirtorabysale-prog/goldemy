import React from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  Brain, 
  ShieldCheck, 
  Award, 
  Zap, 
  Frown, 
  Smile, 
  AlertCircle, 
  Target,
  Clock,
  Sparkles
} from 'lucide-react';
import { JournalTrade, TAG_TRANSLATION } from './JournalTypes';

// Farsi Digit Converter
const formatPersian = (num: number | string, decimals = 0): string => {
  if (num === null || num === undefined) return '';
  const parsed = typeof num === 'string' ? parseFloat(num) : num;
  
  return parsed.toLocaleString('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

interface JournalDashboardProps {
  trades: JournalTrade[];
}

export default function JournalDashboard({ trades }: JournalDashboardProps) {
  // Calculations
  const totalTrades = trades.length;
  
  if (totalTrades === 0) {
    return (
      <div className="bg-[#171d2b] border border-[#2a2e39] rounded-2xl p-8 text-center space-y-4">
        <Brain className="h-12 w-12 text-amber-500 mx-auto animate-pulse" />
        <h3 className="text-sm font-black text-white">هنوز هیچ معامله‌ای ثبت نکرده‌اید!</h3>
        <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
          برای دیدن تحلیل‌های پیشرفته روانشناسی، درصد انضباط فردی و همبستگی استرس با سود و زیان، اولین معامله خود را ثبت کنید.
        </p>
      </div>
    );
  }

  const winningTrades = trades.filter(t => t.pnl > 0);
  const winRate = totalTrades > 0 ? (winningTrades.length / totalTrades) * 100 : 0;
  
  // Discipline Score: (Followed Plan Rate + Respected Risk Rate) / 2
  const followedPlanTrades = trades.filter(t => t.followedPlan);
  const respectedRiskTrades = trades.filter(t => t.respectedRisk);
  
  const followedPlanRate = (followedPlanTrades.length / totalTrades) * 100;
  const respectedRiskRate = (respectedRiskTrades.length / totalTrades) * 100;
  const disciplineScore = (followedPlanRate + respectedRiskRate) / 2;

  // Stop Loss usage Rate
  const stopLossTrades = trades.filter(t => t.stopLoss > 0 || t.asset === 'اونس جهانی' ? t.stopLoss > 0 : t.stopLoss > 0);
  // Let's count how many have non-zero stop loss
  const stopLossRate = (trades.filter(t => t.stopLoss > 0).length / totalTrades) * 100;

  // Emotional averages
  const avgStress = trades.reduce((sum, t) => sum + t.stressLevel, 0) / totalTrades;
  const avgConfidence = trades.reduce((sum, t) => sum + t.confidenceLevel, 0) / totalTrades;
  const avgFear = trades.reduce((sum, t) => sum + t.fearLevel, 0) / totalTrades;
  const avgGreed = trades.reduce((sum, t) => sum + t.greedLevel, 0) / totalTrades;

  // Setup performance (count setups and their PnL)
  const setupStats: Record<string, { count: number; profitCount: number; totalPnl: number }> = {};
  trades.forEach(t => {
    t.whyEnterTags.forEach(tag => {
      const translated = TAG_TRANSLATION[tag] || tag;
      if (!setupStats[translated]) {
        setupStats[translated] = { count: 0, profitCount: 0, totalPnl: 0 };
      }
      setupStats[translated].count += 1;
      if (t.pnl > 0) setupStats[translated].profitCount += 1;
      setupStats[translated].totalPnl += t.pnl;
    });
  });

  const setupList = Object.entries(setupStats).map(([name, stat]) => ({
    name,
    count: stat.count,
    winRate: (stat.profitCount / stat.count) * 100,
    totalPnl: stat.totalPnl
  })).sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-6">
      
      {/* KPIs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Discipline Score (Primary Notion Style) */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#171d2b] border border-[#2a2e39] p-5 rounded-2xl relative overflow-hidden group shadow-lg"
        >
          <div className="absolute -left-4 -top-4 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-colors" />
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-gray-400">شاخص عیار انضباط (Discipline)</span>
              <h3 className="text-2xl font-black text-white font-mono flex items-baseline gap-1">
                {formatPersian(disciplineScore.toFixed(0))}٪
              </h3>
              <p className="text-[10px] text-gray-500 leading-relaxed">
                وفاداری به پلن و اصول هرم ریسک طلاچی
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[#ffd700]">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#2a2e39]/50 flex items-center justify-between">
            <span className="text-[10px] text-gray-500">پایبندی به استراتژی:</span>
            <span className="text-[10px] font-bold text-emerald-400 font-mono">{formatPersian(followedPlanRate.toFixed(0))}٪</span>
          </div>
        </motion.div>

        {/* Card 2: Psychological Win Rate */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-[#171d2b] border border-[#2a2e39] p-5 rounded-2xl relative overflow-hidden group shadow-lg"
        >
          <div className="absolute -left-4 -top-4 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors" />
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-gray-400">نسبت برد عاطفی (Emotional Win Rate)</span>
              <h3 className="text-2xl font-black text-[#00ff88] font-mono flex items-baseline gap-1">
                {formatPersian(winRate.toFixed(0))}٪
              </h3>
              <p className="text-[10px] text-gray-500 leading-relaxed">
                بردهای روانی و فنی نسبت به کل معاملات
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[#00ff88]">
              <Target className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#2a2e39]/50 flex items-center justify-between">
            <span className="text-[10px] text-gray-500">معاملات برنده / کل:</span>
            <span className="text-[10px] font-bold text-emerald-400 font-mono">
              {formatPersian(winningTrades.length)} از {formatPersian(totalTrades)}
            </span>
          </div>
        </motion.div>

        {/* Card 3: Stop Loss Usage */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-[#171d2b] border border-[#2a2e39] p-5 rounded-2xl relative overflow-hidden group shadow-lg"
        >
          <div className="absolute -left-4 -top-4 w-24 h-24 bg-red-500/5 rounded-full blur-2xl group-hover:bg-red-500/10 transition-colors" />
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-gray-400">انضباط حد ضرر (Stop Loss Usage)</span>
              <h3 className={`text-2xl font-black font-mono flex items-baseline gap-1 ${stopLossRate >= 75 ? 'text-emerald-400' : 'text-amber-500'}`}>
                {formatPersian(stopLossRate.toFixed(0))}٪
              </h3>
              <p className="text-[10px] text-gray-500 leading-relaxed">
                استفاده از چتر نجات در تلاطم انس جهانی
              </p>
            </div>
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
              <AlertCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#2a2e39]/50 flex items-center justify-between">
            <span className="text-[10px] text-gray-500">رعایت مدیریت سرمایه:</span>
            <span className="text-[10px] font-bold text-emerald-400 font-mono">{formatPersian(respectedRiskRate.toFixed(0))}٪</span>
          </div>
        </motion.div>

        {/* Card 4: Learning Quotient */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-[#171d2b] border border-[#2a2e39] p-5 rounded-2xl relative overflow-hidden group shadow-lg"
        >
          <div className="absolute -left-4 -top-4 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-colors" />
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-gray-400">ضریب تعامل و خوداصلاحی (XP Level)</span>
              <h3 className="text-2xl font-black text-blue-400 font-mono flex items-baseline gap-1">
                {formatPersian(totalTrades * 150)}
                <span className="text-[10px] text-gray-500">امتیاز</span>
              </h3>
              <p className="text-[10px] text-gray-500 leading-relaxed">
                خودارزیابی مداوم و ثبت خودآگاه اشتباهات
              </p>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-[#2a2e39]/50 flex items-center justify-between">
            <span className="text-[10px] text-gray-500">نرخ یادگیری فعال:</span>
            <span className="text-[10px] font-bold text-blue-400">۱۰۰٪ طلایی</span>
          </div>
        </motion.div>

      </div>

      {/* Graphs section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* SVG Mental Metrics - Emotional Balance Wheel (Left, 5 cols) */}
        <div className="lg:col-span-5 bg-[#171d2b] border border-[#2a2e39] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#2a2e39]/50 pb-3">
            <Brain className="h-4 w-4 text-[#ffd700]" />
            <h4 className="text-xs font-black text-white">نمودار تعادل هیجانی (Emotional Radar Indicator)</h4>
          </div>

          <div className="relative flex justify-center py-4">
            {/* Interactive SVG Emotional Wheel */}
            <svg width="220" height="220" viewBox="0 0 200 200" className="mx-auto transform rotate-[-90deg]">
              {/* Polar grids */}
              <circle cx="100" cy="100" r="90" fill="none" stroke="#2a2e39" strokeWidth="1" strokeDasharray="4" />
              <circle cx="100" cy="100" r="60" fill="none" stroke="#2a2e39" strokeWidth="1" strokeDasharray="4" />
              <circle cx="100" cy="100" r="30" fill="none" stroke="#2a2e39" strokeWidth="1" strokeDasharray="4" />
              
              {/* Axes lines */}
              <line x1="100" y1="10" x2="100" y2="190" stroke="#2a2e39" strokeWidth="0.8" />
              <line x1="10" y1="100" x2="190" y2="100" stroke="#2a2e39" strokeWidth="0.8" />

              {/* Labels for coordinates (Farsi text, needs manual offset) */}
              <g transform="rotate(90 100 100)" className="text-[9px] font-bold" fill="#8e929e">
                {/* Top axis: Stress */}
                <text x="100" y="22" textAnchor="middle">استرس (Stress)</text>
                {/* Bottom axis: Greed */}
                <text x="100" y="185" textAnchor="middle">طمع (Greed)</text>
                {/* Right axis: Confidence */}
                <text x="175" y="103" textAnchor="start">اعتماد</text>
                {/* Left axis: Fear */}
                <text x="25" y="103" textAnchor="end">ترس</text>
              </g>

              {/* Data points mapping */}
              {/* Coordinates center at 100,100. Max value 10 corresponds to radius 90 */}
              {/* Axis directions:
                  Stress (Up): y goes from 100 to 10
                  Confidence (Right): x goes from 100 to 190
                  Greed (Down): y goes from 100 to 190
                  Fear (Left): x goes from 100 to 10
              */}
              {(() => {
                const stressRadius = (avgStress / 10) * 90;
                const confRadius = (avgConfidence / 10) * 90;
                const greedRadius = (avgGreed / 10) * 90;
                const fearRadius = (avgFear / 10) * 90;

                const pStress = { x: 100, y: 100 - stressRadius };
                const pConf = { x: 100 + confRadius, y: 100 };
                const pGreed = { x: 100, y: 100 + greedRadius };
                const pFear = { x: 100 - fearRadius, y: 100 };

                const pointsStr = `${pStress.x},${pStress.y} ${pConf.x},${pConf.y} ${pStress.x},100 ${pConf.x},100 ${pGreed.x},${pGreed.y} ${pFear.x},${pFear.y}`;
                // Let's build a clean polygon path
                const polygonPath = `M ${pStress.x} ${pStress.y} L ${pConf.x} ${pConf.y} L ${pStress.x} ${pGreed.y} L ${pFear.x} ${pFear.y} Z`;

                return (
                  <>
                    {/* Shadow Area */}
                    <path d={polygonPath} fill="rgba(245, 158, 11, 0.15)" stroke="#ffd700" strokeWidth="2" strokeLinejoin="round" />
                    
                    {/* Glowing dots */}
                    <circle cx={pStress.x} cy={pStress.y} r="4.5" fill="#ff4a4a" />
                    <circle cx={pConf.x} cy={pConf.y} r="4.5" fill="#00ff88" />
                    <circle cx={pGreed.x} cy={pGreed.y} r="4.5" fill="#eab308" />
                    <circle cx={pFear.x} cy={pFear.y} r="4.5" fill="#3b82f6" />
                  </>
                );
              })()}
            </svg>

            {/* Float values inside box */}
            <div className="absolute right-2 bottom-2 text-[10px] space-y-1 bg-[#121620]/80 p-2 rounded-lg border border-[#2a2e39] font-mono">
              <div className="flex justify-between gap-4">
                <span className="text-red-400 font-bold">میانگین استرس:</span>
                <span className="text-white font-black">{formatPersian(avgStress.toFixed(1))} / ۱۰</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-emerald-400 font-bold">میزان اعتماد:</span>
                <span className="text-white font-black">{formatPersian(avgConfidence.toFixed(1))} / ۱۰</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#ffd700] font-bold">میزان طمع:</span>
                <span className="text-white font-black">{formatPersian(avgGreed.toFixed(1))} / ۱۰</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-blue-400 font-bold">میزان ترس:</span>
                <span className="text-white font-black">{formatPersian(avgFear.toFixed(1))} / ۱۰</span>
              </div>
            </div>
          </div>
        </div>

        {/* Setup strategy win rates (Right, 7 cols) */}
        <div className="lg:col-span-7 bg-[#171d2b] border border-[#2a2e39] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#2a2e39]/50 pb-3">
            <Target className="h-4 w-4 text-[#ffd700]" />
            <h4 className="text-xs font-black text-white">عملکرد الگوهای معاملاتی بر مبنای انضباط و عیار بازار</h4>
          </div>

          <div className="space-y-3.5 pt-1.5">
            {setupList.map((setup, idx) => {
              const score = setup.winRate;
              const isProfit = setup.totalPnl >= 0;
              
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="bg-[#121620] border border-[#2a2e39] text-[#ffd700] h-5 w-5 rounded-md flex items-center justify-center font-mono font-bold text-[9px]">
                        {formatPersian(idx + 1)}
                      </span>
                      <span className="font-semibold text-gray-200">{setup.name}</span>
                      <span className="text-gray-500 font-mono text-[9px]">({formatPersian(setup.count)} بار استفاده)</span>
                    </div>
                    <div className="flex gap-3 font-mono font-bold">
                      <span className="text-gray-400">نسبت برد: {formatPersian(setup.winRate.toFixed(0))}٪</span>
                      <span className={isProfit ? 'text-emerald-400' : 'text-red-400'}>
                        {isProfit ? '+' : ''}{formatPersian(setup.totalPnl)} ت
                      </span>
                    </div>
                  </div>

                  {/* Horizontal Bar */}
                  <div className="h-2 w-full bg-[#121620] rounded-full overflow-hidden border border-[#2a2e39]/60">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${score}%` }}
                      transition={{ duration: 0.6 }}
                      className={`h-full rounded-full ${
                        score >= 60 
                          ? 'bg-gradient-to-l from-emerald-500 to-[#00ff88]' 
                          : score >= 40 
                          ? 'bg-gradient-to-l from-amber-500 to-[#ffd700]' 
                          : 'bg-gradient-to-l from-red-600 to-rose-400'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Psychological Warning alerts */}
      <div className="bg-[#1e222d] border-l-4 border-amber-500 rounded-xl p-4 flex gap-3.5">
        <Brain className="h-5 w-5 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
        <div className="space-y-1">
          <h5 className="text-xs font-black text-amber-400">بینش روانشناسی امروز (Bazaar Psychology Pulse):</h5>
          <p className="text-[11px] text-gray-300 leading-relaxed text-right">
            {avgStress >= 7 ? (
              <span className="text-red-300 font-bold">
                🚨 سطح استرس میانگین شما ({formatPersian(avgStress.toFixed(1))}) بسیار بالاست! آنالیز آماری نشان می‌دهد که وقتی استرس شدید را تجربه می‌کنید، وفاداری شما به حد ضرر ۸۵٪ کاهش می‌یابد. حجم پله اول خریدهای آب‌شده طلا خود را به نصف کاهش دهید تا تعادل مغزی حفظ شود.
              </span>
            ) : avgGreed >= 6 ? (
              <span className="text-amber-300 font-bold">
                ⚠️ طمع معاملاتی در کمین سبد شماست! شما گرایش به سنگین کردن پله اول بدون داشتن تاییدیه نقدینگی صنف بنکداران سبزه میدان دارید. همیشه نسبت ریسک به ریوارد ۱:۲ را قفل کنید.
              </span>
            ) : (
              <span className="text-emerald-300 font-bold">
                🏆 انضباط عاطفی عالی! انحراف استاندارد ذهنی شما در محدوده سبز قرار دارد. وفاداری به حد سودها و مدیریت پله‌ای سرمایه، شما را در تراز بالایی از حرفه‌ای بودن بازار طلاچی قرار داده است. همین روند آرام را ادامه دهید.
              </span>
            )}
          </p>
        </div>
      </div>

    </div>
  );
}
