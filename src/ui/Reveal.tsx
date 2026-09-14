/**
 * Goldemy — آشکار شدنِ نرمِ بخش‌ها هنگامِ اسکرول
 *
 * بخش وقتی وارد دید می‌شود کمی از پایین بالا می‌آید و روشن می‌شود — یک‌بار،
 * نه هر بار که کاربر بالا و پایین می‌رود.
 *
 * ⚠️ **محتوا پیش‌فرض دیده می‌شود.** کلاسِ «پنهان» فقط وقتی اضافه می‌شود که
 * IntersectionObserver واقعاً در دسترس است و JS اجرا شده؛ خزنده، مرورگرِ قدیمی
 * و کاربرِ reduced-motion همه محتوای کامل را بی‌انیمیشن می‌بینند. صفحه‌ی فرود
 * متنِ سرور-رندر دارد (سئو) و هیچ‌کدامش نباید پشتِ یک انیمیشن گیر بیفتد.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'static' | 'hidden' | 'shown'>('static');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    // اگر همین حالا در دید است (بالای صفحه)، اصلاً پنهانش نکن — پرشِ اولیه نه.
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.9) return;
    setState('hidden');
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setState('shown'); io.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${state === 'hidden' ? 'reveal-hidden' : state === 'shown' ? 'reveal-shown' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
