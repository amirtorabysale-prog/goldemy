/**
 * Goldemy — Trading DNA Engine
 *
 * پیش از این فایل، شاخص‌های روان‌شناختی (طمع، ترس، انضباط) هیچ‌وقت از روی معاملات
 * واقعی محاسبه نمی‌شدند — فقط عددی بودند که مدل زبانی در هر گفتگو حدس می‌زد.
 * این فایل آن حدس را با محاسبه‌ی واقعی از تاریخچه‌ی معاملات جایگزین می‌کند.
 *
 * همه‌ی توابع خالص‌اند (بدون دیتابیس)، تا قابل تست و قابل استدلال باشند.
 * ورودی همیشه آرایه‌ای از معاملات بسته‌شده با این شکل است:
 *   { type, goldAmount, entryPrice, pnl, createdAt, closedAt, isFomo, isRevenge }
 */

// حداقل نمونه‌ی لازم قبل از اینکه شاخص‌ها را «واقعی» بدانیم؛ کمتر از این، عدد خنثی
// (۵۰) برگردانده می‌شود تا یک یا دو معامله باعث نوسان بی‌معنی نشود.
const MIN_SAMPLE_FOR_PSYCHOLOGY = 3;
const NEUTRAL_SCORE = 50;

// مرجع «نگه‌داشتن طمع‌کارانه»: میانگین نگه‌داشتن پوزیشن سودده حول این مقدار خنثی
// فرض می‌شود؛ هر دوبرابر شدن ±۲۵ امتیاز جابه‌جا می‌کند (مقیاس لگاریتمی، کراندار).
const GREED_REFERENCE_HOLD_MS = 5 * 60 * 1000; // ۵ دقیقه

// بستن یک پوزیشن سودده زودتر از این آستانه، در این شبیه‌ساز (تیک هر ۱ ثانیه)
// نشانه‌ی عجله/ترس از دست دادن سود است، نه تحلیل.
const FEAR_QUICK_CLOSE_MS = 30 * 1000; // ۳۰ ثانیه

// معامله‌ی انتقام‌جویانه: باز کردن معامله‌ی جدید کمتر از این مدت پس از یک ضرر
const REVENGE_WINDOW_MS = 5 * 60 * 1000; // ۵ دقیقه

// FOMO: خرید نزدیک به سقف ۲۴ ساعته
const FOMO_HIGH_PROXIMITY_RATIO = 0.995;

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const round = (value) => Math.round(value);

// ══════════════════════════════════════════════
// تشخیص رویداد در لحظه‌ی تسویه (به داده‌ی زنده‌ی بازار نیاز دارد)
// ══════════════════════════════════════════════

/** آیا این خرید، نزدیک به سقف ۲۴ ساعته انجام شده؟ (تعریف عملیاتیِ FOMO) */
export function detectFomo({ type, entryPrice, high24h }) {
  return type === 'BUY' && Number.isFinite(high24h) && entryPrice >= high24h * FOMO_HIGH_PROXIMITY_RATIO;
}

/** آیا این معامله کمتر از REVENGE_WINDOW_MS پس از یک ضررِ قبلی باز شده؟ */
export function detectRevenge({ previousClosedTrade, openedAt }) {
  if (!previousClosedTrade || !previousClosedTrade.closedAt) return false;
  if ((previousClosedTrade.pnl ?? 0) >= 0) return false;
  const gap = new Date(openedAt).getTime() - new Date(previousClosedTrade.closedAt).getTime();
  return gap >= 0 && gap < REVENGE_WINDOW_MS;
}

// ══════════════════════════════════════════════
// شاخص‌های آماری — از کل تاریخچه‌ی معاملات بسته‌شده
// ══════════════════════════════════════════════

/**
 * طمع و ترس، هر دو از روی مدت نگه‌داشتن پوزیشن‌های سودده.
 *
 *   طمع: میانگین مدت نگه‌داشتن پوزیشن سودده. بیشتر از مرجع = طمع بیشتر
 *        (سود در حال رشد را رها نمی‌کند حتی وقتی زمان معقول گذشته).
 *   ترس: چه نسبتی از پوزیشن‌های سودده در کمتر از ۳۰ ثانیه بسته شده‌اند
 *        (عجله برای قفل کردن سود از ترسِ از دست دادنش).
 *
 * این دو مکمل هم‌اند، نه متضاد: یک معامله‌گر می‌تواند هم زمان زیادی نگه دارد
 * (طمع در میانگین) و هم گاهی از ترس زود ببندد (ترس در پراکندگی).
 */
