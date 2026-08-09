import test from 'node:test';
import assert from 'node:assert/strict';

import { MarketEngine } from '../server/services/marketEngine.js';

const GRAM_SCALE_PRICE = 4_250_000;   // INITIAL_GRAM_PRICE — مقیاس قدیمی
const MAZNE_SCALE_PRICE = 79_600_000; // مقیاس واقعی فعلی، تقریباً ۱۹ برابر بزرگ‌تر

/** یک کندل را مجبور به بسته‌شدن می‌کند، بدون نیاز به صبر واقعی برای CANDLE_INTERVAL_MS. */
function forceCandleClose(engine) {
  engine.activeCandleStartTime = 0;
  return engine.tick();
}

// ══════════════════════════════════════════════
// رگرسیون: دیگر هیچ تاریخچه‌ی ساختگی وجود ندارد
// ══════════════════════════════════════════════

test('در لحظه‌ی ساخت، candles خالی است — دیگر ۱۰۰ کندل جعلی ساخته نمی‌شود', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  assert.deepEqual(engine.candles, []);
});

test('یک کندلِ در حال شکل‌گیری بلافاصله در همان قیمت initialPrice شروع می‌شود', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  assert.ok(engine.activeCandle);
  assert.equal(engine.activeCandle.open, MAZNE_SCALE_PRICE);
  assert.equal(engine.activeCandle.close, MAZNE_SCALE_PRICE);
});

test('کندلی که واقعاً بسته می‌شود، در همان مرتبه‌ی بزرگیِ initialPrice است', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  forceCandleClose(engine);

  assert.equal(engine.candles.length, 1, 'یک کندل باید بسته و به تاریخچه اضافه شده باشد');
  const ratio = engine.candles[0].close / MAZNE_SCALE_PRICE;
  assert.ok(
    ratio > 0.9 && ratio < 1.1,
    `کندل با قیمت ${engine.candles[0].close} خیلی از initialPrice=${MAZNE_SCALE_PRICE} دور است (نسبت ${ratio.toFixed(3)})`
  );
});

test('بدون تغییر قیمت اوراکل، کندلِ بسته‌شده دقیقاً برابر initialPrice است (دیگر نویز تصادفی اضافه نمی‌شود)', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  forceCandleClose(engine);
  assert.equal(engine.candles[0].close, MAZNE_SCALE_PRICE);
  assert.equal(engine.candles[0].open, MAZNE_SCALE_PRICE);
  assert.equal(engine.candles[0].high, MAZNE_SCALE_PRICE);
  assert.equal(engine.candles[0].low, MAZNE_SCALE_PRICE);
});

test('با initialPrice پیش‌فرض (مقیاس گرم)، مقیاس همان مقیاس قدیمی می‌ماند', () => {
  const engine = new MarketEngine();
  assert.equal(engine.scale, 1);
  assert.equal(engine.activeCandle.open, GRAM_SCALE_PRICE);
});

test('ضریب scale متناسب با initialPrice محاسبه می‌شود', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  assert.ok(Math.abs(engine.scale - MAZNE_SCALE_PRICE / GRAM_SCALE_PRICE) < 1e-9);
});

// ══════════════════════════════════════════════
// دفتر سفارشات: فاصله‌ی خرید/فروش باید با مقیاس قیمت متناسب باشد
// ══════════════════════════════════════════════

test('اسپرد دفتر سفارشات با مقیاس قیمت بزرگ می‌شود، نه ثابت می‌ماند', () => {
  const smallScale = new MarketEngine(GRAM_SCALE_PRICE);
  const largeScale = new MarketEngine(MAZNE_SCALE_PRICE);

  const spreadOf = (engine) => engine.orderBook.asks[0].price - engine.orderBook.bids[0].price;

  const smallSpread = spreadOf(smallScale);
  const largeSpread = spreadOf(largeScale);

  // نسبت اسپرد به قیمت باید تقریباً یکسان بماند (نه اینکه اسپرد مطلق ثابت بماند)
  const smallRatio = smallSpread / GRAM_SCALE_PRICE;
  const largeRatio = largeSpread / MAZNE_SCALE_PRICE;
  assert.ok(Math.abs(smallRatio - largeRatio) / smallRatio < 0.5, `نسبت اسپرد باید تقریباً هم‌مقیاس بماند: ${smallRatio} در برابر ${largeRatio}`);
});

test('همه‌ی سفارش‌های خرید ارزان‌تر و همه‌ی سفارش‌های فروش گران‌تر از قیمت جاری‌اند', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  for (const bid of engine.orderBook.bids) assert.ok(bid.price < engine.currentTick.price);
  for (const ask of engine.orderBook.asks) assert.ok(ask.price > engine.currentTick.price);
});

// ══════════════════════════════════════════════
// رگرسیون: tick() دیگر نویز تصادفی روی قیمت واقعی اضافه نمی‌کند
// ══════════════════════════════════════════════

test('بدون تغییر قیمت اوراکل، تیک قیمت را دقیقاً دست‌نخورده نگه می‌دارد', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  const before = engine.currentTick.price;
  const { tick } = engine.tick();
  assert.equal(tick.price, before, 'قبلاً اینجا یک نویز تصادفی اضافه می‌شد که کندل‌ها را بدون حرکت واقعی قیمت جابه‌جا می‌کرد');
});

test('چند تیک پشت‌سرهم بدون تغییر اوراکل، قیمت را عوض نمی‌کند', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  for (let i = 0; i < 10; i++) engine.tick();
  assert.equal(engine.currentTick.price, MAZNE_SCALE_PRICE);
});

test('maznePrice همیشه دقیقاً برابر price است (نه ضرب‌شده در ضریب دیگر)', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  assert.equal(engine.currentTick.maznePrice, engine.currentTick.price);
  const { tick } = engine.tick();
  assert.equal(tick.maznePrice, tick.price);
});

test('بعد از چند تیک بدون بسته‌شدن کندل، candles هنوز خالی است ولی activeCandle آپدیت شده', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  engine.tick();
  engine.tick();
  engine.tick();
  assert.deepEqual(engine.candles, [], 'کندل هنوز نباید بسته شده باشد (به CANDLE_INTERVAL_MS نرسیده)');
  assert.ok(engine.activeCandle);
});

test('getSnapshot ساختار کامل را برمی‌گرداند', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  const snapshot = engine.getSnapshot();
  assert.ok(snapshot.tick);
  assert.ok(snapshot.orderBook.bids.length > 0);
  assert.deepEqual(snapshot.candles, []);
});
