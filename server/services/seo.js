/**
 * Goldemy — متادیتای هر مسیر، سمتِ سرور
 *
 * 🐛 مشکلی که این را لازم کرد. سایت یک SPA است و سرور برای *هر* آدرس همان
 * index.html را می‌داد. سه پیامد داشت که هر سه از بیرون نامرئی بودند:
 *
 *   ۱. آدرسِ بی‌معنی هم ۲۰۰ می‌گرفت (soft-404). گوگل صفحه‌ی «موجود» می‌دید که
 *      محتوایش با بقیه یکی بود.
 *   ۲. کاربرِ واردنشده در *همه‌ی* مسیرها صفحه‌ی فرود را می‌بیند
 *      (App.tsx → `if (!isLoggedIn) return <LandingPage/>`). خزنده‌ی گوگل هم
 *      واردنشده است — یعنی /terminal و /academy و /arena از دید گوگل دقیقاً
 *      همان صفحه‌ی اصلی بودند: محتوای تکراری روی چند آدرس.
 *   ۳. عنوان و توضیحِ همه‌ی صفحه‌ها یکی بود، چون تغییرِ عنوان فقط سمتِ کلاینت
 *      و بعد از اجرای جاوااسکریپت انجام می‌شد.
 *
 * ⚠️ فهرستِ مسیرها باید با ROUTES در src/router.ts یکی بماند. اگر مسیری آن‌جا
 * اضافه شود و این‌جا نه، سرور برایش ۴۰۴ می‌دهد و آن بخش از دسترس خارج می‌شود.
 * tests/seoRoutes.test.js هر دو فایل را می‌خواند و اگر از هم جدا افتادند
 * می‌شکند — همان الگوی tests/chartTokens.test.js.
 */

import { learnSeoPages } from './seo/learnPages.js';
import { SITE_URL, SITE_NAME as SITE } from './seo/site.js';

/**
 * ظاهرِ متنِ پیش از سوار شدنِ React.
 *
 * ⚠️ کلاسِ تیلویند عمداً استفاده نمی‌شود: تیلویند ۴ فقط کلاس‌هایی را می‌سازد
 * که در فایل‌های اسکن‌شده ببیند، و `server/` جزو آن‌ها نیست. کلاسی که این‌جا
 * بنویسی ممکن است امروز کار کند (چون جای دیگری هم استفاده شده) و فردا با حذفِ
 * آن استفاده بی‌صدا ناپدید شود. متغیرهای CSS چنین وابستگی‌ای ندارند — در
 * `:root` تعریف شده‌اند و همیشه هستند.
 *
 * دامنه‌اش `#root > main` است، پس با سوار شدنِ برنامه همراهِ خودِ fallback
 * پاک می‌شود و هیچ ردی روی رابط واقعی نمی‌گذارد.
 */
const FALLBACK_STYLE = `<style>
  #root > main { max-width: 56rem; margin: 0 auto; padding: 2rem 1rem 3rem; }
  #root > main h1 { font-size: 2rem; line-height: 1.4; color: var(--color-ink); margin: 0 0 1.5rem; }
  #root > main h2 { font-size: 1.25rem; line-height: 1.5; color: var(--color-ink); margin: 2.5rem 0 .75rem; }
  #root > main h3 { font-size: 1rem; line-height: 1.5; color: var(--color-ink); margin: 1.5rem 0 .5rem; }
  #root > main p { line-height: 1.8; color: var(--color-muted); margin: 0 0 1rem; }
  #root > main ul, #root > main ol { line-height: 1.8; color: var(--color-muted); padding-inline-start: 1.25rem; margin: 0 0 1rem; }
  #root > main li { margin-bottom: .5rem; }
  #root > main strong { color: var(--color-ink-2); }
  #root > main a { color: var(--color-brand); }
  #root > main nav { display: flex; flex-wrap: wrap; gap: .5rem 1.25rem; margin-top: 2.5rem; font-size: .875rem; color: var(--color-muted); }
</style>`;

