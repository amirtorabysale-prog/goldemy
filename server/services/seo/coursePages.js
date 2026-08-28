/**
 * Goldemy — صفحه‌های عمومیِ دوره و درس‌ها (گام ۵ سئو)
 *
 * تا امروز کلِ آکادمی پشتِ ورود بود: پانزده درس با عنوان، خلاصه و اهدافِ
 * یادگیری که هیچ‌کدام برای گوگل وجود نداشتند. مسیرِ `/academy` هم عمداً
 * noindex است، چون خزنده‌ی واردنشده آن‌جا همان صفحه‌ی فرود را می‌بیند.
 *
 * ⚠️ **فقط پیش‌نمایش منتشر می‌شود، نه متنِ درس.** عنوان، خلاصه، اهدافِ
 * یادگیری، مدتِ تخمینی و جای درس در مسیر — همان چیزی که کسی که دارد تصمیم
 * می‌گیرد ثبت‌نام کند لازم دارد. بدنه‌ی درس (`lesson.body`)، آزمون، تمرین و
 * میدانِ تصمیم پشتِ ورود می‌مانند. این یک انتخابِ محصولی است، نه فنی: صفحه‌ی
 * عمومی باید *به* دوره برساند، نه جایش را بگیرد.
 *
 * ⚠️ برخلافِ `articles.js`، محتوای این صفحه‌ها در **دیتابیس** است نه در کد —
 * چون ادمین از پنل «درس و آزمون» ویرایششان می‌کند و یک نسخه‌ی دومِ کدی، همان
 * روزِ اولِ ویرایش از اصل جدا می‌افتاد. نتیجه‌اش این است که فهرستِ آدرس‌ها
 * ایستا نیست؛ به همین دلیل sitemap دیگر فایلِ ساخته‌شده در build نیست
 * (به `sitemap.js` نگاه کن).
 *
 * ⚠️ فقط `published` — هم دوره هم درس. درسی که ادمین هنوز منتشرش نکرده
 * نباید از راهِ گوگل دیده شود.
 */

import prisma from '../../config/db.js';
import { cached } from '../ttlCache.js';
import { SITE_URL } from './site.js';
import { shell, breadcrumbLd, esc, CTA_BLOCK, SITE_NAME, C } from './pageShell.js';

export const COURSE_PATH = '/course';

export const coursePath = (slug) => `${COURSE_PATH}/${slug}`;
export const lessonPath = (courseSlug, skill) => `${COURSE_PATH}/${courseSlug}/${skill}`;

/**
 * ⚠️ `skill` است که در آدرس می‌نشیند، نه `id`.
 *
 * `id` یک cuid است — هم بی‌معنی برای انسان و هم برای گوگل، و مهم‌تر: با هر
 * کاشتِ دوباره‌ی دیتابیس عوض می‌شود، یعنی هر آدرس روزی ۴۰۴ می‌شود. `skill`
 * دقیقاً برای همین در اسکیما «کلید پایدارِ مهارت» تعریف شده: عنوان می‌تواند
 * عوض شود، این نباید.
 */

/** دیتابیس بینِ دو دیپلوی تقریباً ثابت است؛ ویرایشِ ادمین با ده دقیقه تأخیر می‌آید. */
const CACHE_MS = 10 * 60 * 1000;

/**
 * ساختارِ عمومیِ همه‌ی دوره‌ها. تنها جایی که به دیتابیس دست می‌زند.
 *
 * ⚠️ `body` عمداً select نمی‌شود. اگر یک روز کسی خواست «فقط چند خطِ اول را
 * نشان بدهیم»، آن‌وقت متنِ کاملِ درس در حافظه‌ی پردازه می‌نشیند و یک خطای
 * ساده در قالب، کلش را روی صفحه می‌ریزد. چیزی که نباید منتشر شود، بهتر است
 * اصلاً خوانده نشود.
 */
export function publicCourses() {
  return cached('seo:public-courses', CACHE_MS, async () => {
    const courses = await prisma.course.findMany({
      where: { published: true },
      orderBy: { order: 'asc' },
      select: {
        slug: true, title: true, description: true,
        lessons: {
          where: { published: true },
          orderBy: { order: 'asc' },
          select: { skill: true, title: true, summary: true, objectives: true, estimatedMinutes: true },
        },
      },
    });

    // ⚠️ دوره‌ای که هیچ درسِ منتشرشده‌ای ندارد، صفحه‌ی خالی است — و صفحه‌ی خالی
    // در ایندکسِ گوگل بدتر از نبودن است.
    return courses.filter((c) => c.lessons.length > 0);
  });
}

