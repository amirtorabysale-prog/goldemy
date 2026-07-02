import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  TrendingUp, 
  Brain, 
  Target, 
  GraduationCap, 
  Award, 
  Sparkles, 
  Check, 
  ArrowLeft, 
  ArrowRight, 
  Lock, 
  Shield, 
  Zap, 
  BookOpen, 
  ChevronRight, 
  Calendar, 
  DollarSign, 
  AlertTriangle, 
  Activity, 
  Clock, 
  Crown,
  LockKeyhole,
  CheckCircle2,
  HelpCircle,
  Play
} from 'lucide-react';

interface OnboardingWizardProps {
  userPhone: string;
  userEmail: string;
  onComplete: (onboardingData: any) => void;
}

export default function OnboardingWizardComponent({ userPhone, userEmail, onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [isCompleted, setIsCompleted] = useState(false);

  // SECTION 1: Personal Info
  const [formData, setFormData] = useState({
    name: '',
    age: '25',
    profession: '',
    income: 'منبع درآمد ثابت متوسط',
    city: '',
    maritalStatus: 'مجرد',
    education: 'کارشناسی',
  });

  // SECTION 2: Trading Experience
  const [tradingExp, setTradingExp] = useState({
    duration: 'کمتر از ۶ ماه',
    hasRealTrade: 'خیر',
    tradeCount: 'کمتر از ۱۰ معامله',
    markets: [] as string[],
    biggestGain: '',
    biggestLoss: '',
    liquidated: 'خیر',
  });

  // SECTION 3: Knowledge Assessment (Adaptive Quiz)
  // We'll score this to find their technical foundation
  const [quizScores, setQuizScores] = useState<number>(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [currentQuizQuestionIdx, setCurrentQuizQuestionIdx] = useState(0);

  // Adaptive Quiz Database: Different branches based on performance
  const quizQuestions = [
    {
      id: 1,
      difficulty: 'آسان 🟢',
      title: 'نقش «حد ضرر» یا Stop Loss در مدیریت سرمایه طلای آب‌شده چیست؟',
      options: [
        { text: 'باعث می‌شود بازار همیشه به نفع ما برگردد', points: 0 },
        { text: 'جلوگیری از زیان‌های غیرقابل جبران در زمان نوسانات شدید بازار سبزه میدان', points: 100 },
        { text: 'افزایش مقدار اعتبار یا اهرم معاملاتی برای سود بیشتر', points: 0 },
        { text: 'خروج فوری با سود در بالاترین نقطه بازار', points: 0 }
      ]
    },
    {
      id: 2,
      difficulty: 'متوسط 🟡',
      title: 'مظنه طلا در بازار ایران معادل قیمت چند مثقال طلای ۱۷ عیار (۷۰۵) است؟',
      options: [
        { text: 'قیمت یک مثقال طلای ۱۷ عیار', points: 100 },
        { text: 'قیمت یک گرم طلای ۱۸ عیار', points: 0 },
        { text: 'قیمت ۱۰ گرم طلای ۲۴ عیار', points: 0 },
        { text: 'قیمت یک مثقال طلای ۱۸ عیار', points: 0 }
      ]
    },
    {
      id: 3,
      difficulty: 'سخت 🔴',
      title: 'فرمول اساسی حباب سکه امامی به کدام صورت محاسبه می‌شود؟',
      options: [
        { text: 'قیمت سکه منهای حاصل‌ضرب (وزن سکه ضربدر نرخ دلار ضربدر اونس جهانی طلا تقسیم بر فرمول اونس طلا)', points: 100 },
        { text: 'فقط بر اساس عرضه و تقاضای صرافان سبزه میدان بدون دخالت نرخ جهانی', points: 0 },
        { text: 'تفاضل نرخ خرید و فروش طلاچی‌ها در بازار پله‌آهنی', points: 0 },
        { text: 'حاصل‌ضرب مستقیم قیمت طلا در میزان مالیات بر ارزش افزوده صنف', points: 0 }
      ]
    }
  ];

  // SECTION 4: Trading Psychology Questions
  const [psychAnswers, setPsychAnswers] = useState({
    onLoss: 'خروج سریع با پذیرش اشتباه',
    afterWin: 'احساس غرور و طمع برای باز کردن پوزیشن بزرگتر',
    moveStopLoss: 'گاهی اوقات بله، استاپ را برای زمان بیشتر جابهجا میکنم',
    revengeTrade: 'بله، بارها تلاش کردهام ضرر قبلی را فوراً جبران کنم',
    fearEarlyExit: 'بله، از ترس اینکه سودم بسوزد، خیلی زود معامله را میبندم',
    fomo: 'بله، هر زمان بازار حرکت شدیدی میکند هیجان‌زده وارد میشوم',
  });

  // SECTION 5: Goals
  const [goals, setGoals] = useState({
    mainGoal: 'کسب درآمد دلاری غیرفعال و یادگیری ترید سنتی',
    targetOneYear: 'تسلط کامل به تحلیل تکنیکال و فاندامنتال طلا و بازار فردایی',
    dailyStudyTime: '۱ تا ۲ ساعت در روز',
    weeklyPracticeDays: '۴ روز در هفته',
    realCapitalFuture: '۱۰ تا ۵۰ میلیون تومان',
    whyRegistered: 'یادگیری اصولی محاسبات بازار طلا و آبشده بدون ریسک مالی',
  });

  // SECTION 6: Learning Style
  const [learningStyle, setLearningStyle] = useState({
    videoOrText: 'ترکیبی (ویدئو کوتاه همراه با مثال‌های متنی)',
    practiceOrRead: 'تمرین عملی در شبیه‌ساز با راهنمایی مربی دلسوز',
    aiDailyMission: 'بله، مأموریت‌های روزانه مربی حاج مرتضی را بسیار دوست دارم',
    dailyNotification: 'بله، مایل به دریافت اعلانات روزانه هستم',
  });

  // Dynamic state calculations
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisReport, setAnalysisReport] = useState<any>(null);

  // Available markets list
  const availableMarkets = [
    { id: 'abshode', label: 'طلای آب‌شده ۱۷ عیار فردایی' },
    { id: 'gold18', label: 'طلای فیزیکی ۱۸ عیار' },
    { id: 'forex', label: 'انس جهانی طلا (XAU/USD)' },
    { id: 'crypto', label: 'کریپتوکارنسی (بیت‌کوین و تتر)' },
    { id: 'bourse', label: 'بورس کالا و صندوق‌های طلا' },
    { id: 'usd', label: 'دلار و ارزهای آزاد تهران' },
  ];

  // Steps indicators
  const steps = [
    { num: 1, label: 'مشخصات فردی', icon: User },
    { num: 2, label: 'سابقه معامله', icon: TrendingUp },
    { num: 3, label: 'سنجش دانش', icon: GraduationCap },
    { num: 4, label: 'روانشناسی ترید', icon: Brain },
    { num: 5, label: 'اهداف طلایی', icon: Target },
    { num: 6, label: 'سبک یادگیری', icon: Sparkles },
  ];

  const nextStep = () => {
    if (step < 6) {
      setStep(step + 1);
    } else {
      runAIAnalysis();
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleMarketToggle = (marketId: string) => {
    setTradingExp(prev => {
      const current = [...prev.markets];
      if (current.includes(marketId)) {
        return { ...prev, markets: current.filter(m => m !== marketId) };
      } else {
        return { ...prev, markets: [...current, marketId] };
      }
    });
  };

  const handleQuizAnswer = (questionId: number, points: number, optionIdx: number) => {
    setQuizAnswers(prev => ({ ...prev, [questionId]: optionIdx }));
    // Increment score if not already answered
    setQuizScores(prev => prev + points);
    
    // Auto advance quiz question or finish
    if (currentQuizQuestionIdx < quizQuestions.length - 1) {
      setTimeout(() => {
        setCurrentQuizQuestionIdx(currentQuizQuestionIdx + 1);
      }, 400);
    }
  };

  // Run premium psychological algorithm & AI analysis
  const runAIAnalysis = () => {
    setIsAnalyzing(true);
    setStep(7); // Show analysis screen
    
    // Simulate high-fidelity calculations
    const interval = setInterval(() => {
      setAnalysisProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            generateFinalReport();
          }, 600);
          return 100;
        }
        return prev + 5;
      });
    }, 100);
  };

  const generateFinalReport = () => {
    // 1. Calculate Technical Foundation Score
    const correctCount = Object.keys(quizAnswers).length;
    const knowledgeScore = Math.min(100, Math.round((quizScores / 300) * 100));

    // 2. Calculate Psychological Profile Indicators
    let patience = 65;
    let discipline = 55;
    let impulsiveness = 50;
    let greed = 45;
    let fear = 40;
    let riskTolerance = 50;

    // Based on Section 4 answers
    if (psychAnswers.onLoss === 'صبر کردن بدون حد ضرر به امید برگشت قیمت') {
      patience += 15;
      discipline -= 20;
      riskTolerance += 20;
    } else if (psychAnswers.onLoss === 'افزودن پوزیشن جدید برای میانگین کم کردن (مارتینگل)') {
      riskTolerance += 30;
      discipline -= 25;
      impulsiveness += 20;
    }
    
    if (psychAnswers.afterWin === 'احساس غرور و طمع برای باز کردن پوزیشن بزرگتر') {
      greed += 35;
      discipline -= 15;
      impulsiveness += 25;
    } else if (psychAnswers.afterWin === 'ترس مفرط از دست رفتن سود و دست کشیدن کامل از بازار') {
      fear += 25;
      riskTolerance -= 15;
    }

    if (psychAnswers.moveStopLoss === 'بله، مدام آن را عقب‌تر می‌برم تا فعال نشود') {
      discipline -= 30;
      impulsiveness += 20;
      riskTolerance += 15;
    }

    if (psychAnswers.revengeTrade === 'بله، بارها تلاش کردهام ضرر قبلی را فوراً جبران کنم') {
      impulsiveness += 30;
      discipline -= 20;
      greed += 15;
    }

    if (psychAnswers.fearEarlyExit === 'بله، از ترس اینکه سودم بسوزد، خیلی زود معامله را میبندم') {
      fear += 30;
      patience -= 20;
      riskTolerance -= 20;
    }

    if (psychAnswers.fomo === 'بله، هر زمان بازار حرکت شدیدی میکند هیجان‌زده وارد میشوم') {
      impulsiveness += 25;
      discipline -= 15;
      greed += 10;
    }

    // Adjust limits to [0, 100]
    patience = Math.max(10, Math.min(100, patience));
    discipline = Math.max(10, Math.min(100, discipline));
    impulsiveness = Math.max(10, Math.min(100, impulsiveness));
    greed = Math.max(10, Math.min(100, greed));
    fear = Math.max(10, Math.min(100, fear));
    riskTolerance = Math.max(10, Math.min(100, riskTolerance));

    const disciplineScore = discipline;
    const psychologyScore = Math.round((patience + discipline + (100 - impulsiveness) + (100 - fear)) / 4);
    const riskScore = riskTolerance;

    // 3. Trading Level Determination
    let tradingLevel = 'تازه کار مستعد';
    if (tradingExp.duration !== 'کمتر از ۶ ماه' && tradingExp.hasRealTrade === 'بله') {
      tradingLevel = 'معامله‌گر فعال نیازمند مهندسی ریسک';
    } else if (knowledgeScore > 75 && tradingExp.hasRealTrade === 'بله') {
      tradingLevel = 'تحلیل‌گر مجرب نیازمند خودکنترلی احساسی';
    } else if (tradingExp.liquidated === 'بله') {
      tradingLevel = 'معامله‌گر متضرر نیازمند بازسازی انضباط شخصی';
    }

    // 4. Learning Speed Prediction
    let learningSpeed = 'عالی ⚡ (۸ الی ۱۰ ماه)';
    if (goals.dailyStudyTime === 'کمتر از ۳۰ دقیقه در روز') {
      learningSpeed = 'متوسط 🐢 (۱۴ الی ۱۸ ماه)';
    } else if (goals.dailyStudyTime === '۳۰ تا ۶۰ دقیقه در روز') {
      learningSpeed = 'خوب 📊 (۱۰ الی ۱۲ ماه)';
    }

    // 5. Strong & Weak Points based on calculations
    const strongPoints = [];
    const weakPoints = [];

    if (disciplineScore >= 60) {
      strongPoints.push('تعهد بالا به حفظ برنامه معاملاتی');
    } else {
      weakPoints.push('رفتار هیجانی و عدول مکرر از استراتژی شخصی');
    }

    if (knowledgeScore >= 60) {
      strongPoints.push('درک مناسب از مفاهیم اولیه بازار طلا');
    } else {
      weakPoints.push('نیاز شدید به یادگیری فرمول‌های سنتی و بنکداری طلا');
    }

    if (greed >= 60) {
      weakPoints.push('تمایل به ریسک مضاعف و حجم‌های معاملاتی سنگین (اورسایز)');
    } else {
      strongPoints.push('توانایی مهار حرص و در طمع نیفتادن در رالی‌های صعودی');
    }

    if (fear >= 60) {
      weakPoints.push('ترس از ضرر که منجر به خروج زودهنگام از پوزیشن‌های برنده می‌شود');
    } else {
      strongPoints.push('شجاعت متعادل در نگاهداری پوزیشن تا تارگت نهایی');
    }

    if (strongPoints.length === 0) strongPoints.push('انگیزه بسیار بالا برای تمرین و یادگیری مهارتی');
    if (weakPoints.length === 0) weakPoints.push('کمبود تجربه در پیاده‌سازی هم‌زمان تحلیل تکنیکال و مدیریت موقعیت');

    // Permanent Trading DNA
    const tradingDNA = {
      experienceLevel: tradingLevel,
      learningStyle: learningStyle.practiceOrRead === 'تمرین عملی در شبیه‌ساز با راهنمایی مربی دلسوز' ? 'شبیه‌سازی تعاملی و مأموریت‌محور' : 'متن و ویدئو محور',
      psychologicalType: disciplineScore > 65 ? 'محافظه‌کارِ استراتژیک' : 'ریسک‌پذیر احساساتی فردایی',
      riskPersonality: riskScore > 65 ? 'تهاجمی و اهرمی' : 'محافظه‌کار کلاسیک',
      disciplineLevel: disciplineScore > 70 ? 'بسیار بالا' : 'در حال ساختاردهی',
      emotionalControl: psychologyScore > 70 ? 'پایدار و عالی' : 'نیازمند اصلاح و مربیگری',
      confidenceLevel: riskScore > 60 ? 'بالا' : 'متوسط',
      decisionSpeed: impulsiveness > 60 ? 'بسیار سریع (گاهی عجولانه)' : 'متفکرانه و دقیق',
      tradingPersonality: tradingLevel.includes('بسیار') ? 'اسکالپر طلای آب‌شده' : 'سوئینگ تریدر صنف طلا',
    };

    setAnalysisReport({
      tradingLevel,
      knowledgeScore,
      psychologyScore,
      disciplineScore,
      riskScore,
      learningSpeedPrediction: learningSpeed,
      strongPoints,
      weakPoints,
      biggestHabit: psychAnswers.revengeTrade === 'بله، بارها تلاش کردهام ضرر قبلی را فوراً جبران کنم' ? 'ترید انتقامی (Revenge Trading)' : 'عدم جابجایی حد سود',
      biggestRisk: psychAnswers.moveStopLoss.includes('بله') ? 'انتقال استاپ لاس به عقب و پذیرش ضرر نامحدود' : 'ریسک مدیریت نشده حجم سنگین',
      suggestedDailyStudyTime: goals.dailyStudyTime,
      recommendedLearningPath: 'دوره‌های جامع مدیریت ریسک، روانشناسی حاج مرتضی و شبیه‌سازی اتاق معاملاتی تعهدی',
      successProbability: Math.round((knowledgeScore * 0.4) + (psychologyScore * 0.4) + (disciplineScore * 0.2)),
      tradingDNA
    });

    setIsAnalyzing(false);
  };

  const handleConfirmOnboarding = () => {
    if (onComplete && analysisReport) {
      onComplete(analysisReport);
    }
  };

  // Subscription Plan State
  const [selectedPlan, setSelectedPlan] = useState<string>('master');

  const subscriptionPlans = [
    {
      id: 'explorer',
      name: 'معامله‌گر کاوشگر (Explorer)',
      price: 'رایگان دمو',
      desc: 'مناسب برای علاقه‌مندانی که به تازگی می‌خواهند اصطلاحات بازار طلا را بشناسند.',
      features: [
        'دسترسی به نمودار آنلاین قیمت طلا',
        'شبیه‌سازی ساده معاملات دمو فردایی',
        'دسترسی به ژورنال معاملاتی ساده',
        'اخبار و اعلانات زنده بازار سبزه میدان'
      ],
      borderClass: 'border-[#2a2e39]',
      glowClass: ''
    },
    {
      id: 'trader',
      name: 'معامله‌گر آزمایشی (Trader)',
      price: '۷۵۰,۰۰۰ تومان / ماهانه',
      desc: 'مخصوص فعالان بازارهای مالی که قصد دارند انضباط و استراتژی ترید طلا خود را بسازند.',
      features: [
        'کل امکانات طرح کاوشگر',
        'مربی هوشمند هوش مصنوعی (AI Coach)',
        'ژورنال روانشناسی معاملات خودکار',
        'تحلیل اخبار و سیگنال‌های هوش مصنوعی',
        'گزارش‌های ماهانه واکاوی خطاهای تریدینگ'
      ],
      borderClass: 'border-blue-500/30',
      glowClass: 'shadow-[0_0_15px_rgba(59,130,246,0.15)]'
    },
    {
      id: 'master',
      name: 'استاد طلاچی (Master) - پیشنهاد حاج مرتضی',
      price: '۱,۹۵۰,۰۰۰ تومان / ماهانه',
      desc: 'بسته جامع بنکداری، تعهدات آبشده سنتی و مهندسی ریسک حرفه‌ای.',
      isPopular: true,
      features: [
        'کل امکانات طرح معامله‌گر',
        'ماژول بازپخش بازار (Market Replay)',
        'تحلیل دقیق نمودار توسط هوش مصنوعی',
        'اتاق شبیه‌ساز پیشرفته با اهرم دلخواه',
        'عضویت در کلوپ تریدرهای نخبه گلدِمی',
        'چالش‌های مهارتی همراه با جوایز نقدی'
      ],
      borderClass: 'border-yellow-500',
      glowClass: 'shadow-[0_0_20px_rgba(255,215,0,0.25)]'
    },
    {
      id: 'elite',
      name: 'تریدر اشرافی (Elite)',
      price: '۴,۹۰۰,۰۰۰ تومان / ماهانه',
      desc: 'ویژه معامله‌گران طلای فیزیکی و آبشده با هدف ورود قطعی و سودآور به بازار فردایی بزرگ.',
      features: [
        'کل امکانات طرح فوق‌تخصصی استاد',
        'دوره تصویری اختصاصی صنف بنکداری',
        'جامعه نخبگان خصوصی و تبادل موقعیت‌ها',
        'لایو تریدینگ مشترک و کوچینگ دونفره',
        'پشتیبانی VIP و خط مستقیم با مربیان ارشد',
        'تأمین سرمایه پراپ فاندد آزمایشی و واقعی'
      ],
      borderClass: 'border-purple-500/40',
      glowClass: 'shadow-[0_0_20px_rgba(168,85,247,0.15)]'
    }
  ];

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 text-right relative" dir="rtl">
      
      {/* GLOWING AMBIENT BACKGROUND */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[400px] h-[400px] bg-gradient-to-tr from-yellow-500/5 via-amber-500/10 to-transparent rounded-full blur-[80px] pointer-events-none" />

      {/* HEADER CARD */}
      <div className="mb-8 text-center space-y-3 relative">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-500/10 border border-yellow-500/20 text-[#ffd700] rounded-full text-[11px] font-black">
          <Crown className="h-4 w-4 text-[#ffd700] animate-bounce" />
          <span>آکادمی هوشمند معامله‌گران طلای آبشده ایران (Goldemy)</span>
        </div>
        <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight">
          سفر ارتقای مهارت و کوچینگ هوشمند طلاچی‌ها
        </h1>
        <p className="text-xs md:text-sm text-gray-400 max-w-xl mx-auto leading-relaxed">
          برای طراحی برنامه آموزشی ۱ ساله اختصاصی شما و تخصیص سرمایه آزمایشی دمو، مربی هوشمند نیاز به بررسی روانشناسی، سطح علمی و اهداف مالی شما دارد.
        </p>
      </div>

      {/* STEPS TIMELINE INDICATOR (Only for steps 1-6) */}
      {step <= 6 && (
        <div className="mb-8 hidden sm:flex items-center justify-between bg-[#1e222d]/60 border border-[#2a2e39] p-4 rounded-2xl shadow-xl overflow-x-auto gap-4 relative">
          {steps.map((s, index) => {
            const Icon = s.icon;
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <div key={s.num} className="flex items-center gap-3 flex-1 min-w-[110px]">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                  isActive 
                    ? 'bg-[#ffd700] text-slate-950 font-bold shadow-[0_0_15px_rgba(255,215,0,0.3)] scale-115' 
                    : isDone
                    ? 'bg-[#10b981]/20 text-[#10b981] border border-[#10b981]/40'
                    : 'bg-[#121620] text-gray-500 border border-[#2a2e39]'
                }`}>
                  {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-500 block">مرحله {s.num}</span>
                  <span className={`text-[11px] font-bold block leading-none ${isActive ? 'text-white' : 'text-gray-400'}`}>
                    {s.label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div className="h-0.5 bg-gradient-to-r from-gray-700 to-transparent flex-1" />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* WIZARD CONTAINER */}
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl shadow-2xl p-6 md:p-8 relative min-h-[450px] flex flex-col justify-between">
        
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 15 }}
            transition={{ duration: 0.3 }}
            className="flex-1"
          >
            {/* STEP 1: PERSONAL INFORMATION */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="flex gap-3 items-center border-b border-[#2a2e39] pb-4">
                  <User className="h-6 w-6 text-[#ffd700]" />
                  <div>
                    <h2 className="text-lg font-bold text-white">بخش اول: مشخصات و مشخصات فردی شما</h2>
                    <p className="text-xs text-gray-400">اطلاعات شما برای تحلیل متغیرهای تصمیم‌گیری و بومی‌سازی چالش‌ها استفاده می‌شود.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">نام و نام خانوادگی:</label>
                    <input 
                      type="text" 
                      placeholder="مانند: محمدامین علیزاده" 
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">سن شما:</label>
                    <select 
                      value={formData.age}
                      onChange={e => setFormData({...formData, age: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700] transition-colors"
                    >
                      <option value="کمتر از ۱۸">کمتر از ۱۸ سال</option>
                      <option value="۱۸ تا ۲۵">۱۸ تا ۲۵ سال</option>
                      <option value="۲۶ تا ۳۵">۲۶ تا ۳۵ سال</option>
                      <option value="۳۶ تا ۴۵">۳۶ تا ۴۵ سال</option>
                      <option value="بالای ۴۵">بالای ۴۵ سال</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">شغل فعلی:</label>
                    <input 
                      type="text" 
                      placeholder="مانند: زرگر، دانشجو، کارمند، آزاد" 
                      value={formData.profession}
                      onChange={e => setFormData({...formData, profession: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">میزان درآمد ماهانه (اختیاری):</label>
                    <select 
                      value={formData.income}
                      onChange={e => setFormData({...formData, income: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700] transition-colors"
                    >
                      <option value="بدون درآمد ثابت">بدون درآمد ثابت فعلی</option>
                      <option value="کمتر از ۱۰ میلیون تومان">کمتر از ۱۰ میلیون تومان</option>
                      <option value="۱۰ تا ۲۵ میلیون تومان">۱۰ تا ۲۵ میلیون تومان</option>
                      <option value="۲۵ تا ۵۰ میلیون تومان">۲۵ تا ۵۰ میلیون تومان</option>
                      <option value="بالای ۵۰ میلیون تومان">بالای ۵۰ میلیون تومان (زرگری حرفه‌ای)</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">شهر محل سکونت:</label>
                    <input 
                      type="text" 
                      placeholder="مانند: تهران، اصفهان، تبریز" 
                      value={formData.city}
                      onChange={e => setFormData({...formData, city: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">وضعیت تأهل:</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['مجرد', 'متأهل'].map(status => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setFormData({...formData, maritalStatus: status})}
                          className={`py-2 px-4 rounded-xl text-xs font-bold border transition-all ${
                            formData.maritalStatus === status 
                              ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-xs font-bold text-gray-300 block">میزان تحصیلات:</label>
                    <div className="flex flex-wrap gap-2">
                      {['دیپلم یا پایین‌تر', 'کاردانی', 'کارشناسی', 'کارشناسی ارشد', 'دکترا و بالاتر'].map(edu => (
                        <button
                          key={edu}
                          type="button"
                          onClick={() => setFormData({...formData, education: edu})}
                          className={`py-1.5 px-3 rounded-lg text-xs font-bold border transition-all ${
                            formData.education === edu 
                              ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {edu}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: TRADING EXPERIENCE */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="flex gap-3 items-center border-b border-[#2a2e39] pb-4">
                  <TrendingUp className="h-6 w-6 text-[#ffd700]" />
                  <div>
                    <h2 className="text-lg font-bold text-white">بخش دوم: سابقه و تجربه فعالیت در بازارهای مالی</h2>
                    <p className="text-xs text-gray-400">شناخت نقطه شروع شما به مربی در تنظیم گام به گام مأموریت‌های ترید کمک شایانی می‌کند.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">از چه زمانی وارد بازارهای مالی شدی؟</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {['تازه وارد (بدون سابقه)', 'کمتر از ۶ ماه', '۶ ماه تا ۲ سال', 'بیش از ۲ سال'].map(d => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setTradingExp({...tradingExp, duration: d})}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                            tradingExp.duration === d 
                              ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-300 block">آیا قبلاً معامله واقعی با سرمایه زنده انجام داده‌ای؟</label>
                      <div className="grid grid-cols-2 gap-3">
                        {['بله', 'خیر'].map(ans => (
                          <button
                            key={ans}
                            type="button"
                            onClick={() => setTradingExp({...tradingExp, hasRealTrade: ans})}
                            className={`py-2.5 px-4 rounded-xl text-xs font-bold border transition-all ${
                              tradingExp.hasRealTrade === ans 
                                ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                                : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                            }`}
                          >
                            {ans}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-300 block">تقریباً چند معامله انجام داده‌ای؟</label>
                      <select 
                        value={tradingExp.tradeCount}
                        onChange={e => setTradingExp({...tradingExp, tradeCount: e.target.value})}
                        className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                      >
                        <option value="هیچ معامله‌ای">هیچ معامله‌ای</option>
                        <option value="کمتر از ۱۰ معامله">کمتر از ۱۰ معامله دمو یا واقعی</option>
                        <option value="۱۰ تا ۵۰ معامله">۱۰ تا ۵۰ معامله</option>
                        <option value="۵۰ تا ۲۰۰ معامله">۵۰ تا ۲۰۰ معامله</option>
                        <option value="بیش از ۲۰۰ معامله">بیش از ۲۰۰ معامله حرفه‌ای</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-bold text-gray-300 block">در کدام بازارها فعالیت داشته‌ای؟ (انتخاب یک یا چند مورد):</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {availableMarkets.map(m => {
                        const isSelected = tradingExp.markets.includes(m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleMarketToggle(m.id)}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-right flex items-center justify-between ${
                              isSelected 
                                ? 'bg-yellow-500/10 border-yellow-500 text-yellow-400' 
                                : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white hover:border-gray-700'
                            }`}
                          >
                            <span>{m.label}</span>
                            <div className={`w-4 h-4 rounded flex items-center justify-center border ${isSelected ? 'bg-[#ffd700] border-[#ffd700] text-slate-950' : 'border-gray-600'}`}>
                              {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-300 block">بزرگترین سودی که در یک روز کسب کردی چقدر بوده؟</label>
                      <input 
                        type="text" 
                        placeholder="مانند: ۱ میلیون تومان، ۵۰۰ دلار یا چیزی یادم نیست" 
                        value={tradingExp.biggestGain}
                        onChange={e => setTradingExp({...tradingExp, biggestGain: e.target.value})}
                        className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-300 block">بزرگترین ضرری که در یک روز متحمل شدی؟</label>
                      <input 
                        type="text" 
                        placeholder="مانند: ضرر ۲ میلیون تومانی در آبشده فردایی" 
                        value={tradingExp.biggestLoss}
                        onChange={e => setTradingExp({...tradingExp, biggestLoss: e.target.value})}
                        className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-red-500/5 border border-red-500/20 rounded-xl flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
                      <span className="text-xs font-bold text-white">آیا تاکنون کال مارجین (Call Margin) یا لیکویید شده‌ای؟</span>
                    </div>
                    <div className="flex gap-2">
                      {['بله، متأسفانه', 'خیر، هرگز'].map(ans => (
                        <button
                          key={ans}
                          type="button"
                          onClick={() => setTradingExp({...tradingExp, liquidated: ans === 'بله، متأسفانه' ? 'بله' : 'خیر'})}
                          className={`py-1 px-3 rounded-lg text-xs font-bold border transition-all ${
                            (tradingExp.liquidated === 'بله' && ans === 'بله، متأسفانه') || (tradingExp.liquidated === 'خیر' && ans === 'خیر، هرگز')
                              ? 'bg-red-500/10 border-red-500 text-red-400' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {ans}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: KNOWLEDGE ASSESSMENT (ADAPTIVE QUIZ) */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="flex gap-3 items-center border-b border-[#2a2e39] pb-4">
                  <GraduationCap className="h-6 w-6 text-[#ffd700]" />
                  <div>
                    <h2 className="text-lg font-bold text-white">بخش سوم: کوییز تطبیقی سنجش دانش بازار طلا</h2>
                    <p className="text-xs text-gray-400">سؤالات زیر سطح مفاهیم و محاسبات ریاضی طلا را در ذهن شما عیارسنجی می‌کنند.</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Progress Indicator inside Quiz */}
                  <div className="flex items-center justify-between text-xs text-gray-400 bg-[#131722] p-3 rounded-xl border border-[#2a2e39]">
                    <span>کوییز تطبیقی: سؤال {currentQuizQuestionIdx + 1} از {quizQuestions.length}</span>
                    <span className="bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-2 py-0.5 rounded text-[10px] font-bold">
                      سطح دشواری: {quizQuestions[currentQuizQuestionIdx].difficulty}
                    </span>
                  </div>

                  {/* Question Box */}
                  <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-6 space-y-4 shadow-inner">
                    <h3 className="text-sm font-black text-white leading-relaxed">
                      {quizQuestions[currentQuizQuestionIdx].title}
                    </h3>

                    <div className="grid grid-cols-1 gap-3 pt-2">
                      {quizQuestions[currentQuizQuestionIdx].options.map((option, idx) => {
                        const questionId = quizQuestions[currentQuizQuestionIdx].id;
                        const isSelected = quizAnswers[questionId] === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleQuizAnswer(questionId, option.points, idx)}
                            className={`w-full py-3 px-4 rounded-xl text-xs font-bold text-right border transition-all flex items-center justify-between gap-3 ${
                              isSelected 
                                ? 'bg-yellow-500/10 border-yellow-500 text-yellow-400' 
                                : 'bg-[#181c26] border-[#2a2e39]/60 text-gray-300 hover:bg-[#202533] hover:text-white'
                            }`}
                          >
                            <span>{option.text}</span>
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected ? 'bg-[#ffd700] border-[#ffd700] text-slate-950' : 'border-gray-600'
                            }`}>
                              {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-slate-950" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-4 bg-yellow-500/5 border border-yellow-500/10 rounded-xl">
                    <span className="text-[11px] font-bold text-yellow-400 block mb-1">💡 سیستم ارزیابی هوشمند:</span>
                    <p className="text-[10px] text-gray-400 leading-relaxed">
                      اگر سؤال را درست پاسخ دهید، هوش مصنوعی سوال مرحله بعد را برای سنجش دقیق‌تر مهارت‌های محاسباتی و بنکداری صنف ارتقا خواهد داد.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: TRADING PSYCHOLOGY */}
            {step === 4 && (
              <div className="space-y-6">
                <div className="flex gap-3 items-center border-b border-[#2a2e39] pb-4">
                  <Brain className="h-6 w-6 text-[#ffd700]" />
                  <div>
                    <h2 className="text-lg font-bold text-white">بخش چهارم: واکاوی رفتار روانشناختی و خودکنترلی احساسات</h2>
                    <p className="text-xs text-gray-400">ریشه زیان ۹۰ درصد معامله‌گران طلا عدم تسلط بر هیجان و ترس است. لطفاً صادقانه پاسخ دهید.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 max-h-[350px] overflow-y-auto pr-2">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">۱. وقتی وارد ضرر سنگین میشوی معمولاً چه کار میکنی؟</label>
                    <select 
                      value={psychAnswers.onLoss}
                      onChange={e => setPsychAnswers({...psychAnswers, onLoss: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                    >
                      <option value="خروج سریع با پذیرش اشتباه">خروج سریع با پذیرش اشتباه بر اساس حد ضرر قبلی</option>
                      <option value="صبر کردن بدون حد ضرر به امید برگشت قیمت">صبر کردن بدون حد ضرر به امید بازگشت فرمولی قیمت بازار</option>
                      <option value="افزودن پوزیشن جدید برای میانگین کم کردن (مارتینگل)">افزودن پوزیشن جدید با حجم بالاتر برای میانگین کم کردن (مارتینگل)</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">۲. وقتی چند معامله متوالی پشت سر هم با سودهای رویایی میبندی؟</label>
                    <select 
                      value={psychAnswers.afterWin}
                      onChange={e => setPsychAnswers({...psychAnswers, afterWin: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                    >
                      <option value="حفظ انضباط و متوقف کردن ترید روزانه">حفظ انضباط کامل، سودها را تثبیت کرده و ترید را برای امروز متوقف می‌کنم</option>
                      <option value="احساس غرور و طمع برای باز کردن پوزیشن بزرگتر">احساس غرور شدید کرده و برای سود کلان‌تر حجم را چند برابر می‌کنم</option>
                      <option value="ترس مفرط از دست رفتن سود و دست کشیدن کامل از بازار">ترس شدیدی از ضرر مجدد پیدا می‌کنم و از صعودهای بعدی جا می‌مانم</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">۳. آیا معمولاً حد ضرر (Stop Loss) خود را در ضرر جابجا میکنی؟</label>
                    <select 
                      value={psychAnswers.moveStopLoss}
                      onChange={e => setPsychAnswers({...psychAnswers, moveStopLoss: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                    >
                      <option value="خیر، به تصمیم اولیه خود احترام میگذارم">خیر، هرگز حد ضرر اولیه را جابه‌جا یا غیرفعال نمی‌کنم</option>
                      <option value="گاهی اوقات بله، استاپ را برای زمان بیشتر جابهجا میکنم">گاهی اوقات بله، به امید برگشت قیمت آن را عقب‌تر می‌برم</option>
                      <option value="اصلاً حد ضرر تعیین نمیکنم">اصلاً حد ضرر در تعهدات معاملاتی خود قرار نمی‌دهم</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">۴. آیا تاکنون گرفتار «معاملات انتقامی» (Revenge Trading) شده‌ای؟</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['بله، بارها تلاش کردهام ضرر قبلی را فوراً جبران کنم', 'خیر، بعد از ضرر استراحت میکنم'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setPsychAnswers({...psychAnswers, revengeTrade: opt})}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-right ${
                            psychAnswers.revengeTrade === opt 
                              ? 'bg-red-500/10 border-red-500 text-red-400' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">۵. آیا از ترس سوزاندن سود، پوزیشن‌ها را زودتر از تارگت تعیین‌شده می‌بندی؟</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['بله، از ترس اینکه سودم بسوزد، خیلی زود معامله را میبندم', 'خیر، صبر میکنم تا قیمت به تارگت برسد'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setPsychAnswers({...psychAnswers, fearEarlyExit: opt})}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-right ${
                            psychAnswers.fearEarlyExit === opt 
                              ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: GOALS */}
            {step === 5 && (
              <div className="space-y-6">
                <div className="flex gap-3 items-center border-b border-[#2a2e39] pb-4">
                  <Target className="h-6 w-6 text-[#ffd700]" />
                  <div>
                    <h2 className="text-lg font-bold text-white">بخش پنجم: اهداف مالی و برنامه‌ریزی آینده تریدر</h2>
                    <p className="text-xs text-gray-400">میزان زمان اختصاصی و انگیزه شما به مربی اجازه می‌دهد که نقشه راه ۱ ساله شما را کالیبره کند.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">هدف اصلی تو از یادگیری ترید چیست؟</label>
                    <select 
                      value={goals.mainGoal}
                      onChange={e => setGoals({...goals, mainGoal: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                    >
                      <option value="کسب درآمد دلاری غیرفعال و یادگیری ترید سنتی">کسب درآمد ریالی پایدار در کنار شغل اول</option>
                      <option value="تبدیل شدن به یک معاملهگر تماموقت صنف">تبدیل شدن به یک بنکدار یا معامله‌گر تمام‌وقت بازار طلا</option>
                      <option value="جلوگیری از ضرر و حفظ ارزش ریال">جلوگیری از بیعانه سوختگی و حفظ ارزش دارایی شخصی در برابر تورم</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">در یک سال آینده دوست داری به چه سطحی برسی؟</label>
                    <select 
                      value={goals.targetOneYear}
                      onChange={e => setGoals({...goals, targetOneYear: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                    >
                      <option value="مقدماتی (آشنا با بازار)">مقدماتی (مسلط به اصطلاحات بازار طلا و آبشده)</option>
                      <option value="تحلیلگر مستقل (توانایی ترید بدون وابستگی)">تحلیلگر مستقل (توانایی تحلیل و پیش‌بینی روندهای مظنه)</option>
                      <option value="معاملهگر حرفهای سودآور مستمر">معامله‌گر حرفه‌ای سودآور با استراتژی شخصی پایدار</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">روزانه چقدر زمان میتوانی برای آموزش و تمرین اختصاص بدهی؟</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['کمتر از ۳۰ دقیقه', '۳۰ تا ۶۰ دقیقه', '۱ تا ۲ ساعت'].map(t => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setGoals({...goals, dailyStudyTime: t + ' در روز'})}
                          className={`py-2 px-1 rounded-lg text-xs font-bold border transition-all text-center ${
                            goals.dailyStudyTime.includes(t) 
                              ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">در هفته چند روز مایل به تمرین در شبیه‌ساز هستی؟</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['۲ روز در هفته', '۴ روز در هفته', 'هر روز (۷ روز)'].map(d => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setGoals({...goals, weeklyPracticeDays: d})}
                          className={`py-2 px-1 rounded-lg text-xs font-bold border transition-all text-center ${
                            goals.weeklyPracticeDays === d 
                              ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-xs font-bold text-gray-300 block">چه چیزی بیشتر از همه باعث شده امروز در Goldemy ثبت‌نام کنی؟</label>
                    <textarea 
                      rows={2}
                      placeholder="توضیح دهید... (مثال: می‌خواهم بدون ضرر مالی ابتدا فرمول‌ها و روانشناسی ترید تعهدی آبشده را تمرین کنم)"
                      value={goals.whyRegistered}
                      onChange={e => setGoals({...goals, whyRegistered: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 6: LEARNING STYLE */}
            {step === 6 && (
              <div className="space-y-6">
                <div className="flex gap-3 items-center border-b border-[#2a2e39] pb-4">
                  <Sparkles className="h-6 w-6 text-[#ffd700]" />
                  <div>
                    <h2 className="text-lg font-bold text-white">بخش ششم: شخصی‌سازی سبک یادگیری و مأموریت‌ها</h2>
                    <p className="text-xs text-gray-400">آخرین مرحله قبل از پردازش نهایی نتایج و عیارسنجی مربی هوش مصنوعی.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">ویدئوهای تعاملی را بیشتر دوست داری یا متون تحلیلی؟</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['ویدئوهای آموزشی کوتاه', 'ترکیبی (ویدئو و متن)'].map(style => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => setLearningStyle({...learningStyle, videoOrText: style})}
                          className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all text-right ${
                            learningStyle.videoOrText.includes(style.slice(0, 5)) 
                              ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 block">کدام مدل تمرین را ترجیح میدهی؟</label>
                    <select 
                      value={learningStyle.practiceOrRead}
                      onChange={e => setLearningStyle({...learningStyle, practiceOrRead: e.target.value})}
                      className="w-full bg-[#131722] border border-[#2a2e39] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#ffd700]"
                    >
                      <option value="تمرین عملی در شبیه‌ساز با راهنمایی مربی دلسوز">شبیه‌سازی واقعی و مأموریت‌محور با مربی دلسوز</option>
                      <option value="مطالعه کتبی و سپس حل تست‌های دوره">مطالعه متنی عمیق و سپس آزمون‌های جامع تستی</option>
                    </select>
                  </div>

                  <div className="bg-[#131722] border border-[#2a2e39] p-4 rounded-xl flex items-center justify-between gap-4 md:col-span-2">
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-white block">مأموریت‌های روزانه مربی حاج مرتضی فعال شود؟</span>
                      <p className="text-[10px] text-gray-400">سیستم‌عامل روزانه سناریوها، کوئیزها و چالش‌هایی برای شما صادر خواهد کرد.</p>
                    </div>
                    <div className="flex gap-2">
                      {['بله، حتماً', 'خیر، مایل نیستم'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setLearningStyle({...learningStyle, aiDailyMission: opt === 'بله، حتماً' ? 'بله' : 'خیر'})}
                          className={`py-1.5 px-3 rounded-lg text-xs font-bold border transition-all ${
                            (learningStyle.aiDailyMission === 'بله' && opt === 'بله، حتماً') || (learningStyle.aiDailyMission === 'خیر' && opt === 'خیر، مایل نیستم')
                              ? 'bg-[#ffd700]/10 border-[#ffd700] text-[#ffd700]' 
                              : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl text-xs text-emerald-300 leading-relaxed flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <span>بسیار عالی! تمام اطلاعات ذخیره شد. حالا دکمه پردازش را بفشارید تا هوش مصنوعی مربی بلافاصله DNA معاملاتی شما و اشتراک بهینه شما را تحلیل و صادر نماید.</span>
                </div>
              </div>
            )}

            {/* STEP 7: AI PROCESSING LOADER */}
            {step === 7 && isAnalyzing && (
              <div className="flex flex-col items-center justify-center text-center space-y-8 py-16">
                <div className="relative">
                  <div className="w-24 h-24 rounded-2xl border-2 border-yellow-500/20 animate-spin flex items-center justify-center">
                    <div className="w-16 h-16 rounded-xl border-t-2 border-r-2 border-[#ffd700]" />
                  </div>
                  <Sparkles className="h-8 w-8 text-[#ffd700] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">در حال واکاوی الگوهای رفتاری شما توسط مربی هوشمند...</h3>
                  <p className="text-xs text-gray-400 max-w-sm">
                    سنجش میزان تاب‌آوری در زیان، بررسی سطح محاسبات طلای آب‌شده و کالیبره‌سازی نقشه راه ۱ ساله صنف.
                  </p>
                </div>

                <div className="w-full max-w-md bg-[#131722] rounded-full h-2.5 overflow-hidden border border-[#2a2e39]">
                  <div 
                    className="bg-gradient-to-r from-yellow-500 to-amber-600 h-full transition-all duration-100"
                    style={{ width: `${analysisProgress}%` }}
                  />
                </div>
                <span className="text-xs font-mono font-bold text-[#ffd700]">{analysisProgress}%</span>
              </div>
            )}

            {/* STEP 8: THE PREMIUM AI REPORT */}
            {step === 7 && !isAnalyzing && analysisReport && (
              <div className="space-y-8">
                
                {/* 1. REPORT HERO BANNER */}
                <div className="bg-gradient-to-r from-yellow-500/10 via-amber-500/5 to-transparent border border-yellow-500/30 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl relative overflow-hidden">
                  <div className="space-y-2 text-right">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#ffd700] text-slate-950 rounded-full text-[10px] font-black">
                      <Sparkles className="h-3 w-3" />
                      <span>خروجی هوش مصنوعی مربی</span>
                    </div>
                    <h2 className="text-xl md:text-2xl font-black text-white">نتایج ارزیابی و سطح معاملاتی شما</h2>
                    <p className="text-xs text-gray-300">
                      بر اساس تحلیل پاسخ‌های شما، سطح مهارتی شما <span className="text-yellow-400 font-bold">{analysisReport.tradingLevel}</span> ارزیابی شد.
                    </p>
                  </div>
                  <div className="bg-slate-950/60 border border-yellow-500/20 px-6 py-4 rounded-xl text-center space-y-1">
                    <span className="text-[10px] text-gray-400 block">شانس موفقیت در بازار زنده طلا</span>
                    <span className="text-3xl font-black text-[#ffd700] tracking-tight">{analysisReport.successProbability}%</span>
                    <span className="text-[9px] text-gray-500 block">بدون مربیگری و ژورنال هوشمند</span>
                  </div>
                </div>

                {/* 2. BAR CHARTS & SCORE METERS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Left Side: Score progress bars */}
                  <div className="bg-[#131722] border border-[#2a2e39] rounded-xl p-5 space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-3 border-b border-[#2a2e39]">
                      <Activity className="h-4 w-4 text-purple-400" />
                      <span>ارکان هوش معاملاتی (Trading Intelligence)</span>
                    </h3>

                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between items-center text-xs mb-1">
                          <span className="text-gray-300">پایه دانش محاسباتی و بنکداری طلا:</span>
                          <span className="font-bold text-[#ffd700]">{analysisReport.knowledgeScore}٪</span>
                        </div>
                        <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-[#2a2e39]">
                          <div className="h-full bg-yellow-500" style={{ width: `${analysisReport.knowledgeScore}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center text-xs mb-1">
                          <span className="text-gray-300">شاخص خودکنترلی احساسات:</span>
                          <span className="font-bold text-purple-400">{analysisReport.psychologyScore}٪</span>
                        </div>
                        <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-[#2a2e39]">
                          <div className="h-full bg-purple-500" style={{ width: `${analysisReport.psychologyScore}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center text-xs mb-1">
                          <span className="text-gray-300">شاخص پایبندی به انضباط و برنامه:</span>
                          <span className="font-bold text-emerald-400">{analysisReport.disciplineScore}٪</span>
                        </div>
                        <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-[#2a2e39]">
                          <div className="h-full bg-emerald-500" style={{ width: `${analysisReport.disciplineScore}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center text-xs mb-1">
                          <span className="text-gray-300">پذیرش منطقی حد ضرر و ریسک‌سنجی:</span>
                          <span className="font-bold text-blue-400">{analysisReport.riskScore}٪</span>
                        </div>
                        <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-[#2a2e39]">
                          <div className="h-full bg-blue-500" style={{ width: `${analysisReport.riskScore}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Habits & Predicted Performance */}
                  <div className="bg-[#131722] border border-[#2a2e39] rounded-xl p-5 space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-3 border-b border-[#2a2e39]">
                      <Brain className="h-4 w-4 text-pink-400" />
                      <span>تحلیل رفتاری و عادت‌های بازدارنده</span>
                    </h3>

                    <div className="space-y-2.5 text-xs text-right leading-relaxed">
                      <div className="flex justify-between border-b border-[#2a2e39]/50 pb-1.5">
                        <span className="text-gray-400">بزرگترین عادت منفی:</span>
                        <span className="text-red-400 font-bold">{analysisReport.biggestHabit}</span>
                      </div>
                      <div className="flex justify-between border-b border-[#2a2e39]/50 pb-1.5">
                        <span className="text-gray-400">بزرگترین عامل ریسک سبد:</span>
                        <span className="text-red-400 font-bold">{analysisReport.biggestRisk}</span>
                      </div>
                      <div className="flex justify-between border-b border-[#2a2e39]/50 pb-1.5">
                        <span className="text-gray-400">پیش‌بینی سرعت یادگیری فردی:</span>
                        <span className="text-[#ffd700] font-bold">{analysisReport.learningSpeedPrediction}</span>
                      </div>
                      <div className="flex justify-between pb-1.5">
                        <span className="text-gray-400">مطالعه پیشنهادی مربی:</span>
                        <span className="text-emerald-400 font-bold">{analysisReport.suggestedDailyStudyTime}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-[#181c26] rounded-xl border border-[#2a2e39]/80 text-[11px] leading-relaxed">
                      <span className="text-amber-400 font-bold block mb-1">📌 توصیه‌ی دلسوزانه پیرِ بازار:</span>
                      <p className="text-gray-300">
                        «بزرگترین اشتباه تو بازار طلا طمع کردن برای جبران یکجا ضررهاست. حد سودت رو حفظ کن و بدون داشتن حد ضرر دقیق هرگز وارد معامله فردایی نشو!»
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. STRONG & WEAK POINTS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-5 space-y-3">
                    <h4 className="text-xs font-black text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      نقاط قوت برجسته معاملاتی شما
                    </h4>
                    <ul className="space-y-1.5 text-xs text-gray-300 pr-2">
                      {analysisReport.strongPoints.map((pt: string, idx: number) => (
                        <li key={idx} className="list-disc leading-relaxed">{pt}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-5 space-y-3">
                    <h4 className="text-xs font-black text-red-400 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4" />
                      نقاط ضعف و چالش‌های کلیدی
                    </h4>
                    <ul className="space-y-1.5 text-xs text-gray-300 pr-2">
                      {analysisReport.weakPoints.map((pt: string, idx: number) => (
                        <li key={idx} className="list-disc leading-relaxed">{pt}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 4. PERMANENT TRADING DNA */}
                <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-3 border-b border-[#2a2e39]">
                    <Sparkles className="h-4 w-4 text-[#ffd700]" />
                    <span>شناسنامه ژنتیک معاملاتی شما (Trading DNA Profile)</span>
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {Object.entries(analysisReport.tradingDNA).map(([key, val]: any) => (
                      <div key={key} className="bg-[#181c26] p-3.5 rounded-xl border border-[#2a2e39]/50 space-y-1.5">
                        <span className="text-[10px] text-gray-400 block">
                          {key === 'experienceLevel' && 'سطح تجربه'}
                          {key === 'learningStyle' && 'سبک بهینه یادگیری'}
                          {key === 'psychologicalType' && 'تیپ روانشناختی'}
                          {key === 'riskPersonality' && 'شخصیت ریسک‌پذیری'}
                          {key === 'disciplineLevel' && 'شاخص انضباط شخصی'}
                          {key === 'emotionalControl' && 'مهار عواطف و هیجان'}
                          {key === 'confidenceLevel' && 'سطح اعتمادبه‌نفس'}
                          {key === 'decisionSpeed' && 'سرعت پردازش و تصمیم'}
                          {key === 'tradingPersonality' && 'گرایش معاملاتی طلا'}
                        </span>
                        <span className="text-xs font-bold text-white block">
                          {val}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5. ROADMAP GRAPHICAL VISUALIZER */}
                <div className="bg-[#131722] border border-yellow-500/20 rounded-2xl p-6 space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 left-0 bg-yellow-500/10 border-b border-r border-yellow-500/20 px-3 py-1 text-[9px] font-bold text-[#ffd700] rounded-br-xl">
                    نقشه یادگیری ۱ ساله شخصی‌سازی شده شما
                  </div>

                  <h3 className="text-sm font-bold text-white flex items-center gap-2 pt-2 pb-2 border-b border-[#2a2e39]">
                    <Calendar className="h-4 w-4 text-yellow-500" />
                    <span>مراحل ده گانه رشد معامله‌گر در پلتفرم Goldemy</span>
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                    {[
                      { lv: 1, label: 'مقدمات بازار طلا', done: true },
                      { lv: 2, label: 'مدیریت علمی ریسک', done: true },
                      { lv: 3, label: 'فرمول‌های صنف طلا', done: false },
                      { lv: 4, label: 'پرایس اکشن پیشرفته', done: false },
                      { lv: 5, label: 'روانشناسی حاج مرتضی', done: false },
                      { lv: 6, label: 'شبیه‌سازی ژورنال‌نویسی', done: false },
                      { lv: 7, label: 'تعهدات خرید و فروش دمو', done: false },
                      { lv: 8, label: 'تست تحت استرس بالا', done: false },
                      { lv: 9, label: 'طراحی استراتژی طلاچی', done: false },
                      { lv: 10, label: 'آماده ورود به بازار واقعی', done: false },
                    ].map((stepItem) => (
                      <div 
                        key={stepItem.lv} 
                        className={`p-3 rounded-xl border flex flex-col justify-between h-24 relative transition-all ${
                          stepItem.lv === 1 
                            ? 'bg-yellow-500/10 border-yellow-500/40 text-[#ffd700] shadow-[0_0_10px_rgba(255,215,0,0.1)]' 
                            : stepItem.done 
                            ? 'bg-emerald-500/5 border-emerald-500/20 text-[#10b981]' 
                            : 'bg-[#181c26]/60 border-[#2a2e39]/50 text-gray-500'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-sans font-black">LV {stepItem.lv}</span>
                          {stepItem.lv === 1 ? (
                            <Sparkles className="h-3 w-3 text-yellow-400 animate-pulse" />
                          ) : stepItem.done ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Lock className="h-3 w-3 text-gray-600" />
                          )}
                        </div>
                        <span className="text-[11px] font-black leading-tight block">
                          {stepItem.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 6. CHOOSE THE SUBSCRIPTION PLAN */}
                <div className="bg-[#131722] border border-[#2a2e39] rounded-2xl p-6 space-y-6">
                  <div className="text-center space-y-2 pb-4 border-b border-[#2a2e39]">
                    <span className="text-xs font-black text-yellow-500 uppercase tracking-widest block">اشتراک‌های تخصصی پلتفرم Goldemy</span>
                    <h3 className="text-lg font-extrabold text-white">انتخاب طرح توسعه معامله‌گری و دسترسی به آکادمی</h3>
                    <p className="text-xs text-gray-400">یک طرح متناسب با سطح و پشتکار خود جهت آغاز فرآیند یادگیری و تست هوشمند برگزینید.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {subscriptionPlans.map((plan) => {
                      const isSelected = selectedPlan === plan.id;
                      return (
                        <div 
                          key={plan.id}
                          onClick={() => setSelectedPlan(plan.id)}
                          className={`rounded-xl p-5 border cursor-pointer transition-all flex flex-col justify-between relative ${plan.glowClass} ${
                            isSelected 
                              ? 'bg-[#1e222d] border-yellow-500 scale-102 ring-1 ring-yellow-500' 
                              : 'bg-[#181c26] border-[#2a2e39]/60 opacity-80 hover:opacity-100 hover:border-gray-700'
                          }`}
                        >
                          {plan.isPopular && (
                            <div className="absolute -top-3 right-4 bg-yellow-500 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full shadow-md">
                              محبوب‌ترین طرح مربی
                            </div>
                          )}

                          <div className="space-y-3">
                            <h4 className="text-xs font-black text-white">{plan.name}</h4>
                            <div className="text-base font-bold text-yellow-400 font-sans">{plan.price}</div>
                            <p className="text-[10px] text-gray-400 leading-relaxed">{plan.desc}</p>
                            
                            <div className="h-px bg-[#2a2e39]/50 my-2" />

                            <ul className="space-y-1.5">
                              {plan.features.map((feat, fIdx) => (
                                <li key={fIdx} className="text-[9px] text-gray-300 flex items-start gap-1.5">
                                  <Check className="h-3 w-3 text-yellow-500 shrink-0 mt-0.5" />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <button
                            type="button"
                            className={`w-full mt-6 py-1.5 px-3 rounded-lg text-xs font-bold transition-all ${
                              isSelected 
                                ? 'bg-yellow-500 text-slate-950 shadow-md shadow-yellow-500/10' 
                                : 'bg-[#131722] border border-[#2a2e39] text-gray-400'
                            }`}
                          >
                            {isSelected ? 'طرح انتخاب شد' : 'انتخاب طرح'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 7. COMPLETE & ENTER BUTTON */}
                <div className="flex justify-center pt-4">
                  <button
                    onClick={handleConfirmOnboarding}
                    className="bg-gradient-to-r from-yellow-500 via-amber-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-slate-950 font-black px-12 py-4 rounded-xl text-sm transition-all duration-300 flex items-center gap-2 shadow-lg shadow-yellow-500/20 group hover:scale-102"
                  >
                    <span>ایجاد پرونده آموزشی و ورود به سیستم‌عامل Goldemy</span>
                    <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                  </button>
                </div>

              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* FOOTER BUTTONS (Only steps 1 to 6) */}
        {step <= 6 && (
          <div className="border-t border-[#2a2e39] pt-6 mt-8 flex justify-between items-center">
            <button
              type="button"
              onClick={prevStep}
              className={`py-2 px-5 rounded-xl text-xs font-black border flex items-center gap-2 transition-all ${
                step === 1 
                  ? 'opacity-0 pointer-events-none' 
                  : 'bg-[#131722] border-[#2a2e39] text-gray-400 hover:text-white'
              }`}
            >
              <ArrowRight className="h-4 w-4" />
              <span>مرحله قبلی</span>
            </button>

            <span className="text-xs text-gray-500 font-mono">
              گام {step} از ۶
            </span>

            <button
              type="button"
              onClick={nextStep}
              className="bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-slate-950 font-black py-2.5 px-6 rounded-xl text-xs flex items-center gap-2 transition-all shadow-lg shadow-yellow-500/10"
            >
              <span>{step === 6 ? 'پردازش نتایج و واکاوی AI' : 'مرحله بعدی'}</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
