/**
 * منبعِ اخبار — پارسِ RSS و سنجشِ ربط.
 *
 * ⚠️ `fetchNews` این‌جا تست نمی‌شود: به اینترنت وصل است و تستی که به ده
 * خبرگزاری وابسته باشد، روزی بی‌دلیل قرمز می‌شود. آنچه محافظت می‌شود همان
 * چیزی است که بی‌صدا خراب می‌شود — و یک بار هم واقعاً خراب شده بود:
 * تطبیقِ زیررشته‌ای در فارسی.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NEWS_SOURCES, parseFeed, relevanceScore, isRelevant, newsBriefing,
} from '../server/services/marketing/newsFeeds.js';

const src = { id: 's', name: 'منبع', lang: 'fa' };

test('ده منبع، با شناسه‌ی یکتا و نیمی خارجی', () => {
  assert.equal(NEWS_SOURCES.length, 10);
  assert.equal(new Set(NEWS_SOURCES.map((s) => s.id)).size, 10);
  assert.equal(NEWS_SOURCES.filter((s) => s.lang === 'en').length, 5);
  for (const s of NEWS_SOURCES) assert.match(s.url, /^https:\/\//);
});

test('RSS معمولی پارس می‌شود', () => {
  const xml = `<rss><channel>
    <item>
      <title>قیمت طلا بالا رفت</title>
      <description>مظنه امروز رشد کرد</description>
      <link>https://example.com/a</link>
      <pubDate>Wed, 26 Aug 2026 09:00:00 GMT</pubDate>
    </item>
  </channel></rss>`;
  const [item] = parseFeed(xml, src);
  assert.equal(item.title, 'قیمت طلا بالا رفت');
  assert.equal(item.link, 'https://example.com/a');
  assert.equal(item.sourceName, 'منبع');
  assert.ok(item.at instanceof Date);
});

test('CDATA و موجودیت‌های HTML باز می‌شوند', () => {
  const xml = `<rss><item>
    <title><![CDATA[طلا &amp; سکه]]></title>
    <description>&lt;p&gt;متن&lt;/p&gt;</description>
  </item></rss>`;
  const [item] = parseFeed(xml, src);
  assert.equal(item.title, 'طلا & سکه');
  assert.equal(item.summary, 'متن');
});

test('Atom هم پارس می‌شود — لینکش در attribute است', () => {
  const xml = `<feed><entry>
    <title>Gold rises</title>
    <link href="https://example.com/b"/>
    <summary>bullion up</summary>
    <published>2026-08-26T09:00:00Z</published>
  </entry></feed>`;
  const [item] = parseFeed(xml, { ...src, lang: 'en' });
  assert.equal(item.link, 'https://example.com/b');
  assert.equal(item.title, 'Gold rises');
});

test('آیتمِ بی‌عنوان دور ریخته می‌شود', () => {
  assert.equal(parseFeed('<rss><item><description>x</description></item></rss>', src).length, 0);
});

test('⚠️ زیررشته در فارسی نباید بگیرد', () => {
  // این سه، خبرهای واقعیِ بی‌ربطی بودند که نسخه‌ی اولِ فیلتر قبولشان کرد:
  // «اطلاعات» شاملِ «طلا»، «انسداد» شاملِ «انس»، «میلیارددلاری» شاملِ «دلار».
  for (const title of [
    'انتشار اطلاعات میزان فقر مردم',
    'ترافیک سنگین در کندوان؛ انسداد مسیر',
    'پروژه‌های میلیارددلاری تصویب شد',
  ]) {
    assert.equal(relevanceScore({ title, summary: '' }), 0, title);
  }
});

test('پسوندِ فارسی و نیم‌فاصله باید بگیرند', () => {
  for (const title of ['قیمت طلای آبشده', 'قیمت سکه‌ها ریخت', 'نرخ دلاری بازار']) {
    assert.ok(isRelevant({ title, summary: '' }), title);
  }
});

test('خبرِ انگلیسیِ مرتبط می‌گیرد', () => {
  assert.ok(isRelevant({ title: 'Gold slips ahead of inflation data', summary: '' }));
  assert.ok(isRelevant({ title: 'Fed holds interest rate steady', summary: '' }));
});

test('تیتر حقِ وتو دارد — کلیدواژه فقط در خلاصه کافی نیست', () => {
  // خلاصه‌ی بعضی خبرگزاری‌ها متنِ کناریِ کلِ سایت را دارد و همه‌چیز در آن هست.
  assert.equal(relevanceScore({ title: 'افتتاح یک پل تازه', summary: 'طلا دلار سکه اونس' }), 0);
});

test('یک کلمه‌ی کلانِ تنها کافی نیست، دوتا هست', () => {
  assert.equal(isRelevant({ title: 'تحریم تازه علیه توکیو', summary: '' }), false);
  assert.equal(isRelevant({ title: 'تصمیم بانک مرکزی درباره نرخ بهره', summary: '' }), true);
});

test('خلاصه‌ی پرامپت، منبع و نیازِ ترجمه را می‌گوید', () => {
  const text = newsBriefing([
    { sourceName: 'تجارت‌نیوز', lang: 'fa', title: 'الف', summary: 'ب', link: 'https://a.io' },
    { sourceName: 'WSJ', lang: 'en', title: 'Gold up', summary: '', link: 'https://b.io' },
  ]);
  assert.ok(text.includes('تجارت‌نیوز'));
  assert.ok(text.includes('https://a.io'));
  // بدونِ این نشانه، مدل تیترِ انگلیسی را عیناً در پستِ فارسی می‌گذاشت.
  assert.ok(text.includes('باید ترجمه شود'));
  assert.ok(!text.split('تجارت‌نیوز')[1].split('WSJ')[0].includes('ترجمه'));
});

test('فهرستِ خالی، خلاصه‌ی خالی می‌دهد', () => {
  assert.equal(newsBriefing([]), '');
});

// ── بخشِ خبریِ پرامپت ──

test('فقط نوعِ خبری، فید را صدا می‌زند', async () => {
  const { needsNews } = await import('../server/services/marketing/contentGenerator.js');
  assert.equal(needsNews('MARKET_NEWS'), true);
  // ⚠️ ده درخواستِ HTTP برای یک «نکته‌ی هوگو» هم کند است هم بی‌فایده.
  for (const t of ['HUGO_TIP', 'QUIZ', 'EDUCATIONAL', 'POLL']) {
    assert.equal(needsNews(t), false, t);
  }
});

test('نبودِ خبر یعنی «خبر ننویس»، نه «خودت بساز»', async () => {
  const { buildNewsSection } = await import('../server/services/marketing/contentGenerator.js');
  const text = buildNewsSection('');
  assert.ok(text.includes('هیچ خبری ننویس'));
  assert.ok(!text.includes('اخبارِ واقعیِ امروز'));
});

test('بخشِ خبری، مدل را به همان فهرست محدود می‌کند', async () => {
  const { buildNewsSection } = await import('../server/services/marketing/contentGenerator.js');
  const text = buildNewsSection('1. [WSJ] عنوان: Gold up');
  assert.ok(text.includes('فقط و فقط از همین فهرست'));
  assert.ok(text.includes('ترجمه'));
  assert.ok(text.includes('Gold up'));
});

test('⚠️ واحدِ هر قیمت صریح نوشته می‌شود', async () => {
  // 🐛 نسخه‌ی اول `oracle.gold.value` را «تومان بر گرم» برچسب زد، در حالی که
  // آن عدد **دلار بر اونس** است (priceService.js خطِ ۲۹). مدل پستی نوشت با
  // «نرخ طلا ۴۶۱۴ تومان» — چهار مرتبه‌ی بزرگی خطا، در یک محصولِ مالی.
  const { marketPromptSection } = await import('../server/services/marketing/marketSnapshot.js');

  assert.equal(marketPromptSection(null), '');
  assert.equal(marketPromptSection({}), '');

  const text = marketPromptSection({
    gram: 9_150_000, mazne: 42_000_000, usdIrt: 198_000, spotUsd: 4619.56,
  });
  assert.match(text, /9,150,000 تومان بر هر گرم/);
  assert.match(text, /4,620 دلار/);
  // نشانه‌ی صریح، تنها چیزی است که مدل را از جابه‌جا کردنِ واحدها بازمی‌دارد.
  assert.ok(text.includes('دلار بر اونس، نه تومان'));
  assert.ok(text.includes('واحدها را جابه‌جا نکن'));
});

test('قیمتِ بذر (seed) به مدل داده نمی‌شود', async () => {
  const { marketPromptSection } = await import('../server/services/marketing/marketSnapshot.js');
  // فقط تومانِ واقعی — بدونِ اونس، چون منبعش هنوز upstream نشده.
  const text = marketPromptSection({ gram: 9_150_000, spotUsd: null });
  assert.ok(text.includes('9,150,000'));
  assert.ok(!text.includes('اونسِ جهانی'));
});

// ── تفکیکِ کپشن و متنِ تصویر ──

test('⚠️ کپشن فقط hook است، نه تیتر و متن', async () => {
  const { buildTelegramMessage } = await import('../server/services/marketing/telegramFormat.js');
  const text = buildTelegramMessage({
    title: 'تیترِ داخلی',
    hook: 'یک جمله‌ی کوتاه 🎯',
    body: 'متنِ اصلی که باید روی تصویر برود.',
  });
  assert.ok(text.includes('یک جمله‌ی کوتاه'));
  // ⚠️ تکرارِ متن در کپشن، پست را به همان دیوارِ متنی برمی‌گرداند که این
  // تفکیک برای رفعش آمد.
  assert.ok(!text.includes('متنِ اصلی'));
  assert.ok(!text.includes('تیترِ داخلی'));
});

test('محتوای بدونِ hook بی‌کپشن منتشر نمی‌شود', async () => {
  const { buildTelegramMessage } = await import('../server/services/marketing/telegramFormat.js');
  // محتوای قدیمی و هر پستی که ادمین دستی نوشته hook ندارد.
  const text = buildTelegramMessage({ title: 'تیتر', body: 'متن' });
  assert.ok(text.includes('تیتر') && text.includes('متن'));
});

test('امضا همیشه آخرین چیز است، حتی وقتی متن بریده می‌شود', async () => {
  const { withFooter } = await import('../server/services/marketing/telegramPublisher.js');
  const settings = { footerEnabled: true, footerText: '🌐 goldemy.org' };

  const short = withFooter('سلام', settings, 1024);
  assert.ok(short.endsWith('🌐 goldemy.org'));

  // ⚠️ اگر امضا پیش از برش اضافه شود، بلندترین پست‌ها — همان‌هایی که بیشتر
  // دیده می‌شوند — بی‌امضا منتشر می‌شوند.
  const long = withFooter('ب'.repeat(1000), settings, 200);
  assert.ok(long.endsWith('🌐 goldemy.org'), 'امضا نباید قربانیِ برش شود');
  assert.ok(long.length <= 200, `${long.length} نویسه`);
});

test('امضای خاموش یا خالی چیزی اضافه نمی‌کند', async () => {
  const { withFooter } = await import('../server/services/marketing/telegramPublisher.js');
  assert.equal(withFooter('متن', null, 1024), 'متن');
  assert.equal(withFooter('متن', { footerEnabled: false, footerText: 'x' }, 1024), 'متن');
  assert.equal(withFooter('متن', { footerEnabled: true, footerText: '' }, 1024), 'متن');
});
