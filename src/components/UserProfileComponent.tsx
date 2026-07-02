import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserState } from '../types.js';
import { 
  User, 
  Wallet, 
  Coins, 
  Award, 
  Flame, 
  Settings, 
  RefreshCw, 
  LogOut, 
  ChevronLeft, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  History,
  Shield,
  Smartphone,
  Mail,
  Zap,
  CheckCircle2
} from 'lucide-react';

interface UserProfileComponentProps {
  userState: UserState;
  globalXp: number;
  userPhone: string;
  userEmail: string;
  onResetAccount: () => void;
  onDeposit: (amount: number) => void;
  currentPrice?: number;
  onLogout: () => void;
  addToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

export default function UserProfileComponent({
  userState,
  globalXp,
  userPhone,
  userEmail,
  onResetAccount,
  onDeposit,
  currentPrice = 4250000,
  onLogout,
  addToast,
}: UserProfileComponentProps) {
  const [depositAmount, setDepositAmount] = useState<string>('50000000'); // Default 50M Tomans

  // Helper to format Persian numbers
  const formatPersian = (num: number, decimals = 0) => {
    return new Intl.NumberFormat('fa-IR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
  };

  // Determine Level and Title based on XP
  const getLevelInfo = (xp: number) => {
    if (xp >= 3000) {
      return {
        level: 4,
        title: 'امیر بازار طلا (طلایی)',
        icon: '👑',
        nextLevelXp: 5000,
        prevLevelXp: 3000,
        progressColor: 'from-amber-500 via-yellow-400 to-amber-600',
        badgeBg: 'bg-amber-500/10 border-amber-500/30 text-amber-400'
      };
    } else if (xp >= 2200) {
      return {
        level: 3,
        title: 'معامله‌گر مجرب (پلاتینیوم)',
        icon: '💎',
        nextLevelXp: 3000,
        prevLevelXp: 2200,
        progressColor: 'from-blue-500 via-indigo-400 to-purple-600',
        badgeBg: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
      };
    } else if (xp >= 1500) {
      return {
        level: 2,
        title: 'کارآموز بازار (نقره‌ای)',
        icon: '🥈',
        nextLevelXp: 2200,
        prevLevelXp: 1500,
        progressColor: 'from-slate-400 to-zinc-300',
        badgeBg: 'bg-slate-500/10 border-slate-500/30 text-slate-300'
      };
    } else {
      return {
        level: 1,
        title: 'ترید نوپای حجره (برنزی)',
        icon: '🥉',
        nextLevelXp: 1500,
        prevLevelXp: 0,
        progressColor: 'from-orange-500 to-amber-600',
        badgeBg: 'bg-orange-500/10 border-orange-500/30 text-orange-400'
      };
    }
  };

  const levelInfo = getLevelInfo(globalXp);

  // Calculate dynamic Virtual Equity
  const goldValuation = userState.goldBalance * currentPrice;
  const totalEquity = userState.rialBalance + goldValuation + userState.pnl;

  // Handle deposit
  const handleDepositClick = () => {
    const amount = parseFloat(depositAmount);
    if (amount > 0) {
      onDeposit(amount);
      addToast(`مبلغ ${formatPersian(amount)} تومان با موفقیت به حساب شما شارژ شد.`, 'success');
    }
  };

  // Completed trades metrics
  const completedTrades = userState.completedTrades || [];
  const totalTradesCount = completedTrades.length;
  const profitableTrades = completedTrades.filter(t => t.pnl > 0);
  const winRate = totalTradesCount > 0 
    ? Math.round((profitableTrades.length / totalTradesCount) * 100) 
    : 0;

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* 1. MAIN PROFILE CARD */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#1e1b4b] via-[#311042] to-[#111827] p-6 md:p-8 border border-purple-500/20 shadow-[0_10px_35px_rgba(147,51,234,0.15)]">
        <div className="absolute inset-0 bg-grid-white/[0.03] pointer-events-none" />
        <div className="absolute -top-12 -left-12 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
          
          {/* Avatar and Account info */}
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-right w-full md:w-auto">
            <div className="relative group shrink-0">
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 opacity-80 blur group-hover:opacity-100 transition duration-300" />
              <img 
                src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150" 
                alt="کاربر گلدِمی" 
                className="relative w-20 h-20 rounded-2xl object-cover border-2 border-purple-400"
              />
              <div className="absolute -bottom-2 -left-2 bg-gradient-to-r from-yellow-400 to-amber-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full shadow-md flex items-center gap-0.5">
                <Flame className="h-3 w-3 fill-slate-950" />
                <span>فعال</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <h2 className="text-xl font-black text-white">پروفایل کاربری شما در Goldemy</h2>
                <span className={`text-[10px] px-2.5 py-0.5 rounded-full border self-center sm:self-auto ${levelInfo.badgeBg} font-bold font-sans`}>
                  {levelInfo.icon} {levelInfo.title}
                </span>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 pt-1 text-xs text-gray-400">
                <div className="flex items-center justify-center sm:justify-start gap-1">
                  <Smartphone className="h-3.5 w-3.5 text-purple-400" />
                  <span className="font-mono">{userPhone || '۰۹۱۲۳۴۵۶۷۸۹'}</span>
                </div>
                <div className="flex items-center justify-center sm:justify-start gap-1">
                  <Mail className="h-3.5 w-3.5 text-purple-400" />
                  <span className="font-mono">{userEmail || 'user@goldemy.ir'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Level Details */}
          <div className="bg-slate-900/60 border border-[#2a2e39] rounded-2xl p-4 min-w-[200px] text-center sm:text-right shrink-0">
            <span className="text-[10px] text-amber-400 font-bold block uppercase tracking-wider">سطح آکادمیک فعلی</span>
            <span className="text-sm font-black text-white block mt-0.5">سطح {levelInfo.level} - صنف طلا</span>
            <span className="text-[11px] text-purple-300 font-semibold block mt-1">مجموع امتیاز: {formatPersian(globalXp)} XP</span>
          </div>

        </div>

        {/* XP PROGRESS BAR */}
        <div className="mt-6 pt-4 border-t border-purple-500/10 space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-gray-400">پیشرفت تا سطح بعدی</span>
            <span className="text-purple-300 font-bold font-mono">
              {formatPersian(globalXp)} / {formatPersian(levelInfo.nextLevelXp)} XP
            </span>
          </div>
          <div className="h-3 w-full bg-[#111827] rounded-full overflow-hidden p-0.5 border border-purple-500/20">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(((globalXp - levelInfo.prevLevelXp) / (levelInfo.nextLevelXp - levelInfo.prevLevelXp)) * 100, 100)}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className={`h-full bg-gradient-to-r ${levelInfo.progressColor} rounded-full`}
            />
          </div>
          <p className="text-[10px] text-pink-300 text-left font-medium">
            {globalXp >= 3000 ? (
              '✨ شما در بالاترین سطح شبیه‌ساز (امیر بازار) قرار دارید!'
            ) : (
              `✨ تنها ${formatPersian(levelInfo.nextLevelXp - globalXp)} امتیاز دیگر تا سطح بعدی باقی مانده است.`
            )}
          </p>
        </div>

      </div>

      {/* 2. THREE-COLUMN REAL-TIME BALANCE OVERVIEW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Rial Wallet Card */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 relative overflow-hidden group hover:border-indigo-500/30 transition-all shadow-lg flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <span className="text-xs text-gray-400 font-semibold">موجودی نقدی ریالی (مارجین آزاد)</span>
            <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black font-mono text-white tracking-tight leading-none">
              {formatPersian(userState.rialBalance)} <span className="text-xs font-sans text-gray-400 font-normal">تومان</span>
            </h3>
            <p className="text-[10px] text-gray-500 mt-2">نقدینگی در دسترس برای معاملات تعهدی و نوسان‌گیری.</p>
          </div>
        </div>

        {/* Gold Wallet Card */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 relative overflow-hidden group hover:border-[#ffd700]/30 transition-all shadow-lg flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <span className="text-xs text-gray-400 font-semibold">موجودی طلای آبشده (کیف پول)</span>
            <div className="p-2 bg-amber-500/10 rounded-xl text-[#ffd700]">
              <Coins className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black font-mono text-[#ffd700] tracking-tight leading-none">
              {formatPersian(userState.goldBalance, 2)} <span className="text-xs font-sans text-gray-400 font-normal">گرم</span>
            </h3>
            <p className="text-[10px] text-gray-500 mt-2">سرمایه ذخیره‌شده طلایی شما در کارگاه مجازی گلدِمی.</p>
          </div>
        </div>

        {/* Valuation Card */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 relative overflow-hidden group hover:border-purple-500/30 transition-all shadow-lg flex flex-col justify-between">
          <div className="absolute top-0 left-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <span className="text-xs text-gray-400 font-semibold">ارزش خالص کل دارایی‌ها (Equity)</span>
            <div className="p-2 bg-purple-500/10 rounded-xl text-purple-400">
              <Zap className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black font-mono text-purple-400 tracking-tight leading-none">
              {formatPersian(totalEquity)} <span className="text-xs font-sans text-gray-400 font-normal">تومان</span>
            </h3>
            <p className="text-[10px] text-gray-500 mt-2">ارزش روز کل حساب با محاسبه سود و زیان معاملات باز.</p>
          </div>
        </div>

      </div>

      {/* 3. PERFORMANCE STATISTICS & CONTROL BOARD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left column: Historical Trades & Statistics (8 cols) */}
        <div className="lg:col-span-8 bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-xl space-y-6">
          
          <div className="flex justify-between items-center border-b border-[#2a2e39] pb-4">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-purple-400" />
              <h3 className="text-sm font-bold text-white">تاریخچه کامل معاملات انجام شده</h3>
            </div>
            <span className="text-[10px] font-mono text-gray-500">
              تعداد کل معاملات: {formatPersian(totalTradesCount)}
            </span>
          </div>

          {completedTrades.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-gray-500">
              <div className="w-12 h-12 rounded-full bg-[#131722] flex items-center justify-center mb-3">
                <History className="h-6 w-6 text-gray-600" />
              </div>
              <p className="text-xs font-bold text-gray-400">تاریخچه‌ای ثبت نشده است</p>
              <p className="text-[10px] text-gray-500 max-w-xs mt-1">
                برای ثبت تاریخچه و شروع ساخت گزارش تریدینگی، وارد ترمینال شده و اولین پوزیشن طلای خود را معامله و تسویه کنید.
              </p>
            </div>
          ) : (
            <div className="w-full">
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-[#2a2e39] text-gray-400 pb-2">
                      <th className="pb-3">نوع معامله</th>
                      <th className="pb-3">حجم (گرم)</th>
                      <th className="pb-3">نرخ ورود (تومان)</th>
                      <th className="pb-3">نرخ خروج (تومان)</th>
                      <th className="pb-3 text-left">سود / زیان (PnL)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2e39]/40">
                    {completedTrades.slice().reverse().map((trade) => {
                      const isBuy = trade.type === 'BUY';
                      return (
                        <tr key={trade.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-2.5">
                            <span className={`font-semibold ${isBuy ? 'text-emerald-400' : 'text-red-400'}`}>
                              {isBuy ? 'خرید تعهدی' : 'فروش تعهدی'}
                            </span>
                          </td>
                          <td className="py-2.5 font-mono text-white">{formatPersian(trade.amount, 2)} گرم</td>
                          <td className="py-2.5 font-mono text-gray-400">{formatPersian(trade.entryPrice)}</td>
                          <td className="py-2.5 font-mono text-gray-400">{formatPersian(trade.exitPrice)}</td>
                          <td className={`py-2.5 font-mono text-left font-bold ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {trade.pnl >= 0 ? '+' : ''}{formatPersian(trade.pnl)} تومان
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List View */}
              <div className="md:hidden space-y-3">
                {completedTrades.slice().reverse().map((trade) => {
                  const isBuy = trade.type === 'BUY';
                  return (
                    <div key={trade.id} className="bg-[#131722]/60 border border-[#2a2e39]/60 rounded-xl p-3 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className={`font-bold ${isBuy ? 'text-emerald-400' : 'text-red-400'}`}>
                          {isBuy ? 'خرید تعهدی' : 'فروش تعهدی'}
                        </span>
                        <span className={`font-mono font-bold ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {trade.pnl >= 0 ? '+' : ''}{formatPersian(trade.pnl)} ت
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[10px] text-gray-400 font-mono">
                        <div>
                          <span className="text-gray-500 block text-right">حجم:</span>
                          <span className="text-white font-semibold block text-right">{formatPersian(trade.amount, 2)} گرم</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block text-right">ورود:</span>
                          <span className="text-gray-300 block text-right">{formatPersian(trade.entryPrice)}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 block text-right">خروج:</span>
                          <span className="text-gray-300 block text-right">{formatPersian(trade.exitPrice)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#2a2e39]/60">
            <div className="bg-[#131722] p-3 rounded-2xl border border-[#2a2e39]/60 text-center">
              <span className="text-[10px] text-gray-500 block mb-1">نسبت برد (Win Rate)</span>
              <span className="text-base font-black font-mono text-emerald-400">{formatPersian(winRate)}%</span>
            </div>
            <div className="bg-[#131722] p-3 rounded-2xl border border-[#2a2e39]/60 text-center">
              <span className="text-[10px] text-gray-500 block mb-1">کل معاملات بسته شده</span>
              <span className="text-base font-black font-mono text-white">{formatPersian(totalTradesCount)}</span>
            </div>
            <div className="bg-[#131722] p-3 rounded-2xl border border-[#2a2e39]/60 text-center">
              <span className="text-[10px] text-gray-500 block mb-1">پوزیشن‌های پرسود</span>
              <span className="text-base font-black font-mono text-[#00ff88]">{formatPersian(profitableTrades.length)}</span>
            </div>
            <div className="bg-[#131722] p-3 rounded-2xl border border-[#2a2e39]/60 text-center">
              <span className="text-[10px] text-gray-500 block mb-1">سیستم امنیتی حساب</span>
              <span className="text-xs font-black text-blue-400 flex items-center justify-center gap-0.5 mt-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>فعال و امن</span>
              </span>
            </div>
          </div>

        </div>

        {/* Right column: Action Tools & Controls (4 cols) */}
        <div className="lg:col-span-4 bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-xl space-y-6 flex flex-col justify-between">
          
          <div className="space-y-4">
            <div className="border-b border-[#2a2e39] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Settings className="h-4.5 w-4.5 text-[#ffd700]" />
                <span>امور مالی و کنترل شبیه‌ساز</span>
              </h3>
              <p className="text-[10px] text-gray-400 mt-1">تزریق نقدینگی، بازیابی یا خروج ایمن از حساب دمو.</p>
            </div>

            {/* QUICK DEPOSIT BLOCK */}
            <div className="bg-[#131722] p-4 rounded-2xl border border-[#2a2e39]/80 space-y-3">
              <span className="text-xs font-bold text-white block">شارژ فوری دارایی شبیه‌ساز (فرضی):</span>
              <div className="flex gap-2">
                <input 
                  type="number" 
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="مبلغ به تومان"
                  className="flex-1 bg-[#1c2030] text-white font-mono text-xs font-bold px-3 py-2 rounded-xl border border-[#2a2e39] focus:outline-none focus:border-purple-500 text-center"
                />
                <button
                  onClick={handleDepositClick}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-4 py-2 rounded-xl cursor-pointer transition-all flex items-center gap-1 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>واریز</span>
                </button>
              </div>
              <p className="text-[9px] text-gray-500 leading-normal">
                این عملیات کاملاً دمو بوده و جهت شبیه‌سازی سرمایه‌گذاری سنگین در بازار واقعی طلا استفاده می‌شود.
              </p>
            </div>

            {/* RESET ACCOUNT BLOCK */}
            <div className="p-4 bg-yellow-500/5 border border-yellow-500/10 rounded-2xl space-y-2">
              <span className="text-xs font-bold text-yellow-500 flex items-center gap-1">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '4s' }} />
                <span>بازنشانی کامل حساب کاربری (ریست)</span>
              </span>
              <p className="text-[10px] text-gray-400 leading-relaxed">
                با زدن دکمه زیر، تمام پوزیشن‌های باز، سفارشات فعال و تاریخچه ترید شما حذف شده و سرمایه مجازی روی ۵۰۰ میلیون تومان بازنشانی خواهد شد.
              </p>
              <button
                onClick={() => {
                  onResetAccount();
                  addToast('حساب معاملاتی با موفقیت ریست و روی ۵۰۰ میلیون تومان ست شد.', 'info');
                }}
                className="w-full bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500 border border-yellow-500/20 font-bold text-xs py-2 px-3 rounded-xl cursor-pointer transition-all"
              >
                ریست کردن موجودی و تاریخچه
              </button>
            </div>
          </div>

          {/* LOGOUT BUTTON */}
          <div className="pt-4 border-t border-[#2a2e39]">
            <button
              onClick={onLogout}
              className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-black text-xs py-2.5 px-4 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5"
            >
              <LogOut className="h-4 w-4" />
              <span>خروج از حساب کاربری (Logout)</span>
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
