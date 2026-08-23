/**
 * Goldemy — نمایش عدد با واحدش
 *
 * سه قاعده‌ی سیستم طراحی را یکجا اعمال می‌کند تا در هر کارت از نو نوشته نشوند:
 *   ۱. عدد پررنگ‌تر از واحد است — چشم اول عدد را می‌گیرد
 *   ۲. واحد کوچک‌تر و کم‌رنگ‌تر، ولی همیشه حاضر
 *   ۳. tabular-nums، تا با هر تیکِ قیمت چیدمان دور و بر تکان نخورد
 *
 * ⚠️ واحد هرگز مخفف نمی‌شود. «تومان» است، نه «ت».
 *
 * ⚠️ عدد به‌صورت رشته‌ی از پیش قالب‌بندی‌شده گرفته می‌شود، نه number خام. دلیلش
 * این است که انتخابِ قالب (گرد، دو رقم اعشار، با علامت) تصمیمِ جای فراخوانی
 * است نه این کامپوننت — همان توابع src/lib/format.ts.
 */

type Size = 'data' | 'heading' | 'title' | 'display';

/** اندازه‌ی واحد یک پله زیر عدد می‌ماند، در هر مقیاسی. */
const SIZE: Record<Size, { value: string; unit: string }> = {
  data:    { value: 'text-data',    unit: 'text-[11px]' },
  heading: { value: 'text-heading', unit: 'text-caption' },
  title:   { value: 'text-title',   unit: 'text-caption' },
  display: { value: 'text-display', unit: 'text-body' },
};

export function Numeric({ value, unit, size = 'data', tone, className = '' }: {
  /** رشته‌ی قالب‌بندی‌شده — از formatPrice، formatGram، … */
  value: string;
  /** واحد کامل. خالی بگذار اگر عدد واحد ندارد (مثل تعداد). */
  unit?: string;
  size?: Size;
  /** کلاس رنگ عدد. واحد همیشه خنثی می‌ماند تا با عدد رقابت نکند. */
  tone?: string;
  className?: string;
}) {
  const s = SIZE[size];
  return (
    <span className={`inline-flex items-baseline gap-1 ${className}`}>
      {/* dir=ltr روی خودِ عدد: رقم‌ها و جداکننده‌ها لاتین‌اند و در متن RTL
          بدون این، علامت منفی به سمت اشتباه می‌پرد. */}
      <span dir="ltr" className={`tnum ${s.value} ${tone ?? ''}`}>{value}</span>
      {unit && <span className={`${s.unit} text-muted font-normal`}>{unit}</span>}
    </span>
  );
}
