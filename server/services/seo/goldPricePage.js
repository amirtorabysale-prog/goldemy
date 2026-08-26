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
import { SITE_URL } from '../seo.js';

export const GOLD_PRICE_PATH = '/gold-price';

export const GOLD_PRICE_META = {
  indexable: true,
  title: 'قیمت لحظه‌ای طلای آبشده و مظنه امروز | گلدِمی',
  description:
    'قیمت لحظه‌ای طلای آبشده (هر گرم) و مظنه مثقال ۱۷ عیار، همراه با نرخ دلار و انس جهانی.'
    + ' به‌روزرسانی خودکار، بدون تبلیغات. آموزش و تمرین معامله‌ی طلا در گلدِمی.',
};

const C = {
  surface: '#131722',
  raised: '#1e222d',
  line: '#2a2e39',
  brand: '#D4A62A',
  brandDeep: '#8A6D1C',
  ink: '#ffffff',
  ink2: '#d1d4dc',
  muted: '#8e929e',
  up: '#22C55E',
  down: '#EF4444',
};

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** ارقام لاتین با جداکننده — همان قاعده‌ی محصول. */
const n = (v) => new Intl.NumberFormat('en-US').format(Math.round(Number(v) || 0));

const clock = (d) => new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
  timeZone: 'Asia/Tehran', dateStyle: 'long', timeStyle: 'short',
}).format(d);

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
    a: 'مظنه قیمت یک مثقال (۴٫۶۰۸ گرم) طلای ۱۷ عیار است و در بازار سنتی مرجع محسوب می‌شود.'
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
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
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
    ],
  });
}

/**
 * @returns {Promise<string>} HTML کاملِ صفحه.
 */
