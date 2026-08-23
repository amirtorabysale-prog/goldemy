/**
 * Goldemy — گفتگو با مربی
 *
 * پیش‌تر JSX درون‌خطی داخل MainApp بود؛ جدا شدنش رفتاری را عوض نکرد.
 *
 * ⚠️ حافظه‌ی معاملاتی (الگوها و تعهد) عمداً *بالای* پنجره‌ی گفتگو می‌نشیند:
 * کاربر باید اول ببیند مربی درباره‌ی او چه می‌داند، بعد سؤال بپرسد. جای این
 * دو را عوض نکن.
 *
 * ⚠️ scrollRef از بالا می‌آید چون افکتِ اسکرول‌به‌پایین در MainApp زندگی
 * می‌کند و با هر پیام تازه اجرا می‌شود.
 */

import type { RefObject } from 'react';
import { Brain, MessageCircle, Send } from 'lucide-react';

import { CommitmentCard } from '../coach/Commitment';
import { MentorMessage } from '../coach/MentorMessage';
import { PatternsPanel } from '../coach/Patterns';
import { HugoAvatar } from '../hugo/HugoAvatar';
import { AI_STARTERS } from '../lib/constants';
import type { AiChatMessage, CommitmentState, PatternsState } from '../types';

export function Mentor({
  patterns,
  commitment,
  acceptRule,
  acceptingRule,
  scrollRef,
  messages,
  input,
  onInputChange,
  loading,
  onSend,
}: {
  patterns: PatternsState | null;
  commitment: CommitmentState | null;
  acceptRule: (patternId: string) => void;
  acceptingRule: boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
  messages: AiChatMessage[];
  input: string;
  onInputChange: (value: string) => void;
  loading: boolean;
  /** بدون آرگومان یعنی «متن داخل ورودی را بفرست»؛ با آرگومان یعنی یک پیشنهاد آماده. */
  onSend: (preset?: string) => void;
}) {
  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto">
      {/* حافظه‌ی معاملاتی *قبل* از پنجره‌ی گفتگو می‌آید: کاربر باید اول
          ببیند مربی درباره‌ی او چه می‌داند، بعد سؤال بپرسد. */}
      {patterns && (
        <div className="mb-4 space-y-3">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-purple-400" />
            <h3 className="text-sm font-bold text-white">مربی درباره‌ی تو چه می‌داند</h3>
          </div>
          {/* تعهد فعال بالای همه می‌آید: اولین چیزی که مربی در گفتگو
              پیش می‌کشد، باید اولین چیزی هم باشد که کاربر می‌بیند. */}
          {commitment?.evaluation && <CommitmentCard evaluation={commitment.evaluation} />}
          <PatternsPanel
            state={patterns}
            onAccept={commitment?.commitment ? undefined : acceptRule}
            accepting={acceptingRule}
            activePattern={commitment?.commitment?.patternId ?? null}
          />
        </div>
      )}

      <div className="bg-[#1e222d] border border-[#2a2e39] p-4 rounded-t-2xl flex items-center gap-3">
        <div className="bg-purple-500/20 p-2 rounded-lg"><MessageCircle className="text-purple-400 w-5 h-5"/></div>
        <div>
          <h3 className="text-sm font-bold text-white">گفتگو با مربی هوشمند</h3>
          <p className="text-[11px] text-gray-400">سوالات معاملاتی خود را بپرسید</p>
        </div>
      </div>
      <div ref={scrollRef} className="flex-1 bg-[#131722] border-x border-[#2a2e39] p-4 overflow-y-auto space-y-4">
        {messages.length === 0 ? (
          <div className="py-8 space-y-5">
            <div className="text-center space-y-2">
              {/* همان هوگویی که در کل سایت کنار کاربر است — نه یک آیکن
                  عمومی. اگر چهره‌اش این‌جا فرق می‌کرد، کاربر با دو
                  «مربی» طرف می‌شد. */}
              <div className="w-20 h-20 mx-auto flex items-center justify-center">
                <HugoAvatar mood="happy" size={76} />
              </div>
              <h4 className="text-sm font-bold text-white">سلام، من هوگوام</h4>
              <p className="text-[11px] text-gray-400 max-w-sm mx-auto leading-relaxed">
                رفتار معاملاتی‌ات را می‌بینم و بر اساس همان راهنمایی‌ات می‌کنم. از یکی از این‌ها شروع کن یا خودت بپرس.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 max-w-lg mx-auto">
              {AI_STARTERS.map((s) => (
                <button
                  key={s}
                  onClick={() => onSend(s)}
                  className="text-right bg-[#1e222d] hover:bg-[#2a2e39] border border-[#2a2e39] hover:border-purple-500/40 rounded-xl p-3 text-[11px] text-gray-300 hover:text-white transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map(msg => (
            msg.role === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[75%] p-3 rounded-2xl rounded-tl-sm text-xs leading-relaxed bg-amber-500/20 text-amber-100 border border-amber-500/30">
                  {msg.content}
                </div>
              </div>
            ) : (
              <MentorMessage key={msg.id} msg={msg} onFollowUp={onSend} />
            )
          ))
        )}
        {loading && (
          <div className="flex gap-2.5 items-center">
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-full w-8 h-8 flex items-center justify-center shrink-0 overflow-hidden">
              <HugoAvatar mood="thinking" size={28} />
            </div>
            <div className="bg-[#1e222d] border border-[#2a2e39] rounded-2xl rounded-tr-sm px-3.5 py-3 flex gap-1">
              {[0, 150, 300].map((delay) => (
                <span key={delay} className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="bg-[#1e222d] border border-[#2a2e39] p-3 rounded-b-2xl flex gap-2">
        <input type="text" value={input} onChange={(e) => onInputChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSend()} placeholder="مثلاً: چطور ترس از معامله رو کنترل کنم؟" className="flex-1 bg-[#131722] border border-[#2a2e39] rounded-xl px-4 text-xs text-white outline-none focus:border-purple-500/50" />
        <button onClick={() => onSend()} disabled={loading || !input.trim()} className="bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white w-12 h-12 flex items-center justify-center rounded-xl transition-colors cursor-pointer"><Send className="w-4 h-4"/></button>
      </div>
    </div>
  );
}
