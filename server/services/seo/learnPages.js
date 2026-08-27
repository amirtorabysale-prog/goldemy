/**
 * Goldemy — رندرِ صفحه‌های آموزشیِ عمومی
 *
 * ⚠️ هر مقاله آدرسِ مستقلِ خودش را دارد و این عمدی است: گوگل *صفحه* ایندکس
 * می‌کند نه بخشی از یک صفحه. یک صفحه‌ی «واژه‌نامه» با ده تعریف، برای هیچ‌کدام
 * از آن ده عبارت رتبه نمی‌گیرد؛ ده صفحه‌ی مستقل برای هرکدام شانس دارد.
 */

import { SITE_URL } from './site.js';
import {
  shell, breadcrumbLd, esc, CTA_BLOCK, SITE_NAME,
} from './pageShell.js';
import { ARTICLES, BY_SLUG, LEARN_PATH, articlePath } from './articles.js';

const LEARN_META = {
  title: `آموزش معامله‌ی طلا — واژه‌نامه و راهنما | ${SITE_NAME}`,
  description:
    'مفاهیم پایه‌ی بازار طلای ایران به زبان ساده: مظنه، طلای آبشده، انس جهانی،'
    + ' حد ضرر، مدیریت سرمایه و اهرم. هر مفهوم در یک صفحه‌ی مستقل.',
};

const CRUMB_HOME = { label: SITE_NAME, href: '/' };
const CRUMB_LEARN = { label: 'آموزش', href: LEARN_PATH };

/** فهرستِ همه‌ی مقاله‌ها. */
export function renderLearnIndex() {
  const crumbs = [CRUMB_HOME, CRUMB_LEARN];

  const body = `
  <h1>آموزش معامله‌ی طلا</h1>
  <p class="lede">مفاهیم پایه‌ی بازار طلا، هرکدام در یک صفحه و به زبان ساده.
  بدون اصطلاح‌بازی و بدون وعده‌ی سود.</p>

  <div class="grid">
    ${ARTICLES.map((a) => `<a class="card" href="${articlePath(a.slug)}" style="text-decoration:none;color:inherit">
      <h3 style="margin:0 0 6px">${esc(a.h1)}</h3>
      <p style="margin:0;font-size:14px;color:#8e929e">${esc(a.lede)}</p>
    </a>`).join('')}
  </div>

  <h2>قیمت لحظه‌ای</h2>
  <p>اگر دنبال عددِ همین حالا هستی، <a href="/gold-price">صفحه‌ی قیمت طلای آبشده</a>
  قیمت گرم، مظنه، دلار و انس جهانی را با هم نشان می‌دهد.</p>

  <h2>از مفهوم تا مهارت</h2>
  <p>این صفحه‌ها مفهوم را روشن می‌کنند. برای مسیرِ گام‌به‌گام — با آزمون و تمرینِ
  عملی روی شبیه‌ساز — سراغ <a href="/course">دوره‌های آموزشی</a> برو.</p>

  ${CTA_BLOCK}`;

  return shell({
    path: LEARN_PATH,
    title: LEARN_META.title,
    description: LEARN_META.description,
    crumbs,
    body,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        breadcrumbLd(crumbs),
        {
          '@type': 'CollectionPage',
          '@id': `${SITE_URL}${LEARN_PATH}`,
          name: LEARN_META.title,
          description: LEARN_META.description,
          inLanguage: 'fa-IR',
          hasPart: ARTICLES.map((a) => ({
            '@type': 'Article',
            headline: a.h1,
            url: `${SITE_URL}${articlePath(a.slug)}`,
          })),
        },
      ],
    },
  });
}

/** @returns {string|null} null یعنی چنین مقاله‌ای نداریم. */
export function renderArticle(slug) {
  const article = BY_SLUG[slug];
  if (!article) return null;

  const crumbs = [CRUMB_HOME, CRUMB_LEARN, { label: article.h1, href: articlePath(slug) }];
  const related = (article.related || []).map((s) => BY_SLUG[s]).filter(Boolean);

  const body = `
  <h1>${esc(article.h1)}</h1>
  <p class="lede">${esc(article.lede)}</p>

  ${article.sections.map((s) => `<h2>${esc(s.h)}</h2>${s.p.map((p) => `<p>${esc(p)}</p>`).join('')}`).join('')}

  ${article.faq?.length ? `<h2>پرسش‌های پرتکرار</h2>${article.faq
    .map(({ q, a }) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}` : ''}

  ${related.length ? `<h2>بیشتر بخوان</h2><ul>${related
    .map((r) => `<li><a href="${articlePath(r.slug)}">${esc(r.h1)}</a> — ${esc(r.lede)}</li>`)
    .join('')}</ul>` : ''}

  <p><a href="/gold-price">قیمت لحظه‌ای طلای آبشده و مظنه</a></p>

  ${CTA_BLOCK}`;

  return shell({
    path: articlePath(slug),
    title: article.title,
    description: article.description,
    crumbs,
    body,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        breadcrumbLd(crumbs),
        {
          '@type': 'Article',
          '@id': `${SITE_URL}${articlePath(slug)}`,
          headline: article.h1,
          description: article.description,
          inLanguage: 'fa-IR',
          // ⚠️ ناشر گلدمی است، نه یک نویسنده‌ی ساختگی. `author` جعلی چیزی
          // است که گوگل به‌دنبالش می‌گردد و برایش جریمه می‌گذارد.
          publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
          isPartOf: { '@id': `${SITE_URL}${LEARN_PATH}` },
        },
        ...(article.faq?.length ? [{
          '@type': 'FAQPage',
          mainEntity: article.faq.map(({ q, a }) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
          })),
        }] : []),
      ],
    },
  });
}

/** ردیف‌های `PAGES` برای همه‌ی مسیرهای آموزشی — تا catch-all ۴۰۴ ندهد. */
export function learnSeoPages() {
  return {
    [LEARN_PATH]: { indexable: true, ...LEARN_META },
    ...Object.fromEntries(ARTICLES.map((a) => [
      articlePath(a.slug),
      { indexable: true, title: a.title, description: a.description },
    ])),
  };
}

export { LEARN_PATH, articlePath, ARTICLES };
