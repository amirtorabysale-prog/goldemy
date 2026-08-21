/**
 * Goldemy — دوقلوی معاملاتی (Trading Twin)
 *
 * شبیه‌سازِ قطعیِ تصمیمِ کاربر در «میدان تصمیم»، از روی DNA رفتاریِ واقعی‌اش —
 * نه یک مدل زبانی، نه انتخاب تصادفی. سؤالی که جواب می‌دهد این است: «با عادت‌های
 * فعلی‌اش (طمع، ترس، انضباط، FOMO، انتقام)، معمولاً همین‌جا چه تصمیمی می‌گرفت؟»
 *
 * ⚠️ سه قاعده:
 * ۱. بدون نمونه‌ی کافی، حدس نمی‌زنیم — صریحاً می‌گوییم «هنوز نمی‌دانیم»
 *    (dnaEngine.js همین آستانه را برای خنثی نگه‌داشتنِ شاخص‌های روانی دارد).
 * ۲. هیچ Math.random در مسیر تصمیم نیست؛ همان ورودی همیشه همان خروجی را می‌دهد.
 * ۳. اطمینان عددی جداست، نه بخشی از خودِ تصمیم — یک تصمیمِ کم‌اطمینان به‌جای
 *    نمایشِ قطعی، حذف می‌شود (null)، نه رقیق‌سازی‌شده نشان داده می‌شود.
 *
 * ورودی‌ها همه از سرویس‌های موجودِ رفتاری می‌آیند: MemoryEngine.getUserDNA
 * (که خودش از dnaEngine.js پر می‌شود)، patterns.js برای الگوی حالتِ روحی، و
 * scenarioScore.js:isFomoEntry برای اینکه بسنجیم خودِ این سناریو یک تله‌ی
 * FOMOِ شناخته‌شده برای این کاربر است یا نه.
 */

/** زیر این تعداد معامله‌ی واقعی، شاخص‌های DNA هنوز خنثی‌اند — دوقلو تصمیمی نمی‌گیرد. */
export const MIN_SAMPLE_FOR_TWIN = 3;

/** از این تعداد معامله به بعد، اطمینانِ ناشی از حجمِ نمونه به سقف می‌رسد. */
export const FULL_CONFIDENCE_SAMPLE = 20;

/** حداقل تمایل به ورود (از ۱۰۰) تا دوقلو به‌جای صبر، تصمیم به ورود بگیرد. */
export const DECISION_THRESHOLD = 55;

/** زیر این اطمینان، تصمیم نمایش داده نمی‌شود — فقط برچسبِ «اطمینان کم». */
export const LOW_CONFIDENCE_THRESHOLD = 35;

// وزن‌های تمایل به ورود — طمع و عادتِ FOMO به‌سمتِ ورود می‌برند؛ ترس و انضباط
// به‌سمتِ صبر. همین ثابت‌ها هم نمره را می‌سازند هم توضیحِ «چرا» را — یک منبع،
// نه دو فرمولِ جدا که می‌توانستند از هم جدا بیفتند.
const GREED_WEIGHT = 0.3;
const FEAR_WEIGHT = -0.25;
const DISCIPLINE_WEIGHT = -0.35;
const FOMO_HABIT_WEIGHT = 40;
const REVENGE_HABIT_WEIGHT = 15;
const FOMO_SETUP_WEIGHT = 30;
const EMOTION_RISK_BONUS = 8;

/** وزنِ *نمایشی*ِ داشتنِ یک جهتِ برنامه — در enterPropensity شرکت نمی‌کند (پایه‌ی ۵۰ آنجا بدونِ‌جهت هم برقرار است)، فقط برای رتبه‌بندیِ توضیح به کار می‌رود. */
const PLAN_BIAS_DISPLAY_WEIGHT = 12;

