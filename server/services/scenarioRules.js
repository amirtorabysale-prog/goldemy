import { randomUUID } from 'node:crypto';

export const DEFAULT_SCENARIO_WEIGHTS = { skill: 35, discipline: 25, riskManagement: 25, outcome: 15 };
const ACTIONS = new Set(['BUY', 'SELL', 'CLOSE', 'STAY_OUT']);
const SEVERITIES = new Set(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
const finite = (v) => Number.isFinite(Number(v));
const range = (value, name, { integer = false, min = -Infinity, max = Infinity } = {}) => {
  if (!value || !finite(value.start) || !finite(value.end)) return `${name} باید کامل باشد.`;
  const start = Number(value.start), end = Number(value.end);
  if ((integer && (!Number.isInteger(start) || !Number.isInteger(end))) || start > end || start < min || end > max) return `${name} نامعتبر است.`;
  return null;
};
const id = (prefix, current) => current || `${prefix}_${randomUUID()}`;

/** Validate and normalize every authoring rule. This is deliberately shared by save and publish. */
export function validateScenarioRules(input = {}, candleCount = 0) {
  const weights = { ...DEFAULT_SCENARIO_WEIGHTS, ...(input.scoringWeights || {}) };
  if (Object.values(weights).some((v) => !finite(v) || Number(v) < 0) || Object.values(weights).reduce((a, v) => a + Number(v), 0) !== 100) {
    return { ok: false, error: 'مجموع وزن‌های امتیازدهی باید دقیقاً ۱۰۰ باشد.' };
  }
  const points = Array.isArray(input.criticalPoints) ? input.criticalPoints : [];
  const seen = new Set();
  const unique = (ruleId) => { if (seen.has(ruleId)) return false; seen.add(ruleId); return true; };
  const normalized = [];
  for (const point of points) {
    const ruleId = id('cp', point.ruleId);
    if (!unique(ruleId)) return { ok: false, error: 'Rule ID باید یکتا باشد.' };
    if (!String(point.title || '').trim() || !String(point.descriptionFa || '').trim() || !String(point.testedBehavior || '').trim()) return { ok: false, error: 'عنوان، توضیح فارسی و رفتار هر نقطه حساس الزامی است.' };
    const candleError = range(point.candleRange, 'محدوده کندلی نقطه حساس', { integer: true, min: 0, max: candleCount - 1 });
    if (candleError) return { ok: false, error: candleError };
    const decisions = [];
    for (const decision of Array.isArray(point.acceptableDecisions) ? point.acceptableDecisions : []) {
      const decisionId = id('decision', decision.ruleId);
      if (!unique(decisionId) || !ACTIONS.has(decision.action)) return { ok: false, error: 'تصمیم قابل قبول یا Rule ID آن نامعتبر است.' };
      for (const [value, name, options] of [[decision.candleRange, 'محدوده کندلی تصمیم', { integer: true, min: 0, max: candleCount - 1 }], [decision.priceRange, 'محدوده قیمت ورود'], [decision.stopLossRange, 'محدوده Stop Loss'], [decision.takeProfitRange, 'محدوده Take Profit']]) {
        const error = range(value, name, options); if (error) return { ok: false, error };
      }
      if (!finite(decision.maxRisk) || Number(decision.maxRisk) < 0 || !finite(decision.score) || !String(decision.educationalMessageFa || '').trim()) return { ok: false, error: 'ریسک، امتیاز و پیام آموزشی تصمیم الزامی است.' };
      decisions.push({ ...decision, ruleId: decisionId, maxRisk: Number(decision.maxRisk), score: Number(decision.score) });
    }
    normalized.push({ ...point, ruleId, importance: Number(point.importance), acceptableDecisions: decisions });
  }
  const violations = [];
  for (const violation of Array.isArray(input.violations) ? input.violations : []) {
    const ruleId = id('violation', violation.ruleId);
    if (!unique(ruleId) || !String(violation.type || '').trim() || !SEVERITIES.has(violation.severity)) return { ok: false, error: 'تخلف یا Rule ID آن نامعتبر است.' };
    const error = range(violation.candleRange, 'محدوده وقوع تخلف', { integer: true, min: 0, max: candleCount - 1 });
    if (error || !finite(violation.penalty) || !finite(violation.scoreCap) || !String(violation.educationalMessageFa || '').trim()) return { ok: false, error: error || 'جریمه، سقف نمره و پیام آموزشی تخلف الزامی است.' };
    violations.push({ ...violation, ruleId, penalty: Number(violation.penalty), scoreCap: Number(violation.scoreCap) });
  }
  return { ok: true, data: { criticalPoints: normalized.sort((a, b) => a.candleRange.start - b.candleRange.start), violations, scoringWeights: Object.fromEntries(Object.entries(weights).map(([k, v]) => [k, Number(v)])) } };
}

export const PUBLISH_CHECKLIST_LABELS = {
  datasetRange: 'بازه معتبر دیتاست',
  lesson: 'درس مرتبط',
  context: 'توضیح سناریو و کندل‌های زمینه',
  criticalPoint: 'حداقل یک نقطه حساس',
  acceptableDecision: 'حداقل یک تصمیم قابل قبول',
  weights: 'قوانین و مجموع وزن‌های امتیازدهی',
  passThreshold: 'حد قبولی بین ۰ تا ۱۰۰',
  educationalMessages: 'پیام‌های آموزشی فارسی',
};

export function publishChecklist(scenario, candleCount = 0) {
  const rules = validateScenarioRules(scenario, candleCount);
  const points = rules.ok ? rules.data.criticalPoints : [];
  const checks = {
    datasetRange: candleCount > 0 && scenario.startIndex >= 0 && scenario.endIndex < candleCount && scenario.startIndex < scenario.endIndex,
    lesson: Boolean(scenario.lessonId), context: Number(scenario.contextBars) > 0 && Boolean(String(scenario.description || '').trim()),
    criticalPoint: points.length > 0, acceptableDecision: points.some((p) => p.acceptableDecisions.length > 0),
    weights: rules.ok, passThreshold: finite(scenario.passThreshold) && Number(scenario.passThreshold) >= 0 && Number(scenario.passThreshold) <= 100,
    educationalMessages: rules.ok && points.every((p) => p.descriptionFa && p.acceptableDecisions.every((d) => d.educationalMessageFa)) && rules.data.violations.every((v) => v.educationalMessageFa),
  };
  const items = Object.entries(checks).map(([key, ok]) => ({
    key,
    label: PUBLISH_CHECKLIST_LABELS[key],
    ok: Boolean(ok),
  }));
  const missing = items.filter((item) => !item.ok).map((item) => item.label);
  const completed = items.length - missing.length;
  const ok = missing.length === 0;
  const error = rules.ok ? null : rules.error;
  return {
    ok,
    checks,
    items,
    completed,
    total: items.length,
    missing,
    error,
    message: ok ? null : (error || `برای انتشار این موارد را کامل کن: ${missing.join('، ')}`),
  };
}
