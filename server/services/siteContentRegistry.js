/**
 * Goldemy — رجیستریِ محتوای قابل‌ویرایش («مدیریت محتوا و ظاهر»)
 *
 * این فایل تنها منبع حقیقت برای اینکه «چه چیزی از ادمین قابل ویرایش است» است.
 * هیچ (namespace,key) خارج از این فهرست هرگز خوانده یا نوشته نمی‌شود —
 * server/services/siteContent.js هر درخواستی را اول از اینجا اعتبارسنجی می‌کند.
 * یعنی این‌جا هم رجیستری است هم آلوولیست امنیتی: چیزی که این‌جا تعریف نشده،
 * از راه API قابل ساختن نیست، حتی برای ادمین.
 *
 * ⚠️ عمداً هیچ فیلد «امنیتی/موتور» این‌جا نیست: منطق معاملاتی، محاسبات Trade
 * DNA، کوئری‌های دیتابیس، احراز هویت، تنظیمات API و مجوزها. فقط متنِ نمایشی،
 * قیمتِ نمایشی، لینک و کنترل‌های ظاهریِ ساده (نمایش/عدم‌نمایش، ترتیب، نشان،
 * لهجه‌ی رنگ از میان چند گزینه‌ی از پیش تعریف‌شده).
 *
 * ⚠️ `default` باید دقیقاً همان متنی باشد که همین امروز، پیش از این سیستم، در
 * کدِ صفحه بود — وگرنه یک دیتابیسِ خالی (یا «بازگردانی به پیش‌فرض») متنِ سایت
 * را عوض می‌کند، نه اینکه به حالتِ شناخته‌شده برگرداند.
 */

/** انواعِ مجاز فیلد — هر کدام قاعده‌ی اعتبارسنجیِ خودش را در siteContent.js دارد. */
export const FIELD_TYPES = [
  'text', 'textarea', 'url', 'boolean', 'number', 'price', 'enum', 'stringList', 'qaList',
];

export class ContentValidationError extends Error {}

function field(namespace, key, def) {
  return { namespace, key, ...def };
}

const FREE_FEATURES = [
  '۳ بار «تمرین آزاد» در کل حساب',
  '۳ سناریوی آموزشیِ میدان تصمیم در روز',
  'سهمیه‌ی پایه‌ی تحلیل هوش‌مصنوعی (بر اساس سطح شما)',
  'دسترسی کامل به ترمینال معاملاتی و مربی هوشمند',
];
const SILVER_FEATURES = [
  '۲۰ بار «تمرین آزاد» در کل حساب',
  '۱۵ سناریوی آموزشیِ میدان تصمیم در روز',
  '۵+ تحلیل هوش‌مصنوعیِ اضافه در روز، روی سقفِ سطح شما',
  'همه‌ی قابلیت‌های پلن رایگان',
];
const GOLD_FEATURES = [
  '«تمرین آزاد» نامحدود',
  'سناریوی آموزشیِ میدان تصمیم نامحدود',
  'تحلیل هوش‌مصنوعیِ نامحدود',
  'همه‌ی قابلیت‌های پلن نقره‌ای',
];

const ACCENT_OPTIONS = [
  { value: 'gray', label: 'خاکستری' },
  { value: 'sky', label: 'آبی' },
  { value: 'amber', label: 'طلایی' },
  { value: 'emerald', label: 'سبز' },
  { value: 'violet', label: 'بنفش' },
];

