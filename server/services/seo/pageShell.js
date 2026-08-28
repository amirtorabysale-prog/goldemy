/**
 * Goldemy — قالبِ مشترکِ صفحه‌های عمومیِ سرور-رندر
 *
 * ⚠️ چرا بیرون کشیده شد: با صفحه‌ی دوم، دو نسخه از همان CSS و همان هدر و فوتر
 * به وجود می‌آمد و اولین تغییرِ ظاهری یکی را عوض می‌کرد و دیگری را نه. همان
 * منطقی که `applySeo` را روی index.html نگه داشت.
 *
 * ⚠️ این صفحه‌ها **هیچ جاوااسکریپتی ندارند** و نباید داشته باشند. خزنده باید
 * همه‌چیز را در پاسخِ اول ببیند، و اینها دقیقاً همان صفحه‌هایی‌اند که قرار است
 * از گوگل ترافیک بگیرند — پس وزنشان مهم‌ترین ویژگی‌شان است.
 *
 * ⚠️ رنگ‌ها هاردکد شده‌اند، مثل cardRenderer و lib/theme: این فایل CSS پروژه
 * را نمی‌بیند. `tests/publicPages.test.js` نگهبانِ همگامی است.
 */

import { SITE_URL, SITE_NAME } from './site.js';

export { SITE_URL, SITE_NAME };

export const C = {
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

export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** ارقامِ لاتین با جداکننده — همان قاعده‌ی محصول. */
export const num = (v) => new Intl.NumberFormat('en-US').format(Math.round(Number(v) || 0));

export const tehranTime = (d) => new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
  timeZone: 'Asia/Tehran', dateStyle: 'long', timeStyle: 'short',
}).format(d);

const STYLES = `
  *{box-sizing:border-box}
  /* رنگ‌ها از قبل تیره‌اند؛ بدون این خط کروم اندروید خودش دوباره تیره‌شان می‌کند. */
  :root{color-scheme:dark}
  body{margin:0;background:${C.surface};color:${C.ink2};
    font-family:Vazirmatn,"Segoe UI",Tahoma,sans-serif;line-height:1.8}
  .wrap{max-width:820px;margin:0 auto;padding:24px 16px 64px}
  header{display:flex;align-items:center;justify-content:space-between;gap:16px;
    flex-wrap:wrap;padding-bottom:20px;border-bottom:1px solid ${C.line}}
  .logo{color:${C.brand};font-weight:700;font-size:20px;text-decoration:none}
  nav a{color:${C.ink2};text-decoration:none;margin-inline-start:16px;font-size:14px}
  nav a:hover{color:${C.brand}}
  h1{font-size:28px;line-height:1.4;color:${C.ink};margin:32px 0 8px}
  h2{font-size:20px;color:${C.ink};margin:40px 0 12px}
  h3{font-size:16px;color:${C.ink};margin:24px 0 4px}
  p{margin:0 0 14px}
  ul,ol{margin:0 0 14px;padding-inline-start:22px}
  li{margin-bottom:6px}
  .lede{color:${C.muted};font-size:15px;margin:0 0 24px}
  .card{background:${C.raised};border:1px solid ${C.line};border-radius:16px;padding:20px}
  .grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
  .num{font-variant-numeric:tabular-nums}
  table{width:100%;border-collapse:collapse;margin:0 0 16px;font-size:14px}
  th,td{text-align:right;padding:10px 12px;border-bottom:1px solid ${C.line}}
  th{color:${C.muted};font-weight:400;font-size:13px}
  .cta{display:block;margin:48px 0 0;padding:24px;border-radius:16px;
    background:${C.raised};border:1px solid ${C.brandDeep};text-decoration:none;color:inherit}
  .cta strong{color:${C.brand};display:block;font-size:18px;margin-bottom:8px}
  .crumbs{font-size:13px;color:${C.muted};margin:16px 0 0}
  .crumbs a{color:${C.muted}}
  footer{margin-top:48px;padding-top:24px;border-top:1px solid ${C.line};
    color:${C.muted};font-size:13px}
  a{color:${C.brand}}
  :focus-visible{outline:2px solid ${C.brand};outline-offset:2px}
`;

