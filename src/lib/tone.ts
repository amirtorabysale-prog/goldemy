/**
 * Goldemy — رنگِ جهت: سود، زیان، و **صفر**
 *
 * ⚠️ صفر نه سود است نه زیان. تا امروز سیزده جای سایت رنگ را با `>= 0` تصمیم
 * می‌گرفتند، پس «سود/زیان: 0» سبز نشان داده می‌شد و «تغییر امروز: 0.00٪» هم —
 * یعنی کاربری که هنوز حتی یک معامله نبسته، صفحه‌اش را سبزِ «در سود» می‌دید.
 * سبز و قرمز در این محصول مقدس‌اند (CLAUDE.md) و فقط جهتِ واقعی را می‌گویند.
 *
 * هر عددی که علامتش رنگ می‌گیرد از همین‌جا رنگ بگیرد، نه از یک سه‌تاییِ
 * درون‌خطی — وگرنه چهاردهمین جا دوباره `>= 0` می‌نویسد.
 */

export type Direction = 'up' | 'down' | 'flat';

export function directionOf(value: number | null | undefined): Direction {
  const n = Number(value) || 0;
  return n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
}

/** کلاسِ رنگِ متن. پیش‌فرض‌ها همان توکن‌های متنی‌اند (down-text، نه down). */
export function signTone(
  value: number | null | undefined,
  tones: { up?: string; down?: string; flat?: string } = {},
): string {
  const { up = 'text-up', down = 'text-down-text', flat = 'text-ink-2' } = tones;
  const d = directionOf(value);
  return d === 'up' ? up : d === 'down' ? down : flat;
}
