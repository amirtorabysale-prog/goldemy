/**
 * صفحه‌ی عمومیِ قیمت طلا — بزرگ‌ترین صفحه‌ی سئوی گلدمی.
 *
 * ⚠️ چیزی که این‌جا محافظت می‌شود، همان چیزهایی است که یک صفحه‌ی سئو را بی‌صدا
 * بی‌ارزش می‌کنند: عدد که فقط بعد از جاوااسکریپت بیاید، ادعای غلط در داده‌ی
 * ساختاریافته، و — بدتر از همه — انتشارِ قیمتِ بذر به‌عنوان قیمتِ بازار.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GOLD_PRICE_PATH, GOLD_PRICE_META, renderGoldPricePage,
} from '../server/services/seo/goldPricePage.js';
import { PAGES } from '../server/services/seo.js';
import { sitemapPaths } from '../server/services/seo/sitemap.js';

test('مسیر در جدولِ سئو ثبت شده و ایندکس‌پذیر است', () => {
  // ⚠️ بدونِ این ردیف، catch-all برای این آدرس ۴۰۴ می‌دهد.
  const page = PAGES[GOLD_PRICE_PATH];
  assert.ok(page, `${GOLD_PRICE_PATH} در PAGES نیست`);
  assert.equal(page.indexable, true);
});

test('در sitemap هست و robots نبسته‌اش', async () => {
  // ⚠️ sitemap دیگر فایل نیست، از سرور ساخته می‌شود — چون آدرسِ درس‌ها از
  // دیتابیس می‌آید. بخشِ ایستایش (همین مسیر) بدونِ دیتابیس هم باید بیاید.
  const paths = await sitemapPaths();
  assert.ok(paths.includes(GOLD_PRICE_PATH), 'در sitemap نیست');

  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.ok(!robots.includes(`Disallow: ${GOLD_PRICE_PATH}`), 'robots بسته‌اش');
});

test('⚠️ صفحه بدونِ جاوااسکریپت کامل است', async () => {
  const html = await renderGoldPricePage();
  // خزنده باید همه‌چیز را در همان پاسخِ اول ببیند. یک <script> از نوعِ
  // اجرایی یعنی محتوا وابسته به رندرِ کلاینت است.
  const scripts = [...html.matchAll(/<script([^>]*)>/g)].map((m) => m[1]);
  for (const attrs of scripts) {
    assert.ok(attrs.includes('application/ld+json'), `اسکریپتِ اجرایی: ${attrs}`);
  }
});

test('متادیتای یکتا و canonical دارد', async () => {
  const html = await renderGoldPricePage();
  assert.ok(html.includes(`<title>${GOLD_PRICE_META.title}</title>`));
  assert.ok(html.includes(`rel="canonical" href="https://goldemy.org${GOLD_PRICE_PATH}"`));
  assert.ok(html.includes('lang="fa"') && html.includes('dir="rtl"'));
  // noindex نباید بخورد — این صفحه *باید* ایندکس شود.
  assert.ok(!html.includes('noindex'));
});

test('داده‌ی ساختاریافته چیزی را ادعا نمی‌کند که نیست', async () => {
  const html = await renderGoldPricePage();
  const json = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const types = json['@graph'].map((x) => x['@type']);

  assert.ok(types.includes('FAQPage'));
  // ⚠️ گلدمی طلا نمی‌فروشد. نشان دادنِ قیمت به‌عنوان Offer هم غلط است هم
  // می‌تواند جریمه‌ی گوگل بیاورد.
  assert.ok(!types.includes('Product'), 'Product/Offer ادعای فروش است');
  assert.ok(!JSON.stringify(json).includes('"Offer"'));
});

test('هر پرسشِ داده‌ی ساختاریافته روی خودِ صفحه هم دیده می‌شود', async () => {
  // داده‌ی ساختاریافته‌ای که در متنِ صفحه نباشد، نقضِ راهنمای گوگل است.
  const html = await renderGoldPricePage();
  const json = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const faq = json['@graph'].find((x) => x['@type'] === 'FAQPage');

  for (const item of faq.mainEntity) {
    assert.ok(html.includes(`<h3>${item.name}</h3>`), `پرسشِ «${item.name}» روی صفحه نیست`);
  }
});

test('⚠️ قیمتِ بذر هرگز منتشر نمی‌شود', async () => {
  // 🐛 `_mazne` مقدارِ اولیه‌اش از SEED_GOLD × SEED_USD ساخته می‌شود، پس همیشه
  // عددی دارد. نسخه‌ی اول همان را برمی‌داشت — یعنی صفحه‌ی عمومی می‌توانست
  // قیمتِ ساختگیِ کد را به‌عنوان قیمتِ بازار به گوگل و کاربر بدهد.
  const { marketSnapshot } = await import('../server/services/marketing/marketSnapshot.js');
  const { PriceService } = await import('../server/services/priceService.js');

  // در تست هیچ منبعِ بالادستی وصل نیست، پس قیمت باید «نداریم» باشد.
  assert.equal(PriceService.isReal(), false, 'پیش‌فرضِ تست باید بذر باشد');
  const snap = marketSnapshot();
  assert.equal(snap.mazne, null);
  assert.equal(snap.gram, null);

  const html = await renderGoldPricePage();
  assert.ok(html.includes('در دسترس نیست'), 'باید صریح بگوید قیمت نداریم');
  assert.ok(!/class="num">[\d,]+</.test(html), 'هیچ عددی نباید نشان داده شود');
});

test('سلبِ مسئولیت دارد', async () => {
  const html = await renderGoldPricePage();
  // یک صفحه‌ی قیمتِ مالی بدونِ این جمله، به‌راحتی «توصیه» خوانده می‌شود.
  assert.ok(html.includes('توصیه‌ی خرید یا فروش'));
  assert.ok(html.includes('نمی‌فروشد'));
});

test('رنگ‌های صفحه با سیستم طراحی یکی‌اند', () => {
  // ⚠️ خودِ *ثابت‌ها* سنجیده می‌شوند، نه خروجیِ رندر: سبز و قرمز فقط وقتی در
  // HTML ظاهر می‌شوند که نمودار یا درصدِ تغییر وجود داشته باشد، و در تست
  // تاریخچه‌ای نیست. سنجیدنِ خروجی یعنی این دو رنگ هیچ‌وقت محافظ ندارند.
  const src = readFileSync(
    new URL('../server/services/seo/pageShell.js', import.meta.url), 'utf8',
  ).toLowerCase();
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8').toLowerCase();

  for (const name of ['surface', 'brand', 'ink', 'muted', 'up', 'down']) {
    const hex = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`))[1];
    assert.ok(src.includes(hex), `--color-${name} (${hex}) در صفحه نیست`);
  }
});

test('هیچ رقم فارسی در اعداد نیست', async () => {
  const html = await renderGoldPricePage();
  // متنِ توضیحی می‌تواند «۱۷ عیار» داشته باشد، ولی هیچ *عددِ داده‌ای* نه.
  const values = [...html.matchAll(/class="num">(.*?)</g)].map((m) => m[1]);
  for (const v of values) assert.ok(!/[۰-۹]/.test(v), v);
});
