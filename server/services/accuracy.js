/**
 * Goldemy — امتیاز دقت معامله
 *
 * روی هر معامله‌ی بسته‌شده یک عدد ۰ تا ۱۰۰ می‌گذارد که می‌گوید «چقدر *درست*
 * معامله کردی»، نه «چقدر سود کردی».
 *
 * ⚠️ قانون بنیادی این فایل: **سود و زیان هیچ امتیازی نمی‌آورد و هیچ امتیازی
 * نمی‌گیرد.** یک معامله‌ی ضررده که حد ضرر داشته، با آرامش وارد شده و به برنامه‌اش
 * پایبند مانده، باید نمره‌ی کامل بگیرد. یک معامله‌ی پرسود که بدون حد ضرر و از
 * روی طمع باز شده، باید نمره‌ی بد بگیرد.
 *
 * دلیلش این است که در بازار، نتیجه‌ی یک معامله‌ی تکی عمدتاً شانس است ولی فرآیند
 * قابل کنترل است. اگر به سود امتیاز بدهیم، به شانس پاداش داده‌ایم و دقیقاً همان
 * چیزی را تقویت کرده‌ایم که می‌خواهیم کاربر ترکش کند.
 *
 * چرا بدون AI: این محاسبه قطعی و ریاضی است، پس رایگان، آنی و همیشه در دسترس
 * است. تحلیل AI برای *عمق* می‌ماند. اگر تنها بازخورد موجود، تحلیل سهمیه‌داری
 * باشد، کاربری که سهمیه‌اش تمام شده هیچ بازخوردی نمی‌گیرد — یعنی دقیقاً وقتی
 * بیشترین معامله را کرده، بی‌بازخورد می‌ماند.
 */

/** سقف امتیاز هر عامل. جمعشان دقیقاً ۱۰۰ است. */
export const FACTOR_WEIGHTS = {
  stopLoss: 30,
  riskReward: 25,
  entryTiming: 20,
  emotion: 15,
  discipline: 10,
};

/** نسبت ریسک به ریوارد که امتیاز کامل می‌گیرد. */
const IDEAL_RR = 2;

export const GRADES = [
  { min: 85, label: 'عالی', tone: 'great' },
  { min: 70, label: 'خوب', tone: 'good' },
  { min: 50, label: 'قابل قبول', tone: 'ok' },
  { min: 0, label: 'ضعیف', tone: 'poor' },
];

export function gradeFor(score) {
  return GRADES.find((g) => score >= g.min) ?? GRADES[GRADES.length - 1];
}

/**
 * نسبت ریسک به ریوارد یک معامله، اگر هر دو سطح تعیین شده باشند.
 * برای خرید: سود بالقوه بالای ورود و ریسک زیر آن است؛ برای فروش برعکس.
 */
export function riskRewardRatio({ type, entryPrice, takeProfit, stopLoss }) {
  if (takeProfit == null || stopLoss == null) return null;
  const reward = type === 'BUY' ? takeProfit - entryPrice : entryPrice - takeProfit;
  const risk = type === 'BUY' ? entryPrice - stopLoss : stopLoss - entryPrice;
  if (!(risk > 0) || !(reward > 0)) return null;
  return reward / risk;
}

/** آیا معامله سرِ همان سطحی بسته شده که کاربر از قبل تعیین کرده بود؟ */
function settledAtPlannedLevel(trade) {
  return (trade.takeProfit != null && trade.exitPrice === trade.takeProfit)
    || (trade.stopLoss != null && trade.exitPrice === trade.stopLoss);
}

/**
 * امتیاز دقت یک معامله‌ی بسته‌شده.
 *
 * خروجی علاوه بر عدد، تفکیک عوامل را هم برمی‌گرداند — چون عددِ تنها چیزی یاد
 * نمی‌دهد. کاربر باید ببیند امتیاز از کجا رفته تا دفعه‌ی بعد بداند چه کند.
 */
