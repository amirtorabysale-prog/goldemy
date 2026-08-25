/**
 * Goldemy — پیمان روزانه و گزارش پایان روز
 *
 * یک حلقه‌ی دوسر است، نه دو قابلیت جدا:
 *
 *   صبح: کاربر پیش از اولین معامله، چهار چیز را تعیین می‌کند.
 *   شب:  سایت پیمان صبح را با آنچه واقعاً رخ داد مقایسه می‌کند.
 *
 * چرا این مهم‌ترین مکانیزم ماندگاری است: به کاربر دلیل می‌دهد *پیش از* معامله
 * وارد سایت شود، نه فقط حینش. و چون قضاوتِ شب با معیارِ خودِ کاربر انجام
 * می‌شود نه معیار ما، قابل بحث نیست — کاربر با حرف صبحِ خودش روبه‌رو می‌شود.
 *
 * ⚠️ مثل امتیاز دقت، اینجا هم سود معیار نیست. کسی که سقف زیانش را رعایت کرده
 * و در چارچوب سناریوی خودش مانده، «پایبند» است حتی اگر روزش با ضرر تمام شده
 * باشد. و کسی که سقف را شکسته، پایبند نیست حتی اگر پول درآورده باشد.
 */

import { summarizeAccuracy } from './accuracy.js';

/** ایران از ۱۴۰۱ ساعت تابستانی ندارد، پس اختلاف ثابت است. */
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

