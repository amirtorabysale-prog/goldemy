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
import { HugoPortrait } from '../hugo/HugoPortrait';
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
    <div className="workspace-page mentor-page">
      <header className="mentor-heading">
        <p className="workspace-eyebrow">مربی شخصی تو</p>
        <h2 className="text-display text-ink">هر گفت‌وگو، یک تصمیم آگاهانه‌تر</h2>
        <p className="text-sm text-ink-2 mt-3 leading-7">با هوگو درباره‌ی معامله‌ها، عادت‌ها و قدم بعدی‌ات صحبت کن.</p>
      </header>
      {/* حافظه‌ی معاملاتی *قبل* از پنجره‌ی گفتگو می‌آید: کاربر باید اول
          ببیند مربی درباره‌ی او چه می‌داند، بعد سؤال بپرسد. */}
      {patterns && (
        <section className="mentor-memory" aria-label="حافظه معاملاتی">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-ai-text" />
            <h3 className="text-sm font-bold text-ink">مربی درباره‌ی تو چه می‌داند</h3>
          </div>
          {/* تعهد فعال بالای همه می‌آید: اولین چیزی که مربی در گفتگو
              پیش می‌کشد، باید اولین چیزی هم باشد که کاربر می‌بیند. */}
          {commitment?.evaluation && <CommitmentCard evaluation={commitment.evaluation} />}
          <div className="mentor-patterns">
          <PatternsPanel
            state={patterns}
            onAccept={commitment?.commitment ? undefined : acceptRule}
            accepting={acceptingRule}
            activePattern={commitment?.commitment?.patternId ?? null}
          />
          </div>
        </section>
      )}

      <section className="mentor-conversation" aria-label="گفتگو با هوگو">
      <div className="mentor-chat-heading flex items-center gap-3">
        <div className="bg-ai/20 p-2 rounded-lg"><MessageCircle className="text-ai-text w-5 h-5"/></div>
        <div>
          <h3 className="text-sm font-bold text-ink">گفتگو با مربی هوشمند</h3>
          <p className="text-[11px] text-muted">از تجربه‌های معاملاتی‌ات بپرس</p>
        </div>
      </div>
      <div ref={scrollRef} className="mentor-messages space-y-6">
        {messages.length === 0 ? (
          <div className="mentor-welcome space-y-6">
            <div className="text-center space-y-2">
              {/* همان هوگویی که در کل سایت کنار کاربر است — نه یک آیکن
                  عمومی. اگر چهره‌اش این‌جا فرق می‌کرد، کاربر با دو
                  «مربی» طرف می‌شد. */}
              <HugoPortrait pose="chatty" size={112} className="mx-auto" />
              <h4 className="text-sm font-bold text-ink">سلام، من هوگوام</h4>
              <p className="text-sm text-ink-2 max-w-md mx-auto leading-7">
                رفتار معاملاتی‌ات را می‌بینم و بر اساس همان راهنمایی‌ات می‌کنم. از یکی از این‌ها شروع کن یا خودت بپرس.
              </p>
            </div>
            <div className="mentor-starters">
              {AI_STARTERS.map((s) => (
                <button
                  key={s}
                  onClick={() => onSend(s)}
                  disabled={loading}
                  className="mentor-starter"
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
                <div className="mentor-user-message">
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
            <div className="bg-ai/10 border border-ai/30 rounded-full w-8 h-8 flex items-center justify-center shrink-0 overflow-hidden">
              <HugoAvatar mood="thinking" size={28} />
            </div>
            <div className="bg-surface-raised border border-line rounded-2xl rounded-tr-sm px-3.5 py-3 flex gap-1">
              {[0, 150, 300].map((delay) => (
                <span key={delay} className="w-1.5 h-1.5 bg-ai rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
              ))}
            </div>
          </div>
        )}
      </div>
      <form className="mentor-composer" onSubmit={(e) => { e.preventDefault(); if (!loading && input.trim()) onSend(); }}>
        <input type="text" value={input} onChange={(e) => onInputChange(e.target.value)} aria-label="پیام به هوگو" placeholder="مثلاً: چطور ترس از معامله رو کنترل کنم؟" className="mentor-input" />
        <button type="submit" aria-label="ارسال پیام" disabled={loading || !input.trim()} className="bg-ai hover:bg-ai disabled:opacity-50 text-ink w-12 h-12 flex items-center justify-center rounded-xl transition-colors cursor-pointer"><Send className="w-4 h-4"/></button>
      </form>
      </section>
    </div>
  );
}

