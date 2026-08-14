/**
 * موتور عمومی Rubric برای تمرین‌های بعدی Goldemy. هر معیار عددی، قطعی و سمت
 * سرور است؛ criteria پاسخ مرجع را نگه می‌دارد و هرگز به کلاینت داده نمی‌شود.
 */
export const PRACTICE_KINDS = [
  'support-resistance', 'channel', 'valid-breakout', 'entry',
  'stop-loss', 'take-profit', 'position-size',
];

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

export function scoreRubric(submission = {}, criteria = {}) {
  const rubric = Array.isArray(criteria.rubric) ? criteria.rubric : [];
  if (!rubric.length) throw new Error('RUBRIC_REQUIRED');
  const breakdown = {};
  let weighted = 0; let totalWeight = 0;
  for (const row of rubric) {
    const key = String(row.key ?? '');
    const expected = Number(row.expected); const actual = Number(submission[key]);
    const tolerance = Math.max(0, Number(row.tolerance) || 0);
    const weight = Math.max(0, Number(row.weight) || 1);
    const distance = Number.isFinite(actual) && Number.isFinite(expected) ? Math.abs(actual - expected) : Infinity;
    const score = distance === 0 ? 100 : tolerance > 0 ? clamp(100 * (1 - distance / tolerance)) : 0;
    breakdown[key] = { score, weight, label: String(row.labelFa ?? key) };
    weighted += score * weight; totalWeight += weight;
  }
  const score = totalWeight ? clamp(weighted / totalWeight) : 0;
  const feedback = Object.values(breakdown).filter((x) => x.score < 80)
    .map((x) => `${x.label}: با معیار تمرین فاصله دارد؛ دوباره روی چارت بررسی کن.`);
  if (!feedback.length) feedback.push('تصمیمت با معیارهای این تمرین هماهنگ است.');
  return { score, breakdown, feedback };
}
