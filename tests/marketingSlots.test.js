/**
 * برنامه‌ی چنداسلاتی، رد کردنِ غیربن‌بست، و تنوعِ کارت.
 *
 * هر سه از یک شکایتِ واقعی آمدند و هر سه با بیلد و tsc سبز می‌شکنند:
 *
 *   ۱. «۶ پست در روز نمی‌شود» — چون کلیدِ یکتا `[channelId, dayOfWeek]` بود.
 *   ۲. «اگر رد کنم دیگر محتوایی نمی‌آید» — چون برنامه‌ریز `variants[0]` را
 *      نگه می‌داشت و بقیه را دور می‌ریخت.
 *   ۳. «کارت‌ها تکراری‌اند» — چون هر ژانر دقیقاً یک موتیف داشت.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { normalizeTime, parseTimes, planWarnings, MAX_SLOTS_PER_DAY, WEEK_ORDER, DAY_NAMES } from '../server/services/marketing/plan.js';
import { genreTheme, seedOf, pickBySeed, GENRES } from '../server/services/marketing/cardRenderer.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// ══════════════════════════════════════════════
// ۱. اسلات‌های چندتایی
// ══════════════════════════════════════════════

test('ساعت نرمال می‌شود و ورودیِ بد null می‌دهد', () => {
  assert.equal(normalizeTime('9:5'), '09:05');
  assert.equal(normalizeTime('۲۱:۱۵'), '21:15');
  assert.equal(normalizeTime('09:00'), '09:00');
  // ⚠️ null و نه رشته‌ی خالی: «ننوشتی» و «چیزی نوشتی که ساعت نبود» دو خبرند.
  assert.equal(normalizeTime('25:00'), null);
  assert.equal(normalizeTime('09:70'), null);
  assert.equal(normalizeTime('صبح'), null);
  assert.equal(normalizeTime(''), null);
});

test('parseTimes چند ساعت را مرتب و بی‌تکرار می‌دهد', () => {
  assert.deepEqual(parseTimes('9:00 18:30'), ['09:00', '18:30']);
  assert.deepEqual(parseTimes('۹:۰۰، ۲۱:۱۵'), ['09:00', '21:15']);
  assert.deepEqual(parseTimes('18:30, 09:00'), ['09:00', '18:30'], 'مرتب‌شده');
  assert.deepEqual(parseTimes('09:00 09:00'), ['09:00'], 'تکراری یک بار');
  assert.equal(parseTimes('09:00 فردا'), null, 'یک جزء بد یعنی کلِ ورودی بد');
});

test('کلیدِ یکتا ساعت را هم شامل می‌شود', () => {
  /**
   * 🐛 قلبِ مشکلِ «۶ پست در روز». با `@@unique([channelId, dayOfWeek])` هر
   * روز دقیقاً یک ردیف می‌گرفت — نه سخت بود، از نظرِ ساختارِ داده ناممکن.
   */
  const schema = code('prisma/schema.prisma');
  const block = schema.slice(schema.indexOf('model MarketingPlanItem'));
  const body = block.slice(0, block.indexOf('\n}'));

  assert.match(body, /timeOfDay\s+String/, 'اسلات ساعتِ خودش را ندارد');
  assert.match(body, /@@unique\(\[channelId, dayOfWeek, timeOfDay\]\)/);
  assert.doesNotMatch(body, /@@unique\(\[channelId, dayOfWeek\]\)/, 'کلیدِ تک‌روزه برگشته');
});

test('هشدارِ تناقضِ اسلات با سقفِ انتشار', () => {
  // ⚠️ بدونِ این هشدار، ادمین شش اسلات می‌گذارد، شش پیش‌نویس می‌بیند و بعد
  // سه‌تا منتشر می‌شوند — بی‌هیچ توضیحی.
  const four = [{ isActive: true }, { isActive: true }, { isActive: true }, { isActive: true }];
  assert.equal(planWarnings({ 6: four }, { maxPostsPerDay: 3 }).length, 1);
  assert.equal(planWarnings({ 6: four }, { maxPostsPerDay: 4 }).length, 0);
  // اسلاتِ خاموش شمرده نمی‌شود.
  assert.equal(planWarnings({ 6: [...four, { isActive: false }] }, { maxPostsPerDay: 4 }).length, 0);
});

test('هفته کامل است و سقفِ اسلات معنادار', () => {
  assert.equal(WEEK_ORDER.length, 7);
  assert.equal(new Set(WEEK_ORDER).size, 7);
  for (const d of WEEK_ORDER) assert.ok(DAY_NAMES[d], `نامِ روزِ ${d} نیست`);
  assert.ok(MAX_SLOTS_PER_DAY >= 6, 'کاربر ۶ پست در روز خواسته بود');
});

test('برنامه‌ریز به‌ازای هر اسلات کار می‌کند، نه هر کانال', () => {
  const planner = code('server/services/marketing/planner.js');
  // 🐛 شرطِ قبلی `alreadyPlannedToday(item.channelId)` بود — با چند اسلات،
  // اسلاتِ دوم به بعد بی‌صدا رد می‌شدند.
  assert.match(planner, /alreadyPlannedToday\(item\.id\)/);
  assert.match(planner, /planItemId/);
  // ساعت باید از اسلات بیاید، نه از اولین ساعتِ کانال.
  assert.doesNotMatch(planner, /preferredTimes/, 'هنوز ساعت را از کانال می‌گیرد');
});

