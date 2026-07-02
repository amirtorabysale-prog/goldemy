import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  TrendingUp, 
  CheckCircle2, 
  AlertCircle, 
  Award, 
  Lock, 
  RefreshCw, 
  BookOpen, 
  Sparkles, 
  HelpCircle, 
  ChevronRight, 
  ChevronLeft, 
  User, 
  Volume2, 
  Upload, 
  Check, 
  X,
  PlusCircle,
  Eye,
  Settings,
  LineChart
} from 'lucide-react';
import LearningPathMap from './academy/LearningPathMap';

interface InteractiveAcademyProps {
  xpPoints: number;
  setXpPoints: React.Dispatch<React.SetStateAction<number>>;
  onQuizComplete: (courseId: string) => void;
  userPhone: string;
  userEmail: string;
}

interface DialogLine {
  speaker: 'tutor' | 'student';
  text: string;
  role: string;
  avatarColor: string;
}

const DIALOG_SCRIPT: DialogLine[] = [
  {
    speaker: 'tutor',
    text: 'خب جونیور جان، امروز می‌خوایم مهم‌ترین سلاح تریدرهای سبزه میدون یعنی خط روند صعودی و اندیکاتور میانگین متحرک رو یاد بگیریم. خط روند یه چیز الکی نیست که از هرجا دلت خواست بکشی. باید حداقل دو تا کف حمایتی معتبر رو به هم وصل کنه.',
    role: 'استاد طلاچی (صنف طلا)',
    avatarColor: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
  },
  {
    speaker: 'student',
    text: 'استاد، ولی بعضیا توی کانال‌های تلگرام میگن باید حتماً از رو شدو (سایه کندل) بکشیم، بعضیا هم میگن از روی بدنه بسته شدن کندل! بالاخره کدومش درسته؟ آخرش گیج شدیم!',
    role: 'کاربر طلاچی (دانشجو)',
    avatarColor: 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white'
  },
  {
    speaker: 'tutor',
    text: 'باریکلا! سوال خیلی طلایی پرسیدی پسر جون. در بازارهای پرنوسان و اهرم‌داری مثل مظنه طلای آبشده تهران، همواره مماس کردن با شدوها به ما مرز نهایی حد ضرر و بیعانه رو میده تا بی‌جهت با نوسانات هیجانی کال مارجین نشیم. حالا نگاهی به نمودار آموزشی ما بنداز...',
    role: 'استاد طلاچی (صنف طلا)',
    avatarColor: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
  },
  {
    speaker: 'student',
    text: 'آها، پس شدوها مثل ضربه‌گیرهای هیجانی بازارن. یعنی اونا نقدینگی رو جذب می‌کنن و روند واقعی رو نشون میدن؟',
    role: 'کاربر طلاچی (دانشجو)',
    avatarColor: 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white'
  },
  {
    speaker: 'tutor',
    text: 'کاملاً درسته! حالا مبحث دوم: اندیکاتور میانگین متحرک طلایی (EMA 20). این میانگین متحرک مثل یه خط داینامیک صعودی عمل می‌کنه. قیمت طلا وقتی بهش برخورد می‌کنه، مثل توپ تنیس کمانه می‌کنه به سمت بالا. اگر این خط شکسته بشه، یعنی خالی کردن بزرگ صنف شروع شده!',
    role: 'استاد طلاچی (صنف طلا)',
    avatarColor: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
  },
  {
    speaker: 'student',
    text: 'استاد، نوسان‌گیرای کاغذی می‌گفتن میانگین متحرک تو تایم‌فریم‌های کوتاه‌مدت جواب نمیده و همه‌اش سیگنال خطاست!',
    role: 'کاربر طلاچی (دانشجو)',
    avatarColor: 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white'
  },
  {
    speaker: 'tutor',
    text: 'اونا نوسان‌گیر نیستن، خواب‌نما شدن! میانگین متحرک نمایی (EMA) در تایم‌فریم‌های ۴ ساعته برای آبشده طلا معجزه می‌کنه چون دقیقا زنگ اتمام تایم کاری حجره‌ها و موازنه دفتر بنکدارا رو در بر می‌گیره. حالا وقتشه بری سراغ کوییز عملی هوش مصنوعی طلاچی تا ببینم چقدر فهمیدی!',
    role: 'استاد طلاچی (صنف طلا)',
    avatarColor: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950'
  },
  {
    speaker: 'student',
    text: 'عالیه استاد! بریم برای کوییز. مطمئنم این دفعه حباب بازار رو بدون خطا می‌سنجم و تو آزمون نمره کامل می‌گیرم.',
    role: 'کاربر طلاچی (دانشجو)',
    avatarColor: 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white'
  }
];

// Candlestick data structure for the interactive quiz
interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  isFuture?: boolean;
}

