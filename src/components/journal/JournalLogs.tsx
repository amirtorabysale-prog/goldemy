import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Search, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Sliders, 
  ArrowUpRight, 
  ArrowDownRight, 
  Eye, 
  Sparkles, 
  ChevronDown, 
  Smile, 
  Frown, 
  BookOpen, 
  AlertCircle,
  HelpCircle,
  Image,
  Tag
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

interface JournalLogsProps {
  trades: JournalTrade[];
  onDeleteTrade: (id: string) => void;
}

export default function JournalLogs({ trades, onDeleteTrade }: JournalLogsProps) {
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>(trades[0]?.id || null);
  const [assetFilter, setAssetFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [disciplineFilter, setDisciplineFilter] = useState('All'); // 'All' | 'PlanOnly' | 'NoPlanOnly'

  const selectedTrade = trades.find(t => t.id === selectedTradeId);

  // Filter logic
  const filteredTrades = trades.filter(t => {
    if (assetFilter !== 'All' && t.asset !== assetFilter) return false;
    if (typeFilter !== 'All' && t.type !== typeFilter) return false;
    if (disciplineFilter === 'PlanOnly' && !t.followedPlan) return false;
    if (disciplineFilter === 'NoPlanOnly' && t.followedPlan) return false;
    return true;
  });

  // Calculate some mascot advice on-the-fly for custom user trades
  const getDynamicMascotFeedback = (trade: JournalTrade) => {
    if (trade.pnl < 0 && !trade.followedPlan) {
      return `پسر جون! معامله روی ${trade.asset} با ضرر بسته شد چون اسیر طمع شدی و خط مقاومتی بازار رو ندیده گرفتی. وقتی حد ضرر هم نذاشتی یعنی داری سرمایه‌ات رو وسط سبزه میدان آتیش می‌زنی! برو دوباره بخش آکادمی رو مرور کن.`;
    }
    if (trade.pnl > 0 && trade.followedPlan && trade.respectedRisk) {
      return `بنازم به این دست‌فرمون زرگری! معامله اصولی روی ${trade.asset} دقیقا کار بنکدارهای باتجربه بود. نسبت سود عالی، انضباط کامل در هرم ریسک، و خروج با آرامش روان. این معامله نمونه بارز ترید عاقلانه است. آفرین!`;
    }
    if (trade.pnl < 0 && trade.followedPlan) {
      return `اشکالی نداره تریدر صبور! این معامله روی ${trade.asset} به ضرر نشست اما کاملاً طبق برنامه و با مدیریت ریسک درست انجام شد. ضرر جزئی از بازاره، مهم اینه که حساب با فعال شدن حد ضرر منطقی نابود نشد. سرت رو بالا بگیر.`;
    }
    return `معامله متوسط روی ${trade.asset}. استرس تو ${trade.stressLevel} از ۱۰ بود که کمی بالاتر از تعادله. حتما روی تمرین تنفس عمیق کار کن تا هیجان مانع خروج بهینه نشه.`;
  };

  return (
    <div className="space-y-6" dir="rtl">
      
      {/* Filtering Section */}
      <div className="bg-[#171d2b] border border-[#2a2e39] p-4 rounded-2xl flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-wrap gap-3 items-center">
          
          {/* Asset filter */}
          <div className="space-y-1">
            <span className="text-[9px] text-gray-500 font-bold block">نوع دارایی</span>
            <select
              value={assetFilter}
              onChange={(e) => setAssetFilter(e.target.value)}
              className="bg-[#121620] border border-[#2a2e39] h-8 px-2 rounded-lg text-[11px] text-gray-300 font-bold focus:outline-none focus:border-[#ffd700]"
            >
              <option value="All">همه دارایی‌ها</option>
              <option value="طلای آب‌شده">طلای آب‌شده</option>
              <option value="سکه امامی">سکه امامی</option>
              <option value="ربع سکه">ربع سکه</option>
              <option value="طلای ۱۸ عیار">گرم طلای ۱۸ عیار</option>
              <option value="اونس جهانی">اونس جهانی</option>
            </select>
          </div>

          {/* Type filter */}
          <div className="space-y-1">
            <span className="text-[9px] text-gray-500 font-bold block">جهت موقعیت</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-[#121620] border border-[#2a2e39] h-8 px-2 rounded-lg text-[11px] text-gray-300 font-bold focus:outline-none focus:border-[#ffd700]"
            >
              <option value="All">همه موقعیت‌ها</option>
              <option value="BUY">فقط خریدهای تعهدی</option>
              <option value="SELL">فقط فروش‌های تعهدی</option>
            </select>
          </div>

          {/* Discipline filter */}
          <div className="space-y-1">
            <span className="text-[9px] text-gray-500 font-bold block">رعایت انضباط</span>
            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="bg-[#121620] border border-[#2a2e39] h-8 px-2 rounded-lg text-[11px] text-gray-300 font-bold focus:outline-none focus:border-[#ffd700]"
            >
              <option value="All">تمام رفتارها</option>
              <option value="PlanOnly">فقط باوفا به پلن</option>
              <option value="NoPlanOnly">فقط نقض کنندگان پلن</option>
            </select>
          </div>

        </div>

        <div className="text-[11px] text-gray-500">
          یافت شده: <span className="text-[#ffd700] font-bold font-mono">{formatPersian(filteredTrades.length)}</span> معامله
        </div>
      </div>

      {/* Main split grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Trades list (Notion Style clean list - 5 Columns) */}
        <div className="lg:col-span-5 bg-[#171d2b] border border-[#2a2e39] rounded-2xl overflow-hidden shadow-lg space-y-2 p-3">
          <div className="px-3 py-2 border-b border-[#2a2e39]/40 flex justify-between items-center text-[11px] text-gray-400">
            <span className="font-bold">لیست وقایع ترید</span>
            <span>انتخاب ترید جهت بازبینی</span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {filteredTrades.length === 0 ? (
              <div className="py-12 text-center text-gray-600 text-xs">
                هیچ تراکنشی با فیلترهای بالا یافت نشد.
              </div>
            ) : (
              filteredTrades.map((trade) => {
                const isBuy = trade.type === 'BUY';
                const isProfit = trade.pnl >= 0;
                const isSelected = selectedTradeId === trade.id;

                return (
                  <div
                    key={trade.id}
                    onClick={() => setSelectedTradeId(trade.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all duration-200 text-right space-y-2 ${
                      isSelected 
                        ? 'bg-amber-500/10 border-amber-500/80 shadow-md' 
                        : 'bg-[#121620]/40 border-[#2a2e39]/60 hover:bg-[#121620]/80'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[10px]">
                      <div className="flex items-center gap-1.5 font-bold">
                        <Calendar className="h-3 w-3 text-gray-500" />
                        <span className="text-gray-400">{trade.date}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold ${
                          isBuy ? 'bg-emerald-500/10 text-[#00ff88]' : 'bg-red-500/10 text-red-400'
                        }`}>
                          {isBuy ? 'خرید' : 'فروش'}
                        </span>
                      </div>
                      <span className={`font-mono font-bold ${isProfit ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isProfit ? '+' : ''}{formatPersian(trade.pnl)} ت
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs font-bold">
                      <span className="text-white">{trade.asset}</span>
                      <span className="text-gray-500 font-mono text-[10px]">{formatPersian(trade.amount)} واحد</span>
                    </div>

                    <div className="flex justify-between items-center text-[9px] border-t border-[#2a2e39]/30 pt-1.5 text-gray-500">
                      <div className="flex gap-1.5">
                        {trade.followedPlan ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-0.5">✔ وفادار به پلن</span>
                        ) : (
                          <span className="text-red-400 font-bold flex items-center gap-0.5">✘ نقض پلن</span>
                        )}
                        <span>•</span>
                        <span>لوریج: {formatPersian(trade.leverage)}x</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteTrade(trade.id);
                          if (selectedTradeId === trade.id) {
                            setSelectedTradeId(null);
                          }
                        }}
                        className="text-gray-600 hover:text-red-400 transition-colors p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Trade Details side panel Explorer (7 Columns) */}
        <div className="lg:col-span-7 bg-[#171d2b] border border-[#2a2e39] rounded-2xl p-5 shadow-lg relative min-h-[500px]">
          
          <AnimatePresence mode="wait">
            {selectedTrade ? (
              <motion.div
                key={selectedTrade.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-5 text-right"
              >
                {/* Header */}
                <div className="flex justify-between items-start border-b border-[#2a2e39]/50 pb-3">
                  <div>
                    <span className="text-[10px] bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded-full font-bold">
                      آنالیز تخصصی روانشناسی
                    </span>
                    <h3 className="text-sm font-black text-white mt-1.5 flex items-center gap-2">
                      <BookOpen className="h-4.5 w-4.5 text-[#ffd700]" />
                      کالبدشکافی معامله {selectedTrade.asset} - {selectedTrade.date}
                    </h3>
                  </div>
                  <div className={`p-3 rounded-2xl text-xs font-black font-mono ${
                    selectedTrade.pnl >= 0 ? 'bg-[#00ff88]/10 text-[#00ff88]' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {selectedTrade.pnl >= 0 ? '+' : ''}{formatPersian(selectedTrade.pnl)} ت
                  </div>
                </div>

                {/* Grid stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#121620]/40 p-4 rounded-xl border border-[#2a2e39]/50">
                  <div>
                    <span className="text-[9px] text-gray-500 block">قیمت ورود (پله)</span>
                    <span className="text-white text-xs font-bold font-mono">{formatPersian(selectedTrade.entryPrice)} ت</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 block">قیمت تسویه نهایی</span>
                    <span className="text-white text-xs font-bold font-mono">{formatPersian(selectedTrade.exitPrice)} ت</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 block">حد ضرر (SL)</span>
                    <span className="text-[#ff4a4a] text-xs font-bold font-mono">
                      {selectedTrade.stopLoss > 0 ? `${formatPersian(selectedTrade.stopLoss)} ت` : 'تنظیم نشده ✘'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 block">حد سود (TP)</span>
                    <span className="text-emerald-400 text-xs font-bold font-mono">
                      {selectedTrade.takeProfit > 0 ? `${formatPersian(selectedTrade.takeProfit)} ت` : 'تنظیم نشده'}
                    </span>
                  </div>
                </div>

                {/* Setup Tags & Duration */}
                <div className="flex flex-wrap gap-4 items-center justify-between text-xs bg-[#121620]/20 p-3 rounded-xl border border-[#2a2e39]/30">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 text-[10px] font-bold">الگوهای ورودی:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedTrade.whyEnterTags.map((tag) => (
                        <span key={tag} className="bg-amber-500/10 border border-amber-500/20 text-[#ffd700] text-[9.5px] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                          <Tag className="h-2.5 w-2.5 text-[#ffd700]" />
                          {TAG_TRANSLATION[tag] || tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-400 text-[10px] font-mono font-bold">
                    <Clock className="h-3.5 w-3.5 text-gray-500" />
                    <span>مدت ماندگاری: {selectedTrade.duration}</span>
                  </div>
                </div>

                {/* Psychological evaluations */}
                <div className="space-y-3.5 bg-[#121620]/60 p-4 rounded-xl border border-[#2a2e39]/60">
                  <h4 className="text-[11px] font-black text-white flex items-center gap-1.5 border-r-2 border-blue-500 pr-2">
                    ارزیابی تنش و استرس (Psychology Dashboard)
                  </h4>
                  
                  <div className="grid grid-cols-2 gap-4">
                    {/* Stress slider status */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-red-400">میزان استرس روانی:</span>
                        <span className="text-white font-mono">{formatPersian(selectedTrade.stressLevel)} / ۱۰</span>
                      </div>
                      <div className="h-1.5 bg-[#171d2b] rounded-full overflow-hidden">
                        <div className="h-full bg-red-500 rounded-full" style={{ width: `${selectedTrade.stressLevel * 10}%` }} />
                      </div>
                    </div>

                    {/* Confidence */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-emerald-400">اعتماد به نفس فردی:</span>
                        <span className="text-white font-mono">{formatPersian(selectedTrade.confidenceLevel)} / ۱۰</span>
                      </div>
                      <div className="h-1.5 bg-[#171d2b] rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${selectedTrade.confidenceLevel * 10}%` }} />
                      </div>
                    </div>

                    {/* Fear */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-blue-400">سطح ترس عاطفی:</span>
                        <span className="text-white font-mono">{formatPersian(selectedTrade.fearLevel)} / ۱۰</span>
                      </div>
                      <div className="h-1.5 bg-[#171d2b] rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${selectedTrade.fearLevel * 10}%` }} />
                      </div>
                    </div>

                    {/* Greed */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-amber-500">سطح طمع ذهنی:</span>
                        <span className="text-white font-mono">{formatPersian(selectedTrade.greedLevel)} / ۱۰</span>
                      </div>
                      <div className="h-1.5 bg-[#171d2b] rounded-full overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: `${selectedTrade.greedLevel * 10}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Yes/No visual states */}
                  <div className="grid grid-cols-3 gap-3 pt-2 text-[10px] border-t border-[#2a2e39]/40">
                    <div className="flex items-center gap-1.5 justify-center py-2 rounded-lg bg-[#121620] border border-[#2a2e39]/40">
                      {selectedTrade.followedPlan ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-400" />
                      )}
                      <span className="font-bold text-gray-300">وفاداری به پلن</span>
                    </div>

                    <div className="flex items-center gap-1.5 justify-center py-2 rounded-lg bg-[#121620] border border-[#2a2e39]/40">
                      {selectedTrade.respectedRisk ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-400" />
                      )}
                      <span className="font-bold text-gray-300">مدیریت هرم ریسک</span>
                    </div>

                    <div className="flex items-center gap-1.5 justify-center py-2 rounded-lg bg-[#121620] border border-[#2a2e39]/40">
                      {selectedTrade.takeAgain ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-400" />
                      )}
                      <span className="font-bold text-gray-300">تکرار مجدد</span>
                    </div>
                  </div>
                </div>

                {/* screenshot image (if uploaded) */}
                {selectedTrade.screenshotUrl && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] text-gray-500 font-bold block">چارت ضمیمه شده معامله</span>
                    <div className="border border-[#2a2e39] rounded-xl overflow-hidden max-w-sm">
                      <img src={selectedTrade.screenshotUrl} alt="Chart Snapshot" className="w-full h-28 object-cover opacity-90" />
                    </div>
                  </div>
                )}

                {/* Self Reflections */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-[#1e222d] border border-[#2a2e39]/60 rounded-xl space-y-1">
                    <span className="text-[10px] font-black text-red-400 block">بزرگ‌ترین اشتباه من:</span>
                    <p className="text-xs text-gray-300 leading-relaxed italic">« {selectedTrade.biggestMistake || 'اشتباهی نداشتم، معامله طبق سیستم بسته شد.'} »</p>
                  </div>
                  <div className="p-3 bg-[#1e222d] border border-[#2a2e39]/60 rounded-xl space-y-1">
                    <span className="text-[10px] font-black text-emerald-400 block">درس طلایی آموخته شده:</span>
                    <p className="text-xs text-gray-300 leading-relaxed italic">« {selectedTrade.whatLearned} »</p>
                  </div>
                </div>

                {/* Advisor mascot quote */}
                <div className="p-4 bg-[#121620] rounded-2xl border-r-4 border-amber-500 flex gap-3.5 items-start">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center border border-amber-500/20 shrink-0">
                    <Sparkles className="h-5 w-5 text-amber-500 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-amber-400 font-black block">حکم استاد طلاچی برای این پله:</span>
                    <p className="text-xs text-gray-200 leading-relaxed font-semibold italic">« {getDynamicMascotFeedback(selectedTrade)} »</p>
                  </div>
                </div>

              </motion.div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-24 select-none text-gray-500">
                <AlertCircle className="h-10 w-10 text-gray-600 animate-pulse" />
                <h4 className="text-sm font-black text-gray-400">هیچ معامله‌ای برای بررسی وجود ندارد.</h4>
                <p className="text-xs text-gray-600">ابتدا یک ترید در لیست روبرو انتخاب کنید، یا از طریق دکمه بالا معامله جدیدی ثبت کنید.</p>
              </div>
            )}
          </AnimatePresence>

        </div>

      </div>

    </div>
  );
}
