import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserState } from '../types.js';
import { 
  Trophy, 
  Crown, 
  Wallet, 
  Coins, 
  TrendingUp, 
  TrendingDown, 
  Zap, 
  Sparkles, 
  ArrowLeft, 
  Award, 
  Flame, 
  BookOpen, 
  ArrowUpRight, 
  Compass, 
  RefreshCw, 
  CheckCircle,
  HelpCircle,
  Landmark,
  ShieldAlert,
  Plus,
  Trash2,
  User,
  MessageSquare,
  Send
} from 'lucide-react';

interface UserDashboardComponentProps {
  userState: UserState;
  onCancelOrder: (id: string) => void;
  onClosePosition: (id: string) => void;
  onResetAccount: () => void;
  onDeposit: (amount: number) => void;
  currentPrice?: number;
  onNavigate?: (tab: string) => void;
}

export default function UserDashboardComponent({
  userState,
  onCancelOrder,
  onClosePosition,
  onResetAccount,
  onDeposit,
  currentPrice = 4250000,
  onNavigate,
}: UserDashboardComponentProps) {
  const [depositAmount, setDepositAmount] = useState<string>('50000000'); // Default 50M Tomans
  const [showChallenge, setShowChallenge] = useState(false);
  const [challengeSolved, setChallengeSolved] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [onboardingReport, setOnboardingReport] = useState<any>(() => {
    const saved = localStorage.getItem('goldemy_onboarding_report');
    return saved ? JSON.parse(saved) : null;
  });
  // Sync xpPoints with global storage
  const [xpPoints, setXpPoints] = useState(() => {
    const saved = localStorage.getItem('goldemy_xp_points');
    return saved ? parseInt(saved, 10) : 1950;
  });
  const [streakDays, setStreakDays] = useState(3);

  // Conversational AI Analysis Topic Tab
  const [activeAnalysisTopic, setActiveAnalysisTopic] = useState<'hobbab' | 'spot' | 'psychology'>('hobbab');

  // Sticky AI Coach Chat Widget states
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [chatHistory, setChatHistory] = useState<any[]>([
    {
      id: 'm1',
      sender: 'mentor',
      name: 'مربی طلایی (حاج مرتضی)',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
      text: 'سلام رفیق معامله‌گر من! خوش آمدی به حجره تمرینی گلدِمی. من و استاد طلاچی اینجا هستیم تا نگذاریم سرمایه‌ات تو طوفان‌های نوسان بازار آب بشه. امروز مأموریت مهمی داری؛ هر سوال یا راهنمایی که خواستی، همینجا ازم بپرس!',
      time: 'همین الان'
    }
  ]);

  useEffect(() => {
    const handleStorageChange = () => {
      const saved = localStorage.getItem('goldemy_xp_points');
      if (saved) {
        setXpPoints(parseInt(saved, 10));
      }
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('xpUpdate', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('xpUpdate', handleStorageChange);
    };
  }, []);

  const handleSendChatMessage = (textToSubmit?: string) => {
    const text = (textToSubmit || chatInput).trim();
    if (!text) return;

    // Add user message
    const userMsg = {
      id: 'user_' + Date.now(),
      sender: 'user',
      name: 'شما',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150',
      text: text,
      time: 'همین الان'
    };

    setChatHistory(prev => [...prev, userMsg]);
    if (!textToSubmit) setChatInput('');
    setIsTyping(true);

    // Simulate smart, street-wise mentor response
    setTimeout(() => {
      let replyText = '';
      let senderName = 'مربی طلایی (حاج مرتضی)';
      let avatar = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150';

      if (text.includes('حباب') || text.includes('سکه')) {
        replyText = 'باباجان، حباب سکه امامی الان بالای ۲۵ درصد رفته! این یعنی تو داری سکه را یک‌چهارم گرون‌تر از ارزش واقعیش می‌خری. توی دمو تمرین کن ولی تو بازار واقعی حواست باشه؛ هر جا دلال‌ها بوق خرید سکه زدن، تو مظنه آبشده رو بررسی کن که حبابش نزدیک به صفره. طمع نکن!';
      } else if (text.includes('قیمت') || text.includes('پیش‌بینی') || text.includes('طلا')) {
        senderName = 'استاد طلاچی (تحلیلگر سنتی)';
        avatar = 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=150';
        replyText = 'ببین رفیق، نمودار داره می‌گه اونس جهانی طلا روی ۲۴۲۰ دلار یک کف آهنی ساخته. اما دلار سبزه میدان با نوسان کریدور ثبات داره بازی می‌کنه. پیشنهاد من اینه که امروز به جای خریدهای هیجانی سنگین، پوزیشن‌های پله‌ای خرید تعهدی کوچیک باز کنی و حد ضرر رو حتماً زیر محدوده حمایتی ست کنی. شکارچی بازار باش، نه قربانیش!';
      } else if (text.includes('ترس') || text.includes('استرس') || text.includes('روانشناسی') || text.includes('ضرر')) {
        replyText = 'ترس از ضرر کاملاً طبیعیه فرزندم. مشکل اینجاست که معامله‌گر با تمام سرمایه‌اش تک‌پله وارد معامله میشه. وقتی اهرم ۱۰ می‌زنی، یک نوسان کوچک تپش قلبت رو می‌بره رو ۲۰۰! راهش پله‌بندی و کم کردن حجم ترید در دمو هست تا ذهنت به پله‌ها عادت کنه. معامله‌گر شجاع اونی نیست که نمی‌ترسه، اونیه که مدیریت ریسک داره.';
      } else {
        replyText = `سوال بسیار هوشمندانه‌ای مطرح کردی. در ترید بازار مظنه طلای تهران، همواره به خاطر داشته باش که اخبار سیاسی فقط بهانه دلال‌ها برای ایجاد هیجان مقطعی است. روند اصلی را انس جهانی و برابری عرضه و تقاضا در پله‌های معاملاتی تعیین می‌کند. تمرکزت را روی مأموریت امروز آکادمی بگذار تا انضباط ذهنی‌ات تقویت شود!`;
      }

      setChatHistory(prev => [...prev, {
        id: 'reply_' + Date.now(),
        sender: 'mentor',
        name: senderName,
        avatar: avatar,
        text: replyText,
        time: 'چند ثانیه پیش'
      }]);
      setIsTyping(false);
    }, 1200);
  };

  // Parse metrics based on trade history
  const completedTrades = userState.completedTrades || [];
  const totalTradesCount = completedTrades.length;
  const profitableTrades = completedTrades.filter(t => t.pnl > 0);
  const winRate = totalTradesCount > 0 
    ? Math.round((profitableTrades.length / totalTradesCount) * 100) 
    : 68; // High standard default for a Silver Trader

  // Profit factor calculation
  const grossProfits = profitableTrades.reduce((sum, t) => sum + t.pnl, 0);
  const grossLosses = Math.abs(completedTrades.filter(t => t.pnl < 0).reduce((sum, t) => sum + t.pnl, 0));
  const profitFactor = grossLosses > 0 
    ? (grossProfits / grossLosses).toFixed(2) 
    : '2.35'; // Premium standard default

  // Calculate dynamic Virtual Equity: Cash + Gold balance * gram price
  const goldValuation = userState.goldBalance * currentPrice;
  const totalEquity = userState.rialBalance + goldValuation + userState.pnl;

  // Format to Persian digits
  const formatPersian = (num: number, digits = 0) => {
    return new Intl.NumberFormat('fa-IR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(num);
  };

  const handleQuickDeposit = () => {
    const val = parseFloat(depositAmount);
    if (val > 0) {
      onDeposit(val);
    }
  };

  // Daily Challenge Answer validation
  const handleAnswerSubmit = (index: number) => {
    setSelectedAnswer(index);
    if (index === 1) { // 4.33 is the correct multiplier approx
      setChallengeSolved(true);
      const newXp = xpPoints + 350;
      setXpPoints(newXp);
      localStorage.setItem('goldemy_xp_points', newXp.toString());
      window.dispatchEvent(new Event('storage'));
      setStreakDays(prev => prev + 1);
    } else {
      setChallengeSolved(false);
    }
  };

  return (
    <div className="space-y-8 text-right" dir="rtl">
      
      {/* 1. COMPACT WELCOME HEADER */}
      <div className="relative overflow-hidden rounded-2xl bg-[#1e222d] p-6 border border-[#2a2e39] shadow-lg">
        <div className="absolute top-0 left-0 w-32 h-32 bg-purple-500/[0.03] rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-white">میز کار معاملاتی و آمار بازار</h2>
              <Sparkles className="h-4 w-4 text-[#ffd700] animate-pulse" />
            </div>
            <p className="text-xs text-gray-400 mt-1">کنترل کل دارایی‌های شبیه‌ساز گلدِمی، پوزیشن‌های تعهدی فعال و تاریخچه ترید</p>
          </div>
          <button
            onClick={() => onNavigate && onNavigate('profile')}
            className="self-start sm:self-auto px-4 py-2 bg-[#2a2e39]/50 hover:bg-[#2a2e39] text-xs font-bold text-gray-300 rounded-xl border border-[#2a2e39] transition-all cursor-pointer flex items-center gap-1.5"
          >
            <User className="h-4 w-4 text-purple-400" />
            <span>مشاهده و مدیریت پروفایل کاربری</span>
          </button>
        </div>
      </div>

      {/* GAMIFIED ONBOARDING PROGRESS & ACADEMY METRICS */}
      <div className="bg-gradient-to-r from-yellow-500/10 via-[#1e222d] to-[#1e222d] border border-yellow-500/30 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 -left-12 w-48 h-48 bg-yellow-500/[0.03] rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row gap-6 justify-between">
          
          {/* Main stats block */}
          <div className="space-y-4 flex-1">
            <div className="flex items-center gap-2">
              <div className="bg-yellow-500/10 text-yellow-400 text-[10px] font-black px-2.5 py-1 rounded-full border border-yellow-500/20">
                پرونده آموزشی هوشمند شما (Active Training DNA)
              </div>
              <span className="text-xs text-gray-500">•</span>
              <span className="text-xs text-gray-400">تیپ معاملاتی: <span className="text-[#ffd700] font-bold">{onboardingReport?.tradingDNA?.psychologicalType || 'ریسک‌پذیر قانون‌مند'}</span></span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              
              {/* Stat 1: Current Level */}
              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60">
                <span className="text-[10px] text-gray-500 block mb-1">سطح فعلی نقشه راه</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-white">لول</span>
                  <span className="text-3xl font-sans font-black text-[#ffd700]">۱</span>
                </div>
                <span className="text-[9px] text-emerald-400 font-bold block mt-1">مقدمات بازار طلا</span>
              </div>

              {/* Stat 2: XP Points */}
              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60">
                <span className="text-[10px] text-gray-500 block mb-1">امتیاز تجربه (XP)</span>
                <span className="text-2xl font-sans font-black text-white">{formatPersian(xpPoints)}</span>
                <span className="text-[9px] text-[#ffd700] block mt-1">تا لول بعدی: ۱۵۰ XP</span>
              </div>

              {/* Stat 3: Streak */}
              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60">
                <span className="text-[10px] text-gray-500 block mb-1">حضور متوالی در آکادمی</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-sans font-black text-white">{formatPersian(streakDays)}</span>
                  <span className="text-xs text-gray-400">روز</span>
                </div>
                <span className="text-[9px] text-amber-500 font-bold block mt-1">توالی طلایی فعال 🔥</span>
              </div>

              {/* Stat 4: Virtual Assets */}
              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60">
                <span className="text-[10px] text-gray-500 block mb-1">موجودی حساب تمرینی</span>
                <span className="text-base font-sans font-black text-white block truncate">{formatPersian(userState.rialBalance)} تومان</span>
                <span className="text-[9px] text-emerald-400 block mt-1">آماده برای معاملات تعهدی</span>
              </div>

            </div>

            {/* Today's Mission & Today's Lesson */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-yellow-500/5 rounded-2xl border border-yellow-500/10 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl bg-yellow-500/10 flex items-center justify-center shrink-0">
                  <Trophy className="h-4 w-4 text-[#ffd700]" />
                </div>
                <div>
                  <span className="text-[10px] text-yellow-500 font-black block">🎯 مأموریت امروز معامله‌گر:</span>
                  <p className="text-xs text-white font-bold mt-1">ثبت اولین معامله دمو بر اساس محاسبه حباب طلا</p>
                  <span className="text-[9px] text-gray-400 block mt-1">پاداش: +۱۵۰ XP پس از تکمیل تعهد</span>
                </div>
              </div>

              <div className="p-4 bg-blue-500/5 rounded-2xl border border-blue-500/10 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
                  <BookOpen className="h-4 w-4 text-blue-400" />
                </div>
                <div>
                  <span className="text-[10px] text-blue-400 font-black block">📖 درس روزانه مربی:</span>
                  <p className="text-xs text-white font-bold mt-1">چگونه حباب سکه را در ۲ دقیقه محاسبه کنیم؟</p>
                  <span className="text-[9px] text-gray-400 block mt-1">پیش‌نیاز فهم فرآیند عرضه و تقاضا در پله‌آهنی</span>
                </div>
              </div>
            </div>

            {/* Progress Meters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-gray-400">میزان پیشرفت تئوری و یادگیری:</span>
                  <span className="text-[#ffd700] font-sans font-bold">۲۵٪</span>
                </div>
                <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden border border-[#2a2e39]/50">
                  <div className="h-full bg-yellow-500" style={{ width: '25%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-gray-400">میزان پیشرفت شبیه‌سازی عملی:</span>
                  <span className="text-emerald-400 font-sans font-bold">۱۵٪</span>
                </div>
                <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden border border-[#2a2e39]/50">
                  <div className="h-full bg-emerald-500" style={{ width: '15%' }} />
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: AI Feedback, Milestone, Challenge */}
          <div className="w-full lg:w-80 bg-[#131722]/50 border border-[#2a2e39]/80 rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-1 text-[11px] font-black text-[#ffd700]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>آخرین بازخورد هوشمند مربی (حاج مرتضی)</span>
              </div>
              <p className="text-[11px] text-gray-300 leading-relaxed bg-[#181c26]/60 p-3 rounded-xl border border-[#2a2e39]/40">
                «مربی: عالی پیش رفتی! اما دیروز حجم معاملاتت در مظنه ۱۷ عیار زیاد بود؛ امروز تمرکزت روی پایبندی به حد ضرر باشه و از طمع بپرهیز.»
              </p>
            </div>

            <div className="space-y-2 border-t border-[#2a2e39]/60 pt-3 text-[10px]">
              <div className="flex justify-between">
                <span className="text-gray-500">نشانه بعدی مسیر رشد:</span>
                <span className="text-white font-bold">رسیدن به لول ۳</span>
              </div>
              <p className="text-gray-400 text-right leading-relaxed bg-[#131722] p-2 rounded-lg">
                قفل باز شدن ابزار سنتی تبدیل مثقال به گرم ۱۸ عیار
              </p>
            </div>

            <div className="space-y-1.5 bg-red-500/5 border border-red-500/15 p-3 rounded-xl">
              <span className="text-[9px] font-bold text-red-400 block">🔥 چالش پیش‌روی شما:</span>
              <span className="text-[11px] text-white font-bold block">چالش استرس فازی سبزه میدان</span>
              <p className="text-[9.5px] text-gray-400 leading-normal">
                شبیه‌سازی نوسانات فاندامنتال اونس طلا در اخبار FOMC آمریکا بدون لیکویید شدن.
              </p>
            </div>
          </div>

        </div>

      </div>

      {/* BIGGEST DASHBOARD CARD: CONVERSATIONAL AI ANALYSIS DEBATES */}
      <div className="bg-gradient-to-tr from-[#161a29] via-[#1a1f33] to-[#121622] border border-blue-500/25 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-blue-500/[0.03] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-[#ffd700]/[0.01] rounded-full blur-3xl pointer-events-none" />
        
        {/* Header with Title and Topic Selector Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#2a2e39] pb-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
              </span>
              <h3 className="text-sm font-black text-white">تحلیل زنده مربیان و هوش مصنوعی کوانت (Goldemy AI Debates)</h3>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">بزرگ‌ترین و عمیق‌ترین مانیتورینگ بازار به سبک گفتگوی دو مربی برجسته و سیستم کوانت هوشمند</p>
          </div>

          {/* Interactive Topic Selector Tabs */}
          <div className="flex gap-1 bg-[#131722] p-1 rounded-xl border border-[#2a2e39] self-start lg:self-auto">
            <button
              onClick={() => setActiveAnalysisTopic('hobbab')}
              className={`px-3 py-1.5 text-[11px] rounded-lg font-bold transition-all ${
                activeAnalysisTopic === 'hobbab'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              فرمول محاسباتی حباب
            </button>
            <button
              onClick={() => setActiveAnalysisTopic('spot')}
              className={`px-3 py-1.5 text-[11px] rounded-lg font-bold transition-all ${
                activeAnalysisTopic === 'spot'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              کف‌سازی تاریخی انس
            </button>
            <button
              onClick={() => setActiveAnalysisTopic('psychology')}
              className={`px-3 py-1.5 text-[11px] rounded-lg font-bold transition-all ${
                activeAnalysisTopic === 'psychology'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              روانشناسی تله‌های بازار
            </button>
          </div>
        </div>

        {/* Conversation Dialog Area based on topic */}
        <div className="space-y-4">
          {activeAnalysisTopic === 'hobbab' && (
            <>
              {/* Message 1: AI Quant */}
              <div className="flex gap-4 items-start max-w-3xl">
                <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=150" alt="Quant Bot" className="w-9 h-9 rounded-full object-cover border border-blue-500 shrink-0" />
                <div className="bg-[#1e222d]/80 rounded-2xl p-4 border border-[#2a2e39]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-black text-blue-400">سیستم هوش مصنوعی کوانت (Goldemy AI)</span>
                    <span className="text-[9px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded">QUANT MODEL</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    بر اساس آخرین تغذیه اطلاعاتی، حباب واقعی سکه امامی ضرب ۸۶ به سقف تاریخی ۲۶.۴٪ معادل {formatPersian(7850000)} تومان رسیده است. همزمان انحراف معیار مظنه طلا نشان می‌دهد این حجم حباب در محدوده ریسک اشباع خرید (RSI &gt; 80) قرار گرفته و احتمال اصلاح قیمتی بالا است.
                  </p>
                </div>
              </div>

              {/* Message 2: Ostad Talachi */}
              <div className="flex gap-4 items-start max-w-3xl mr-auto flex-row-reverse">
                <img src="https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=150" alt="Talachi" className="w-9 h-9 rounded-full object-cover border border-[#ffd700] shrink-0" />
                <div className="bg-[#24211a] rounded-2xl p-4 border border-yellow-500/20 text-right">
                  <div className="flex items-center gap-2 mb-1 justify-start">
                    <span className="text-xs font-black text-[#ffd700]">استاد طلاچی (veteran بازار)</span>
                    <span className="text-[9px] bg-yellow-500/10 text-[#ffd700] px-1.5 py-0.5 rounded">کف بازار سبزه میدان</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    کوانت جان، محاسباتت قشنگه ولی دلال‌های کله‌گنده‌ای که پله‌آهنی رو کنترل می‌کنن کاری به انحراف معیار تو ندارن! اون‌ها نگاه می‌کنن ببینن چقدر آماتور بدبخت با دلار هیجانی هجوم میاره واسه خرید ربع سکه. ربع سکه حباب ۴۲ درصدی داره! یعنی عملاً نصف پولتو داری باد هوا می‌خری. این بازی همیشه یه جور تموم میشه؛ تا حباب به سقف رسید، بانک مرکزی با یک خبر عرضه سکه سوزن می‌زنه زیر حباب و آماتورها رو می‌فرسته هوا! امروز به جای خرید سکه، روی آبشده ۱۷ عیار تمرکز کن که حبابش نزدیک به صفره.
                  </p>
                </div>
              </div>

              {/* Message 3: Haji Morteza */}
              <div className="flex gap-4 items-start max-w-3xl">
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" alt="Haji Morteza" className="w-9 h-9 rounded-full object-cover border border-emerald-500 shrink-0" />
                <div className="bg-[#16241e] rounded-2xl p-4 border border-emerald-500/20">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-black text-emerald-400">مربی طلایی شما (حاج مرتضی)</span>
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded">مدیریت سرمایه عاقلانه</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    حرف هر دو بزرگوار کاملاً متین است. کوانت آمار دقیق علمی به ما می‌دهد و طلاچی سناریوی هیجانی بازار فیزیکی را واکاوی می‌کند. برآیند این دو برای معامله‌گر باهوش چیست؟ «حفظ بیعانه و عدم ورود به پله‌های بالاتر در اوج قیمت». توصیه من به تو این است که امروز پوزیشن خریدی در سکه باز نکنی. در شبیه‌ساز ما مظنه آبشده معامله کن که ارزش عادلانه داشته باشد.
                  </p>
                </div>
              </div>
            </>
          )}

          {activeAnalysisTopic === 'spot' && (
            <>
              {/* Message 1: AI Quant */}
              <div className="flex gap-4 items-start max-w-3xl">
                <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=150" alt="Quant Bot" className="w-9 h-9 rounded-full object-cover border border-blue-500 shrink-0" />
                <div className="bg-[#1e222d]/80 rounded-2xl p-4 border border-[#2a2e39]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-black text-blue-400">سیستم هوش مصنوعی کوانت (Goldemy AI)</span>
                    <span className="text-[9px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded">QUANT MODEL</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    انس جهانی طلا (XAU/USD) پس از تست مکرر سطح مقاومتی ۲۴۵۰ دلار، با تثبیت روی ۲۴۲۰ دلار واگرایی مثبت جدیدی ثبت کرده است. الگوی نمودار حاکی از ایجاد یک کف حمایتی بتنی است که در صورت عبور پرحجم از ۲۴۶۵، کانال صعودی جدیدی به سمت ۲۵۰۰ دلار باز خواهد کرد.
                  </p>
                </div>
              </div>

              {/* Message 2: Ostad Talachi */}
              <div className="flex gap-4 items-start max-w-3xl mr-auto flex-row-reverse">
                <img src="https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=150" alt="Talachi" className="w-9 h-9 rounded-full object-cover border border-[#ffd700] shrink-0" />
                <div className="bg-[#24211a] rounded-2xl p-4 border border-yellow-500/20 text-right">
                  <div className="flex items-center gap-2 mb-1 justify-start">
                    <span className="text-xs font-black text-[#ffd700]">استاد طلاچی (veteran بازار)</span>
                    <span className="text-[9px] bg-yellow-500/10 text-[#ffd700] px-1.5 py-0.5 rounded">کف بازار سبزه میدان</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    انس قوی است، پس پله‌های خرید آبشده باید با شیب ملایم‌تری انتخاب شوند. جوری اهرم نزن که یک نوسان اصلاحی کوچیک اونس قبل نیویورک، بیعانه حساب شبیه‌سازتو ذوب کنه!
                  </p>
                </div>
              </div>

              {/* Message 3: Haji Morteza */}
              <div className="flex gap-4 items-start max-w-3xl">
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" alt="Haji Morteza" className="w-9 h-9 rounded-full object-cover border border-emerald-500 shrink-0" />
                <div className="bg-[#16241e] rounded-2xl p-4 border border-emerald-500/20">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-black text-emerald-400">مربی طلایی شما (حاج مرتضی)</span>
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded">مدیریت سرمایه عاقلانه</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    من این واگرایی را می‌پسندم. اونس قوی یعنی طلا پشتوانه بنیادی قدرتمندی دارد. برای تریدرهای ما، باز کردن یک پوزیشن خرید تعهدی پله‌ای (با اهرم کم، حداکثر ۲x) در نزدیکی سطح ۲۴۲۰ بسیار منطقی است. حد ضررتان را دقیقاً روی ۲۴۰۵ بگذارید تا شب با خیال راحت بخوابید.
                  </p>
                </div>
              </div>
            </>
          )}

          {activeAnalysisTopic === 'psychology' && (
            <>
              {/* Message 1: Haji Morteza */}
              <div className="flex gap-4 items-start max-w-3xl">
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150" alt="Haji Morteza" className="w-9 h-9 rounded-full object-cover border border-emerald-500 shrink-0" />
                <div className="bg-[#16241e] rounded-2xl p-4 border border-emerald-500/20">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-black text-emerald-400">مربی طلایی شما (حاج مرتضی)</span>
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded">مدیریت سرمایه عاقلانه</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    دیروز معامله‌گری در چالش روزانه می‌گفت: «وقتی بازار شلوغ می‌شود، مغزم فریز می‌شود و دکمه خرید یا فروش را کورکورانه می‌زنم». این همان تله فومو (FOMO) یا ترس از جا ماندن است. بزرگ‌ترین عامل نابودی تریدر در بازار طلا، ناتوانی در تماشای بازار بدون داشتن پوزیشن فعال است.
                  </p>
                </div>
              </div>

              {/* Message 2: Ostad Talachi */}
              <div className="flex gap-4 items-start max-w-3xl mr-auto flex-row-reverse">
                <img src="https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=150" alt="Talachi" className="w-9 h-9 rounded-full object-cover border border-[#ffd700] shrink-0" />
                <div className="bg-[#24211a] rounded-2xl p-4 border border-yellow-500/20 text-right">
                  <div className="flex items-center gap-2 mb-1 justify-start">
                    <span className="text-xs font-black text-[#ffd700]">استاد طلاچی (veteran بازار)</span>
                    <span className="text-[9px] bg-yellow-500/10 text-[#ffd700] px-1.5 py-0.5 rounded">کف بازار سبزه میدان</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    آخ گفتی حاج مرتضی! آماتور به چارت خیره میشه، قیمت جابجا میشه تپش قلب می‌گیره. با خودش میگه «وای طلا رفت بالا، الان نخرم تا آخر شب باید دو برابر پول بدم!» بدو بدو پوزیشن می‌خره در اوج! دلال‌ها هم منتظر همین لقمه‌های راحت هستن. معاملات شبانه تلگرامی ساعت ۱ نصف شب دقیقاً مصداق این قمار ذهنیه. تا زمانی که یاد نگیری چارت رو ببینی و دستت نره روی دکمه ثبت سفارش، فقط داری جیب صنف بزرگ سبزه میدان رو پر می‌کنی!
                  </p>
                </div>
              </div>

              {/* Message 3: AI Quant */}
              <div className="flex gap-4 items-start max-w-3xl">
                <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=150" alt="Quant Bot" className="w-9 h-9 rounded-full object-cover border border-blue-500 shrink-0" />
                <div className="bg-[#1e222d]/80 rounded-2xl p-4 border border-[#2a2e39]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-black text-blue-400">سیستم هوش مصنوعی کوانت (Goldemy AI)</span>
                    <span className="text-[9px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded">QUANT MODEL</span>
                  </div>
                  <p className="text-[11.5px] text-gray-300 leading-relaxed">
                    داده‌های معاملاتی نشان می‌دهند معامله‌گرانی که زمان ثبت سفارش آن‌ها بیش از ۵ دقیقه بعد از اعلام خبر است، به دلیل لغزش قیمت (Slippage) با نرخ افت عملکرد ۴۳ درصدی مواجه می‌شوند. پیشنهاد کوانت: زمان نوسانات هیجانی کلاً دست از ترید بکشید.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ECOSYSTEM OS PILLARS - Visually connected pillars */}
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/[0.02] rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/[0.02] rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
              <span>ارکان شش‌گانه هسته سیستم‌عامل گلدِمی (OS Core Pillars)</span>
            </h3>
            <p className="text-[11px] text-gray-400 mt-1">همبستگی هوشمند ابزارهای تحلیل، معامله دمو و مربی شخصی تریدینگ</p>
          </div>
          <span className="text-[10px] font-mono font-bold bg-[#131722] text-amber-400 border border-amber-500/20 px-3 py-1 rounded-full">
            GOLDEMY OS v3.0
          </span>
        </div>

        <div className="relative grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Connector Line SVG behind cards for beautiful visual feeling (hidden on mobile) */}
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-amber-500/10 via-purple-500/20 to-amber-500/10 hidden lg:block -z-10" />

          {[
            { name: '🧪 آزمایشگاه (Lab)', desc: 'شبیه‌ساز تابلوی سبزه میدان و پله‌بندی خرید', glow: 'shadow-[0_0_15px_rgba(245,158,11,0.15)] border-amber-500/30' },
            { name: '🧠 مربی هوش مصنوعی', desc: 'تحلیل روانشناختی و بازخورد استاد طلاچی', glow: 'shadow-[0_0_15px_rgba(168,85,247,0.15)] border-purple-500/30' },
            { name: '📒 ژورنال هوشمند', desc: 'ثبت احساسات ترید و واکاوی اشتباهات', glow: 'shadow-[0_0_15px_rgba(59,130,246,0.15)] border-blue-500/30' },
            { name: '📡 رادار بازار طلا', desc: 'فرمول‌های مظنه، حباب و اونس جهانی زنده', glow: 'shadow-[0_0_15px_rgba(236,72,153,0.15)] border-pink-500/30' },
            { name: '🎮 مرکز بازی ترید', desc: 'کسب امتیاز XP و صعود به رتبه‌های برتر دمو', glow: 'shadow-[0_0_15px_rgba(16,185,129,0.15)] border-emerald-500/30' },
            { name: '🎓 آکادمی گلدِمی', desc: 'یادگیری محاسبات بنکداری و مدیریت ریسک', glow: 'shadow-[0_0_15px_rgba(99,102,241,0.15)] border-indigo-500/30' }
          ].map((pillar, i) => (
            <div 
              key={i} 
              className={`bg-[#131722]/80 backdrop-blur-md p-4 rounded-2xl border flex flex-col items-center text-center justify-between min-h-[140px] hover:scale-105 transition-all duration-300 ${pillar.glow}`}
            >
              <span className="text-3xl filter drop-shadow-[0_0_5px_rgba(255,255,255,0.2)] mb-2 animate-pulse" style={{ animationDelay: `${i * 150}ms` }}>
                {pillar.name.split(' ')[0]}
              </span>
              <h4 className="text-xs font-bold text-white mb-1">{pillar.name}</h4>
              <p className="text-[9.5px] text-gray-400 leading-relaxed font-sans">{pillar.desc}</p>
              <div className="w-full mt-2 pt-2 border-t border-[#2a2e39]/30 flex justify-center">
                <span className="text-[8px] uppercase tracking-wider font-mono text-gray-500 font-bold">Pillar {(i+1).toString().padStart(2, '0')}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. PORTFOLIO & ASSETS OVERVIEW (3-Column Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Card 1: Total Virtual Equity */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 relative overflow-hidden group hover:border-[#ffd700]/30 transition-all shadow-lg flex flex-col justify-between min-h-[160px]">
          <div className="absolute top-0 left-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <span className="text-xs text-gray-400 font-semibold">ارزش کل دارایی‌ها (ریالی + طلا)</span>
            <div className="p-2 bg-amber-500/10 rounded-xl text-amber-400">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black font-mono text-[#ffd700] tracking-tight leading-none">
              {formatPersian(totalEquity)} <span className="text-xs font-sans text-gray-400 font-normal">تومان</span>
            </h3>
            <p className="text-[10px] text-gray-500 mt-2">
              شامل موجودی نقد ریالی و ارزش {formatPersian(userState.goldBalance, 2)} گرم طلا به نرخ زنده بازار.
            </p>
          </div>
        </div>

        {/* Card 2: Today's PnL */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 relative overflow-hidden group hover:border-emerald-500/30 transition-all shadow-lg flex flex-col justify-between min-h-[160px]">
          <div className="absolute top-0 left-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <span className="text-xs text-gray-400 font-semibold">سود و زیان امروز (PnL)</span>
            <div className={`p-2 rounded-xl ${userState.pnl >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-400/10 text-red-400'}`}>
              {userState.pnl >= 0 ? <TrendingUp className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
            </div>
          </div>
          <div className="mt-4 flex justify-between items-end">
            <div>
              <h3 className={`text-2xl font-black font-mono tracking-tight leading-none ${userState.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {userState.pnl >= 0 ? '+' : ''}{formatPersian(userState.pnl)} <span className="text-xs font-sans text-gray-400 font-normal">تومان</span>
              </h3>
              <p className="text-[10px] text-gray-500 mt-2">نوسانات تجمعی کلیه موقعیت‌های باز شبیه‌ساز.</p>
            </div>
            
            {/* Minimal SVG Sparkline Chart */}
            <div className="w-20 h-10 overflow-visible opacity-80">
              <svg viewBox="0 0 100 40" className="w-full h-full">
                <path 
                  d={userState.pnl >= 0 
                    ? "M 0 35 Q 25 10 50 25 T 100 5" 
                    : "M 0 10 Q 25 35 50 15 T 100 35"
                  } 
                  fill="none" 
                  stroke={userState.pnl >= 0 ? "#10b981" : "#f87171"} 
                  strokeWidth="3" 
                  strokeLinecap="round"
                />
                {/* Glow dot */}
                <circle cx="100" cy={userState.pnl >= 0 ? "5" : "35"} r="4" fill={userState.pnl >= 0 ? "#10b981" : "#f87171"} />
              </svg>
            </div>
          </div>
        </div>

        {/* Card 3: Buying Power */}
        <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 relative overflow-hidden group hover:border-indigo-500/30 transition-all shadow-lg flex flex-col justify-between min-h-[160px]">
          <div className="absolute top-0 left-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <span className="text-xs text-gray-400 font-semibold">قدرت خرید / مارجین آزاد ریالی</span>
            <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
              <Coins className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black font-mono text-white tracking-tight leading-none">
              {formatPersian(userState.rialBalance)} <span className="text-xs font-sans text-gray-400 font-normal">تومان</span>
            </h3>
            <p className="text-[10px] text-gray-500 mt-2">نقدینگی آزاد ریالی جهت ورود پله‌ای به بازارهای تعهدی خرید یا فروش.</p>
          </div>
        </div>

      </div>

      {/* 3. PERFORMANCE SNAPSHOT (Circular Progress Rings) */}
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-xl space-y-6">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Award className="h-5 w-5 text-purple-400 animate-pulse" />
            <span>خلاصه عملکرد معاملاتی و کنترل ریسک زرگری</span>
          </h3>
          <p className="text-[11px] text-gray-400 mt-1">این آمار نشان‌دهنده انضباط تریدینگ و قدرت تصمیم‌گیری شما بر اساس فرمول‌های گلدِمی است.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
          
          {/* Win Rate Ring */}
          <div className="flex flex-col items-center p-4 bg-[#131722]/50 border border-[#2a2e39]/50 rounded-2xl">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="absolute w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r="38" stroke="#2a2e39" strokeWidth="6" fill="transparent" />
                <motion.circle 
                  cx="48" cy="48" r="38" 
                  stroke="#10b981" strokeWidth="6" fill="transparent" 
                  strokeDasharray="238.7"
                  initial={{ strokeDashoffset: 238.7 }}
                  animate={{ strokeDashoffset: 238.7 - (238.7 * winRate) / 100 }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                />
              </svg>
              <div className="text-center">
                <span className="text-lg font-black text-white font-mono">{formatPersian(winRate)}٪</span>
              </div>
            </div>
            <span className="text-xs font-bold text-gray-300 mt-3">نرخ برد (Win Rate)</span>
            <span className="text-[10px] text-gray-500 mt-1">مبتنی بر {formatPersian(totalTradesCount)} معامله نهایی</span>
          </div>

          {/* Profit Factor Ring */}
          <div className="flex flex-col items-center p-4 bg-[#131722]/50 border border-[#2a2e39]/50 rounded-2xl">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="absolute w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r="38" stroke="#2a2e39" strokeWidth="6" fill="transparent" />
                <motion.circle 
                  cx="48" cy="48" r="38" 
                  stroke="#8b5cf6" strokeWidth="6" fill="transparent" 
                  strokeDasharray="238.7"
                  initial={{ strokeDashoffset: 238.7 }}
                  animate={{ strokeDashoffset: 238.7 - (238.7 * Math.min(3, parseFloat(profitFactor))) / 3 }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                />
              </svg>
              <div className="text-center">
                <span className="text-lg font-black text-white font-mono">{profitFactor}</span>
              </div>
            </div>
            <span className="text-xs font-bold text-gray-300 mt-3">فاکتور سود (Profit Factor)</span>
            <span className="text-[10px] text-gray-500 mt-1">نسبت سود به کل ضررها</span>
          </div>

          {/* Open Positions Ring */}
          <div className="flex flex-col items-center p-4 bg-[#131722]/50 border border-[#2a2e39]/50 rounded-2xl">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="absolute w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r="38" stroke="#2a2e39" strokeWidth="6" fill="transparent" />
                <motion.circle 
                  cx="48" cy="48" r="38" 
                  stroke="#3b82f6" strokeWidth="6" fill="transparent" 
                  strokeDasharray="238.7"
                  initial={{ strokeDashoffset: 238.7 }}
                  animate={{ strokeDashoffset: 238.7 - (238.7 * Math.min(5, userState.positions.length)) / 5 }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                />
              </svg>
              <div className="text-center">
                <span className="text-lg font-black text-white font-mono">{formatPersian(userState.positions.length)}</span>
              </div>
            </div>
            <span className="text-xs font-bold text-gray-300 mt-3">تعهدات باز فعال</span>
            <span className="text-[10px] text-gray-500 mt-1">موقعیت‌های معلق در تابلوی طلا</span>
          </div>

          {/* Max Drawdown Ring */}
          <div className="flex flex-col items-center p-4 bg-[#131722]/50 border border-[#2a2e39]/50 rounded-2xl">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="absolute w-full h-full transform -rotate-90">
                <circle cx="48" cy="48" r="38" stroke="#2a2e39" strokeWidth="6" fill="transparent" />
                <motion.circle 
                  cx="48" cy="48" r="38" 
                  stroke="#f43f5e" strokeWidth="6" fill="transparent" 
                  strokeDasharray="238.7"
                  initial={{ strokeDashoffset: 238.7 }}
                  animate={{ strokeDashoffset: 238.7 - (238.7 * 4.2) / 10 }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                />
              </svg>
              <div className="text-center">
                <span className="text-lg font-black text-rose-500 font-mono">۴.۲٪</span>
              </div>
            </div>
            <span className="text-xs font-bold text-gray-300 mt-3">بیشترین ضرر متوالی</span>
            <span className="text-[10px] text-gray-500 mt-1">انحراف ریسک در بازه هفتگی</span>
          </div>

        </div>
      </div>

      {/* 4. QUICK ACTIONS / LAUNCHPAD (Bottom Section) */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white">پرتاب‌گر سریع خدمات آکادمی گلدِمی</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Action A: Enter Terminal */}
          <button 
            onClick={() => onNavigate && onNavigate('terminal')}
            className="text-right p-5 rounded-3xl bg-gradient-to-tr from-emerald-900/40 to-slate-900 border border-emerald-500/20 hover:border-emerald-500/50 transition-all hover:scale-[1.02] shadow-md group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/[0.02] rounded-full blur-2xl pointer-events-none" />
            <div className="flex justify-between items-center mb-4">
              <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-400 group-hover:scale-110 transition-transform">
                <TrendingUp className="h-6 w-6" />
              </div>
              <ArrowLeft className="h-5 w-5 text-gray-500 group-hover:text-emerald-400 transform hover:translate-x-1 transition-transform" />
            </div>
            <h4 className="text-sm font-bold text-white mb-1">ترمینال معاملاتی طلا آب‌شده 📈</h4>
            <p className="text-[11px] text-gray-400 leading-relaxed">ورود به پنل سفارشات، رصد عمق بازار، اردر بوک سبزه میدان و ثبت تعهدات خرید و فروش سریع طلا.</p>
          </button>

          {/* Action B: Review Journal */}
          <button 
            onClick={() => onNavigate && onNavigate('journal')}
            className="text-right p-5 rounded-3xl bg-gradient-to-tr from-purple-900/40 to-slate-900 border border-purple-500/20 hover:border-purple-500/50 transition-all hover:scale-[1.02] shadow-md group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/[0.02] rounded-full blur-2xl pointer-events-none" />
            <div className="flex justify-between items-center mb-4">
              <div className="p-3 bg-purple-500/10 rounded-2xl text-purple-400 group-hover:scale-110 transition-transform">
                <BookOpen className="h-6 w-6" />
              </div>
              <ArrowLeft className="h-5 w-5 text-gray-500 group-hover:text-purple-400 transform hover:translate-x-1 transition-transform" />
            </div>
            <h4 className="text-sm font-bold text-white mb-1">ژورنال روانشناسی و بازخورد هوش مصنوعی 🤖</h4>
            <p className="text-[11px] text-gray-400 leading-relaxed">بررسی تحلیل‌های دقیق استاد طلاچی بر روی معاملات شما و دریافت XP بابت مرور اشتباهات بازار.</p>
          </button>

          {/* Action C: Play Challenge */}
          <button 
            onClick={() => setShowChallenge(true)}
            className="text-right p-5 rounded-3xl bg-gradient-to-tr from-amber-900/40 to-slate-900 border border-amber-500/20 hover:border-amber-500/50 transition-all hover:scale-[1.02] shadow-md group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/[0.02] rounded-full blur-2xl pointer-events-none" />
            <div className="flex justify-between items-center mb-4">
              <div className="p-3 bg-amber-500/10 rounded-2xl text-[#ffd700] group-hover:scale-110 transition-transform">
                <Trophy className="h-6 w-6 animate-bounce" />
              </div>
              <span className="text-[10px] font-bold text-[#ffd700] bg-amber-500/20 px-2 py-0.5 rounded-full">+۳۵۰ XP</span>
            </div>
            <h4 className="text-sm font-bold text-white mb-1">شرکت در چالش روزانه و معما 🏆</h4>
            <p className="text-[11px] text-gray-400 leading-relaxed">یک معمای تخصصی طلا یا نرخ مظنه و حباب را حل کنید و امتیاز فوق‌العاده صعود به لیگ الماس بگیرید.</p>
          </button>

        </div>
      </div>

      {/* QUICK DEPOSIT & ACCOUNT CONFIGURATION */}
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-xl">
        <h4 className="text-xs font-bold text-white flex items-center gap-2 mb-4">
          <Landmark className="h-4 w-4 text-emerald-400" />
          <span>پیکربندی حساب دمو و افزایش شارژ مجازی</span>
        </h4>
        
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="text-[10px] text-gray-400 block mb-1.5">مبلغ مورد نیاز برای واریز دمو (به تومان):</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="bg-[#131722] border border-[#2a2e39] text-sm text-white rounded-xl px-4 py-2 w-full text-right font-mono focus:border-amber-500 outline-none"
                placeholder="مبلغ دمو"
              />
              <button
                onClick={handleQuickDeposit}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs py-2 px-6 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
              >
                <Plus className="h-4 w-4" />
                <span>شارژ آنی حساب</span>
              </button>
            </div>
          </div>

          <div className="flex items-end">
            <button
              onClick={onResetAccount}
              className="w-full sm:w-auto text-xs text-gray-300 hover:text-white flex items-center justify-center gap-2 px-5 py-2.5 bg-[#131722] hover:bg-[#2a2e39] rounded-xl border border-[#2a2e39] cursor-pointer transition-colors"
            >
              <RefreshCw className="h-4 w-4 text-indigo-400 animate-spin" style={{ animationDuration: '4s' }} />
              <span>ریست کل سبد دارایی و معاملات دمو</span>
            </button>
          </div>
        </div>
      </div>

      {/* DAILY CHALLENGE MODAL POPUP */}
      <AnimatePresence>
        {showChallenge && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-[#1e222d] border border-amber-500/30 w-full max-w-md rounded-3xl p-6 shadow-2xl relative"
            >
              <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 rounded-t-3xl" />
              
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-yellow-400" />
                  <h4 className="text-sm font-bold text-white">چالش محاسباتی روزانه طلا</h4>
                </div>
                <span className="text-[10px] bg-amber-500/20 text-[#ffd700] px-2 py-0.5 rounded-full font-bold">
                  ۳۵۰ XP پاداش ویژه
                </span>
              </div>

              <p className="text-xs text-gray-300 leading-relaxed mb-6">
                به عنوان معامله‌گر حرفه‌ای گلدِمی، اگر قیمت یک گرم طلای ۱۸ عیار آب شده در بازار سبزه میدان <strong className="text-yellow-400 font-bold">۴,۲۵۰,۰۰۰ تومان</strong> باشد، ضریب سنتی تبدیل آن به مظنه طلا (قیمت یک مثقال طلای ۱۷ عیار) چقدر است؟
              </p>

              <div className="space-y-3 mb-6">
                {[
                  { id: 0, text: 'الف) ۳.۱۴۱۵ (ضریب پی اونس طلای جهانی)', correct: false },
                  { id: 1, text: 'ب) ۴.۳۳۱۵ (ضریب استاندارد مثقال به گرم ۱۸)', correct: true },
                  { id: 2, text: 'ج) ۵.۲۴۰۰ (نرخ تبدیل طلای ۲۴ عیار به شمش)', correct: false }
                ].map((ans, index) => {
                  let borderStyle = "border-[#2a2e39]";
                  let bgStyle = "bg-[#131722]/50 hover:bg-[#2a2e39]/50 text-white";

                  if (selectedAnswer !== null) {
                    if (ans.correct) {
                      borderStyle = "border-emerald-500";
                      bgStyle = "bg-emerald-500/10 text-emerald-400";
                    } else if (selectedAnswer === index) {
                      borderStyle = "border-rose-500";
                      bgStyle = "bg-rose-500/10 text-rose-400";
                    }
                  }

                  return (
                    <button 
                      key={ans.id}
                      disabled={selectedAnswer !== null}
                      onClick={() => handleAnswerSubmit(index)}
                      className={`w-full text-right p-4 rounded-2xl border text-xs font-semibold transition-all flex items-center justify-between ${borderStyle} ${bgStyle}`}
                    >
                      <span>{ans.text}</span>
                      {selectedAnswer !== null && ans.correct && <CheckCircle className="h-4 w-4 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>

              {selectedAnswer !== null && (
                <div className="p-3 rounded-2xl bg-slate-900/40 border border-[#2a2e39] text-[11px] mb-6">
                  {challengeSolved ? (
                    <span className="text-emerald-400 font-bold block">🎉 بنازم! کاملاً درست بود. ۳۵۰ امتیاز (XP) به شما پاداش داده شد و روزهای متوالی ترید شما تمدید گردید!</span>
                  ) : (
                    <span className="text-rose-400 font-bold block">❌ اشتباه بود! نگران نباشید، فرمول صحیح تبدیل مظنه طلا برابر با (قیمت ۱ گرم طلای ۱۸ عیار ضرب در ۴.۳۳۱۵۲) می‌باشد.</span>
                  )}
                </div>
              )}

              <div className="flex gap-2">
                <button 
                  onClick={() => {
                    setShowChallenge(false);
                    setSelectedAnswer(null);
                    setChallengeSolved(false);
                  }}
                  className="w-full bg-[#2a2e39] hover:bg-[#323644] text-white text-xs font-bold py-3 rounded-xl transition-all"
                >
                  بستن پنجره چالش
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* STICKY ACTIVE AI COACH CHAT WIDGET */}
      <div className="fixed bottom-6 left-6 z-50 select-none">
        {/* Floating Action Button (FAB) */}
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 flex items-center justify-center shadow-[0_4px_20px_rgba(245,158,11,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer border border-[#ffd700]"
        >
          {isChatOpen ? (
            <span className="text-xl font-bold font-sans">×</span>
          ) : (
            <div className="relative">
              <MessageSquare className="h-6 w-6 stroke-[2.5]" />
              <span className="absolute -top-2.5 -right-2.5 bg-rose-500 text-white font-sans text-[9px] font-bold px-1.5 py-0.5 rounded-full animate-bounce">
                ۱
              </span>
            </div>
          )}
          {/* Pulsing halo */}
          <span className="absolute -inset-1.5 rounded-full border border-yellow-500/30 animate-ping pointer-events-none" />
        </button>

        {/* Floating Chat Panel */}
        <AnimatePresence>
          {isChatOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30, x: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30, x: -10 }}
              className="absolute bottom-16 left-0 w-[340px] sm:w-[380px] h-[480px] bg-[#1a1e29] border border-amber-500/30 rounded-3xl shadow-[0_10px_40px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden text-right"
              dir="rtl"
            >
              {/* Header */}
              <div className="bg-[#1e222d] border-b border-[#2a2e39] p-4 flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <img
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150"
                      alt="Mentor Haji"
                      className="w-10 h-10 rounded-full object-cover border border-[#ffd700]"
                    />
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#1a1e29] animate-pulse" />
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-white">حجره مشورت با حاج مرتضی و طلاچی</h5>
                    <span className="text-[9.5px] text-emerald-400 font-bold block mt-0.5">مربی هوشمند و فعال بازار آنلاین</span>
                  </div>
                </div>
                <button
                  onClick={() => setIsChatOpen(false)}
                  className="text-gray-400 hover:text-white text-xs font-sans font-bold bg-[#131722] px-2 py-1 rounded-lg border border-[#2a2e39]"
                >
                  پنهان کردن
                </button>
              </div>

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#12141c]">
                {chatHistory.map((msg) => {
                  const isMentor = msg.sender === 'mentor';
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 items-start ${isMentor ? 'justify-start' : 'flex-row-reverse justify-start'}`}
                    >
                      <img
                        src={msg.avatar}
                        alt={msg.name}
                        className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#2a2e39]"
                      />
                      <div className="max-w-[80%]">
                        <div className="flex items-center gap-1.5 mb-1 justify-start">
                          <span className={`text-[9.5px] font-black ${isMentor ? 'text-[#ffd700]' : 'text-purple-400'}`}>
                            {msg.name}
                          </span>
                          <span className="text-[8px] text-gray-500">{msg.time}</span>
                        </div>
                        <div
                          className={`p-3 rounded-2xl text-[11px] leading-relaxed border ${
                            isMentor
                              ? 'bg-[#1e222d] text-gray-200 border-[#2a2e39] rounded-tr-none'
                              : 'bg-indigo-600/20 text-indigo-200 border-indigo-500/30 rounded-tl-none'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isTyping && (
                  <div className="flex gap-3 items-start justify-start animate-pulse">
                    <img
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150"
                      alt="Typing..."
                      className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#2a2e39]"
                    />
                    <div className="bg-[#1e222d] border border-[#2a2e39] p-2.5 rounded-2xl rounded-tr-none text-[10px] text-gray-400 font-bold">
                      مربی در حال نوشتن پاسخ عیار بالا...
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Reply Actions */}
              <div className="p-2 border-t border-[#2a2e39]/50 bg-[#141822] flex gap-1.5 overflow-x-auto select-none no-scrollbar">
                {[
                  { text: 'حباب سکه چیست؟', val: 'حباب سکه امامی ضرب ۸۶ امروزه چقدر است؟' },
                  { text: 'قیمت امروز طلا؟', val: 'پیش‌بینی قیمت امروز طلا و نوسان انس چیه؟' },
                  { text: 'غلبه بر ترس ضرر؟', val: 'چگونه می‌توانم بر ترس و استرس ضرر در معاملاتم غلبه کنم؟' }
                ].map((act, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendChatMessage(act.val)}
                    className="shrink-0 px-2.5 py-1.5 bg-[#1e222d] hover:bg-[#2a2e39] border border-[#2a2e39] rounded-xl text-[10px] text-[#ffd700] font-bold transition-all"
                  >
                    {act.text}
                  </button>
                ))}
              </div>

              {/* Input Footer */}
              <div className="p-3 bg-[#1e222d] border-t border-[#2a2e39] flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendChatMessage();
                  }}
                  placeholder="مستقیماً از مربی زرگری سوال بپرس..."
                  className="flex-1 bg-[#131722] border border-[#2a2e39] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500 text-right"
                />
                <button
                  onClick={() => handleSendChatMessage()}
                  className="w-9 h-9 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center justify-center shrink-0 shadow-md transition-colors cursor-pointer"
                >
                  <Send className="h-4 w-4 shrink-0 transform rotate-180" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
}
