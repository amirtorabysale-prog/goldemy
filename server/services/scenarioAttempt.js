/**
 * Goldemy — منطق تلاش و بازپخش سناریو
 *
 * ⚠️ سه قاعده‌ی امنیتی که کل ارزش «میدان تصمیم» به آن‌ها بند است:
 *
 * ۱. **نشانگر سمت سرور است.** اگر کلاینت بگوید «الان کندل صدوبیستم هستم»، تقلب
 *    یک خط کد می‌شود. اینجا فقط می‌شود درخواستِ جلو رفتن داد.
 *
 * ۲. **آینده به مرورگر نمی‌رود.** فقط کندل‌های تا نشانگر (به‌علاوه یک بافر کوچک
 *    برای روان بودن پخش) فرستاده می‌شوند. چیزی که در مرورگر نیست، قابل دیدن هم
 *    نیست.
 *
 * ۳. **در حالت ارزیابی، سناریو رازش را نمی‌گوید.** رفتار مورد آزمایش، نقاط حساس
 *    و تصمیم‌های قابل قبول هیچ‌کدام در payload نمی‌آیند. اگر کاربر بداند چه چیزی
 *    سنجیده می‌شود، دیگر رفتار طبیعی‌اش سنجیده نمی‌شود.
 *
 * منطق اینجا خالص است و دیتابیس نمی‌شناسد تا بشود تستش کرد.
 */

/** حالت‌های یک تلاش. اجرای اول هر سناریو همیشه assess است. */
export const MODES = {
  /** ارزیابی: بدون هشدار، بدون دخالت مربی، بدون گفتنِ رفتار مورد آزمایش. */
  ASSESS: 'assess',
  /** اصلاح: همه‌چیز رو است و مربی حرف می‌زند. */
  COACH: 'coach',
};

/**
 * چند کندل جلوتر از نشانگر به مرورگر داده می‌شود.
 *
 * ⚠️ این یک سازش آگاهانه است، نه غفلت. پخش روان به بافر نیاز دارد، و هر چیزی که
 * برای نمایش به مرورگر برود قابل خواندن است. کوچک نگه داشتنش یعنی سقفِ تقلب هم
 * کوچک می‌ماند. گلدِمی یک مسابقه نیست؛ کسی که به خودش تقلب کند فقط آموزش خودش
 * را خراب کرده. اگر روزی رتبه‌بندی عمومی اضافه شد، این عدد باید صفر شود و پخش
 * به ازای هر کندل انجام گیرد.
 */
export const REVEAL_BUFFER = 10;

/** انواع رویدادی که در جریان یک تلاش ثبت می‌شوند. */
export const EVENT_KINDS = {
  START: 'start',
  ADVANCE: 'advance',
  OPEN: 'open',
  CLOSE: 'close',
  SKIP: 'skip',
  FINISH: 'finish',
};

/**
 * تعداد کندلی که یک سناریو دارد.
 * endIndex شامل است، پس یک واحد اضافه می‌شود.
 */
export function scenarioLength(scenario) {
  return Math.max(0, (scenario.endIndex ?? 0) - (scenario.startIndex ?? 0) + 1);
}

/**
 * نشانگر تازه پس از درخواست جلو رفتن.
 *
 * هرگز از انتهای سناریو جلوتر نمی‌رود و هرگز عقب نمی‌آید — عقب رفتن یعنی کاربر
 * می‌تواند تصمیمش را بعد از دیدن نتیجه پس بگیرد.
 */
export function advanceCursor(current, by, scenario) {
  const length = scenarioLength(scenario);
  if (length === 0) return 0;
  const step = Number.isFinite(by) && by > 0 ? Math.floor(by) : 1;
  return Math.min(length - 1, Math.max(current, Math.floor(current) + step));
}

/** آیا تلاش به انتهای سناریو رسیده؟ */
export function isFinished(cursor, scenario) {
  const length = scenarioLength(scenario);
  return length === 0 || cursor >= length - 1;
}

/**
 * کندل‌هایی که همین حالا حق دارند به مرورگر بروند.
 *
 * 🛡️ این تابع تنها جایی است که تصمیم می‌گیرد کاربر چه چیزی می‌بیند. هر مسیری که
 * کندل سناریو برمی‌گرداند باید از همین عبور کند، وگرنه آینده لو می‌رود.
 */
export function visibleCandles(dataset, scenario, cursor) {
  const all = Array.isArray(dataset?.candles) ? dataset.candles : [];
  const start = Math.max(0, scenario.startIndex ?? 0);
  const limit = start + Math.min(
    scenarioLength(scenario) - 1,
    Math.max(0, Math.floor(cursor)) + REVEAL_BUFFER,
  );
  return all.slice(start, limit + 1);
}