function tierFields(id, { title, subtitle, price, period, features, accent, order, badgeText }) {
  const g = `پلن ${title}`;
  return [
    field('pricing', `tiers.${id}.title`, { type: 'text', label: 'عنوان پلن', group: g, maxLength: 30, default: title }),
    field('pricing', `tiers.${id}.subtitle`, { type: 'text', label: 'زیرعنوان', group: g, maxLength: 60, default: subtitle }),
    field('pricing', `tiers.${id}.price`, { type: 'price', label: 'قیمت (تومان، ۰ برای رایگان)', group: g, min: 0, max: 100_000_000, default: price }),
    field('pricing', `tiers.${id}.period`, { type: 'text', label: 'دوره (مثلاً «تومان / ماه»)', group: g, maxLength: 30, default: period }),
    field('pricing', `tiers.${id}.features`, { type: 'stringList', label: 'فهرست امکانات', group: g, minItems: 1, maxItems: 8, itemMaxLength: 120, default: features }),
    field('pricing', `tiers.${id}.badgeText`, { type: 'text', label: 'متن نشان (خالی = بدون نشان)', group: g, maxLength: 20, optional: true, default: badgeText || '' }),
    field('pricing', `tiers.${id}.accent`, { type: 'enum', label: 'لهجه‌ی رنگ', group: g, options: ACCENT_OPTIONS, default: accent }),
    field('pricing', `tiers.${id}.visible`, { type: 'boolean', label: 'نمایش این پلن', group: g, default: true }),
    field('pricing', `tiers.${id}.order`, { type: 'number', label: 'ترتیب نمایش', group: g, min: 0, max: 99, default: order }),
  ];
}

const FAQ_DEFAULT = [
  {
    question: 'آیا اینجا با پول واقعی معامله می‌کنم؟',
    answer: 'نه. گلدمی یک محیط تمرینی است؛ هیچ پول واقعی‌ای جابه‌جا نمی‌شود و هیچ توصیه‌ی سرمایه‌گذاری داده نمی‌شود. قیمت‌ها همان قیمت واقعی بازار است، فقط معامله‌ها مجازی‌اند.',
  },
  {
    question: 'فرق پلن رایگان و پلن‌های پولی چیست؟',
    answer: 'پلن رایگان برای شروع کافی است. پلن‌های نقره‌ای و طلایی سقفِ «تمرین آزاد»، سناریوهای میدان تصمیم و تحلیل هوش‌مصنوعیِ روزانه را بالاتر می‌برند.',
  },
  {
    question: 'چطور پلن پولی را فعال کنم؟',
    answer: 'چون درگاه پرداخت آنلاین وصل نیست، دکمه‌ی «درخواست فعال‌سازی» یک گزارش برای پشتیبانی می‌سازد؛ بعد از هماهنگیِ پرداخت در تلگرام، ادمین پلن را برایت دستی فعال می‌کند.',
  },
];

const ONBOARDING_STEP_DEFAULTS = {
  profile: {
    label: 'قدم ۱ — آشنایی',
    title: 'بگو کی هستی', kicker: 'قدم اول', cta: 'شروع کن', reward: 'مربی با زبان خودت حرف می‌زند',
    description: 'سه سؤال کوتاه؛ نه بیشتر. تا وقتی هوگو نداند چقدر تجربه داری و دنبال چه هستی، هر چیزی بگوید حدس است.',
  },
  arena: {
    label: 'قدم ۲ — میدان تصمیم',
    title: 'یک تصمیم بگیر', kicker: 'قدم دوم', cta: 'برو به میدان تصمیم', reward: 'می‌فهمیم کجای کار محکمی و کجا نه',
    description: 'میدان تصمیم: یک بازار واقعیِ گذشته که کندل‌هایش جلو می‌روند. اول برنامه‌ات را می‌نویسی، بعد تصمیم می‌گیری. هیچ پولی — نه واقعی نه مجازی — درگیر نیست.',
  },
  terminal: {
    label: 'قدم ۳ — ترمینال',
    title: 'ابزار را دستت بگیر', kicker: 'قدم سوم', cta: 'برو به ترمینال', reward: 'امتیاز دقت روی معامله‌ات باز می‌شود',
    description: 'ترمینال معاملاتی: چارت زنده‌ی طلای آبشده، حد سود و حد ضرر، و دفتر پوزیشن‌ها. یک معامله باز کن و ببندش تا ابزار زیر دستت جا بیفتد.',
  },
  academy: {
    label: 'قدم ۴ — مسیر آموزش',
    title: 'اولین درس را قبول شو', kicker: 'قدم چهارم', cta: 'برو به مسیر آموزش', reward: 'مسیر مهارت‌ها برایت باز می‌شود',
    description: 'مسیر آموزش مهارت: درس، آزمون، تمرین. همان جایی که ضعف‌های دو قدم قبل ترمیم می‌شوند.',
  },
};