export function computeGreedFear(closedTrades) {
  const winners = closedTrades.filter((t) => (t.pnl ?? 0) > 0 && t.createdAt && t.closedAt);

  if (winners.length < MIN_SAMPLE_FOR_PSYCHOLOGY) {
    return { greedLevel: NEUTRAL_SCORE, fearLevel: NEUTRAL_SCORE, sampleSize: winners.length };
  }

  const durationsMs = winners.map((t) => Math.max(new Date(t.closedAt).getTime() - new Date(t.createdAt).getTime(), 1));
  const avgHoldMs = durationsMs.reduce((sum, d) => sum + d, 0) / durationsMs.length;

  const greedLevel = clamp(round(NEUTRAL_SCORE + 25 * Math.log2(avgHoldMs / GREED_REFERENCE_HOLD_MS)), 0, 100);

  const quickCloses = durationsMs.filter((d) => d < FEAR_QUICK_CLOSE_MS).length;
  const fearLevel = clamp(round((quickCloses / winners.length) * 100), 0, 100);

  return { greedLevel, fearLevel, sampleSize: winners.length };
}

/**
 * انضباط — فعلاً یک شاخص جایگزین (proxy)، نه فرمول نهایی.
 *
 * تعریف نهایی در سند معماری «رعایت حد سود/ضرر» است، ولی حد سود/ضرر هنوز در
 * موتور معاملاتی وجود ندارد (T5). تا آن زمان، انضباط را از نبود معاملات
 * احساسی (FOMO) و انتقام‌جویانه می‌سنجیم — که هر دو از قبل قابل تشخیص‌اند.
 * وقتی T5 اضافه شد، رعایت SL/TP باید به این فرمول اضافه شود.
 */
export function computeDiscipline(closedTrades) {
  const total = closedTrades.length;
  if (total < MIN_SAMPLE_FOR_PSYCHOLOGY) return NEUTRAL_SCORE;

  const flawed = closedTrades.filter((t) => t.isFomo || t.isRevenge).length;
  return clamp(round(100 - (flawed / total) * 100), 0, 100);
}

/**
 * ریسک‌پذیری — میانگین نسبت «ارزش معامله به سرمایه‌ی در دسترس در لحظه‌ی بازکردن».
 *
 * سرمایه‌ی هر لحظه از سود/زیانِ معاملاتی که تا آن لحظه بسته شده‌اند به‌دست می‌آید
 * (نه ارزش لحظه‌ای پوزیشن‌های باز، که نوسان می‌کند). یعنی یک بازپخش تاریخی ساده:
 * معاملات را به ترتیب زمان باز شدن مرور می‌کنیم و برای هرکدام، سرمایه را از سود
 * معاملاتی که قبل از باز شدنِ آن بسته شده بودند حساب می‌کنیم.
 *
 * خروجی یک نسبت است (مثلاً ۰٫۱۵ یعنی به‌طور میانگین ۱۵٪ از سرمایه در هر معامله).
 */
