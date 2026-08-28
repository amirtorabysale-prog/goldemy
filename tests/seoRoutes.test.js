/**
 * جدولِ مسیرهای سئو باید با مسیریابِ فرانت‌اند یکی بماند.
 *
 * ⚠️ اگر مسیری در src/router.ts اضافه شود و در server/services/seo.js نه،
 * سرور برایش ۴۰۴ می‌دهد و آن بخش عملاً از دسترس خارج می‌شود — بدون هیچ خطای
 * کامپایلی. همان الگوی tests/chartTokens.test.js: دو فایل که ناچار جدا
 * نوشته می‌شوند، با یک تست به هم بسته می‌شوند.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARTICLES, LEARN_PATH, articlePath } from '../server/services/seo/articles.js';
import { PAGES, applySeo, normalizePath, pageFor } from '../server/services/seo.js';

function routerPaths() {
  const src = readFileSync(new URL('../src/router.ts', import.meta.url), 'utf8');
  const block = src.match(/export const ROUTES = \{([\s\S]*?)\} as const;/);
  assert.ok(block, 'بلوکِ ROUTES در src/router.ts پیدا نشد');
  return [...block[1].matchAll(/:\s*'([^']+)'/g)].map((m) => m[1]);
}

test('هر مسیرِ مسیریاب در جدولِ سئو هست', () => {
  const missing = routerPaths().filter((p) => !(p in PAGES));
  assert.deepEqual(missing, [], `این مسیرها در seo.js نیستند و ۴۰۴ می‌گیرند: ${missing.join(', ')}`);
});

/**
 * مسیرهایی که سرور خودش رندر می‌کند و اصلاً از SPA رد نمی‌شوند.
 *
 * ⚠️ این‌ها عمداً در `router.ts` نیستند — کلاینت هرگز رندرشان نمی‌کند. ولی
 * باید در `PAGES` باشند، وگرنه catch-all برایشان ۴۰۴ می‌دهد.
 */
const SERVER_RENDERED = new Set([
  '/gold-price',
  LEARN_PATH,
  ...ARTICLES.map((a) => articlePath(a.slug)),
]);

test('جدولِ سئو مسیرِ اضافه‌ی ناموجود ندارد', () => {
  const known = new Set(routerPaths());
  const extra = Object.keys(PAGES).filter((p) => !known.has(p) && !SERVER_RENDERED.has(p));
  assert.deepEqual(extra, [], `این مسیرها در router.ts نیستند: ${extra.join(', ')}`);
});

test('هر صفحه عنوان و توضیحِ یکتا دارد', () => {
  const titles = Object.values(PAGES).map((p) => p.title);
  assert.equal(new Set(titles).size, titles.length, 'دو صفحه عنوانِ یکسان دارند');
  for (const [path, page] of Object.entries(PAGES)) {
    assert.ok(page.title?.length > 5, `عنوانِ ${path} کوتاه است`);
    assert.ok(page.description?.length > 20, `توضیحِ ${path} کوتاه است`);
  }
});

test('فقط مسیرهایی ایندکس‌شدنی‌اند که برای کاربرِ واردنشده محتوای یکتا دارند', () => {
  // ⚠️ هر مسیرِ تازه‌ای که این‌جا اضافه شود، باید *واقعاً* بدونِ ورود محتوای
  // یکتا نشان بدهد. بقیه‌ی مسیرها برای خزنده عیناً صفحه‌ی فرود رندر می‌شوند و
  // ایندکس شدنشان یعنی چند نسخه‌ی تکراری از صفحه‌ی اصلی.
  const indexable = Object.entries(PAGES).filter(([, p]) => p.indexable).map(([path]) => path);
  assert.deepEqual(
    indexable.sort(),
    [
      '/',
      '/gold-price',
      '/gold-trading-decision-arena',
      '/trade-dna-test',
      LEARN_PATH,
      ...ARTICLES.map((a) => articlePath(a.slug)),
    ].sort(),
  );
});

test('دو لندینگ تعاملی پیش از اجرای جاوااسکریپت محتوای یکتا و داده ساختاریافته دارند', () => {
  const arena = applySeo(HTML, '/gold-trading-decision-arena');
  const dna = applySeo(HTML, '/trade-dna-test');

  assert.match(arena, /<h1>تمرین ترید طلا در میدان تصمیم<\/h1>/);
  assert.match(arena, /PAXG-USD در Coinbase/);
  assert.match(arena, /۸ مهر ۱۴۰۴/);
  assert.match(arena, /\/assets\/hugo\/focused-attentive\.png/);
  assert.match(arena, /"@type":"LearningResource"/);
  assert.match(dna, /<h1>تست رایگان Trade DNA معامله‌گر<\/h1>/);
  assert.match(dna, /\/assets\/hugo\/suspicious-skeptical\.png/);
  assert.match(dna, /"@type":"WebApplication"/);
  assert.doesNotMatch(arena, /noindex/);
  assert.doesNotMatch(dna, /noindex/);
});

test('اسلشِ آخر و کوئری، مسیر را عوض نمی‌کنند', () => {
  assert.equal(normalizePath('/terminal/'), '/terminal');
  assert.equal(normalizePath('/terminal?x=1'), '/terminal');
  assert.equal(normalizePath(''), '/');
  assert.equal(normalizePath('/'), '/');
});

const HTML = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('صفحه‌ی پشتِ ورود noindex می‌گیرد و صفحه‌ی اصلی نه', () => {
  assert.match(applySeo(HTML, '/terminal'), /<meta name="robots" content="noindex,follow"/);
  assert.doesNotMatch(applySeo(HTML, '/'), /noindex/);
});

test('canonical و og:url مسیرِ همان صفحه را می‌گویند', () => {
  const out = applySeo(HTML, '/pricing');
  assert.match(out, /<link rel="canonical" href="https:\/\/goldemy\.org\/pricing"/);
  assert.match(out, /<meta property="og:url" content="https:\/\/goldemy\.org\/pricing"/);
});

test('عنوان و توضیح واقعاً جایگزین می‌شوند', () => {
  const out = applySeo(HTML, '/arena');
  assert.match(out, /<title>میدان تصمیم \| گلدِمی<\/title>/);
  assert.match(out, /<meta name="description" content="تمرین تصمیم‌گیری/);
  // عنوانِ پیش‌فرض نباید جا مانده باشد
  assert.equal(out.match(/<title>/g).length, 1);
});

test('مسیرِ ناشناخته نه شناخته می‌شود نه ایندکس', () => {
  assert.equal(pageFor('/chizi-ke-nist'), null);
  assert.match(applySeo(HTML, '/chizi-ke-nist'), /noindex,follow/);
});