function onboardingFields() {
  const out = [];
  for (const [id, d] of Object.entries(ONBOARDING_STEP_DEFAULTS)) {
    out.push(
      field('onboarding', `steps.${id}.title`, { type: 'text', label: 'عنوان قدم', group: d.label, maxLength: 40, default: d.title }),
      field('onboarding', `steps.${id}.kicker`, { type: 'text', label: 'برچسبِ بالای عنوان', group: d.label, maxLength: 20, default: d.kicker }),
      field('onboarding', `steps.${id}.description`, { type: 'textarea', label: 'توضیح قدم', group: d.label, maxLength: 240, default: d.description }),
      field('onboarding', `steps.${id}.cta`, { type: 'text', label: 'متن دکمه', group: d.label, maxLength: 30, default: d.cta }),
      field('onboarding', `steps.${id}.reward`, { type: 'text', label: 'جایزه/انگیزه', group: d.label, maxLength: 60, default: d.reward }),
    );
  }
  return out;
}

/**
 * حالت‌های هوگو — نسخه‌ی کوچکِ سمتِ سرور از src/hugo/moods.ts. عمداً کدِ
 * فرانت‌اند این‌جا import نمی‌شود (سرور نباید به بسته‌بندیِ کلاینت وابسته
 * باشد)؛ فقط برچسبِ فارسیِ هر حالت برای گزینه‌های enum لازم است.
 */
const MOOD_OPTIONS = [
  { value: 'idle', label: 'آرام' },
  { value: 'happy', label: 'خوشحال' },
  { value: 'proud', label: 'راضی' },
  { value: 'celebrate', label: 'سرِ ذوق' },
  { value: 'sad', label: 'ناراحت' },
  { value: 'surprised', label: 'متعجب' },
  { value: 'angry', label: 'خشمگین' },
  { value: 'worried', label: 'نگران' },
  { value: 'confused', label: 'سردرگم' },
  { value: 'playful', label: 'بازیگوش' },
  { value: 'thinking', label: 'متفکر' },
];

/** 'none' یعنی این واکنش دکمه‌ی اقدام ندارد — گزینه‌ی صریح، نه یک رشته‌ی خالی. */
const ACTION_ROUTE_OPTIONS = [
  { value: 'none', label: 'بدون دکمه' },
  { value: 'dashboard', label: 'داشبورد' },
  { value: 'terminal', label: 'ترمینال' },
  { value: 'academy', label: 'مسیر آموزش' },
  { value: 'arena', label: 'میدان تصمیم' },
  { value: 'ai-mentor', label: 'مربی هوشمند' },
  { value: 'profile', label: 'پروفایل / ترید DNA' },
];

/**
 * جدولِ رویدادهای هوگو — نسخه‌ی سمتِ سرورِ همان جدولی که src/hugo/reactions.ts
 * دارد. `default` هرکدام باید دقیقاً همان چیزی باشد که امروز در آن فایل است؛
 * وگرنه یک دیتابیسِ خالی متنِ سایت را عوض می‌کند، نه اینکه به حالتِ شناخته‌شده
 * برگرداند (همان قاعده‌ی بالای فایل).
 */
