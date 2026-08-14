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

export const ATTEMPT_STATUS = { PLANNING: 'PLANNING', ACTIVE: 'ACTIVE', FINISHED: 'FINISHED' };
export const canLockPlan = (attempt) => attempt?.status === ATTEMPT_STATUS.PLANNING && !attempt?.plan;
export const canAct = (attempt) => attempt?.status === ATTEMPT_STATUS.ACTIVE && !attempt?.finishedAt;

/**
 * چند کندل جلوتر از نشانگر به مرورگر داده می‌شود.
 *
 * 🐛 این عدد ده بود، با این استدلال که «پخش روان به بافر نیاز دارد و سقفِ تقلب
 * کوچک می‌ماند». وقتی رابط کاربری ساخته شد معلوم شد آن استدلال از پایه غلط
 * بوده: پخش اینجا اصلاً پیوسته نیست — کاربر دکمه می‌زند و سرور جواب می‌دهد. پس
 * بافر هیچ روانی‌ای نمی‌خرید و در عوض چارت ده کندلِ آینده را *مستقیم رسم
 * می‌کرد*. یعنی کاربر جواب را می‌دید و بعد تصمیم می‌گرفت.
 *
 * حالا صفر است. اگر روزی پخش خودکار اضافه شد، بافر می‌تواند برگردد — ولی آن
 * موقع باید همراهش کلاینت هم کندل‌های بافر را *پنهان* کند، نه اینکه فقط
 * بگیردشان.
 */
export const REVEAL_BUFFER = 0;