export async function renderGoldPricePage() {
  const snap = marketSnapshot();
  const { points, changePercent } = await priceSeries({ hours: 72 });
  const now = new Date();

  const hasPrice = Boolean(snap.gram);
  const dir = changePercent == null ? null : changePercent >= 0;

  const cards = hasPrice ? [
    priceCard({ label: 'طلای آبشده', value: n(snap.gram), unit: 'تومان / گرم' }),
    snap.mazne && priceCard({ label: 'مظنه مثقال ۱۷ عیار', value: n(snap.mazne), unit: 'تومان' }),
    snap.usdIrt && priceCard({ label: 'دلار', value: n(snap.usdIrt), unit: 'تومان' }),
    snap.spotUsd && priceCard({
      label: 'انس جهانی', value: n(snap.spotUsd), unit: 'دلار', note: 'دلار بر هر اونس',
    }),
  ].filter(Boolean).join('') : '';

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(GOLD_PRICE_META.title)}</title>
<meta name="description" content="${esc(GOLD_PRICE_META.description)}" />
<link rel="canonical" href="${SITE_URL}${GOLD_PRICE_PATH}" />
<meta property="og:type" content="website" />
<meta property="og:title" content="${esc(GOLD_PRICE_META.title)}" />
<meta property="og:description" content="${esc(GOLD_PRICE_META.description)}" />
<meta property="og:url" content="${SITE_URL}${GOLD_PRICE_PATH}" />
<meta property="og:image" content="${SITE_URL}/og-image.png" />
<link rel="icon" href="/favicon.ico" />
<script type="application/ld+json">${structuredData()}</script>
<style>
  /* ⚠️ فونت از CDN نمی‌آید: یک درخواستِ خارجیِ مسدودکننده روی صفحه‌ای که برای
     Core Web Vitals ساخته شده، همان چیزی است که باید از آن پرهیز کرد. */
  *{box-sizing:border-box}
  body{margin:0;background:${C.surface};color:${C.ink2};
    font-family:Vazirmatn,"Segoe UI",Tahoma,sans-serif;line-height:1.8}
  .wrap{max-width:880px;margin:0 auto;padding:24px 16px 64px}
  header{display:flex;align-items:center;justify-content:space-between;gap:16px;
    padding-bottom:24px;border-bottom:1px solid ${C.line}}
  .logo{color:${C.brand};font-weight:700;font-size:20px;text-decoration:none}
  h1{font-size:28px;line-height:1.4;color:${C.ink};margin:32px 0 8px}
  .updated{color:${C.muted};font-size:13px;margin:0 0 24px}
  .grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
  .card{background:${C.raised};border:1px solid ${C.line};border-radius:16px;padding:20px}
  .label{color:${C.muted};font-size:13px;margin-bottom:8px}
  .value{color:${C.ink};font-size:26px;font-weight:700;direction:ltr;text-align:right}
  .num{font-variant-numeric:tabular-nums}
  .unit{color:${C.muted};font-size:13px;font-weight:400}
  .note{color:${C.muted};font-size:12px;margin-top:6px}
  .change{display:inline-block;margin:24px 0 8px;padding:6px 14px;border-radius:999px;
    font-weight:700;font-size:14px;direction:ltr}
  .chart{background:${C.raised};border:1px solid ${C.line};border-radius:16px;
    padding:16px;margin-top:8px;overflow-x:auto}
  h2{font-size:20px;color:${C.ink};margin:48px 0 12px}
  h3{font-size:16px;color:${C.ink};margin:24px 0 4px}
  p{margin:0 0 12px}
  .cta{display:block;margin:48px 0 0;padding:24px;border-radius:16px;
    background:${C.raised};border:1px solid ${C.brandDeep};text-decoration:none;color:inherit}
  .cta strong{color:${C.brand};display:block;font-size:18px;margin-bottom:8px}
  footer{margin-top:48px;padding-top:24px;border-top:1px solid ${C.line};
    color:${C.muted};font-size:13px}
  a{color:${C.brand}}
  :focus-visible{outline:2px solid ${C.brand};outline-offset:2px}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <a class="logo" href="/">گلدِمی</a>
    <a href="/">آموزش و تمرین معامله‌ی طلا</a>
  </header>

  <h1>قیمت لحظه‌ای طلای آبشده و مظنه امروز</h1>
  <p class="updated">آخرین به‌روزرسانی: ${esc(clock(now))}</p>

  ${hasPrice ? `<div class="grid">${cards}</div>` : `
  <div class="card">
    <p>قیمت لحظه‌ای در این لحظه در دسترس نیست. چند دقیقه‌ی دیگر دوباره سر بزن.</p>
  </div>`}

  ${dir != null ? `<div class="change" style="background:${dir ? C.up : C.down}22;color:${dir ? C.up : C.down}">
    ${dir ? '▲' : '▼'} ${esc(Math.abs(changePercent).toFixed(2))}% در ۷۲ ساعت گذشته
  </div>` : ''}

  ${points.length >= 2 ? `<div class="chart">${sparkline(points)}</div>` : ''}

  <h2>طلای آبشده، مظنه و انس — چه فرقی دارند؟</h2>
  <p>قیمت طلا در ایران یک عدد نیست، چند عدد است که به هم وصل‌اند. انس جهانی به دلار
  قیمت می‌خورد، دلار به تومان تبدیل می‌شود، و از دل این دو مظنه و قیمت گرم آبشده
  بیرون می‌آید. برای همین ممکن است انس جهانی بالا برود ولی قیمت داخلی تکان نخورد —
  اگر دلار همان‌قدر پایین آمده باشد.</p>

  <h2>پرسش‌های پرتکرار</h2>
  ${FAQ.map(({ q, a }) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}

  <a class="cta" href="/">
    <strong>می‌خواهی معامله‌ی طلا را یاد بگیری؟</strong>
    گلدِمی یک شبیه‌ساز معامله‌ی طلای آبشده است. با سرمایه‌ی تمرینی معامله می‌کنی،
    ولی چارت و قیمت واقعی‌اند — و یک مربی هوشمند می‌گوید کجا اشتباه کردی و چرا.
  </a>

  <footer>
    <p>⚠️ اعداد این صفحه برای اطلاع‌رسانی و آموزش است، نه توصیه‌ی خرید یا فروش.
    گلدِمی طلا نمی‌فروشد و معامله‌ی واقعی انجام نمی‌دهد.</p>
    <p><a href="/">گلدِمی</a> — آکادمی و شبیه‌ساز معامله‌ی طلای آبشده</p>
  </footer>
</div>
</body>
</html>`;
}
