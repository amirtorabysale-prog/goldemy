/** Rule-based scenario scoring, isolated from the legacy scorer and schema lifecycle. */
import { actualRiskOf, disciplineScore, exceedsRiskCap, outcomeScore, riskScore, scoreAttempt } from './scenarioScore.js';

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
export const WEIGHTS = { skill: 35, discipline: 30, risk: 25, outcome: 10 };
export const LEGACY_WEIGHTS = { discipline: 0.45, risk: 0.35, outcome: 0.20 };
export const WEIGHT_KEYS = Object.freeze(['skill', 'discipline', 'risk', 'outcome']);

export function validateScoringWeights(input = WEIGHTS) {
  const weights = Object.fromEntries(WEIGHT_KEYS.map((key) => [key, Number(input?.[key])]));
  const valid = Object.values(weights).every((n) => Number.isFinite(n) && n >= 0)
    && Object.values(weights).reduce((a, b) => a + b, 0) === 100;
  return valid ? { ok: true, weights } : { ok: false, error: 'مجموع وزن‌های نمره‌دهی باید دقیقاً ۱۰۰ باشد.' };
}

/** تنها شکل قوانین که نمره‌دهنده می‌بیند؛ هنگام شروع روی Attempt کپی می‌شود. */
export function scoringSnapshot(scenario, passThreshold = 70) {
  const checked = validateScoringWeights(scenario?.scoringWeights ?? scenario?.acceptableDecisions?.weights ?? WEIGHTS);
  if (!checked.ok) throw new Error(checked.error);
  const frozen = (value) => JSON.parse(JSON.stringify(Array.isArray(value) ? value : value?.rules ?? []));
  return {
    version: 1,
    criticalPoints: frozen(scenario?.criticalPoints),
    acceptableDecisions: frozen(scenario?.acceptableDecisions),
    violations: frozen(scenario?.violations),
    weights: checked.weights,
    passThreshold: Number.isFinite(passThreshold) ? passThreshold : 70,
  };
}
const normType = (value) => String(value ?? '').trim().toUpperCase();
const between = (value, range) => {
  if (!range) return true;
  const min = Number(range.min ?? range.from ?? range[0]);
  const max = Number(range.max ?? range.to ?? range[1]);
  return Number.isFinite(value) && (!Number.isFinite(min) || value >= min) && (!Number.isFinite(max) || value <= max);
};
const decisionRange = (rule, key) => rule?.[`${key}Range`] ?? (rule?.[`${key}Min`] != null || rule?.[`${key}Max`] != null
  ? { min: rule[`${key}Min`], max: rule[`${key}Max`] } : null);
const evidenceFor = (trade) => trade ? {
  tradeId: trade.id, type: normType(trade.type), candle: trade.openCursor,
  price: trade.entryPrice, stopLoss: trade.stopLoss, takeProfit: trade.takeProfit,
} : { action: 'STAY_OUT', tradeCount: 0 };

function conditionMet(condition, trade, context) {
  const value = condition?.field === 'tradeCount' ? context.trades.length : trade?.[condition?.field];
  const expected = condition?.value;
  if (condition?.operator === 'gte') return Number(value) >= Number(expected);
  if (condition?.operator === 'lte') return Number(value) <= Number(expected);
  if (condition?.operator === 'between') return between(Number(value), expected);
  if (condition?.operator === 'notEqual') return value !== expected;
  return value === expected;
}

function violationOccurred(rule, context) {
  const type = normType(rule.type);
  const inWindow = (t) => between(t.openCursor, decisionRange(rule, 'candle'));
  const relevant = context.trades.filter(inWindow);
  if (type === 'NO_DECISION') return context.trades.length === 0;
  if (type === 'NO_STOP') return relevant.some((t) => t.stopLoss == null);
  if (type === 'EXCESS_RISK' || type === 'OVERSIZED') {
    const cap = Number(rule.maxRiskPercent ?? context.maxRiskPercent);
    return relevant.some((t) => exceedsRiskCap(t, cap, context.startBalance));
  }
  if (type === 'WRONG_DIRECTION') {
    const expected = normType(rule.expectedType ?? rule.allowedType);
    return relevant.some((t) => expected && normType(t.type) !== expected);
  }
  if (type === 'OUT_OF_RANGE') return context.trades.some((t) => !between(t.openCursor, decisionRange(rule, 'candle')) || !between(t.entryPrice, decisionRange(rule, 'price')));
  if (type === 'LATE_ENTRY') return context.trades.some((t) => Number.isFinite(Number(rule.afterCandle)) && t.openCursor > Number(rule.afterCandle));
  return context.flags.includes(String(rule.type ?? '').toLowerCase());
}

