/**
 * تضمینِ برابریِ «تقسیم در حافظه» با «یک کوئری برای هر روز».
 *
 * مسیرهای /daily-plan، /dna-profile و /commitment قبلاً برای هر پیمان دو کوئری
 * می‌زدند. در تست ۵۰۰ کاربره همین الگو صدها رفت‌وبرگشت در یک درخواست می‌ساخت.
 * حالا کلِ بازه یک بار خوانده و با bucketByDay تقسیم می‌شود — و این تست
 * می‌گوید نتیجه‌اش با فیلترِ سرراستِ همان روز مو‌به‌مو یکی است.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bucketByDay, dayKey, dayRange, EMPTY_DAY } from '../server/services/dailyPlan.js';

/** همان کاری که tradesOfDay با دو کوئری می‌کرد، ولی روی آرایه. */
function tradesOfDayNaive(trades, key) {
  const { start, end } = dayRange(key);
  const inRange = (d) => d != null && d >= start && d < end;
  return {
    openedToday: trades.filter((t) => inRange(t.createdAt)),
    closedToday: trades.filter((t) => t.status === 'closed' && inRange(t.closedAt)),
  };
}

function sampleTrades(count, seed = 7) {
  // مولدِ قطعی تا شکستِ تست قابل بازتولید باشد.
  let x = seed;
  const rand = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  const base = Date.UTC(2026, 4, 1);
  return Array.from({ length: count }, (_, i) => {
    const createdAt = new Date(base + Math.floor(rand() * 60 * 86_400_000));
    const closed = rand() < 0.7;
    return {
      id: `t${i}`,
      status: closed ? 'closed' : 'open',
      createdAt,
      closedAt: closed ? new Date(createdAt.getTime() + Math.floor(rand() * 3 * 86_400_000)) : null,
    };
  });
}

test('تقسیمِ در حافظه با فیلترِ روزبه‌روز یکی است', () => {
  const trades = sampleTrades(400);
  const opened = trades;
  const closed = trades.filter((t) => t.status === 'closed');
  const byDay = bucketByDay(opened, closed);

  const keys = new Set([
    ...trades.map((t) => dayKey(t.createdAt)),
    ...closed.map((t) => dayKey(t.closedAt)),
  ]);

  for (const key of keys) {
    const naive = tradesOfDayNaive(trades, key);
    const fast = byDay.get(key) ?? EMPTY_DAY;
    assert.deepEqual(
      fast.openedToday.map((t) => t.id).sort(),
      naive.openedToday.map((t) => t.id).sort(),
      `معاملاتِ بازشده‌ی ${key}`,
    );
    assert.deepEqual(
      fast.closedToday.map((t) => t.id).sort(),
      naive.closedToday.map((t) => t.id).sort(),
      `معاملاتِ بسته‌شده‌ی ${key}`,
    );
  }
});

test('روزِ بدونِ معامله خالی برمی‌گردد، نه undefined', () => {
  const byDay = bucketByDay([], []);
  const day = byDay.get('2026-05-01') ?? EMPTY_DAY;
  assert.deepEqual(day, { openedToday: [], closedToday: [] });
});

test('معامله‌ی بسته‌شده در روزِ دیگری از روزِ بازشدنش شمرده می‌شود', () => {
  const createdAt = new Date(Date.UTC(2026, 4, 10, 12, 0));
  const closedAt = new Date(Date.UTC(2026, 4, 12, 12, 0));
  const trade = { id: 'a', status: 'closed', createdAt, closedAt };
  const byDay = bucketByDay([trade], [trade]);

  assert.deepEqual(byDay.get(dayKey(createdAt)).openedToday.map((t) => t.id), ['a']);
  assert.deepEqual(byDay.get(dayKey(createdAt)).closedToday, []);
  assert.deepEqual(byDay.get(dayKey(closedAt)).closedToday.map((t) => t.id), ['a']);
});
