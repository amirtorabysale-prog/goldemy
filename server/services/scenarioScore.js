/**
 * Goldemy — نمره‌دهی میدان تصمیم
 *
 * ⚠️ فلسفه‌ی این فایل در یک جمله: **فرآیند مهم‌تر از نتیجه است.**
 *
 * ساده‌ترین کار این بود که نمره را از سود و زیان بسازیم. ولی آن‌وقت کاربری که
 * بی‌برنامه وارد شده و شانسی سود کرده نمره‌ی بالا می‌گرفت، و کاربری که برنامه‌اش
 * را مو‌به‌مو اجرا کرده ولی بازار خلافش رفته نمره‌ی پایین. یعنی دقیقاً برعکسِ
 * چیزی که می‌خواهیم آموزش دهیم.
 *
 * پس وزن‌ها عمداً این‌طور چیده شده‌اند: پایبندی به برنامه و انضباط ریسک روی هم
 * هشتاد درصد نمره‌اند و نتیجه فقط بیست درصد. نتیجه صفر نیست چون بی‌ربط هم
 * نیست — ولی هیچ‌وقت حرف اول را نمی‌زند.
 */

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
  const checked = validateScoringWeights(scenario?.scoringWeights ?? WEIGHTS);
  if (!checked.ok) throw new Error(checked.error);
  const frozen = (value) => JSON.parse(JSON.stringify(Array.isArray(value) ? value : []));
  return {
    version: 1,
    criticalPoints: frozen(scenario?.criticalPoints),
    acceptableDecisions: frozen(scenario?.acceptableDecisions),
    violations: frozen(scenario?.violations),
    weights: checked.weights,
    passThreshold: Number.isFinite(passThreshold) ? passThreshold : 70,
  };
}

/** نشانه‌های رفتاری که تشخیص داده می‌شوند، با متن قابل‌فهم برای کاربر. */
export const FLAGS = {
  OVERTRADING: 'overtrading',
  NO_STOP: 'no-stop',
  AGAINST_PLAN: 'against-plan',
  FOMO: 'fomo',
  REVENGE: 'revenge',
  OVERSIZED: 'oversized',
  STAYED_OUT: 'stayed-out',
};

const FLAG_TEXT = {
  [FLAGS.OVERTRADING]: 'بیشتر از تعدادی که در برنامه‌ات نوشته بودی وارد شدی.',
  [FLAGS.NO_STOP]: 'وارد معامله شدی بدون اینکه حد ضرر بگذاری.',
  [FLAGS.AGAINST_PLAN]: 'خلاف جهتی که در برنامه‌ات نوشته بودی معامله کردی.',
  [FLAGS.FOMO]: 'درست بعد از یک حرکت بزرگ و هم‌جهت با آن وارد شدی — این همان جا ماندن از حرکت است.',
  [FLAGS.REVENGE]: 'بلافاصله بعد از یک ضرر دوباره وارد شدی، بدون اینکه شرایط عوض شده باشد.',
  [FLAGS.OVERSIZED]: 'حجمی که برداشتی از سقف ریسکی که خودت تعیین کرده بودی بیشتر بود.',
  [FLAGS.STAYED_OUT]: 'برنامه‌ات «بیرون ماندن» بود و به آن پایبند ماندی.',
};

export function flagText(flag) {
  return FLAG_TEXT[flag] ?? flag;
}

// ══════════════════════════════════════════════
// تشخیص رفتار
// ══════════════════════════════════════════════

/** بدنه‌ی کندل — قدر مطلق فاصله‌ی باز تا بسته. */
const bodyOf = (c) => Math.abs((c?.close ?? 0) - (c?.open ?? 0));

/**
 * آیا این ورود «جا ماندن از حرکت» بوده؟
 *
 * تعریف عملیاتی: کندلِ درست پیش از ورود، بدنه‌اش دست‌کم FOMO_RATIO برابرِ
 * میانگین بدنه‌ی کندل‌های قبلی باشد، و جهت ورود هم‌جهت با همان کندل.
 *
 * ⚠️ این یک تشخیص است، نه یک حکم. کندل بزرگ همیشه بد نیست — ولی وقتی *بعد از*
 * آن و *هم‌جهت* با آن وارد می‌شوی، داری قیمتی را می‌خری که همین حالا بالا رفته.
 */
