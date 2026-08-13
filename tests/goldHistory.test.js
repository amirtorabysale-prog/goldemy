import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeKlines, dedupeByTime, validateImportRequest, importHistory,
  INTERVALS, MAX_DATASET_CANDLES, DEFAULT_SYMBOL,
} from '../server/services/goldHistory.js';

/**
 * واردکردن تاریخچه‌ی طلا برای سناریوهای آموزشی.
 *
 * ⚠️ هیچ تماس شبکه‌ای در این تست‌ها نیست. منطقِ خالص با داده‌ی ساختگی سنجیده
 * می‌شود و صفحه‌بندی با یک fetch جعلی — وگرنه تست به در دسترس بودن بایننس و به
 * قیمت لحظه‌ای طلا گره می‌خورد و هر دو بی‌ربط‌اند.
 */

/** یک ردیف خام به شکل بایننس. */
const row = (tSec, o, h, l, c) => [tSec * 1000, String(o), String(h), String(l), String(c), '1.5', tSec * 1000 + 59_999];

// ══════════════════════════════════════════════
// تبدیل پاسخ خام
// ══════════════════════════════════════════════

test('ردیف بایننس به کندل داخلی تبدیل می‌شود', () => {
  const out = normalizeKlines([row(1000, 4100.5, 4105, 4098, 4102.25)]);
  assert.deepEqual(out, [{ time: 1000, open: 4100.5, high: 4105, low: 4098, close: 4102.25 }]);
});

test('زمان از میلی‌ثانیه به ثانیه تبدیل می‌شود', () => {
  // کل سایت با ثانیه کار می‌کند (MarketCandle.time، ChartPoint.time)
  const out = normalizeKlines([[1_786_430_969_000, '1', '2', '0.5', '1.5']]);
  assert.equal(out[0].time, 1_786_430_969);
});

test('🔴 ردیف خراب کنار گذاشته می‌شود ولی بقیه وارد می‌شوند', () => {
  const out = normalizeKlines([
    row(100, 10, 12, 9, 11),
    [200_000, 'خراب', '1', '1', '1'],       // عدد نیست
    [null, '1', '1', '1', '1'],              // زمان ندارد
    ['x'],                                    // ناقص
    row(300, 10, 12, 9, 11),
  ]);
  assert.equal(out.length, 2);
  assert.deepEqual(out.map((c) => c.time), [100, 300]);
});

test('🔴 کندل با high کمتر از low رد می‌شود', () => {
  assert.equal(normalizeKlines([row(100, 10, 5, 9, 8)]).length, 0);
});

test('🔴 قیمت صفر یا منفی رد می‌شود', () => {
  assert.equal(normalizeKlines([row(100, 0, 12, 9, 11)]).length, 0);
  assert.equal(normalizeKlines([row(100, 10, 12, -1, 11)]).length, 0);
});

test('خروجی همیشه صعودی است، حتی اگر ورودی نباشد', () => {
  const out = normalizeKlines([row(300, 1, 2, 0.5, 1), row(100, 1, 2, 0.5, 1), row(200, 1, 2, 0.5, 1)]);
  assert.deepEqual(out.map((c) => c.time), [100, 200, 300]);
});

test('ورودی بی‌ربط چیزی را نمی‌شکند', () => {
  for (const bad of [null, undefined, {}, 'داده', 42]) {
    assert.deepEqual(normalizeKlines(bad), []);
  }
});

test('کندل تکراری حذف می‌شود — آخرینِ هر زمان برنده', () => {
  const out = dedupeByTime([
    { time: 100, close: 1 }, { time: 100, close: 2 }, { time: 200, close: 3 },
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].close, 2, 'نسخه‌ی تازه‌تر می‌ماند');
});

// ══════════════════════════════════════════════
// اعتبارسنجی درخواست — پیش از هر تماس شبکه‌ای
// ══════════════════════════════════════════════

test('درخواست درست پذیرفته می‌شود', () => {
  const r = validateImportRequest({ symbol: 'PAXGUSDT', interval: '1m', startTime: 0, endTime: 3600 });
  assert.equal(r.ok, true);
  assert.equal(r.request.step, 60);
  assert.equal(r.request.expected, 60);
});

test('بازه‌ی ناشناخته رد می‌شود', () => {
  const r = validateImportRequest({ interval: '3s', startTime: 0, endTime: 100 });
  assert.equal(r.ok, false);
  for (const key of Object.keys(INTERVALS)) assert.ok(r.error.includes(key), `${key} باید در پیام باشد`);
});

test('پایانِ قبل از شروع رد می‌شود', () => {
  assert.equal(validateImportRequest({ interval: '1m', startTime: 500, endTime: 100 }).ok, false);
  assert.equal(validateImportRequest({ interval: '1m', startTime: 100, endTime: 100 }).ok, false);
});

test('🔴 بازه‌ی بیش از حد بزرگ رد می‌شود — با راهنمای عملی', () => {
  // یک سال کندل یک‌دقیقه‌ای
  const r = validateImportRequest({ interval: '1m', startTime: 0, endTime: 365 * 24 * 3600 });
  assert.equal(r.ok, false);
  assert.ok(r.error.includes(String(MAX_DATASET_CANDLES)), 'سقف باید در پیام باشد');
  assert.ok(/تایم‌فریم/.test(r.error), 'باید بگوید چه کار کند، نه فقط اینکه نمی‌شود');
});

test('همان بازه با تایم‌فریم بزرگ‌تر قابل قبول می‌شود', () => {
  const long = { startTime: 0, endTime: 30 * 24 * 3600 };
  assert.equal(validateImportRequest({ ...long, interval: '1m' }).ok, false);
  assert.equal(validateImportRequest({ ...long, interval: '4h' }).ok, true);
});