export function computeAvgRiskRatio(closedTrades, initialBalance) {
  if (closedTrades.length === 0) return 0;

  // ⚡ نسخه‌ی اولِ این تابع برای *هر* معامله، *همه‌ی* معاملات را فیلتر می‌کرد —
  // یعنی O(n²). با ۱٬۰۰۰ معامله می‌شد یک میلیون عملیات، و چون این محاسبه داخل
  // تراکنشِ بستنِ هر معامله اجرا می‌شود (settleOpenTrade)، کلِ سرور — که تک‌رشته‌ای
  // است — همان‌جا قفل می‌شد. در تست بار، همین یک تابع سرور را ده‌ها ثانیه
  // متوقف می‌کرد و کاربرانِ دیگر حتی صفحه‌ی اصلی را هم بالا نمی‌آوردند.
  //
  // حالا معاملات یک‌بار بر اساس زمانِ *بسته شدن* مرتب می‌شوند و سود تجمعی‌شان
  // به‌صورت پیشوندی نگه داشته می‌شود؛ برای هر معامله با یک جست‌وجوی دودویی
  // می‌فهمیم تا لحظه‌ی باز شدنش چقدر سود/زیان محقق شده بود. نتیجه‌ی عددی
  // دقیقاً همان قبلی است — فقط O(n log n).
  const settled = closedTrades
    .filter((t) => t.closedAt)
    .map((t) => ({ at: new Date(t.closedAt).getTime(), pnl: t.pnl ?? 0 }))
    .sort((a, b) => a.at - b.at);

  const closedTimes = settled.map((s) => s.at);
  const cumulativePnl = new Array(settled.length + 1).fill(0);
  for (let i = 0; i < settled.length; i++) cumulativePnl[i + 1] = cumulativePnl[i] + settled[i].pnl;

  /** چند معامله *اکیداً پیش از* این لحظه بسته شده بودند. */
  const countClosedBefore = (time) => {
    let lo = 0;
    let hi = closedTimes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (closedTimes[mid] < time) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  let sum = 0;
  for (const trade of closedTrades) {
    const openedAt = new Date(trade.createdAt).getTime();
    const realizedBeforeOpen = cumulativePnl[countClosedBefore(openedAt)];

    // سرمایه هرگز کمتر از موجودی اولیه فرض نمی‌شود — از تقسیم بر عددی نزدیک صفر
    // یا منفی (وقتی کاربر در ضرر عمیق است) جلوگیری می‌کند.
    const equityAtOpen = Math.max(initialBalance + realizedBeforeOpen, initialBalance * 0.05);
    sum += (trade.goldAmount * trade.entryPrice) / equityAtOpen;
  }

  return sum / closedTrades.length;
}

/** برچسب توصیفی — کدام گرایش از بقیه برجسته‌تر است. */
export function computeDominantTrait({ greedLevel, fearLevel, disciplineScore, totalTrades }) {
  if (totalTrades < MIN_SAMPLE_FOR_PSYCHOLOGY) return 'در حال شکل‌گیری';

  const candidates = [
    { trait: 'طمع‌کار', weight: (greedLevel - NEUTRAL_SCORE) / NEUTRAL_SCORE },
    { trait: 'محتاط', weight: fearLevel / 100 },
    { trait: 'احساساتی', weight: (NEUTRAL_SCORE - disciplineScore) / NEUTRAL_SCORE },
  ];

  const strongest = candidates.reduce((best, c) => (c.weight > best.weight ? c : best));
  return strongest.weight >= 0.3 ? strongest.trait : 'متعادل';
}

// ══════════════════════════════════════════════
// خروجی نهایی — همه‌چیز یک‌جا، برای جایگزینی کامل ردیف UserTradingDNA
// ══════════════════════════════════════════════

/**
 * کل شناسنامه‌ی رفتاری کاربر را از صفر، از روی تاریخچه‌ی معاملات بسته‌شده می‌سازد.
 * عمداً «افزایشی» نیست: هر بار همه‌چیز از داده‌ی واقعی بازسازی می‌شود، تا هیچ‌وقت
 * دچار انحراف (drift) نسبت به تاریخچه‌ی واقعی نشود.
 */
export function computeDnaSnapshot(closedTrades, initialBalance) {
  const totalTrades = closedTrades.length;
  const winningTrades = closedTrades.filter((t) => (t.pnl ?? 0) > 0).length;
  const totalPnl = closedTrades.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  const fomoTrades = closedTrades.filter((t) => t.isFomo).length;
  const revengeTrades = closedTrades.filter((t) => t.isRevenge).length;

  const { greedLevel, fearLevel } = computeGreedFear(closedTrades);
  const disciplineScore = computeDiscipline(closedTrades);
  const avgRiskReward = computeAvgRiskRatio(closedTrades, initialBalance);
  const dominantTrait = computeDominantTrait({ greedLevel, fearLevel, disciplineScore, totalTrades });

  return {
    totalTrades,
    winRate: totalTrades > 0 ? round((winningTrades / totalTrades) * 100) : 0,
    totalPnl,
    fomoTrades,
    revengeTrades,
    greedLevel,
    fearLevel,
    disciplineScore,
    avgRiskReward,
    dominantTrait,
  };
}
