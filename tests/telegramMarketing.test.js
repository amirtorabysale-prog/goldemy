/**
 * گردشِ کارِ مارکتینگ در بات — بخش‌های خالص.
 *
 * ⚠️ آنچه اینجا محافظت می‌شود، همان چیزی است که در تلگرام بی‌صدا می‌شکند:
 * سقفِ ۶۴ بایتیِ callback_data، و بازخوانیِ شناسه از پیامی که ادمین به آن
 * reply زده — چون *تمامِ* حالتِ ویرایش در همان متن زندگی می‌کند و اگر خوانده
 * نشود، ویرایش بی‌سر و صدا نادیده گرفته می‌شود.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MK, BOT_TYPES, contentCard, typePicker, parseWhen,
  contentIdFromReply, isEditPrompt, isWhenPrompt,
} from '../server/services/notify/telegramMarketing.js';
import { CONTENT_TYPE_IDS } from '../server/services/marketing/contentTypes.js';

const CUID = 'clz9k2h4x0000abcdefghijkl';

const draft = {
  id: CUID,
  title: 'دلار عقب نشست',
  body: 'متنِ پست.',
  type: 'MARKET_NEWS',
  status: 'DRAFT',
  qualityScore: 82,
  qualityIssues: [],
  channel: { name: 'کانال اصلی', slug: 'main' },
};

const allButtons = (card) => card.buttons.flat();

test('⚠️ هیچ callback_data از سقفِ ۶۴ بایتِ تلگرام رد نمی‌شود', () => {
  const cards = [contentCard(draft), typePicker(CUID)];
  for (const card of cards) {
    for (const b of allButtons(card)) {
      assert.ok(
        Buffer.byteLength(b.callbackData) <= 64,
        `${b.callbackData} — ${Buffer.byteLength(b.callbackData)} بایت`,
      );
    }
  }
});

test('همه‌ی نوع‌های باتِ تولید، نوعِ معتبرِ محصول‌اند', () => {
  for (const t of BOT_TYPES) assert.ok(CONTENT_TYPE_IDS.includes(t), t);
});

test('کارتِ پیش‌نویس هر شش اقدام را دارد', () => {
  const data = allButtons(contentCard(draft)).map((b) => b.callbackData);
  for (const prefix of [MK.approve, MK.now, MK.edit, MK.when, MK.reject]) {
    assert.ok(data.some((d) => d.startsWith(prefix)), prefix);
  }
  assert.ok(data.some((d) => d.startsWith('mkt:i:')), 'دکمه‌ی اینستاگرام');
});

test('محتوای منتشرشده دیگر دکمه‌ی اقدام ندارد', () => {
  // ⚠️ وگرنه فشردنِ دکمه‌ی یک پستِ قدیمی، دوباره منتشرش می‌کند.
  for (const status of ['PUBLISHED', 'PUBLISHING', 'CANCELLED']) {
    assert.equal(contentCard({ ...draft, status }).buttons.length, 0, status);
  }
});

test('ایرادهای کیفیت بالای متن دیده می‌شوند', () => {
  const card = contentCard({
    ...draft, qualityScore: 40,
    qualityIssues: [{ message: 'وعده‌ی سود' }, { message: 'CTA ندارد' }],
  });
  const issuesAt = card.text.indexOf('وعده‌ی سود');
  const bodyAt = card.text.indexOf('متنِ پست');
  assert.ok(issuesAt > -1 && issuesAt < bodyAt, 'ایرادها باید پیش از متن بیایند');
});

test('متنِ کاربر و مدل در کارت escape می‌شود', () => {
  const card = contentCard({ ...draft, title: '<b>هک</b>', body: 'a & b' });
  assert.ok(card.text.includes('&lt;b&gt;'));
  assert.ok(!card.text.includes('<b>هک'));
});

// ── بازخوانیِ شناسه از reply ──

test('⚠️ شناسه از پیامی که به آن reply شده بازخوانده می‌شود', () => {
  const card = contentCard(draft);
  assert.equal(contentIdFromReply(card.text.replace(/<[^>]+>/g, '')), CUID);
});

test('پیامی بدونِ شناسه، null می‌دهد', () => {
  assert.equal(contentIdFromReply('یک پیامِ معمولی'), null);
  assert.equal(contentIdFromReply(''), null);
  assert.equal(contentIdFromReply(null), null);
});

test('دو نوعِ درخواستِ پاسخ از هم تفکیک می‌شوند', () => {
  const edit = `✏️ متنِ تازه را در پاسخِ همین پیام بفرست.\nشناسه: ${CUID}`;
  const when = `🕐 زمان را در پاسخِ همین پیام بفرست.\nشناسه: ${CUID}`;
  assert.ok(isEditPrompt(edit) && !isWhenPrompt(edit));
  assert.ok(isWhenPrompt(when) && !isEditPrompt(when));
});

// ── زمان ──

test('ساعتِ تنها یعنی نزدیک‌ترین باری که به آن می‌رسیم', () => {
  const when = parseWhen('20:30');
  assert.ok(when instanceof Date);
  assert.ok(when.getTime() > Date.now(), 'زمانِ گذشته بی‌معناست');
});

test('ارقام فارسی در زمان هم پذیرفته می‌شوند', () => {
  assert.ok(parseWhen('۲۰:۳۰') instanceof Date);
});

test('+N یعنی N دقیقه‌ی دیگر', () => {
  const when = parseWhen('+45');
  const delta = (when.getTime() - Date.now()) / 60_000;
  assert.ok(delta > 44 && delta < 46, `${delta} دقیقه`);
});

test('زمانِ نامعتبر رد می‌شود، نه اینکه تاریخِ عجیب بسازد', () => {
  for (const bad of ['فردا', '99:99', '25:00', '20:99', '', 'abc', '2030']) {
    assert.equal(parseWhen(bad), null, bad);
  }
});

// ── پیش‌نمایشِ عکس ──

test('کارت آدرسِ همان تصویری را دارد که منتشر می‌شود', async () => {
  process.env.PUBLIC_URL = 'https://goldemy.org';
  const { contentCard: card } = await import(
    `../server/services/notify/telegramMarketing.js?p=${Date.now()}`
  );
  const out = card(draft);
  assert.ok(out.photoUrl?.includes(CUID), 'پیش‌نمایش باید کارتِ همین محتوا باشد');
  assert.ok(out.photoUrl.startsWith('https://'), 'تلگرام آدرسِ نسبی را نمی‌فهمد');
});

test('⚠️ کپشن زیرِ سقفِ ۱۰۲۴ می‌ماند و شناسه را از دست نمی‌دهد', () => {
  // 🐛 برشِ کپشن یک بار خطِ شناسه را — که آخرِ متن است — می‌خورد. و چون کلِ
  // ویرایش و زمان‌بندی شناسه را از همان متن بازمی‌خوانند، دکمه‌هایشان بی‌صدا
  // از کار می‌افتادند. حالا شناسه بعد از برش اضافه می‌شود.
  const card = contentCard({
    ...draft,
    title: 'ت'.repeat(200),
    body: 'ب'.repeat(4000),
    qualityIssues: [{ message: 'ا'.repeat(300) }],
  });
  assert.ok(card.text.length <= 1024, `${card.text.length} نویسه`);
  assert.equal(contentIdFromReply(card.text.replace(/<[^>]+>/g, '')), CUID);
});

// ── بازبینیِ پنل: هیچ دکمه‌ای نباید بی‌جواب بماند ──

/** همه‌ی callbackData هایی که هر نمای بدونِ I/O می‌سازد. */
function staticButtons() {
  return [
    ...contentCard(draft).buttons.flat(),
    ...typePicker(CUID).buttons.flat(),
  ].map((b) => b.callbackData);
}