const STAGE_1_CANDLES: Candle[] = [
  { time: '۱۰:۰۰', open: 2800, high: 2830, low: 2790, close: 2820 },
  { time: '۱۱:۰۰', open: 2820, high: 2850, low: 2810, close: 2840 }, // Low 2810 is a key swing point
  { time: '۱۲:۰۰', open: 2840, high: 2835, low: 2800, close: 2810 },
  { time: '۱۳:۰۰', open: 2810, high: 2870, low: 2810, close: 2860 },
  { time: '۱۴:۰۰', open: 2860, high: 2890, low: 2850, close: 2880 }, // Low 2850 is the next key swing point
  { time: '۱۵:۰۰', open: 2880, high: 2875, low: 2830, close: 2840 },
  // Future candles (hidden first, revealed on success)
  { time: '۱۶:۰۰', open: 2840, high: 2950, low: 2840, close: 2930, isFuture: true },
  { time: '۱۷:۰۰', open: 2930, high: 3020, low: 2910, close: 2990, isFuture: true },
  { time: '۱۸:۰۰', open: 2990, high: 3080, low: 2980, close: 3050, isFuture: true }
];

const STAGE_2_CANDLES: Candle[] = [
  { time: 'روز ۱', open: 2700, high: 2750, low: 2680, close: 2730 },
  { time: 'روز ۲', open: 2730, high: 2800, low: 2720, close: 2780 },
  { time: 'روز ۳', open: 2780, high: 2760, low: 2700, close: 2710 }, // Touch MA support 2710
  { time: 'روز ۴', open: 2710, high: 2840, low: 2710, close: 2820 },
  { time: 'روز ۵', open: 2820, high: 2900, low: 2810, close: 2850 }, // Touch MA support 2810
  { time: 'روز ۶', open: 2850, high: 2830, low: 2780, close: 2795 },
  // Future
  { time: 'روز ۷', open: 2795, high: 2960, low: 2790, close: 2940, isFuture: true },
  { time: 'روز ۸', open: 2940, high: 3050, low: 2930, close: 3010, isFuture: true }
];

const STAGE_3_CANDLES: Candle[] = [
  { time: '۴س پیش', open: 2900, high: 2950, low: 2880, close: 2940 },
  { time: '۳س پیش', open: 2940, high: 3010, low: 2930, close: 2980 },
  { time: '۲س پیش', open: 2980, high: 3180, low: 2970, close: 3120 }, // Extreme spike out of channel (Bubble!)
  { time: '۱س پیش', open: 3120, high: 3220, low: 3100, close: 3150 }, // Consolidation on air
  // Future collapse
  { time: 'الان', open: 3150, high: 3160, low: 2850, close: 2890, isFuture: true },
  { time: '۱س بعد', open: 2890, high: 2920, low: 2780, close: 2820, isFuture: true }
];