/** انواع رویدادی که در جریان یک تلاش ثبت می‌شوند. */
export const EVENT_KINDS = {
  START: 'start',
  ADVANCE: 'advance',
  OPEN: 'open',
  CLOSE: 'close',
  SKIP: 'skip',
  FINISH: 'finish',
  PLAN_LOCK: 'plan-lock',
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

/**
 * چند کندلِ *پیش از* شروع سناریو به‌عنوان زمینه نشان داده می‌شود.
 *
 * 🐛 نسخه‌ی اول این را نداشت و کاربر در کندل اول فقط یازده کندل می‌دید — یعنی
 * از او خواسته می‌شد بدون هیچ تصویری از بازار تصمیم بگیرد. آن دیگر تمرینِ
 * تصمیم‌گیری نیست، حدس زدن است.
 *
 * ⚠️ این کندل‌ها *گذشته*اند، نه آینده. هر چیزی که پیش از startIndex باشد
 * اطلاعاتی درباره‌ی ادامه‌ی سناریو نمی‌دهد، پس نشان دادنش هیچ رازی را لو
 * نمی‌دهد.
 */
export const CONTEXT_BARS = 60;

export function normalizedContextBars(scenario) {
  return Number.isFinite(scenario?.contextBars)
    ? Math.max(0, Math.floor(scenario.contextBars)) : CONTEXT_BARS;
}

/**
 * کندل‌های زمینه — پیش از شروع سناریو.
 *
 * ⚠️ عمداً از visibleCandles جدا برگردانده می‌شود و با آن یکی نمی‌شود. نمره‌دهی
 * با شماره‌ی کندلِ سناریو کار می‌کند (openCursor)، و اگر زمینه به همان آرایه
 * چسبانده می‌شد، همه‌ی آن شماره‌ها به اندازه‌ی طول زمینه جابه‌جا می‌شدند و
 * تشخیص FOMO روی کندل اشتباهی انجام می‌گرفت.
 */
export function contextCandles(dataset, scenario) {
  const all = Array.isArray(dataset?.candles) ? dataset.candles : [];
  const start = Math.min(all.length, Math.max(0, Math.floor(scenario.startIndex ?? 0)));
  const requested = normalizedContextBars(scenario);
  return all.slice(Math.max(0, start - requested), start);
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
export function publicScenario(scenario, dataset) {
  return {
    id: scenario.id,
    title: scenario.title,
    length: scenarioLength(scenario),
    timeframe: dataset?.timeframe ?? 1,
    contextBars: normalizedContextBars(scenario),
  };
}

/**
 * شکل کاملِ سناریو — فقط پس از پایان تلاش و در حالت اصلاح.
 *
 * اینجاست که کاربر می‌فهمد چه چیزی سنجیده می‌شد و کجا اشتباه کرد.
 */
export function fullScenario(scenario, dataset) {
  return {
    ...publicScenario(scenario, dataset),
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
  const status = attempt.finishedAt ? ATTEMPT_STATUS.FINISHED : (attempt.status ?? ATTEMPT_STATUS.ACTIVE);
  const planning = status === ATTEMPT_STATUS.PLANNING;
  const reachedEnd = isFinished(attempt.cursor, scenario);
  // رسیدن نشانگر به کندل آخر با پایان رسمی تلاش یکی نیست. تا وقتی finishedAt ثبت
  // نشده، حتی در حالت مربی نیز هیچ پاسخ یا نشانه‌ی آینده‌ای افشا نمی‌شود.
  const finished = Boolean(attempt.finishedAt);

  return {
    attemptId: attempt.id,
    mode: attempt.mode,
    status,
    activatedAt: attempt.activatedAt ?? null,
    cursor: attempt.cursor,
    finished,
    reachedEnd,
    canFinish: !planning && canFinishAttempt(attempt, scenario),
    scenario: finished ? fullScenario(scenario, dataset) : publicScenario(scenario, dataset),
    // زمینه و کندل‌های سناریو جدا می‌مانند: چارت هر دو را می‌کشد، ولی هر جای
    // دیگری که با شماره‌ی کندل کار می‌کند فقط دومی را می‌بیند.
    context: contextCandles(dataset, scenario),
    candles: planning ? [] : visibleCandles(dataset, scenario, attempt.cursor),
  };
}

/** آیا کاربر همین حالا اجازه دارد تلاش را رسماً تمام کند؟ */
export function canFinishAttempt(attempt, scenario) {
  return Boolean(scenario?.allowEarlyFinish) || isFinished(attempt?.cursor ?? 0, scenario);
}

/** زمان تصمیم‌گیری فقط از لحظه‌ی قفل برنامه حساب می‌شود، نه ساخت Attempt. */
export function decisionDurationMs(attempt, endedAt = new Date()) {
  if (!attempt?.activatedAt) return 0;
  return Math.max(0, new Date(endedAt).getTime() - new Date(attempt.activatedAt).getTime());
}

/** حد قبولی میدان، متعلق به همان درس است و همراه نتیجه به UI می‌رود. */
export function arenaPassThreshold(lesson) {
  return Number.isFinite(lesson?.arenaPassScore) ? lesson.arenaPassScore : 70;
}

/**
 * آیا این حالت اجازه‌ی دخالت مربی را می‌دهد؟
 *
 * ⚠️ مسیر مربی باید *رد کند*، نه اینکه فقط دکمه‌اش را پنهان کند. هر چیزی که در
 * حالت ارزیابی از مربی بیاید، رفتار طبیعی کاربر را آلوده می‌کند.
 */
export function coachAllowed(attempt, scenario) {
  return Boolean(attempt.finishedAt);
}

/**
 * برنامه‌ای که کاربر پیش از شروع می‌نویسد.
 *
 * ساختارش عمداً همان پیمان روزانه است (server/services/dailyPlan.js): جهت، سقف
 * ریسک، تعداد ورود. یاد گرفتنِ دو مفهوم متفاوت برای یک کار، بی‌دلیل است.
 */
export function validateAttemptPlan(input = {}) {
  const bias = ['up', 'down', 'neutral'].includes(input.bias) ? input.bias : null;
  if (!bias) return { ok: false, error: 'جهت برنامه نامعتبر است.' };

  const maxRiskPercent = Number(input.maxRiskPercent);
  if (!Number.isFinite(maxRiskPercent) || maxRiskPercent <= 0 || maxRiskPercent > 20) {
    return { ok: false, error: 'سقف ریسک واقعی باید بین ۰ و ۲۰ درصد باشد.' };
  }

  const maxTrades = Number(input.maxTrades);
  if (!Number.isInteger(maxTrades) || maxTrades < 1 || maxTrades > 50) {
    return { ok: false, error: 'تعداد ورود مجاز نامعتبر است.' };
  }

  const entryConditions = typeof input.entryConditions === 'string' ? input.entryConditions.trim().slice(0, 1000) : '';
  const invalidationConditions = typeof input.invalidationConditions === 'string' ? input.invalidationConditions.trim().slice(0, 1000) : '';
  if (!entryConditions) return { ok: false, error: 'شرایط ورود را بنویس.' };
  if (!invalidationConditions) return { ok: false, error: 'شرایط ابطال تحلیل را بنویس.' };

  return {
    ok: true,
    plan: {
      bias,
      maxRiskPercent,
      maxTrades,
      entryConditions,
      invalidationConditions,
      note: typeof input.note === 'string' ? input.note.slice(0, 300) : '',
    },
  };
}
