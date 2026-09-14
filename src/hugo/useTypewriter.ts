/**
 * Goldemy — تایپِ حرف‌به‌حرفِ هوگو
 *
 * چرا هوکِ جدا: هر جایی که بخواهد جمله‌ی هوگو را با افکتِ تایپ نشان دهد باید
 * همین رفتار را داشته باشد — مکث سرِ نقطه/علامتِ سؤال، احترام به
 * prefers-reduced-motion، و بازنشانیِ تمیز وقتی جمله عوض می‌شود.
 *
 * ⚠️ با هر حرفِ آشکارشده — و نه هر رندر — `onTick` صدا زده می‌شود. اگر به‌جایش
 * در خودِ رندر صدا پخش می‌شد، هر رندرِ اضافیِ React یک تیکِ صوتیِ تکراری
 * می‌ساخت.
 */
import { useEffect, useRef, useState } from 'react';

const SENTENCE_END = /[.!؟?؛]/;

export interface UseTypewriterOptions {
  /** false یعنی کل متن یک‌جا نشان داده شود — برای prefers-reduced-motion یا حالتِ ساکت. */
  enabled?: boolean;
  /** میلی‌ثانیه بین هر حرف. */
  speed?: number;
  /** مکثِ اضافه بعد از پایانِ یک جمله (روی نقطه/تعجب/سؤال/؛). */
  pause?: number;
  /** جدا از متن — تغییرش تایپ را از نو شروع می‌کند، حتی اگر متن عیناً تکرار شده باشد. */
  resetKey?: string | number;
  onTick?: (ch: string) => void;
  onDone?: () => void;
}

export function useTypewriter(text: string, {
  enabled = true,
  speed = 26,
  pause = 420,
  resetKey,
  onTick,
  onDone,
}: UseTypewriterOptions = {}) {
  const [shown, setShown] = useState(() => (enabled ? '' : text));
  const [done, setDone] = useState(() => !enabled);
  const onTickRef = useRef(onTick);
  const onDoneRef = useRef(onDone);
  onTickRef.current = onTick;
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!enabled) {
      setShown(text);
      setDone(true);
      return;
    }

    const chars = Array.from(text);
    setShown('');
    setDone(chars.length === 0);
    if (chars.length === 0) return;

    let cancelled = false;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      if (cancelled) return;
      i += 1;
      setShown(chars.slice(0, i).join(''));

      const lastChar = chars[i - 1];
      // فاصله هم ضربه است (اسپیس‌بار)؛ صدا خودش تصمیم می‌گیرد چطور — فقط خطِ تازه نه.
      if (lastChar && lastChar !== '\n') onTickRef.current?.(lastChar);

      if (i >= chars.length) {
        setDone(true);
        onDoneRef.current?.();
        return;
      }
      const extra = SENTENCE_END.test(lastChar ?? '') ? pause : 0;
      timer = setTimeout(step, speed + extra);
    };

    timer = setTimeout(step, speed);
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, enabled, speed, pause, resetKey]);

  return { shown, done };
}
