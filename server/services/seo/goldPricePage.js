/**
 * Goldemy — صفحه‌ی عمومیِ «قیمت طلای آبشده»
 *
 * بزرگ‌ترین فرصتِ سئوی گلدمی (docs/SEO یا حافظه‌ی نقشه‌ی سئو، مورد ۴): بقیه‌ی
 * سایت پشتِ ورود است و برای گوگل فقط یک صفحه دارد. این تنها صفحه‌ای است که
 * هم حجمِ جست‌وجوی بالایی دارد، هم داده‌اش همین حالا در سرور جریان دارد.
 *
 * ⚠️ **HTML کامل، نه SPA.** کلِ محتوا در پاسخِ اول است و هیچ جاوااسکریپتی
 * لازم نیست. دلیلش دو چیز است: خزنده باید عدد را در همان HTML ببیند، و صفحه‌ی
 * فرودِ SPA کلِ باندل را می‌کشد (مورد ۸ همان نقشه) — چیزی که برای صفحه‌ای که
 * قرار است از گوگل ترافیک بگیرد، فاجعه‌ی Core Web Vitals است.
 *
 * ⚠️ رنگ‌ها این‌جا هم هاردکد شده‌اند، مثل cardRenderer و lib/theme: این فایل
 * CSS پروژه را نمی‌بیند. `tests/goldPricePage.test.js` نگهبانِ همگامی است.
 *
 * ⚠️ اگر قیمت واقعی در دسترس نباشد، صفحه **عدد نشان نمی‌دهد**. صفحه‌ای که
 * قیمتِ بذر را به‌عنوان قیمتِ بازار منتشر کند، بدتر از صفحه‌ای است که وجود
 * ندارد.
 */

import { marketSnapshot } from '../marketing/marketSnapshot.js';
import { priceSeries } from '../marketing/priceHistory.js';
import { SITE_URL } from './site.js';
import {
  shell, breadcrumbLd, esc, num, tehranTime, C, CTA_BLOCK, SITE_NAME,
} from './pageShell.js';

export const GOLD_PRICE_PATH = '/gold-price';

export const GOLD_PRICE_META = {
  indexable: true,
  title: 'قیمت لحظه‌ای طلای آبشده و مظنه امروز | گلدِمی',
  description:
    'قیمت لحظه‌ای طلای آبشده (هر گرم) و مظنه مثقال 17 عیار، همراه با نرخ دلار و انس جهانی.'
    + ' به‌روزرسانی خودکار، بدون تبلیغات. آموزش و تمرین معامله‌ی طلا در گلدِمی.',
};

/**
 * پرسش‌های پرتکرار.
 *
 * ⚠️ این‌ها هم برای خواننده‌اند هم برای `FAQPage` — همان محتوایی که در
 * داده‌ی ساختاریافته می‌رود این‌جا دیده هم می‌شود. داده‌ی ساختاریافته‌ای که
 * روی صفحه نباشد، نقضِ راهنمای گوگل است.
 */
const FAQ = [
  {
    q: 'طلای آبشده چیست؟',
    a: 'طلای آبشده، طلای ذوب‌شده و بدون اجرت ساخت است که خلوصش با آزمایش مشخص می‌شود.'
      + ' چون هزینه‌ی ساخت و سود فروشنده ندارد، مبنای قیمت‌گذاری بازار طلای ایران است.',
  },
  {
    q: 'مظنه یعنی چه و با گرم چه فرقی دارد؟',
    a: 'مظنه قیمت یک مثقال (4.608 گرم) طلای 17 عیار است و در بازار سنتی مرجع محسوب می‌شود.'
      + ' قیمت هر گرم آبشده از تقسیم مظنه بر همین عدد به دست می‌آید.',
  },
  {
    q: 'قیمت طلا در ایران به چه چیزی وابسته است؟',
    a: 'دو عامل: انس جهانی طلا که به دلار قیمت‌گذاری می‌شود، و نرخ دلار در بازار داخلی.'
      + ' حرکت هرکدام مستقیماً روی قیمت داخلی اثر می‌گذارد، و گاهی این دو یکدیگر را خنثی می‌کنند.',
  },
  {
    q: 'این قیمت‌ها چند وقت یک‌بار به‌روز می‌شوند؟',
    a: 'قیمت‌ها به‌صورت پیوسته از منابع بازار خوانده می‌شوند و این صفحه هر بار که باز شود'
      + ' آخرین مقدار را نشان می‌دهد. زمان آخرین به‌روزرسانی بالای همین صفحه نوشته شده است.',
  },
  {
    q: 'می‌توانم بدون ریسک، معامله‌ی طلا را تمرین کنم؟',
    a: 'بله. گلدِمی یک شبیه‌ساز معامله‌ی طلای آبشده است: با سرمایه‌ی تمرینی معامله می‌کنی،'
      + ' ولی چارت و قیمت واقعی‌اند و یک مربی هوشمند رفتار معاملاتی‌ات را تحلیل می‌کند.',
  },
];

