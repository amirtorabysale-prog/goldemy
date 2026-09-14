/**
 * Goldemy — عددی که با هر تیک، فقط رقم‌های عوض‌شده‌اش چشمک می‌زند
 *
 * همان کاری که دفترِ سفارش و نوارِ قیمتِ بایننس می‌کند: وقتی قیمت از
 * 22,890,871 به 22,891,204 می‌رود، «22,89» ثابت می‌ماند و فقط «1,204» یک لحظه
 * سبز می‌شود. چشم بدونِ خواندنِ کلِ عدد می‌فهمد *چه مقدار* و *به کدام جهت*
 * عوض شد.
 *
 * ⚠️ سبز و قرمز این‌جا مجازند چون جهتِ واقعیِ قیمت‌اند (CLAUDE.md). برای عددی
 * که جهتِ بازار نیست (امتیاز، تعداد) این کامپوننت را استفاده نکن.
 *
 * ⚠️ رنگ با keyframe ِ CSS می‌آید و فقط حالتِ *شروع* دارد (`from`)؛ برگشت به
 * رنگِ عادیِ همان متن خودکار است. با `key` روی شمارنده، هر تیکِ تازه انیمیشن را
 * از اول شروع می‌کند حتی اگر تیکِ قبلی هنوز تمام نشده باشد.
 */

import { useEffect, useRef, useState } from 'react';

import { num } from '../lib/format';

export function FlashNumber({
  value,
  format = (n: number) => num(n),
  className = '',
}: {
  value: number | null | undefined;
  format?: (n: number) => string;
  className?: string;
}) {
  const prev = useRef<number | null>(null);
  const [flash, setFlash] = useState<{ dir: 'up' | 'down'; from: number; n: number } | null>(null);

  const text = value == null || Number.isNaN(value) ? '---' : format(value);

  useEffect(() => {
    if (value == null || Number.isNaN(value)) return;
    const before = prev.current;
    prev.current = value;
    // ⚠️ اولین مقدار چشمک نمی‌زند: «رسیدنِ داده» حرکتِ قیمت نیست.
    if (before == null || before === value) return;
    const a = format(before);
    const b = format(value);
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    // جداکننده‌ی هزارگان را جزوِ بخشِ ثابت نگذار — «22,89|1,204» نه «22,891,|204».
    while (i > 0 && !/\d/.test(b[i - 1] ?? '')) i--;
    setFlash((f) => ({ dir: value > before ? 'up' : 'down', from: i, n: (f?.n ?? 0) + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (!flash || flash.from >= text.length) {
    return <span className={`tnum ${className}`} dir="ltr">{text}</span>;
  }

  return (
    <span className={`tnum ${className}`} dir="ltr">
      {text.slice(0, flash.from)}
      <span key={flash.n} className={flash.dir === 'up' ? 'flash-up' : 'flash-down'}>{text.slice(flash.from)}</span>
    </span>
  );
}