const DEFAULT_DESCRIPTION =
  'گلدِمی (Goldemy) | اولین پلتفرم هوشمند آموزش ترید طلای آبشده در ایران. یادگیری تحلیل تکنیکال طلا، مدیریت سرمایه و تمرین در شبیه‌ساز معاملات با دیتای زنده بازار (مظنه و انس).';

/**
 * `indexable` یعنی این آدرس برای یک بازدیدکننده‌ی واردنشده محتوای *یکتا* دارد.
 *
 * ⚠️ امروز فقط صفحه‌ی اصلی چنین است. بقیه پشتِ ورود‌اند و برای خزنده عیناً
 * همان صفحه‌ی فرود رندر می‌شوند — پس باید noindex بگیرند، وگرنه خودمان چند
 * نسخه‌ی تکراری از صفحه‌ی اصلی به گوگل می‌دهیم و اعتبار صفحه‌ی اصلی را بین
 * آن‌ها تقسیم می‌کنیم. با عمومی شدنِ محتوای آکادمی، این مقدار عوض می‌شود.
 */
const BASE_PAGES = {
  '/': {
    indexable: true,
    title: `${SITE} | آکادمی هوشمند معامله‌گران طلای آبشده ایران`,
    description: DEFAULT_DESCRIPTION,
    /**
     * 🐛 صفحه‌ی اصلیِ سایت تا امروز برای خزنده **صفر کلمه** متن داشت: بدنه‌ی
     * HTML فقط `<div id="root"></div>` بود و کلِ متن بعد از اجرای جاوااسکریپت
     * می‌آمد. گوگل ایندکسش کرده بود، ولی فقط از راهِ رندرِ جاوااسکریپت — که
     * صفِ دوم است و هیچ تضمینی ندارد. دو صفحه‌ی تعاملیِ دیگر از قبل
     * `fallbackHtml` داشتند؛ `/` جا مانده بود.
     *
     * ⚠️ متن **عیناً** از `src/pages/LandingPage.tsx` برداشته شده، نه بازنویسی
     * شده. اگر با چیزی که کاربر می‌بیند فرق داشت، cloaking بود.
     * `tests/landingPage.test.js` هر دو فایل را می‌خواند و اگر از هم جدا
     * افتادند می‌شکند — همان الگوی `tests/chartTokens.test.js`.
     */
    fallbackHtml: `<main dir="rtl">
      <h1>قبل از اینکه با پول واقعی معامله کنی، تصمیم‌هایت را تمرین کن</h1>
      <p>گلدِمی یک زمین تمرین برای معامله‌گران طلای ایران است. با 25 میلیون سرمایه مجازی روی قیمت واقعی بازار معامله می‌کنی؛ هوگو هم به‌جای سیگنال‌دادن، رفتار و تصمیم‌های خودت را به تو نشان می‌دهد.</p>
      <ul>
        <li><strong>قیمت واقعی</strong> — مظنه، اونس و دلار بازار</li>
        <li><strong>ریسک مجازی</strong> — اشتباه بدون زیان واقعی</li>
        <li><strong>رفتار قابل‌اندازه‌گیری</strong> — ترس، طمع، صبر و انضباط</li>
      </ul>

      <h2>فقط نمودار نمی‌بینی؛ خودت را وسط تصمیم می‌بینی</h2>
      <p>آموزش، تمرین و بازخورد رفتاری در یک مسیر به هم متصل‌اند تا دانسته‌هایت به مهارت تبدیل شوند.</p>
      <ul>
        <li><strong>بازار را تمرین می‌کنی</strong> — با داده و قیمت واقعی، اما سرمایه مجازی؛ همان فشار تصمیم بدون هزینه مالی.</li>
        <li><strong>الگوی خودت را می‌بینی</strong> — Trade DNA از تکرار رفتارها می‌فهمد کجا عجله، طمع یا ترس وارد تصمیم می‌شود.</li>
        <li><strong>بازخورد مرتبط می‌گیری</strong> — هوگو براساس همان کاری که انجام دادی راهنمایی می‌کند، نه توصیه‌های کلی اینترنتی.</li>
      </ul>

      <h2>هر مرحله، جواب یک سؤال واقعی معامله‌گر</h2>
      <p>از اولین معامله تا پیدا کردن الگوهای رفتاری، مسیر کوتاه و قابل‌فهم می‌ماند. هوگو در هر مرحله فقط همان چیزی را می‌گوید که همان لحظه لازم داری.</p>
      <ol>
        <li><strong>معامله کن</strong> — در ترمینال تمرینی و با قیمت بازار.</li>
        <li><strong>دلیل را ثبت کن</strong> — قبل و بعد معامله، منطق و احساست را بنویس.</li>
        <li><strong>الگو را پیدا کن</strong> — تصمیم‌های تکراری به Trade DNA تبدیل می‌شوند.</li>
        <li><strong>تمرین بعدی را بگیر</strong> — هوگو نقطه ضعف را به یک تمرین عملی وصل می‌کند.</li>
      </ol>

      <h2>دو تجربه رایگان برای شناخت گلدِمی</h2>
      <p>بدون شماره موبایل وارد یک سناریوی واقعی شو یا تصویر اولیه رفتار معاملاتی خودت را ببین.</p>
      <h3><a href="/gold-trading-decision-arena">چارت را تحلیل کن؛ بعد آینده را پخش کن</a></h3>
      <p>یک بازه تاریخی واقعی، ابزارهای کامل چارت و تصمیم خرید، فروش یا صبر.</p>
      <h3><a href="/trade-dna-test">بفهم کدام رفتار، نتیجه را تغییر می‌دهد</a></h3>
      <p>هشت سؤال کوتاه و یک نمودار فوری از انضباط، ریسک، هیجان، صبر و ثبات.</p>

      <nav aria-label="صفحه‌های عمومی">
        بیشتر بخوان:
        <a href="/gold-price">قیمت لحظه‌ای طلای آبشده</a>
        <a href="/learn">واژه‌نامه بازار طلا</a>
        <a href="/course">دوره‌های آموزشی</a>
        <a href="/learn/mazaneh">مظنه چیست؟</a>
        <a href="/learn/abshodeh">طلای آبشده چیست؟</a>
        <a href="/learn/hade-zarar">حد ضرر</a>
      </nav>
    </main>`,
  },
  '/gold-trading-decision-arena': {
    indexable: true,
    title: 'تمرین ترید طلا رایگان | میدان تصمیم گلدِمی',
    description: 'در یک سناریوی رایگان، چارت طلا را تحلیل کن، ابزار رسم استفاده کن، تصمیم خرید یا فروش بگیر و نتیجه را بدون ثبت‌نام و پول واقعی ببین.',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: 'تمرین رایگان ترید طلا در میدان تصمیم گلدِمی',
      description: 'سناریوی تعاملی رایگان برای تمرین تحلیل چارت طلا و تصمیم‌گیری معاملاتی بدون پول واقعی.',
      url: `${SITE_URL}/gold-trading-decision-arena`,
      inLanguage: 'fa-IR',
      isAccessibleForFree: true,
      interactivityType: 'active',
      learningResourceType: 'Interactive simulation',
      provider: { '@type': 'Organization', name: 'Goldemy', url: SITE_URL },
    },
    fallbackHtml: `<main dir="rtl"><h1>تمرین ترید طلا در میدان تصمیم</h1><p>دانستن حمایت، مقاومت و روند زمانی ارزش پیدا می‌کند که بتوانی بدون دیدن آینده تصمیم بگیری. در این تمرین رایگان، یک بازه ثابت و واقعی از PAXG-USD در Coinbase مربوط به 8 مهر 1404 (30 سپتامبر 2025) را روی چارت اصلی میدان تصمیم تحلیل می‌کنی و خرید، فروش یا صبر را انتخاب می‌کنی.</p><p>آینده تاریخی تا ثبت تصمیم مخفی می‌ماند؛ سپس کندل‌های 15 دقیقه‌ای جلو می‌روند و هوگو براساس انتخابت بازخورد آموزشی از پیش طراحی‌شده می‌دهد. این نمونه برای همه یکسان است و به ثبت‌نام، پول واقعی، هوش مصنوعی یا API پولی نیاز ندارد.</p><p>پس از ثبت‌نام و خرید اشتراک می‌توانی تاریخ‌ها، تایم‌فریم‌ها و سناریوهای مختلف را تمرین کنی و روند تصمیم‌هایت را ذخیره کنی.</p><a href="/trade-dna-test">بعد از تمرین، تست رایگان Trade DNA را انجام بده</a></main>`,
  },
  '/trade-dna-test': {
    indexable: true,
    title: 'تست رایگان Trade DNA | شناخت رفتار معاملاتی | گلدِمی',
    description: 'با پاسخ به 8 سؤال، نمای اولیه انضباط، مدیریت ریسک، کنترل هیجان، صبر و ثبات معاملاتی خود را فوری و بدون ثبت‌نام ببین.',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'تست رایگان Trade DNA گلدِمی',
      description: 'خودارزیابی آموزشی رفتار معامله‌گر در پنج محور انضباط، ریسک، هیجان، صبر و ثبات.',
      url: `${SITE_URL}/trade-dna-test`,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      inLanguage: 'fa-IR',
      isAccessibleForFree: true,
      provider: { '@type': 'Organization', name: 'Goldemy', url: SITE_URL },
    },
    fallbackHtml: `<main dir="rtl"><h1>تست رایگان Trade DNA معامله‌گر</h1><p>چرا بعضی معامله‌گران با وجود تحلیل درست، از برنامه خود خارج می‌شوند؟ این تست کوتاه با هشت سؤال، یک نمای اولیه از انضباط، مدیریت ریسک، کنترل هیجان، صبر و ثبات رفتاری تو می‌سازد.</p><p>پاسخ‌ها، حالت مرتبط هوگو و نمودار نتیجه داخل مرورگر محاسبه می‌شوند؛ برای دیدن نتیجه اولیه ثبت‌نام لازم نیست و هیچ API هوش مصنوعی فراخوانی نمی‌شود. تحلیل کامل گلدِمی پس از ثبت‌نام و خرید اشتراک، رفتار واقعی تو را در تمرین‌ها بررسی می‌کند.</p><a href="/gold-trading-decision-arena">رفتارت را در تمرین رایگان میدان تصمیم محک بزن</a></main>`,
  },
  '/terminal': { indexable: false, title: `ترمینال معاملاتی | ${SITE}`, description: 'شبیه‌ساز معامله‌ی طلای آبشده با دیتای زنده‌ی بازار.' },
  '/mentor': { indexable: false, title: `مربی هوشمند | ${SITE}`, description: 'مربی هوش مصنوعی که رفتار معاملاتی‌ات را تحلیل می‌کند.' },
  '/dna': { indexable: false, title: `ترید دی‌ان‌ای | ${SITE}`, description: 'پروفایل رفتاری معامله‌گری تو، از روی معاملات واقعی‌ات.' },
  '/academy': { indexable: false, title: `مسیر آموزش مهارت | ${SITE}`, description: 'مسیر گام‌به‌گام آموزش معامله‌گری طلای آبشده — از مفاهیم پایه تا تحلیل تکنیکال و مدیریت ریسک.' },
  '/arena': { indexable: false, title: `میدان تصمیم | ${SITE}`, description: 'تمرین تصمیم‌گیری روی سناریوهای واقعی بازار طلا.' },
  '/pricing': { indexable: false, title: `اشتراک | ${SITE}`, description: 'پلن‌های اشتراک گلدِمی — دسترسی به شبیه‌ساز معامله، مربی هوشمند و مسیر آموزش مهارت.' },
  '/account': { indexable: false, title: `حساب کاربری | ${SITE}`, description: 'تنظیمات حساب کاربری گلدِمی — نام نمایشی، آواتار و وضعیت اشتراک.' },
  // ⚠️ خودش سرور-رندر می‌شود (services/seo/goldPricePage.js) و اصلاً از SPA رد
  // نمی‌شود؛ این ردیف فقط برای این‌جاست که catch-all برایش ۴۰۴ ندهد.
  '/gold-price': {
    indexable: true,
    title: 'قیمت لحظه‌ای طلای آبشده و مظنه امروز | گلدِمی',
    description: 'قیمت لحظه‌ای طلای آبشده (هر گرم) و مظنه مثقال 17 عیار، همراه با نرخ دلار و انس جهانی.',
  },
  '/admin': { indexable: false, title: `پنل مدیریت | ${SITE}`, description: 'پنل مدیریت گلدِمی — فقط برای مدیران سایت.' },
};