function ruleBasedScore({ snapshot, plan, trades, startBalance, pnl, flags }) {
  const checked = validateScoringWeights(snapshot.weights);
  if (!checked.ok) throw new Error(checked.error);
  const rules = snapshot.acceptableDecisions ?? [];
  const critical = snapshot.criticalPoints ?? [];
  const entries = [];
  let skillPoints = 0;
  let matched = false;

  for (const [index, rule] of rules.entries()) {
    const id = rule.id ?? `decision-${index + 1}`;
    const type = normType(rule.type ?? rule.action ?? rule.kind);
    const point = critical.find((p) => p.id === rule.criticalPointId);
    const candleRange = decisionRange(rule, 'candle') ?? decisionRange(point, 'candle');
    const candidates = type === 'STAY_OUT' ? (trades.length === 0 ? [null] : [])
      : type === 'CLOSE' ? trades.filter((t) => t.closeCursor != null).map((t) => ({ ...t, openCursor: t.closeCursor, entryPrice: t.exitPrice, decisionAction: 'CLOSE' }))
        : trades.filter((t) => normType(t.type) === type);
    const trade = candidates.find((t) => t === null || (
      between(t.openCursor, candleRange) && between(t.entryPrice, decisionRange(rule, 'price'))
      && between(t.stopLoss, decisionRange(rule, 'stopLoss')) && between(t.takeProfit, decisionRange(rule, 'takeProfit'))
      && (!Number.isFinite(Number(rule.maxRiskPercent)) || !exceedsRiskCap(t, rule.maxRiskPercent, startBalance))
      && (rule.requiredConditions ?? []).every((c) => conditionMet(c, t, { trades }))
    ));
    if (trade !== undefined) {
      matched = true;
      const points = Math.max(0, Math.min(100, Number(rule.score ?? 100)));
      skillPoints = Math.max(skillPoints, points);
      entries.push({ ruleId: id, evidence: evidenceFor(trade), positive: points, penalty: 0, reason: rule.description ?? 'تصمیم با شرایط تعریف‌شدهٔ سناریو منطبق بود.' });
    } else {
      entries.push({ ruleId: id, evidence: { observedTrades: trades.map(evidenceFor), criticalPoint: point ?? null }, positive: 0, penalty: Number(rule.missPenalty ?? 0), reason: rule.missDescription ?? 'هیچ تصمیمی با تمام شرایط اجباری این قانون منطبق نبود.' });
    }
  }

  let penalty = 0;
  let scoreCap = 100;
  for (const [index, rule] of (snapshot.violations ?? []).entries()) {
    if (!violationOccurred(rule, { trades, flags, startBalance, maxRiskPercent: plan?.maxRiskPercent })) continue;
    const amount = Math.max(0, Number(rule.penalty ?? 0));
    penalty += amount;
    if (Number.isFinite(Number(rule.scoreCap))) scoreCap = Math.min(scoreCap, Number(rule.scoreCap));
    entries.push({ ruleId: rule.id ?? `violation-${index + 1}`, evidence: { type: rule.type, severity: rule.severity, trades: trades.map(evidenceFor) }, positive: 0, penalty: amount, reason: rule.description ?? 'تخلف تعریف‌شدهٔ سناریو رخ داد.' });
  }
  if (!matched && trades.length === 0 && !rules.some((r) => normType(r.type ?? r.action ?? r.kind) === 'STAY_OUT')) {
    entries.push({ ruleId: 'implicit-no-decision', evidence: { tradeCount: 0 }, positive: 0, penalty: 0, reason: 'بدون مجوز صریح STAY_OUT، معامله‌نکردن تصمیم قابل قبول نیست.' });
  }

  const skill = clamp(skillPoints);
  const discipline = disciplineScore({ plan, trades, flags });
  const risk = riskScore({ plan, trades, flags });
  const outcome = outcomeScore({ pnl, startBalance });
  const w = checked.weights;
  let score = clamp((skill * w.skill + discipline * w.discipline + risk * w.risk + outcome * w.outcome) / 100 - penalty);
  if (!matched) score = Math.min(score, Math.max(0, Number(snapshot.passThreshold ?? 70) - 1));
  score = Math.min(score, scoreCap);
  return { score, skill, discipline, risk, outcome, weights: w, matched, scoreCap, entries };
}

export function scoreRuleBasedAttempt({ snapshot, ...input }) {
  const legacy = scoreAttempt(input);
  if (!snapshot) return legacy;
  const trades = input.trades ?? [];
  const graded = ruleBasedScore({ snapshot, plan: input.plan, trades, startBalance: input.startBalance, pnl: input.pnl, flags: legacy.flags });
  return {
    score: graded.score,
    breakdown: {
      skillScore: graded.skill, disciplineScore: graded.discipline, riskScore: graded.risk, outcomeScore: graded.outcome,
      weights: graded.weights, matchedAcceptableDecision: graded.matched, scoreCap: graded.scoreCap,
      rules: graded.entries, tradeCount: trades.length, pnl: Number.isFinite(input.pnl) ? input.pnl : 0,
      risks: trades.map((trade) => ({ tradeId: trade.id, ...actualRiskOf(trade, input.startBalance) })),
    },
    flags: legacy.flags,
    notes: legacy.notes,
  };
}
