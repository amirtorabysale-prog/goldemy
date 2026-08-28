/**
 * مقاله‌های واژه‌نامه — `/learn/*`.
 *
 * این‌ها تنها صفحه‌هایی‌اند که می‌توانند برای جست‌وجوی *غیربرند* رتبه بگیرند
 * («مظنه چیست»، «حد ضرر یعنی چه»). داده‌ی Search Console نشان داد ترافیک
 * فعلی سایت تقریباً تماماً جست‌وجوی نام برند است — یعنی این شش صفحه تنها
 * مسیر رشد از آن وضعیت‌اند.
 *
 * پس چهار چیز این‌جا نگه داشته می‌شود که هر چهار با بیلد و tsc سبز می‌شکنند.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { ARTICLES, BY_SLUG, articlePath } from '../server/services/seo/articles.js';

/** متنِ خالصِ یک مقاله — بدونِ منو و فوترِ قالب. */
const bodyOf = (a) => [
  a.lede,
  ...a.sections.flatMap((s) => [s.h, ...s.p]),
  ...(a.faq || []).flatMap((f) => [f.q, f.a]),
].join(' ');

const words = (s) => s.trim().split(/\s+/).length;

test('هر مقاله عمقِ کافی دارد', () => {
  /**
   * ⚠️ کفِ 550 کلمه دلخواه نیست.
   *
   * نسخه‌ی اول این مقاله‌ها حدود 300 کلمه بودند. برای یک عبارتِ اطلاعاتی که
   * رقیبش صفحه‌های جاافتاده‌ی بازار طلاست، آن عمق کافی نیست — و مهم‌تر،
   * سایتی که بخشِ عمده‌اش صفحه‌ی کوتاه باشد اعتبارِ صفحه‌های خوبش را هم
   * از دست می‌دهد (به همین دلیل 16 صفحه‌ی درس noindex شدند).
   *
   * این کف پایین‌تر از طولِ فعلی گذاشته شده تا ویرایشِ معمولی نشکندش، ولی
   * بالاتر از نسخه‌ی اول تا برگشت به آن وضعیت بی‌صدا نباشد.
   */
  const short = ARTICLES.filter((a) => words(bodyOf(a)) < 550)
    .map((a) => `${a.slug} (${words(bodyOf(a))} کلمه)`);

  assert.deepEqual(short, [], `این مقاله‌ها کوتاه‌اند: ${short.join(' · ')}`);
});

test('هیچ رقم فارسی در متنِ مقاله‌ها نیست', () => {
  // ⚠️ قاعده‌ی CLAUDE.md: «همه ارقام لاتین. هیچ رقم فارسی در هیچ کجای محصول.»
  // نسخه‌ی اول 59 مورد داشت — دقیقاً در صفحه‌هایی که در نتیجه‌ی گوگل دیده
  // می‌شوند. کامنت‌های خودِ فایل مشمول نیستند؛ این تست فقط داده را می‌بیند.
  const offenders = ARTICLES
    .filter((a) => /[۰-۹٠-٩]/.test([a.title, a.h1, a.description, bodyOf(a)].join(' ')))
    .map((a) => a.slug);

  assert.deepEqual(offenders, [], `رقم فارسی دارند: ${offenders.join(', ')}`);
});

test('هر مقاله عنوان و توضیحِ یکتا دارد', () => {
  // ⚠️ شش صفحه با توضیحِ یکسان، از دیدِ گوگل شش صفحه‌ی تکراری است.
  for (const field of ['title', 'description', 'h1']) {
    const values = ARTICLES.map((a) => a[field]);
    assert.equal(new Set(values).size, values.length, `${field} تکراری`);
  }
});

test('لینک‌های «مرتبط» به مقاله‌ی موجود اشاره می‌کنند', () => {
  // 🐛 یک slug اشتباه، لینکِ داخلی را به 404 می‌برد — و لینکِ داخلی همان
  // چیزی است که گوگل با آن اهمیتِ نسبیِ صفحه‌ها را می‌فهمد.
  const broken = [];
  for (const a of ARTICLES) {
    for (const slug of a.related || []) {
      if (!BY_SLUG[slug]) broken.push(`${a.slug} → ${slug}`);
      if (slug === a.slug) broken.push(`${a.slug} → خودش`);
    }
  }
  assert.deepEqual(broken, [], `لینکِ شکسته: ${broken.join(' · ')}`);
});

test('هر مقاله ساختارِ کاملی دارد', () => {
  for (const a of ARTICLES) {
    assert.ok(a.slug && a.title && a.h1 && a.description && a.lede, `${a.slug} فیلد کم دارد`);
    assert.ok(a.sections.length >= 4, `${a.slug} فقط ${a.sections.length} بخش دارد`);
    assert.ok((a.faq || []).length >= 2, `${a.slug} سؤالِ متداول کم دارد`);
    // توضیحِ متا که بیش از حد بلند باشد در نتیجه‌ی گوگل بریده می‌شود.
    assert.ok(a.description.length <= 320, `${a.slug} توضیحش ${a.description.length} کاراکتر است`);
    assert.equal(articlePath(a.slug), `/learn/${a.slug}`);
  }
});

test('⚠️ هیچ عددِ قیمتی به‌عنوان واقعیت ادعا نمی‌شود', () => {
  /**
   * سرصفحه‌ی articles.js این قاعده را دارد: «هیچ عددِ قیمتی هاردکد نمی‌شود.
   * عدد بیات می‌شود و صفحه‌ای که قیمتِ پارسال را با اطمینان می‌گوید، بدتر از
   * صفحه‌ای است که اصلاً عدد ندارد.»
   *
   * پس هر جمله‌ای که «میلیون تومان» دارد باید صریحاً فرضی باشد.
   */
  for (const a of ARTICLES) {
    for (const s of a.sections) {
      for (const p of s.p) {
        if (!/میلیون تومان/.test(p)) continue;
        assert.ok(
          /فرض کن|فقط یک مثال/.test(p),
          `${a.slug}: عددِ قیمتی بدونِ قیدِ فرضی — «${p.slice(0, 60)}…»`,
        );
      }
    }
  }
});
