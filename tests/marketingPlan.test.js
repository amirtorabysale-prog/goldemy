/**
 * برنامه‌ی هفتگی، نشانی‌های رسمی، و ترجمه‌ی حادثه به زبانِ آدمیزاد.
 *
 * ⚠️ هیچ‌کدام از این تست‌ها به دیتابیس دست نمی‌زنند — فقط توابعِ خالص.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseTimes, DAY_NAMES, WEEK_ORDER } from '../server/services/marketing/plan.js';
import { plainIncident } from '../server/services/incidentPlain.js';
import {
  TELEGRAM_CHANNEL, TELEGRAM_CHANNEL_URL, SITE_LABEL, DEFAULT_FOOTER,
} from '../server/services/marketing/brand.js';

// ── ساعتِ انتشار ──

test('ساعت را با هر جداکننده‌ای می‌خواند و لاتین می‌کند', () => {
  assert.deepEqual(parseTimes('09:00'), ['09:00']);
  assert.deepEqual(parseTimes('9:00 18:30'), ['09:00', '18:30']);
  assert.deepEqual(parseTimes('۹:۰۰، ۲۱:۱۵'), ['09:00', '21:15']);
  assert.deepEqual(parseTimes('09:00, 09:00'), ['09:00'], 'تکراری یک بار');
});

test('⚠️ ورودیِ نامعتبر null می‌دهد، نه فهرستِ خالی', () => {
  // فهرستِ خالی یعنی «ساعتی نگذاشت» و بی‌صدا روی پیش‌فرض می‌نشست؛ null یعنی
  // «چیزی نوشت که ساعت نبود» و باید به خودش گفته شود.
  assert.equal(parseTimes(''), null);
  assert.equal(parseTimes('صبح'), null);
  assert.equal(parseTimes('25:00'), null);
  assert.equal(parseTimes('09:70'), null);
  assert.equal(parseTimes('09:00 فردا'), null);
});

test('هفته از شنبه شروع می‌شود و هر هفت روز نام دارد', () => {
  assert.equal(WEEK_ORDER.length, 7);
  assert.equal(DAY_NAMES[WEEK_ORDER[0]], 'شنبه');
  // ⚠️ مقدارها همان Date#getDay است، نه شماره‌ی هفته‌ی ایرانی — ترتیبِ
  // نمایشی نباید به دیتابیس نشت کند.
  assert.deepEqual([...WEEK_ORDER].sort(), [0, 1, 2, 3, 4, 5, 6]);
  for (const d of WEEK_ORDER) assert.ok(DAY_NAMES[d], `روزِ ${d} نام ندارد`);
});

// ── نشانی‌ها ──

test('⚠️ آیدیِ کانال جای دیگری هاردکد نشده', () => {
  // 🐛 `@goldemy` یک بار به‌عنوانِ *مثال* در متنِ راهنمای بات نوشته شد، ادمین
  // همان را کپی کرد، و آیدیِ یک غریبه پای هر پستِ کانال امضا شد.
  assert.equal(TELEGRAM_CHANNEL, '@goldemy_org');
  assert.ok(TELEGRAM_CHANNEL_URL.endsWith('/goldemy_org'));
  assert.ok(DEFAULT_FOOTER.includes(TELEGRAM_CHANNEL));
  assert.ok(DEFAULT_FOOTER.includes(SITE_LABEL));

  for (const file of [
    '../server/services/notify/telegramMarketing.js',
    '../server/services/marketing/cardRenderer.js',
    '../server/routes/telegramWebhook.js',
  ]) {
    const src = readFileSync(new URL(file, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    for (const h of src.match(/@goldemy[A-Za-z0-9_]*/g) || []) {
      assert.equal(h, TELEGRAM_CHANNEL, `${file} آیدیِ ${h} را هاردکد کرده — باید از brand.js بیاید`);
    }
  }
});

test('امضای اشتباه تشخیص داده می‌شود', async () => {
  const { wrongHandle } = await import('../server/services/notify/telegramMarketing.js');
  assert.equal(wrongHandle('🌐 goldemy.org | 📣 @goldemy'), true);
  assert.equal(wrongHandle(`🌐 goldemy.org | 📣 ${TELEGRAM_CHANNEL}`), false);
  assert.equal(wrongHandle(null), false);
  assert.equal(wrongHandle('بدونِ آیدی'), false);
});

// ── انتخابِ قالب ──

test('🐛 هر دوازده قالب از بات در دسترس است', async () => {
  // نسخه‌ی اول شش‌تا نشان می‌داد و کوییز، نظرسنجی، اطلاعیه، آپدیت، آمار و
  // تعامل از بات اصلاً قابلِ ساخت نبودند.
  const { BOT_TYPES, typePicker } = await import('../server/services/notify/telegramMarketing.js');
  const { CONTENT_TYPE_IDS } = await import('../server/services/marketing/contentTypes.js');
  assert.deepEqual([...BOT_TYPES].sort(), [...CONTENT_TYPE_IDS].sort());

  // ⚠️ سقفِ ۶۴ بایتیِ callback_data تلگرام — با هر قالبِ تازه دوباره شمرده شود.
  for (const row of typePicker('cmt78by8n000sou1mzraabtn0').buttons) {
    for (const b of row) {
      assert.ok(Buffer.byteLength(b.callbackData) <= 64, `${b.text}: ${b.callbackData}`);
    }
  }
});

