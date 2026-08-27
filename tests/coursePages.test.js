/**
 * صفحه‌های عمومیِ دوره و درس — گام ۵ سئو.
 *
 * ⚠️ مهم‌ترین چیزی که این‌جا محافظت می‌شود، *نبودنِ* یک چیز است: متنِ درس.
 * صفحه‌ی عمومی فقط پیش‌نمایش است. یک `${lesson.body}` که روزی از سرِ راحتی به
 * قالب اضافه شود، کلِ دوره را رایگان می‌کند و هیچ تست دیگری نمی‌فهمد.
 *
 * ⚠️ رندرها از `renderCoursePage` و `renderLessonPage` گرفته می‌شوند، نه از
 * نسخه‌های `async` که به دیتابیس می‌زنند — تست نباید دیتابیس بخواهد.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COURSE_PATH, coursePath, lessonPath, renderCoursePage, renderLessonPage,
} from '../server/services/seo/coursePages.js';

/** یک دوره‌ی نمونه با همان شکلی که `publicCourses` برمی‌گرداند. */
const COURSE = {
  slug: 'zero-to-trader',
  title: 'صفر تا معامله‌گر',
  description: 'از چیستی طلای آبشده تا مدیریت ریسک و روان‌شناسی معامله.',
  lessons: [
    {
      skill: 'market-basics',
      title: 'بازار طلا و پلتفرم گلدمی',
      summary: 'PAXG چیست، نقدی در برابر تعهدی، و سفارش بازار در برابر سفارش با سقف قیمت.',
      objectives: ['بگویی PAXG چیست', 'فرق نقدی و تعهدی را بدانی'],
      estimatedMinutes: 12,
    },
    {
      skill: 'chart-reading',
      title: 'خواندن نمودار',
      summary: 'کندل، تایم‌فریم و آنچه یک نمودار واقعاً می‌گوید.',
      objectives: ['یک کندل را بخوانی'],
      estimatedMinutes: 15,
    },
  ],
};

const lessonHtml = (skill) => renderLessonPage(COURSE, skill);

test('⚠️ متنِ درس هرگز منتشر نمی‌شود', () => {
  // 🐛 دقیقاً همان چیزی که این صفحه‌ها *نباید* بکنند: کلِ دوره‌ی پولی را
  // رایگان کردن. `body` حتی از دیتابیس هم select نمی‌شود، ولی یک روز ممکن
  // است کسی اضافه‌اش کند.
  const withBody = {
    ...COURSE,
    lessons: [{ ...COURSE.lessons[0], body: 'متنِ محرمانه‌ی درس که نباید بیرون برود.' }],
  };

  const html = renderLessonPage(withBody, 'market-basics');
  assert.ok(!html.includes('محرمانه'), 'بدنه‌ی درس روی صفحه‌ی عمومی نشت کرده');
});

test('صفحه‌ی دوره همه‌ی درس‌ها را لینک می‌دهد', () => {
  const html = renderCoursePage(COURSE);
  for (const l of COURSE.lessons) {
    assert.ok(html.includes(lessonPath(COURSE.slug, l.skill)), `لینکِ ${l.skill} نیست`);
    assert.ok(html.includes(l.title));
  }
});

test('هر درس عنوان و توضیحِ یکتا دارد', () => {
  // ⚠️ پانزده صفحه با توضیحِ یکسان، از دیدِ گوگل پانزده صفحه‌ی تکراری است —
  // و صفحه‌ی تکراری نه‌تنها رتبه نمی‌گیرد، اعتبارِ بقیه را هم می‌خورد.
  const metas = COURSE.lessons.map((l) => {
    const html = lessonHtml(l.skill);
    return {
      title: html.match(/<title>([\s\S]*?)<\/title>/)[1],
      description: html.match(/<meta name="description" content="([^"]*)"/)[1],
    };
  });

  assert.equal(new Set(metas.map((m) => m.title)).size, metas.length, 'عنوانِ تکراری');
  assert.equal(new Set(metas.map((m) => m.description)).size, metas.length, 'توضیحِ تکراری');
});

test('اهدافِ یادگیری هم روی صفحه‌اند هم در داده‌ی ساختاریافته', () => {
  // داده‌ی ساختاریافته‌ای که در متنِ صفحه نباشد، نقضِ راهنمای گوگل است.
  const html = lessonHtml('market-basics');
  const json = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const course = json['@graph'].find((x) => x['@type'] === 'Course');

  for (const o of COURSE.lessons[0].objectives) {
    assert.ok(html.includes(o), `هدفِ «${o}» روی صفحه نیست`);
    assert.ok(course.teaches.includes(o), `هدفِ «${o}» در teaches نیست`);
  }
});

test('داده‌ی ساختاریافته چیزی را ادعا نمی‌کند که نیست', () => {
  const html = renderCoursePage(COURSE);
  const json = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const types = json['@graph'].map((x) => x['@type']);

  assert.ok(types.includes('Course'));
  assert.ok(types.includes('BreadcrumbList'));
  // ⚠️ دوره پشتِ ثبت‌نام است. ادعای رایگان بودن با offers، هم دروغ است هم
  // در Search Console به‌عنوان داده‌ی ناسازگار برمی‌گردد.
  assert.ok(!JSON.stringify(json).includes('"Offer"'), 'ادعای قیمت');
});

test('⚠️ صفحه بدونِ جاوااسکریپت کامل است', () => {
  for (const html of [renderCoursePage(COURSE), lessonHtml('market-basics')]) {
    const scripts = [...html.matchAll(/<script([^>]*)>/g)].map((m) => m[1]);
    for (const attrs of scripts) {
      assert.ok(attrs.includes('application/ld+json'), `اسکریپتِ اجرایی: ${attrs}`);
    }
  }
});

test('canonical و noindex درست‌اند', () => {
  const html = lessonHtml('chart-reading');
  assert.ok(html.includes(`rel="canonical" href="https://goldemy.org${lessonPath(COURSE.slug, 'chart-reading')}"`));
  // این صفحه‌ها *باید* ایندکس شوند — کلِ هدفِ گام ۵ همین است.
  assert.ok(!html.includes('noindex'));
});

test('درسِ ناموجود null برمی‌گرداند، نه صفحه‌ی خالی', () => {
  // ⚠️ سرور روی null کدِ ۴۰۴ می‌دهد. اگر این‌جا یک صفحه‌ی خالی برمی‌گشت،
  // همان soft-404 بود که کلِ کارِ سئو برای رفعش شروع شد.
  assert.equal(renderLessonPage(COURSE, 'no-such-skill'), null);
});

test('زنجیره‌ی درس‌ها به هم لینک است', () => {
  // لینکِ داخلی همان چیزی است که گوگل با آن اهمیتِ نسبیِ صفحه‌ها را می‌فهمد؛
  // پانزده صفحه‌ی یتیم که فقط از sitemap شناخته شوند، تقریباً بی‌اثرند.
  const first = lessonHtml('market-basics');
  assert.ok(first.includes(lessonPath(COURSE.slug, 'chart-reading')), 'لینکِ درس بعدی نیست');
  assert.ok(first.includes(coursePath(COURSE.slug)), 'لینکِ فهرستِ دوره نیست');

  const second = lessonHtml('chart-reading');
  assert.ok(second.includes(lessonPath(COURSE.slug, 'market-basics')), 'لینکِ درس قبلی نیست');
});

test('مسیرها همان شکلی‌اند که سرور ثبت کرده', () => {
  assert.equal(COURSE_PATH, '/course');
  assert.equal(coursePath('x'), '/course/x');
  assert.equal(lessonPath('x', 'y'), '/course/x/y');
});
