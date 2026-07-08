import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  BrainCircuit,
  Award,
  RefreshCw,
  UserCheck,
  AlertCircle,
  MessageSquareQuote,
  Zap,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { CompletedTrade, Position, Order } from '../types.js';

// ──────────────────────────────────────────────
// Backend URL
// ──────────────────────────────────────────────
const BACKEND_URL = 'https://goldemy-backend-v2-production.up.railway.app';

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
  overallRating: 0,
  ratingLabel: "منتظر تحلیل اولیه",
  harshTruth: "هنوز معامله‌ای ثبت نکردی. وارد ترمینال شو و اولین معامله‌ات را انجام بده تا بتونم رفتارت رو تحلیل کنم.",
  detailedFeedback: "Trading DNA شما هنوز شکل نگرفته. با هر معامله‌ای که ثبت کنی، من الگوهای رفتاری‌ات رو شناسایی می‌کنم — نقاط قوت و ضعفت رو پیدا می‌کنم و مسیر بهبود رو بهت نشون میدم.",
  actionableTips: [
    "وارد ترمینال معاملاتی شو و اولین معامله آزمایشی خود را ثبت کن.",
    "بعد از ثبت حداقل ۳ معامله، تحلیل شخصی‌سازی‌شده شما فعال می‌شود.",
    "هر روز حداقل ۱۵ دقیقه در سایت فعال باش تا Trading DNA تکمیل شود."
  ],
  toneIndicator: "منتظر شروع کار شما"
};