export function scoreTrade(trade) {
  const factors = [];
  const add = (key, label, earned, verdict, hint = null) => {
    factors.push({ key, label, earned: Math.round(earned), max: FACTOR_WEIGHTS[key], verdict, hint });
  };

  // ── ۱. حد ضرر ─────────────────────────────────────────────
  // پروزن‌ترین عامل، چون تنها چیزی است که جلوی ضررِ نامحدود را می‌گیرد.
  const hasStop = trade.stopLoss != null;
  add('stopLoss', 'حد ضرر',
    hasStop ? FACTOR_WEIGHTS.stopLoss : 0,
    hasStop ? 'حد ضرر داشتی' : 'بدون حد ضرر وارد شدی',
    hasStop ? null : 'بدون حد ضرر، اندازه‌ی ضررت را بازار تعیین می‌کند نه تو.');

  // ── ۲. نسبت ریسک به ریوارد ────────────────────────────────
  const rr = riskRewardRatio(trade);
  if (rr === null) {
    const both = trade.takeProfit != null && trade.stopLoss != null;
    add('riskReward', 'ریسک به ریوارد', 0,
      both ? 'سطوح نامعتبر بودند' : 'هدف سود مشخص نبود',
      'وقتی هدف و حد ضرر هر دو مشخص باشند، از قبل می‌دانی چقدر می‌بری و چقدر می‌بازی.');
  } else {
    // پلکانی نه پله‌ای: نسبت ۱٫۹ نباید مثل نسبت ۱٫۰ امتیاز بگیرد.
    const ratio = Math.min(rr / IDEAL_RR, 1);
    add('riskReward', 'ریسک به ریوارد', FACTOR_WEIGHTS.riskReward * ratio,
      `${rr.toFixed(1)} به ۱`,
      rr >= IDEAL_RR ? null : 'با نسبت کمتر از ۲، برای سربه‌سر شدن باید بیشتر از نیمی از معامله‌هایت برنده باشد.');
  }

  // ── ۳. نقطه‌ی ورود ─────────────────────────────────────────
  // isFomo در لحظه‌ی تسویه محاسبه و روی خود معامله ذخیره شده است.
  add('entryTiming', 'نقطه‌ی ورود',
    trade.isFomo ? 0 : FACTOR_WEIGHTS.entryTiming,
    trade.isFomo ? 'نزدیک سقف روز وارد شدی' : 'ورود سنجیده',
    trade.isFomo ? 'ورود در اوج، معمولاً یعنی حرکت را دنبال کرده‌ای نه پیش‌بینی.' : null);

  // ── ۴. کنترل احساس ────────────────────────────────────────
  add('emotion', 'کنترل احساس',
    trade.isRevenge ? 0 : FACTOR_WEIGHTS.emotion,
    trade.isRevenge ? 'بلافاصله بعد از ضرر قبلی' : 'بدون واکنش هیجانی',
    trade.isRevenge ? 'معامله‌ی انتقامی تصمیم نیست، واکنش است.' : null);

  // ── ۵. پایبندی به برنامه ──────────────────────────────────
  // «برنامه» یعنی سطحی که کاربر از قبل تعیین کرده. اگر هیچ سطحی نگذاشته باشد،
  // برنامه‌ای هم نبوده که پایش بماند.
  if (!hasStop && trade.takeProfit == null) {
    add('discipline', 'پایبندی به برنامه', 0, 'برنامه‌ای تعیین نشده بود',
      'بدون هدف و حد ضرر، لحظه‌ی خروج را احساسِ آن لحظه تعیین می‌کند.');
  } else if (settledAtPlannedLevel(trade)) {
    add('discipline', 'پایبندی به برنامه', FACTOR_WEIGHTS.discipline, 'تا سطح تعیین‌شده صبر کردی');
  } else {
    // دستی بسته شده. زود بستنِ ضرر انضباط است؛ زود بستنِ سود ترس.
    const closedInProfit = (trade.pnl ?? 0) > 0;
    const hadTarget = trade.takeProfit != null;
    if (closedInProfit && hadTarget) {
      add('discipline', 'پایبندی به برنامه', 0, 'قبل از هدف، سود را بستی',
        'بستنِ زودهنگامِ سود، بردهایت را کوچک نگه می‌دارد در حالی که باخت‌هایت اندازه‌ی کامل دارند.');
    } else {
      add('discipline', 'پایبندی به برنامه', FACTOR_WEIGHTS.discipline, 'زودتر از حد ضرر خارج شدی');
    }
  }

  const score = Math.round(factors.reduce((sum, f) => sum + f.earned, 0));
  const grade = gradeFor(score);

  // بزرگ‌ترین امتیازِ از دست رفته — چیزی که گزارش هفتگی رویش تمرکز می‌کند.
  const lost = factors
    .map((f) => ({ ...f, lost: f.max - f.earned }))
    .filter((f) => f.lost > 0)
    .sort((a, b) => b.lost - a.lost);

  return {
    score,
    grade: grade.label,
    tone: grade.tone,
    factors,
    biggestMistake: lost.length ? { key: lost[0].key, label: lost[0].label, verdict: lost[0].verdict, hint: lost[0].hint } : null,
  };
}

/**
 * خلاصه‌ی امتیاز مجموعه‌ای از معاملات.
 * average روی معاملات، نه روی عوامل — تا یک معامله‌ی بد در یک عامل، کل تصویر
 * را خراب نکند.
 */
export function summarizeAccuracy(trades) {
  const scored = trades.map((t) => ({ trade: t, ...scoreTrade(t) }));
  if (scored.length === 0) {
    return { count: 0, average: null, best: null, worst: null, weakestFactor: null, scored: [] };
  }

  const average = Math.round(scored.reduce((s, x) => s + x.score, 0) / scored.length);

  // ضعیف‌ترین عامل در کل دوره: جایی که بیشترین امتیاز از دست رفته.
  const lostByFactor = new Map();
  for (const item of scored) {
    for (const f of item.factors) {
      const prev = lostByFactor.get(f.key) || { key: f.key, label: f.label, lost: 0, misses: 0, hint: null };
      prev.lost += f.max - f.earned;
      if (f.earned < f.max) { prev.misses += 1; if (f.hint) prev.hint = f.hint; }
      lostByFactor.set(f.key, prev);
    }
  }
  const weakest = [...lostByFactor.values()].sort((a, b) => b.lost - a.lost)[0];

  const sorted = [...scored].sort((a, b) => b.score - a.score);
  return {
    count: scored.length,
    average,
    best: sorted[0],
    worst: sorted[sorted.length - 1],
    weakestFactor: weakest && weakest.lost > 0 ? weakest : null,
    scored,
  };
}
