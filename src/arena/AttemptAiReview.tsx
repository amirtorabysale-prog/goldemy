/**
 * Goldemy — نظر هوش مصنوعی درباره‌ی کل یک تلاشِ میدان تصمیم
 *
 * نسخه‌ی خواهرِ PracticeTradeAnalysis: همان الگوی گفتگو، ولی به‌جای نقدِ یک
 * معامله‌ی مشخص، مسیرِ /ai-mentor/analyze-attempt کل تلاش (برنامه + رسم‌های
 * چارت + معاملات + نمره‌ی موتورِ قطعیِ سایت) را با هم نقد می‌کند.
 */

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Send, X, Sparkles } from 'lucide-react';

import { num } from '../lib/format';
import { AnalysisText } from '../coach/MentorMessage';
import { MentorThinking } from '../ui/Loading';
import { HugoAvatar } from '../hugo/HugoAvatar';

type Turn = { question: string | null; content: string };
type Quota = { remaining: number; limit: number } | null;

export function AttemptAiReview({
  token, attemptId, score, pnl, onClose,
}: {
  token: string;
  attemptId: string;
  score: number;
  pnl: number;
  onClose: () => void;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quota, setQuota] = useState<Quota>(null);
  const [question, setQuestion] = useState('');

  const request = async (q: string | null) => {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/ai-mentor/analyze-attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ attemptId, question: q }),
      });
      const raw = await res.text();
      let data: any = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch { /* پاسخ JSON نبود */ }

      if (!res.ok || typeof data.content !== 'string') {
        setError(data.error || 'ارتباط با مربی برقرار نشد.');
        setQuota(data.quota ?? quota);
        setLoading(false);
        return;
      }
      setQuestion('');
      setQuota(data.quota ?? quota);
      setTurns((t) => [...t, { question: q, content: data.content }]);
      setLoading(false);
    } catch {
      setError('ارتباط با سرور برقرار نشد.');
      setLoading(false);
    }
  };

  // یک‌بار برای هر تلاش — نه هر رندر. بدون قفلِ ref، StrictMode توسعه یک
  // درخواستِ اضافه می‌فرستاد و بی‌جهت سهمیه‌ی روزانه مصرف می‌شد.
  const startedForRef = useRef<string | null>(null);
  useEffect(() => {
    if (startedForRef.current === attemptId) return;
    startedForRef.current = attemptId;
    request(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  return (
    <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm cursor-pointer" onClick={() => !loading && onClose()} />
      <motion.div
        initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
        className="relative w-full sm:max-w-lg bg-[#1e222d] border border-[#2a2e39] rounded-t-2xl sm:rounded-2xl z-10 flex flex-col max-h-[88vh]"
      >
        <div className="shrink-0 p-5 pb-3.5 border-b border-[#2a2e39]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center overflow-hidden">
                <HugoAvatar mood={loading ? 'thinking' : 'idle'} size={30} />
              </div>
              <div>
                <h3 className="text-sm font-black text-white leading-tight flex items-center gap-1.5">
                  نقدِ هوگو <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                </h3>
                <p className="text-[11px] text-gray-400">روی کلِ این تلاش — برنامه، تحلیل و معاملات</p>
              </div>
            </div>
            <button onClick={() => !loading && onClose()} className="p-1 text-gray-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#131722] border border-[#2a2e39]/60 rounded-lg px-3 py-2 text-[11px] font-mono">
            <span className="text-sky-300">نمره {num(score)}</span>
            <span className={`font-bold mr-auto ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              سود/زیان {num(pnl)} ت
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {turns.map((turn, i) => (
            <div key={i} className="space-y-2.5">
              {turn.question && (
                <div className="flex justify-end">
                  <div className="bg-amber-500/10 border border-amber-500/25 text-amber-200 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-[11px] max-w-[85%] leading-relaxed">
                    {turn.question}
                  </div>
                </div>
              )}
              <AnalysisText text={turn.content} />
              {i < turns.length - 1 && <div className="h-px bg-[#2a2e39]" />}
            </div>
          ))}

          {loading && <MentorThinking />}

          {error && (
            <div className="bg-red-500/10 border border-red-500/25 rounded-xl px-3.5 py-2.5 space-y-2">
              <p className="text-red-300 text-[11px] leading-relaxed">{error}</p>
              {quota?.remaining !== 0 && (
                <button
                  onClick={() => request(null)}
                  disabled={loading}
                  className="text-[11px] font-bold text-red-200 hover:text-white underline underline-offset-2 cursor-pointer disabled:opacity-50"
                >
                  دوباره تلاش کن
                </button>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-[#2a2e39] p-4 space-y-2.5">
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && question.trim() && !loading) request(question.trim()); }}
              maxLength={300}
              disabled={loading}
              placeholder="سؤالی درباره‌ی این تلاش داری؟"
              className="flex-1 min-w-0 bg-[#131722] border border-[#2a2e39] rounded-xl px-3.5 py-2.5 text-[11px] text-white outline-none focus:border-purple-500/50 transition-colors placeholder:text-gray-500 disabled:opacity-50"
            />
            <button
              onClick={() => request(question.trim())}
              disabled={loading || !question.trim()}
              className="shrink-0 bg-purple-500 hover:bg-purple-600 disabled:opacity-40 disabled:hover:bg-purple-500 text-white w-10 h-10 flex items-center justify-center rounded-xl transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

          {quota && (
            <p className="text-[11px] text-gray-400 leading-relaxed">
              {quota.remaining > 0
                ? <>امروز {num(quota.remaining)} تحلیل از {num(quota.limit)} تحلیلِ رایگانت باقی مانده.</>
                : <>سهمیه‌ی امروزت تمام شد. فردا {num(quota.limit)} تحلیل تازه داری.</>}
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