const HUGO_EVENT_DEFAULTS = {
  welcome: { label: 'خوش‌آمدگویی', mood: 'playful', ttl: 9000, priority: 5, lines: ['سلام! من هوگوام، مربی این‌جا. نگران نباش، تنهایت نمی‌گذارم.', 'خوش آمدی! من هوگوام. یک مسیر چهارقدمی برایت چیده‌ام — با هم می‌رویم.'] },
  journey_step_done: { label: 'قدمِ مسیر شروع', mood: 'proud', ttl: 7000, priority: 6, lines: ['یک قدم دیگر رفت. همین‌طور جلو.', 'آفرین — این قدم بسته شد.'] },
  journey_complete: { label: 'پایانِ مسیر شروع', mood: 'celebrate', ttl: 12000, priority: 9, lines: ['مسیر شروع تمام شد! حالا کلِ سایت را بلدی — بقیه‌اش انتخاب خودت است.'] },
  journey_idle: { label: 'یادآوریِ مسیرِ ناتمام', mood: 'thinking', ttl: 8000, priority: 3, lines: ['قدم بعدی‌ات منتظر است. پنج دقیقه وقت می‌خواهد، نه بیشتر.'] },

  trade_opened: { label: 'باز شدنِ معامله', mood: 'thinking', ttl: 6000, priority: 3, lines: ['پوزیشن باز شد. حالا مهم‌ترین کار، دست نزدن به آن است.', 'باشد، وارد شدی. برنامه‌ات را یادت نرود.'] },
  trade_no_stop: { label: 'معامله بدون حد ضرر', mood: 'worried', ttl: 11000, priority: 8, actionLabel: 'حد ضرر را تنظیم کن', actionRoute: 'terminal', lines: ['بدون حد ضرر رفتی تو. یعنی تصمیمِ خروج را به احساس آن لحظه سپرده‌ای — و آن لحظه هیچ‌وقت طرف تو نیست.', 'حد ضرر نگذاشتی. الان که آرامی تعیینش کن، نه وقتی ضرر روی صفحه است.'] },
  trade_profit: { label: 'سودِ معامله', mood: 'happy', ttl: 7000, priority: 5, lines: ['سود بستی. مهم‌تر از عددش این است که طبق برنامه بود یا شانسی.', 'خوب بود! امتیاز دقتش را ببین تا بدانی چرا خوب بود.'] },
  trade_loss: { label: 'ضررِ معامله', mood: 'sad', ttl: 8000, priority: 6, actionLabel: 'ببین کجا اشتباه شد', actionRoute: 'ai-mentor', lines: ['ضرر کردی. اشکالی ندارد — بخشی از کار است. فقط الان معامله‌ی بعدی را نزن.', 'این یکی نشد. بیا امتیاز دقتش را نگاه کنیم؛ ضررِ درست از سودِ شانسی بهتر است.'] },
  trade_big_loss: { label: 'ضررِ بزرگ', mood: 'worried', ttl: 12000, priority: 9, actionLabel: 'با من حرف بزن', actionRoute: 'ai-mentor', lines: ['این ضرر بزرگ بود. جدی می‌گویم: امروز دیگر معامله نکن. فردا بازار سر جایش است.', 'ضرر سنگینی خوردی. الان بدترین لحظه‌ی ممکن برای تصمیم بعدی است.'] },
  liquidation: { label: 'لیکویید شدن', mood: 'sad', ttl: 13000, priority: 10, actionLabel: 'درس مدیریت ریسک', actionRoute: 'academy', lines: ['پوزیشنت لیکویید شد. این یعنی اندازه‌ی ریسک، نه تحلیل، اشتباه بوده. برویم همین را درست کنیم.'] },
  high_leverage: { label: 'اهرمِ بالا', mood: 'worried', ttl: 11000, priority: 9, lines: ['این اهرم برای حسابِ تو زیاد است. با این عدد، یک نوسان عادیِ بازار هم کافی است که کارت تمام شود.', 'نگرانِ این اهرمم. پایین‌ترش بیاور — همین‌طوری بازار لازم نیست خلافِ تو باشد، فقط باید یک‌ذره تکان بخورد.', 'با این اهرم، فاصله‌ی «معامله‌ی معمولی» تا «لیکویید» خیلی کم شده. بیا احتیاط کنیم.'] },
  overtrading: { label: 'بیش‌معامله‌گری', mood: 'worried', ttl: 11000, priority: 8, lines: ['امروز معامله‌هات زیاد شده. بد نیست یک لحظه مکث کنی و از خودت بپرسی هر کدام واقعاً تحلیلِ تازه داشت یا نه.', 'چند معامله پشتِ‌سرهم زدی. هر کدام کارمزد دارد — بیا مطمئن شویم پشتِ همه‌شان یک دلیل واقعی است.', 'این تعداد معامله در این بازه‌ی زمانی زیاد است. یک نفس بکش، بعد تصمیمِ بعدی را بگیر.'] },
  revenge_trade: { label: 'معامله‌ی انتقامی', mood: 'worried', ttl: 12000, priority: 9, lines: ['این شبیه معامله‌ی انتقامی است — بعد از ضرر، بلافاصله و بزرگ‌تر. این الگو معمولاً ضرر را جبران نمی‌کند، دو برابرش می‌کند.', 'داری ضررت را پس می‌گیری، نه معامله می‌کنی. بلند شو یک لیوان آب بخور، بعد برگرد.', 'می‌دانم ضررِ قبلی اذیت می‌کند. ولی معامله‌ی بعدی نباید جوابِ احساسی به آن باشد.'] },
  plan_breach: { label: 'شکستنِ پیمانِ روز', mood: 'worried', ttl: 10000, priority: 7, actionLabel: 'پیمان امروز', actionRoute: 'dashboard', lines: ['از پیمان امروزت زدی بیرون. خودت صبح نوشتی‌اش، یادت هست؟', 'این خلافِ چیزی است که امروز صبح تعهد کردی. برنامه وقتی ارزش دارد که سختش هم اجرا شود.'] },

  quiz_passed: { label: 'قبولی در آزمون', mood: 'proud', ttl: 8000, priority: 6, lines: ['قبول شدی! این یکی را دیگر بلدی.', 'آفرین — نمره‌ات از حد قبولی رد شد.'] },
  quiz_failed: { label: 'ردی در آزمون', mood: 'confused', ttl: 9000, priority: 6, lines: ['این بار نشد. اشکالی ندارد؛ خطاها را نگاه کن، بعد دوباره بزن.', 'حد قبولی را رد نکردی. یک بار دیگر درس را بخوان — سؤال‌ها همان‌ها نیستند.'] },
  lesson_completed: { label: 'پایانِ درس', mood: 'celebrate', ttl: 9000, priority: 7, actionLabel: 'درس بعدی', actionRoute: 'academy', lines: ['درس تمام شد! درس بعدی باز شد.'] },
  streak: { label: 'تداومِ روزانه', mood: 'happy', ttl: 7000, priority: 4, lines: ['چند روز پشت سر هم آمده‌ای. همین ثبات است که فرق می‌گذارد.'] },

  arena_started: { label: 'شروعِ میدانِ تصمیم', mood: 'thinking', ttl: 7000, priority: 4, lines: ['اول برنامه، بعد کندل. عمداً همین ترتیب است — تا نتوانی بعداً تحلیلت را بازنویسی کنی.'] },
  arena_good: { label: 'نتیجه‌ی خوبِ میدان تصمیم', mood: 'proud', ttl: 9000, priority: 6, lines: ['تلاش خوبی بود. تفکیک نمره را ببین تا بدانی کدام بخشش تصادفی نبود.'] },
  arena_weak: { label: 'نتیجه‌ی ضعیفِ میدان تصمیم', mood: 'sad', ttl: 10000, priority: 6, actionLabel: 'برو سراغ درسش', actionRoute: 'academy', lines: ['نمره‌ات پایین بود، ولی این خبر خوبی است: حالا دقیقاً می‌دانیم روی چه چیزی کار کنیم.', 'این تلاش خوب پیش نرفت. بیا درسِ مربوطش را با هم برویم، بعد دوباره امتحان کن.'] },

  level_up: { label: 'ارتقایِ سطح', mood: 'celebrate', ttl: 9000, priority: 8, lines: ['سطحت بالا رفت! چیزهای تازه‌ای برایت باز شد.'] },
  error: { label: 'خطا', mood: 'confused', ttl: 7000, priority: 5, lines: ['یک جای کار گیر کرد. تقصیر تو نیست — دوباره بزن.'] },
  idle_nudge: { label: 'یادآوریِ بی‌فعالیت', mood: 'playful', ttl: 7000, priority: 2, actionLabel: 'یک سؤال بپرس', actionRoute: 'ai-mentor', lines: ['هنوز این‌جایی؟ اگر نمی‌دانی چه کار کنی، از من بپرس.'] },
};

