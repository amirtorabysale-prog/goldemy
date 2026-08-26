/**
 * ساختِ sitemap از روی جدولِ سئو.
 *
 *   node scripts/seo/build-sitemap.mjs
 *
 * ⚠️ چرا اسکریپت و نه فایلِ دستی: با شش مقاله، نگه داشتنِ دستیِ sitemap یعنی
 * روزی یکی مقاله‌ای اضافه می‌کند و اضافه کردنش به این فایل یادش می‌رود. آن‌وقت
 * صفحه‌ای که ساخته شده هفته‌ها کشف نمی‌شود، بدونِ هیچ نشانه‌ای.
 *
 * ⚠️ منبعِ حقیقت `PAGES` است، نه یک فهرستِ دوم. هر مسیری که `indexable` باشد
 * این‌جا می‌آید — پس اگر روزی صفحه‌ای noindex شد، خودبه‌خود از sitemap هم
 * بیرون می‌رود.
 */

import { writeFileSync } from 'node:fs';
import { PAGES, SITE_URL } from '../../server/services/seo.js';

/** هرچه زودتر عوض می‌شود، بیشتر سر زده می‌شود. */
const FREQ = {
  '/': ['daily', '1.0'],
  '/gold-price': ['hourly', '0.9'],
  '/learn': ['weekly', '0.8'],
};
const DEFAULT_FREQ = ['monthly', '0.7'];

const urls = Object.entries(PAGES)
  .filter(([, page]) => page.indexable)
  .map(([path]) => {
    const [changefreq, priority] = FREQ[path] || DEFAULT_FREQ;
    return { loc: `${SITE_URL}${path === '/' ? '/' : path}`, changefreq, priority };
  });

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!--
  ⚠️ ساخته‌شده از scripts/seo/build-sitemap.mjs — دستی ویرایشش نکن.
  منبعِ حقیقت PAGES در server/services/seo.js است.
-->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;

writeFileSync('public/sitemap.xml', xml);
console.log(`✅ sitemap با ${urls.length} آدرس ساخته شد.`);
for (const u of urls) console.log('  ', u.loc);
