import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  BrainCircuit, 
  TrendingUp, 
  Coins, 
  ShieldAlert, 
  RefreshCw, 
  UserCheck, 
  Award,
  AlertCircle,
  HelpCircle,
  MessageSquareQuote,
  Zap,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { CompletedTrade, Position, Order } from '../types.js';

interface AIMentorFeedback {
  mentorName: string;
  overallRating: number;
  ratingLabel: string;
  harshTruth: string;
  detailedFeedback: string;
  actionableTips: string[];
  toneIndicator: string;
}

interface AIMentorProps {
  tradeData?: {
    rialBalance: number;
    goldBalance: number;
    positions: Position[];
    orders: Order[];
    pnl: number;
    completedTrades?: CompletedTrade[];
  };
  marketContext?: {
    price: number;
    maznePrice: number;
    globalGoldSpot?: number;
    usdIrtPrice?: number;
  };
}

const DEFAULT_FEEDBACK: AIMentorFeedback = {
  mentorName: "حاج مرتضی (پیر دیرِ بازار طلا)",
  overallRating: 82,
  ratingLabel: "معامله‌گر مستعد اما نیازمند صبر بازار",
  harshTruth: "پسر جان، برق سکه و جادوی مظنه طلا چشم‌های خیلی‌ها رو کور کرده! یادت باشه، طلا عیار ۲۴ است ولی عیار صبر تو باید ۱۰۰ باشه. اگر بدون محاسبه حباب و مدیریت بیعانه در قله‌ها شیرجه بزنی، بازار با یک باد مخالفِ اونس جهانی، تمام دار و ندارت رو قورت میده و اسمت رو می‌زنه روی تابلوی سوخته‌های پله‌آهنی!",
  detailedFeedback: "با ترازوی تجربه حجره‌ام وقتی سبک‌سنگین می‌کنم، می‌بینم در شکار موقعیت‌های صعودی و تشخیص کف‌های حمایتی (محدوده خرید تعهدی) دستِ‌گرمی داری و چشمت با نمودار آشناست؛ اما هنوز در تله‌ی روانیِ «ترس از جا ماندن» (FOMO) اسیر می‌شوی. با یک نوسان جزئی پله معاملاتی دست‌پاچه می‌شوی و زودتر از موعد ماشه تسویه را می‌کشی، یا برعکس، در صف‌های خریدِ کاذبِ دلال‌ها با اهرم غیرمنطقی وارد می‌شوی. بازار آبشده تهران شوخی‌بردار نیست؛ اینجا فرمول طلای ۱۸ عیار ضرب در ۴.۳۳۱۵۲ حساب دو دوتا چهارتاست. اگر حجم ریالی هر پله معاملاتی‌ات با عمق جیب و موجودی کل همخوانی نداشته باشد، نوسانات سایه‌ای و حباب‌های موقت تو را به خاک سیاه می‌نشاند. انضباط داشته باش و حجمت را همیشه روی ترازوی تعادل نگه دار.",
  actionableTips: [
    "هرگز بیش از ۷ الی ۱۰ درصد از کل بنکداری ریالی خود را در یک تک‌پله معاملاتی تعهدی درگیر نکنید تا حاشیه امن بیعانه‌تان زیر نوسانات شدید بازار مچاله نشود.",
    "همواره فرمول حباب طلای آبشده را با اونس جهانی و نرخ دلار بازار آزاد کالیبره کنید؛ اگر نوسان مظنه تهران همگام با این دو لنگر نبود، بدانید بازی دلال‌های پله‌آهنی است و عقب بایستید.",
    "انضباط روزانه را رعایت کنید؛ پس از ثبت ۲ معامله ضرردهِ متوالی، سیستم معاملاتی را کاملاً بسته و تا تثبیت مظنه فردا ظهر، قدم به سبزه میدان نگذارید تا ذهنتان به تعادل برسد."
  ],
  toneIndicator: "بزرگوارانه، دلسوز، بی‌تعارف و پر از فوت کوزه‌گری"
};

