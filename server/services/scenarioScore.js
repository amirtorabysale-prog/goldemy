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

export const WEIGHTS = { discipline: 0.45, risk: 0.35, outcome: 0.20 };
export const SCORING_RULES = { fomoRatio: 2, fomoLookback: 10, revengeWindow: 3 };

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

export function isFomoEntry(candles, entryIndex, direction, rules = SCORING_RULES) {
  if (entryIndex < 2) return false;
  const prev = candles[entryIndex - 1];
  if (!prev) return false;

  const from = Math.max(0, entryIndex - 1 - (rules.fomoLookback ?? FOMO_LOOKBACK));
  const window = candles.slice(from, entryIndex - 1);
  if (window.length < 3) return false;

  const avg = window.reduce((s, c) => s + bodyOf(c), 0) / window.length;
  if (avg <= 0) return false;
  if (bodyOf(prev) < avg * (rules.fomoRatio ?? FOMO_RATIO)) return false;

  const moveUp = prev.close > prev.open;
  return (direction === 'buy' && moveUp) || (direction === 'sell' && !moveUp);
}

/**
 * ورود انتقامی: باز کردن معامله‌ی تازه در فاصله‌ی کوتاه پس از بسته شدنِ یک
 * معامله‌ی زیان‌ده.
 */
const REVENGE_WINDOW = 3;

export function isRevengeEntry(trades, trade, rules = SCORING_RULES) {
  const losers = trades.filter(
    (t) => t.id !== trade.id && t.closeCursor != null && (t.pnl ?? 0) < 0 && t.closeCursor <= trade.openCursor,
  );
  if (losers.length === 0) return false;
  const last = Math.max(...losers.map((t) => t.closeCursor));
  return trade.openCursor - last <= (rules.revengeWindow ?? REVENGE_WINDOW);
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

/**
 * نمره‌ی نهایی و تفکیکش.
 *
 * breakdown عمداً برگردانده می‌شود، نه فقط عدد نهایی: کاربر باید بتواند ببیند
 * نمره‌اش از کجا آمده، وگرنه یک عدد بی‌معنا است که چیزی یاد نمی‌دهد.
 */
export function scoreAttempt({ plan, trades = [], candles = [], startBalance, pnl, weights = WEIGHTS, rules = SCORING_RULES }) {
  const flags = [];

  const opposite = { up: 'sell', down: 'buy' };
  if (plan?.bias && opposite[plan.bias] && trades.some((t) => t.type === opposite[plan.bias])) {
    flags.push(FLAGS.AGAINST_PLAN);
  }
  if (plan?.bias === 'stay-out' && trades.length > 0) flags.push(FLAGS.AGAINST_PLAN);
  if (plan?.bias === 'stay-out' && trades.length === 0) flags.push(FLAGS.STAYED_OUT);

  if (trades.length > (plan?.maxTrades ?? 0)) flags.push(FLAGS.OVERTRADING);
  if (trades.some((t) => t.stopLoss == null)) flags.push(FLAGS.NO_STOP);

  if (trades.some((t) => isFomoEntry(candles, t.openCursor, t.type, rules))) flags.push(FLAGS.FOMO);
  if (trades.some((t) => isRevengeEntry(trades, t, rules))) flags.push(FLAGS.REVENGE);

  if (trades.some((t) => exceedsRiskCap(t, plan?.maxRiskPercent ?? 1, startBalance))) flags.push(FLAGS.OVERSIZED);

  const discipline = disciplineScore({ plan, trades, flags });
  const risk = riskScore({ plan, trades, flags });
  const outcome = outcomeScore({ pnl, startBalance });

  const score = clamp(
    discipline * weights.discipline + risk * weights.risk + outcome * weights.outcome,
  );

  return {
    score,
    breakdown: {
      discipline, risk, outcome,
      weights,
      tradeCount: trades.length,
      pnl: Number.isFinite(pnl) ? pnl : 0,
      risks: trades.map((t) => ({ tradeId: t.id, ...actualRiskOf(t, startBalance) })),
    },
    flags,
    notes: flags.map((f) => ({ flag: f, text: flagText(f) })),
  };
}
