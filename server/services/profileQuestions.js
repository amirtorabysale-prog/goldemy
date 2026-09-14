/**
 * Goldemy — مسیر شناخت کاربر
 *
 * چرا چند روزه و نه یک‌جا: پرسیدن پانزده سؤال در لحظه‌ی ثبت‌نام، بیشترِ کاربران را
 * فراری می‌دهد و جواب‌های بی‌دقت می‌گیرد. پس سه سؤالِ ضروری در شروع پرسیده می‌شود
 * (چیزهایی که بدون آن‌ها مربی نمی‌تواند درست حرف بزند)، و بقیه روزی یکی دو تا،
 * در دل استفاده‌ی روزمره.
 *
 * پاسخ‌ها به بافتار مربی هوش مصنوعی می‌روند: کسی که می‌گوید تازه‌کار است و
 * ریسک‌گریز، نباید همان لحن و همان توصیه‌ای را بگیرد که یک حرفه‌ای می‌گیرد.
 *
 * ⚠️ شناسه‌ها هرگز نباید عوض شوند — پاسخ‌های ذخیره‌شده با همین شناسه‌ها به سؤال
 * وصل می‌شوند. سؤال جدید همیشه با شناسه‌ی تازه اضافه می‌شود.
 */

/**
 * @typedef {object} ProfileQuestion
 * @property {string} id
 * @property {'onboarding'|'daily'} stage  — onboarding: شروع کار، daily: روزهای بعد
 * @property {string} question
 * @property {string} [hint]
 * @property {{value: string, label: string}[]} options
 * @property {string} trait — چه چیزی را می‌سنجد (برای ساختن خلاصه‌ی مربی)
 */

/** سه سؤال اول — بدون این‌ها مربی عملاً کور است. */
const ONBOARDING = [
  {
    id: 'experience',
    stage: 'onboarding',
    question: 'چقدر با معامله‌گری آشنایی داری؟',
    hint: 'صادق باش — این تعیین می‌کند مربی با چه زبانی با تو حرف بزند.',
    trait: 'سطح تجربه',
    options: [
      { value: 'none', label: 'تازه شروع کرده‌ام، هیچ تجربه‌ای ندارم' },
      { value: 'basic', label: 'کمی خوانده‌ام ولی معامله‌ی جدی نکرده‌ام' },
      { value: 'some', label: 'چند ماه است معامله می‌کنم' },
      { value: 'experienced', label: 'چند سال است در بازار هستم' },
    ],
  },
  {
    id: 'age_range',
    stage: 'onboarding',
    question: 'در چه بازه‌ی سنی هستی؟',
    hint: 'افق سرمایه‌گذاری و تحمل ریسک با سن رابطه دارد.',
    trait: 'سن',
    options: [
      { value: 'under_25', label: 'زیر 25 سال' },
      { value: '25_35', label: '25 تا 35 سال' },
      { value: '35_45', label: '35 تا 45 سال' },
      { value: 'over_45', label: 'بالای 45 سال' },
    ],
  },
  {
    id: 'goal',
    stage: 'onboarding',
    question: 'از گلدِمی چه می‌خواهی؟',
    trait: 'هدف',
    options: [
      { value: 'learn', label: 'یاد بگیرم بازار طلا چطور کار می‌کند' },
      { value: 'practice', label: 'قبل از پول واقعی، تمرین کنم' },
      { value: 'fix_habits', label: 'عادت‌های اشتباه معاملاتی‌ام را اصلاح کنم' },
      { value: 'test_strategy', label: 'استراتژی‌ام را بدون ریسک بسنجم' },
    ],
  },
];

/**
 * سؤال‌های روزهای بعد. ترتیبشان همین ترتیب پرسیده‌شدن است.
 * عمداً روان‌شناختی‌اند: چیزهایی که از روی معاملات قابل اندازه‌گیری نیستند.
 */