// ══════════════════════════════════════════════
// ۲. رد کردن بن‌بست نیست
// ══════════════════════════════════════════════

test('برنامه‌ریز همه‌ی نسخه‌ها را نگه می‌دارد', () => {
  const planner = code('server/services/marketing/planner.js');
  // 🐛 `const chosen = variants[0]` یعنی بقیه دور ریخته می‌شدند — با اینکه
  // مدل ساخته بودشان و هزینه‌اش پرداخت شده بود.
  assert.doesNotMatch(planner, /variants\[0\]/, 'باز هم فقط اولی نگه داشته می‌شود');
  assert.match(planner, /generateDrafts/, 'از مسیرِ مشترکِ تولید استفاده نمی‌کند');
});

test('نسخه‌های یک دسته با batchId به هم وصل‌اند', () => {
  const factory = code('server/services/marketing/draftFactory.js');
  assert.match(factory, /batchId/);
  assert.match(factory, /export async function nextFromBatch/);

  const schema = code('prisma/schema.prisma');
  assert.match(schema, /batchId\s+String\?/);
  assert.match(schema, /planItemId\s+String\?/);
});

test('رد کردن گزینه‌ی بعدی را نشان می‌دهد', () => {
  const bot = code('server/services/notify/telegramMarketing.js');
  const reject = bot.slice(bot.indexOf('async function reject('));
  const body = reject.slice(0, reject.indexOf('\n}'));

  assert.match(body, /nextFromBatch/, 'رد کردن هنوز بن‌بست است');
  assert.match(body, /CANCELLED/, 'ردشده باید واقعاً لغو شود');
});

// ══════════════════════════════════════════════
// ۳. تنوعِ کارت
// ══════════════════════════════════════════════

test('هر ژانر چند موتیف دارد', () => {
  for (const [type, g] of Object.entries(GENRES)) {
    assert.ok(Array.isArray(g.motifs), `${type} فهرستِ موتیف ندارد`);
    assert.ok(g.motifs.length >= 2, `${type} فقط ${g.motifs.length} موتیف دارد`);
    assert.equal(new Set(g.motifs).size, g.motifs.length, `${type} موتیفِ تکراری دارد`);
    assert.ok(g.accent, `${type} رنگ ندارد`);
  }
});

test('⚠️ چیدمان قطعی است، نه تصادفی', () => {
  /**
   * کارت از `GET /api/card/:id.png` سرو می‌شود و تلگرام و ادمین جداگانه
   * صدایش می‌زنند. با `Math.random()` تصویری که ادمین تأیید کرده با تصویری
   * که منتشر می‌شود فرق می‌کرد — و هیچ‌کس نمی‌فهمید چرا.
   */
  const renderer = code('server/services/marketing/cardRenderer.js');
  assert.doesNotMatch(renderer, /Math\.random/, 'انتخابِ تصادفی در رندرِ کارت');

  for (const key of ['abc', 'xyz', 'clx0009']) {
    const a = genreTheme('HUGO_TIP', key);
    const b = genreTheme('HUGO_TIP', key);
    assert.deepEqual(a, b, 'همان ورودی خروجیِ متفاوت داد');
  }
});

test('پست‌های پیاپی ظاهرِ متفاوت می‌گیرند', () => {
  // شکایتِ اصلی: «چیدمان و عکس‌گذاری خیلی تکراری است».
  const ids = ['a1', 'b2', 'c3', 'd4', 'e5', 'f6', 'g7', 'h8'];
  for (const type of ['HUGO_TIP', 'MARKET_NEWS', 'EDUCATIONAL']) {
    const combos = new Set(ids.map((id) => {
      const t = genreTheme(type, id);
      return `${t.motif}|${t.bar}`;
    }));
    assert.ok(combos.size >= 4, `${type}: فقط ${combos.size} ظاهرِ متفاوت در ۸ پست`);
  }
});

test('رنگِ ژانر با seed عوض نمی‌شود', () => {
  // ⚠️ رنگ همان چیزی است که ژانر را می‌شناساند. اگر آن هم بچرخد، تنوع به
  // بی‌هویتی تبدیل می‌شود.
  const colors = new Set(['a', 'b', 'c', 'd'].map((k) => genreTheme('RISK_MANAGEMENT', k).accent));
  assert.equal(colors.size, 1);
  assert.equal([...colors][0], GENRES.RISK_MANAGEMENT.accent);
});

test('seed و انتخاب، توابعِ خالصِ سالم‌اند', () => {
  assert.equal(seedOf('abc'), seedOf('abc'));
  assert.notEqual(seedOf('abc'), seedOf('abd'));
  assert.ok(Number.isInteger(seedOf('')) && seedOf('') >= 0, 'ورودیِ خالی هم باید عدد بدهد');
  assert.equal(pickBySeed([], 5), undefined, 'فهرستِ خالی نباید خطا بدهد');
  assert.equal(pickBySeed(['x'], 999), 'x');
});
