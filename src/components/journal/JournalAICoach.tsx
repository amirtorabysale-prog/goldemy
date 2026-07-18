import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  Brain, 
  Send,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { JournalTrade } from './JournalTypes';

const formatPersian = (num: number | string, decimals = 0): string => {
  if (num === null || num === undefined) return '';
  const parsed = typeof num === 'string' ? parseFloat(num) : num;
  return parsed.toLocaleString('fa-IR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

interface JournalAICoachProps {
  trades: JournalTrade[];
}

interface AIResponse {
  mentorName: string;
  overallRating: number;
  ratingLabel: string;
  harshTruth: string;
  detailedFeedback: string;
  actionableTips: string[];
  toneIndicator: string;
}

export default function JournalAICoach({ trades }: JournalAICoachProps) {
  const [reflectionText, setReflectionText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<AIResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalTrades = trades.length;

  const handleAskMentor = async () => {
    if (!reflectionText.trim()) {
      setError('لطفاً قبل از ارسال، احساسات و وضعیت معاملات خود را برای مربی بنویسید.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const token = localStorage.getItem('goldemy_auth_token') || '';
      
      const response = await fetch('/api/ai-mentor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          // تطابق دقیق با بک‌اند
          userMessage: reflectionText,
          userDNA: { completedTrades: trades },
          chatHistory: [] 
        })
      });

      if (!response.ok) {
        throw new Error('خطا در برقراری ارتباط با مربی هوشمند.');
      }

      const data = await response.json();
      
      // ترجمه اسکیما
      if (data.uiResponse) {
        const ui = data.uiResponse;
        setAiFeedback({
          mentorName: ui.mentorName || 'حاج مرتضی',
          overallRating: ui.psychMetrics?.score || 50,
          ratingLabel: ui.psychMetrics?.emotion || 'نامشخص',
          harshTruth: ui.shortAnswer || 'تحلیلی در دسترس نیست.',
          detailedFeedback: ui.followUpQuestion || 'صحبت‌های شما دریافت شد.',
          actionableTips: ui.visualBlocks?.map((b: any) => `${b.title}: ${b.content}`) || [],
          toneIndicator: ui.greeting || 'جدی'
        });
      } else {
        throw new Error('ساختار پاسخ هوش مصنوعی نامعتبر است.');
      }

    } catch (err: any) {
      setError(err.message || 'خطای ناشناخته در ارتباط با سرور.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (totalTrades < 1) {
    return (
      <div className="bg-[#171d2b] border border-[#2a2e39] rounded-2xl p-8 text-center space-y-4" dir="rtl">
        <Sparkles className="h-12 w-12 text-amber-500 mx-auto animate-pulse" />
        <h3 className="text-sm font-black text-white">منتظر ثبت اولین معامله شما...</h3>
        <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
          برای اینکه حاج مرتضی (مربی هوشمند) بتواند شما را تحلیل کند، ابتدا باید حداقل <span className="text-[#ffd700] font-bold">یک معامله</span> در ژورنال خود ثبت کنید.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      <div className="bg-[#171d2b] border border-[#2a2e39] rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex items-center gap-2 border-b border-[#2a2e39]/50 pb-3">
          <Brain className="h-5 w-5 text-[#ffd700]" />
          <h4 className="text-sm font-black text-white">مشاوره مستقیم با حاج مرتضی</h4>
        </div>

        <div className="space-y-3">
          <p className="text-xs text-gray-400">
            احساساتت موقع معاملات امروز چطور بود؟ طمع کردی؟ ترسیدی؟ بنویس تا مربی تحلیلت کنه:
          </p>
          <textarea
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
            placeholder="مثال: امروز چون قیمت جهانی ریخت، ترسیدم و معامله خریدم رو زود بستم و کلی ضرر کردم..."
            className="w-full bg-[#121620] border border-[#2a2e39] rounded-xl p-4 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]/50 transition-all min-h-[120px] resize-none"
          />

          {error && (
            <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 p-3 rounded-lg border border-red-500/20">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleAskMentor}
            disabled={isAnalyzing}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all ${
              isAnalyzing 
                ? 'bg-[#2a2e39] text-gray-500 cursor-not-allowed' 
                : 'bg-gradient-to-r from-[#ffd700] to-yellow-600 text-slate-900 hover:from-yellow-400 hover:to-amber-500 shadow-lg shadow-yellow-500/20'
            }`}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>حاج مرتضی در حال بررسی معاملات شماست...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>ارسال به مربی هوشمند و دریافت تحلیل</span>
              </>
            )}
          </button>
        </div>
      </div>

      {aiFeedback && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-[#1e222d] to-[#171d2b] border border-amber-500/30 rounded-2xl p-6 shadow-2xl relative overflow-hidden"
        >
          <div className="absolute right-0 top-0 w-1 bg-amber-500 h-full"></div>
          
          <div className="flex items-center justify-between mb-6 border-b border-[#2a2e39] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#121620] border border-amber-500/50 flex items-center justify-center text-amber-500 font-bold">
                حاج
              </div>
              <div>
                <h3 className="text-sm font-black text-white">{aiFeedback.mentorName}</h3>
                <span className="text-[10px] text-gray-400">{aiFeedback.toneIndicator}</span>
              </div>
            </div>
            <div className="bg-[#121620] px-3 py-1 rounded-lg border border-[#2a2e39] text-center">
              <span className="block text-[10px] text-gray-500">نمره عملکرد</span>
              <span className="text-amber-500 font-bold font-mono">{aiFeedback.overallRating} / ۱۰۰</span>
            </div>
          </div>

          <div className="space-y-5">
            <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
              <h4 className="text-[11px] font-bold text-red-400 mb-2">حقیقت تلخ بازار:</h4>
              <p className="text-xs text-gray-300 leading-relaxed">{aiFeedback.harshTruth}</p>
            </div>

            <div>
              <h4 className="text-[11px] font-bold text-amber-500 mb-2">تحلیل تفصیلی مربی:</h4>
              <p className="text-xs text-gray-300 leading-relaxed text-justify">
                {aiFeedback.detailedFeedback}
              </p>
            </div>

            <div className="bg-[#121620] rounded-xl p-4 border border-[#2a2e39]">
              <h4 className="text-[11px] font-bold text-[#00ff88] mb-3">توصیه‌های عملی:</h4>
              <ul className="space-y-2">
                {aiFeedback.actionableTips.map((tip, index) => (
                  <li key={index} className="flex gap-2 text-xs text-gray-300">
                    <span className="text-[#00ff88] font-bold">{index + 1}.</span>
                    <span className="leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      )}

    </div>
  );
}