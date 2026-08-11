/**
 * Goldemy — سطح معامله‌گر
 *
 * دو تصمیم پایه‌ای اینجا گرفته شده:
 *
 * ۱. امتیاز از «رفتار درست» می‌آید، نه از سود. یک معامله‌ی سودده که با حدس زده
 *    شده کمتر می‌ارزد از یک معامله‌ی زیان‌ده که حد ضرر داشته و ژورنال شده. اگر
 *    سود امتیاز بدهد، پلتفرم دقیقاً همان عادتی را تشویق می‌کند که معامله‌گر را
 *    از بین می‌برد: ریسک بی‌حساب.
 *
 * ۲. سطح باید «کار» بکند، نه فقط عدد باشد. هر سطح سهمیه‌ی تحلیل روزانه‌ی مربی
 *    را بیشتر می‌کند و آواتارهای تازه باز می‌کند — وگرنه یک نشانِ تزئینی است که
 *    بعد از یک بار دیدن، بی‌اثر می‌شود.
 */

/**
 * امتیاز هر رفتار. اعداد نسبی‌اند: یک معامله‌ی *دقیق* دو برابر خودِ معامله می‌ارزد.
 *
 * ⚠️ هیچ‌کدام از این‌ها به سود پاداش نمی‌دهد. سودِ یک معامله‌ی تکی عمدتاً شانس
 * است؛ اگر به آن XP بدهیم، به شانس پاداش داده‌ایم.
 */
export const XP_RULES = {
  tradeClosed: 10,
  tradeWithStop: 15,
  tradeAccurate: 20,
  profileAnswer: 15,
  activeDay: 5,
};

/**
 * سطح‌ها. آستانه‌ها فاصله‌ی فزاینده دارند تا سطح‌های بالا واقعاً ارزش داشته
 * باشند، ولی نه آن‌قدر که کاربر تازه‌کار قبل از سطح دوم خسته شود.
 */
export const LEVELS = [
  { level: 1, title: 'تازه‌وارد', minXp: 0, analyses: 3 },
  { level: 2, title: 'کارآموز', minXp: 100, analyses: 4 },
  { level: 3, title: 'معامله‌گر', minXp: 300, analyses: 5 },
  { level: 4, title: 'باتجربه', minXp: 700, analyses: 6 },
  { level: 5, title: 'منضبط', minXp: 1400, analyses: 8 },
  { level: 6, title: 'تحلیل‌گر', minXp: 2500, analyses: 10 },
  { level: 7, title: 'کهنه‌کار', minXp: 4000, analyses: 12 },
  { level: 8, title: 'استاد بازار', minXp: 6000, analyses: 15 },
];

/**
 * مأموریت‌ها پلکانی‌اند، نه یک‌بارمصرف.
 *
 * پیش‌تر مسیر پیشرفت چهار قدم ثابت داشت و بعد از تمام شدنشان کاربر به بن‌بست
 * می‌خورد: هیچ قدم بعدی‌ای وجود نداشت. حالا هر مأموریت چند پله دارد و با تمام
 * شدن هر پله، پله‌ی بعدی خودش باز می‌شود.
 */
export const MISSIONS = [
  {
    id: 'trades', metric: 'trades', title: 'معامله‌های بسته‌شده',
    hint: 'هر معامله‌ی کامل، یک تجربه‌ی واقعی است — چه سود بدهد چه ضرر.',
    tiers: [1, 5, 15, 40, 100, 250],
  },
  {
    id: 'with-stop', metric: 'tradesWithStop', title: 'معامله با حد ضرر',
    hint: 'حد ضرر تصمیم را از دست هیجانِ لحظه می‌گیرد. مهم‌ترین عادت یک معامله‌گر.',
    tiers: [1, 5, 20, 50, 120],
  },
  {
    id: 'accuracy', metric: 'tradesAccurate', title: 'معامله‌های دقیق',
    hint: 'معامله‌ای که امتیاز دقتش ۸۵ به بالا باشد — بدون توجه به اینکه سود داده یا ضرر.',
    tiers: [1, 5, 15, 40, 100],
  },
  {
    id: 'self-knowledge', metric: 'profileAnswers', title: 'شناخت خودت',
    hint: 'هرچه مربی بیشتر بشناسدت، تحلیل‌هایش دقیق‌تر و شخصی‌تر می‌شود.',
    tiers: [3, 6, 11],
  },
  {
    id: 'consistency', metric: 'activeDays', title: 'روزهای فعال',
    hint: 'بازار را نمی‌شود یک‌شبه یاد گرفت. پیوستگی از شدت مهم‌تر است.',
    tiers: [3, 7, 30, 90, 180],
  },
];

