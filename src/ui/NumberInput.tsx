/**
 * Goldemy — ورودیِ عددی با ارقامِ لاتین
 *
 * 🐛 **`<input type="number">` روی کرومِ فارسی ارقامِ فارسی نشان می‌دهد و
 * `lang="en"` جلویش را نمی‌گیرد.** کروم ارقامِ این ورودی را از زبانِ *مرورگر*
 * محلی می‌کند، نه از `lang` ِ المان — با کرومِ `--lang=fa` آزموده شد: `lang="en"`،
 * `lang="en-US"` و `lang="en"` روی والد هر سه «۱۰۰۰۰۰۰» کشیدند؛ فقط
 * `type="text"` «1000000» کشید. راه‌حلِ قبلی (`lang="en"` روی هر ورودی) با تستِ
 * سبز، باگ را سرِ جایش گذاشته بود.
 *
 * پس ورودی متنی است با صفحه‌کلیدِ عددی (`inputMode="decimal"`)، و رقمِ فارسی
 * یا عربی که کاربر تایپ کند همان لحظه لاتین می‌شود — کسی که با صفحه‌کلیدِ فارسی
 * «۲۵» می‌زند نباید با ورودیِ خالی روبه‌رو شود.
 *
 * ⚠️ `min`/`max`/`step` روی ورودیِ متنی کاری نمی‌کنند؛ مرزها را خودِ فرم می‌سنجد
 * (همه‌ی جاهای استفاده از قبل همین کار را می‌کردند، چون ورودیِ عددی هم تایپِ
 * بیرون از مرز را قبول می‌کند).
 */

import type { ChangeEvent, InputHTMLAttributes } from 'react';
import { toLatinNumber } from '../lib/latinNumber';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'min' | 'max' | 'step'> & {
  min?: number | string;
  max?: number | string;
  step?: number | string;
};

export function NumberInput({ onChange, min, max, step, ...props }: Props) {
  void min; void max; void step;
  return (
    <input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      onChange={(e: ChangeEvent<HTMLInputElement>) => {
        const clean = toLatinNumber(e.target.value);
        if (clean !== e.target.value) e.target.value = clean;
        onChange?.(e);
      }}
    />
  );
}