test('⚠️ هر دکمه‌ی mk: پیشوندِ شناخته‌شده دارد', async () => {
  const { MK: keys } = await import('../server/services/notify/telegramMarketing.js');
  const known = Object.values(keys);

  for (const data of staticButtons()) {
    if (!data.startsWith('mk:')) continue; // اینستاگرام پیشوندِ خودش را دارد
    const matched = known.some((k) => (k.endsWith(':') ? data.startsWith(k) : data === k));
    assert.ok(matched, `دکمه‌ی بی‌صاحب: ${data}`);
  }
});

test('کلیدهای MK با هم تداخل ندارند', async () => {
  const { MK: keys } = await import('../server/services/notify/telegramMarketing.js');
  const values = Object.values(keys);
  assert.equal(new Set(values).size, values.length, 'کلیدِ تکراری');

  // ⚠️ *هیچ* کلیدی نباید پیشوندِ کلیدِ دیگری باشد. `mk:tp` و `mk:tpa` تا وقتی
  // با === مقایسه می‌شدند سالم بودند، ولی اولین کسی که به startsWith عوضشان
  // کند، یکی را داخلِ دیگری می‌بلعد — بی‌هیچ خطایی. این تست آن حالت را از
  // ریشه ممنوع می‌کند.
  for (const a of values) {
    for (const b of values) {
      if (a === b) continue;
      assert.ok(!b.startsWith(a), `${b} زیرِ ${a} گم می‌شود`);
    }
  }
});