/** زیر این مقدار، سهمِ یک عامل به‌قدری کوچک است که نمایش‌دادنش گمراه‌کننده است، نه توضیح‌دهنده. */
const NEGLIGIBLE_CONTRIBUTION = 1;
const LEVEL_HIGH = 15;
const LEVEL_MEDIUM = 6;

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const round = (n) => Math.round(n);

const BIAS_TO_SIDE = { up: 'buy', down: 'sell' };

/** جهتِ Pre-plan را به سمتِ معامله ترجمه می‌کند؛ «neutral» جهتی برای تعقیب ندارد. */
export function biasToSide(bias) {
  return BIAS_TO_SIDE[bias] ?? null;
}

/**
 * تجزیه‌ی تمایل به ورود به عامل‌های نام‌دار — همان اعدادی که enterPropensity
 * جمع می‌زند، اینجا جدا جدا برمی‌گردند تا هم نمره از آن‌ها ساخته شود هم
 * توضیحِ «چرا» (rankTwinSignals) از همان‌ها بخواند، بدون هیچ محاسبه‌ی دوباره.
 *
 * label وقتی null است که آن عامل عملاً خنثی است (مثلاً greedLevel دقیقاً ۵۰) —
 * چیزی برای گفتن دربارهٔ آن نیست.
 */
function computeContributions({ dna, fomoSetup = false, emotionRisk = false }) {
  const totalTrades = dna.totalTrades ?? 0;
  const fomoRatio = totalTrades > 0 ? (dna.fomoTrades ?? 0) / totalTrades : 0;
  const revengeRatio = totalTrades > 0 ? (dna.revengeTrades ?? 0) / totalTrades : 0;

  const greedDelta = (dna.greedLevel ?? 50) - 50;
  const fearDelta = (dna.fearLevel ?? 50) - 50;
  const disciplineDelta = (dna.disciplineScore ?? 50) - 50;
  const fomoContribution = fomoRatio * FOMO_HABIT_WEIGHT + (fomoSetup ? fomoRatio * FOMO_SETUP_WEIGHT : 0);

  return [
    {
      id: 'greed',
      contribution: greedDelta * GREED_WEIGHT,
      label: greedDelta === 0 ? null : (greedDelta > 0 ? 'طمع بالا' : 'طمع پایین'),
    },
    {
      id: 'fear',
      contribution: fearDelta * FEAR_WEIGHT,
      label: fearDelta === 0 ? null : (fearDelta > 0 ? 'ترس بالا' : 'ترس پایین'),
    },
    {
      id: 'discipline',
      contribution: disciplineDelta * DISCIPLINE_WEIGHT,
      label: disciplineDelta === 0 ? null : (disciplineDelta > 0 ? 'انضباط بالا' : 'انضباط پایین'),
    },
    {
      id: 'fomo',
      contribution: fomoContribution,
      label: fomoContribution === 0 ? null : 'FOMO بالا',
    },
    {
      id: 'revenge',
      contribution: revengeRatio * REVENGE_HABIT_WEIGHT,
      label: revengeRatio === 0 ? null : 'سابقه Revenge Trading',
    },
    {
      id: 'emotion-risk',
      contribution: emotionRisk ? EMOTION_RISK_BONUS : 0,
      label: emotionRisk ? 'الگوی احساسی پرریسک' : null,
    },
  ];
}

/**
 * تمایل به ورود، نه صبر — از صفر تا صد. ۵۰ یعنی سکه‌ی برابر (وقتی جهتی در کار
 * هست ولی هیچ عادتِ برجسته‌ای نه به سمت ورود می‌کشد نه به سمت صبر).
 */
export function enterPropensity({ dna, fomoSetup = false, emotionRisk = false }) {
  const score = 50 + computeContributions({ dna, fomoSetup, emotionRisk })
    .reduce((sum, f) => sum + f.contribution, 0);
  return clamp(round(score));
}

