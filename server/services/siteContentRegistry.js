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
  field('hugo', 'welcome', { type: 'stringList', label: 'پیام خوش‌آمدگویی (یکی تصادفی انتخاب می‌شود)', group: 'هوگو', minItems: 1, maxItems: 4, itemMaxLength: 200, default: ['سلام! من هوگوام، مربی این‌جا. نگران نباش، تنهایت نمی‌گذارم.', 'خوش آمدی! من هوگوام. یک مسیر چهارقدمی برایت چیده‌ام — با هم می‌رویم.'] }),
  field('hugo', 'journey_complete', { type: 'stringList', label: 'پیامِ پایانِ مسیر شروع', group: 'هوگو', minItems: 1, maxItems: 3, itemMaxLength: 200, default: ['مسیر شروع تمام شد! حالا کلِ سایت را بلدی — بقیه‌اش انتخاب خودت است.'] }),
  field('hugo', 'journey_idle', { type: 'stringList', label: 'یادآوریِ مسیر شروعِ ناتمام', group: 'هوگو', minItems: 1, maxItems: 3, itemMaxLength: 200, default: ['قدم بعدی‌ات منتظر است. پنج دقیقه وقت می‌خواهد، نه بیشتر.'] }),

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