/**
 * برای هر رویداد، پنج فیلدِ مستقل می‌سازد: جمله‌ها، حالت، شدت (اولویت)، مدتِ
 * نمایش، و دکمه‌ی اقدام (برچسب + مقصد). کلیدِ جمله‌ها عمداً بدونِ پسوند است
 * («welcome»، نه «welcome.lines») — همان کلیدی که پیش از این پنج‌تایی هم
 * فقط همین را داشت، تا override هایی که ادمین از قبل ثبت کرده گم نشوند.
 */
function hugoEventFields() {
  const out = [];
  for (const [event, d] of Object.entries(HUGO_EVENT_DEFAULTS)) {
    const g = `هوگو — ${d.label}`;
    out.push(
      field('hugo', event, { type: 'stringList', label: 'پیام‌ها (یکی تصادفی انتخاب می‌شود)', group: g, minItems: 1, maxItems: 4, itemMaxLength: 220, default: d.lines }),
      field('hugo', `${event}.mood`, { type: 'enum', label: 'حالتِ چهره', group: g, options: MOOD_OPTIONS, default: d.mood }),
      field('hugo', `${event}.priority`, { type: 'number', label: 'شدت (اولویت — عددِ بالاتر روی حرفِ کم‌اهمیت‌تر می‌نشیند)', group: g, min: 1, max: 10, default: d.priority }),
      field('hugo', `${event}.ttl`, { type: 'number', label: 'مدتِ نمایش (میلی‌ثانیه)', group: g, min: 2000, max: 20000, default: d.ttl }),
      field('hugo', `${event}.actionLabel`, { type: 'text', label: 'متنِ دکمه‌ی اقدام (خالی = بدون دکمه)', group: g, maxLength: 30, optional: true, default: d.actionLabel || '' }),
      field('hugo', `${event}.actionRoute`, { type: 'enum', label: 'مقصدِ دکمه‌ی اقدام', group: g, options: ACTION_ROUTE_OPTIONS, default: d.actionRoute || 'none' }),
    );
  }
  return out;
}

