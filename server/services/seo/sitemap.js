/**
 * Goldemy — sitemap، حالا زنده
 *
 * ⚠️ **چرا از فایلِ ایستا درآمد.** تا گام ۴ همه‌ی صفحه‌های عمومی در کد بودند،
 * پس `scripts/seo/build-sitemap.mjs` می‌توانست هنگام build فهرست را از `PAGES`
 * بسازد. با عمومی شدنِ درس‌های آکادمی این دیگر درست نیست: درس‌ها در دیتابیس‌اند
 * و ادمین از پنل منتشر و پنهانشان می‌کند. یک فایلِ ایستا یعنی درسی که امروز
 * منتشر شده تا دیپلوی بعدی در sitemap نیست، و درسی که پنهان شده تا دیپلوی
 * بعدی هست — و گوگل به آدرسی می‌رود که ۴۰۴ می‌دهد.
 *
 * ⚠️ اگر خواندنِ دیتابیس شکست خورد، sitemap **خالی برنمی‌گردد**؛ همان صفحه‌های
 * ایستا را می‌دهد. sitemapِ خالی به گوگل می‌گوید «هیچ صفحه‌ای ندارم» و آن پیام
 * بدتر از یک sitemapِ ناقص است.
 */

import { PAGES } from '../seo.js';
import { SITE_URL } from './site.js';
import { COURSE_PATH, courseSeoUrls } from './coursePages.js';

/** هرچه زودتر عوض می‌شود، بیشتر سر زده می‌شود. */
const FREQ = {
  '/': ['daily', '1.0'],
  '/gold-price': ['hourly', '0.9'],
  '/gold-trading-decision-arena': ['weekly', '0.9'],
  '/trade-dna-test': ['weekly', '0.9'],
  '/learn': ['weekly', '0.8'],
  [COURSE_PATH]: ['weekly', '0.8'],
};
const DEFAULT_FREQ = ['monthly', '0.7'];

const escapeXml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/**
 * ⚠️ منبعِ حقیقتِ بخشِ ایستا همچنان `PAGES` است، نه یک فهرستِ دوم: هر مسیری که
 * `indexable` باشد این‌جا می‌آید، پس اگر روزی صفحه‌ای noindex شد خودبه‌خود از
 * sitemap هم بیرون می‌رود.
 */
function staticPaths() {
  return Object.entries(PAGES).filter(([, page]) => page.indexable).map(([path]) => path);
}

export async function sitemapPaths() {
  const paths = staticPaths();

  try {
    paths.push(...(await courseSeoUrls()));
  } catch (err) {
    console.error('sitemap: خواندنِ دوره‌ها شکست خورد', err);
  }

  // یکتا، با حفظِ ترتیب — تا اگر روزی مسیری هم در PAGES و هم در دوره‌ها بود،
  // دو بار در فایل نیاید.
  return [...new Set(paths)];
}

export async function renderSitemap() {
  const paths = await sitemapPaths();

  const urls = paths.map((path) => {
    const [changefreq, priority] = FREQ[path] || DEFAULT_FREQ;
    return `  <url>
    <loc>${escapeXml(`${SITE_URL}${path === '/' ? '/' : path}`)}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}
