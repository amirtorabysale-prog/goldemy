/**
 * Goldemy — الگوهای رفتاری
 *
 * الگوها سمت سرور و کاملاً قطعی تشخیص داده می‌شوند
 * (server/services/patterns.js) و فقط پس از تکرار در چند معامله‌ی مستقل گزارش
 * می‌شوند — یک اشتباه هیچ‌وقت برچسب نمی‌سازد.
 */

import { motion } from 'motion/react';
import { CheckCircle2, Brain, Target, Star, Zap } from 'lucide-react';

import type { TradePattern, PatternsState } from '../types';
import { num } from '../lib/format';

export function PatternCard({ pattern }: { pattern: TradePattern }) {
  const positive = !!pattern.positive;
  // شدت به ضخامت نوار کناری ترجمه می‌شود: چیزی که بیشتر می‌سوزاند، پررنگ‌تر دیده شود.
  const accent = positive ? '#10b981' : pattern.severity >= 0.7 ? '#ef4444' : pattern.severity >= 0.45 ? '#f59e0b' : '#8e929e';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="relative rounded-xl border border-[#2a2e39] bg-[#1e222d] p-3.5 pr-4 overflow-hidden"
    >
      <span className="absolute inset-y-0 right-0 w-1" style={{ background: accent }} />
      <div className="flex items-center gap-2">
        {positive ? <Star className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                  : <Zap className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />}
        <span className="text-[11px] font-black" style={{ color: accent }}>{pattern.title}</span>
      </div>
      <p className="text-[11px] text-gray-200 leading-relaxed mt-2">{pattern.detail}</p>
      <p className="text-[11px] text-gray-400 leading-relaxed mt-2 border-r-2 border-[#2a2e39] pr-2">{pattern.rule}</p>
    </motion.div>
  );
}

export function PatternsPanel({ state, onAccept, accepting, activePattern }: {
  state: PatternsState; onAccept?: (patternId: string) => void; accepting?: boolean;
  /** اگر تعهد فعالی روی همین الگو هست، کارت قانون تکراری می‌شود و نشان داده نمی‌شود. */
  activePattern?: string | null;
}) {
  if (!state.ready) {
    return (
      <div className="rounded-xl border border-[#2a2e39] bg-[#1e222d] p-4 text-center space-y-2">
        <Brain className="h-6 w-6 text-gray-400 mx-auto" />
        <p className="text-[11px] text-gray-300 font-bold">حافظه‌ی معاملاتی هنوز خالی است</p>
        {/* ⚠️ صادقانه گفته می‌شود چند معامله لازم است. مربی‌ای که از سه معامله
            نتیجه‌گیری کند بدتر از مربی ساکت است، چون کاربر رویش تصمیم می‌گیرد. */}
        <p className="text-[11px] text-gray-400 leading-relaxed">
          {num(state.needed)} معامله‌ی بسته‌شده‌ی دیگر لازم است تا الگوهای واقعی‌ات پیدا شوند.
          تا آن‌وقت هیچ ادعایی درباره‌ی رفتارت نمی‌کنیم.
        </p>
      </div>
    );
  }

  if (state.patterns.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-center space-y-2">
        <CheckCircle2 className="h-6 w-6 text-emerald-400 mx-auto" />
        <p className="text-[11px] text-emerald-400 font-bold">الگوی مشکل‌سازی پیدا نشد</p>
        <p className="text-[11px] text-gray-400 leading-relaxed">در معاملات اخیرت هیچ عادت زیان‌بارِ تکرارشونده‌ای نبود.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {state.weeklyRule && state.weeklyRule.from !== activePattern && (
        <div className="rounded-xl border border-amber-500/35 bg-gradient-to-l from-amber-500/10 to-transparent p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-400">
            <Target className="h-3.5 w-3.5" />
            <span className="text-[11px] font-black">قانون این هفته‌ات</span>
          </div>
          <p className="text-sm text-gray-100 font-bold leading-relaxed">{state.weeklyRule.rule}</p>
          <p className="text-[11px] text-gray-400">از روی الگوی «{state.weeklyRule.title}» در تاریخچه‌ی خودت</p>
          {/* پذیرفتن قانون، آن را به تعهدِ سنجیده‌شده تبدیل می‌کند. بدون این دکمه،
              قانون فقط یک جمله‌ی خواندنی است و هیچ‌کس پیگیرش نمی‌شود. */}
          {onAccept && (
            <button
              onClick={() => onAccept(state.weeklyRule!.from)}
              disabled={accepting}
              className="w-full mt-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-900 text-[11px] font-black transition-colors cursor-pointer"
            >
              {accepting ? 'در حال ثبت…' : 'قبول می‌کنم — پیگیرم باش'}
            </button>
          )}
        </div>
      )}
      <div className="space-y-2">
        {state.patterns.map((p) => <PatternCard key={p.id} pattern={p} />)}
      </div>
    </div>
  );
}