export default function AIMentor({ tradeData, marketContext }: AIMentorProps) {
  const [feedback, setFeedback] = useState<AIMentorFeedback>(DEFAULT_FEEDBACK);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isHarshTruthExpanded, setIsHarshTruthExpanded] = useState(false);
  const [isDetailedFeedbackExpanded, setIsDetailedFeedbackExpanded] = useState(false);

  useEffect(() => {
    setIsHarshTruthExpanded(false);
    setIsDetailedFeedbackExpanded(false);
  }, [feedback]);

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
      const token = localStorage.getItem('goldemy_auth_token') || '';

      const response = await fetch(`${BACKEND_URL}/api/ai-mentor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          tradeData: tradeData || {
            rialBalance: 500000000,
            goldBalance: 0,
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
        throw new Error('سیستم مربی در دسترس نیست. لطفاً مجدداً تلاش کنید.');
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      // New backend returns { uiResponse: {...}, dnaUpdate: {...} }
      // Old format returns { mentorName, overallRating, ... } directly
      if (data.uiResponse) {
        setFeedback(data.uiResponse);
      } else {
        // Fallback for direct format
        setFeedback({
          mentorName: data.mentorName || DEFAULT_FEEDBACK.mentorName,
          overallRating: data.overallRating || 0,
          ratingLabel: data.ratingLabel || DEFAULT_FEEDBACK.ratingLabel,
          harshTruth: data.harshTruth || '',
          detailedFeedback: data.detailedFeedback || '',
          actionableTips: data.actionableTips || [],
          toneIndicator: data.toneIndicator || ''
        });
      }
    } catch (err: any) {
      console.error('AI Mentor error:', err);
      setError(err.message || 'خطا در ارتباط با سرور مربی.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-analyze when trades exist
  useEffect(() => {
    if (tradeData?.completedTrades && tradeData.completedTrades.length > 0) {
      analyzeTrades();
    }
  }, [tradeData?.completedTrades?.length]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (score >= 55) return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    if (score > 0) return 'text-rose-400 border-rose-500/30 bg-rose-500/10';
    return 'text-gray-400 border-gray-500/30 bg-gray-500/10';
  };

  const getProgressColor = (score: number) => {
    if (score >= 80) return 'stroke-emerald-400';
    if (score >= 55) return 'stroke-amber-400';
    if (score > 0) return 'stroke-rose-400';
    return 'stroke-gray-500';
  };

  return (
    <div className="text-right" dir="rtl" id="ai-mentor-container">
      <div className="relative overflow-hidden rounded-2xl bg-[#131722] border border-purple-500/15 p-5 md:p-6">
        {/* Subtle ambient */}
        <div className="absolute -top-20 -right-20 w-56 h-56 bg-purple-600/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-amber-500/3 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-[#2a2e39] pb-4 mb-5 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#1e222d] border border-purple-500/20 rounded-lg text-amber-400">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white">حجره مشاوره حاج مرتضی</h3>
                <span className="text-[9px] bg-amber-400/10 text-amber-400 font-bold px-1.5 py-0.5 rounded-full border border-amber-400/15">AI</span>
              </div>
              <p className="text-[10px] text-gray-500 mt-0.5">تحلیل هوشمند Trading DNA شما</p>
            </div>
          </div>

          <button onClick={analyzeTrades} disabled={loading}
            className="flex items-center gap-1.5 bg-[#1e222d] hover:bg-[#2a2e39] border border-[#2a2e39] text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 text-amber-400 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'در حال تحلیل...' : 'تحلیل مجدد'}</span>
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 p-3 bg-red-500/10 border border-red-500/15 rounded-xl flex items-center gap-2 text-red-300 text-[11px]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Content */}
        <div className="relative">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-10 space-y-3">
                <div className="relative w-12 h-12">
                  <div className="absolute inset-0 rounded-full border-3 border-purple-500/10" />
                  <div className="absolute inset-0 rounded-full border-3 border-t-amber-400 border-r-purple-500 animate-spin" />
                </div>
                <p className="text-xs font-bold text-amber-400">در حال تحلیل...</p>
              </motion.div>
            ) : (
              <motion.div key="content" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-5">

                {/* Left: Score */}
                <div className="lg:col-span-4 flex flex-col items-center p-4 bg-[#1e222d]/50 rounded-xl border border-[#2a2e39]">
                  {/* Avatar */}
                  <div className="w-16 h-16 rounded-full border-2 border-amber-400/40 p-0.5 bg-[#131722] flex items-center justify-center mb-3">
                    <div className="w-full h-full rounded-full bg-[#1e222d] flex items-center justify-center text-2xl">
                      <BrainCircuit className="h-8 w-8 text-amber-400" />
                    </div>
                  </div>

                  {/* Score Circle */}
                  <div className="flex flex-col items-center w-full text-center space-y-1.5">
                    <span className="text-[10px] text-gray-500 font-bold">نمره انضباط</span>
                    <div className="relative flex items-center justify-center w-24 h-24">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="48" cy="48" r="40" className="stroke-[#2a2e39]" strokeWidth="6" fill="transparent" />
                        <motion.circle cx="48" cy="48" r="40" className={getProgressColor(feedback.overallRating)} strokeWidth="6" fill="transparent"
                          strokeDasharray={251.3} initial={{ strokeDashoffset: 251.3 }}
                          animate={{ strokeDashoffset: 251.3 - (251.3 * feedback.overallRating) / 100 }}
                          transition={{ duration: 1, ease: "easeOut" }} strokeLinecap="round" />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-xl font-black text-white">{formatPersian(feedback.overallRating)}</span>
                        <span className="text-[8px] text-gray-500">از ۱۰۰</span>
                      </div>
                    </div>
                    <div className={`text-[10px] font-bold px-3 py-0.5 rounded-full border ${getScoreColor(feedback.overallRating)}`}>
                      {feedback.ratingLabel}
                    </div>
                  </div>

                  {/* Tone */}
                  <div className="w-full mt-4 pt-3 border-t border-[#2a2e39] flex items-center justify-between text-[10px] text-gray-400">
                    <span>لحن مربی:</span>
                    <span className="font-bold text-amber-300 bg-amber-400/5 px-2 py-0.5 rounded border border-amber-400/10">{feedback.toneIndicator}</span>
                  </div>
                </div>

                {/* Right: Feedback */}
                <div className="lg:col-span-8 flex flex-col space-y-4">
                  {/* Harsh Truth */}
                  <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/8 to-transparent border-r-3 border-amber-400 bg-[#1e222d]/30">
                    <div className="text-[10px] text-amber-400 font-bold uppercase tracking-widest mb-1 flex items-center gap-1">
                      <Zap className="h-3 w-3 animate-bounce" />
                      <span>حرف حساب حاج مرتضی:</span>
                    </div>
                    <p className={`text-xs font-bold text-white leading-relaxed transition-all ${isHarshTruthExpanded ? '' : 'line-clamp-2'}`}>
                      {feedback.harshTruth}
                    </p>
                    {feedback.harshTruth.length > 80 && (
                      <button onClick={() => setIsHarshTruthExpanded(!isHarshTruthExpanded)}
                        className="mt-1.5 text-[10px] text-gray-400 hover:text-gray-200 transition-colors font-medium flex items-center gap-0.5 cursor-pointer">
                        {isHarshTruthExpanded ? <><span>بستن</span><ChevronUp className="h-3 w-3" /></> : <><span>بیشتر...</span><ChevronDown className="h-3 w-3" /></>}
                      </button>
                    )}
                  </div>

                  {/* Detailed Analysis */}
                  <div className="space-y-1.5">
                    <h4 className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 text-purple-400" />
                      <span>تحلیل تفصیلی:</span>
                    </h4>
                    <div className="p-3.5 rounded-xl bg-[#1e222d]/30 border border-[#2a2e39] text-[11px] text-gray-300 leading-relaxed">
                      <p className={`whitespace-pre-wrap transition-all ${isDetailedFeedbackExpanded ? '' : 'line-clamp-2'}`}>
                        {feedback.detailedFeedback}
                      </p>
                      {feedback.detailedFeedback.length > 100 && (
                        <button onClick={() => setIsDetailedFeedbackExpanded(!isDetailedFeedbackExpanded)}
                          className="mt-2 text-[10px] text-gray-400 hover:text-gray-200 transition-colors font-medium flex items-center gap-0.5 cursor-pointer">
                          {isDetailedFeedbackExpanded ? <><span>بستن</span><ChevronUp className="h-3 w-3" /></> : <><span>بیشتر...</span><ChevronDown className="h-3 w-3" /></>}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Tips */}
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                      <span>توصیه‌های عملی:</span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {feedback.actionableTips.map((tip, idx) => (
                        <div key={idx} className="p-3 rounded-lg bg-[#1e222d]/50 border border-[#2a2e39] hover:border-amber-500/15 transition">
                          <div className="h-1 w-1 rounded-full bg-amber-400 mb-2" />
                          <p className="text-[10px] text-gray-300 leading-relaxed">{tip}</p>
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