/**
 * @param {object} p
 * @param {string} p.path مسیرِ همین صفحه — برای canonical
 * @param {string} p.title
 * @param {string} p.description
 * @param {object} [p.jsonLd] داده‌ی ساختاریافته
 * @param {string} p.body بدنه‌ی HTML، بینِ هدر و فوتر
 * @param {Array<{label:string,href:string}>} [p.crumbs]
 */
/**
 * @param noindex صفحه برای کاربر باز بماند ولی از نتایج جست‌وجو بیرون برود.
 *
 * ⚠️ `follow` عمداً کنارش می‌ماند: صفحه ایندکس نمی‌شود ولی لینک‌هایش دنبال
 * می‌شوند، پس اعتبار به دوره و درس‌های همسایه می‌رسد. `nofollow` این زنجیره را
 * قطع می‌کند و دلیلی برایش نداریم.
 */
export function shell({ path, title, description, jsonLd, body, crumbs = [], noindex = false }) {
  const canonical = `${SITE_URL}${path}`;

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<meta name="theme-color" content="#131722" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
${noindex ? '<meta name="robots" content="noindex,follow" />\n' : ''}<link rel="canonical" href="${canonical}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${canonical}" />
<meta property="og:image" content="${SITE_URL}/og-image.png" />
<meta property="og:locale" content="fa_IR" />
<link rel="icon" href="/favicon.ico" />
<!-- ⚠️ قالبِ صفحه از قبل Vazirmatn را در font-family اسم می‌برد ولی هیچ‌جا
     بارگذاری‌اش نمی‌کرد — یعنی این صفحه‌ها با قلمِ جایگزینِ سیستم دیده می‌شدند.
     display=swap هست، پس متن بلافاصله خوانا می‌ماند و این <link> اولین رنگ را
     عقب نمی‌اندازد. فقط سه وزنی که واقعاً استفاده می‌شود. -->
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" />
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
<style>${STYLES}</style>
</head>
<body>
<div class="wrap">
  <header>
    <a class="logo" href="/">${SITE_NAME}</a>
    <nav>
      <a href="/gold-price">قیمت طلا</a>
      <a href="/learn">آموزش</a>
      <a href="/course">دوره‌ها</a>
      <a href="/">شبیه‌ساز</a>
    </nav>
  </header>

  ${crumbs.length ? `<p class="crumbs">${crumbs
    .map((c) => `<a href="${esc(c.href)}">${esc(c.label)}</a>`)
    .join(' ← ')}</p>` : ''}

  ${body}

  <footer>
    <p>⚠️ محتوای این صفحه آموزشی است، نه توصیه‌ی خرید یا فروش. گلدِمی طلا
    نمی‌فروشد و معامله‌ی واقعی انجام نمی‌دهد.</p>
    <p><a href="/">${SITE_NAME}</a> — آکادمی و شبیه‌ساز معامله‌ی طلای آبشده</p>
  </footer>
</div>
</body>
</html>`;
}

/**
 * فهرستِ راهنما (BreadcrumbList).
 *
 * ⚠️ باید با آنچه روی صفحه دیده می‌شود یکی باشد؛ داده‌ی ساختاریافته‌ای که در
 * متن نباشد نقضِ راهنمای گوگل است.
 */
export function breadcrumbLd(crumbs) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: `${SITE_URL}${c.href}`,
    })),
  };
}

/** دعوتِ پایانِ هر صفحه — یک جا نوشته می‌شود تا لحنش همه‌جا یکی بماند. */
export const CTA_BLOCK = `<a class="cta" href="/">
  <strong>یاد گرفتن یک چیز است، انجام دادنش چیزِ دیگر</strong>
  در گلدِمی با سرمایه‌ی تمرینی معامله می‌کنی، ولی چارت و قیمت واقعی‌اند —
  و یک مربی هوشمند می‌گوید کجا اشتباه کردی و چرا.
</a>`;