/** کلید روزِ تهران — مرزِ روز نیمه‌شب تهران است، نه نیمه‌شب UTC. */
export function dayKey(date = new Date()) {
  return new Date(date.getTime() + TEHRAN_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * تقسیمِ معاملاتِ یک بازه به روزهای تهران — همان چیزی که `tradesOfDay` برای
 * *یک* روز می‌دهد، ولی برای همه‌ی روزها با یک بار خواندن.
 *
 * ⚠️ کلیدها باید دقیقاً همان کلیدِ `dayKey` باشند وگرنه پیمانِ آن روز با
 * معاملاتِ روزِ دیگری سنجیده می‌شود.
 */
export function bucketByDay(opened, closed) {
  const byDay = new Map();
  const bucket = (key) => {
    let b = byDay.get(key);
    if (!b) byDay.set(key, (b = { openedToday: [], closedToday: [] }));
    return b;
  };
  for (const t of opened) bucket(dayKey(t.createdAt)).openedToday.push(t);
  for (const t of closed) if (t.closedAt) bucket(dayKey(t.closedAt)).closedToday.push(t);
  return byDay;
}

/** روزی که هیچ معامله‌ای نداشت. */
export const EMPTY_DAY = { openedToday: [], closedToday: [] };

/** بازه‌ی زمانیِ مطلقِ یک روزِ تهران. */
export function dayRange(key) {
  const start = new Date(`${key}T00:00:00.000Z`).getTime() - TEHRAN_OFFSET_MS;
  return { start: new Date(start), end: new Date(start + 86_400_000) };
}

/**
 * سناریوی روز. «امروز معامله نمی‌کنم» عمداً یک گزینه‌ی درجه‌یک است، نه غیبت
 * از پیمان: تصمیم به معامله نکردن هم یک تصمیم است و باید بشود گرفتش.
 */
export const BIASES = [
  { value: 'up', label: 'صعودی می‌بینم', hint: 'انتظار دارم قیمت بالا برود' },
  { value: 'down', label: 'نزولی می‌بینم', hint: 'انتظار دارم قیمت پایین بیاید' },
  { value: 'neutral', label: 'بی‌جهت / رنج', hint: 'جهت مشخصی ندارم؛ فقط ستاپ خوب' },
  { value: 'stay-out', label: 'امروز معامله نمی‌کنم', hint: 'شرایط مناسب نیست' },
];

export const MAX_TRADES_CEILING = 50;
export const MIN_LOSS_LIMIT = 100_000;

const isBias = (v) => BIASES.some((b) => b.value === v);

/** اعتبارسنجی پیمان. اعداد از کاربر می‌آیند، پس هیچ‌کدام بی‌بررسی رد نمی‌شوند. */
export function validatePlan(input, { rialBalance } = {}) {
  if (!isBias(input?.bias)) return { ok: false, error: 'سناریوی روز را انتخاب کن.' };

  const maxLoss = Math.round(Number(input.maxLoss));
  if (!Number.isFinite(maxLoss) || maxLoss < MIN_LOSS_LIMIT) {
    return { ok: false, error: `سقف زیان روزانه حداقل ${MIN_LOSS_LIMIT.toLocaleString('fa-IR-u-nu-latn')} تومان است.` };
  }
  // سقف زیانی بزرگ‌تر از کل موجودی، سقف نیست.
  if (rialBalance && maxLoss > rialBalance) {
    return { ok: false, error: 'سقف زیان نمی‌تواند از موجودی‌ات بیشتر باشد.' };
  }

  const maxTrades = Math.round(Number(input.maxTrades));
  if (!Number.isFinite(maxTrades) || maxTrades < 1 || maxTrades > MAX_TRADES_CEILING) {
    return { ok: false, error: `حداکثر تعداد ورود باید بین ۱ تا ${MAX_TRADES_CEILING} باشد.` };
  }

  const note = typeof input.note === 'string' ? input.note.trim().slice(0, 160) : '';

  return { ok: true, plan: { bias: input.bias, maxLoss, maxTrades, note: note || null } };
}

/** آیا جهتِ یک معامله با سناریوی روز می‌خواند؟ */
function matchesBias(bias, tradeType) {
  if (bias === 'neutral') return true;
  if (bias === 'stay-out') return false;
  return bias === 'up' ? tradeType === 'BUY' : tradeType === 'SELL';
}

/**
 * وضعیت زنده‌ی امروز نسبت به پیمان — همان چیزی که در ترمینال بالای فرم سفارش
 * نشان داده می‌شود تا کاربر *حین* معامله بداند کجای پیمانش ایستاده.
 *
 * @param openedToday معاملاتی که امروز باز شده‌اند (برای شمارش ورود)
 * @param closedToday معاملاتی که امروز بسته شده‌اند (برای زیان محقق‌شده)
 */
export function liveStatus(plan, { openedToday = [], closedToday = [] } = {}) {
  const tradesUsed = openedToday.length;

  // ⚠️ سقف زیان روی *بدترین نقطه‌ی روز* سنجیده می‌شود، نه روی خالصِ آخر روز.
  //
  // کسی که ۳ میلیون زیان کرده و بعد ۲٫۵ میلیون برگردانده، خالصش ۵۰۰ هزار است —
  // ولی همان لحظه که به سقفش رسید باید دست نگه می‌داشت. اگر خالص را معیار
  // بگیریم، ادامه دادن بعد از رسیدن به سقف (که دقیقاً همان الگوی معامله‌ی
  // انتقامی است) پاداش می‌گیرد به‌شرط اینکه شانس بیاورد.
  const ordered = [...closedToday].sort(
    (a, b) => new Date(a.closedAt ?? a.createdAt) - new Date(b.closedAt ?? b.createdAt)
  );
  let running = 0;
  let worst = 0;
  for (const t of ordered) {
    running += t.pnl ?? 0;
    if (running < worst) worst = running;
  }
  const realized = running;
  // worst می‌تواند صفر باشد؛ -0 در مقایسه‌ی سخت‌گیرانه با 0 برابر نیست.
  const lossUsed = worst < 0 ? -worst : 0;

  const offBias = openedToday.filter((t) => !matchesBias(plan.bias, t.type)).length;

  return {
    tradesUsed,
    tradesLeft: Math.max(0, plan.maxTrades - tradesUsed),
    tradesBreached: tradesUsed > plan.maxTrades,
    lossUsed,
    lossLeft: Math.max(0, plan.maxLoss - lossUsed),
    lossBreached: lossUsed >= plan.maxLoss,
    offBias,
    realized,
  };
}

/**
 * آیا سفارشِ بعدی پیمان امروز را می‌شکند؟ ورودی ترمز رفتاری.
 * برمی‌گرداند: فهرست دلایل، یا آرایه‌ی خالی اگر مشکلی نیست.
 */
export function breachesFor(plan, status, orderType) {
  if (!plan) return [];
  const reasons = [];

  if (plan.bias === 'stay-out') {
    reasons.push('امروز صبح تصمیم گرفتی معامله نکنی.');
  } else if (!matchesBias(plan.bias, orderType)) {
    const label = BIASES.find((b) => b.value === plan.bias)?.label ?? plan.bias;
    reasons.push(`سناریوی امروزت «${label}» بود و این سفارش خلاف آن است.`);
  }
  if (status.tradesUsed >= plan.maxTrades) {
    reasons.push(`سقف ورود امروزت ${plan.maxTrades} معامله بود و به آن رسیده‌ای.`);
  }
  if (status.lossBreached) {
    reasons.push(`زیان امروزت به سقف ${plan.maxLoss.toLocaleString('fa-IR-u-nu-latn')} تومانی رسیده است.`);
  }
  return reasons;
}

const CHECK_PASS = 'pass';
const CHECK_FAIL = 'fail';

/**
 * گزارش پایان روز: پیمان صبح در برابر آنچه رخ داد.
 *
 * تابع خالص است و هیچ دسترسی‌ای به دیتابیس ندارد تا کامل قابل تست بماند.
 */
export function reviewDay({ plan, openedToday = [], closedToday = [] }) {
  const status = liveStatus(plan, { openedToday, closedToday });
  const accuracy = summarizeAccuracy(closedToday);
  const biasLabel = BIASES.find((b) => b.value === plan.bias)?.label ?? plan.bias;

  const checks = [];

  // ترتیب چک‌ها عمدی است: از چیزی که بیشترین پول را نگه می‌دارد شروع می‌شود.
  checks.push({
    key: 'loss',
    label: 'سقف زیان',
    state: status.lossBreached ? CHECK_FAIL : CHECK_PASS,
    detail: status.lossUsed > 0
      ? `${status.lossUsed.toLocaleString('fa-IR-u-nu-latn')} از ${plan.maxLoss.toLocaleString('fa-IR-u-nu-latn')} تومان`
      : 'امروز زیان محقق‌شده‌ای نداشتی',
  });

  checks.push({
    key: 'count',
    label: 'تعداد ورود',
    state: status.tradesBreached ? CHECK_FAIL : CHECK_PASS,
    detail: `${status.tradesUsed} از ${plan.maxTrades} ورود`,
  });

  checks.push({
    key: 'bias',
    label: 'سناریوی روز',
    state: status.offBias > 0 ? CHECK_FAIL : CHECK_PASS,
    detail: status.offBias > 0
      ? `${status.offBias} معامله خلاف «${biasLabel}»`
      : plan.bias === 'stay-out' && status.tradesUsed === 0
        ? 'تصمیم گرفتی معامله نکنی و نکردی'
        : `مطابق «${biasLabel}»`,
  });

  const failed = checks.filter((c) => c.state === CHECK_FAIL);
  const verdict = failed.length === 0 ? 'kept' : failed.length === 1 ? 'slipped' : 'broken';

  return {
    date: plan.date,
    bias: plan.bias,
    biasLabel,
    note: plan.note,
    checks,
    verdict,
    kept: verdict === 'kept',
    trades: status.tradesUsed,
    closed: closedToday.length,
    realized: status.realized,
    accuracy: accuracy.average,
    // بزرگ‌ترین خطای امروز از همان موتور امتیاز دقت می‌آید تا دو جای سایت دو
    // حرف متفاوت نزنند.
    biggestMistake: accuracy.weakestFactor
      ? { label: accuracy.weakestFactor.label, misses: accuracy.weakestFactor.misses, hint: accuracy.weakestFactor.hint }
      : null,
    headline: headlineFor({ verdict, failed, status, plan, accuracy: accuracy.average }),
  };
}

/**
 * یک جمله که کل روز را می‌گوید.
 *
 * ⚠️ عمداً به سود اشاره نمی‌کند مگر وقتی پیمان شکسته شده و سود داشته — چون
 * آن حالت خطرناک‌ترین حالت ممکن است: بازار به بی‌انضباطی پاداش داده و کاربر
 * درسِ غلط را یاد می‌گیرد.
 */
function headlineFor({ verdict, failed, status, plan, accuracy }) {
  if (verdict === 'kept') {
    if (plan.bias === 'stay-out' && status.tradesUsed === 0) {
      return 'گفتی امروز معامله نمی‌کنی و نکردی. صبر هم یک مهارت است و امروز تمرینش کردی.';
    }
    if (status.tradesUsed === 0) return 'امروز معامله‌ای باز نکردی. پیمانت هنوز دست‌نخورده است.';
    if (accuracy !== null && accuracy >= 85) return `کامل در چارچوب پیمانت ماندی و دقتت هم ${accuracy} بود. این همان روزی است که باید تکرارش کنی.`;
    return 'در چارچوب پیمان امروزت ماندی. مهم‌تر از نتیجه‌ی امروز، همین است.';
  }

  if (verdict === 'broken' && status.realized > 0) {
    return 'امروز از پیمانت خارج شدی و سود کردی — و این خطرناک‌ترین حالت ممکن است، چون بازار به بی‌انضباطی پاداش داد.';
  }
  if (failed.some((c) => c.key === 'loss')) {
    return `سقف زیانی که خودت صبح گذاشتی رد شد. سقف وقتی معنا دارد که وقتی به آن می‌رسی، دست نگه داری.`;
  }
  if (failed.some((c) => c.key === 'bias')) {
    return `صبح سناریوی مشخصی داشتی و بعد خلافش معامله کردی. اگر سناریو عوض شده بود، جایش صبح بود نه وسط روز.`;
  }
  return `از ${plan.maxTrades} ورودی که برای خودت تعیین کردی گذشتی. تعداد بیشتر معامله معمولاً یعنی بررسی کمتر.`;
}

/**
 * زنجیره‌ی روزهای پایبند — از امروز/دیروز به عقب.
 *
 * روزهای بدونِ پیمان زنجیره را می‌شکنند: پیمان نبستن یعنی روزی که سنجیده نشده،
 * نه روزی که پایبند بوده. ولی نبودِ پیمانِ *امروز* زنجیره را نمی‌شکند، چون
 * ممکن است کاربر هنوز صبح باشد و نرسیده باشد ثبتش کند.
 */
export function keptStreak(reviews, today = dayKey()) {
  const byDate = new Map(reviews.map((r) => [r.date, r]));
  let streak = 0;
  let cursor = new Date(`${today}T12:00:00.000Z`);

  if (!byDate.has(today)) cursor = new Date(cursor.getTime() - 86_400_000);

  for (;;) {
    const key = cursor.toISOString().slice(0, 10);
    const review = byDate.get(key);
    if (!review || !review.kept) break;
    streak += 1;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return streak;
}
