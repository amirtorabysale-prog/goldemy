import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Crown, 
  Timer, 
  ArrowUp, 
  ArrowDown, 
  Sparkles, 
  BookOpen, 
  TrendingUp, 
  AlertTriangle, 
  ChevronLeft, 
  Gift, 
  Shield, 
  Flame, 
  Zap, 
  Lock, 
  Star,
  Users,
  Award,
  CircleHelp
} from 'lucide-react';

interface LeaderboardUser {
  rank: number;
  name: string;
  avatar: string;
  isCurrentUser?: boolean;
  xp: number;
  badge: string;
  badgeColor: string;
  xpBreakdown: {
    tradingProfit: number;
    riskManagement: number;
    academyWatch: number;
  };
  trend: 'up' | 'down' | 'stable';
}

export default function TradersLeagueComponent() {
  // Mock State for the gamified league
  const [users, setUsers] = useState<LeaderboardUser[]>([
    {
      rank: 1,
      name: 'سهراب کیانی',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
      xp: 14250,
      badge: 'نهنگ طلا',
      badgeColor: 'from-amber-400 to-yellow-600',
      xpBreakdown: { tradingProfit: 60, riskManagement: 20, academyWatch: 20 },
      trend: 'stable'
    },
    {
      rank: 2,
      name: 'نیکی راد',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
      xp: 12800,
      badge: 'شکارچی حباب',
      badgeColor: 'from-purple-400 to-indigo-600',
      xpBreakdown: { tradingProfit: 55, riskManagement: 25, academyWatch: 20 },
      trend: 'up'
    },
    {
      rank: 3,
      name: 'امیر سلطانی',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
      xp: 12100,
      badge: 'تک‌تیرانداز طلا',
      badgeColor: 'from-cyan-400 to-blue-600',
      xpBreakdown: { tradingProfit: 50, riskManagement: 30, academyWatch: 20 },
      trend: 'down'
    },
    {
      rank: 4,
      name: 'سارا کریمی',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150',
      xp: 10950,
      badge: 'نوسان‌گیر ماهر',
      badgeColor: 'from-emerald-400 to-teal-600',
      xpBreakdown: { tradingProfit: 65, riskManagement: 15, academyWatch: 20 },
      trend: 'up'
    },
    {
      rank: 5,
      name: 'محمد احمدی',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
      xp: 10200,
      badge: 'تحلیل‌گر برتر',
      badgeColor: 'from-orange-400 to-red-600',
      xpBreakdown: { tradingProfit: 45, riskManagement: 35, academyWatch: 20 },
      trend: 'stable'
    },
    {
      rank: 6,
      name: 'زهرا موسوی',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150',
      xp: 9850,
      badge: 'کارآموز شبیه‌ساز',
      badgeColor: 'from-pink-400 to-rose-600',
      xpBreakdown: { tradingProfit: 70, riskManagement: 10, academyWatch: 20 },
      trend: 'down'
    },
    {
      rank: 7,
      name: 'شما (کاربر گلدِمی)',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150',
      isCurrentUser: true,
      xp: 8400,
      badge: 'نوآموز پرتلاش',
      badgeColor: 'from-indigo-400 to-purple-600',
      xpBreakdown: { tradingProfit: 40, riskManagement: 30, academyWatch: 30 },
      trend: 'up'
    },
    {
      rank: 8,
      name: 'علی جلیلی',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&q=80&w=150',
      xp: 7900,
      badge: 'نوپا در نوسان',
      badgeColor: 'from-gray-400 to-slate-600',
      xpBreakdown: { tradingProfit: 35, riskManagement: 40, academyWatch: 25 },
      trend: 'stable'
    },
    {
      rank: 9,
      name: 'مهدی ترابی',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=150',
      xp: 6450,
      badge: 'علاقه‌مند به بازار',
      badgeColor: 'from-yellow-500 to-amber-700',
      xpBreakdown: { tradingProfit: 30, riskManagement: 30, academyWatch: 40 },
      trend: 'down'
    },
    {
      rank: 10,
      name: 'مریم رضایی',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150',
      xp: 5900,
      badge: 'طالب علم طلا',
      badgeColor: 'from-blue-500 to-indigo-700',
      xpBreakdown: { tradingProfit: 20, riskManagement: 50, academyWatch: 30 },
      trend: 'stable'
    },
    {
      rank: 11,
      name: 'رضا شاکری',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150',
      xp: 4100,
      badge: 'جوجه معامله‌گر',
      badgeColor: 'from-teal-400 to-emerald-700',
      xpBreakdown: { tradingProfit: 10, riskManagement: 40, academyWatch: 50 },
      trend: 'down'
    },
    {
      rank: 12,
      name: 'آرش یاوری',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
      xp: 2800,
      badge: 'بیت‌کوینی سرگردان',
      badgeColor: 'from-red-400 to-rose-700',
      xpBreakdown: { tradingProfit: 5, riskManagement: 35, academyWatch: 60 },
      trend: 'stable'
    }
  ]);

  // Countdown timer state
  const [timeLeft, setTimeLeft] = useState({
    days: 2,
    hours: 4,
    minutes: 36,
    seconds: 14,
  });

  // Selected user for detailed inspect sheet
  const [selectedUser, setSelectedUser] = useState<LeaderboardUser | null>(null);

  // Sparkle flash state for gamification feedback
  const [xpAnimation, setXpAnimation] = useState(false);

  // Dynamic countdown effect
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else if (prev.days > 0) {
          return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        } else {
          return { days: 7, hours: 0, minutes: 0, seconds: 0 }; // Reset weekly
        }
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Action to complete daily quiz / active trade & boost user's own XP
  const boostMyXP = (amount: number, reason: string) => {
    setXpAnimation(true);
    setTimeout(() => setXpAnimation(false), 1500);

    setUsers(prevUsers => {
      const updated = prevUsers.map(u => {
        if (u.isCurrentUser) {
          const nextXP = u.xp + amount;
          return {
            ...u,
            xp: nextXP,
            // Slightly dynamic update to trade / risk breakdown
            xpBreakdown: {
              ...u.xpBreakdown,
              academyWatch: Math.min(100, u.xpBreakdown.academyWatch + 2),
            }
          };
        }
        return u;
      });

      // Sort again based on XP
      return updated
        .sort((a, b) => b.xp - a.xp)
        .map((u, index) => ({
          ...u,
          rank: index + 1,
          trend: u.rank > index + 1 ? 'up' : u.rank < index + 1 ? 'down' : 'stable' as any
        }));
    });
  };

  // Find top 3 players for the glorious 3D podium
  const rank1 = users.find(u => u.rank === 1);
  const rank2 = users.find(u => u.rank === 2);
  const rank3 = users.find(u => u.rank === 3);

  // Farsi digit helper
  const farsiNum = (num: number | string): string => {
    return num.toLocaleString('fa-IR');
  };

  return (
    <div className="space-y-8 text-right pb-16" dir="rtl">
      
      {/* 1. LEAGUE HEADER & TIMERS */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#3b82f6] via-[#6366f1] to-[#8b5cf6] p-6 md:p-8 text-white shadow-[0_10px_30px_rgba(99,102,241,0.25)] border border-indigo-400/20">
        <div className="absolute inset-0 bg-grid-white/[0.06] pointer-events-none" />
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner transform rotate-3 hover:rotate-0 transition-transform duration-300">
              <span className="text-4xl">💎</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-amber-400 text-slate-900 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider animate-bounce">فصل تابستان</span>
                <span className="text-white/80 text-xs font-semibold">دسته برتر معامله‌گران</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1 drop-shadow-sm">
                لیگ قهرمانی الماس گلدِمی <span className="text-yellow-300">💎</span>
              </h1>
              <p className="text-xs text-indigo-100 mt-1 max-w-lg">
                شبیه‌سازی معاملاتی زنده و رقابتی! با هر معامله موفق، کنترل ریسک هوشمندانه و تماشای دروس آکادمی امتیاز (XP) جمع کرده و به لیگ‌های بالاتر صعود کنید.
              </p>
            </div>
          </div>

          <div className="bg-black/25 backdrop-blur-md border border-white/10 rounded-2xl px-6 py-4 flex flex-col items-center justify-center min-w-[220px]">
            <div className="flex items-center gap-2 text-indigo-200 text-xs mb-2">
              <Timer className="h-4 w-4 animate-spin text-cyan-300" />
              <span>زمان باقیمانده تا پایان لیگ</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-xl font-bold tracking-tight text-white">
              <div className="text-center">
                <div className="bg-white/10 px-2.5 py-1 rounded-lg text-yellow-300 shadow-sm min-w-[36px]">{timeLeft.days}</div>
                <div className="text-[9px] text-indigo-200 mt-1">روز</div>
              </div>
              <span className="text-indigo-300 -mt-5">:</span>
              <div className="text-center">
                <div className="bg-white/10 px-2.5 py-1 rounded-lg min-w-[36px]">{timeLeft.hours}</div>
                <div className="text-[9px] text-indigo-200 mt-1">ساعت</div>
              </div>
              <span className="text-indigo-300 -mt-5">:</span>
              <div className="text-center">
                <div className="bg-white/10 px-2.5 py-1 rounded-lg min-w-[36px]">{timeLeft.minutes}</div>
                <div className="text-[9px] text-indigo-200 mt-1">دقیقه</div>
              </div>
              <span className="text-indigo-300 -mt-5">:</span>
              <div className="text-center animate-pulse">
                <div className="bg-white/10 px-2.5 py-1 rounded-lg text-emerald-400 min-w-[36px]">{timeLeft.seconds}</div>
                <div className="text-[9px] text-indigo-200 mt-1">ثانیه</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DYNAMIC XP BOOST BAR FOR INTERACTIVITY */}
      <div className="bg-[#1e222d] border border-[#ffd700]/20 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-yellow-500/10 rounded-xl border border-yellow-500/20">
            <Zap className="h-5 w-5 text-[#ffd700] animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white">مأموریت روزانه معامله‌گری فعال است!</h4>
            <p className="text-[11px] text-gray-400 mt-0.5">آزمون فرمول محاسباتی طلا را بگذرانید یا ویدئوی جدید تحلیل ریسک را ببینید.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => boostMyXP(450, 'امتحان فرمول مظنه')}
            className="bg-yellow-500 hover:bg-yellow-600 text-slate-900 text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-[0_4px_12px_rgba(234,179,8,0.2)] flex items-center gap-1"
          >
            <BookOpen className="h-4 w-4" />
            <span>کسب ۴۵۰ امتیاز (حل آزمون)</span>
          </button>
          <button 
            onClick={() => boostMyXP(600, 'ویدئوی تماشای آکادمی')}
            className="bg-[#2a2e39] hover:bg-[#323644] text-white text-xs font-bold px-4 py-2 rounded-xl border border-[#3b4050] transition-all flex items-center gap-1"
          >
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span>تماشای آکادمی (+۶۰۰ XP)</span>
          </button>
        </div>
      </div>

      {/* MAIN TWO-COLUMN LAYOUT: MAIN LEADERBOARD AND REWARDS SIDEBAR */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        
        {/* LEADERBOARD COLUMN (8 Columns) */}
        <div className="xl:col-span-8 space-y-8">
          
          {/* 2. TOP 3 PODIUM (سکوی قهرمانی) */}
          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none" />
            
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-8 border-b border-[#2a2e39] pb-3">
              <Trophy className="h-5 w-5 text-yellow-500 animate-bounce" />
              <span>سکوی برترین معامله‌گران این هفته</span>
            </h3>

            <div className="grid grid-cols-3 gap-3 md:gap-6 items-end max-w-lg mx-auto pt-8 pb-4">
              
              {/* RANK 2 (Left side because RTL, represents Rank 2) */}
              {rank2 && (
                <div className="flex flex-col items-center">
                  <div className="relative group cursor-pointer" onClick={() => setSelectedUser(rank2)}>
                    <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-slate-400 to-zinc-200 opacity-75 blur group-hover:opacity-100 transition duration-300" />
                    <img 
                      src={rank2.avatar} 
                      alt={rank2.name} 
                      className="relative w-14 h-14 md:w-20 md:h-20 rounded-full border-2 border-slate-300 object-cover shadow-lg"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-slate-400 text-slate-900 w-5 h-5 md:w-7 md:h-7 rounded-full flex items-center justify-center font-bold font-mono text-xs md:text-sm shadow-md border border-slate-300">
                      ۲
                    </div>
                  </div>
                  <span className="text-[11px] md:text-xs font-bold text-gray-300 mt-3 text-center truncate w-full">{rank2.name}</span>
                  <span className="text-[10px] md:text-xs text-slate-400 font-mono tracking-wide mt-1 bg-slate-900/40 px-2 py-0.5 rounded-full">{farsiNum(rank2.xp)} XP</span>
                  
                  {/* Podium Step */}
                  <div className="w-full bg-gradient-to-t from-slate-800 to-[#2a2e39] border-t-2 border-slate-400 h-20 md:h-24 rounded-t-2xl mt-4 flex items-center justify-center shadow-[inset_0_1px_15px_rgba(255,255,255,0.05)]">
                    <span className="text-2xl md:text-4xl text-slate-400/30 font-extrabold font-mono select-none">2nd</span>
                  </div>
                </div>
              )}

              {/* RANK 1 (Center - Tallest) */}
              {rank1 && (
                <div className="flex flex-col items-center -mt-6">
                  <div className="relative group cursor-pointer" onClick={() => setSelectedUser(rank1)}>
                    {/* Glowing golden aura */}
                    <div className="absolute -inset-2.5 rounded-full bg-gradient-to-tr from-yellow-500 to-amber-300 opacity-90 blur-md group-hover:opacity-100 transition duration-300 animate-pulse" />
                    
                    {/* Floating gold crown */}
                    <div className="absolute -top-7 md:-top-9 left-1/2 transform -translate-x-1/2 text-yellow-400 drop-shadow-[0_2px_8px_rgba(234,179,8,0.5)] z-10">
                      <Crown className="h-6 w-6 md:h-8 md:w-8 animate-bounce" />
                    </div>

                    <img 
                      src={rank1.avatar} 
                      alt={rank1.name} 
                      className="relative w-18 h-18 md:w-26 md:h-26 rounded-full border-4 border-yellow-400 object-cover shadow-2xl"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-gradient-to-r from-yellow-400 to-amber-500 text-slate-900 w-6 h-6 md:w-8 md:h-8 rounded-full flex items-center justify-center font-black font-mono text-xs md:text-sm shadow-md border-2 border-yellow-400">
                      ۱
                    </div>
                  </div>
                  <span className="text-xs md:text-sm font-black text-yellow-300 mt-4 text-center truncate w-full flex items-center justify-center gap-1">
                    {rank1.name}
                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400 inline" />
                  </span>
                  <span className="text-[10px] md:text-xs text-yellow-400 font-bold font-mono tracking-wide mt-1 bg-yellow-950/40 border border-yellow-500/20 px-2.5 py-0.5 rounded-full shadow-inner">{farsiNum(rank1.xp)} XP</span>
                  
                  {/* Podium Step */}
                  <div className="w-full bg-gradient-to-t from-yellow-950/30 to-[#ffd700]/10 border-t-4 border-[#ffd700] h-28 md:h-36 rounded-t-2xl mt-4 flex flex-col items-center justify-center shadow-[0_-5px_25px_rgba(253,224,71,0.07),inset_0_1px_15px_rgba(255,255,255,0.05)] relative overflow-hidden">
                    <div className="absolute top-0 inset-x-0 h-px bg-white/20" />
                    <span className="text-3xl md:text-5xl text-[#ffd700]/20 font-black font-mono select-none">1st</span>
                    <span className="text-[9px] md:text-xs text-yellow-400/60 font-semibold tracking-wide uppercase mt-1">پیشتاز رقابت</span>
                  </div>
                </div>
              )}

              {/* RANK 3 (Right side because RTL, represents Rank 3) */}
              {rank3 && (
                <div className="flex flex-col items-center">
                  <div className="relative group cursor-pointer" onClick={() => setSelectedUser(rank3)}>
                    <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-amber-700 to-amber-500 opacity-75 blur group-hover:opacity-100 transition duration-300" />
                    <img 
                      src={rank3.avatar} 
                      alt={rank3.name} 
                      className="relative w-13 h-13 md:w-18 md:h-18 rounded-full border-2 border-amber-600 object-cover shadow-lg"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-amber-700 text-white w-5 h-5 md:w-7 md:h-7 rounded-full flex items-center justify-center font-bold font-mono text-xs md:text-sm shadow-md border border-amber-600">
                      ۳
                    </div>
                  </div>
                  <span className="text-[11px] md:text-xs font-bold text-gray-300 mt-3 text-center truncate w-full">{rank3.name}</span>
                  <span className="text-[10px] md:text-xs text-amber-500 font-mono tracking-wide mt-1 bg-amber-950/20 px-2 py-0.5 rounded-full">{farsiNum(rank3.xp)} XP</span>
                  
                  {/* Podium Step */}
                  <div className="w-full bg-gradient-to-t from-[#2c221e] to-[#2a2e39] border-t-2 border-amber-700 h-16 md:h-20 rounded-t-2xl mt-4 flex items-center justify-center shadow-[inset_0_1px_15px_rgba(255,255,255,0.05)]">
                    <span className="text-2xl md:text-3xl text-amber-700/30 font-extrabold font-mono select-none">3rd</span>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* 3. THE LEADERBOARD TABLE */}
          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-[#2a2e39] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#ffd700]" />
                  <span>جدول رده‌بندی لیگ الماس</span>
                </h3>
                <p className="text-[11px] text-gray-400 mt-1">تعداد ۱۲ کاربر فعال در این گروه رقابت می‌کنند.</p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>۵ صعودکننده</span>
                </span>
                <span className="flex items-center gap-1.5 text-red-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                  <span>۳ سقوط‌کننده</span>
                </span>
              </div>
            </div>

            <div className="w-full">
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right">
                  <thead>
                    <tr className="text-xs text-gray-400 border-b border-[#2a2e39]/50 bg-[#131722]/30">
                      <th className="py-3 px-6 font-medium">رتبه</th>
                      <th className="py-3 px-4 font-medium">کاربر</th>
                      <th className="py-3 px-4 font-medium">سطح دانش / نشان</th>
                      <th className="py-3 px-4 text-left font-medium">امتیاز زنده (XP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2e39]/30">
                    <AnimatePresence initial={false}>
                      {users.map((user, idx) => {
                        const isTop5 = idx < 5;
                        const isBottom3 = idx >= users.length - 3;
                        const isUser = user.isCurrentUser;

                        // Row style based on gamification zone
                        let rowBg = 'hover:bg-white/5';
                        let zoneBadge = null;

                        if (isTop5) {
                          rowBg = isUser 
                            ? 'bg-emerald-500/10 hover:bg-emerald-500/15 border-r-4 border-emerald-500 shadow-inner' 
                            : 'bg-emerald-500/[0.03] hover:bg-emerald-500/[0.06] border-r-4 border-emerald-500/30';
                          zoneBadge = idx === 0 ? null : (
                            <span className="text-[9px] font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full mr-2">
                              صعود ⚡
                            </span>
                          );
                        } else if (isBottom3) {
                          rowBg = isUser
                            ? 'bg-red-500/10 hover:bg-red-500/15 border-r-4 border-red-500 shadow-inner'
                            : 'bg-red-500/[0.02] hover:bg-red-500/[0.05] border-r-4 border-red-500/20';
                          zoneBadge = (
                            <span className="text-[9px] font-bold text-red-400 bg-red-400/10 px-2 py-0.5 rounded-full mr-2">
                              سقوط ⚠️
                            </span>
                          );
                        } else if (isUser) {
                          rowBg = 'bg-blue-500/10 hover:bg-blue-500/15 border-r-4 border-blue-500 shadow-inner';
                        }

                        return (
                          <motion.tr
                            key={user.name}
                            layout
                            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                            onClick={() => setSelectedUser(user)}
                            className={`group cursor-pointer transition-colors relative ${rowBg}`}
                          >
                            {/* Rank column */}
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-2">
                                <span className={`font-mono text-sm font-bold ${
                                  idx === 0 ? 'text-yellow-400' :
                                  idx === 1 ? 'text-slate-300' :
                                  idx === 2 ? 'text-amber-600' : 'text-gray-400'
                                }`}>
                                  #{farsiNum(user.rank)}
                                </span>
                                
                                {user.trend === 'up' && <ArrowUp className="h-3 w-3 text-emerald-400" />}
                                {user.trend === 'down' && <ArrowDown className="h-3 w-3 text-red-400" />}
                              </div>
                            </td>

                            {/* User column */}
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-3">
                                <div className="relative">
                                  <img 
                                    src={user.avatar} 
                                    alt={user.name} 
                                    className="w-10 h-10 rounded-full object-cover border border-[#2a2e39]"
                                  />
                                  {isUser && (
                                    <div className="absolute -bottom-1 -left-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-[#1e222d] flex items-center justify-center">
                                      <div className="w-1.5 h-1.5 rounded-full bg-[#1e222d]" />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <div className="flex items-center">
                                    <span className={`text-xs font-bold ${isUser ? 'text-[#ffd700]' : 'text-white group-hover:text-yellow-100 transition-colors'}`}>
                                      {user.name}
                                    </span>
                                    {isUser && <span className="mr-1 text-[10px] text-yellow-300 font-bold bg-yellow-500/10 px-1.5 py-0.5 rounded-md">(شما)</span>}
                                    {zoneBadge}
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-1 max-w-[200px] truncate md:max-w-none">
                                    {farsiNum(user.xpBreakdown.tradingProfit)}٪ سود | {farsiNum(user.xpBreakdown.riskManagement)}٪ کنترل ریسک | {farsiNum(user.xpBreakdown.academyWatch)}٪ آکادمی
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Knowledge level badge column */}
                            <td className="py-4 px-4">
                              <span className={`inline-block text-[10px] font-bold text-white bg-gradient-to-r ${user.badgeColor} px-2.5 py-1 rounded-full shadow-sm`}>
                                {user.badge}
                              </span>
                            </td>

                            {/* Score column */}
                            <td className="py-4 px-4 text-left font-mono">
                              <div className="flex flex-col items-end">
                                <span className={`text-xs font-bold ${isUser && xpAnimation ? 'text-[#00ff88] scale-110' : 'text-white'} transition-all duration-300`}>
                                  {farsiNum(user.xp)}
                                </span>
                                <span className="text-[9px] text-gray-500">XP</span>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List View */}
              <div className="md:hidden space-y-3 p-4">
                <AnimatePresence initial={false}>
                  {users.map((user, idx) => {
                    const isTop5 = idx < 5;
                    const isBottom3 = idx >= users.length - 3;
                    const isUser = user.isCurrentUser;

                    let rowBorder = 'border-[#2a2e39]/60';
                    let zoneBadge = null;

                    if (isTop5) {
                      rowBorder = isUser 
                        ? 'border-r-4 border-r-emerald-500 border-l-[#2a2e39]/60 border-y-[#2a2e39]/60' 
                        : 'border-r-4 border-r-emerald-500/50 border-l-[#2a2e39]/60 border-y-[#2a2e39]/60';
                      zoneBadge = idx === 0 ? null : (
                        <span className="text-[8px] font-bold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded">
                          صعود ⚡
                        </span>
                      );
                    } else if (isBottom3) {
                      rowBorder = isUser
                        ? 'border-r-4 border-r-red-500 border-l-[#2a2e39]/60 border-y-[#2a2e39]/60'
                        : 'border-r-4 border-r-red-500/50 border-l-[#2a2e39]/60 border-y-[#2a2e39]/60';
                      zoneBadge = (
                        <span className="text-[8px] font-bold text-red-400 bg-red-400/10 px-1.5 py-0.5 rounded">
                          سقوط ⚠️
                        </span>
                      );
                    } else if (isUser) {
                      rowBorder = 'border-r-4 border-r-blue-500 border-l-[#2a2e39]/60 border-y-[#2a2e39]/60';
                    }

                    return (
                      <motion.div
                        key={user.name}
                        layout
                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                        onClick={() => setSelectedUser(user)}
                        className={`bg-[#131722]/60 border rounded-xl p-3 flex flex-col gap-2 cursor-pointer transition-all duration-200 text-right ${rowBorder}`}
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className={`font-mono text-xs font-bold ${
                              idx === 0 ? 'text-yellow-400' :
                              idx === 1 ? 'text-slate-300' :
                              idx === 2 ? 'text-amber-600' : 'text-gray-400'
                            }`}>
                              #{farsiNum(user.rank)}
                            </span>
                            {user.trend === 'up' && <ArrowUp className="h-3 w-3 text-emerald-400" />}
                            {user.trend === 'down' && <ArrowDown className="h-3 w-3 text-red-400" />}

                            <img 
                              src={user.avatar} 
                              alt={user.name} 
                              className="w-8 h-8 rounded-full object-cover border border-[#2a2e39]"
                            />
                            <div className="flex flex-col text-right">
                              <span className={`text-xs font-bold ${isUser ? 'text-[#ffd700]' : 'text-white'}`}>
                                {user.name}
                              </span>
                              {isUser && <span className="text-[8px] text-yellow-300 font-bold bg-yellow-500/10 px-1 py-0.5 rounded-md mt-0.5 w-max">(شما)</span>}
                            </div>
                          </div>

                          <div className="flex flex-col items-end">
                            <span className={`text-xs font-bold ${isUser && xpAnimation ? 'text-[#00ff88] scale-110' : 'text-white'} transition-all duration-300`}>
                              {farsiNum(user.xp)} <span className="text-[9px] text-gray-500 font-normal">XP</span>
                            </span>
                            <span className={`inline-block text-[8px] font-bold text-white bg-gradient-to-r ${user.badgeColor} px-2 py-0.5 rounded-full mt-1`}>
                              {user.badge}
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-between items-center text-[9px] text-slate-400 border-t border-[#2a2e39]/40 pt-2 mt-1">
                          <span className="text-right">
                            {farsiNum(user.xpBreakdown.tradingProfit)}٪ سود | {farsiNum(user.xpBreakdown.riskManagement)}٪ مدیریت ریسک | {farsiNum(user.xpBreakdown.academyWatch)}٪ آموزش
                          </span>
                          {zoneBadge}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>

            {/* Pagination / Table footer */}
            <div className="px-6 py-4 border-t border-[#2a2e39]/50 bg-[#131722]/30 flex items-center justify-between text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <Shield className="h-4 w-4 text-indigo-400" />
                <span>به‌روزرسانی خودکار هر دقیقه یکبار انجام می‌شود.</span>
              </span>
              <div className="flex items-center gap-1.5 bg-[#2a2e39]/50 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>اتصال پایدار</span>
              </div>
            </div>
          </div>

        </div>

        {/* REWARDS SIDEBAR COLUMN (4 Columns) - Left side in RTL */}
        <div className="xl:col-span-4 space-y-6">
          
          {/* DUX-INSPIRED REWARDS PANEL */}
          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#ffd700]/5 rounded-full blur-2xl pointer-events-none" />
            
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4 pb-3 border-b border-[#2a2e39]">
              <Gift className="h-5 w-5 text-[#ffd700]" />
              <span>جوایز پایان دوره (صندوقچه‌ها)</span>
            </h3>

            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              با ماندن در زون صعود و کسب رتبه‌های طلایی در پایان مهلت لیگ، صندوقچه‌های پاداش آکادمی را آنلاک کنید!
            </p>

            <div className="space-y-4">
              
              {/* CHEST 1 - Rank 1 Gold */}
              <div className="bg-gradient-to-l from-yellow-500/10 via-amber-500/5 to-transparent border border-yellow-500/20 rounded-2xl p-4 flex items-start gap-4 hover:border-yellow-500/40 transition-colors">
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-yellow-500 to-amber-400 flex items-center justify-center shadow-[0_4px_12px_rgba(245,158,11,0.2)]">
                    <span className="text-2xl">👑</span>
                  </div>
                  <div className="absolute -top-1.5 -left-1.5 bg-yellow-400 text-slate-900 font-extrabold text-[9px] px-1.5 py-0.5 rounded-full shadow">
                    رتبه ۱
                  </div>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-yellow-300">صندوقچه طلایی افسانه‌ای</h4>
                  <p className="text-[10px] text-gray-300">
                    <strong className="text-white font-medium">اشتراک ۱ ماهه VIP</strong> گلدِمی + حساب معاملاتی پراپ فاندد واقعی با ارزش ۱۰۰ میلیون تومان.
                  </p>
                </div>
              </div>

              {/* CHEST 2 - Rank 2-5 Silver */}
              <div className="bg-gradient-to-l from-indigo-500/10 via-cyan-500/5 to-transparent border border-indigo-500/20 rounded-2xl p-4 flex items-start gap-4 hover:border-indigo-500/40 transition-colors">
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center shadow-[0_4px_12px_rgba(99,102,241,0.2)]">
                    <span className="text-2xl">💎</span>
                  </div>
                  <div className="absolute -top-1.5 -left-1.5 bg-indigo-400 text-slate-900 font-extrabold text-[9px] px-1.5 py-0.5 rounded-full shadow">
                    ۲ تا ۵
                  </div>
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-cyan-300">صندوقچه الماسی حامیان</h4>
                  <p className="text-[10px] text-gray-300">
                    <strong className="text-white font-medium">۵۰ میلیون تومان</strong> شارژ سرمایه مجازی اضافی + نشان تالار افتخارات "تک‌تیرانداز طلا".
                  </p>
                </div>
              </div>

              {/* CHEST 3 - Rank 6-10 Bronze */}
              <div className="bg-[#131722]/60 border border-[#2a2e39]/60 rounded-2xl p-4 flex items-start gap-4">
                <div className="relative opacity-60">
                  <div className="w-12 h-12 rounded-xl bg-[#2a2e39] flex items-center justify-center">
                    <span className="text-2xl">📦</span>
                  </div>
                  <div className="absolute -top-1.5 -left-1.5 bg-gray-500 text-slate-900 font-extrabold text-[9px] px-1.5 py-0.5 rounded-full shadow">
                    ۶ تا ۱۰
                  </div>
                </div>
                <div className="space-y-1 opacity-75">
                  <h4 className="text-xs font-bold text-gray-400">صندوقچه پایه نوآموزان</h4>
                  <p className="text-[10px] text-gray-400">
                    <strong className="text-gray-300 font-medium">۱۰ میلیون تومان</strong> سرمایه مجازی اضافه + آنلاک دسترسی به ۳ فرمول پیشرفته پکیج استارتر.
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* LEAGUE RULES & SHIELDS */}
          <div className="bg-gradient-to-br from-indigo-950/20 to-slate-950/30 border border-indigo-500/10 rounded-3xl p-6 space-y-4">
            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-indigo-400" />
              <span>قوانین تالار معامله‌گران</span>
            </h4>
            <ul className="text-[10px] text-gray-400 space-y-2.5 leading-relaxed list-disc pr-4">
              <li>برای ارتقای رتبه، معاملات شما باید در محدوده حد سود و حد ضرر منطقی ثبت شوند تا امتیاز رعایت ریسک به حداکثر برسد.</li>
              <li>هر معامله با حباب منفی مظنه طلا امتیاز ویژه (Multiplier) دریافت می‌کند.</li>
              <li>سه ردیف آخر در پایان مهلت هفتگی به لیگ پایین‌تر (لیگ پلاتین) سقوط می‌کنند.</li>
            </ul>
          </div>

        </div>

      </div>

      {/* USER DETAIL MODAL / BOTTOM SHEET FOR DETAILED GAMIFICATION */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-[#1e222d] border border-[#2a2e39] w-full max-w-md rounded-3xl p-6 shadow-2xl relative"
            >
              {/* Header profile background banner */}
              <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-t-3xl opacity-20 pointer-events-none" />
              
              <div className="relative flex flex-col items-center text-center mt-4">
                <img 
                  src={selectedUser.avatar} 
                  alt={selectedUser.name} 
                  className="w-20 h-20 rounded-full border-4 border-[#2a2e39] object-cover shadow-lg"
                />
                
                <h4 className="text-base font-bold text-white mt-3 flex items-center gap-1">
                  {selectedUser.name}
                  <span className={`inline-block text-[8px] font-bold text-white bg-gradient-to-r ${selectedUser.badgeColor} px-2 py-0.5 rounded-full mr-1.5`}>
                    {selectedUser.badge}
                  </span>
                </h4>
                
                <p className="text-xs text-[#8e929e] mt-1">رتبه فعلی در لیگ: {farsiNum(selectedUser.rank)}</p>

                <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl w-full p-4 mt-6 space-y-3 text-right">
                  <h5 className="text-xs font-bold text-gray-300 flex items-center gap-1">
                    <Flame className="h-4 w-4 text-[#ffd700]" />
                    <span>جزئیات محاسباتی امتیاز (XP)</span>
                  </h5>
                  
                  {/* Progress bars for XP breakdown */}
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                        <span>سود معاملات</span>
                        <span className="font-mono text-emerald-400 font-semibold">{farsiNum(selectedUser.xpBreakdown.tradingProfit)}٪</span>
                      </div>
                      <div className="h-2 w-full bg-[#2a2e39] rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-400 rounded-full" 
                          style={{ width: `${selectedUser.xpBreakdown.tradingProfit}%` }} 
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                        <span>رعایت مدیریت ریسک</span>
                        <span className="font-mono text-cyan-400 font-semibold">{farsiNum(selectedUser.xpBreakdown.riskManagement)}٪</span>
                      </div>
                      <div className="h-2 w-full bg-[#2a2e39] rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-cyan-400 rounded-full" 
                          style={{ width: `${selectedUser.xpBreakdown.riskManagement}%` }} 
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                        <span>تماشای ویدئوهای آکادمی</span>
                        <span className="font-mono text-yellow-400 font-semibold">{farsiNum(selectedUser.xpBreakdown.academyWatch)}٪</span>
                      </div>
                      <div className="h-2 w-full bg-[#2a2e39] rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-yellow-400 rounded-full" 
                          style={{ width: `${selectedUser.xpBreakdown.academyWatch}%` }} 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-6 w-full">
                  <button 
                    onClick={() => setSelectedUser(null)}
                    className="w-full bg-[#2a2e39] hover:bg-[#323644] text-white text-xs font-bold py-2.5 rounded-xl transition-all border border-[#3b4050]"
                  >
                    بستن پنجره اطلاعات
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
