/**
 * Goldemy — سطح‌بندی دسترسی ادمین
 *
 * تا پیش از این «ادمین» یک کلید همه‌کاره بود: هر کسی که واردِ پنل می‌شد،
 * می‌توانست کاربر حذف کند، پلن عوض کند و اعلان سراسری بفرستد. برای آوردنِ یک
 * مدرس که فقط باید درس و آزمون بسازد، این خیلی زیاد است.
 *
 * ⚠️ **ارشد از دیتابیس نمی‌آید، از `ADMIN_PHONES` می‌آید.** همان قاعده‌ی
 * `requireAdmin.js`: هیچ درخواستی نباید بتواند خودش را ارشد کند. ارشد همیشه
 * همه‌ی دسترسی‌ها را دارد، و تنها کسی است که می‌تواند دسترسی بدهد یا بگیرد.
 * پس گرفتنِ دسترسیِ ارشد از راه پنل ممکن نیست — فقط با تغییرِ متغیر محیطی.
 *
 * ⚠️ **نبودِ دسترسی، نبود است — نه «همه‌چیز».** اگر بخشی در `adminScopes`
 * نیامده باشد یعنی `none`. مسیرِ ناشناخته هم رد می‌شود (fail closed): مسیرِ
 * تازه‌ای که کسی یادش برود این‌جا ثبت کند، به‌جای اینکه بی‌صدا برای همه باز
 * بماند، برای همه بسته می‌شود و سریع معلوم می‌شود.
 * `tests/adminScopes.test.js` نگهبانِ همین است و فهرستِ مسیرهای `admin.js` را
 * با جدولِ زیر مقایسه می‌کند.
 */

/** سطح‌ها به ترتیب. `none` یعنی بخش اصلاً در منو دیده نمی‌شود. */
export const LEVELS = ['none', 'view', 'edit'];

const RANK = { none: 0, view: 1, edit: 2 };

/**
 * بخش‌های پنل.
 *
 * `maxLevel: 'view'` یعنی آن بخش اصلاً عملیاتِ تغییردهنده ندارد (فقط گزارش
 * است)، پس دادنِ «دستکاری» به آن بی‌معنی است و در رابط هم نشان داده نمی‌شود.
 *
 * ⚠️ `tabs` عمداً جدا از `id` است. یک بخشِ دسترسی می‌تواند بیش از یک تب داشته
 * باشد — «درس و آزمون» و «کیفیت آزمون» دو تب‌اند ولی یک دسترسی، چون هر دو
 * روی همان بانک سؤال کار می‌کنند و جدا کردنشان دو کلید می‌ساخت که همیشه با
 * هم داده می‌شدند. نبودِ `tabs` یعنی «یک تب، هم‌نام خودش».
 * `tests/adminScopes.test.js` این را با `TABS` در `AdminPanel.tsx` می‌سنجد.
 */
export const SECTIONS = [
  { id: 'overview', label: 'داشبورد', maxLevel: 'view' },
  { id: 'users', label: 'کاربران', maxLevel: 'edit', note: 'تغییر نقش و حذف کاربر همیشه فقط دستِ ارشد است.' },
  { id: 'announce', label: 'اعلان سراسری', maxLevel: 'edit' },
  { id: 'support', label: 'پشتیبانی', maxLevel: 'edit' },
  { id: 'lessons', label: 'درس و آزمون', maxLevel: 'edit', tabs: ['lessons', 'quality'], note: 'شاملِ بانک سؤال و تبِ «کیفیت آزمون».' },
  { id: 'content', label: 'مدیریت داده و سناریو', maxLevel: 'edit' },
  { id: 'studio', label: 'ساخت سناریو', maxLevel: 'edit' },
  { id: 'cms', label: 'مدیریت محتوا و ظاهر', maxLevel: 'edit' },
  { id: 'marketing', label: 'مرکز بازاریابی', maxLevel: 'edit' },
  { id: 'hugoTour', label: 'تحلیلِ تورِ هوگو', maxLevel: 'view' },
  { id: 'health', label: 'سلامت سامانه', maxLevel: 'view' },
  { id: 'reliability', label: 'سلامت سیستم', maxLevel: 'edit' },
  { id: 'audit', label: 'سیاهه', maxLevel: 'view' },
];