/** سهمِ عددیِ یک عامل را به سه سطحِ قابل‌فهم برمی‌گرداند — بدون اعشارِ گمراه‌کننده. */
function levelOf(absContribution) {
  if (absContribution >= LEVEL_HIGH) return 'زیاد';
  if (absContribution >= LEVEL_MEDIUM) return 'متوسط';
  return 'کم';
}

/**
 * تا ۵ عاملِ پراثرِ همین تصمیم — همان چیزی که enterPropensity را ساخته، فقط
 * مرتب‌شده و به‌جای عددِ خام، جهت («افزایش/کاهشِ تمایل به ورود») و سطح
 * («زیاد/متوسط/کم») نشان می‌دهد. عامل‌های نزدیک به صفر (NEGLIGIBLE_CONTRIBUTION)
 * اصلاً در فهرست نمی‌آیند — سهمِ ناچیز را برجسته کردن، توضیح نیست، گمراهی است.
 *
 * جهتِ برنامه («صعودی/نزولی») هم اینجا اضافه می‌شود چون *چرا اصلاً ورود مطرح
 * بود* بخشی از توضیح است، هرچند در enterPropensity وزنِ عددیِ جدا ندارد
 * (داشتنِ جهت، پیش‌شرطِ رسیدن به این تابع است، نه یک وزن).
 */
export function rankTwinSignals({ dna, plan, fomoSetup = false, emotionRisk = false, limit = 5 }) {
  const factors = computeContributions({ dna: dna ?? {}, fomoSetup, emotionRisk })
    .filter((f) => f.label && Math.abs(f.contribution) >= NEGLIGIBLE_CONTRIBUTION);

  const side = biasToSide(plan?.bias);
  if (side) {
    factors.push({
      id: 'plan-bias',
      label: `برنامه‌ی اولیه: ${plan.bias === 'up' ? 'صعودی' : 'نزولی'}`,
      contribution: PLAN_BIAS_DISPLAY_WEIGHT,
    });
  }

  return factors
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
    .slice(0, Math.max(0, limit))
    .map((f) => ({
      id: f.id,
      label: f.label,
      effect: f.contribution > 0 ? 'up' : f.contribution < 0 ? 'down' : 'neutral',
      level: levelOf(Math.abs(f.contribution)),
    }));
}

/**
 * اطمینانِ دوقلو — نه یک احتمالِ آماری، بلکه پوششِ داده‌ای که تصمیم رویش
 * ایستاده. مقیاسش دقیقاً همانی است که dnaProfile.js برای DNA ماهانه دارد.
 */
export function twinConfidence({ dna, fomoSetupKnown = false }) {
  const totalTrades = dna.totalTrades ?? 0;
  if (totalTrades < MIN_SAMPLE_FOR_TWIN) return 0;
  const sampleCoverage = clamp((totalTrades / FULL_CONFIDENCE_SAMPLE) * 100);
  const setupBonus = fomoSetupKnown ? 10 : 0;
  return clamp(round(Math.min(90, sampleCoverage * 0.75 + setupBonus)));
}

/**
 * تصمیمِ شبیه‌سازی‌شده. اگر نمونه یا اطمینان کافی نباشد، decision صریحاً
 * null است — نه یک حدسِ رقیق‌شده.
 */
export function simulateTwinDecision({ dna, plan, fomoSetup = false, emotionRisk = false }) {
  const safeDna = dna ?? {};
  const totalTrades = safeDna.totalTrades ?? 0;

  if (totalTrades < MIN_SAMPLE_FOR_TWIN) {
    return { decision: null, confidence: 0, insufficientData: true, propensity: null };
  }

  const confidence = twinConfidence({ dna: safeDna, fomoSetupKnown: fomoSetup });
  const side = biasToSide(plan?.bias);

  if (!side) {
    // «neutral» یعنی خودِ کاربر پیش از دیدن چارت گفته بود جهتی برای تعقیب ندارد؛
    // دوقلو هم همان را تکرار می‌کند، نه چیزِ دیگری از خودش درمی‌آورد.
    const insufficientData = confidence < LOW_CONFIDENCE_THRESHOLD;
    return { decision: insufficientData ? null : 'WAIT', confidence, insufficientData, propensity: null };
  }

  const propensity = enterPropensity({ dna: safeDna, fomoSetup, emotionRisk });
  const insufficientData = confidence < LOW_CONFIDENCE_THRESHOLD;
  const decision = insufficientData ? null : (propensity >= DECISION_THRESHOLD ? side.toUpperCase() : 'WAIT');

  return { decision, confidence, insufficientData, propensity };
}