test('قالب از متنِ آزاد حدس زده می‌شود، با پیش‌فرضِ امن', async () => {
  const { guessType } = await import('../server/services/notify/telegramMarketing.js');
  assert.equal(guessType('یک کوییز درباره‌ی مظنه'), 'QUIZ');
  assert.equal(guessType('خبر امروزِ اونس و دلار'), 'MARKET_NEWS');
  assert.equal(guessType('حد ضرر را کجا بگذاریم'), 'RISK_MANAGEMENT');
  assert.equal(guessType('یک نظرسنجی ساده'), 'POLL');
  // ⚠️ چیزی که در هیچ الگویی نیفتد باید یک قالبِ بی‌خطر بگیرد، نه خطا.
  assert.equal(guessType('یک چیزِ عمومی'), 'EDUCATIONAL');
  assert.equal(guessType(''), 'EDUCATIONAL');
});

// ── حادثه به زبانِ آدمیزاد ──

test('حادثه‌ی شناخته‌شده می‌گوید کدام بخش و چه اثری', () => {
  const p = plainIncident({
    severity: 'CRITICAL',
    source: 'server',
    route: 'marketing-scheduler-tick',
    title: "P1001: Can't reach database server",
  });
  assert.match(p.area, /انتشار/);
  assert.match(p.cause, /پایگاه داده/);
  assert.ok(p.action.length > 10);
  assert.match(p.severity, /بحرانی/);
});

test('⚠️ حادثه‌ی ناشناخته حدس نمی‌زند', () => {
  // یک تشخیصِ اشتباه بدتر از «نمی‌دانم» است: ادمین دنبالِ چیزی می‌گردد که
  // اصلاً مشکل نبوده.
  const p = plainIncident({ severity: 'HIGH', source: 'server', route: 'x', title: 'چیزِ عجیب' });
  assert.match(p.cause, /معلوم نیست/);
  assert.match(p.action, /بفرست/);
});

test('هیچ متنِ حادثه‌ای اسمِ فایل یا مدلِ دیتابیس نشان نمی‌دهد', () => {
  // همان قاعده‌ی CLAUDE.md: جزئیاتِ فنی به کاربر نشان داده نمی‌شود. اینجا
  // «کاربر» خودِ ادمین است، ولی ادمینی که کد نمی‌نویسد.
  const samples = [
    { route: 'auto-settlement-tp-sl', title: 'P2024: connection pool' },
    { route: 'market-tick-loop', title: 'ETIMEDOUT' },
    { route: '/api/auth/login', title: 'TypeError: Cannot read properties of undefined' },
  ];
  for (const s of samples) {
    const p = plainIncident(s);
    const all = `${p.area} ${p.impact} ${p.cause} ${p.action}`;
    assert.ok(!/\.js|prisma|MarketingContent|node_modules/i.test(all), all);
  }
});

// ── عنوانِ حادثه ──

test('🐛 عنوانِ خطای Prisma روی خطِ بی‌محتوا قفل نمی‌شود', async () => {
  // 🐛 حادثه‌ای با ۱۹ هزار تکرار عنوانش فقط «Invalid `db.trade.findMany()`
  // invocation in» بود: خطِ مسیرِ فایل فیلتر می‌شد، خطِ invocation هم، و چون
  // چیزی نمی‌ماند دوباره به همان خطِ اول برمی‌گشت. قابِ کدِ Prisma هم فیلتر
  // نمی‌شد و می‌توانست به‌جای علت انتخاب شود.
  const { cleanErrorTitle } = await import('../server/services/incidentReporter.js');

  const withCause = Object.assign(new Error(
    'Invalid `db.trade.findMany()` invocation in\n'
    + '/app/dist/server.cjs:12:34\n\n'
    + '  10 const rows = await prisma.trade.findMany({\n'
    + '→ 11   where:\n'
    + "Can't reach database server at `db`",
  ), { name: 'PrismaClientInitializationError', code: 'P1001' });
  assert.match(cleanErrorTitle(withCause), /^P1001: Can't reach/);

  // بدونِ کد، دستِ‌کم نامِ کلاس باید بماند — همان چیزی که می‌گوید دیتابیس
  // پایین بوده یا کد اشتباه نوشته شده.
  const bare = Object.assign(new Error(
    'Invalid `db.trade.findMany()` invocation in\n/app/dist/server.cjs:12:34',
  ), { name: 'PrismaClientValidationError' });
  assert.match(cleanErrorTitle(bare), /^PrismaClientValidationError: /);

  // خطای معمولی دست‌نخورده می‌ماند.
  assert.equal(cleanErrorTitle(new Error('چیزی نشد')), 'چیزی نشد');
});

test('🐛 بازسازیِ نمایه در شکست عقب می‌نشیند', async () => {
  // 🐛 در قطعیِ دیتابیس، `lastSyncAt` جابه‌جا نمی‌شد و هر ثانیه یک findMany
  // دیگر روی همان دیتابیسِ زمین‌خورده می‌رفت — ۱۹ هزار تلاش در یک قطعی.
  const { OpenPositionIndex } = await import('../server/services/openPositionIndex.js');
  const index = new OpenPositionIndex({ resyncMs: 0 });
  const failing = { trade: { findMany: async () => { throw new Error('down'); } } };

  await assert.rejects(() => index.resyncIfDue(failing));
  const afterFirst = index.backoffMs;
  assert.ok(afterFirst > 0, 'بعد از شکست باید عقب‌نشینی بگذارد');
  // بلافاصله بعدش دیگر تلاش نمی‌کند.
  assert.equal(await index.resyncIfDue(failing), false);

  // اولین موفقیت عقب‌نشینی را صفر می‌کند.
  index.lastSyncAt = 0;
  index.backoffMs = 0;
  assert.equal(await index.resyncIfDue({ trade: { findMany: async () => [] } }), true);
  assert.equal(index.backoffMs, 0);
});