/** `objectives` در دیتابیس Json است؛ هر چیزی می‌تواند باشد، پس نرمال می‌شود. */
const objectivesOf = (lesson) => (Array.isArray(lesson.objectives)
  ? lesson.objectives.filter((o) => typeof o === 'string' && o.trim())
  : []);

const CRUMB_HOME = { label: SITE_NAME, href: '/' };

const minutesLabel = (n) => `${Number(n) || 0} دقیقه`;

// ══════════════════════════════════════════════
// فهرستِ دوره
// ══════════════════════════════════════════════

const LESSON_CARD_STYLE = `display:block;text-decoration:none;color:inherit;border:1px solid ${C.line};`
  + `border-radius:12px;padding:14px 16px;margin-bottom:10px;background:${C.raised}`;

export async function renderCourse(slug) {
  const course = (await publicCourses()).find((c) => c.slug === slug);
  return course ? renderCoursePage(course) : null;
}

/**
 * ⚠️ جدا از `renderCourse` تا بشود بدونِ دیتابیس آزمودش. همه‌ی قاعده‌هایی که
 * یک صفحه‌ی سئو را بی‌صدا بی‌ارزش می‌کنند — توضیحِ تکراری، لینکِ شکسته، درزِ
 * متنِ درس — این‌جا زندگی می‌کنند، نه در پرس‌وجو.
 */
export function renderCoursePage(course) {
  const slug = course.slug;
  const crumbs = [CRUMB_HOME, { label: 'دوره‌ها', href: COURSE_PATH }, { label: course.title, href: coursePath(slug) }];
  const total = course.lessons.reduce((sum, l) => sum + (Number(l.estimatedMinutes) || 0), 0);

  const title = `${course.title} — دوره‌ی آموزش معامله‌ی طلا | ${SITE_NAME}`;
  const description = (course.description
    || `دوره‌ی ${course.title} در ${course.lessons.length} درس: سرفصل‌ها، اهداف یادگیری و مدت هر درس.`).slice(0, 300);

  const body = `
  <h1>${esc(course.title)}</h1>
  <p class="lede">${esc(course.description || '')}</p>
  <p style="color:${C.muted};font-size:14px">${course.lessons.length} درس · حدود ${minutesLabel(total)}</p>

  <h2>سرفصل‌ها</h2>
  ${course.lessons.map((l, i) => `<a href="${lessonPath(slug, l.skill)}" style="${LESSON_CARD_STYLE}">
    <span style="color:${C.muted};font-size:13px">درس ${i + 1}</span>
    <h3 style="margin:2px 0 6px">${esc(l.title)}</h3>
    <p style="margin:0;font-size:14px;color:${C.muted}">${esc(l.summary || '')}</p>
  </a>`).join('')}

  <h2>مفاهیم پایه</h2>
  <p>اگر هنوز با اصطلاح‌های بازار راحت نیستی، از
  <a href="/learn">صفحه‌ی آموزش</a> شروع کن — مظنه، طلای آبشده، حد ضرر و اهرم،
  هرکدام در یک صفحه‌ی کوتاه.</p>

  ${CTA_BLOCK}`;

  return shell({
    path: coursePath(slug),
    title,
    description,
    crumbs,
    body,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        breadcrumbLd(crumbs),
        {
          '@type': 'Course',
          '@id': `${SITE_URL}${coursePath(slug)}`,
          name: course.title,
          description,
          inLanguage: 'fa-IR',
          url: `${SITE_URL}${coursePath(slug)}`,
          provider: { '@type': 'Organization', name: 'Goldemy', url: SITE_URL },
          // ⚠️ گوگل بدونِ hasCourseInstance این نوع را نادیده می‌گیرد. حالتِ
          // «آنلاین و در زمانِ خودِ کاربر» دقیقاً همان چیزی است که هست.
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: 'online',
            courseWorkload: `PT${Math.max(1, Math.round(total / 60))}H`,
          },
          // ⚠️ رایگان *بودن* را ادعا نمی‌کنیم: دوره پشتِ ثبت‌نام است و بخشی از
          // محصول اشتراکی. offers نداشتن، از offers دروغ بهتر است.
          hasPart: course.lessons.map((l) => ({
            '@type': 'Course',
            name: l.title,
            description: l.summary || undefined,
            url: `${SITE_URL}${lessonPath(slug, l.skill)}`,
          })),
        },
      ],
    },
  });
}

