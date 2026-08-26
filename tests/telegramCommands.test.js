/**
 * دستورهای متنیِ باتِ ادمین — فقط لایه‌ی خالص (تجزیه و قالب‌بندی).
 *
 * ⚠️ اجرا‌ی خودِ دستورها (runCommand) عمداً این‌جا تست نمی‌شود: به دیتابیس
 * وصل است و در e2e پوشش می‌گیرد. چیزی که این‌جا محافظت می‌شود، همان بخشی
 * است که بی‌سر و صدا می‌شکند — تجزیه‌ی متن و escape شدنِ HTML.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMMANDS, INCIDENT_FIX_PREFIX, REPORT_DONE_PREFIX,
  parseCommand, isKnownCommand, helpText,
  formatStatus, formatUsers, formatReports, formatIncidents, formatPending,
} from '../server/services/notify/telegramCommands.js';

test('دستورِ ساده تجزیه می‌شود', () => {
  assert.deepEqual(parseCommand('/status'), { name: 'status', args: '' });
});

test('آرگومان‌ها دست‌نخورده می‌مانند', () => {
  assert.deepEqual(parseCommand('/announce امشب از ۲ تا ۳ قطع است'), {
    name: 'announce', args: 'امشب از ۲ تا ۳ قطع است',
  });
});

test('پسوندِ نامِ بات در گروه‌ها برداشته می‌شود', () => {
  // بدونِ این، هیچ دستوری در گروه شناخته نمی‌شد.
  assert.deepEqual(parseCommand('/status@goldemy_admin_bot'), { name: 'status', args: '' });
  assert.deepEqual(parseCommand('/report@goldemy_admin_bot AB12 done'), {
    name: 'report', args: 'AB12 done',
  });
});

test('متنِ معمولی دستور نیست', () => {
  assert.equal(parseCommand('سلام'), null);
  assert.equal(parseCommand(''), null);
  assert.equal(parseCommand(null), null);
  assert.equal(parseCommand('/'), null);
});

test('حروفِ بزرگ مهم نیست', () => {
  assert.equal(parseCommand('/STATUS').name, 'status');
});

test('هر دستورِ فهرست‌شده شناخته می‌شود', () => {
  for (const c of COMMANDS) assert.ok(isKnownCommand(c.name), c.name);
  assert.equal(isKnownCommand('deleteuser'), false);
});

test('دستورهای برگشت‌ناپذیر عمداً وجود ندارند', () => {
  // اگر روزی کسی این‌ها را اضافه کرد، باید آگاهانه این تست را هم بردارد.
  for (const forbidden of ['deleteuser', 'role', 'plan', 'reset', 'user']) {
    assert.equal(isKnownCommand(forbidden), false, forbidden);
  }
});

test('راهنما همه‌ی دستورها را می‌آورد', () => {
  const text = helpText();
  for (const c of COMMANDS) assert.ok(text.includes(c.name), c.name);
});

test('callback_data زیرِ سقفِ ۶۴ بایتِ تلگرام می‌ماند', () => {
  const cuid = 'clz9k2h4x0000abcdefghijkl'; // ۲۵ نویسه، طولِ واقعیِ cuid
  for (const prefix of [INCIDENT_FIX_PREFIX, REPORT_DONE_PREFIX]) {
    assert.ok(Buffer.byteLength(prefix + cuid) <= 64, prefix);
  }
});

test('وضعیتِ سالم و ناسالم از هم تفکیک می‌شوند', () => {
  const base = {
    oracle: { gold: { value: 4619, source: 'upstream' }, usd: { value: 198000, source: 'wallex' } },
    runtime: { eventLoopLagMs: { p95: 1, max: 2 }, wsClients: 3, openPositions: 0, rssMb: 119, uptimeSec: 300 },
    delivery: { otpTelegram: true, otpSms: true },
  };

  const healthy = formatStatus({ ...base, usdSources: [{ source: 'wallex', ok: true }] });
  assert.ok(healthy.startsWith('✅'));

  const broken = formatStatus({
    ...base,
    usdSources: [{ source: 'nobitex', ok: false, reason: 'fetch failed' }, { source: 'wallex', ok: true }],
  });
  assert.ok(broken.startsWith('⚠️'));
  assert.ok(broken.includes('nobitex'));
  assert.ok(broken.includes('fetch failed'));
  // منبعِ سالم در فهرستِ شکسته‌ها نمی‌آید.
  assert.ok(!broken.includes('• wallex'));
});

test('نبودِ هر دو مسیرِ ارسالِ کد، هشدار می‌گیرد', () => {
  const text = formatStatus({
    oracle: {}, usdSources: [], runtime: {},
    delivery: { otpTelegram: false, otpSms: false },
  });
  assert.ok(text.includes('هیچ مسیرِ ارسالِ کدِ ورودی'));
});

test('اعداد لاتین و با جداکننده‌اند', () => {
  const text = formatUsers({ total: 12345, verified: 9000, today: 7, active24h: 3 });
  assert.ok(text.includes('12,345'));
  assert.ok(!/[۰-۹]/.test(text), 'هیچ رقمِ فارسی نباید باشد');
});

test('حالتِ خالی برای هر فهرست، خبرِ خوب است نه فهرستِ خالی', () => {
  assert.ok(formatReports({ open: 0, rows: [] }).includes('هیچ گزارشِ بازی نیست'));
  assert.ok(formatIncidents({ total: 0, rows: [] }).includes('هیچ حادثه‌ی بازی نیست'));
  assert.ok(formatPending([]).includes('چیزی منتظر نیست'));
});

test('متنِ کاربر در گزارش escape می‌شود', () => {
  // پیامِ کاربر متنِ آزاد است و مستقیم با parse_mode=HTML فرستاده می‌شود؛
  // بدونِ escape یک `<b` ی که کاربر نوشته کلِ پیام را برای تلگرام خراب می‌کند.
  const text = formatReports({
    open: 1,
    rows: [{ trackingCode: 'AB12', page: '/terminal', createdAt: new Date(), message: '<script>x</script>' }],
  });
  assert.ok(text.includes('&lt;script&gt;'));
  assert.ok(!text.includes('<script>'));
});

test('فهرستِ بلند بریده می‌شود و بقیه شمرده', () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({
    trackingCode: `C${i}`, page: '/x', createdAt: new Date(), message: 'm',
  }));
  const text = formatReports({ open: 12, rows });
  assert.ok(text.includes('12 گزارشِ باز'));
  assert.ok(text.includes('7 تای دیگر'));
});
