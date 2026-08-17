import test from 'node:test';
import assert from 'node:assert/strict';

import { sanitizeDrawings, mapDrawingsToLines, scoreArenaAnalysis } from '../server/services/arenaAnalysis.js';
import { FLAGS } from '../server/services/analysisScore.js';

/**
 * پل بین رسم‌های خامِ زمان‌محورِ مرورگر و سنجشِ تحلیلِ اندیس‌محور.
 *
 * 🔴 مهم‌ترین چیزی که اینجا تست می‌شود: نگاشتِ زمان → اندیسِ سناریو باید با
 * scenario.startIndex هماهنگ باشد — همان مقیاسی که trade.openCursor و
 * scoreAttempt با آن کار می‌کنند (server/routes/arena.js). یک باگِ آفست اینجا
 * بی‌سروصدا خط درست را «دلبخواهی» نشان می‌دهد.
 */

const TIMEFRAME_MIN = 1;
const STEP = TIMEFRAME_MIN * 60;
const BASE = 1_786_000_000;

/** همان روند صعودیِ analysisScore.test.js، به‌علاوه‌ی زمان. */
const PIVOTS = [10, 30, 50];
function upTrendCandles(n = 70) {
  return Array.from({ length: n }, (_, i) => {
    const onLine = 4000 + i;
    const dist = Math.min(...PIVOTS.map((p) => Math.abs(i - p)));
    const low = onLine + Math.min(90, dist * 7);
    const high = low + 60;
    return { time: BASE + i * STEP, open: low + 12, close: high - 12, high, low };
  });
}

const dataset = (startIndex = 0) => ({ timeframe: TIMEFRAME_MIN, candles: upTrendCandles() });
const scenario = (startIndex = 0, endIndex = 69) => ({ startIndex, endIndex });

const timeAt = (i) => BASE + i * STEP;

// ══════════════════════════════════════════════
// پالایش ورودی خام
// ══════════════════════════════════════════════

test('رسمِ بی‌شکل یا ناقص کنار گذاشته می‌شود', () => {
  const out = sanitizeDrawings([
    null, 'x', 42,
    { id: 'a', kind: 'trend', points: [{ time: 1, price: 2 }] },
    { id: 'b', points: [{ time: 1, price: 2 }] },      // بدون kind
    { id: 'c', kind: 'trend', points: 'not-array' },
    { id: 'd', kind: 'trend', points: [] },             // نقطه‌ای ندارد
  ]);
  assert.deepEqual(out.map((d) => d.id), ['a']);
});

test('نقاطِ NaN یا ناقص از داخل یک رسم هم حذف می‌شوند', () => {
  const out = sanitizeDrawings([{
    id: 'a', kind: 'trend',
    points: [{ time: 1, price: 2 }, { time: NaN, price: 5 }, { time: 3 }],
  }]);
  assert.equal(out[0].points.length, 1);
});

test('🔴 ورودی غول‌پیکر از کلاینت محدود می‌شود', () => {
  const many = Array.from({ length: 500 }, (_, i) => ({
    id: `d${i}`, kind: 'trend', points: [{ time: i, price: i }, { time: i + 1, price: i + 1 }],
  }));
  const out = sanitizeDrawings(many);
  assert.ok(out.length <= 200);

  const wide = [{
    id: 'a', kind: 'trend',
    points: Array.from({ length: 50 }, (_, i) => ({ time: i, price: i })),
  }];
  assert.ok(sanitizeDrawings(wide)[0].points.length <= 10);
});

test('متن رسم به طول معقول بریده می‌شود', () => {
  const out = sanitizeDrawings([{
    id: 'a', kind: 'text', points: [{ time: 1, price: 2 }], text: 'x'.repeat(500),
  }]);
  assert.ok(out[0].text.length <= 200);
});

test('atCursor نامعتبر به‌جای کرش، null می‌شود', () => {
  const out = sanitizeDrawings([{
    id: 'a', kind: 'trend', atCursor: 'soon', points: [{ time: 1, price: 2 }],
  }]);
  assert.equal(out[0].atCursor, null);
});

// ══════════════════════════════════════════════
// نگاشتِ زمان → اندیسِ سناریو
// ══════════════════════════════════════════════

test('🔴 زمانِ روی یک کندل، به همان اندیسِ سناریو برمی‌گردد', () => {
  const drawings = sanitizeDrawings([{
    id: 'd1', kind: 'trend', atCursor: 20,
    points: [{ time: timeAt(10), price: 4010 }, { time: timeAt(50), price: 4050 }],
  }]);
  const [line] = mapDrawingsToLines(drawings, dataset(), scenario(0, 69));
  assert.equal(line.kind, 'trendline');
  assert.ok(Math.abs(line.line.a.index - 10) < 1e-6, `اندیس ${line.line.a.index}`);
  assert.ok(Math.abs(line.line.b.index - 50) < 1e-6, `اندیس ${line.line.b.index}`);
});

test('🔴 startIndex غیرصفر از اندیسِ سناریو کم می‌شود', () => {
  // سناریو از کندل ۵ام دیتاست شروع می‌شود؛ خط روی کندل ۱۰ و ۵۰ی *دیتاست* کشیده
  // شده، پس باید در مقیاس سناریو به ۵ و ۴۵ برسد.
  const drawings = sanitizeDrawings([{
    id: 'd1', kind: 'trend', atCursor: 20,
    points: [{ time: timeAt(10), price: 4010 }, { time: timeAt(50), price: 4050 }],
  }]);
  const [line] = mapDrawingsToLines(drawings, dataset(), scenario(5, 69));
  assert.ok(Math.abs(line.line.a.index - 5) < 1e-6, `اندیس ${line.line.a.index}`);
  assert.ok(Math.abs(line.line.b.index - 45) < 1e-6, `اندیس ${line.line.b.index}`);
});