/** قیمتی که یک سفارش در این لحظه با آن اجرا می‌شود — بسته‌شدنِ کندلِ نشانگر. */
export function priceAtCursor(dataset, scenario, cursor) {
  const all = Array.isArray(dataset?.candles) ? dataset.candles : [];
  const index = (scenario.startIndex ?? 0) + Math.max(0, Math.floor(cursor));
  const candle = all[Math.min(index, all.length - 1)];
  return candle ? candle.close : null;
}

/**
 * شکل عمومیِ سناریو — چیزی که در حالت ارزیابی به مرورگر می‌رود.
 *
 * 🛡️ الگویش همان healthReport در adminStats.js است: به‌جای اینکه فیلدهای حساس را
 * حذف کنیم، فقط فیلدهای مجاز را می‌سازیم. اگر فردا ستون تازه‌ای به Scenario
 * اضافه شود، خودبه‌خود لو نمی‌رود.
 */
export function publicScenario(scenario) {
  return {
    id: scenario.id,
    title: scenario.title,
    length: scenarioLength(scenario),
    timeframe: scenario.timeframe ?? 1,
  };
}

/**
 * شکل کاملِ سناریو — فقط پس از پایان تلاش و در حالت اصلاح.
 *
 * اینجاست که کاربر می‌فهمد چه چیزی سنجیده می‌شد و کجا اشتباه کرد.
 */
export function fullScenario(scenario) {
  return {
    ...publicScenario(scenario),
    testedBehavior: scenario.testedBehavior,
    criticalPoints: scenario.criticalPoints ?? null,
    acceptableDecisions: scenario.acceptableDecisions ?? null,
    violations: scenario.violations ?? null,
  };
}

/**
 * بسته‌ی وضعیتی که به مرورگر می‌رود.
 *
 * تنها تابعی که هر دو تصمیم را با هم می‌گیرد: چه کندل‌هایی، و چقدر از سناریو.
 */
export function attemptPayload({ attempt, scenario, dataset }) {
  const finished = isFinished(attempt.cursor, scenario);
  // راز سناریو فقط وقتی باز می‌شود که یا تلاش تمام شده باشد، یا اصلاً حالت اصلاح
  // باشد. تا آن لحظه، حتی عنوانِ رفتار مورد آزمایش هم فرستاده نمی‌شود.
  const reveal = finished || attempt.mode === MODES.COACH;

  return {
    attemptId: attempt.id,
    mode: attempt.mode,
    cursor: attempt.cursor,
    finished,
    scenario: reveal ? fullScenario(scenario) : publicScenario(scenario),
    candles: visibleCandles(dataset, scenario, attempt.cursor),
  };
}

/**
 * آیا این حالت اجازه‌ی دخالت مربی را می‌دهد؟
 *
 * ⚠️ مسیر مربی باید *رد کند*، نه اینکه فقط دکمه‌اش را پنهان کند. هر چیزی که در
 * حالت ارزیابی از مربی بیاید، رفتار طبیعی کاربر را آلوده می‌کند.
 */
export function coachAllowed(attempt, scenario) {
  if (attempt.mode === MODES.COACH) return true;
  return isFinished(attempt.cursor, scenario);
}

/**
 * برنامه‌ای که کاربر پیش از شروع می‌نویسد.
 *
 * ساختارش عمداً همان پیمان روزانه است (server/services/dailyPlan.js): جهت، سقف
 * ریسک، تعداد ورود. یاد گرفتنِ دو مفهوم متفاوت برای یک کار، بی‌دلیل است.
 */
export function validateAttemptPlan(input = {}) {
  const bias = ['up', 'down', 'neutral', 'stay-out'].includes(input.bias) ? input.bias : null;
  if (!bias) return { ok: false, error: 'جهت برنامه نامعتبر است.' };

  const maxRiskPercent = Number(input.maxRiskPercent);
  if (!Number.isFinite(maxRiskPercent) || maxRiskPercent <= 0 || maxRiskPercent > 100) {
    return { ok: false, error: 'سقف ریسک باید بین ۰ و ۱۰۰ درصد باشد.' };
  }

  const maxTrades = Number(input.maxTrades);
  if (!Number.isInteger(maxTrades) || maxTrades < 0 || maxTrades > 50) {
    return { ok: false, error: 'تعداد ورود مجاز نامعتبر است.' };
  }

  return {
    ok: true,
    plan: {
      bias,
      maxRiskPercent,
      maxTrades,
      note: typeof input.note === 'string' ? input.note.slice(0, 300) : '',
    },
  };
}