const REGISTRY_LIST = [
  // ── قیمت‌گذاری و اشتراک ──
  field('pricing', 'intro.title', { type: 'text', label: 'عنوان بخش', group: 'معرفی', maxLength: 60, default: 'اشتراک' }),
  field('pricing', 'intro.description', { type: 'textarea', label: 'توضیح', group: 'معرفی', maxLength: 300, default: 'پلن رایگان برای شروع کافی است. وقتی خواستی بیشتر تمرین کنی و سقف‌ها کم آمد، یکی از این دو را فعال کن.' }),
  field('pricing', 'intro.note', { type: 'textarea', label: 'یادداشتِ کوچک زیر توضیح', group: 'معرفی', maxLength: 300, default: 'هیچ درگاه پرداخت آنلاینی وصل نیست — «درخواست فعال‌سازی» یک گزارش برای پشتیبانی می‌سازد؛ بعد از هماهنگیِ پرداخت در تلگرام، پلن برایت دستی فعال می‌شود.' }),
  field('pricing', 'requestButton.label', { type: 'text', label: 'متن دکمه‌ی درخواست', group: 'معرفی', maxLength: 40, default: 'درخواست فعال‌سازی' }),
  field('pricing', 'requestButton.busyLabel', { type: 'text', label: 'متن دکمه هنگام ارسال', group: 'معرفی', maxLength: 40, default: 'در حال ارسال…' }),
  ...tierFields('free', { title: 'رایگان', subtitle: 'برای شروع و آشنایی', price: 0, period: 'همیشه', features: FREE_FEATURES, accent: 'gray', order: 1 }),
  ...tierFields('silver', { title: 'نقره‌ای', subtitle: 'برای تمرین جدی‌تر', price: 199000, period: 'تومان / ماه', features: SILVER_FEATURES, accent: 'sky', order: 2 }),
  ...tierFields('gold', { title: 'طلایی', subtitle: 'برای معامله‌گرِ بی‌محدودیت', price: 399000, period: 'تومان / ماه', features: GOLD_FEATURES, accent: 'amber', order: 3, badgeText: 'پیشنهاد ما' }),

  // ── پابرگ و لینک‌ها ──
  field('footer', 'text', { type: 'textarea', label: 'متن پابرگ', group: 'پابرگ', maxLength: 300, default: 'گلدِمی یک محیط تمرینی است. هیچ پول واقعی‌ای جابه‌جا نمی‌شود و هیچ توصیه‌ی سرمایه‌گذاری داده نمی‌شود.' }),
  field('footer', 'ctaLabel', { type: 'text', label: 'متن دکمه‌ی پابرگ', group: 'پابرگ', maxLength: 40, default: 'شروع رایگان ←' }),
  field('footer', 'supportUrl', { type: 'url', label: 'لینک پشتیبانی (اختیاری)', group: 'لینک‌ها', optional: true, default: '' }),
  field('footer', 'telegramUrl', { type: 'url', label: 'لینک تلگرام (اختیاری)', group: 'لینک‌ها', optional: true, default: '' }),
  field('footer', 'instagramUrl', { type: 'url', label: 'لینک اینستاگرام (اختیاری)', group: 'لینک‌ها', optional: true, default: '' }),

  // ── صفحه‌ی ورود ──
  field('landing', 'headerCta', { type: 'text', label: 'متن دکمه‌ی ورود در هدر', group: 'صفحه‌ی ورود', maxLength: 20, default: 'ورود' }),

  // ── پرسش‌های متداول ──
  field('faq', 'visible', { type: 'boolean', label: 'نمایش بخش پرسش‌های متداول', group: 'پرسش‌های متداول', default: true }),
  field('faq', 'items', {
    type: 'qaList', label: 'فهرست پرسش و پاسخ', group: 'پرسش‌های متداول',
    maxItems: 12, questionMaxLength: 150, answerMaxLength: 600, default: FAQ_DEFAULT,
  }),

  // ── پیام‌های هوگو ──
  ...hugoEventFields(),

  // ── مسیر شروع ──
  ...onboardingFields(),
];

