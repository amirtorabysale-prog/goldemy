/**
 * Goldemy — مسیر شروع (Onboarding Journey)
 *
 * کاربر تازه‌ای که وارد می‌شود، با هفت بخشِ آماده روبه‌رو است و هیچ‌کدام به او
 * نمی‌گویند «از کجا شروع کن». نتیجه‌اش قابل پیش‌بینی است: چند کلیک، یک معامله‌ی
 * تصادفی، و رفتن. این ماژول همان چیزی است که دولینگو دارد — یک مسیرِ مرتب که
 * هر قدمش با *انجام دادن* باز می‌شود، نه با خواندن.
 *
 * ترتیب قدم‌ها عمدی است:
 *   ۱. آشنایی      — بدون آن، مربی نمی‌داند با چه کسی حرف می‌زند
 *   ۲. میدان تصمیم — سنجش: کاربر بدون ریسکِ پول واقعی چه تصمیمی می‌گیرد
 *   ۳. ترمینال     — حالا که سنجیده شد، ابزار واقعی معرفی می‌شود
 *   ۴. مسیر آموزش  — نقطه‌ضعفی که در دو قدم قبل دیده شد، اینجا ترمیم می‌شود
 *
 * ⚠️ چرا هیچ جدولی برای «قدم‌های انجام‌شده» نداریم: وضعیت هر قدم از همان داده‌ی
 * واقعیِ موجود خوانده می‌شود (پاسخ‌ها، تلاش‌ها، معاملات، درس‌ها). یک جدول موازی
 * یعنی دو منبع حقیقت که دیر یا زود از هم جدا می‌شوند — کاربری که معامله کرده
 * ولی پرچمش ثبت نشده، برای همیشه در قدم دوم گیر می‌کند. تنها چیزی که ذخیره
 * می‌شود، تصمیم‌های خودِ کاربر است: «فعلاً رد کن» و «کِی تمام شد».
 *
 * ⚠️ شناسه‌ی قدم‌ها هرگز عوض نمی‌شود — کلاینت و تست‌ها به همین‌ها وصل‌اند.
 */

/**
 * @typedef {object} JourneySignals
 * @property {number} pendingProfileQuestions — سؤال‌های آشناییِ بی‌پاسخ
 * @property {number} finishedAttempts — تلاش‌های تمام‌شده‌ی میدان تصمیم
 * @property {number} closedTrades — معامله‌های بسته‌شده در ترمینال
 * @property {number} passedLessons — درس‌هایی که قبول شده‌اند
 * @property {Date|null} [skippedAt] — کاربر مسیر را کنار گذاشته
 * @property {Date|null} [completedAt] — مسیر قبلاً تمام شده
 */

/**
 * تعریف قدم‌ها.
 *
 * `signal` می‌گوید کدام عدد از JourneySignals این قدم را می‌بندد و `target`
 * می‌گوید چند تا لازم است. همه‌شان الان ۱‌اند و عمداً هم همین‌طور می‌مانند:
 * هدفِ مسیر شروع، *یک‌بار* لمس کردن هر بخش است، نه مسلط شدن. تسلط کار مسیر
 * آموزش است که خودش نمره و مرور فاصله‌دار دارد.
 */
export const JOURNEY_STEPS = [
  {
    id: 'profile',
    order: 1,
    title: 'بگو کی هستی',
    kicker: 'قدم اول',
    route: 'dashboard',
    signal: 'answeredProfile',
    target: 1,
    description:
      'سه سؤال کوتاه؛ نه بیشتر. تا وقتی هوگو نداند چقدر تجربه داری و دنبال چه هستی، هر چیزی بگوید حدس است.',
    cta: 'شروع کن',
    reward: 'مربی با زبان خودت حرف می‌زند',
    hugo: {
      mood: 'playful',
      line: 'سلام! من هوگوام. قبل از هر چیز سه سؤال بپرسم تا بدانم با کی طرفم؟',
    },
    doneHugo: {
      mood: 'happy',
      line: 'خب، حالا می‌دانم با کی حرف می‌زنم. برویم سراغ کار اصلی.',
    },
  },
  {
    id: 'arena',
    order: 2,
    title: 'یک تصمیم بگیر',
    kicker: 'قدم دوم',
    route: 'arena',
    signal: 'finishedAttempts',
    target: 1,
    description:
      'میدان تصمیم: یک بازار واقعیِ گذشته که کندل‌هایش جلو می‌روند. اول برنامه‌ات را می‌نویسی، بعد تصمیم می‌گیری. هیچ پولی — نه واقعی نه مجازی — درگیر نیست.',
    cta: 'برو به میدان تصمیم',
    reward: 'می‌فهمیم کجای کار محکمی و کجا نه',
    hugo: {
      mood: 'thinking',
      line: 'قبل از اینکه چیزی یادت بدهم، باید ببینم الان چطور تصمیم می‌گیری. یک تلاش کافی است.',
    },
    doneHugo: {
      mood: 'proud',
      line: 'اولین تلاشت ثبت شد. حالا یک نقطه‌ی شروع داریم که بشود از آن اندازه گرفت.',
    },
  },
  {
    id: 'terminal',
    order: 3,
    title: 'ابزار را دستت بگیر',
    kicker: 'قدم سوم',
    route: 'terminal',
    signal: 'closedTrades',
    target: 1,
    description:
      'ترمینال معاملاتی: چارت زنده‌ی طلای آبشده، حد سود و حد ضرر، و دفتر پوزیشن‌ها. یک معامله باز کن و ببندش تا ابزار زیر دستت جا بیفتد.',
    cta: 'برو به ترمینال',
    reward: 'امتیاز دقت روی معامله‌ات باز می‌شود',
    hugo: {
      mood: 'surprised',
      line: 'این‌جا همه چیز زنده است. یک معامله‌ی کوچک باز کن و ببند — بزرگی‌اش اصلاً مهم نیست.',
    },
    doneHugo: {
      mood: 'happy',
      line: 'اولین معامله‌ات بسته شد. از این به بعد هر معامله یک امتیاز دقت دارد.',
    },
  },
  {
    id: 'academy',
    order: 4,
    title: 'اولین درس را قبول شو',
    kicker: 'قدم چهارم',
    route: 'academy',
    signal: 'passedLessons',
    target: 1,
    description:
      'مسیر آموزش مهارت: درس، آزمون، تمرین. همان جایی که ضعف‌های دو قدم قبل ترمیم می‌شوند.',
    cta: 'برو به مسیر آموزش',
    reward: 'مسیر مهارت‌ها برایت باز می‌شود',
    hugo: {
      mood: 'thinking',
      line: 'دیدی چه کار کردی؛ حالا وقتش است بفهمی چرا. یک درس را تا قبولی جلو ببر.',
    },
    doneHugo: {
      mood: 'celebrate',
      line: 'اولین درست قبول شد! مسیر شروع تمام است — از این‌جا به بعد خودت انتخاب می‌کنی.',
    },
  },
];