const DAILY = [
  {
    id: 'loss_reaction',
    stage: 'daily',
    question: 'بعد از یک ضرر سنگین، معمولاً چه می‌کنی؟',
    trait: 'واکنش به ضرر',
    options: [
      { value: 'revenge', label: 'سریع معامله‌ی بعدی را باز می‌کنم تا جبرانش کنم' },
      { value: 'pause', label: 'مدتی از بازار فاصله می‌گیرم' },
      { value: 'analyze', label: 'می‌نشینم و دلیلش را بررسی می‌کنم' },
      { value: 'shrink', label: 'حجم معاملاتم را کوچک می‌کنم' },
    ],
  },
  {
    id: 'risk_appetite',
    stage: 'daily',
    question: 'اگر 10 میلیون داشته باشی، در یک معامله چقدرش را وارد می‌کنی؟',
    trait: 'تحمل ریسک',
    options: [
      { value: 'very_low', label: 'کمتر از یک میلیون' },
      { value: 'low', label: 'یک تا دو میلیون' },
      { value: 'medium', label: 'دو تا پنج میلیون' },
      { value: 'high', label: 'بیشتر از نصفش' },
    ],
  },
  {
    id: 'decision_style',
    stage: 'daily',
    question: 'تصمیم به ورود را بیشتر بر چه اساسی می‌گیری؟',
    trait: 'سبک تصمیم',
    options: [
      { value: 'technical', label: 'نمودار و تحلیل تکنیکال' },
      { value: 'news', label: 'خبرها و اتفاقات اقتصادی' },
      { value: 'gut', label: 'حس و شهودم' },
      { value: 'others', label: 'حرف بقیه و سیگنال‌ها' },
    ],
  },
  {
    id: 'profit_habit',
    stage: 'daily',
    question: 'وقتی معامله‌ات در سود است، معمولاً چه حسی داری؟',
    trait: 'رفتار در سود',
    options: [
      { value: 'rush_out', label: 'استرس دارم که سود از دست برود، زود می‌بندم' },
      { value: 'hold_plan', label: 'تا هدفی که تعیین کرده‌ام صبر می‌کنم' },
      { value: 'greedy', label: 'وسوسه می‌شوم بیشتر نگه دارم' },
      { value: 'unsure', label: 'نمی‌دانم کِی ببندم' },
    ],
  },
  {
    id: 'plan_habit',
    stage: 'daily',
    question: 'قبل از باز کردن معامله، نقطه‌ی خروجت را مشخص می‌کنی؟',
    trait: 'برنامه‌ریزی',
    options: [
      { value: 'always', label: 'همیشه، هم حد سود هم حد ضرر' },
      { value: 'sometimes', label: 'گاهی، بیشتر حد ضرر' },
      { value: 'rarely', label: 'به‌ندرت' },
      { value: 'never', label: 'نه، در لحظه تصمیم می‌گیرم' },
    ],
  },
  {
    id: 'time_commitment',
    stage: 'daily',
    question: 'روزانه چقدر وقت برای بازار می‌گذاری؟',
    trait: 'میزان درگیری',
    options: [
      { value: 'minutes', label: 'چند دقیقه، فقط قیمت را چک می‌کنم' },
      { value: 'hour', label: 'حدود یک ساعت' },
      { value: 'hours', label: 'چند ساعت' },
      { value: 'allday', label: 'تقریباً تمام روز' },
    ],
  },
  {
    id: 'biggest_fear',
    stage: 'daily',
    question: 'بزرگ‌ترین ترست در معامله‌گری چیست؟',
    trait: 'ترس غالب',
    options: [
      { value: 'lose_capital', label: 'از دست دادن سرمایه' },
      { value: 'miss_out', label: 'جا ماندن از یک حرکت بزرگ' },
      { value: 'wrong_decision', label: 'اینکه تصمیمم اشتباه باشد' },
      { value: 'no_progress', label: 'اینکه هیچ‌وقت پیشرفت نکنم' },
    ],
  },
  {
    id: 'learning_style',
    stage: 'daily',
    question: 'بهتر است مربی چطور با تو حرف بزند؟',
    trait: 'سبک یادگیری',
    options: [
      { value: 'direct', label: 'رک و بی‌تعارف، حتی اگر تلخ باشد' },
      { value: 'gentle', label: 'با ملایمت و تشویق' },
      { value: 'data', label: 'با عدد و آمار، نه نصیحت' },
      { value: 'story', label: 'با مثال و داستان' },
    ],
  },
];

