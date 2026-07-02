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
  const getGreetingTimeOfDay = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return 'صبح زیبایت بخیر و نیکی';
    } else if (hour >= 12 && hour < 15) {
      return 'ظهرت بخیر و پر از برکت';
    } else if (hour >= 15 && hour < 18) {
      return 'عصرت دل‌انگیز و پر از انرژی';
    } else {
      return 'شبت آرام و سرشار از فرداهای روشن';
    }
  };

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
      text: 'سلام و عرض ادب رفیق معامله‌گر عیار ۲۴ من! صفا آوردید به حجره مشورت گلدِمی. 🌟 من (حاج مرتضی) پیرِ بازار و استاد طلاچیِ کارکشته، اینجا شبانه‌روزی کمر همت بسته‌ایم تا با هم فوت‌وفن‌های سنتی و فرمول‌های هوشمند بازار طلا را شخم بزنیم و نگذاریم حتی یک ریال از سرمایه‌ات تو طوفان نوسانات ناگهانی آب بشه. به عنوان یک معامله‌گر هوشمند، مأموریت امروزت رو چطور ارزیابی می‌کنی؟ هر سوالی از حباب سکه و مثقال تا مدیریت هیجان داری، روی چشم من بگذار و بپرس، حجره متعلق به خودته!',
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
        replyText = 'حواست رو خوب جمع کن بابا جان! حباب سکه امامی الان از ۲۵ درصد هم بالا زده؛ یعنی داری پولی پرداخت می‌کنی که یک‌چهارمش باد هواست و هیچ طلایی پشتش نیست! هر زمان دلال‌ها تپش بازار سکه رو الکی تند کردن، بدون دارن برای نقد کردن طلاهای خودشون تله می‌گذارن. فرمولش ساده است: اگر ارزش واقعی سکه رو می‌خوای، باید وزن طلای سکه (۸.۱۳۳ گرم) ضرب در مظنه روز طلای عیار ۹۰۰ (۲۲ عیار) بشه به اضافه حق ضرب بانک مرکزی. وقتی حباب بالاست، عاقل‌ترین کار تمرکز روی طلای آب‌شده است که حبابش نزدیک به صفره و در خرید و فروشش کسی کلاه سرت نمی‌ذاره. طمع رو کنار بذار و همیشه عیار بازار رو با عینک ریاضی حاج مرتضی بسنج!';
      } else if (text.includes('قیمت') || text.includes('پیش‌بینی') || text.includes('طلا')) {
        senderName = 'استاد طلاچی (تحلیلگر سنتی)';
        avatar = 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=150';
        replyText = 'ببین نور چشمم، در نمودار مظنه طلا، اونس جهانی روی مرز روانی ۲۴۲۰ دلار مثل کوه ایستاده و یک کف بتنی ساخته. از اون طرف دلار تهران هم در کریدور ثبات بازی می‌کنه و اجازه جهش ناگهانی نمی‌ده. در چنین شرایطی، خریدهای سنگین و تک‌پله‌ای در سقف‌های روزانه یعنی خودکشی مالی! پیشنهاد برادرانه‌ام اینه که پوزیشن‌های تعهدی خرید رو به صورت پله‌های بسیار سبکِ ۲ تا ۵ گرمی بچینی و حتماً حد ضرر رو زیر کف حمایتی قبلی ست کنی. بازار مثل شکاره؛ باید صبور باشی تا صیدت به نقطه طلایی برسه، نه اینکه کورکورانه به قلب نوسان شلیک کنی!';
      } else if (text.includes('ترس') || text.includes('استرس') || text.includes('روانشناسی') || text.includes('ضرر')) {
        replyText = 'ترس و دلهره در این صنف برادر مرگ معامله‌گره، فرزندم! اما چرا می‌ترسی؟ چون حساب دو دوتا چهارتای مدیریت سرمایه رو بلد نیستی. وقتی با تمام موجودی ریالی و بیعانه‌ات وارد یک ترید می‌شی، با هر حرکتِ یک ریالیِ مظنه، تپش قلبت می‌ره روی ۲۰۰! فرمول طلایی رهایی از استرس اینه: حجم معامله‌ات رو به قدری پایین بیار که نوسان بازار نتونه آرامش شبانه‌ات رو خراب کنه. معامله‌گر بزرگ اونی نیست که هیچ‌وقت ضرر نمی‌کنه، بلکه کسیه که ضررهاش رو مثل ناخن اضافه هرس می‌کنه تا سودهای بزرگش بتونن مثل درخت تنومند رشد کنن. توی دمو انقدر با حجم کم تمرین کن تا چشمت به نوسان‌ها عادت کنه و ترست بریزه.';
      } else {
        replyText = 'حرف بسیار عمیق و به‌جایی زدی بابا جان! در طواف دور میدان طلا (سبزه میدان و پله‌آهنی)، همیشه یادت باشه که اخبار و شایعات سیاسی فقط بادکنک‌هایی هستن که دلال‌های بزرگ هوا می‌فرستن تا هیجان مقطعی درست کنن و سودشون رو به جیب بزنن. جریان واقعی و عمیق بازار رو همواره برابری عرضه و تقاضا در پله‌های معاملاتی، موازنه اونس جهانی و نرخ مرجع دلار تعیین می‌کنه. امروز مأموریت خودت رو در آکادمی گلدِمی با همین فرمول پیش ببر و اولین ترید دموت رو با تمرکز بر انضباط و به دور از هیاهو ثبت کن. روی کمک من و استاد طلاچی هم حسابِ حساب باز کن!';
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

  // Best and Worst Trades dynamically calculated
  const bestTrade = completedTrades.length > 0 
    ? [...completedTrades].sort((a, b) => b.pnl - a.pnl)[0] 
    : null;
  const worstTrade = completedTrades.length > 0 
    ? [...completedTrades].sort((a, b) => a.pnl - b.pnl)[0] 
    : null;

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
    <div className="space-y-10 text-right pb-12" dir="rtl">
      
      {/* ① HERO SECTION */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-amber-500/10 via-[#1e222d] to-[#1e222d] p-8 sm:p-10 border border-amber-500/25 shadow-xl">
        <div className="absolute top-0 left-0 w-64 h-64 bg-amber-500/[0.02] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 w-80 h-80 bg-purple-500/[0.01] rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="ds-badge-gold">
                <Crown className="h-3 w-3" />
                <span>سطح {formatPersian(1)} آکادمی</span>
              </span>
              <span className="ds-badge-purple">
                <span>تیپ معاملاتی: {onboardingReport?.tradingDNA?.psychologicalType || 'ریسک‌پذیر قانون‌مند'}</span>
              </span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight flex flex-col md:flex-row md:items-center gap-2">
              <span>{getGreetingTimeOfDay()}، رفیق طلایی! 👋</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-[#ffd700] to-yellow-500 font-extrabold">
                به حجره معاملاتی گلدِمی خوش آمدی 🌾
              </span>
            </h1>
            
            <p className="text-sm text-gray-300 leading-relaxed max-w-2xl">
              به عنوان یک معامله‌گر با تیپ شخصیتی <strong className="text-[#ffd700] font-black">«{onboardingReport?.tradingDNA?.psychologicalType || 'ریسک‌پذیر قانون‌مند'}»</strong>، مسیر رشد شما به‌طور اختصاصی کالیبره شده است. بازار مظنه امروز با نوساناتی عیار بالا همراه است؛ حاج مرتضی و استاد طلاچی منتظر مشاوره با شما هستند. مأموریت امروز را در آکادمی آغاز کنید و اولین گام انضباط معاملاتی خود را محکم بردارید!
            </p>

            <div className="flex flex-wrap gap-4 pt-2 text-xs text-gray-400">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>میزان پیشرفت تئوری: <strong className="text-white font-mono">۲۵٪</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>پیشرفت شبیه‌ساز عملی: <strong className="text-white font-mono">۱۵٪</strong></span>
              </div>
            </div>
          </div>
          
          <div className="shrink-0">
            <button
              onClick={() => onNavigate && onNavigate('academy')}
              className="ds-button-primary px-8 py-4 h-12 text-xs font-black shadow-lg shadow-amber-500/10 hover:scale-[1.02] active:scale-98 transition-all"
            >
              <span>ادامه مسیر یادگیری طلا ⚡</span>
              <ArrowLeft className="h-4 w-4 mr-2" />
            </button>
          </div>
        </div>
      </div>

      {/* ② PRIMARY ACTIONS (Maximizes three clear actions, visually dominates screen) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Action 1: Continue Learning */}
        <div 
          onClick={() => onNavigate && onNavigate('academy')}
          className="ds-card p-6 flex flex-col justify-between min-h-[180px] hover:border-amber-500/30 hover:shadow-2xl transition-all duration-300 cursor-pointer group"
        >
          <div className="flex justify-between items-start">
            <div className="p-3 bg-amber-500/10 rounded-2xl text-[#ffd700] group-hover:scale-110 transition-transform">
              <BookOpen className="h-6 w-6" />
            </div>
            <span className="text-[10px] bg-amber-500/10 text-[#ffd700] px-2 py-1 rounded-full font-bold">۲۵ دقیقه تا لول بعدی</span>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-black text-white group-hover:text-[#ffd700] transition-colors">ادامه آموزش‌های آکادمی</h3>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              مرور درس محاسبه حباب سکه، طلا آبشده ۱۷ عیار و مثقال طلا در ۲ دقیقه با متد مربی.
            </p>
          </div>
        </div>

        {/* Action 2: Start Demo Trading */}
        <div 
          onClick={() => onNavigate && onNavigate('terminal')}
          className="ds-card p-6 flex flex-col justify-between min-h-[180px] border-emerald-500/20 hover:border-emerald-500/40 hover:shadow-2xl transition-all duration-300 cursor-pointer group"
        >
          <div className="flex justify-between items-start">
            <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-400 group-hover:scale-110 transition-transform">
              <TrendingUp className="h-6 w-6" />
            </div>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded-full font-bold">بدون ریسک واقعی</span>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-black text-white group-hover:text-emerald-400 transition-colors">شروع معامله‌گری دمو</h3>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              ورود به تابلوی مظنه زنده سبزه میدان، مشاهده اردر بوک و تمرین پله‌بندی خرید و فروش.
            </p>
          </div>
        </div>

        {/* Action 3: Ask AI Coach */}
        <div 
          onClick={() => setIsChatOpen(true)}
          className="ds-card p-6 flex flex-col justify-between min-h-[180px] hover:border-indigo-500/30 hover:shadow-2xl transition-all duration-300 cursor-pointer group"
        >
          <div className="flex justify-between items-start">
            <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 group-hover:scale-110 transition-transform">
              <MessageSquare className="h-6 w-6 animate-pulse" />
            </div>
            <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded-full font-bold">مربی آنلاین و ۲۴ ساعته</span>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-black text-white group-hover:text-indigo-400 transition-colors">گفتگو با مربی هوش مصنوعی</h3>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              از حاج مرتضی یا استاد طلاچی درباره ترس از ضرر، حد سود یا پیش‌بینی نرخ اونس بپرسید.
            </p>
          </div>
        </div>

      </div>

      {/* TWO COLUMN CONTENT LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Right side: Guidance & Performance (2 Columns wide) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* ③ TODAY'S MISSION (Duolingo-inspired focused action card) */}
          <div className="bg-[#1e222d] border border-amber-500/20 rounded-3xl p-6 relative overflow-hidden shadow-lg">
            <div className="absolute top-0 left-0 w-24 h-full bg-gradient-to-r from-amber-500/[0.02] to-transparent pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-[#ffd700]">
                  <Trophy className="h-5 w-5 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">🎯 مأموریت امروز شما</h3>
                  <p className="text-xs text-gray-400 mt-0.5">برای تداوم حضور طلایی خود، مأموریت امروز را تکمیل کنید</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold bg-amber-500/20 text-[#ffd700] px-3 py-1 rounded-full">
                  ۱۵۰ XP پاداش
                </span>
                <span className="text-[10px] font-bold bg-[#131722] text-gray-400 px-3 py-1 rounded-full">
                  ۵ دقیقه زمان تقریبی
                </span>
              </div>
            </div>

            {userState.completedTrades && userState.completedTrades.length > 0 ? (
              <div className="bg-emerald-950/30 p-4 rounded-2xl border border-emerald-500/30 space-y-3 mb-4 shadow-[0_0_15px_rgba(16,185,129,0.05)]">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                    مأموریت امروز با موفقیت کامل شد!
                  </span>
                  <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-500/15 px-2.5 py-0.5 rounded-full">
                    ۱۰۰٪ انجام شده
                  </span>
                </div>
                <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-[#2a2e39]/50">
                  <div className="h-full bg-gradient-to-r from-emerald-600 to-[#00ff88] w-full" />
                </div>
                <p className="text-[10px] text-emerald-300/80 leading-relaxed">
                  بنازم به این اراده معامله‌گر! اولین ترید دمو بر اساس محاسبه عیار بازار با موفقیت ثبت و پاداش ۱۵۰ XP به بنکداری شما واریز شد.
                </p>
              </div>
            ) : (
              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60 space-y-3 mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-white">ثبت اولین معامله دمو بر اساس محاسبه حباب طلا</span>
                  <span className="text-xs font-mono font-bold text-[#ffd700]">
                    ۰٪ (در انتظار ترید شما)
                  </span>
                </div>
                <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-[#2a2e39]/50">
                  <div className="h-full bg-gradient-to-r from-amber-600 to-[#ffd700] transition-all duration-500 w-[15%]" />
                </div>
              </div>
            )}

            <div className="flex justify-between items-center">
              <p className="text-[11px] text-gray-400">
                مربی: «محاسبه حباب طلا فونداسیون معامله در حجره است. همین امروز آن را به زانو درآور!»
              </p>
              <button
                onClick={() => setShowChallenge(true)}
                className="ds-button-success h-9 px-5 rounded-xl text-xs font-bold shrink-0"
              >
                شروع چالش مأموریت
              </button>
            </div>
          </div>

          {/* ④ LEARNING JOURNEY (Notion-inspired calm tracking) */}
          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-lg space-y-6">
            <div className="flex justify-between items-center border-b border-[#2a2e39]/50 pb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-purple-400" />
                <h3 className="text-sm font-black text-white">نقشه راه یادگیری و توالی طلایی</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">سطح فعلی: <strong className="text-white">لول ۱</strong></span>
                <span className="text-xs text-gray-400">•</span>
                <span className="text-xs text-[#ffd700] font-bold">توالی: {formatPersian(streakDays)} روز مداوم 🔥</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#131722]/40 p-4 rounded-2xl border border-[#2a2e39]/40 space-y-1">
                <span className="text-[10px] text-gray-500 block">دوره در حال گذراندن:</span>
                <h4 className="text-xs font-bold text-white">دوره جامع معاملات طلا آبشده و سکه بانکی</h4>
                <p className="text-[11px] text-gray-400 leading-relaxed mt-2">مجموعه‌ای از ۱۲ درس تعاملی شامل محاسبات تبدیل مثقال به گرم ۱۸ عیار.</p>
              </div>

              <div className="bg-[#131722]/40 p-4 rounded-2xl border border-[#2a2e39]/40 space-y-1">
                <span className="text-[10px] text-gray-500 block">درس فعال فعلی شما:</span>
                <h4 className="text-xs font-bold text-white">چگونه حباب سکه را در ۲ دقیقه محاسبه کنیم؟</h4>
                <p className="text-[11px] text-[#ffd700] mt-2 font-bold flex items-center gap-1">
                  <span>پیش‌نیاز یادگیری پله‌آهنی</span>
                  <span className="w-1.5 h-1.5 bg-[#ffd700] rounded-full animate-pulse" />
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-[#131722]/20 border border-[#2a2e39]/50 rounded-2xl text-xs">
              <div className="flex items-center gap-3">
                <Award className="h-5 w-5 text-amber-500" />
                <div>
                  <span className="text-gray-400">امتیاز تجربه کنونی: <strong className="text-white font-mono">{formatPersian(xpPoints)} XP</strong></span>
                  <p className="text-[10px] text-gray-500 mt-0.5">صعود به لول ۲ به ۱۵۰ امتیاز دیگر نیاز دارد.</p>
                </div>
              </div>
              <button 
                onClick={() => onNavigate && onNavigate('academy')}
                className="text-xs font-bold text-[#ffd700] hover:underline"
              >
                مشاهده آکادمی
              </button>
            </div>
          </div>

          {/* ⑤ TRADING PERFORMANCE (TradingView / Quantitative calm) */}
          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-lg space-y-6">
            <div className="flex justify-between items-center border-b border-[#2a2e39]/50 pb-4">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-emerald-400" />
                <h3 className="text-sm font-black text-white">خلاصه عملکرد شبیه‌ساز و معاملات دمو</h3>
              </div>
              <span className="text-[10px] text-gray-400">بروزرسانی شده بر اساس معاملات بسته شده شما</span>
            </div>

            {/* Performance Stats Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              
              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60 flex flex-col justify-between">
                <span className="text-[10px] text-gray-500">موجودی حساب تمرینی دمو</span>
                <span className="text-base font-sans font-black text-white mt-2 block truncate">
                  {formatPersian(userState.rialBalance)} تومان
                </span>
                <span className="text-[9px] text-emerald-400 block mt-1">بیعانه آزاد جهت خرید تعهدی</span>
              </div>

              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60 flex flex-col justify-between">
                <span className="text-[10px] text-gray-500">نرخ برد کل معاملات</span>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-lg font-mono font-black text-white">{formatPersian(winRate)}٪</span>
                  <span className="text-[10px] text-gray-400">({formatPersian(totalTradesCount)} معامله نهایی)</span>
                </div>
                <span className="text-[9px] text-[#ffd700] block mt-1">فاکتور سود تجمعی: {profitFactor}</span>
              </div>

              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60 flex flex-col justify-between">
                <span className="text-[10px] text-gray-500">بیشترین ضرر متوالی (Drawdown)</span>
                <span className="text-lg font-mono font-black text-rose-500 mt-2 block">
                  ۴.۲٪
                </span>
                <span className="text-[9px] text-gray-400 block mt-1">محدوده انحراف ریسک: عالی</span>
              </div>

            </div>

            {/* Best and Worst Trades Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-emerald-500/[0.02] border border-emerald-500/15 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-gray-500 block">بهترین معامله ثبت شده</span>
                  <span className="text-xs font-bold text-white mt-1 block">
                    {bestTrade ? `تعهد ${bestTrade.type === 'BUY' ? 'خرید' : 'فروش'} طلا` : 'هنوز معامله‌ای ثبت نشده'}
                  </span>
                </div>
                <span className="text-xs font-sans font-black text-emerald-400">
                  {bestTrade ? `+${formatPersian(bestTrade.pnl)} تومان` : '---'}
                </span>
              </div>

              <div className="bg-rose-500/[0.02] border border-rose-500/15 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-gray-500 block">بدترین معامله ثبت شده</span>
                  <span className="text-xs font-bold text-white mt-1 block">
                    {worstTrade ? `تعهد ${worstTrade.type === 'BUY' ? 'خرید' : 'فروش'} طلا` : 'هنوز معامله‌ای ثبت نشده'}
                  </span>
                </div>
                <span className="text-xs font-sans font-black text-rose-400">
                  {worstTrade ? `${formatPersian(worstTrade.pnl)} تومان` : '---'}
                </span>
              </div>
            </div>

            {/* Recent Trades Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-white">آخرین پوزیشن‌های معاملاتی نهایی شده</h4>
              
              {completedTrades.length > 0 ? (
                <div className="overflow-x-auto rounded-2xl border border-[#2a2e39]/50 bg-[#131722]/30">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-[#1e222d] border-b border-[#2a2e39]/50 text-gray-400">
                        <th className="p-3">نوع موقعیت</th>
                        <th className="p-3">مقدار طلا</th>
                        <th className="p-3">قیمت ورود</th>
                        <th className="p-3">قیمت خروج</th>
                        <th className="p-3 text-left">سود/زیان نهایی</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2a2e39]/30">
                      {[...completedTrades].slice(-3).reverse().map((trade) => (
                        <tr key={trade.id} className="hover:bg-[#2a2e39]/20 transition-colors">
                          <td className="p-3">
                            <span className={trade.type === 'BUY' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                              {trade.type === 'BUY' ? 'تعهد خرید (Long)' : 'تعهد فروش (Short)'}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-white">{formatPersian(trade.amount, 2)} گرم</td>
                          <td className="p-3 font-mono text-gray-300">{formatPersian(trade.entryPrice)} تومان</td>
                          <td className="p-3 font-mono text-gray-300">{formatPersian(trade.exitPrice)} تومان</td>
                          <td className={`p-3 font-mono text-left font-black ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {trade.pnl >= 0 ? '+' : ''}{formatPersian(trade.pnl)} تومان
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center bg-[#131722]/30 border border-dashed border-[#2a2e39]/50 rounded-2xl">
                  <p className="text-xs text-gray-400">هنوز معامله‌ای در دمو نهایی نشده است.</p>
                  <button
                    onClick={() => onNavigate && onNavigate('terminal')}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#2a2e39]/50 hover:bg-[#2a2e39] text-[11px] font-bold text-[#ffd700] rounded-xl border border-[#2a2e39]/60 transition-colors"
                  >
                    <span>ثبت اولین سفارش در ترمینال</span>
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Left side: Market Snapshot & Live Debates (1 Column wide) */}
        <div className="space-y-8">
          
          {/* ⑥ MARKET SNAPSHOT (Real-time Gold Monitor) */}
          <div className="bg-[#1e222d] border border-[#2a2e39] rounded-3xl p-6 shadow-lg space-y-6">
            <div className="flex justify-between items-center border-b border-[#2a2e39]/50 pb-4">
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-[#ffd700]" />
                <h3 className="text-sm font-black text-white">رصد زنده مظنه بازار طلا</h3>
              </div>
              <span className="flex items-center gap-1 text-[9px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                قیمت ثانیه‌ای
              </span>
            </div>

            {/* Gold Prices stack */}
            <div className="space-y-3">
              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60 flex justify-between items-center">
                <span className="text-xs text-gray-400 font-bold">یک گرم طلای ۱۸ عیار:</span>
                <span className="text-sm font-sans font-black text-[#ffd700]">
                  {formatPersian(currentPrice)} <span className="text-[10px] font-sans font-normal text-gray-500">تومان</span>
                </span>
              </div>
              
              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60 flex justify-between items-center">
                <span className="text-xs text-gray-400">مظنه مثقال طلا (۱۷ عیار):</span>
                <span className="text-xs font-sans font-bold text-white">
                  {formatPersian(currentPrice * 4.608)} <span className="text-[9px] text-gray-500">تومان</span>
                </span>
              </div>

              <div className="bg-[#131722]/60 p-4 rounded-2xl border border-[#2a2e39]/60 flex justify-between items-center">
                <span className="text-xs text-gray-400">انس جهانی طلا (اسپات):</span>
                <span className="text-xs font-sans font-bold text-white">
                  {formatPersian(2421.5, 1)} <span className="text-[9px] text-gray-500">دلار</span>
                </span>
              </div>
            </div>

            {/* Buyer/Seller Sentiment Meter */}
            <div className="bg-[#131722]/40 p-4 rounded-2xl border border-[#2a2e39]/40 space-y-3">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-emerald-400 font-bold">تقاضای خرید: ۶۸٪</span>
                <span className="text-rose-400 font-bold">عرضه فروش: ۳۲٪</span>
              </div>
              <div className="h-2 bg-slate-950 rounded-full overflow-hidden flex">
                <div className="bg-emerald-500 h-full" style={{ width: '68%' }} />
                <div className="bg-rose-500 h-full" style={{ width: '32%' }} />
              </div>
              <p className="text-[9.5px] text-gray-400 leading-normal text-center pt-1">
                سنتیمنت معاملاتی حاکی از فشار تقاضای ملایم روی پله‌های حمایتی انس است.
              </p>
            </div>

            {/* Latest News Feed */}
            <div className="space-y-3 border-t border-[#2a2e39]/50 pt-4">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                <span>آخرین اخبار و فلاش مارکت</span>
              </h4>
              <div className="space-y-2 text-[10.5px]">
                <div className="bg-[#131722]/30 p-2.5 rounded-xl border border-[#2a2e39]/40">
                  <span className="text-gray-500 block mb-1">۱۰ دقیقه پیش</span>
                  <p className="text-gray-300 leading-relaxed font-sans">تثبیت طلای جهانی بالای سطح حمایتی ۲۴۲۰ دلار پس از اظهارات جدید فدرال رزرو.</p>
                </div>
                <div className="bg-[#131722]/30 p-2.5 rounded-xl border border-[#2a2e39]/40">
                  <span className="text-gray-500 block mb-1">۴۵ دقیقه پیش</span>
                  <p className="text-gray-300 leading-relaxed font-sans">ثبات نرخ دلار سبزه میدان در کریدور ثبات تلگرامی قبل از بازگشایی فیزیکی بازار.</p>
                </div>
              </div>
            </div>

          </div>

          {/* AI INTERACTIVE DEBATES PANEL (Minds of Goldemy) */}
          <div className="bg-gradient-to-tr from-[#161a29] via-[#1a1f33] to-[#121622] border border-blue-500/25 rounded-3xl p-6 shadow-xl space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
                </span>
                <h3 className="text-xs font-black text-white">مناظره زنده مربیان و هوش مصنوعی کوانت</h3>
              </div>
              <p className="text-[10px] text-gray-400 mt-1">همفکری علمی سیستم کوانت با تحلیل سنتی طلاچی و مربیان</p>
            </div>

            {/* Tab selection */}
            <div className="flex gap-1 bg-[#131722] p-1 rounded-xl border border-[#2a2e39]">
              <button
                onClick={() => setActiveAnalysisTopic('hobbab')}
                className={`flex-1 py-1 text-[10px] rounded-lg font-bold transition-all ${
                  activeAnalysisTopic === 'hobbab'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                حباب طلا
              </button>
              <button
                onClick={() => setActiveAnalysisTopic('spot')}
                className={`flex-1 py-1 text-[10px] rounded-lg font-bold transition-all ${
                  activeAnalysisTopic === 'spot'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                کف انس
              </button>
              <button
                onClick={() => setActiveAnalysisTopic('psychology')}
                className={`flex-1 py-1 text-[10px] rounded-lg font-bold transition-all ${
                  activeAnalysisTopic === 'psychology'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                روانشناسی
              </button>
            </div>

            {/* Dialog contents with tab filters */}
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {activeAnalysisTopic === 'hobbab' && (
                <div className="space-y-3 text-[10.5px]">
                  <div className="bg-[#1e222d]/60 p-3 rounded-2xl border border-[#2a2e39]">
                    <span className="text-blue-400 font-bold block mb-1">سیستم کوانت (Goldemy AI):</span>
                    <p className="text-gray-300 leading-relaxed font-sans">
                      حباب سکه به ۲۶.۴٪ رسیده که بالاترین انحراف معیار فصلی است. ورود به پله‌های خرید در این نقطه با خطر ریزش ناگهانی مواجه است.
                    </p>
                  </div>
                  <div className="bg-[#24211a] p-3 rounded-2xl border border-yellow-500/10">
                    <span className="text-[#ffd700] font-bold block mb-1">استاد طلاچی (معامله‌گر بازار فیزیکی):</span>
                    <p className="text-gray-300 leading-relaxed font-sans">
                      حباب ۲۶ درصد یعنی داری باد هوا می‌خری! بانک مرکزی فردا سوزن بزنه زیر حباب، سرمایه‌ات دود میشه. امروز طلای آبشده ۱۷ عیار بخر که حبابش نزدیک به صفره.
                    </p>
                  </div>
                </div>
              )}

              {activeAnalysisTopic === 'spot' && (
                <div className="space-y-3 text-[10.5px]">
                  <div className="bg-[#1e222d]/60 p-3 rounded-2xl border border-[#2a2e39]">
                    <span className="text-blue-400 font-bold block mb-1">سیستم کوانت (Goldemy AI):</span>
                    <p className="text-gray-300 leading-relaxed font-sans">
                      انس طلا با تکیه بر سطح حمایتی بتنی ۲۴۲۰ دلار، آماده صعود به کانال ۲۵۰۰ دلاری در بلندمدت است. واگرایی مثبت است.
                    </p>
                  </div>
                  <div className="bg-[#16241e] p-3 rounded-2xl border border-emerald-500/10">
                    <span className="text-emerald-400 font-bold block mb-1">مربی (حاج مرتضی):</span>
                    <p className="text-gray-300 leading-relaxed font-sans">
                      منم واگرایی رو دوست دارم. باز کردن تعهد خرید پله‌ای طلا به موازات این حمایت منطقی است، به شرطی که اهرمت بالا نباشد و حد ضرر را بگذاری روی ۲۴۰۵ دلار.
                    </p>
                  </div>
                </div>
              )}

              {activeAnalysisTopic === 'psychology' && (
                <div className="space-y-3 text-[10.5px]">
                  <div className="bg-[#16241e] p-3 rounded-2xl border border-emerald-500/10">
                    <span className="text-emerald-400 font-bold block mb-1">مربی (حاج مرتضی):</span>
                    <p className="text-gray-300 leading-relaxed font-sans">
                      بزرگ‌ترین دشمن تریدر در بازار طلا فومو (FOMO) یا ترس از جا ماندن است. برای نجات سرمایه، ابتدا باید صبور بودن و نشستن کنار گود بدون داشتن معامله فعال را تمرین کنید.
                    </p>
                  </div>
                  <div className="bg-[#24211a] p-3 rounded-2xl border border-yellow-500/10">
                    <span className="text-[#ffd700] font-bold block mb-1">استاد طلاچی (تریدر فیزیکی):</span>
                    <p className="text-gray-300 leading-relaxed font-sans">
                      دقیقاً! وقتی طلا یک‌شبه پرواز می‌کنه، تریدر هول میشه و پله اول رو در سقف قیمتی می‌خره. بعدش بازار دنده‌عقب میره و بدبخت میشه. شکارچی باش، نه طعمه دلال‌ها!
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* ⑦ EVERYTHING ELSE (Muted secondary configuration & decorative sections at bottom) */}
      <div className="space-y-8 pt-6 border-t border-[#2a2e39]/50">
        
        {/* Dynamic configuration & Deposit (collapsed secondary priority) */}
        <div className="bg-[#131722]/60 border border-[#2a2e39]/60 rounded-3xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <h4 className="text-xs font-black text-white flex items-center gap-2">
                <Landmark className="h-4 w-4 text-gray-400" />
                <span>پیکربندی حساب شبیه‌ساز دمو</span>
              </h4>
              <p className="text-[10px] text-gray-500 mt-1">تسهیلات مجازی و مدیریت موجودی شبیه‌ساز ترید برای کاهش اضطراب و یادگیری امن</p>
            </div>
            <button
              onClick={onResetAccount}
              className="self-start sm:self-auto text-[10px] text-gray-400 hover:text-white flex items-center gap-1.5 px-3 py-1.5 bg-[#1e222d] hover:bg-[#2a2e39] rounded-xl border border-[#2a2e39] cursor-pointer transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5 text-indigo-400 animate-spin" style={{ animationDuration: '6s' }} />
              <span>ریست کل حساب دمو</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end pt-2">
            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-400 block">افزایش اعتبار مجازی حساب دمو (به تومان):</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="ds-input font-mono flex-1 text-right text-xs bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2 text-white outline-none focus:border-amber-500"
                  placeholder="مبلغ دمو"
                />
                <button
                  onClick={handleQuickDeposit}
                  className="ds-button-success h-10 px-6 rounded-xl text-xs font-bold whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 ml-1.5" />
                  <span>شارژ فوری ریالی</span>
                </button>
              </div>
            </div>

            <div className="bg-[#131722]/30 p-3 rounded-2xl border border-[#2a2e39]/40 text-[10px] text-gray-500 leading-relaxed font-sans">
              * نکته طلاچی: «هرچقدر در دمو احساسات خودت را در ضررها بیشتر رصد کنی، در بازار واقعی با دیسیپلین محکم‌تری معامله خواهی کرد.»
            </div>
          </div>
        </div>

        {/* Goldemy Ecosystem Pillars (Decorative secondary block) */}
        <div className="bg-[#131722]/20 border border-[#2a2e39]/30 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center text-[11px] text-gray-500">
            <span className="font-bold">ارکان و اتصالات گلدِمی (Goldemy OS Pillars)</span>
            <span className="font-mono">v3.0.0</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { name: '🧪 آزمایشگاه طلا', desc: 'شبیه‌ساز و پله‌آهنی' },
              { name: '🧠 مربی شخصی', desc: 'تغذیه روانشناسی تریدر' },
              { name: '📒 ژورنال تعهدی', desc: 'تحلیل خطاهای معاملاتی' },
              { name: '📡 رادار زنده', desc: 'محاسبات حباب و مثقال' },
              { name: '🎮 مرکز چالش‌ها', desc: 'کسب XP و صعود به الماس' },
              { name: '🎓 آکادمی زرگری', desc: 'آموزش بنکداری سنتی' }
            ].map((pillar, idx) => (
              <div key={idx} className="bg-[#1e222d]/30 border border-[#2a2e39]/40 p-3 rounded-2xl flex flex-col justify-between hover:border-[#2a2e39] transition-all min-h-[85px]">
                <span className="text-xs font-black text-white">{pillar.name}</span>
                <span className="text-[9px] text-gray-500 leading-normal font-sans">{pillar.desc}</span>
              </div>
            ))}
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
                <div className={`p-4 rounded-2xl border text-xs mb-6 leading-relaxed transition-all duration-300 ${
                  challengeSolved 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.05)]' 
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                }`}>
                  {challengeSolved ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-emerald-400 font-black">
                        <CheckCircle className="h-4 w-4 shrink-0" />
                        <span>پاسخ کاملاً درست و عیار بالا! 🎉</span>
                      </div>
                      <p className="mr-6 text-gray-300">
                        بنازم به ترازوی محاسباتی دقیق شما! ضریب <strong className="text-emerald-400">۴.۳۳۱۵</strong> لنگر تبدیل طلا ۱۸ به مثقال ۱۷ عیار است. با افتخار <strong className="text-[#ffd700] font-bold">۳۵۰ امتیاز (XP)</strong> ویژه کسب کردید و توالی حضور طلایی شما با موفقیت به <strong className="text-white font-bold">{formatPersian(streakDays)} روز مداوم</strong> ارتقا یافت!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-rose-400 font-black">
                        <span>❌ پاسخ اشتباه بود!</span>
                      </div>
                      <p className="mr-4 text-gray-300 leading-relaxed">
                        نگران نباشید، معامله‌گر در دل خطاهایش عیار می‌گیرد. فرمول طلایی تبدیل قیمت طلا ۱۸ عیار به مظنه طلا (یک مثقال ۱۷ عیار) برابر است با: <span className="text-white font-mono font-bold block mt-1 text-center bg-[#131722]/60 py-1.5 rounded-lg border border-rose-500/10">۱ گرم طلای ۱۸ عیار × ۴.۳۳۱۵۲</span>
                      </p>
                    </div>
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