export const SECTION_IDS = SECTIONS.map((s) => s.id);

/** تبِ پنل → بخشِ دسترسی. رابط با همین تصمیم می‌گیرد کدام تب را نشان بدهد. */
export const TAB_SECTION = Object.fromEntries(
  SECTIONS.flatMap((s) => (s.tabs ?? [s.id]).map((tab) => [tab, s.id])),
);

const SECTION_BY_ID = new Map(SECTIONS.map((s) => [s.id, s]));

/**
 * ترتیب مهم است: اولین الگویی که بخورد برنده است.
 *
 * ⚠️ `/questions/*` عمداً زیرِ `lessons` است نه یک بخشِ جدا، با اینکه تبِ
 * «کیفیت آزمون» جداست. بانک سؤال یک چیز است؛ کسی که سؤال می‌نویسد باید
 * بتواند کیفیتش را هم ببیند، و جدا کردنشان دو دسترسی می‌ساخت که همیشه با هم
 * داده می‌شدند.
 */
const ROUTE_SECTIONS = [
  [/^\/overview(\/|$)/, 'overview'],
  [/^\/ai-usage(\/|$)/, 'overview'],
  [/^\/users(\/|$)/, 'users'],
  [/^\/announcements(\/|$)/, 'announce'],
  [/^\/support(\/|$)/, 'support'],
  [/^\/courses(\/|$)/, 'lessons'],
  [/^\/lessons(\/|$)/, 'lessons'],
  [/^\/questions(\/|$)/, 'lessons'],
  [/^\/exercises(\/|$)/, 'lessons'],
  [/^\/skills(\/|$)/, 'lessons'],
  [/^\/datasets(\/|$)/, 'content'],
  [/^\/history(\/|$)/, 'content'],
  [/^\/market-history(\/|$)/, 'content'],
  [/^\/scenarios(\/|$)/, 'studio'],
  [/^\/content(\/|$)/, 'cms'],
  [/^\/marketing(\/|$)/, 'marketing'],
  [/^\/hugo-tour-analytics(\/|$)/, 'hugoTour'],
  [/^\/health(\/|$)/, 'health'],
  [/^\/reliability(\/|$)/, 'reliability'],
  [/^\/incidents(\/|$)/, 'reliability'],
  [/^\/audit(\/|$)/, 'audit'],
];

/**
 * مسیرهایی که هیچ بخشی نمی‌خواهند.
 *
 * `/me` باید برای هر ادمینی باز باشد، وگرنه رابط نمی‌تواند بفهمد چه چیزی را
 * نشان بدهد — یعنی کسی با دسترسیِ محدود، پنلِ کاملاً خالی می‌بیند بی‌آنکه
 * بداند چرا.
 */
const OPEN_PATHS = new Set(['/me', '/']);

/** بخشِ متناظرِ یک مسیر، یا `null` اگر ثبت نشده باشد (که یعنی بسته). */
export function sectionForPath(path) {
  const clean = String(path || '/').split('?')[0];
  if (OPEN_PATHS.has(clean)) return 'open';
  for (const [pattern, section] of ROUTE_SECTIONS) {
    if (pattern.test(clean)) return section;
  }
  return null;
}

/** خواندن `view` است، هر چیز دیگری `edit`. */
export function levelForMethod(method) {
  return String(method || '').toUpperCase() === 'GET' ? 'view' : 'edit';
}

/**
 * مقدارِ خامِ ستون را به نقشه‌ی تمیز تبدیل می‌کند.
 *
 * هر چیزی که بخشِ شناخته‌شده نباشد یا سطحِ نامعتبر داشته باشد دور ریخته
 * می‌شود؛ و سطحی بالاتر از سقفِ آن بخش تا سقف پایین می‌آید — پس
 * `{ health: 'edit' }` که بی‌معنی است، `view` ذخیره می‌شود نه اینکه خطا بدهد.
 */