const nonNegative = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.floor(Number(n)) : 0);

/** آمار خام کاربر → امتیاز کل. */
export function calculateXp(stats = {}) {
  const s = {
    trades: nonNegative(stats.trades),
    tradesWithStop: nonNegative(stats.tradesWithStop),
    tradesAccurate: nonNegative(stats.tradesAccurate),
    profileAnswers: nonNegative(stats.profileAnswers),
    activeDays: nonNegative(stats.activeDays),
  };

  return (
    s.trades * XP_RULES.tradeClosed +
    s.tradesWithStop * XP_RULES.tradeWithStop +
    s.tradesAccurate * XP_RULES.tradeAccurate +
    s.profileAnswers * XP_RULES.profileAnswer +
    s.activeDays * XP_RULES.activeDay
  );
}

/** سطحی که این امتیاز به آن می‌رسد. */
export function levelForXp(xp) {
  const points = nonNegative(xp);
  let current = LEVELS[0];
  for (const entry of LEVELS) {
    if (points >= entry.minXp) current = entry;
  }
  return current;
}

/** سهمیه‌ی تحلیل روزانه‌ی این سطح — همان چیزی که سطح را «کاربردی» می‌کند. */
export function analysisLimitForLevel(level) {
  const entry = LEVELS.find((l) => l.level === level);
  return entry ? entry.analyses : LEVELS[0].analyses;
}

/**
 * مأموریت فعالِ هر دسته: کوچک‌ترین پله‌ای که هنوز رد نشده.
 * وقتی همه‌ی پله‌ها رد شده باشند، مأموریت «تمام‌شده» علامت می‌خورد و دیگر
 * هدف تازه‌ای نمی‌سازد — ولی چون پله‌ها تا صدها معامله ادامه دارند، در عمل
 * کاربر خیلی زودتر به سطح‌های بالا می‌رسد تا به ته این فهرست.
 */
export function activeMissions(stats = {}) {
  return MISSIONS.map((mission) => {
    const value = nonNegative(stats[mission.metric]);
    const target = mission.tiers.find((t) => value < t) ?? null;
    const tierIndex = mission.tiers.findIndex((t) => value < t);
    const completedTiers = tierIndex === -1 ? mission.tiers.length : tierIndex;

    return {
      id: mission.id,
      title: mission.title,
      hint: mission.hint,
      current: value,
      target,
      done: target === null,
      // «پله‌ی ۲ از ۵» به کاربر می‌گوید هنوز راه هست — همان چیزی که نبودش
      // مسیر قبلی را به بن‌بست می‌رساند.
      tier: Math.min(completedTiers + 1, mission.tiers.length),
      totalTiers: mission.tiers.length,
    };
  });
}

/** همه‌چیزِ سطح کاربر، یک‌جا — چیزی که API برمی‌گرداند. */
export function buildProgress(stats = {}) {
  const xp = calculateXp(stats);
  const current = levelForXp(xp);
  const next = LEVELS.find((l) => l.level === current.level + 1) ?? null;

  const spanStart = current.minXp;
  const spanEnd = next ? next.minXp : current.minXp;
  const span = spanEnd - spanStart;

  return {
    xp,
    level: current.level,
    title: current.title,
    analysesPerDay: current.analyses,
    nextLevel: next ? { level: next.level, title: next.title, minXp: next.minXp, analyses: next.analyses } : null,
    xpIntoLevel: xp - spanStart,
    xpForNextLevel: next ? span : 0,
    // درصد پیشرفت تا سطح بعد؛ در آخرین سطح، صد.
    percent: next ? Math.min(100, Math.round(((xp - spanStart) / span) * 100)) : 100,
    missions: activeMissions(stats),
  };
}