/** نمودارِ خطیِ ساده — بدونِ جاوااسکریپت، مستقیم در HTML. */
function sparkline(points, w = 720, h = 160) {
  if (points.length < 2) return '';

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const rising = points[points.length - 1] >= points[0];
  const color = rising ? C.up : C.down;

  const coords = points.map((v, i) => [
    (i / (points.length - 1)) * w,
    h - ((v - min) / span) * (h - 12) - 6,
  ]);
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img"
    aria-label="نمودار روند قیمت طلای آبشده در سه روز گذشته" preserveAspectRatio="none">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${color}" stop-opacity="0.25"/>
      <stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${line} L${w} ${h} L0 ${h} Z" fill="url(#g)"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2.5"
      stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`;
}

function priceCard({ label, value, unit, note }) {
  return `<div class="card">
    <div class="label">${esc(label)}</div>
    <div class="value"><span class="num">${esc(value)}</span> <span class="unit">${esc(unit)}</span></div>
    ${note ? `<div class="note">${esc(note)}</div>` : ''}
  </div>`;
}

/**
 * داده‌ی ساختاریافته.
 *
 * ⚠️ عمداً `Product`/`Offer` **نیست**. ما طلا نمی‌فروشیم؛ نشان دادنِ قیمت
 * به‌عنوان پیشنهادِ فروش، هم غلط است هم می‌تواند جریمه‌ی گوگل بیاورد.
 * `FAQPage` و `WebSite` چیزی را ادعا نمی‌کنند که نیست.
 */
function structuredData() {
  return [
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}${GOLD_PRICE_PATH}`,
        name: GOLD_PRICE_META.title,
        description: GOLD_PRICE_META.description,
        inLanguage: 'fa-IR',
        isPartOf: { '@type': 'WebSite', name: 'گلدِمی', url: SITE_URL },
      },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ];
}

/**
 * @returns {Promise<string>} HTML کاملِ صفحه.
 *//**
 * @returns {Promise<string>} HTML کاملِ صفحه.
 */
export async function renderGoldPricePage() {
  const snap = marketSnapshot();
  const { points, changePercent } = await priceSeries({ hours: 72 });
  const now = new Date();

  const hasPrice = Boolean(snap.gram);
  const dir = changePercent == null ? null : changePercent >= 0;

  const cards = hasPrice ? [
    priceCard({ label: 'طلای آبشده', value: num(snap.gram), unit: 'تومان / گرم' }),
    snap.mazne && priceCard({ label: 'مظنه مثقال 17 عیار', value: num(snap.mazne), unit: 'تومان' }),
    snap.usdIrt && priceCard({ label: 'دلار', value: num(snap.usdIrt), unit: 'تومان' }),
    snap.spotUsd && priceCard({
      label: 'انس جهانی', value: num(snap.spotUsd), unit: 'دلار', note: 'دلار بر هر اونس',
    }),
  ].filter(Boolean).join('') : '';

  const crumbs = [{ label: SITE_NAME, href: '/' }, { label: 'قیمت طلا', href: GOLD_PRICE_PATH }];

  const body = `
  <h1>قیمت لحظه‌ای طلای آبشده و مظنه امروز</h1>
  <p class="lede">آخرین به‌روزرسانی: ${esc(tehranTime(now))}</p>

  ${hasPrice ? `<div class="grid">${cards}</div>` : `
  <div class="card">
    <p>قیمت لحظه‌ای در این لحظه در دسترس نیست. چند دقیقه‌ی دیگر دوباره سر بزن.</p>
  </div>`}

  ${dir != null ? `<p><span class="change" style="background:${dir ? C.up : C.down}22;color:${dir ? C.up : C.down}">
    ${dir ? '▲' : '▼'} ${esc(Math.abs(changePercent).toFixed(2))}% در ۷۲ ساعت گذشته
  </span></p>` : ''}

  ${points.length >= 2 ? `<div class="card" style="margin-top:16px">${sparkline(points)}</div>` : ''}

  <h2>طلای آبشده، مظنه و انس — چه فرقی دارند؟</h2>
  <p>قیمت طلا در ایران یک عدد نیست، چند عدد است که به هم وصل‌اند. انس جهانی به دلار
  قیمت می‌خورد، دلار به تومان تبدیل می‌شود، و از دل این دو مظنه و قیمت گرم آبشده
  بیرون می‌آید. برای همین ممکن است انس جهانی بالا برود ولی قیمت داخلی تکان نخورد —
  اگر دلار همان‌قدر پایین آمده باشد.</p>
  <p>هر کدام را جداگانه توضیح داده‌ایم:
    <a href="/learn/mazaneh">مظنه چیست</a> ·
    <a href="/learn/abshodeh">طلای آبشده چیست</a> ·
    <a href="/learn/ons-jahani">انس جهانی</a>
  </p>

  <h2>پرسش‌های پرتکرار</h2>
  ${FAQ.map(({ q, a }) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}

  ${CTA_BLOCK}`;

  return shell({
    path: GOLD_PRICE_PATH,
    title: GOLD_PRICE_META.title,
    description: GOLD_PRICE_META.description,
    crumbs,
    body,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [breadcrumbLd(crumbs), ...structuredData()],
    },
  });
}