test('🔴 سطح (حمایت/مقاومت) هم مثل خط روند نگاشت می‌شود، نه فقط trend', () => {
  // قبلاً فقط trend عبور می‌کرد؛ کاربری که با خط افقیِ حمایت/مقاومت تحلیل
  // می‌کرد، هیچ نمره‌ای نمی‌گرفت.
  const drawings = sanitizeDrawings([
    { id: 'h1', kind: 'hline', atCursor: 5, points: [{ time: timeAt(10), price: 4010 }] },
  ]);
  const [level] = mapDrawingsToLines(drawings, dataset(), scenario());
  assert.equal(level.kind, 'level');
  assert.equal(level.price, 4010);
});

test('🔴 ناحیه (رکت) به بازه‌ی [کف،سقف] نگاشت می‌شود', () => {
  const drawings = sanitizeDrawings([{
    id: 'r1', kind: 'rect', atCursor: 5,
    points: [{ time: timeAt(10), price: 4050 }, { time: timeAt(20), price: 4010 }],
  }]);
  const [zone] = mapDrawingsToLines(drawings, dataset(), scenario());
  assert.equal(zone.kind, 'zone');
  assert.equal(zone.min, 4010);
  assert.equal(zone.max, 4050);
});

test('🔴 کانال به یک خط پایه به‌علاوه‌ی آفستِ قیمتیِ نقطه‌ی سوم نگاشت می‌شود', () => {
  const drawings = sanitizeDrawings([{
    id: 'c1', kind: 'channel', atCursor: 5,
    points: [
      { time: timeAt(10), price: 4010 }, { time: timeAt(50), price: 4050 },
      { time: timeAt(10), price: 4070 }, // شصت واحد بالاتر از خطِ پایه در همان اندیس
    ],
  }]);
  const [channel] = mapDrawingsToLines(drawings, dataset(), scenario());
  assert.equal(channel.kind, 'channel');
  assert.ok(Math.abs(channel.offset - 60) < 1e-6, `آفست ${channel.offset}`);
});

test('ابزارهای بدون ادعای جهت‌دار (یادداشت) نادیده گرفته می‌شوند', () => {
  const drawings = sanitizeDrawings([
    { id: 't1', kind: 'text', points: [{ time: timeAt(10), price: 4010 }], text: 'یادداشت' },
  ]);
  assert.deepEqual(mapDrawingsToLines(drawings, dataset(), scenario()), []);
});

test('زمانِ بیرون از بازه‌ی بارگذاری‌شده با گامِ تایم‌فریم برون‌یابی می‌شود', () => {
  const drawings = sanitizeDrawings([{
    id: 'd1', kind: 'trend', atCursor: 5,
    points: [{ time: timeAt(0) - 10 * STEP, price: 3900 }, { time: timeAt(0), price: 4000 }],
  }]);
  const [line] = mapDrawingsToLines(drawings, dataset(), scenario());
  assert.ok(Math.abs(line.line.a.index - (-10)) < 1e-6, `اندیس ${line.line.a.index}`);
});

test('رسمِ بدون atCursor به‌جای کرش، هیچ‌وقت «پیش از ورود» حساب نمی‌شود', () => {
  const drawings = sanitizeDrawings([{
    id: 'd1', kind: 'trend',
    points: [{ time: timeAt(10), price: 4010 }, { time: timeAt(50), price: 4050 }],
  }]);
  const [line] = mapDrawingsToLines(drawings, dataset(), scenario());
  assert.equal(line.atCursor, Infinity);
});

// ══════════════════════════════════════════════
// 🔴 سرتاسری: از رسمِ خام تا نمره
// ══════════════════════════════════════════════

test('🔴 خط درست، کشیده‌شده پیش از ورود و هم‌جهت، نمره‌ی بالا می‌گیرد', () => {
  const rawDrawings = [{
    id: 'd1', kind: 'trend', atCursor: 5,
    points: [{ time: timeAt(10), price: 4010 }, { time: timeAt(50), price: 4050 }],
  }];
  const trades = [{ id: 't1', type: 'buy', openCursor: 55, stopLoss: null }];
  const candles = upTrendCandles();
  const { result } = scoreArenaAnalysis({ rawDrawings, trades, dataset: dataset(), scenario: scenario(), candles });
  assert.ok(result.score >= 90, `نمره ${result.score}`);
  assert.ok(result.flags.includes(FLAGS.ALIGNED));
});

test('بدون هیچ رسمی، ولی با معامله: بدون تحلیل علامت می‌خورد', () => {
  const trades = [{ id: 't1', type: 'buy', openCursor: 55, stopLoss: null }];
  const candles = upTrendCandles();
  const { result, sanitizedDrawings } = scoreArenaAnalysis({
    rawDrawings: undefined, trades, dataset: dataset(), scenario: scenario(), candles,
  });
  assert.deepEqual(sanitizedDrawings, []);
  assert.ok(result.flags.includes(FLAGS.NO_ANALYSIS));
});

test('بدون معامله و بدون رسم، نمره null است (چیزی برای سنجش نیست)', () => {
  const { result } = scoreArenaAnalysis({
    rawDrawings: [], trades: [], dataset: dataset(), scenario: scenario(), candles: upTrendCandles(),
  });
  assert.equal(result.score, null);
});