export const CONTENT_REGISTRY = new Map(REGISTRY_LIST.map((d) => [`${d.namespace}::${d.key}`, d]));
export const NAMESPACES = [...new Set(REGISTRY_LIST.map((d) => d.namespace))];

export function registryDef(namespace, key) {
  return CONTENT_REGISTRY.get(`${namespace}::${key}`) ?? null;
}

export function registryForNamespace(namespace) {
  return REGISTRY_LIST.filter((d) => d.namespace === namespace);
}

export { REGISTRY_LIST };

/** یک مقدار خام را طبق نوع تعریف‌شده اعتبارسنجی و نرمال می‌کند؛ خطا یعنی رد کامل درخواست. */
export function validateValue(def, raw) {
  const fail = (msg) => { throw new ContentValidationError(msg); };
  const noAngleBrackets = (s) => { if (/[<>]/.test(s)) fail('کاراکترهای < و > مجاز نیست.'); };

  switch (def.type) {
    case 'text':
    case 'textarea': {
      if (typeof raw !== 'string') fail('باید متن باشد.');
      const v = raw.trim();
      if (!v && !def.optional) fail('نمی‌تواند خالی باشد.');
      if (v.length > (def.maxLength || 200)) fail(`حداکثر ${def.maxLength} نویسه مجاز است.`);
      noAngleBrackets(v);
      return v;
    }
    case 'url': {
      if (raw == null || raw === '') {
        if (!def.optional) fail('آدرس نمی‌تواند خالی باشد.');
        return '';
      }
      if (typeof raw !== 'string') fail('باید آدرس معتبر باشد.');
      const v = raw.trim();
      if (v.length > 300) fail('آدرس بیش از حد طولانی است.');
      let parsed;
      try { parsed = new URL(v); } catch { fail('آدرس نامعتبر است.'); }
      if (!['http:', 'https:'].includes(parsed.protocol)) fail('فقط لینک http یا https مجاز است.');
      return v;
    }
    case 'boolean': {
      if (typeof raw !== 'boolean') fail('باید true یا false باشد.');
      return raw;
    }
    case 'number': {
      const n = Number(raw);
      if (!Number.isInteger(n)) fail('باید عدد صحیح باشد.');
      if (def.min != null && n < def.min) fail(`حداقل ${def.min}.`);
      if (def.max != null && n > def.max) fail(`حداکثر ${def.max}.`);
      return n;
    }
    case 'price': {
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 0) fail('قیمت باید عدد صحیحِ غیرمنفی باشد.');
      if (n > (def.max ?? 100_000_000)) fail('قیمت بیش از حد بزرگ است.');
      return n;
    }
    case 'enum': {
      const allowed = (def.options || []).map((o) => o.value);
      if (!allowed.includes(raw)) fail(`مقدار باید یکی از این‌ها باشد: ${allowed.join('، ')}`);
      return raw;
    }
    case 'stringList': {
      if (!Array.isArray(raw)) fail('باید فهرست باشد.');
      if (raw.length < (def.minItems ?? 0)) fail(`حداقل ${def.minItems} مورد لازم است.`);
      if (raw.length > (def.maxItems ?? 20)) fail(`حداکثر ${def.maxItems} مورد مجاز است.`);
      return raw.map((item) => {
        if (typeof item !== 'string') fail('هر مورد باید متن باشد.');
        const v = item.trim();
        if (!v) fail('مورد خالی مجاز نیست.');
        if (v.length > (def.itemMaxLength || 200)) fail(`هر مورد حداکثر ${def.itemMaxLength} نویسه.`);
        noAngleBrackets(v);
        return v;
      });
    }
    case 'qaList': {
      if (!Array.isArray(raw)) fail('باید فهرست باشد.');
      if (raw.length > (def.maxItems ?? 12)) fail(`حداکثر ${def.maxItems} مورد مجاز است.`);
      return raw.map((item) => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) fail('هر مورد باید شامل پرسش و پاسخ باشد.');
        const question = String(item.question ?? '').trim();
        const answer = String(item.answer ?? '').trim();
        if (!question || !answer) fail('پرسش و پاسخ نمی‌توانند خالی باشند.');
        if (question.length > (def.questionMaxLength || 150)) fail(`پرسش حداکثر ${def.questionMaxLength} نویسه.`);
        if (answer.length > (def.answerMaxLength || 600)) fail(`پاسخ حداکثر ${def.answerMaxLength} نویسه.`);
        noAngleBrackets(question);
        noAngleBrackets(answer);
        return { question, answer };
      });
    }
    default:
      fail('نوع فیلد ناشناخته است.');
  }
  return raw;
}