// ══════════════════════════════════════════════
// یک درس
// ══════════════════════════════════════════════

export async function renderLesson(courseSlug, skill) {
  const course = (await publicCourses()).find((c) => c.slug === courseSlug);
  if (!course) return null;

  return renderLessonPage(course, skill);
}

/** ⚠️ جدا از `renderLesson` تا بشود بدونِ دیتابیس آزمودش. */
export function renderLessonPage(course, skill) {
  const courseSlug = course.slug;
  const index = course.lessons.findIndex((l) => l.skill === skill);
  if (index < 0) return null;

  const lesson = course.lessons[index];
  const next = course.lessons[index + 1] ?? null;
  const prev = course.lessons[index - 1] ?? null;
  const objectives = objectivesOf(lesson);

  const crumbs = [
    CRUMB_HOME,
    { label: 'دوره‌ها', href: COURSE_PATH },
    { label: course.title, href: coursePath(courseSlug) },
    { label: lesson.title, href: lessonPath(courseSlug, skill) },
  ];

  const title = `${lesson.title} — ${course.title} | ${SITE_NAME}`;
  // ⚠️ توضیح از خلاصه‌ی خودِ درس می‌آید و نه از یک قالبِ ثابت. پانزده صفحه با
  // توضیحِ یکسان، از دیدِ گوگل پانزده صفحه‌ی تکراری است.
  const description = (lesson.summary
    || `درس ${index + 1} از دوره‌ی ${course.title}: ${lesson.title}.`).slice(0, 300);

  const body = `
  <h1>${esc(lesson.title)}</h1>
  <p style="color:${C.muted};font-size:14px">درس ${index + 1} از ${course.lessons.length}
    · ${minutesLabel(lesson.estimatedMinutes)} · ${esc(course.title)}</p>

  ${lesson.summary ? `<p class="lede">${esc(lesson.summary)}</p>` : ''}

  ${objectives.length ? `<h2>در این درس یاد می‌گیری</h2>
  <ul>${objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}

  <h2>چطور این درس را می‌گذرانی</h2>
  <p>متنِ درس، آزمونِ کوتاه و تمرینِ عملی‌اش داخلِ گلدِمی است. هر درس با یک
  آزمون تمام می‌شود و بعد همان مهارت را در شبیه‌ساز، با چارت و قیمتِ واقعی
  ولی سرمایه‌ی تمرینی، انجام می‌دهی — و مربی هوشمند می‌گوید کجا اشتباه کردی.</p>

  ${CTA_BLOCK}

  <h2>ادامه‌ی مسیر</h2>
  <ul>
    ${prev ? `<li>درس قبلی: <a href="${lessonPath(courseSlug, prev.skill)}">${esc(prev.title)}</a></li>` : ''}
    ${next ? `<li>درس بعدی: <a href="${lessonPath(courseSlug, next.skill)}">${esc(next.title)}</a></li>` : ''}
    <li>همه‌ی سرفصل‌ها: <a href="${coursePath(courseSlug)}">${esc(course.title)}</a></li>
  </ul>`;

  return shell({
    path: lessonPath(courseSlug, skill),
    title,
    description,
    crumbs,
    body,
    /**
     * ⚠️ صفحه‌ی درس عمداً از نتایج جست‌وجو بیرون است.
     *
     * این‌ها فقط پیش‌نمایش‌اند — عنوان، خلاصه، اهداف، مدت. `lesson.body` حتی
     * از دیتابیس select نمی‌شود و یک تست نگهبانش است. اندازه‌گیری روی سایت
     * زنده: حدود ۱۰۰ کلمه به‌ازای هر صفحه، ضربدر ۱۹ آدرس.
     *
     * وقتی بخشِ عمده‌ی یک سایت صفحه‌های کوتاهِ قالبی باشد، گوگل کیفیت را در
     * سطحِ دامنه قضاوت می‌کند — یعنی `/gold-price` که ۵۳۷ کلمه‌ی واقعی دارد
     * هم زیرِ سایه‌شان می‌رود. سایت با این تغییر از ۳۰ آدرس به ۱۱ آدرسِ واقعی
     * می‌رسد.
     *
     * ⚠️ صفحه برای کاربر و برای لینکِ داخلی دست‌نخورده می‌ماند؛ فقط ایندکس
     * نمی‌شود. اگر روزی بخشی از متنِ درس عمومی شد، همین یک پرچم برمی‌گردد.
     */
    noindex: true,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        breadcrumbLd(crumbs),
        {
          '@type': 'Course',
          '@id': `${SITE_URL}${lessonPath(courseSlug, skill)}`,
          name: lesson.title,
          description,
          inLanguage: 'fa-IR',
          url: `${SITE_URL}${lessonPath(courseSlug, skill)}`,
          provider: { '@type': 'Organization', name: 'Goldemy', url: SITE_URL },
          isPartOf: { '@type': 'Course', name: course.title, url: `${SITE_URL}${coursePath(courseSlug)}` },
          teaches: objectives.length ? objectives : undefined,
          timeRequired: `PT${Math.max(1, Number(lesson.estimatedMinutes) || 10)}M`,
          hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online' },
        },
      ],
    },
  });
}

// ══════════════════════════════════════════════
// فهرستِ همه‌ی دوره‌ها
// ══════════════════════════════════════════════

export async function renderCourseIndex() {
  const courses = await publicCourses();
  const crumbs = [CRUMB_HOME, { label: 'دوره‌ها', href: COURSE_PATH }];

  const body = `
  <h1>دوره‌های آموزش معامله‌ی طلا</h1>
  <p class="lede">مسیرِ گام‌به‌گام، از مفاهیم پایه تا مدیریت ریسک و روان‌شناسی
  معامله. هر درس یک آزمون و یک تمرینِ عملی در شبیه‌ساز دارد.</p>

  ${courses.length ? courses.map((c) => `<a href="${coursePath(c.slug)}" style="${LESSON_CARD_STYLE}">
    <h3 style="margin:0 0 6px">${esc(c.title)}</h3>
    <p style="margin:0;font-size:14px;color:${C.muted}">${esc(c.description || '')}</p>
    <p style="margin:6px 0 0;font-size:13px;color:${C.muted}">${c.lessons.length} درس</p>
  </a>`).join('') : `<p>هنوز دوره‌ای منتشر نشده. تا آن موقع،
    <a href="/learn">مفاهیم پایه</a> را بخوان.</p>`}

  ${CTA_BLOCK}`;

  return shell({
    path: COURSE_PATH,
    title: `دوره‌های آموزش معامله‌ی طلا | ${SITE_NAME}`,
    description: 'دوره‌های گلدِمی برای یادگیری معامله‌ی طلای آبشده: سرفصل‌ها، اهداف هر درس و مدت زمان آن.',
    crumbs,
    body,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        breadcrumbLd(crumbs),
        {
          '@type': 'CollectionPage',
          '@id': `${SITE_URL}${COURSE_PATH}`,
          name: `دوره‌های آموزش معامله‌ی طلا | ${SITE_NAME}`,
          inLanguage: 'fa-IR',
          hasPart: courses.map((c) => ({
            '@type': 'Course',
            name: c.title,
            url: `${SITE_URL}${coursePath(c.slug)}`,
            provider: { '@type': 'Organization', name: 'Goldemy', url: SITE_URL },
          })),
        },
      ],
    },
  });
}

/**
 * آدرس‌های دوره برای sitemap.
 *
 * ⚠️ صفحه‌های سطحِ درس عمداً این‌جا نیستند. سایت‌مپ یعنی «این‌ها را ایندکس کن»
 * و صفحه‌ی درس `noindex` دارد — با هم بودنشان به گوگل دو سیگنالِ متناقض
 * می‌دهد و در Search Console به‌صورت خطا گزارش می‌شود.
 *
 * خودِ صفحه‌ها زنده‌اند و از صفحه‌ی دوره لینک می‌گیرند؛ فقط دعوتشان نمی‌کنیم.
 */
export async function courseSeoUrls() {
  const courses = await publicCourses();
  return [COURSE_PATH, ...courses.map((c) => coursePath(c.slug))];
}