export default function InteractiveAcademyComponent({ 
  xpPoints, 
  setXpPoints, 
  onQuizComplete,
  userPhone,
  userEmail
}: InteractiveAcademyProps) {
  
  const [activeSubView, setActiveSubView] = useState<'map' | 'lecture' | 'quiz'>('map');
  
  // Lecture Tab state
  const [currentDialogueIdx, setCurrentDialogueIdx] = useState(0);
  const [chartTimeframe, setChartTimeframe] = useState<'1H' | '4H' | '1D'>('4H');
  const [simulatedVideoPlaying, setSimulatedVideoPlaying] = useState(false);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Quiz Tab state
  const [quizStage, setQuizStage] = useState(0); // 0, 1, 2
  const [failedAttempts, setFailedAttempts] = useState<Record<number, number>>({ 0: 0, 1: 0, 2: 0 });
  const [stagePassed, setStagePassed] = useState<Record<number, boolean>>({ 0: false, 1: false, 2: false });
  const [drawingPoints, setDrawingPoints] = useState<{ x: number, y: number }[]>([]);
  const [isDrawingActive, setIsDrawingActive] = useState(false);
  const [selectedMAPeriod, setSelectedMAPeriod] = useState<number | null>(null); // Stage 2
  const [selectedTradeAction, setSelectedTradeAction] = useState<'BUY' | 'SELL' | null>(null); // Stage 3
  const [revealFuture, setRevealFuture] = useState(false);
  const [showHelperLine, setShowHelperLine] = useState(false);
  const [quizResultMsg, setQuizResultMsg] = useState<{ status: 'success' | 'error' | null, text: string }>({ status: null, text: '' });

  // Custom Video File Upload handler
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setUploadedVideoUrl(url);
      setSimulatedVideoPlaying(true);
    }
  };

  // Move forward through dialog script
  const handleNextDialog = () => {
    if (currentDialogueIdx < DIALOG_SCRIPT.length - 1) {
      setCurrentDialogueIdx(prev => prev + 1);
    } else {
      setActiveSubView('quiz');
    }
  };

  const handlePrevDialog = () => {
    if (currentDialogueIdx > 0) {
      setCurrentDialogueIdx(prev => prev - 1);
    }
  };

  // Convert coordinate to candle point
  const handleChartClick = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    if (activeSubView !== 'quiz' || quizStage !== 0 || stagePassed[0]) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (drawingPoints.length < 2) {
      const newPoints = [...drawingPoints, { x, y }];
      setDrawingPoints(newPoints);
      
      // If we now have two points, check if it forms a proper support line
      if (newPoints.length === 2) {
        // Evaluate the drawn trendline
        // Candle index 1 (x ~ 90, y_low ~ 160) and candle 4 (x ~ 230, y_low ~ 130)
        // Check if the slopes or positions match the correct trendline zones
        const p1 = newPoints[0];
        const p2 = newPoints[1];
        
        // Let the user draw, we will check proximity to the actual swing points
        // Ideal points: x1: 90, y1: 155 (Candle 2 low) and x2: 230, y2: 125 (Candle 5 low)
        const d1_to_c2 = Math.hypot(p1.x - 90, p1.y - 155);
        const d2_to_c5 = Math.hypot(p2.x - 230, p2.y - 125);
        const d1_to_c5 = Math.hypot(p1.x - 230, p1.y - 125);
        const d2_to_c2 = Math.hypot(p2.x - 90, p2.y - 155);

        const isCorrectLine = (d1_to_c2 < 25 && d2_to_c5 < 25) || (d1_to_c5 < 25 && d2_to_c2 < 25);

        if (isCorrectLine) {
          handleQuizSuccess('احسنت جوان! خط روند صعودی را دقیقاً از مماس سایه کندل ۲ به کندل ۵ رسم کردی. این بهترین حمایت داینامیک است.');
        } else {
          handleQuizFailure('خط روند اشتباه است! شیب خط یا نقاط مماس منطبق بر کف‌های حمایتی هیجانی نیست. دوباره با دقت رسم کنید.');
        }
      }
    } else {
      // Reset and draw new
      setDrawingPoints([{ x, y }]);
    }
  };

  // Submit answer for Stage 2 (Moving Average Period)
  const handleMASelectionSubmit = (period: number) => {
    setSelectedMAPeriod(period);
    // Period 20 is the correct short-term EMA to kiss the lows perfectly
    if (period === 20) {
      handleQuizSuccess('کاملاً درست است! میانگین متحرک ۲۰ دوره‌ای (EMA 20) به بهترین شکل نقش حمایت داینامیک را در روند صعودی ایفا می‌کند.');
    } else {
      handleQuizFailure('اشتباه است! این دوره تناوب با نوسانات کوتاه‌مدت مظنه طلا مطابقت ندارد و چارت آن را شکسته است.');
    }
  };

  // Submit trade action for Stage 3 (Bubble spike analysis)
  const handleTradeActionSubmit = (action: 'BUY' | 'SELL') => {
    setSelectedTradeAction(action);
    if (action === 'SELL') {
      handleQuizSuccess('تصمیم فوق‌العاده و هوشمندانه‌ای بود! نفوذ شدید قیمت به خارج از کانال حباب نشان‌دهنده اشباع شدید خرید و تشکیل تله نقدینگی بنکداران است. طلا سریعاً سقوط کرد!');
    } else {
      handleQuizFailure('اشتباه فاحش معاملاتی! خرید طلا در سقف کانال حباب (بیش از ۴۰ درصد حباب) یعنی خرید در تله بزرگ بنکداران. حساب دمو شما با زیان سنگینی بسته شد!');
    }
  };

  const handleQuizSuccess = (msg: string) => {
    setQuizResultMsg({ status: 'success', text: msg });
    setRevealFuture(true);
    setStagePassed(prev => ({ ...prev, [quizStage]: true }));
    setXpPoints(prev => prev + 250);
  };

  const handleQuizFailure = (msg: string) => {
    const currentFailures = (failedAttempts[quizStage] || 0) + 1;
    setFailedAttempts(prev => ({ ...prev, [quizStage]: currentFailures }));
    
    if (currentFailures >= 2) {
      // Provide visual AI guidance on 2nd failure
      setShowHelperLine(true);
      setQuizResultMsg({ 
        status: 'error', 
        text: `❌ ${msg}\n\n💡 راهنمایی طلایی هوش مصنوعی طلاچی: ${getStageHelperText()}` 
      });
    } else {
      setQuizResultMsg({ 
        status: 'error', 
        text: `❌ ${msg}\n\nتلاش مجدد کنید یا بخش آموزش تعاملی را دوباره مرور کنید.` 
      });
    }
  };

  const getStageHelperText = () => {
    if (quizStage === 0) {
      return 'توجه کنید که حمایت صعودی اصلی از شدوی پایینی کندل دوم آغاز شده و مماس با شدوی پایینی کندل پنجم امتداد می‌یابد. ما راهنمای خط‌چین زرد را روی چارت فعال کردیم تا نقاط را ببینید.';
    }
    if (quizStage === 1) {
      return 'به دنبال میانگینی کوتاه‌مدت‌تر باشید که واکنش‌های لحظه‌ای بهتری به قیمت نشان دهد؛ EMA 20 دقیقاً بر کف‌های روز ۳ و روز ۵ منطبق است.';
    }
    return 'زمانی که حباب طلا به بالای ۴۰٪ نفوذ می‌کند، پتانسیل ریزش ناگهانی به شدت افزایش می‌یابد. فروش تعهدی بهترین پوزیشن است.';
  };

  const handleNextStage = () => {
    setQuizStage(prev => prev + 1);
    // Reset states for next stage
    setDrawingPoints([]);
    setSelectedMAPeriod(null);
    setSelectedTradeAction(null);
    setRevealFuture(false);
    setShowHelperLine(false);
    setQuizResultMsg({ status: null, text: '' });
  };

  const handleResetStage = () => {
    setDrawingPoints([]);
    setSelectedMAPeriod(null);
    setSelectedTradeAction(null);
    setRevealFuture(false);
    setShowHelperLine(false);
    setQuizResultMsg({ status: null, text: '' });
    setFailedAttempts(prev => ({ ...prev, [quizStage]: 0 }));
  };

  // Generate candle rendering elements based on state
  const renderCandlestickChart = (candles: Candle[]) => {
    // Determine bounds
    const maxVal = Math.max(...candles.map(c => c.high)) + 50;
    const minVal = Math.min(...candles.map(c => c.low)) - 50;
    const chartHeight = 220;
    const chartWidth = 420;

    const scaleY = (val: number) => {
      return chartHeight - ((val - minVal) / (maxVal - minVal)) * (chartHeight - 40) - 20;
    };

    return (
      <svg 
        className="w-full h-[220px] bg-[#0c1017] rounded-xl border border-[#2a2e39] cursor-crosshair select-none relative"
        onClick={handleChartClick}
      >
        {/* Draw gridlines */}
        {[0.25, 0.5, 0.75].map((ratio, i) => (
          <line 
            key={i}
            x1="0"
            y1={chartHeight * ratio}
            x2={chartWidth}
            y2={chartHeight * ratio}
            stroke="#1f2635"
            strokeDasharray="4 4"
          />
        ))}

        {/* Render Candles */}
        {candles.map((candle, idx) => {
          // Calculate X position
          const x = 30 + idx * 45;
          const isHidden = candle.isFuture && !revealFuture;
          
          if (isHidden) return null;

          const openY = scaleY(candle.open);
          const closeY = scaleY(candle.close);
          const highY = scaleY(candle.high);
          const lowY = scaleY(candle.low);
          
          const isGreen = candle.close >= candle.open;
          const strokeColor = isGreen ? '#26a69a' : '#ef5350';
          const bodyHeight = Math.max(Math.abs(openY - closeY), 2);
          const bodyY = Math.min(openY, closeY);

          return (
            <g key={idx} className="transition-all duration-300">
              {/* Wick */}
              <line 
                x1={x}
                y1={highY}
                x2={x}
                y2={lowY}
                stroke={strokeColor}
                strokeWidth="1.5"
              />
              {/* Candle Body */}
              <rect 
                x={x - 8}
                y={bodyY}
                width="16"
                height={bodyHeight}
                fill={strokeColor}
                stroke={strokeColor}
                rx="1"
              />

              {/* Time Label */}
              <text 
                x={x}
                y={chartHeight - 6}
                fill="#4f5b73"
                fontSize="8"
                fontWeight="bold"
                textAnchor="middle"
                className="font-mono"
              >
                {candle.time}
              </text>
            </g>
          );
        })}

        {/* STAGE 1: Render Trendline drawn by user */}
        {quizStage === 0 && drawingPoints.map((pt, i) => (
          <circle 
            key={i}
            cx={pt.x}
            cy={pt.y}
            r="4"
            fill="#ffd700"
            className="animate-ping"
          />
        ))}
        {quizStage === 0 && drawingPoints.length === 2 && (
          <line 
            x1={drawingPoints[0].x}
            y1={drawingPoints[0].y}
            x2={drawingPoints[1].x}
            y2={drawingPoints[1].y}
            stroke="#ffd700"
            strokeWidth="2.5"
            strokeDasharray="2"
            className="drop-shadow-[0_0_6px_rgba(255,215,0,0.6)]"
          />
        )}

        {/* STAGE 1: AI SOLUTION HELPER LINE (Dotted line activated on failedAttempts >= 2) */}
        {quizStage === 0 && showHelperLine && (
          <>
            <line 
              x1="90"
              y1="155"
              x2="230"
              y2="125"
              stroke="#ef5350"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />
            <circle cx="90" cy="155" r="5" fill="none" stroke="#ef5350" strokeWidth="2" className="animate-pulse" />
            <circle cx="230" cy="125" r="5" fill="none" stroke="#ef5350" strokeWidth="2" className="animate-pulse" />
            <text x="160" y="115" fill="#ef5350" fontSize="9" textAnchor="middle" className="font-sans font-bold">
              محل رسم صحیح (کف ۲ به کف ۵)
            </text>
          </>
        )}

        {/* STAGE 2: Render EMA curves based on selection */}
        {quizStage === 1 && (selectedMAPeriod !== null || showHelperLine) && (() => {
          // Period chosen: EMA 20 perfectly hugs the lows
          // Let's draw an SVG path that matches the EMA
          const selected = selectedMAPeriod || (showHelperLine ? 20 : null);
          const color = selected === 20 ? '#a855f7' : '#3b82f6';
          const strokeWidth = selected === 20 ? '2' : '1.5';
          const strokeDash = selected === 20 ? '0' : '3 3';
          
          let pointsStr = '';
          if (selected === 20) {
            // EMA 20 path points
            pointsStr = "M 30,170 Q 75,150 120,165 T 210,135 T 300,100";
          } else if (selected === 50) {
            // EMA 50 path points
            pointsStr = "M 30,190 Q 120,180 210,170 T 300,160";
          } else if (selected === 200) {
            // EMA 200 path points
            pointsStr = "M 30,205 L 390,200";
          }

          return (
            <path 
              d={pointsStr}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth}
              strokeDasharray={strokeDash}
              className="drop-shadow-[0_0_4px_rgba(168,85,247,0.4)]"
            />
          );
        })()}

        {/* STAGE 3: Render Channel Bands */}
        {quizStage === 2 && (
          <>
            {/* Top Parallel Channel Line */}
            <line x1="30" y1="120" x2="210" y2="70" stroke="#ffd700" strokeWidth="1" strokeOpacity="0.4" />
            {/* Bottom Parallel Channel Line */}
            <line x1="30" y1="170" x2="210" y2="120" stroke="#ffd700" strokeWidth="1" strokeOpacity="0.4" />
            {/* Extreme breakout highlight */}
            <rect x="110" y="25" width="40" height="75" fill="none" stroke="#ef5350" strokeWidth="1.5" strokeDasharray="3 3" className="animate-pulse" />
            <text x="130" y="15" fill="#ef5350" fontSize="8" fontWeight="bold" textAnchor="middle">
              منطقه اشباع حباب (۴۲٪)
            </text>
          </>
        )}
      </svg>
    );
  };

  const getActiveCandles = () => {
    if (quizStage === 0) return STAGE_1_CANDLES;
    if (quizStage === 1) return STAGE_2_CANDLES;
    return STAGE_3_CANDLES;
  };

  return (
    <div className="space-y-6" dir="rtl">
      
      {/* Subtab Navigation header */}
      <div className="flex border-b border-[#2a2e39] pb-px">
        <button
          onClick={() => setActiveSubView('map')}
          className={`pb-3 px-6 text-xs font-black transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
            activeSubView === 'map'
              ? 'border-amber-500 text-amber-400 font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-300'
          }`}
        >
          <TrendingUp className="h-4.5 w-4.5" />
          <span>مسیر یادگیری تعاملی (نقشه مهارت)</span>
          <span className="bg-amber-500/10 text-[#ffd700] text-[9px] font-black px-1.5 py-0.5 rounded-md border border-amber-500/20">
            جدید
          </span>
        </button>
        <button
          onClick={() => setActiveSubView('lecture')}
          className={`pb-3 px-6 text-xs font-black transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
            activeSubView === 'lecture'
              ? 'border-purple-500 text-purple-400 font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-300'
          }`}
        >
          <BookOpen className="h-4.5 w-4.5" />
          <span>کلاس درس تعاملی (گفتگوی شبیه‌سازی شده)</span>
        </button>
        <button
          onClick={() => setActiveSubView('quiz')}
          className={`pb-3 px-6 text-xs font-black transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
            activeSubView === 'quiz'
              ? 'border-purple-500 text-purple-400 font-bold'
              : 'border-transparent text-gray-500 hover:text-gray-300'
          }`}
        >
          <Sparkles className="h-4.5 w-4.5" />
          <span>کوییز تعاملی هوش مصنوعی روی چارت</span>
          <span className="bg-amber-500/10 text-[#ffd700] text-[9px] font-black px-1.5 py-0.5 rounded-md border border-amber-500/20">
            امتحان زنده
          </span>
        </button>
      </div>

      {activeSubView === 'map' && <LearningPathMap />}

      {activeSubView === 'lecture' && (
        /* LECTURE MODE WITH CONVERSATION PLAYBACK AND CHART SIMULATOR */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Right Column: Simulated Dialogue Player (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#131722] border border-[#2a2e39] p-5 rounded-2xl space-y-4">
              
              <div className="flex justify-between items-center border-b border-[#2a2e39]/60 pb-3">
                <div className="flex items-center gap-2">
                  <User className="h-4.5 w-4.5 text-purple-400" />
                  <span className="text-xs font-black text-white">جلسه صوتی تعاملی: خطوط روند و حباب طلا</span>
                </div>
                <div className="flex items-center gap-1 bg-[#171d2b] border border-[#2a2e39] px-2.5 py-1 rounded-lg">
                  <Volume2 className="h-3.5 w-3.5 text-[#ffd700]" />
                  <span className="text-[10px] text-gray-400 font-mono">گویندگی خودکار شبیه‌ساز</span>
                </div>
              </div>

              {/* Dialogue Transcript Playback Box */}
              <div className="bg-[#0c1017] border border-[#2a2e39] p-4 rounded-xl min-h-[180px] flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-[10px] text-purple-400 font-bold flex items-center gap-1">
                      <span>بخش گفتگوی زنده صنف</span>
                      <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-ping" />
                    </span>
                    <span className="text-[9px] font-mono text-gray-500">
                      خط دیالوگ {formatPersianNumber(currentDialogueIdx + 1)} از {formatPersianNumber(DIALOG_SCRIPT.length)}
                    </span>
                  </div>

                  <div className="flex gap-3 items-start pt-1">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${DIALOG_SCRIPT[currentDialogueIdx].avatarColor}`}>
                      {DIALOG_SCRIPT[currentDialogueIdx].speaker === 'tutor' ? '👨‍🏫' : '👨‍💻'}
                    </div>
                    <div className="space-y-1">
                      <span className="text-[11px] font-black text-gray-300 block">
                        {DIALOG_SCRIPT[currentDialogueIdx].role}
                      </span>
                      <p className="text-xs md:text-sm text-gray-200 leading-relaxed font-semibold">
                        {DIALOG_SCRIPT[currentDialogueIdx].text}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress Controls */}
                <div className="flex justify-between items-center border-t border-white/5 pt-3 mt-4">
                  <button
                    onClick={handlePrevDialog}
                    disabled={currentDialogueIdx === 0}
                    className="px-3 py-1.5 bg-[#171d2b] hover:bg-[#20273a] text-gray-400 hover:text-white border border-[#2a2e39] text-xs font-bold rounded-lg disabled:opacity-30 cursor-pointer transition-all"
                  >
                    ← دیالوگ قبلی
                  </button>
                  
                  <button
                    onClick={handleNextDialog}
                    className="px-4 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-black rounded-lg cursor-pointer transition-all flex items-center gap-1.5"
                  >
                    <span>{currentDialogueIdx === DIALOG_SCRIPT.length - 1 ? 'ورود به کوییز هوشمند' : 'دیالوگ بعدی'}</span>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* VIDEO PLACEHOLDER SECTION (Empty slot requested by user for upload/embed) */}
              <div className="border border-dashed border-[#3b82f6]/30 bg-[#0d1527]/40 p-4 rounded-xl space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <Upload className="h-4 w-4 text-blue-400" />
                    <h5 className="text-xs font-black text-blue-400">جایگاه اختصاصی بارگذاری ویدیو آموزشی (خالی)</h5>
                  </div>
                  <span className="text-[9px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded border border-blue-500/20 font-bold">
                    مخصوص کاربر
                  </span>
                </div>

                <p className="text-[10px] text-gray-400 leading-relaxed">
                  کاربر گرامی، این کادر به عنوان جایگاه بارگذاری فیلم آموزشی استاد و دانشجو تعبیه شده است. شما می‌توانید فایل ویدیوی سفارشی خود را از دکمه زیر آپلود کنید تا در این بخش جایگزین شده و نمایش داده شود.
                </p>

                {uploadedVideoUrl ? (
                  <div className="aspect-video bg-black rounded-lg overflow-hidden border border-[#2a2e39] relative">
                    <video 
                      src={uploadedVideoUrl} 
                      controls 
                      className="w-full h-full object-contain"
                    />
                    <button 
                      onClick={() => setUploadedVideoUrl(null)}
                      className="absolute top-2 right-2 p-1.5 bg-red-500/80 hover:bg-red-600 rounded-full text-white cursor-pointer"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 bg-[#0c1017] rounded-lg border border-[#1e2330] gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-blue-500/5 flex items-center justify-center border border-blue-500/15 text-blue-400">
                      <Upload className="h-5 w-5" />
                    </div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-blue-500 hover:bg-blue-400 text-slate-950 text-[10px] font-black py-1.5 px-3 rounded-lg cursor-pointer transition-all"
                    >
                      انتخاب فایل فیلم ضبط شده (MP4)
                    </button>
                    <input 
                      type="file"
                      ref={fileInputRef}
                      onChange={handleVideoUpload}
                      accept="video/*"
                      className="hidden"
                    />
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Left Column: Interactive Chart Player during lesson (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#131722] border border-[#2a2e39] p-5 rounded-2xl space-y-4">
              
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-black text-white">چارت آموزشی با قابلیت تغییر تایم‌فریم</h4>
                  <div className="flex gap-1.5">
                    {['1H', '4H', '1D'].map((tf) => (
                      <button
                        key={tf}
                        onClick={() => setChartTimeframe(tf as any)}
                        className={`text-[9px] font-bold px-2 py-0.5 rounded cursor-pointer border ${
                          chartTimeframe === tf 
                            ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' 
                            : 'bg-[#171d2b] border-[#2a2e39] text-gray-500 hover:text-gray-400'
                        }`}
                      >
                        {tf === '1H' ? '۱ ساعته' : tf === '4H' ? '۴ ساعته' : 'روزانه'}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[10px] text-gray-400">
                  این چارت نمایشی، واکنش زنده اندیکاتورها را بر اساس بازه‌های زمانی انتخابی شبیه‌سازی می‌کند.
                </p>
              </div>

              {/* Simulated Chart Container */}
              <div className="bg-[#0c1017] rounded-xl border border-[#2a2e39] p-3 space-y-3 relative overflow-hidden">
                <div className="absolute right-2 top-2 bg-purple-500/10 text-purple-400 text-[8px] font-bold px-2 py-0.5 rounded font-mono border border-purple-500/10 z-10">
                  نمای زنده آموزش: طلا ۱۸ عیار
                </div>

                <div className="h-[140px] flex items-end justify-between gap-1 pt-6 px-2">
                  {/* Render simulated bar chart candles for the selected timeframe */}
                  {[
                    { h: 70, l: 30, g: true },
                    { h: 85, l: 40, g: true },
                    { h: 60, l: 20, g: false },
                    { h: 100, l: 50, g: true },
                    { h: 110, l: 60, g: true },
                    { h: 80, l: 45, g: false },
                    { h: 125, l: 70, g: true },
                    { h: 140, l: 90, g: true }
                  ].map((bar, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                      {/* Hover Info */}
                      <span className="absolute bottom-full bg-slate-900 border border-slate-700 text-[7px] text-gray-300 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none">
                        قیمت: ۳,۴۵۰,۰۰۰ تومان
                      </span>
                      {/* Candle line */}
                      <div className="w-1.5 h-full rounded relative" style={{ height: `${bar.h}%` }}>
                        <div 
                          className={`absolute inset-x-0 bottom-0 rounded-sm ${bar.g ? 'bg-emerald-500' : 'bg-red-500'}`}
                          style={{ height: `${bar.h - bar.l}%`, bottom: `${bar.l}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Draw dynamic trendline in educational chart to show user how it works */}
                <div className="absolute inset-0 pointer-events-none">
                  <svg className="w-full h-full">
                    <line 
                      x1="20" 
                      y1="130" 
                      x2="280" 
                      y2="60" 
                      stroke="#a855f7" 
                      strokeWidth="1.5" 
                      strokeDasharray="3 3"
                      className="drop-shadow-[0_0_4px_rgba(168,85,247,0.5)]" 
                    />
                    <text x="140" y="80" fill="#a855f7" fontSize="8" fontWeight="bold" transform="rotate(-15 140 80)">
                      خط روند فرضی صعودی
                    </text>
                  </svg>
                </div>
              </div>

              <div className="bg-purple-500/5 border border-purple-500/10 p-3.5 rounded-xl space-y-1.5">
                <span className="text-[11px] font-black text-purple-400 block">💡 توصیه استاد طلاچی:</span>
                <p className="text-[10px] text-gray-400 leading-relaxed">
                  هر چقدر زمان چارت بزرگ‌تر باشد (مثلاً تایم‌فریم روزانه)، اعتبار خط روند شما سنگین‌تر است. برای معاملات تعهدی پرسرعت، تایم ۴ ساعته بهترین تعادل بین سرعت و اعتبار صنف است.
                </p>
              </div>

            </div>
          </div>

        </div>
      )}

      {activeSubView === 'quiz' && (
        /* CHALLENGING QUIZ MODE */
        <div className="bg-[#131722] border border-[#2a2e39] p-5 rounded-2xl space-y-6">
          
          {/* Header of Quiz state */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#2a2e39] pb-4">
            <div className="space-y-1">
              <h4 className="text-sm font-black text-white flex items-center gap-1.5">
                <Sparkles className="h-4.5 w-4.5 text-[#ffd700]" />
                <span>کوییز عملی طلاچی: مرحله {formatPersianNumber(quizStage + 1)} از ۳</span>
              </h4>
              <p className="text-xs text-gray-400 leading-relaxed">
                آزمون زنده در بازه‌های تاریخی چارت طلا. آینده چارت قفل است و باید تحلیل درست را پیاده کنید تا آینده باز شود!
              </p>
            </div>

            <div className="flex gap-2">
              {[0, 1, 2].map((stg) => (
                <div 
                  key={stg}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-mono border ${
                    quizStage === stg
                      ? 'bg-purple-500/10 border-purple-500 text-purple-400 font-black'
                      : stagePassed[stg]
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-slate-900 border-[#2a2e39] text-gray-500'
                  }`}
                >
                  {formatPersianNumber(stg + 1)}
                </div>
              ))}
            </div>
          </div>

          {/* Core Interactive Challenge Playground */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left: SVG Interactive Chart Canvas (7 cols) */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-gray-500">
                  {quizStage === 0 && '👇 با ابزار زیر، دو کف معتبر چارت را کلیک کنید تا خط روند رسم شود:'}
                  {quizStage === 1 && '👇 میانگین متحرکی را انتخاب کنید که مثل ضربه‌گیر طلا عمل کند:'}
                  {quizStage === 2 && '👇 تله خالی کردن بنکداران را تشخیص داده و پوزیشن بگیرید:'}
                </span>

                <span className="bg-[#171d2b] text-[9px] border border-[#2a2e39] px-2.5 py-1 rounded-full text-gray-400 font-mono">
                  نمای گذشته چارت: عیار ۱۸ تهران
                </span>
              </div>

              {renderCandlestickChart(getActiveCandles())}

              {/* Fog of war text warning */}
              {!revealFuture && (
                <div className="bg-[#0c1017]/50 border border-dashed border-[#2a2e39] p-2 rounded-lg text-center text-[10px] text-gray-500 flex items-center justify-center gap-1">
                  <Lock className="h-3.5 w-3.5" />
                  <span>آینده چارت طلا محو است و پس از اجرای موفق تحلیل صحیح شما شکوفا خواهد شد.</span>
                </div>
              )}
            </div>

            {/* Right: Stage Control Interface, Attempt status, AI feedback (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#171d2b] border border-[#2a2e39] p-4 rounded-xl space-y-4">
                
                <div className="space-y-1">
                  <span className="text-[9px] text-purple-400 font-black tracking-wider uppercase block">چالش فعلی آزمون:</span>
                  <h5 className="text-xs font-black text-white leading-snug">
                    {quizStage === 0 && '۱. چالش رسم آهنربایی خط روند صعودی'}
                    {quizStage === 1 && '۲. انطباق معجزه‌آسای اندیکاتور میانگین متحرک (EMA)'}
                    {quizStage === 2 && '۳. تله‌گذاری حباب طلا و روانشناسی معاملاتی صنف'}
                  </h5>
                  <p className="text-[11px] text-gray-400 leading-relaxed text-justify">
                    {quizStage === 0 && 'در این بخش، طلا در یک کانال صعودی نوسان می‌کند. دو کف حمایتی معتبر و دقیق را روی شدوهای کندل دوم (ساعت ۱۱:۰۰) و کندل پنجم (ساعت ۱۴:۰۰) پیدا کرده و متصل کنید تا خط حمایت صعودی رسم شود.'}
                    {quizStage === 1 && 'یکی از دوره‌های میانگین متحرک (۲۰ یا ۵۰ یا ۲۰۰ روزه) را فعال کنید. به دنبال گزینه‌ای باشید که به عنوان ضربه‌گیر داینامیک، مماس با شدوهای پایینی قیمت در گذشته باشد تا بتوانید کمانه قیمت طلا به بالا را پیش‌بینی کنید.'}
                    {quizStage === 2 && 'نمودار با شیب شدید از کانال متعارف خارج شده و حباب به مرز مرگبار ۴۲٪ رسیده است. تریدرها در نوسان شدید گیر افتاده‌اند. آیا پوزیشن خرید (BUY) می‌گیرید به امید ادامه صعود، یا پوزیشن فروش (SELL) می‌گیرید تا سود تخلیه حباب را صید کنید؟'}
                  </p>
                </div>

                {/* Interactive Interface specifically for the active quizStage */}
                <div className="bg-[#121620] p-3 rounded-lg border border-[#2a2e39]/60 space-y-3">
                  
                  {quizStage === 0 && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-gray-400 font-bold">وضعیت ابزار رسم روند:</span>
                        <span className="text-[10px] text-[#ffd700] font-black">کلیک روی نقاط چارت</span>
                      </div>
                      
                      <div className="flex gap-2">
                        <button 
                          onClick={handleResetStage}
                          className="flex-1 py-2 bg-slate-900 border border-[#2a2e39] hover:border-gray-600 text-gray-400 hover:text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all"
                        >
                          پاک کردن خطوط و از نو
                        </button>
                      </div>
                      
                      <p className="text-[9px] text-gray-500 text-center">
                        نقطه اول را روی کندل ۲ کلیک کنید و نقطه دوم را روی کندل ۵ کلیک کنید.
                      </p>
                    </div>
                  )}

                  {quizStage === 1 && (
                    <div className="space-y-2.5">
                      <span className="text-[10px] text-gray-400 block">دوره تناوب میانگین متحرک را انتخاب کنید:</span>
                      <div className="grid grid-cols-3 gap-2">
                        {[20, 50, 200].map((period) => (
                          <button
                            key={period}
                            onClick={() => handleMASelectionSubmit(period)}
                            disabled={stagePassed[1]}
                            className={`py-2 px-1 text-xs font-bold font-mono rounded-lg border transition-all cursor-pointer ${
                              selectedMAPeriod === period 
                                ? 'bg-purple-500/20 border-purple-500 text-purple-400' 
                                : 'bg-[#171d2b] border-[#2a2e39] text-gray-400 hover:border-gray-600'
                            }`}
                          >
                            EMA {period}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {quizStage === 2 && (
                    <div className="space-y-2.5">
                      <span className="text-[10px] text-gray-400 block">پوزیشن نهایی خود را انتخاب کنید:</span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleTradeActionSubmit('BUY')}
                          disabled={stagePassed[2]}
                          className="py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl cursor-pointer transition-all flex flex-col items-center gap-0.5"
                        >
                          <span>🟢 پوزیشن خرید (BUY)</span>
                          <span className="text-[8px] font-mono opacity-80">همگام با مومنتوم شدید</span>
                        </button>
                        
                        <button
                          onClick={() => handleTradeActionSubmit('SELL')}
                          disabled={stagePassed[2]}
                          className="py-2.5 bg-red-500 hover:bg-red-400 text-white font-black text-xs rounded-xl cursor-pointer transition-all flex flex-col items-center gap-0.5"
                        >
                          <span>🔴 پوزیشن فروش (SELL)</span>
                          <span className="text-[8px] font-mono opacity-80">صید تخلیه حباب طلا</span>
                        </button>
                      </div>
                    </div>
                  )}

                </div>

                {/* AI Detection & Feedback Box */}
                {quizResultMsg.status && (
                  <div className={`p-4 rounded-xl border leading-relaxed space-y-2 text-justify ${
                    quizResultMsg.status === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}>
                    <div className="flex items-center gap-2 font-black text-xs">
                      {quizResultMsg.status === 'success' ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
                      )}
                      <span>تحلیل هوش مصنوعی طلاچی:</span>
                    </div>
                    <p className="text-[11px] font-medium whitespace-pre-line">
                      {quizResultMsg.text}
                    </p>
                  </div>
                )}

                {/* Action steps after success or failure */}
                <div className="flex justify-between items-center pt-2">
                  <div className="flex items-center gap-1 text-[10px] text-gray-500">
                    <span>خطاهای این مرحله:</span>
                    <span className="font-mono text-red-400 font-bold">{formatPersianNumber(failedAttempts[quizStage] || 0)}</span>
                  </div>

                  {stagePassed[quizStage] && (
                    <button
                      onClick={() => {
                        if (quizStage < 2) {
                          handleNextStage();
                        } else {
                          onQuizComplete('c5');
                        }
                      }}
                      className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 text-xs font-black rounded-lg cursor-pointer shadow-md transition-all flex items-center gap-1"
                    >
                      <span>{quizStage < 2 ? 'مرحله بعدی آزمون' : 'کسب افتخار و تکمیل نهایی'}</span>
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  )}
                </div>

              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}

// Simple helper to format numbers to Persian locale
function formatPersianNumber(num: number | string): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return num.toString().replace(/\d/g, (x) => persianDigits[parseInt(x)]);
}