const FOMO_RATIO = 2;
const FOMO_LOOKBACK = 10;

export function isFomoEntry(candles, entryIndex, direction) {
  if (entryIndex < 2) return false;
  const prev = candles[entryIndex - 1];
  if (!prev) return false;

  const from = Math.max(0, entryIndex - 1 - FOMO_LOOKBACK);
  const window = candles.slice(from, entryIndex - 1);
  if (window.length < 3) return false;

  const avg = window.reduce((s, c) => s + bodyOf(c), 0) / window.length;
  if (avg <= 0) return false;
  if (bodyOf(prev) < avg * FOMO_RATIO) return false;

  const moveUp = prev.close > prev.open;
  return (direction === 'buy' && moveUp) || (direction === 'sell' && !moveUp);
}

/**
 * ورود انتقامی: باز کردن معامله‌ی تازه در فاصله‌ی کوتاه پس از بسته شدنِ یک
 * معامله‌ی زیان‌ده.
 */
const REVENGE_WINDOW = 3;

export function isRevengeEntry(trades, trade) {
  const losers = trades.filter(
    (t) => t.id !== trade.id && t.closeCursor != null && (t.pnl ?? 0) < 0 && t.closeCursor <= trade.openCursor,
  );
  if (losers.length === 0) return false;
  const last = Math.max(...losers.map((t) => t.closeCursor));
  return trade.openCursor - last <= REVENGE_WINDOW;
}

// ══════════════════════════════════════════════
// نمره
// ══════════════════════════════════════════════

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

/**
 * نمره‌ی پایبندی به برنامه.
 *
 * برنامه را کاربر *پیش از دیدن هیچ کندلی* نوشته. پس این تنها معیاری است که
 * نمی‌شود بعداً بازنویسی‌اش کرد — و دقیقاً به همین دلیل سنگین‌ترین وزن را دارد.
 */
export function disciplineScore({ plan, trades, flags }) {
  let score = 100;

  if (flags.includes(FLAGS.AGAINST_PLAN)) score -= 30;

  const over = Math.max(0, trades.length - (plan?.maxTrades ?? 0));
  score -= Math.min(30, over * 15);

  if (flags.includes(FLAGS.REVENGE)) score -= 20;
  if (flags.includes(FLAGS.FOMO)) score -= 15;

  // بیرون ماندن وقتی برنامه‌ات همین بوده، خودش یک تصمیم است — نه بی‌عملی.
  if (plan?.bias === 'stay-out' && trades.length === 0) return 100;

  return clamp(score);
}

/** نمره‌ی انضباط ریسک: حد ضرر داشتن و حجم متناسب. */
export function riskScore({ plan, trades, flags }) {
  if (trades.length === 0) return plan?.bias === 'stay-out' ? 100 : 60;

  const withStop = trades.filter((t) => t.stopLoss != null).length;
  let score = Math.round((withStop / trades.length) * 100);

  if (flags.includes(FLAGS.OVERSIZED)) score -= 30;

  return clamp(score);
}

/**
 * نمره‌ی نتیجه.
 *
 * ⚠️ نه سود خام، بلکه سود نسبت به سرمایه. و سقفش هم بسته است: کسی که با ریسک
 * دیوانه‌وار سود بزرگی گرفته نباید از کسی که با انضباط سود کوچکی گرفته جلو
 * بیفتد. صفرِ سود و زیان یعنی پنجاه، نه صفر — چون معامله‌نکردن شکست نیست.
 */
export function outcomeScore({ pnl, startBalance }) {
  if (!Number.isFinite(pnl) || !startBalance) return 50;
  const percent = (pnl / startBalance) * 100;
  // هر یک درصد سود ده نمره، سقف صد و کف صفر.
  return clamp(50 + percent * 10);
}