/**
 * ⚠️ مسیرهای آموزشی از فهرستِ مقاله‌ها ساخته می‌شوند، نه دستی نوشته. افزودنِ
 * یک مقاله در `seo/articles.js` باید *به‌تنهایی* کافی باشد؛ اگر ثبتش این‌جا
 * یک قدمِ جدا بود، روزی یکی یادش می‌رفت و آن مقاله ۴۰۴ می‌گرفت — دقیقاً همان
 * جدا افتادنی که این فایل برای رفعش نوشته شد.
 */
export const PAGES = { ...BASE_PAGES, ...learnSeoPages() };

/** آدرسِ ورودی را به کلیدِ جدولِ بالا تبدیل می‌کند؛ اسلشِ آخر نادیده گرفته می‌شود. */
export function normalizePath(pathname) {
  const clean = String(pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean === '' ? '/' : clean;
}

export function pageFor(pathname) {
  return PAGES[normalizePath(pathname)] ?? null;
}

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * متادیتای مخصوصِ این مسیر را در HTML می‌نشاند.
 *
 * ⚠️ عمداً جایگزینی رشته‌ای است، نه ساختنِ HTML از نو: index.html منبعِ حقیقت
 * می‌ماند و هر چیزی که آن‌جا اضافه شود (اسکریپت تحلیلی، آیکون، داده‌ی
 * ساختاریافته) خودبه‌خود این‌جا هم هست.
 */
export function applySeo(html, pathname) {
  const path = normalizePath(pathname);
  const page = PAGES[path];
  const canonical = `${SITE_URL}${path === '/' ? '/' : path}`;

  const title = page?.title ?? `صفحه پیدا نشد | ${SITE}`;
  const description = page?.description ?? DEFAULT_DESCRIPTION;
  // مسیرِ ناشناخته هم noindex می‌گیرد: صفحه‌ای که وجود ندارد نباید ایندکس شود.
  const indexable = page?.indexable === true;

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeAttr(description)}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${escapeAttr(title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeAttr(description)}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${escapeAttr(canonical)}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${escapeAttr(canonical)}" />`);

  if (!indexable) {
    // follow نگه داشته می‌شود: صفحه ایندکس نشود، ولی لینک‌هایش دنبال شوند.
    out = out.replace('</head>', '  <meta name="robots" content="noindex,follow" />\n  </head>');
  }

  // تجربه‌های تعاملی با React اجرا می‌شوند، اما متن اصلی‌شان باید پیش از اجرای
  // جاوااسکریپت هم برای خزنده و کاربر قابل خواندن باشد. createRoot هنگام بالا
  // آمدن برنامه همین fallback را با رابط کامل جایگزین می‌کند.
  if (page?.fallbackHtml) {
    out = out.replace('<div id="root"></div>', `<div id="root">${FALLBACK_STYLE}${page.fallbackHtml}</div>`);
  }

  if (page?.structuredData) {
    const jsonLd = JSON.stringify(page.structuredData).replace(/</g, '\\u003c');
    out = out.replace('</head>', `  <script id="goldemy-page-jsonld" type="application/ld+json">${jsonLd}</script>\n  </head>`);
  }

  return out;
}

export { SITE_URL };
