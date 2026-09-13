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
import { signTone } from '../lib/tone';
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
        className="relative w-full sm:max-w-lg bg-surface-raised border border-line rounded-t-2xl sm:rounded-2xl z-10 flex flex-col max-h-[88vh]"
      >
        <div className="shrink-0 p-5 pb-3.5 border-b border-line">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-ai/10 border border-ai/30 flex items-center justify-center overflow-hidden">
                <HugoAvatar mood={loading ? 'thinking' : 'idle'} size={30} />
              </div>
              <div>
                <h3 className="text-sm font-black text-ink leading-tight flex items-center gap-1.5">
                  نقدِ هوگو <Sparkles className="h-3.5 w-3.5 text-ai-text" />
                </h3>
                <p className="text-[11px] text-muted">روی کلِ این تلاش — برنامه، تحلیل و معاملات</p>
              </div>
            </div>
            <button onClick={() => !loading && onClose()} className="p-1 text-muted hover:text-ink cursor-pointer"><X className="h-4 w-4" /></button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-surface border border-line/60 rounded-lg px-3 py-2 text-[11px] font-mono">
            <span className="text-info">نمره {num(score)}</span>
            <span className={`font-bold mr-auto ${signTone(pnl)}`}>
              سود/زیان {num(pnl)} ت
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {turns.map((turn, i) => (
            <div key={i} className="space-y-2.5">
              {turn.question && (
                <div className="flex justify-end">
                  <div className="bg-brand/10 border border-brand/25 text-brand rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-[11px] max-w-[85%] leading-relaxed">
                    {turn.question}
                  </div>
                </div>
              )}
              <AnalysisText text={turn.content} />
              {i < turns.length - 1 && <div className="h-px bg-line" />}
            </div>
          ))}

          {loading && <MentorThinking />}

          {error && (
            <div className="bg-down/10 border border-down/25 rounded-xl px-3.5 py-2.5 space-y-2">
              <p className="text-down-text text-[11px] leading-relaxed">{error}</p>
              {quota?.remaining !== 0 && (
                <button
                  onClick={() => request(null)}
                  disabled={loading}
                  className="text-[11px] font-bold text-down-text hover:text-ink underline underline-offset-2 cursor-pointer disabled:opacity-50"
                >
                  دوباره تلاش کن
                </button>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-line p-4 space-y-2.5">
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && question.trim() && !loading) request(question.trim()); }}
              maxLength={300}
              disabled={loading}
              placeholder="سؤالی درباره‌ی این تلاش داری؟"
              className="flex-1 min-w-0 bg-surface border border-line rounded-xl px-3.5 py-2.5 text-[11px] text-ink outline-none focus:border-ai/50 transition-colors placeholder:text-muted disabled:opacity-50"
            />
            <button
              onClick={() => request(question.trim())}
              disabled={loading || !question.trim()}
              className="shrink-0 bg-ai hover:bg-ai disabled:opacity-40 disabled:hover:bg-ai text-ink w-10 h-10 flex items-center justify-center rounded-xl transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

          {quota && (
            <p className="text-[11px] text-muted leading-relaxed">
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