export default function AIMentor({ tradeData, marketContext }: AIMentorProps) {
  const [feedback, setFeedback] = useState<AIMentorFeedback>(DEFAULT_FEEDBACK);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Accordion / Collapse States
  const [isHarshTruthExpanded, setIsHarshTruthExpanded] = useState(false);
  const [isDetailedFeedbackExpanded, setIsDetailedFeedbackExpanded] = useState(false);

  // Reset expansion states when feedback changes
  useEffect(() => {
    setIsHarshTruthExpanded(false);
    setIsDetailedFeedbackExpanded(false);
  }, [feedback]);

  // Helper to format Persian digits
  const formatPersian = (num: number, digits = 0) => {
    return new Intl.NumberFormat('fa-IR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(num);
  };

  const analyzeTrades = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/ai-mentor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tradeData: tradeData || {
            rialBalance: 250000000,
            goldBalance: 125.5,
            positions: [],
            orders: [],
            pnl: 0,
            completedTrades: []
          },
          marketContext: marketContext || {
            price: 4250000,
            maznePrice: 18400000,
            globalGoldSpot: 2340.0,
            usdIrtPrice: 59000
          }
        }),
      });

      if (!response.ok) {
        throw new Error('سیستم مربی در حال حاضر در دسترس نیست. لطفاً مجدداً تلاش کنید.');
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setFeedback(data);
    } catch (err: any) {
      console.error('Error in AIMentor:', err);
      setError(err.message || 'خطا در ارتباط با سرور مربی هوشمند.');
    } finally {
      setLoading(false);
    }
  };

  // Run on mount to automatically analyze if tradeData changes
  useEffect(() => {
    // Only auto-analyze if there are trades to analyze, otherwise keep default guidance
    if (tradeData && tradeData.completedTrades && tradeData.completedTrades.length > 0) {
      analyzeTrades();
    }
  }, [tradeData?.completedTrades?.length]);

  // Color mappings based on score
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.15)]';
    if (score >= 55) return 'text-amber-400 border-amber-500/30 bg-amber-500/10 shadow-[0_0_15px_rgba(245,158,11,0.15)]';
    return 'text-rose-400 border-rose-500/30 bg-rose-500/10 shadow-[0_0_15px_rgba(239,68,68,0.15)]';
  };

  const getProgressColor = (score: number) => {
    if (score >= 80) return 'stroke-emerald-400';
    if (score >= 55) return 'stroke-amber-400';
    return 'stroke-rose-400';
  };

  return (
    <div className="text-right" dir="rtl" id="ai-mentor-container">
      <div className="relative overflow-hidden rounded-3xl bg-slate-950/85 backdrop-blur-xl border border-purple-500/20 p-6 md:p-8 shadow-[0_20px_50px_rgba(147,51,234,0.12)]">
        {/* Ambient premium lights */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_60%,rgba(147,51,234,0.03))]" />

        {/* Header */}
        <div className="relative flex flex-col sm:flex-row items-center justify-between border-b border-purple-500/10 pb-6 mb-6 gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute -inset-1 rounded-xl bg-gradient-to-tr from-amber-400 to-purple-600 opacity-60 blur animate-pulse" />
              <div className="relative p-2.5 bg-slate-900 border border-purple-400/30 rounded-xl text-amber-400">
                <BrainCircuit className="h-6 w-6 animate-pulse" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white">حجره مشاوره حاج مرتضی</h3>
                <span className="text-[10px] bg-amber-400/10 text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-400/20">هوش مصنوعی گلدِمی</span>
              </div>
              <p className="text-xs text-gray-400 mt-1">نصیحت‌ها و نقدهای دلسوزانه اما بی‌تعارف پیرِ بازار طلای تهران با ۱۰ سال تجربه</p>
            </div>
          </div>

          <button
            onClick={analyzeTrades}
            disabled={loading}
            className="relative group overflow-hidden rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 p-[1px] shadow-[0_4px_15px_rgba(245,158,11,0.2)] hover:shadow-[0_4px_25px_rgba(147,51,234,0.3)] transition-all duration-300 disabled:opacity-50"
            id="btn-analyze-trades"
          >
            <div className="relative flex items-center gap-2 bg-slate-950 hover:bg-slate-900 px-4 py-2 rounded-[11px] text-xs font-bold text-white transition-all duration-300">
              <RefreshCw className={`h-3.5 w-3.5 text-amber-400 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'در حال سبک‌سنگین کردن معاملات...' : 'به‌روزرسانی تحلیل حاج مرتضی'}</span>
            </div>
          </button>
        </div>

        {/* Error State */}
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center gap-3 text-rose-300 text-xs"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
            <span>{error}</span>
          </motion.div>
        )}

        {/* Loading Spinner Overlays or Contents */}
        <div className="relative">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12 space-y-4"
              >
                <div className="relative w-16 h-16">
                  <div className="absolute inset-0 rounded-full border-4 border-purple-500/10" />
                  <div className="absolute inset-0 rounded-full border-4 border-t-amber-400 border-r-purple-500 animate-spin" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-black text-amber-400">حاج مرتضی عینک پیرمردی‌اش را می‌زند...</p>
                  <p className="text-xs text-gray-400 mt-1">در حال تحلیل حساب، دفعات سوددهی، موازنه ریسک و بررسی حباب طلا</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="content-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Left Sidebar - Mentor Status */}
                <div className="lg:col-span-4 flex flex-col items-center justify-between p-5 bg-slate-900/50 rounded-2xl border border-purple-500/10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl pointer-events-none" />
                  
                  {/* Avatar Circle with Ring */}
                  <div className="relative group flex justify-center mb-4">
                    <div className="absolute -inset-2 rounded-full bg-gradient-to-tr from-amber-400 to-purple-600 opacity-30 blur-md group-hover:opacity-50 transition duration-300" />
                    <div className="relative w-24 h-24 rounded-full border-2 border-amber-400/60 p-1 bg-slate-950 shadow-inner overflow-hidden flex items-center justify-center">
                      <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-4xl">
                        👳‍♂️
                      </div>
                    </div>
                    <div className="absolute -bottom-1 bg-gradient-to-r from-amber-500 to-purple-600 text-[10px] text-white px-3 py-0.5 rounded-full shadow-md font-bold">
                      {feedback.mentorName}
                    </div>
                  </div>

                  {/* Circular Score Rating */}
                  <div className="flex flex-col items-center w-full text-center space-y-2 mt-2">
                    <span className="text-xs text-gray-400 font-bold block">نمره انضباط معامله‌گری</span>
                    
                    <div className="relative flex items-center justify-center w-28 h-28">
                      {/* SVG Circle Progress */}
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="56"
                          cy="56"
                          r="48"
                          className="stroke-slate-800"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <motion.circle
                          cx="56"
                          cy="56"
                          r="48"
                          className={getProgressColor(feedback.overallRating)}
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={301.6}
                          initial={{ strokeDashoffset: 301.6 }}
                          animate={{ strokeDashoffset: 301.6 - (301.6 * feedback.overallRating) / 100 }}
                          transition={{ duration: 1.2, ease: "easeOut" }}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-2xl font-black text-white">{formatPersian(feedback.overallRating)}</span>
                        <span className="text-[9px] text-gray-500 uppercase">از ۱۰۰</span>
                      </div>
                    </div>

                    <div className={`text-xs font-black px-4 py-1 rounded-full border mt-2 ${getScoreColor(feedback.overallRating)}`}>
                      {feedback.ratingLabel}
                    </div>
                  </div>

                  {/* Tone Indicator */}
                  <div className="w-full mt-5 pt-4 border-t border-purple-500/10 flex items-center justify-between text-xs text-gray-400">
                    <span>حس و حال حاج مرتضی:</span>
                    <span className="font-bold text-amber-300 bg-amber-400/5 px-2.5 py-0.5 rounded-md border border-amber-400/10">{feedback.toneIndicator}</span>
                  </div>
                </div>

                {/* Right Content - Feedback and Tips */}
                <div className="lg:col-span-8 flex flex-col space-y-6">
                  
                  {/* Brutal Truth Card */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 to-transparent border-r-4 border-amber-400 bg-slate-900/40 relative">
                    <MessageSquareQuote className="absolute top-2 left-3 h-10 w-10 text-white/5 rotate-180 pointer-events-none" />
                    <div className="text-[11px] text-amber-400 font-bold uppercase tracking-widest mb-1 flex items-center gap-1">
                      <Zap className="h-3 w-3 animate-bounce" />
                      <span>حرف حساب و تلخ حاج مرتضی:</span>
                    </div>
                    
                    <div>
                      <p className={`text-sm font-black text-white leading-relaxed transition-all duration-300 ${isHarshTruthExpanded ? '' : 'line-clamp-2'}`}>
                        {feedback.harshTruth}
                      </p>
                      {feedback.harshTruth.length > 90 && (
                        <button
                          onClick={() => setIsHarshTruthExpanded(!isHarshTruthExpanded)}
                          className="mt-2 text-xs text-slate-400 hover:text-slate-200 transition-colors font-medium flex items-center gap-1 cursor-pointer"
                        >
                          {isHarshTruthExpanded ? (
                            <>
                              <span>بستن</span>
                              <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              <span>بیشتر بخوانید...</span>
                              <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Detailed Analysis */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-gray-400 flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-purple-400" />
                      <span>تحلیل تفصیلی حجره:</span>
                    </h4>
                    <div className="p-5 rounded-2xl bg-slate-900/30 border border-purple-500/10 text-xs text-gray-300 leading-relaxed">
                      <p className={`whitespace-pre-wrap transition-all duration-300 ${isDetailedFeedbackExpanded ? '' : 'line-clamp-2'}`}>
                        {feedback.detailedFeedback}
                      </p>
                      {feedback.detailedFeedback.length > 120 && (
                        <button
                          onClick={() => setIsDetailedFeedbackExpanded(!isDetailedFeedbackExpanded)}
                          className="mt-2.5 text-xs text-slate-400 hover:text-slate-200 transition-colors font-medium flex items-center gap-1 cursor-pointer"
                        >
                          {isDetailedFeedbackExpanded ? (
                            <>
                              <span>بستن</span>
                              <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              <span>بیشتر بخوانید...</span>
                              <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Actionable Tips */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-gray-400 flex items-center gap-1.5">
                      <UserCheck className="h-4 w-4 text-emerald-400" />
                      <span>۳ فوت کوزه‌گری برای بازار طلای ایران:</span>
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {feedback.actionableTips.map((tip, idx) => (
                        <div 
                          key={idx}
                          className="p-4 rounded-xl bg-slate-900/50 border border-purple-500/10 hover:border-amber-500/20 transition duration-300 flex flex-col justify-between group relative"
                        >
                          <div className="absolute top-3 left-3 text-[22px] font-black text-white/5 group-hover:text-amber-500/10 transition duration-300 font-mono">
                            {formatPersian(idx + 1)}
                          </div>
                          <div className="h-1.5 w-1.5 rounded-full bg-amber-400 mb-3" />
                          <p className="text-xs text-gray-300 leading-relaxed font-medium">{tip}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