export const ALL_QUESTIONS = [...ONBOARDING, ...DAILY];

/** حداکثر سؤال در هر روز — بیشتر از این آزاردهنده می‌شود. */
export const MAX_DAILY_QUESTIONS = 2;

const byId = new Map(ALL_QUESTIONS.map((q) => [q.id, q]));

export function getQuestion(id) {
  return byId.get(id) ?? null;
}

/** آیا این پاسخ برای این سؤال معتبر است؟ */
export function isValidAnswer(questionId, value) {
  const q = byId.get(questionId);
  if (!q) return false;
  return q.options.some((o) => o.value === value);
}

/** سؤال‌های شروع که هنوز جواب داده نشده‌اند. */
export function pendingOnboarding(answeredIds) {
  const answered = new Set(answeredIds);
  return ONBOARDING.filter((q) => !answered.has(q.id));
}

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * سؤال‌های امروز.
 *
 * سه قاعده، به همین ترتیب:
 *   ۱. تا سؤال‌های آشنایی تمام نشده، هیچ سؤال روزانه‌ای پرسیده نمی‌شود.
 *   ۲. سؤال روزانه از *روز بعدِ* آشنایی شروع می‌شود. اگر همان روز اول هم پرسیده
 *      شود، کاربر پنج سؤال پشت‌سرهم می‌گیرد — دقیقاً همان خستگی‌ای که این مسیر
 *      چندروزه برای پرهیز از آن ساخته شده.
 *   ۳. در هر روز حداکثر MAX_DAILY_QUESTIONS سؤال.
 *
 * @param {string[]} answeredIds
 * @param {number} answeredTodayCount — فقط پاسخ‌های *روزانه‌ی* امروز
 * @param {{onboardingCompletedAt?: Date|null, now?: Date}} [opts]
 */
export function pendingDaily(answeredIds, answeredTodayCount, opts = {}) {
  const { onboardingCompletedAt = null, now = new Date() } = opts;

  if (pendingOnboarding(answeredIds).length > 0) return [];
  if (onboardingCompletedAt && sameDay(onboardingCompletedAt, now)) return [];

  const remaining = MAX_DAILY_QUESTIONS - answeredTodayCount;
  if (remaining <= 0) return [];
  const answered = new Set(answeredIds);
  return DAILY.filter((q) => !answered.has(q.id)).slice(0, remaining);
}

/** آیا این سؤال متعلق به مرحله‌ی روزانه است؟ (برای شمردن سقف روزانه) */
export function isDailyQuestion(id) {
  return byId.get(id)?.stage === 'daily';
}

/**
 * خلاصه‌ی پروفایل برای مربی هوش مصنوعی — به زبان آدمیزاد، نه کد.
 * مدل باید بفهمد با چه کسی حرف می‌زند، نه اینکه یک شیء JSON بخواند.
 */
export function buildProfileSummary(answers) {
  const lines = [];
  for (const { questionId, value } of answers) {
    const q = byId.get(questionId);
    if (!q) continue;
    const option = q.options.find((o) => o.value === value);
    if (!option) continue;
    lines.push(`${q.trait}: ${option.label}`);
  }
  return lines;
}

/** درصد پیشرفت مسیر شناخت. */
export function profileCompletion(answeredIds) {
  const answered = new Set(answeredIds);
  const done = ALL_QUESTIONS.filter((q) => answered.has(q.id)).length;
  return { done, total: ALL_QUESTIONS.length, percent: Math.round((done / ALL_QUESTIONS.length) * 100) };
}
