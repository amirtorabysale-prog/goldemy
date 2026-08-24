import test from 'node:test';
import assert from 'node:assert/strict';

import { OpenPositionIndex } from '../server/services/openPositionIndex.js';
import { checkTpSlTrigger, checkLiquidation } from '../server/services/portfolio.js';

/**
 * نمایه جای دو کوئریِ هر-ثانیه‌ی حلقه‌ی بازار را گرفته است. هر باگی این‌جا یعنی
 * حد ضررِ یک کاربر واقعی شلیک نمی‌شود — پس مرزها این‌جا سخت‌گیرانه تست می‌شوند.
 */

const triggers = { checkTpSlTrigger, checkLiquidation };

const trade = (over = {}) => ({
  id: 't1', userId: 'u1', type: 'BUY', goldAmount: 1, entryPrice: 4_000_000,
  takeProfit: null, stopLoss: null, leverage: 1, margin: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...over,
});

/** یک prisma جعلی که فقط trade.findMany را می‌شناسد. */
const fakePrisma = (rows) => ({ trade: { findMany: async () => rows } });

test('بازسازی، نمایه را دقیقاً برابر با دیتابیس می‌کند', async () => {
  const index = new OpenPositionIndex();
  const count = await index.resync(fakePrisma([trade(), trade({ id: 't2' })]));
  assert.equal(count, 2);
  assert.equal(index.size(), 2);

  // پوزیشنی که در دیتابیس دیگر باز نیست، بعد از بازسازی باید ناپدید شود —
  // حتی اگر کسی untrack را صدا نزده باشد.
  await index.resync(fakePrisma([trade({ id: 't2' })]));
  assert.equal(index.size(), 1);
  assert.deepEqual([...index.positions.keys()], ['t2']);
});

test('حد ضرر و حد سود در همان تیکِ برخورد تشخیص داده می‌شوند', () => {
  const index = new OpenPositionIndex();
  index.track(trade({ id: 'sl', stopLoss: 3_900_000 }));
  index.track(trade({ id: 'tp', takeProfit: 4_100_000 }));

  assert.deepEqual(index.triggered(4_000_000, triggers), [], 'در قیمت ورود نباید چیزی شلیک شود');

  const onStop = index.triggered(3_900_000, triggers);
  assert.equal(onStop.length, 1);
  assert.equal(onStop[0].position.id, 'sl');
  assert.equal(onStop[0].kind, 'stopLoss');

  const onProfit = index.triggered(4_100_000, triggers);
  assert.equal(onProfit[0].position.id, 'tp');
  assert.equal(onProfit[0].kind, 'takeProfit');
});

test('وقتی حد ضرر و انحلال هر دو برخورد کنند، حد ضررِ کاربر برنده است', () => {
  // اگر این وارونه شود، کاربر به‌جای خروجِ برنامه‌ریزی‌شده‌ی خودش کال مارجین
  // می‌خورد و کلِ وجه تضمینش را از دست می‌دهد.
  const index = new OpenPositionIndex();
  index.track(trade({ id: 'both', leverage: 10, margin: 400_000, stopLoss: 3_700_000 }));

  const hits = index.triggered(3_600_000, triggers);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].kind, 'stopLoss');
});

test('پوزیشنِ بسته‌شده دیگر پایش نمی‌شود', () => {
  const index = new OpenPositionIndex();
  index.track(trade({ id: 'x', stopLoss: 3_900_000 }));
  index.untrack('x');
  assert.deepEqual(index.triggered(3_800_000, triggers), []);
});

test('ریست حساب فقط پوزیشن‌های همان کاربر را برمی‌دارد', () => {
  const index = new OpenPositionIndex();
  index.track(trade({ id: 'a', userId: 'u1' }));
  index.track(trade({ id: 'b', userId: 'u2' }));
  index.untrackUser('u1');
  assert.equal(index.size(), 1);
  assert.equal(index.positions.get('b').userId, 'u2');
});

test('بازسازیِ دوره‌ای زودتر از موعد اجرا نمی‌شود', async () => {
  let calls = 0;
  const prisma = { trade: { findMany: async () => { calls += 1; return []; } } };
  const index = new OpenPositionIndex({ resyncMs: 60_000 });

  assert.equal(await index.resyncIfDue(prisma), true, 'اولین بار همیشه باید اجرا شود');
  assert.equal(await index.resyncIfDue(prisma), false);
  assert.equal(calls, 1, 'حلقه‌ی تیک نباید هر ثانیه دیتابیس را بزند');

  index.lastSyncAt = Date.now() - 61_000;
  assert.equal(await index.resyncIfDue(prisma), true);
  assert.equal(calls, 2);
});

test('۵٬۰۰۰ پوزیشن باز، هر تیک در چند میلی‌ثانیه بررسی می‌شوند', () => {
  const index = new OpenPositionIndex();
  for (let i = 0; i < 5000; i++) {
    index.track(trade({ id: `t${i}`, userId: `u${i % 500}`, stopLoss: 3_000_000 + i }));
  }

  const started = performance.now();
  for (let tick = 0; tick < 10; tick++) index.triggered(4_000_000, triggers);
  const perTick = (performance.now() - started) / 10;

  assert.ok(perTick < 20, `هر تیک ${Math.round(perTick)}ms طول می‌کشد — خیلی زیاد است`);
});