export function normalizeScopes(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, value] of Object.entries(raw)) {
    const section = SECTION_BY_ID.get(id);
    if (!section) continue;
    let level = String(value || 'none');
    if (!LEVELS.includes(level)) continue;
    if (RANK[level] > RANK[section.maxLevel]) level = section.maxLevel;
    if (level === 'none') continue;
    out[id] = level;
  }
  return out;
}

/** نقشه‌ی کاملِ ارشد — همه‌ی بخش‌ها با بالاترین سطحِ ممکنِ خودشان. */
export function fullScopes() {
  return Object.fromEntries(SECTIONS.map((s) => [s.id, s.maxLevel]));
}

/** آیا این نقشه اجازه‌ی `level` روی `section` را می‌دهد؟ */
export function allows(scopes, section, level) {
  if (section === 'open') return true;
  if (!section) return false;
  return RANK[scopes?.[section] ?? 'none'] >= RANK[level];
}

/**
 * پیش‌تنظیم‌ها — تا دادنِ دسترسی به یک نفرِ تازه چهارده کلیک نباشد.
 *
 * ⚠️ اینها فقط نقطه‌ی شروع‌اند و در رابط قابل ویرایش‌اند؛ هیچ‌جای سرور به
 * نامشان تصمیم نمی‌گیرد. یعنی افزودنِ پیش‌تنظیمِ تازه هیچ قاعده‌ی امنیتی‌ای
 * را عوض نمی‌کند.
 */
export const PRESETS = [
  {
    id: 'author',
    label: 'مدرس — درس، آزمون و تمرین',
    description: 'می‌تواند درس بسازد، سؤال بارگذاری کند و سناریو و تمرین تعریف کند. به کاربران و بازاریابی دسترسی ندارد.',
    scopes: { overview: 'view', lessons: 'edit', content: 'edit', studio: 'edit' },
  },
  {
    id: 'support',
    label: 'پشتیبانی',
    description: 'گزارش‌های کاربران و سلامت سامانه. می‌تواند وضعیت گزارش را عوض کند، ولی به محتوا دست نمی‌زند.',
    scopes: { overview: 'view', support: 'edit', users: 'view', reliability: 'edit', health: 'view' },
  },
  {
    id: 'marketer',
    label: 'بازاریابی',
    description: 'مرکز بازاریابی و مدیریت محتوا و ظاهر سایت.',
    scopes: { overview: 'view', marketing: 'edit', cms: 'edit' },
  },
  {
    id: 'viewer',
    label: 'فقط تماشا',
    description: 'همه‌ی بخش‌ها را می‌بیند، هیچ‌کدام را عوض نمی‌کند.',
    scopes: Object.fromEntries(SECTIONS.map((s) => [s.id, 'view'])),
  },
];

/**
 * ⚠️ این کارها حتی با `users: 'edit'` هم فقط دستِ ارشد است.
 *
 * دلیلش همان قاعده‌ی شماره‌ی ۳ در `admin.js`: یک اشتباه ساده می‌تواند آخرین
 * ادمین را از بین ببرد. و مهم‌تر — اگر ادمینِ محدود می‌توانست نقش عوض کند،
 * می‌توانست خودش را ارشد کند و کلِ این سطح‌بندی بی‌معنی می‌شد.
 */
export const SUPER_ONLY = [
  { method: 'GET', pattern: /^\/admins$/ },
  { method: 'POST', pattern: /^\/users\/[^/]+\/role$/ },
  { method: 'POST', pattern: /^\/users\/[^/]+\/scopes$/ },
  { method: 'DELETE', pattern: /^\/users\/[^/]+$/ },
];

export function isSuperOnly(method, path) {
  const clean = String(path || '/').split('?')[0];
  const m = String(method || '').toUpperCase();
  return SUPER_ONLY.some((r) => r.method === m && r.pattern.test(clean));
}
