import test from 'node:test';
import assert from 'node:assert/strict';

import { MarketEngine } from '../server/services/marketEngine.js';

const GRAM_SCALE_PRICE = 4_250_000;   // INITIAL_GRAM_PRICE — مقیاس قدیمی
const MAZNE_SCALE_PRICE = 79_600_000; // مقیاس واقعی فعلی، تقریباً ۱۹ برابر بزرگ‌تر

// ══════════════════════════════════════════════
// رگرسیون: کندل‌های تاریخی باید هم‌مقیاس با قیمت شروع باشند، نه مقیاس قدیمی
// ══════════════════════════════════════════════

test('کندل‌های تاریخی در همان مرتبه‌ی بزرگیِ initialPrice ساخته می‌شوند', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  const closes = engine.candles.map((c) => c.close);

  assert.equal(engine.candles.length, 100);
  for (const close of closes) {
    const ratio = close / MAZNE_SCALE_PRICE;
    assert.ok(
      ratio > 0.9 && ratio < 1.1,
      `کندل با قیمت ${close} خیلی از initialPrice=${MAZNE_SCALE_PRICE} دور است (نسبت ${ratio.toFixed(3)})`
    );
  }
});

test('با initialPrice پیش‌فرض (مقیاس گرم)، مقیاس همان مقیاس قدیمی می‌ماند', () => {
  const engine = new MarketEngine();
  assert.equal(engine.scale, 1);
  for (const c of engine.candles) {
    const ratio = c.close / GRAM_SCALE_PRICE;
    assert.ok(ratio > 0.9 && ratio < 1.1);
  }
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
// tick() — حرکت قیمت متناسب با مقیاس، نه یک جهش ناگهانی
// ══════════════════════════════════════════════

test('هر تیک، قیمت را فقط اندکی (متناسب با مقیاس) جابه‌جا می‌کند', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  const before = engine.currentTick.price;
  const { tick } = engine.tick();
  const movedRatio = Math.abs(tick.price - before) / before;
  assert.ok(movedRatio < 0.01, `یک تیک نباید بیش از ۱٪ قیمت را جابه‌جا کند، جابه‌جایی واقعی: ${(movedRatio * 100).toFixed(3)}%`);
});

test('maznePrice همیشه دقیقاً برابر price است (نه ضرب‌شده در ضریب دیگر)', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  assert.equal(engine.currentTick.maznePrice, engine.currentTick.price);
  const { tick } = engine.tick();
  assert.equal(tick.maznePrice, tick.price);
});

test('getSnapshot ساختار کامل را برمی‌گرداند', () => {
  const engine = new MarketEngine(MAZNE_SCALE_PRICE);
  const snapshot = engine.getSnapshot();
  assert.ok(snapshot.tick);
  assert.ok(snapshot.orderBook.bids.length > 0);
  assert.equal(snapshot.candles.length, 100);
});