/** زیان پولی تا حد ضرر؛ اهرم از قبل داخل goldAmount اثر کرده است. */
export function actualRiskOf(trade, startBalance) {
  if (!trade || trade.stopLoss == null || !(trade.entryPrice > 0) || !(trade.goldAmount > 0) || !(startBalance > 0)) {
    return { amount: null, percent: null };
  }
  const amount = Math.abs(trade.entryPrice - trade.stopLoss) * trade.goldAmount;
  return { amount: Math.round(amount), percent: (amount / startBalance) * 100 };
}

export function exceedsRiskCap(trade, maxRiskPercent, startBalance) {
  const risk = actualRiskOf(trade, startBalance);
  return risk.percent != null && risk.percent > Number(maxRiskPercent) * 1.01;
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

/**
 * نمره‌ی نهایی و تفکیکش.
 *
 * breakdown عمداً برگردانده می‌شود، نه فقط عدد نهایی: کاربر باید بتواند ببیند
 * نمره‌اش از کجا آمده، وگرنه یک عدد بی‌معنا است که چیزی یاد نمی‌دهد.
 */
export function scoreAttempt({ plan, trades = [], candles = [], startBalance, pnl, snapshot }) {
  const flags = [];

  const opposite = { up: 'sell', down: 'buy' };
  if (plan?.bias && opposite[plan.bias] && trades.some((t) => t.type === opposite[plan.bias])) {
    flags.push(FLAGS.AGAINST_PLAN);
  }
  if (plan?.bias === 'stay-out' && trades.length > 0) flags.push(FLAGS.AGAINST_PLAN);
  if (plan?.bias === 'stay-out' && trades.length === 0) flags.push(FLAGS.STAYED_OUT);

  if (trades.length > (plan?.maxTrades ?? 0)) flags.push(FLAGS.OVERTRADING);
  if (trades.some((t) => t.stopLoss == null)) flags.push(FLAGS.NO_STOP);

  if (trades.some((t) => isFomoEntry(candles, t.openCursor, t.type))) flags.push(FLAGS.FOMO);
  if (trades.some((t) => isRevengeEntry(trades, t))) flags.push(FLAGS.REVENGE);

  if (trades.some((t) => exceedsRiskCap(t, plan?.maxRiskPercent ?? 1, startBalance))) flags.push(FLAGS.OVERSIZED);

  if (snapshot) {
    const graded = ruleBasedScore({ snapshot, plan, trades, startBalance, pnl, flags });
    return {
      score: graded.score,
      breakdown: {
        skillScore: graded.skill, disciplineScore: graded.discipline, riskScore: graded.risk, outcomeScore: graded.outcome,
        weights: graded.weights, matchedAcceptableDecision: graded.matched, scoreCap: graded.scoreCap,
        rules: graded.entries, tradeCount: trades.length, pnl: Number.isFinite(pnl) ? pnl : 0,
        risks: trades.map((t) => ({ tradeId: t.id, ...actualRiskOf(t, startBalance) })),
      },
      flags, notes: flags.map((f) => ({ flag: f, text: flagText(f) })),
    };
  }

  const discipline = disciplineScore({ plan, trades, flags });
  const risk = riskScore({ plan, trades, flags });
  const outcome = outcomeScore({ pnl, startBalance });

  const score = clamp(
    discipline * LEGACY_WEIGHTS.discipline + risk * LEGACY_WEIGHTS.risk + outcome * LEGACY_WEIGHTS.outcome,
  );

  return {
    score,
    breakdown: {
      discipline, risk, outcome,
      weights: LEGACY_WEIGHTS,
      tradeCount: trades.length,
      pnl: Number.isFinite(pnl) ? pnl : 0,
      risks: trades.map((t) => ({ tradeId: t.id, ...actualRiskOf(t, startBalance) })),
    },
    flags,
    notes: flags.map((f) => ({ flag: f, text: flagText(f) })),
  };
}
