import { scoreDrawing, validateLine } from './exerciseScore.js';

export const EXERCISE_KINDS = ['draw-trendline', 'support-resistance', 'channel', 'valid-breakout', 'entry', 'stop-loss', 'take-profit', 'position-size'];
const fa = { accuracy: 'دقت فنی', risk: 'کنترل ریسک', reasoning: 'منطق تصمیم' };
const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

export function scoreExercise(exercise, submission, candles = []) {
  if (exercise.kind === 'draw-trendline') {
    const check = validateLine(submission?.line, candles.length); if (!check.ok) return { ok: false, error: check.error };
    return { ok: true, ...scoreDrawing({ line: check.line, candles, criteria: exercise.criteria }) };
  }
  if (!EXERCISE_KINDS.includes(exercise.kind)) return { ok: false, error: 'نوع تمرین پشتیبانی نمی‌شود.' };
  const rubric = exercise.criteria?.rubric ?? {};
  const expected = rubric.expected ?? {}; const values = submission?.values ?? {};
  const parts = Object.entries(expected).map(([key, target]) => {
    const tolerance = Number(rubric.tolerance?.[key] ?? Math.max(1, Math.abs(Number(target)) * 0.02));
    const score = clamp(100 - Math.abs(Number(values[key]) - Number(target)) / tolerance * 100);
    return { key, label: rubric.labels?.[key] ?? fa[key] ?? key, score };
  });
  if (!parts.length) return { ok: false, error: 'Rubric عددی تمرین تنظیم نشده است.' };
  const score = Math.round(parts.reduce((n, p) => n + p.score, 0) / parts.length);
  return { ok: true, score, breakdown: Object.fromEntries(parts.map((p) => [p.key, p.score])), feedback: parts.map((p) => `${p.label}: ${p.score >= 70 ? 'قابل قبول است.' : 'نیاز به اصلاح دارد.'}`) };
}