/** تصمیمِ واقعیِ کاربر — اولین معامله‌ای که در تلاش باز کرده، یا «صبر». */
export function userDecisionFromTrades(trades = []) {
  const ordered = [...trades].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const first = ordered[0];
  if (!first) return 'WAIT';
  return first.type === 'sell' ? 'SELL' : 'BUY';
}

/** توضیحِ کوتاهِ هوگو — قالبِ ثابت، نه تولیدِ آزادِ مدل زبانی. */
export function explainTwinComparison({ userDecision, twin }) {
  if (twin.insufficientData || !twin.decision) {
    return 'هنوز داده‌ی رفتاری کافی از معاملات واقعی‌ات نداریم؛ دوقلوی معاملاتی فعلاً نمی‌تواند نظر بدهد.';
  }
  if (twin.decision === userDecision) {
    return 'این بار دقیقاً مطابق الگوی رفتاری همیشگی‌ات تصمیم گرفتی.';
  }

  const userWaited = userDecision === 'WAIT';
  const twinWaited = twin.decision === 'WAIT';

  if (twinWaited && !userWaited) {
    return 'دوقلوی معاملاتی‌ات، بر اساس رفتار همیشگی‌ات، اینجا صبر می‌کرد — این بار زودتر از الگوی معمولت وارد شدی.';
  }
  if (!twinWaited && userWaited) {
    return 'الگوی رفتاری فعلی‌ات معمولاً در چنین شرایطی زود وارد می‌شود، اما این بار صبر کردی.';
  }
  return 'جهتِ تصمیمت با الگوی رفتاری معمولت فرق داشت — دوقلوی معاملاتی طرفِ دیگرِ بازار را می‌گرفت.';
}

/**
 * خروجیِ کاملی که در Attempt.breakdown.twin ذخیره و به کلاینت فرستاده می‌شود.
 * @param trades معاملاتِ همین تلاش (ScenarioTrade[])
 */
export function buildTradingTwin({ dna, plan, trades = [], fomoSetup = false, emotionRisk = false }) {
  const twin = simulateTwinDecision({ dna, plan, fomoSetup, emotionRisk });
  const userDecision = userDecisionFromTrades(trades);
  // زیرِ آستانه‌ی اطمینان، عامل نشان نمی‌دهیم — توضیحِ قانع‌کننده برای تصمیمی
  // که خودش گفتیم «هنوز نمی‌دانیم» یعنی دقیقاً همان ادعای دروغینی که این
  // فایل قرار است نکند.
  const topSignals = twin.insufficientData ? [] : rankTwinSignals({ dna, plan, fomoSetup, emotionRisk });

  return {
    userDecision,
    twinDecision: twin.decision,
    confidence: twin.confidence,
    insufficientData: twin.insufficientData,
    explanation: explainTwinComparison({ userDecision, twin }),
    topSignals,
    signals: {
      totalTrades: dna?.totalTrades ?? 0,
      greedLevel: dna?.greedLevel ?? null,
      fearLevel: dna?.fearLevel ?? null,
      disciplineScore: dna?.disciplineScore ?? null,
      fomoTrades: dna?.fomoTrades ?? 0,
      revengeTrades: dna?.revengeTrades ?? 0,
      fomoSetup,
      emotionRisk,
    },
  };
}