test('نماد بزرگ می‌شود و نمادِ نامعتبر رد', () => {
  assert.equal(validateImportRequest({ symbol: 'paxgusdt', interval: '1m', startTime: 0, endTime: 60 }).request.symbol, 'PAXGUSDT');
  assert.equal(validateImportRequest({ symbol: 'a', interval: '1m', startTime: 0, endTime: 60 }).ok, false);
  assert.equal(validateImportRequest({ symbol: 'PAXG-USDT; DROP', interval: '1m', startTime: 0, endTime: 60 }).ok, false);
});

test('بدون نماد، پیش‌فرض استفاده می‌شود', () => {
  assert.equal(validateImportRequest({ interval: '1m', startTime: 0, endTime: 60 }).request.symbol, DEFAULT_SYMBOL);
});

// ══════════════════════════════════════════════
// صفحه‌بندی — با fetch جعلی
// ══════════════════════════════════════════════

/** یک منبع ساختگی که n کندل یک‌دقیقه‌ای از base دارد و هزارتا هزارتا می‌دهد. */
function fakeSource(base, total) {
  const all = Array.from({ length: total }, (_, i) => row(base + i * 60, 100 + i, 101 + i, 99 + i, 100 + i));
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    const from = Math.floor(Number(new URL(url).searchParams.get('startTime')) / 1000);
    const page = all.filter((r) => r[0] / 1000 >= from).slice(0, 1000);
    return { ok: true, status: 200, json: async () => page };
  };
  return { fetchImpl, calls };
}

test('واردکردن یک بازه‌ی کوچک، یک تماس می‌گیرد', async () => {
  const { fetchImpl, calls } = fakeSource(1_000_000, 50);
  const r = await importHistory({ interval: '1m', startTime: 1_000_000, endTime: 1_000_000 + 50 * 60, fetchImpl });
  assert.equal(r.ok, true);
  assert.equal(r.dataset.candles.length, 50);
  assert.equal(calls.length, 1);
});

test('🔴 بازه‌ی بلند با چند تماس کامل می‌شود', async () => {
  // ۲۵۰۰ کندل = سه صفحه، چون بایننس هر بار هزارتا می‌دهد
  const { fetchImpl, calls } = fakeSource(1_000_000, 2500);
  const r = await importHistory({ interval: '1m', startTime: 1_000_000, endTime: 1_000_000 + 2500 * 60, fetchImpl });
  assert.equal(r.ok, true);
  assert.equal(r.dataset.candles.length, 2500);
  assert.ok(calls.length >= 3, `انتظار حداقل سه تماس، دریافت ${calls.length}`);

  // بدون شکاف و بدون تکرار
  const times = r.dataset.candles.map((c) => c.time);
  assert.equal(new Set(times).size, times.length, 'هیچ کندل تکراری');
  assert.deepEqual(times, [...times].sort((a, b) => a - b), 'صعودی');
});

test('🔴 منبعی که همان صفحه را برمی‌گرداند، حلقه‌ی بی‌پایان نمی‌سازد', async () => {
  let calls = 0;
  const stuck = async () => {
    calls++;
    return { ok: true, status: 200, json: async () => [row(1_000_000, 1, 2, 0.5, 1)] };
  };
  const r = await importHistory({ interval: '1m', startTime: 1_000_000, endTime: 1_000_000 + 5000 * 60, fetchImpl: stuck });
  assert.equal(r.ok, true);
  assert.ok(calls <= 3, `باید سریع متوقف شود، ${calls} تماس گرفت`);
});

test('خروجی، فراداده‌ی درست دارد', async () => {
  const { fetchImpl } = fakeSource(1_800_000_000, 120);
  const r = await importHistory({ symbol: 'PAXGUSDT', interval: '1m', startTime: 1_800_000_000, endTime: 1_800_000_000 + 120 * 60, fetchImpl });
  assert.equal(r.dataset.timeframe, 1);
  assert.equal(r.dataset.startTime, 1_800_000_000);
  assert.equal(r.dataset.endTime, 1_800_000_000 + 119 * 60);
  assert.match(r.dataset.source, /PAXGUSDT/, 'منبع باید در داده بماند تا هیچ‌وقت وانمود نشود مظنه است');
});

test('بازه‌ی خالی، خطای روشن می‌دهد نه دیتاست خالی', async () => {
  const empty = async () => ({ ok: true, status: 200, json: async () => [] });
  const r = await importHistory({ interval: '1m', startTime: 1_000_000, endTime: 1_000_600, fetchImpl: empty });
  assert.equal(r.ok, false);
  assert.match(r.error, /کندلی پیدا نشد/);
});

test('خطای منبع به بالا پرتاب می‌شود', async () => {
  const failing = async () => ({ ok: false, status: 451, json: async () => ({}) });
  await assert.rejects(
    () => importHistory({ interval: '1m', startTime: 1_000_000, endTime: 1_000_600, fetchImpl: failing }),
    /451/,
  );
});

test('درخواست نامعتبر اصلاً به شبکه نمی‌رود', async () => {
  let called = false;
  const spy = async () => { called = true; return { ok: true, status: 200, json: async () => [] }; };
  const r = await importHistory({ interval: 'نامعتبر', startTime: 0, endTime: 60, fetchImpl: spy });
  assert.equal(r.ok, false);
  assert.equal(called, false, 'اعتبارسنجی باید پیش از تماس شبکه‌ای انجام شود');
});
