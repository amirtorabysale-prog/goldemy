import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wallet, 
  TrendingUp, 
  Percent, 
  Sparkles, 
  CheckCircle2, 
  Brain, 
  Calendar, 
  ArrowUpRight, 
  ArrowDownRight, 
  Trophy, 
  Target,
  Plus,
  Flame,
  Award,
  AlertTriangle,
  Zap,
  BookOpen,
  Heart,
  Info,
  Coins,
  Lock,
  ArrowLeft,
  Sparkle
} from 'lucide-react';

// Farsi/Persian Digit Converter
const formatPersian = (num: number | string, decimals = 0): string => {
  if (num === null || num === undefined) return '';
  const parsed = typeof num === 'string' ? parseFloat(num) : num;
  
  const formatted = parsed.toLocaleString('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return formatted;
};

interface Trade {
  id: string;
  date: string;
  type: 'BUY' | 'SELL';
  entryPrice: number;
  exitPrice: number;
  amount: number;
  pnl: number;
  asset: string;
  note?: string;
  emotion?: 'fear' | 'greed' | 'neutral';
}

interface TradeFeedback {
  id: string;
  title: string;
  quality: 'perfect' | 'risky' | 'error';
  qualityText: string;
  mascotMood: 'pleased' | 'neutral' | 'furious';
  mascotSpeech: string;
  riskVariance: {
    percentage: number;
    label: string;
    status: 'good' | 'warning' | 'bad';
    exactDetails: string;
  };
  entryQuality: {
    score: number;
    label: string;
    status: 'good' | 'warning' | 'bad';
    exactDetails: string;
  };
  psychError: {
    errorName: string;
    label: string;
    status: 'good' | 'warning' | 'bad';
    exactDetails: string;
  };
  veteranAdvice: string;
  calculatedFees: string;
  xpPoints: number;
}

// 10-Year Gold Veteran strict feedback database
const tradeFeedbackMap: Record<string, TradeFeedback> = {
  t1: {
    id: 't1',
    title: 'تحلیل استاد طلاچی: رالی پرمخاطره روی لبه تیغ مثقال!',
    quality: 'risky',
    qualityText: 'سودآور اما مغایر با اصول ریسک طلا',
    mascotMood: 'neutral',
    mascotSpeech: 'امروز مدیریت ریسک تو عالی بود، اما زود از معامله خارج شدی. اگر طبق پلن می‌ماندی، نسبت سود به زیانت حدود ۲.۴ برابر بهتر می‌شد. ورودهای بدون تاییدیه‌ات بیشتر شبیه عجله برای جبران ضرر است تا اجرای استراتژی.',
    riskVariance: {
      percentage: 45,
      label: '۴۵٪ ریسک مازاد حجم (تجاوز از حریم هرم)',
      status: 'warning',
      exactDetails: 'میانگین خرید شما ۱.۸ گرم فراتر از حد مجاز سبد دارایی بود. انحراف معیار کل معامله: ۳.۴+'
    },
    entryQuality: {
      score: 75,
      label: 'کیفیت ورود قابل قبول (شکست خط مقاومت کانال نزولی)',
      status: 'good',
      exactDetails: 'ورود در مظنه ۱۴,۲۵۰,۰۰۰ تومان با تایید مقطعی حجم معامله بنکداران سبزه میدان صورت گرفت.'
    },
    psychError: {
      errorName: 'تله طمع زرگری (Greed Bias)',
      label: 'ریسک سنگین پله اول به خاطر ترس از جاماندن از نوسان بازار',
      status: 'warning',
      exactDetails: 'احساس جاماندگی (FOMO) چشمانت را روی حباب مثبت ۳۵۰ هزار تومانی هر مثقال بست.'
    },
    veteranAdvice: 'مظنه بازار در منطقه ۱۴,۲۰۰,۰۰۰ حمایت داشت. فرمول محاسباتی حباب نشان میداد انس جهانی در رکود است. نباید سود اتفاقی ناشی از رالی هیجانی تهران رو پای مهارتت بذاری. پله اول خریدت نباید بیشتر از ۱۵٪ موجودی ریالی آزاد باشه.',
    calculatedFees: 'کارمزد بنکداری شبیه‌ساز: ۲,۴۰۰ تومان | ارزش حباب طلا: ۱۲۰,۰۰۰ تومان در هر مثقال طلای ۱۷ عیار',
    xpPoints: 35
  },
  t2: {
    id: 't2',
    title: 'تحلیل استاد طلاچی: شکار نوسان کاغذی در اوج قیمت روزانه!',
    quality: 'perfect',
    qualityText: 'معامله اصولی و اجرای استثنایی',
    mascotMood: 'pleased',
    mascotSpeech: 'بنازم به این دست‌فرمون زرگری! معامله تعهدی فروش روی سقف مقاومتی مثقال طلا دقیقا کاری بود که یک بنکدار باسابقه ده ساله سبزه میدان انجام میداد. نسبت ریسک به ریوارد ۱:۳ عالی!',
    riskVariance: {
      percentage: 4,
      label: 'رعایت دقیق هرم ریسک (تنها ۴٪ انحراف استاندارد)',
      status: 'good',
      exactDetails: 'حجم معامله (۸ گرم) کاملاً هماهنگ با انحراف معیار حساب دمو و نوسان ذاتی طلا تنظیم شده بود.'
    },
    entryQuality: {
      score: 95,
      label: 'نقطه ورود استثنایی (سقف مقاومت سنتی مثقال)',
      status: 'good',
      exactDetails: 'مظنه ۱۴,۴۱۰۰,۰۰۰ تومان لبه بالایی مقاومت سنتی طلا بود که با برخورد متوالی تایید شد.'
    },
    psychError: {
      errorName: 'صبر جمیل معامله‌گر (Emotional Discipline)',
      label: 'تسلط کامل بر روانشناسی و پرهیز از شتاب‌زدگی سبزه میدان',
      status: 'good',
      exactDetails: 'صبر کردید تا قیمت به تارگت برسد و اسیر نوسانات کوچک کاذب بین روزی نشدید.'
    },
    veteranAdvice: 'معامله فروش تعهدی در صنف بنکداری طلا نیاز به دل و جرات و محاسبات تمیز پله‌ای دارد. انحراف استاندارد نوسان مثقال کاملاً کنترل شده بود و حد ضرر را پشت مقاومت سفت قرار داده بودی. آفرین، این معامله نمونه بود!',
    calculatedFees: 'کارمزد تسویه: ۱,۹۰۰ تومان | ارزش حباب طلا: منفی ۳۰,۰۰۰ تومان در هر گرم (فرصت ویژه)',
    xpPoints: 100
  },
  t3: {
    id: 't3',
    title: 'تحلیل استاد طلاچی: خرید بی‌هوا در قله کاغذی بازار!',
    quality: 'error',
    qualityText: 'اشتباه استراتژیک مهلک / نقض قانون انضباطی',
    mascotMood: 'furious',
    mascotSpeech: 'داری چیکار میکنی پسر؟! خرید طلا در قیمت ۱۴,۳۹۰,۰۰۰ یعنی خرید دقیقا روی سقف مقاومت روزانه! مثل کسی که وسط سبزه میدان اسکناس آتیش بزنه. مگه نگفتم وقتی انس واگرایی داره هجومی نخر؟!',
    riskVariance: {
      percentage: 85,
      label: '۸۵٪ انحراف معیار ریسک (نقض کامل انضباط مالی طلا)',
      status: 'bad',
      exactDetails: 'عدم تناسب حجم معامله با حد ضرر تایید شده. زیان حاصله فراتر از میانگین مجاز روزانه کل حساب دمو بود.'
    },
    entryQuality: {
      score: 15,
      label: 'ورود فاجعه‌بار (خرید دقیقا در سقف قیمت زرگرها)',
      status: 'bad',
      exactDetails: 'در حالی خرید زدی که اندیکاتور حباب طلا نشان‌دهنده اشباع خرید شدید در صنف بنکداران تهران بود.'
    },
    psychError: {
      errorName: 'سندروم فومو حاد (Severe FOMO Bias)',
      label: 'تصمیم‌گیری کاملاً احساسی بر اثر پمپ هیجانی مظنه طلا',
      status: 'bad',
      exactDetails: 'فکر کردی طلا پرواز میکنه و از بازار عقب میمونی. احساسات چشمت رو روی مقاومت سفت سقف بست.'
    },
    veteranAdvice: 'گوشت رو باز کن پسر جون! معامله‌گر ناشی در صف خرید سقف بازار هول میشه و سرمایه اش رو به باد میده. وقتی مظنه از سقف هفتگی عبور نکرده، نباید پله اول خریدت رو پر کنی. حد ضررت رو هم انقدر تنگ گذاشتی که نوسان طبیعی بازار فعالش کرد. برو تو بخش آکادمی دوباره قوانین پله‌بندی رو بخون!',
    calculatedFees: 'کارمزد هدررفته: ۳,۲۰۰ تومان | جریمه نوسان‌گیری هیجانی: ۵,۰۰۰ تومان دمو',
    xpPoints: 10
  },
  t4: {
    id: 't4',
    title: 'تحلیل استاد طلاچی: شکار دقیق کف حمایتی با فرمول محاسباتی حباب!',
    quality: 'perfect',
    qualityText: 'اجرای اصولی در کف کانال حمایتی',
    mascotMood: 'pleased',
    mascotSpeech: 'بسیار عالی! خرید در لبه حمایت مستحکم ۱۴,۱۲۰,۰۰۰ تومان نشان از هوش بازاری و محاسبات دقیق حباب منفی طلا داره. این معامله بوی بازار واقعی سبزه میدان رو میداد. لذت بردم!',
    riskVariance: {
      percentage: 8,
      label: 'مدیریت ریسک عالی (تنها ۸٪ انحراف از هرم)',
      status: 'good',
      exactDetails: 'حجم خرید ۴ گرمی کاملاً پله اول هرم طلایی را پوشش می‌داد و ریسک مازادی تحمیل نکرد.'
    },
    entryQuality: {
      score: 92,
      label: 'خرید دقیق در کف بازار بنکدارهای تهران',
      status: 'good',
      exactDetails: 'حمایت کف هفتگی با کاهش موقت حباب آب‌شده بهترین فرصت ورود پله‌ای را فراهم کرد.'
    },
    psychError: {
      errorName: 'شجاعت عقلانی (Calculated Courage)',
      label: 'خرید خلاف جهت بازار در نقطه حمایت بحرانی',
      status: 'good',
      exactDetails: 'وقتی همه از ترس سقوط انس جهانی با تخفیف می‌فروختند، شما با تکیه بر فرمول ارزش ذاتی وارد شدید.'
    },
    veteranAdvice: 'وقتی بنکدارهای تهران به خاطر ترس انس طلا رو زیر قیمت ذاتی می‌فروختند، تو با فرمول طلا ارزش ذاتی رو حساب کردی و خریدی. این یعنی درک عمیق بازار طلا. بازار همیشه به کسانی که ریاضیات طلا رو بلدن پاداش میده. همین فرمول رو ادامه بده.',
    calculatedFees: 'کارمزد تراکنش: ۱,۵۰۰ تومان | استفاده بهینه از حباب منفی طلا',
    xpPoints: 90
  }
};

export default function DashboardJournalComponent() {
  // Gamified User Progress
  const [xp, setXp] = useState(1820);
  const [userLevel, setUserLevel] = useState(3);
  const [streak, setStreak] = useState(5);
  const [selectedTradeId, setSelectedTradeId] = useState<string | null>('t1');
  const [reviewedTrades, setReviewedTrades] = useState<Set<string>>(new Set());
  const [celebrationActive, setCelebrationActive] = useState(false);
  const [showXpGain, setShowXpGain] = useState<number | null>(null);
  const [activeMascotQuote, setActiveMascotQuote] = useState<string>('');

  // Quests state with gaming/interactive feel
  const [quests, setQuests] = useState([
    { id: 'q1', text: 'انجام ۲ معامله روزانه', completed: true, points: 50 },
    { id: 'q2', text: 'رعایت حد ضرر (Stop Loss) در کلیه موقعیت‌ها', completed: false, points: 80 },
    { id: 'q3', text: 'کسب بازخورد طلایی از استاد طلاچی برای تمام معاملات هفته', completed: false, points: 150 },
  ]);

  // Unlocked badges
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>([
    'باهوش طلا',
    'صبور سبزه میدان'
  ]);

  // Active filter for recent trades
  const [tradeFilter, setTradeFilter] = useState<'all' | 'profit' | 'loss'>('all');

  // Interactive trade addition for user simulation
  const [trades, setTrades] = useState<Trade[]>([
    { id: 't1', date: '۱۴۰۵/۰۴/۰۷', type: 'BUY', entryPrice: 14250000, exitPrice: 14380000, amount: 5.5, pnl: 715000, asset: 'طلای ۱۷ عیار (آب‌شده)', note: 'ورود بر اساس شکست خط مقاومت کانال نزولی', emotion: 'greed' },
    { id: 't2', date: '۱۴۰۵/۰۴/۰۶', type: 'SELL', entryPrice: 14410000, exitPrice: 14350000, amount: 8.0, pnl: 480000, asset: 'طلای ۱۷ عیار (آب‌شده)', note: 'معامله تعهدی فروش روی سقف مقاومتی روزانه', emotion: 'neutral' },
    { id: 't3', date: '۱۴۰۵/۰۴/۰۵', type: 'BUY', entryPrice: 14390000, exitPrice: 14320000, amount: 6.2, pnl: -434000, asset: 'طلای ۱۷ عیار (آب‌شده)', note: 'حد ضرر فعال شد - نوسان ناگهانی ناشی از انس جهانی', emotion: 'fear' },
    { id: 't4', date: '۱۴۰۵/۰۴/۰۳', type: 'BUY', entryPrice: 14120000, exitPrice: 14290000, amount: 4.0, pnl: 680000, asset: 'طلای ۱۷ عیار (آب‌شده)', note: 'حمایت قوی در کف قیمتی هفتگی طلا', emotion: 'neutral' },
  ]);

  const [newNote, setNewNote] = useState('');

  // Toggle Quest Completion
  const toggleQuest = (id: string) => {
    setQuests(quests.map(q => q.id === id ? { ...q, completed: !q.completed } : q));
  };

  // Add custom note to selected trade
  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !selectedTradeId) return;

    setTrades(trades.map(t => t.id === selectedTradeId ? { ...t, note: newNote } : t));
    setNewNote('');
  };

  const filteredTrades = trades.filter(t => {
    if (tradeFilter === 'profit') return t.pnl > 0;
    if (tradeFilter === 'loss') return t.pnl < 0;
    return true;
  });

  const selectedTrade = trades.find(t => t.id === selectedTradeId);
  const activeFeedback = selectedTradeId ? tradeFeedbackMap[selectedTradeId] : null;

  // Handle Duolingo style review confirmation
  const handleReviewCompleted = () => {
    if (!selectedTradeId || !activeFeedback) return;
    
    if (reviewedTrades.has(selectedTradeId)) {
      // Already reviewed, just play celebration animation
      setCelebrationActive(true);
      setTimeout(() => setCelebrationActive(false), 2000);
      return;
    }

    const pointsToGain = activeFeedback.xpPoints;
    setReviewedTrades(prev => {
      const next = new Set(prev);
      next.add(selectedTradeId);
      
      // If all 4 trades reviewed, complete the 3rd quest!
      if (next.size === trades.length) {
        setQuests(qs => qs.map(q => q.id === 'q3' ? { ...q, completed: true } : q));
      }
      return next;
    });

    // Animate XP increase
    setShowXpGain(pointsToGain);
    setCelebrationActive(true);
    setXp(prev => {
      const nextXp = prev + pointsToGain;
      if (nextXp >= 2000 && prev < 2000) {
        setUserLevel(prevLevel => prevLevel + 1);
        setUnlockedBadges(prevBadges => [...prevBadges, 'قهرمان بازار طلا']);
      }
      return nextXp;
    });

    setTimeout(() => {
      setShowXpGain(null);
    }, 2500);

    setTimeout(() => {
      setCelebrationActive(false);
    }, 2000);
  };

  // Render SVG Mascot with dynamic facial expressions based on feedback quality
  const renderMascotSVG = (mood: 'pleased' | 'neutral' | 'furious') => {
    let eyeColor = '#ffd700';
    let mouthPath = 'M 25 35 Q 30 40 35 35'; // smiling
    let browPathLeft = 'M 18 16 L 24 18';
    let browPathRight = 'M 32 18 L 38 16';
    let beardPath = 'M 15 38 L 20 46 L 30 46 L 35 38';
    let auraColor = 'rgba(251, 191, 36, 0.15)'; // amber glow

    if (mood === 'furious') {
      eyeColor = '#ff4a4a';
      mouthPath = 'M 24 38 Q 30 32 36 38'; // angry open mouth
      browPathLeft = 'M 16 18 L 24 22'; // frowning down
      browPathRight = 'M 30 22 L 38 18';
      auraColor = 'rgba(239, 68, 68, 0.35)';
    } else if (mood === 'neutral') {
      eyeColor = '#ffd700';
      mouthPath = 'M 24 36 L 36 36'; // straight face
      browPathLeft = 'M 17 15 L 25 15'; // flat
      browPathRight = 'M 29 17 L 37 15'; // raised slightly
      auraColor = 'rgba(59, 130, 246, 0.15)';
    }

    return (
      <div className="relative w-28 h-28 mx-auto md:mx-0 flex-shrink-0 flex items-center justify-center">
        {/* Glowing circular aura */}
        <div 
          className="absolute inset-0 rounded-full blur-xl transition-all duration-500 animate-pulse"
          style={{ backgroundColor: auraColor }}
        />
        
        {/* Actual Avatar Frame */}
        <div className="relative w-24 h-24 bg-[#121620] border-2 border-amber-500/40 rounded-2xl overflow-hidden flex items-center justify-center shadow-lg group">
          <svg className="w-20 h-20 text-white" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Turban/Bazaar Cap */}
            <path d="M 12 14 Q 25 2 38 14 C 42 16, 42 20, 38 22 C 34 23, 16 23, 12 22 C 8 20, 8 16, 12 14 Z" fill="#b45309" stroke="#ffd700" strokeWidth="1.2" />
            <path d="M 21 4 Q 25 10 29 4" fill="none" stroke="#ffd700" strokeWidth="1" />
            <circle cx="25" cy="5" r="1.5" fill="#ef4444" />
            
            {/* Face */}
            <path d="M 14 20 Q 25 24 36 20 L 34 38 Q 25 46 16 38 Z" fill="#fde047" opacity="0.9" />
            
            {/* Veteran Beard (Traditional bazaar style) */}
            <path d="M 12 26 C 10 36, 15 48, 25 48 C 35 48, 40 36, 38 26 L 34 26 Q 25 35 16 26 Z" fill="#ffffff" stroke="#d1d5db" strokeWidth="1" />
            <path d="M 18 27 Q 25 36 32 27" fill="none" stroke="#e5e7eb" strokeWidth="0.8" />
            
            {/* Traditional Spectacles */}
            <circle cx="20" cy="22" r="3.5" stroke="#4b5563" strokeWidth="1.2" fill="none" />
            <circle cx="30" cy="22" r="3.5" stroke="#4b5563" strokeWidth="1.2" fill="none" />
            <line x1="23.5" y1="22" x2="26.5" y2="22" stroke="#4b5563" strokeWidth="1.5" />
            <line x1="16.5" y1="22" x2="14" y2="21" stroke="#4b5563" strokeWidth="1" />
            <line x1="33.5" y1="22" x2="36" y2="21" stroke="#4b5563" strokeWidth="1" />
            
            {/* Stern Eyes (dynamic glowing pupil) */}
            <circle cx="20" cy="22" r="1.2" fill={eyeColor} />
            <circle cx="30" cy="22" r="1.2" fill={eyeColor} />
            
            {/* Eyebrows (Dynamic based on mood) */}
            <path d={browPathLeft} stroke="#374151" strokeWidth="1.5" strokeLinecap="round" />
            <path d={browPathRight} stroke="#374151" strokeWidth="1.5" strokeLinecap="round" />
            
            {/* Dynamic Mouth */}
            <path d={mouthPath} stroke="#1f2937" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            
            {/* Mustache */}
            <path d="M 18 29 Q 25 32 32 29" stroke="#ffffff" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
          
          {/* Status Label on Mascot Card */}
          <div className="absolute bottom-0 inset-x-0 bg-amber-500/10 backdrop-blur-sm py-0.5 border-t border-amber-500/20 text-center">
            <span className="text-[8px] font-black tracking-widest text-[#ffd700]">حاج حبیب طلاچی</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div id="dashboard-journal-view" className="space-y-6 select-none" dir="rtl">
      
      {/* Dynamic Celebration Star Particles */}
      <AnimatePresence>
        {celebrationActive && (
          <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center overflow-hidden">
            <motion.div 
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: [1, 1.4, 0.8], opacity: [1, 1, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.8 }}
              className="relative w-96 h-96 flex items-center justify-center"
            >
              {[...Array(12)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ x: 0, y: 0, scale: 1 }}
                  animate={{ 
                    x: Math.cos((i * 30 * Math.PI) / 180) * 160, 
                    y: Math.sin((i * 30 * Math.PI) / 180) * 160,
                    scale: 0.4
                  }}
                  transition={{ duration: 1.5, ease: 'easeOut' }}
                  className="absolute"
                >
                  <Sparkles className="w-8 h-8 text-amber-400 fill-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                </motion.div>
              ))}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating XP Gain Indicator */}
      <AnimatePresence>
        {showXpGain !== null && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.5 }}
            animate={{ opacity: 1, y: -80, scale: 1.5 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-amber-500 border-2 border-[#ffd700] text-slate-950 font-black px-6 py-3 rounded-full shadow-[0_0_25px_rgba(245,158,11,0.6)] z-50 flex items-center gap-2"
          >
            <Zap className="h-6 w-6 fill-slate-950 stroke-[2.5]" />
            <span className="font-mono text-xl">+{formatPersian(showXpGain)} XP</span>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* 1. STATS ROW & LEVEL PROGRESS BAR (TOP) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Card A: Account & XP Level */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-[#171d2b] border border-[#2a2e39] hover:border-amber-500/30 p-5 rounded-2xl relative overflow-hidden shadow-lg group transition-all duration-300"
        >
          <div className="absolute -left-4 -top-4 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-colors" />
          <div className="flex justify-between items-start">
            <div className="space-y-1.5 w-full">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-400">سطح معامله‌گر زرگری</span>
                <span className="bg-amber-500/10 border border-amber-500/20 text-[#ffd700] text-[9px] px-1.5 py-0.5 rounded-full font-bold">پایه ۳</span>
              </div>
              
              <div className="flex items-baseline gap-1 pt-1">
                <h3 className="text-xl md:text-2xl font-black font-mono text-white flex items-baseline gap-1">
                  {formatPersian(xp)}
                  <span className="text-xs font-sans font-medium text-gray-400">/ ۲,۰۰۰ XP</span>
                </h3>
              </div>

              {/* XP Progress Bar (Duolingo level tracker style) */}
              <div className="mt-2.5 space-y-1">
                <div className="h-2 w-full bg-[#121620] rounded-full overflow-hidden border border-[#2a2e39]">
                  <div 
                    className="h-full bg-gradient-to-l from-[#ffd700] via-amber-500 to-amber-600 rounded-full transition-all duration-500"
                    style={{ width: `${(xp / 2000) * 100}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] text-gray-500">
                  <span>سطح {formatPersian(userLevel)} (مسافر بازار)</span>
                  <span>تارگت لیگ طلا: {formatPersian(2000 - xp)} XP</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Card B: PnL (Positive green) */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="bg-[#171d2b] border border-[#2a2e39] hover:border-[#00ff88]/30 p-5 rounded-2xl relative overflow-hidden shadow-lg group transition-all duration-300"
        >
          <div className="absolute -left-4 -top-4 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors" />
          <div className="flex justify-between items-start">
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-gray-400">سود / زیان کل شبیه‌ساز</span>
              <h3 className="text-xl md:text-2xl font-black font-mono text-[#00ff88] flex items-baseline gap-1">
                +{formatPersian(34250000)}
                <span className="text-xs font-sans font-medium text-gray-400">تومان</span>
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-[#00ff88]/20 text-[#00ff88] group-hover:scale-110 transition-transform">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px] border-t border-[#2a2e39]/50 pt-3">
            <span className="text-gray-500">موجودی آزاد دمو:</span>
            <span className="font-mono text-gray-300 font-bold">{formatPersian(500000000)} ت</span>
          </div>
        </motion.div>

        {/* Card C: Win Rate */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-[#171d2b] border border-[#2a2e39] hover:border-blue-500/30 p-5 rounded-2xl relative overflow-hidden shadow-lg group transition-all duration-300"
        >
          <div className="absolute -left-4 -top-4 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-colors" />
          <div className="flex justify-between items-start">
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-gray-400">نشان‌های کسب شده شما</span>
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {unlockedBadges.map((badge, idx) => (
                  <span key={idx} className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                    <Award className="h-2.5 w-2.5 text-blue-400" />
                    {badge}
                  </span>
                ))}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 group-hover:scale-110 transition-transform">
              <Trophy className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px] border-t border-[#2a2e39]/50 pt-3">
            <span className="text-gray-500">لیگ فعلی:</span>
            <span className="text-[#ffd700] font-bold flex items-center gap-1">
              <Coins className="h-3 w-3 text-[#ffd700] animate-pulse" />
              طلایی بنکداران سبزه میدان
            </span>
          </div>
        </motion.div>

      </div>

      {/* 2. MAIN BENTO GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* RIGHT SIDE: Daily Quests Box & Badges (1 Column) */}
        <div className="space-y-6">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-[#171d2b] border border-[#2a2e39] rounded-2xl overflow-hidden shadow-xl"
          >
            {/* Gaming header */}
            <div className="p-4 bg-gradient-to-r from-yellow-500/10 to-transparent border-b border-[#2a2e39] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-sm bg-[#ffd700] rotate-45 animate-pulse" />
                <h2 className="text-sm font-black text-white tracking-wide">مأموریت‌های روزانه معامله‌گر طلا</h2>
              </div>
              <div className="flex items-center gap-1 bg-[#121620] px-2 py-1 rounded-lg border border-[#2a2e39] text-[10px]">
                <Flame className="h-3.5 w-3.5 text-amber-500 animate-bounce" />
                <span className="font-mono text-[#ffd700] font-bold">{formatPersian(streak)} روز متوالی</span>
              </div>
            </div>

            <div className="p-4 space-y-4">
              
              {/* XP progress indicator */}
              <div className="bg-[#121620] p-3 rounded-xl border border-[#2a2e39]/60 space-y-2">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-gray-400 font-medium">پیشرفت مأموریت‌ها:</span>
                  <span className="text-amber-500 font-bold font-mono">
                    {formatPersian(quests.filter(q => q.completed).length)} از {formatPersian(quests.length)} مأموریت
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#1e222d] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-l from-yellow-500 to-amber-500 rounded-full transition-all duration-500"
                    style={{ width: `${(quests.filter(q => q.completed).length / quests.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Checkbox List */}
              <div className="space-y-2.5">
                {quests.map((quest) => (
                  <button
                    key={quest.id}
                    onClick={() => toggleQuest(quest.id)}
                    className={`w-full p-3 rounded-xl border text-right transition-all duration-200 flex items-center justify-between group ${
                      quest.completed 
                        ? 'bg-emerald-500/5 border-emerald-500/20 text-gray-400' 
                        : 'bg-[#1e222d] border-[#2a2e39] hover:border-[#ffd700]/30 text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all duration-150 ${
                        quest.completed 
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950' 
                          : 'border-[#2a2e39] bg-[#121620] group-hover:border-amber-500'
                      }`}>
                        {quest.completed && <CheckCircle2 className="h-3.5 w-3.5 stroke-[3]" />}
                      </div>
                      <span className={`text-[11px] font-semibold ${quest.completed ? 'line-through text-gray-500' : ''}`}>
                        {quest.text}
                      </span>
                    </div>
                    
                    <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                      quest.completed ? 'bg-gray-800 text-gray-600' : 'bg-amber-500/10 text-amber-500'
                    }`}>
                      +{formatPersian(quest.points)} XP
                    </span>
                  </button>
                ))}
              </div>

              {/* Trading Reward Box */}
              <div className="bg-[#121620] p-4 rounded-xl border border-[#2a2e39] space-y-3">
                <div className="flex gap-2 items-start">
                  <Trophy className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-white">صندوق جوایز بنکداران</h4>
                    <p className="text-[10px] text-gray-400 leading-relaxed">
                      با تایید گرفتن از استاد طلاچی برای تمام معاملات اخیر خود، نشان ویژه «جام مقدس طلا» و ۱۵۰ امتیاز XP ارزشمند دریافت کنید!
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </motion.div>

          {/* Gold Standard calculation tip */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="bg-[#171d2b] border border-[#2a2e39] p-4 rounded-2xl space-y-3"
          >
            <div className="flex items-center gap-2 text-[#ffd700]">
              <BookOpen className="h-4 w-4" />
              <h4 className="text-xs font-black">فرمول محاسبات بنکداری طلاچی:</h4>
            </div>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              ارزش واقعی طلا یعنی ضرب انس جهانی در نرخ دلار سبزه میدان و تقسیم بر ضریب حباب طلا. انحراف معیار بیش از ۱۰٪ به معنای معامله در تله بازار فرعی است.
            </p>
            <div className="flex justify-between items-center bg-[#121620] p-2.5 rounded-xl text-[10px] text-gray-500">
              <span>ضریب محاسباتی مظنه:</span>
              <span className="font-mono text-amber-400">۴.۳۳۱۵</span>
            </div>
          </motion.div>
        </div>

        {/* LEFT SIDE: AI Smart Journal & Dynamic Gamified Advisor (2 Columns) */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-2 space-y-6"
        >
          
          {/* AI Journal Panel */}
          <div className="bg-[#171d2b] border border-[#2a2e39] rounded-2xl overflow-hidden shadow-xl">
            
            {/* Header */}
            <div className="p-4 bg-[#1e222d] border-b border-[#2a2e39] flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <Brain className="h-5 w-5 text-[#ffd700]" />
                <h2 className="text-sm font-black text-white">دفترچه معاملاتی و تحلیل هوشمند استاد (AI Smart Journal)</h2>
              </div>
              
              <div className="flex gap-1.5">
                {(['all', 'profit', 'loss'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setTradeFilter(filter)}
                    className={`px-2.5 py-1 text-[10px] rounded transition-all font-medium ${
                      tradeFilter === filter 
                        ? 'bg-[#2a2e39] text-[#ffd700] font-bold' 
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {filter === 'all' && 'همه'}
                    {filter === 'profit' && 'فقط سودده'}
                    {filter === 'loss' && 'فقط زیان‌ده'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 space-y-6">
              
              {/* Trades Table */}
              <div className="overflow-x-auto rounded-xl border border-[#2a2e39]/60">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-[#121620] text-gray-400 border-b border-[#2a2e39]">
                      <th className="p-3 font-semibold pr-4">تاریخ معامله</th>
                      <th className="p-3 font-semibold text-center">نوع موقعیت</th>
                      <th className="p-3 font-semibold">حجم معامله</th>
                      <th className="p-3 font-semibold">قیمت ورود/تسویه</th>
                      <th className="p-3 font-semibold">سود و زیان</th>
                      <th className="p-3 font-semibold pl-4 text-left">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2e39]/30 font-mono">
                    {filteredTrades.map((trade) => {
                      const isBuy = trade.type === 'BUY';
                      const isProfit = trade.pnl > 0;
                      const isSelected = selectedTradeId === trade.id;
                      const isReviewed = reviewedTrades.has(trade.id);
                      
                      return (
                        <tr 
                          key={trade.id} 
                          onClick={() => setSelectedTradeId(trade.id)}
                          className={`cursor-pointer transition-all duration-150 ${
                            isSelected 
                              ? 'bg-amber-500/10 hover:bg-amber-500/15 border-r-4 border-amber-500' 
                              : 'hover:bg-white/5'
                          }`}
                        >
                          <td className="p-3 pr-4 text-gray-300 font-sans text-[11px] flex items-center gap-1.5 flex-wrap">
                            <Calendar className="h-3.5 w-3.5 text-gray-500" />
                            <span>{trade.date}</span>
                            {trade.emotion === 'fear' && <span className="text-[10px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded border border-blue-500/20 font-sans">😰 ترس</span>}
                            {trade.emotion === 'greed' && <span className="text-[10px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded border border-amber-500/20 font-sans">🤩 طمع</span>}
                            {trade.emotion === 'neutral' && <span className="text-[10px] bg-gray-500/10 text-gray-300 px-1.5 py-0.5 rounded border border-gray-500/20 font-sans">😐 خنثی</span>}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isBuy ? 'bg-[#00ff88]/10 text-[#00ff88]' : 'bg-red-500/10 text-red-400'
                            }`}>
                              {isBuy ? 'خرید تعهدی' : 'فروش تعهدی'}
                            </span>
                          </td>
                          <td className="p-3 text-white font-medium">{formatPersian(trade.amount, 1)} گرم</td>
                          <td className="p-3 text-gray-400 text-[11px]">
                            {formatPersian(trade.entryPrice)} / {formatPersian(trade.exitPrice)} ت
                          </td>
                          <td className={`p-3 font-bold ${isProfit ? 'text-[#00ff88]' : 'text-red-400'}`}>
                            {isProfit ? '+' : ''}{formatPersian(trade.pnl)} ت
                          </td>
                          <td className="p-3 pl-4 text-left font-sans">
                            {isReviewed ? (
                              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md">
                                <CheckCircle2 className="h-3 w-3" />
                                بررسی شد
                              </span>
                            ) : (
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                isSelected 
                                  ? 'bg-amber-500 text-slate-950 font-black' 
                                  : 'text-amber-500 bg-amber-500/10 hover:bg-amber-500/20'
                              }`}>
                                تحلیل استاد
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* UPGRADED DYNAMIC GAMIFIED AI FEEDBACK WIDGET */}
              <AnimatePresence mode="wait">
                {activeFeedback && (
                  <motion.div
                    key={selectedTradeId}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.3 }}
                    id="ai-gamified-feedback-panel"
                    className={`relative p-0.5 rounded-3xl overflow-hidden shadow-2xl transition-all duration-300 ${
                      activeFeedback.quality === 'perfect' 
                        ? 'bg-gradient-to-r from-emerald-400 via-[#00ff88] to-teal-500 drop-shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                        : activeFeedback.quality === 'risky'
                        ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-orange-500 drop-shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                        : 'bg-gradient-to-r from-red-500 via-rose-600 to-crimson-600 drop-shadow-[0_0_15px_rgba(220,38,38,0.3)]'
                    }`}
                  >
                    <div className="bg-[#121620] p-5 md:p-6 rounded-[22px] relative space-y-6 overflow-hidden">
                      {/* Subtly animated glow background */}
                      <div className="absolute top-0 left-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
                      
                      {/* Top bar with level and badge info */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-[#2a2e39]/60 pb-4 gap-3">
                        <div className="flex items-center gap-2">
                          <div className={`p-2 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                            activeFeedback.quality === 'perfect' 
                              ? 'bg-emerald-500/10 text-[#00ff88]'
                              : activeFeedback.quality === 'risky'
                              ? 'bg-amber-500/10 text-[#ffd700]'
                              : 'bg-red-500/10 text-red-400'
                          }`}>
                            <Sparkles className="h-4.5 w-4.5 animate-pulse" />
                            <span className="font-sans text-[11px] font-black uppercase tracking-wider">{activeFeedback.qualityText}</span>
                          </div>
                          {reviewedTrades.has(selectedTradeId || '') && (
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] px-2 py-0.5 rounded-full font-bold">
                              پاداش دریافت شد
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] bg-[#1a1f2e] text-amber-500 px-3 py-1 rounded-full font-mono font-bold border border-[#2a2e39]">
                          ارزش معامله: +{formatPersian(activeFeedback.xpPoints)} XP قابل دریافت
                        </span>
                      </div>

                      {/* Mascot Dialog Area (Duolingo layout style) */}
                      <div className="flex flex-col md:flex-row gap-5 items-center md:items-start bg-[#171d2b] p-4 rounded-2xl border border-[#2a2e39]/60">
                        {renderMascotSVG(activeFeedback.mascotMood)}
                        
                        {/* Comic-style speech bubble pointing to mascot */}
                        <div className="flex-1 space-y-2 relative">
                          {/* Triangle tip of bubble */}
                          <div className="hidden md:block absolute top-10 -right-7 w-3.5 h-3.5 bg-[#171d2b] border-r border-t border-[#2a2e39]/60 rotate-45 transform -translate-x-1/2" />
                          
                          <div className="flex items-center gap-1.5">
                            <span className="text-amber-500 text-xs font-black">حکم استاد طلاچی:</span>
                            <span className="text-[10px] text-gray-400 font-mono">(۱۰ سال سابقه بازار زرگری تهران)</span>
                          </div>
                          
                          <p className="text-xs md:text-sm text-gray-100 leading-relaxed font-semibold italic text-right">
                            « {activeFeedback.mascotSpeech} »
                          </p>
                        </div>
                      </div>

                      {/* Precise analytical breakdown list (Duolingo COMPLETE lessons visual style) */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-black text-white flex items-center gap-1.5 border-r-2 border-[#ffd700] pr-2">
                          ریز محاسبات ریسک و انحرافات استاندارد بازار:
                        </h4>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          
                          {/* 1. Risk Variance Card */}
                          <div className="bg-[#171d2b] p-3.5 rounded-xl border border-[#2a2e39]/60 space-y-2.5">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="text-gray-400 font-semibold">انحراف معیار ریسک (Risk Variance)</span>
                              <span className={`px-1.5 py-0.5 rounded font-mono font-bold text-[9px] ${
                                activeFeedback.riskVariance.status === 'good'
                                  ? 'bg-emerald-500/10 text-[#00ff88]'
                                  : activeFeedback.riskVariance.status === 'warning'
                                  ? 'bg-amber-500/10 text-[#ffd700]'
                                  : 'bg-red-500/10 text-red-400'
                              }`}>
                                {formatPersian(activeFeedback.riskVariance.percentage)}٪
                              </span>
                            </div>
                            
                            <div className="h-1.5 bg-[#121620] rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-500 ${
                                  activeFeedback.riskVariance.status === 'good'
                                    ? 'bg-emerald-400'
                                    : activeFeedback.riskVariance.status === 'warning'
                                    ? 'bg-amber-400'
                                    : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(activeFeedback.riskVariance.percentage, 100)}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-gray-400 leading-relaxed font-bold">
                              {activeFeedback.riskVariance.label}
                            </p>
                            <p className="text-[9px] text-gray-500 font-mono">
                              {activeFeedback.riskVariance.exactDetails}
                            </p>
                          </div>

                          {/* 2. Entry Quality Score */}
                          <div className="bg-[#171d2b] p-3.5 rounded-xl border border-[#2a2e39]/60 space-y-2.5">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="text-gray-400 font-semibold">امتیاز کیفیت ورود (Entry Score)</span>
                              <span className={`px-1.5 py-0.5 rounded font-mono font-bold text-[9px] ${
                                activeFeedback.entryQuality.status === 'good'
                                  ? 'bg-emerald-500/10 text-[#00ff88]'
                                  : 'bg-red-500/10 text-red-400'
                              }`}>
                                {formatPersian(activeFeedback.entryQuality.score)} از ۱۰۰
                              </span>
                            </div>
                            
                            <div className="h-1.5 bg-[#121620] rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-l from-[#ffd700] via-amber-500 to-emerald-400 rounded-full transition-all duration-500"
                                style={{ width: `${activeFeedback.entryQuality.score}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-gray-300 font-bold">
                              {activeFeedback.entryQuality.label}
                            </p>
                            <p className="text-[9px] text-gray-500 font-mono">
                              {activeFeedback.entryQuality.exactDetails}
                            </p>
                          </div>

                          {/* 3. Psychological Bias Indicator */}
                          <div className="bg-[#171d2b] p-3.5 rounded-xl border border-[#2a2e39]/60 space-y-2.5">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="text-gray-400 font-semibold">خطای روانشناسی معامله‌گر</span>
                              <span className="text-[9px] text-gray-500 font-sans font-bold">تحلیل ذهن</span>
                            </div>
                            
                            <div className="flex items-center gap-1 bg-[#121620] p-1 rounded border border-[#2a2e39] text-[9.5px]">
                              <span className="text-amber-400 font-black">{activeFeedback.psychError.errorName}</span>
                            </div>
                            
                            <p className="text-[10px] text-gray-400 font-bold">
                              {activeFeedback.psychError.label}
                            </p>
                            <p className="text-[9px] text-gray-500 font-mono">
                              {activeFeedback.psychError.exactDetails}
                            </p>
                          </div>

                        </div>
                      </div>

                      {/* Detailed veteran Bazaar Guidance */}
                      <div className="p-4 bg-[#171d2b] rounded-2xl border-l-4 border-amber-500 border-t border-r border-b border-[#2a2e39]/80 space-y-2">
                        <h5 className="text-[11px] font-black text-amber-400 flex items-center gap-1">
                          <Info className="h-3.5 w-3.5" />
                          نسخه تفصیلی استاد طلاچی برای معاملات آتی:
                        </h5>
                        <p className="text-xs text-gray-300 leading-relaxed font-sans text-right">
                          {activeFeedback.veteranAdvice}
                        </p>
                        <div className="pt-2 border-t border-[#2a2e39]/50 flex justify-between text-[10px] text-gray-500 font-mono">
                          <span>سند هزینه تراکنش و کارمزد پله:</span>
                          <span className="text-gray-400">{activeFeedback.calculatedFees}</span>
                        </div>
                      </div>

                      {/* Duolingo Style CTA Buttons (Primary: got it, Secondary: Review mistakes on chart) */}
                      <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        
                        {/* Duolingo style primary thick bouncy button */}
                        <button
                          onClick={handleReviewCompleted}
                          className={`flex-1 relative py-3 px-6 rounded-2xl font-black text-xs text-slate-950 uppercase tracking-wider text-center border-b-4 transform transition-all duration-150 active:translate-y-[3px] active:border-b-0 ${
                            reviewedTrades.has(selectedTradeId || '')
                              ? 'bg-emerald-400 hover:bg-emerald-500 border-emerald-600'
                              : 'bg-amber-400 hover:bg-amber-500 border-amber-600'
                          }`}
                        >
                          <span className="flex items-center justify-center gap-1.5">
                            {reviewedTrades.has(selectedTradeId || '') ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 stroke-[2.5]" />
                                <span>فهمیدم، مرور انجام شد! (+ {formatPersian(activeFeedback.xpPoints)} XP کسب شد)</span>
                              </>
                            ) : (
                              <>
                                <Zap className="h-4 w-4 stroke-[2.5] animate-bounce" />
                                <span>فهمیدم، تکرار نمی‌کنم!</span>
                              </>
                            )}
                          </span>
                        </button>

                        <button
                          onClick={() => {
                            setCelebrationActive(true);
                            setTimeout(() => setCelebrationActive(false), 1500);
                          }}
                          className="bg-[#1e222d] hover:bg-[#2a2e39] border border-[#2a2e39] text-white text-xs font-black py-3 px-6 rounded-2xl transition-all duration-150 border-b-4 border-b-[#121620] active:border-b-0 active:translate-y-[3px]"
                        >
                          مرور اشتباهات روی چارت دمو
                        </button>
                      </div>

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Selected Trade Notes & Interactive Logger */}
              {selectedTrade && (
                <div className="bg-[#121620]/60 border border-[#2a2e39]/80 p-4 rounded-xl space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
                      دفترچه روانشناسی و ثبت یادداشت شخصی تاریخ {selectedTrade.date}
                    </h4>
                    <span className="text-[10px] text-gray-500 font-mono">شناسه معامله: {selectedTrade.id}</span>
                  </div>

                  {selectedTrade.note ? (
                    <div className="p-3 bg-[#171d2b] rounded-lg border border-[#2a2e39]/40 text-xs text-gray-300 italic">
                      « {selectedTrade.note} »
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500 italic">هیچ یادداشت شخصی برای این معامله ثبت نشده است.</div>
                  )}

                  {/* Pre/Post Trade Emotion Selector Widget */}
                  <div className="space-y-2 p-3 bg-[#171d2b]/60 rounded-xl border border-[#2a2e39]/40">
                    <label className="text-[10px] text-gray-400 block font-bold">حس روانی شما در این معامله (Emotion Tracking):</label>
                    <div className="flex gap-2">
                      {[
                        { key: 'fear', label: '😰 ترس (Fear)', color: 'border-blue-500/20 text-blue-400 bg-blue-500/5 hover:bg-blue-500/10' },
                        { key: 'greed', label: '🤩 طمع (Greed)', color: 'border-amber-500/20 text-amber-400 bg-amber-500/5 hover:bg-amber-500/10' },
                        { key: 'neutral', label: '😐 خنثی (Neutral)', color: 'border-gray-500/20 text-gray-300 bg-gray-500/5 hover:bg-gray-500/10' }
                      ].map((emo) => {
                        const isSelected = selectedTrade.emotion === emo.key;
                        return (
                          <button
                            key={emo.key}
                            type="button"
                            onClick={() => {
                              setTrades(trades.map(t => t.id === selectedTrade.id ? { ...t, emotion: emo.key as any } : t));
                            }}
                            className={`flex-1 text-center py-2 px-2.5 rounded-lg border text-xs font-bold transition-all ${
                              isSelected 
                                ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.25)]' 
                                : emo.color
                            }`}
                          >
                            {emo.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interactive input to update note */}
                  <form onSubmit={handleAddNote} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="یادداشت، خطای ذهنی یا دلیل استراتژیک خروج خود را بنویسید..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      className="flex-1 bg-[#1e222d] border border-[#2a2e39] rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 transition-colors"
                    />
                    <button
                      type="submit"
                      className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition-colors flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>ثبت یادداشت</span>
                    </button>
                  </form>
                </div>
              )}

            </div>
          </div>

        </motion.div>

      </div>

    </div>
  );
}
