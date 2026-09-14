/**
 * Goldemy — گفتگو با مربی
 *
 * پیش‌تر داخل MainApp زندگی می‌کرد. هیچ‌جای دیگری از محصول به این state دست
 * نمی‌زند، پس دلیلی نداشت در فایلی بماند که همه‌چیز در آن است.
 *
 * ⚠️ تاریخچه فقط وقتی از سرور خوانده می‌شود که کاربر وارد صفحه‌ی مربی شود و
 * گفتگو خالی باشد. اگر شرط `messages.length === 0` را برداری، هر بار برگشتن
 * به صفحه، تاریخچه دوباره روی پیام‌های همین نشست نوشته می‌شود.
 *
 * ⚠️ اسکرول‌به‌پایین به `loading` هم وابسته است نه فقط به پیام‌ها: نشانگر «در
 * حال نوشتن» خودش ارتفاع دارد و بدون این، پاسخ تازه زیر تای صفحه گم می‌شود.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { BACKEND_URL } from '../lib/constants';
import type { RouteId } from '../router';
import type { AiChatMessage, UserState } from '../types';

export function useAiChat({ route, authToken, userState }: {
  route: RouteId;
  authToken: string;
  userState: UserState | null;
}) {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (route === 'ai-mentor' && messages.length === 0) {
      const fetchHistory = async () => {
        try {
          const token = authToken || localStorage.getItem('goldemy_auth_token');
          const res = await fetch(`${BACKEND_URL}/api/ai-mentor/history`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            if (data.history && data.history.length > 0) {
              setMessages(data.history);
            }
          }
        } catch (e) {
          console.error("Failed to fetch chat history");
        }
      };
      fetchHistory();
    }
  }, [route, messages.length, authToken]);

  // با هر پیام جدید تا انتها اسکرول شود، وگرنه پاسخ تازه زیر تای صفحه گم می‌شود.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const send = useCallback(async (preset?: string) => {
    const raw = preset ?? input;
    if (!raw.trim() || loading) return;
    const text = raw.trim();
    const userMsg: AiChatMessage = { id: 'msg_' + Date.now(), role: 'user', content: text, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const token = authToken || localStorage.getItem('goldemy_auth_token');
      const res = await fetch(`${BACKEND_URL}/api/ai-mentor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ userMessage: text, userDNA: userState?.tradingDNA || {}, chatHistory: messages.slice(-10) })
      });

      if (!res.ok) throw new Error('Network Error');
      const data = await res.json();

      const responseContent = data.uiResponse?.shortAnswer || data.shortAnswer || data.message || 'پاسخ هوش مصنوعی دریافت شد.';
      const visuals = data.uiResponse?.visualBlocks || data.visualBlocks || [];
      const psych = data.uiResponse?.psychMetrics || data.psychMetrics || null;
      const followUp = data.uiResponse?.followUpQuestion || null;

      setMessages(prev => [...prev, { id: 'msg_' + Date.now() + '_m', role: 'mentor', content: responseContent, visualBlocks: visuals, psychMetrics: psych, followUpQuestion: followUp, timestamp: Date.now() }, ]);
    } catch (err) {
      setMessages(prev => [...prev, { id: 'err_' + Date.now(), role: 'mentor', content: 'جوابِ مربی نرسید — مشکل از اتصال یا سمتِ ما بود، نه از سؤالِ تو. چند لحظه بعد دوباره بفرست.', timestamp: Date.now() }]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, authToken, userState, messages]);

  return { messages, input, setInput, loading, scrollRef, send };
}