export const JOURNEY_STEP_IDS = JOURNEY_STEPS.map((s) => s.id);

/** عدد را به یک شمارنده‌ی سالم تبدیل می‌کند؛ ورودی خراب هیچ‌وقت قدم را باز نکند. */
function count(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * سیگنال‌های خام را به شمارنده‌ی هر قدم تبدیل می‌کند.
 * سؤال‌های آشنایی برعکس بقیه‌اند: آن‌جا عددِ *باقی‌مانده* را داریم، نه انجام‌شده.
 */
function progressFor(step, signals) {
  if (step.signal === 'answeredProfile') {
    return count(signals.pendingProfileQuestions) === 0 ? 1 : 0;
  }
  return count(signals[step.signal]);
}

/**
 * وضعیت کاملِ مسیر شروع.
 *
 * قدم‌ها ترتیبی‌اند: قدم بعدی تا وقتی قبلی تمام نشده قفل است. اما اگر کاربر
 * قدمِ جلوتر را از راهِ خودش انجام داده باشد (مثلاً مستقیم رفته ترمینال و
 * معامله کرده)، همان قدم انجام‌شده حساب می‌شود — مسیر نباید کاری را که واقعاً
 * انجام شده انکار کند.
 *
 * @param {JourneySignals} signals
 * @param {Record<string, string>} [contentOverrides] — از «مدیریت محتوا و ظاهر»
 *   (namespace=onboarding)؛ کلید هر فیلد `steps.<id>.<field>` است. نبودِ کلید
 *   یعنی همان متنِ پیش‌فرضِ بالا دست‌نخورده می‌ماند.
 */
export function journeyState(signals = {}, contentOverrides = {}) {
  const skipped = Boolean(signals.skippedAt);
  const storedCompletedAt = signals.completedAt || null;
  const text = (step, fieldName) => contentOverrides[`steps.${step.id}.${fieldName}`] ?? step[fieldName];

  const steps = [];
  let currentAssigned = false;

  for (const step of JOURNEY_STEPS) {
    const current = progressFor(step, signals);
    const done = current >= step.target;

    // اولین قدمِ انجام‌نشده «قدم فعلی» است؛ بقیه‌ی انجام‌نشده‌ها قفل‌اند.
    let status;
    if (done) status = 'done';
    else if (!currentAssigned) { status = 'current'; currentAssigned = true; }
    else status = 'locked';

    steps.push({
      id: step.id,
      order: step.order,
      title: text(step, 'title'),
      kicker: text(step, 'kicker'),
      description: text(step, 'description'),
      cta: text(step, 'cta'),
      reward: text(step, 'reward'),
      route: step.route,
      status,
      goal: { current: Math.min(current, step.target), target: step.target },
      hugo: done ? step.doneHugo : step.hugo,
    });
  }

  const doneCount = steps.filter((s) => s.status === 'done').length;
  const total = steps.length;
  const completed = doneCount === total;

  return {
    steps,
    total,
    doneCount,
    percent: Math.round((doneCount / total) * 100),
    currentStepId: steps.find((s) => s.status === 'current')?.id ?? null,
    completed,
    /** همین حالا تمام شد و هنوز جشنش گرفته نشده — کلاینت با این پرچم جشن می‌گیرد. */
    justCompleted: completed && !storedCompletedAt,
    completedAt: storedCompletedAt ? new Date(storedCompletedAt).toISOString() : null,
    skipped,
    /** آیا مسیر باید به کاربر نشان داده شود. */
    active: !completed && !skipped,
  };
}

/**
 * جمله‌ی هوگو برای وضعیت فعلیِ مسیر — برای نوار بالای داشبورد.
 * جدا از خودِ قدم است چون لحنِ «کجای مسیری» با لحنِ «این قدم چیست» فرق دارد.
 */
export function journeyHeadline(state) {
  if (state.skipped) {
    return { mood: 'worried', line: 'مسیر شروع را کنار گذاشتی. هر وقت خواستی، از داشبورد برش می‌گردانم.' };
  }
  if (state.completed) {
    return { mood: 'celebrate', line: 'مسیر شروع تمام شد. حالا هر بخش سایت را بلدی — از این‌جا به بعد خودت انتخاب کن.' };
  }
  if (state.doneCount === 0) {
    return { mood: 'playful', line: 'چهار قدم تا اینکه کل سایت را بلد باشی. با هم می‌رویم.' };
  }
  const left = state.total - state.doneCount;
  return { mood: 'happy', line: `${left} قدم مانده. همین‌طور جلو برو.` };
}