test('فازِ شروع: معرفی محصول و اخبار اولِ فهرستِ تولیدند', () => {
  // ⚠️ گلدمی تازه شروع کرده. یک کانالِ نو اول باید بگوید چیست.
  assert.equal(BOT_TYPES[0], 'PRODUCT_FEATURE');
  assert.equal(BOT_TYPES[1], 'MARKET_NEWS');
});

test('انتخابگرِ نوع، راهِ برگشت دارد', () => {
  const back = typePicker(CUID).buttons.flat().map((b) => b.callbackData);
  assert.ok(back.includes(MK.menu), 'بدونِ «برگرد»، کاربر در انتخابگر گیر می‌کند');
});

// ── کیبوردِ دائمی ──

test('⚠️ هر دکمه‌ی کیبورد به یک اقدامِ واقعی نگاشت می‌شود', async () => {
  const { KEYBOARD, keyboardAction, MK: keys } = await import(
    '../server/services/notify/telegramMarketing.js'
  );
  const known = Object.values(keys);

  for (const label of KEYBOARD.flat()) {
    const action = keyboardAction(label);
    assert.ok(action, `دکمه‌ی «${label}» هیچ اقدامی ندارد`);
    assert.ok(known.includes(action), `اقدامِ ناشناخته برای «${label}»: ${action}`);
  }
});

test('متنِ معمولی، اقدامِ کیبورد حساب نمی‌شود', async () => {
  const { keyboardAction } = await import('../server/services/notify/telegramMarketing.js');
  assert.equal(keyboardAction('سلام'), null);
  assert.equal(keyboardAction(''), null);
  assert.equal(keyboardAction(null), null);
});

test('/start کیبورد می‌دهد، نه دکمه‌ی شیشه‌ای', async () => {
  const { startPanel } = await import('../server/services/notify/telegramMarketing.js');
  const out = startPanel();
  // ⚠️ تلگرام فقط یک reply_markup می‌پذیرد؛ اگر هر دو داده شود کیبورد نمی‌نشیند.
  assert.ok(Array.isArray(out.keyboard) && out.keyboard.length);
  assert.ok(!out.buttons, 'دکمه‌ی شیشه‌ای، کیبورد را می‌بلعد');
});

test('🐛 هر چیزی که runCommand صدا می‌زند واقعاً import شده', async () => {
  // 🐛 `contentCard` در `/pending` استفاده می‌شد ولی import نشده بود؛ دستور با
  // ReferenceError می‌افتاد و کاربر *هیچ‌چیز* نمی‌دید. لودِ ماژول این را
  // نمی‌گیرد چون خطا فقط در زمانِ اجرای همان شاخه رخ می‌دهد.
  const src = readFileSync(
    new URL('../server/services/notify/telegramCommands.js', import.meta.url), 'utf8',
  );
  const imported = new Set(
    [...src.matchAll(/import\s*\{([^}]+)\}/g)]
      .flatMap((m) => m[1].split(',').map((s) => s.trim().split(' as ').pop())),
  );

  for (const name of ['contentCard', 'marketingMenu', 'startPanel', 'formatPending', 'escapeHtml']) {
    const used = src.includes(`${name}(`);
    const declared = imported.has(name) || src.includes(`function ${name}(`);
    if (used) assert.ok(declared, `${name} استفاده شده ولی import/تعریف نشده`);
  }
});
