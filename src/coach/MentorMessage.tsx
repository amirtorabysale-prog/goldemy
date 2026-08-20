/**
 * Goldemy — پیام‌های مربی هوشمند
 *
 * محتوای غنی (بلوک‌های تصویری، سنجه‌های روانی، پرسش پیگیری) از سرور می‌آید و
 * اینجا فقط رندر می‌شود.
 */

import { Brain, MessageCircle } from 'lucide-react';

import type { AiChatMessage } from '../types';
import { HugoAvatar } from '../hugo/HugoAvatar';

/**
 * متن تحلیل مربی — تیترهای بخش‌ها با **ستاره** می‌آیند.
 * عمداً یک کتابخانه‌ی مارک‌داون اضافه نشده: تنها چیزی که مدل تولید می‌کند همین
 * پررنگ‌کردنِ تیتر است، و یک وابستگی جدید برای این کار توجیهی ندارد.
 */
export function AnalysisText({ text }: { text: string }) {
  return (
    <div className="text-xs leading-loose text-gray-200 space-y-2">
      {text.split('\n').filter((l) => l.trim()).map((line, i) => (
        <p key={i}>
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith('**') && part.endsWith('**')
              ? <span key={j} className="font-black text-purple-300">{part.slice(2, -2)}</span>
              : <span key={j}>{part}</span>
          )}
        </p>
      ))}
    </div>
  );
}

export function MentorMessage({ msg, onFollowUp }: { msg: AiChatMessage; onFollowUp: (q: string) => void }) {
  const psych = msg.psychMetrics;
  const blocks = msg.visualBlocks || [];

  return (
    <div className="flex gap-2.5 justify-start">
      <div className="bg-purple-500/10 border border-purple-500/30 rounded-full w-8 h-8 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
        <HugoAvatar mood="idle" size={28} animated={false} />
      </div>
      <div className="max-w-[85%] space-y-2">
        <div className="bg-[#1e222d] text-gray-200 border border-[#2a2e39] p-3.5 rounded-2xl rounded-tr-sm text-xs leading-loose whitespace-pre-wrap">
          {msg.content}
        </div>

        {blocks.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {blocks.map((b, i) => (
              <div key={i} className="bg-[#131722] border border-[#2a2e39] rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-sm">{b.icon}</span>
                  <span className="text-[11px] font-bold text-white">{b.title}</span>
                </div>
                <p className="text-[11px] text-gray-400 leading-relaxed">{b.content}</p>
              </div>
            ))}
          </div>
        )}

        {psych?.advice && (
          <div className="bg-purple-500/5 border border-purple-500/25 rounded-xl p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5"><Brain className="h-3.5 w-3.5" /> وضعیت روانی: {psych.emotion}</span>
              <span className="text-[11px] font-mono text-purple-300">{psych.score}</span>
            </div>
            <div className="h-1.5 bg-[#131722] rounded-full overflow-hidden">
              <div className="h-full bg-purple-400 rounded-full transition-all" style={{ width: `${Math.min(Math.max(psych.score, 0), 100)}%` }} />
            </div>
            <p className="text-[11px] text-gray-300 leading-relaxed">{psych.advice}</p>
          </div>
        )}

        {msg.followUpQuestion && (
          <button
            onClick={() => onFollowUp(msg.followUpQuestion!)}
            className="text-right w-full bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] hover:border-purple-500/40 rounded-xl p-2.5 text-[11px] text-gray-400 hover:text-purple-300 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <MessageCircle className="h-3 w-3 shrink-0" />
            <span>{msg.followUpQuestion}</span>
          </button>
        )}
      </div>
    </div>
  );
}

