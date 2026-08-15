import test from 'node:test';
import assert from 'node:assert/strict';

import { percentAtPrice, priceAtPercent } from '../src/trading/tpSl.ts';

test('در خرید، حد سود بالاتر و حد ضرر پایین‌تر از قیمت حال است', () => {
  assert.equal(priceAtPercent(10_000_000, 2, 'BUY', 'profit'), 10_200_000);
  assert.equal(priceAtPercent(10_000_000, 1, 'BUY', 'loss'), 9_900_000);
});

test('در فروش، جهت حد سود و ضرر خودکار برعکس می‌شود', () => {
  assert.equal(priceAtPercent(10_000_000, 2, 'SELL', 'profit'), 9_800_000);
  assert.equal(priceAtPercent(10_000_000, 1, 'SELL', 'loss'), 10_100_000);
});

test('درصد یا قیمت نامعتبر، سطح خروج نمی‌سازد', () => {
  assert.equal(priceAtPercent(0, 2, 'BUY', 'profit'), undefined);
  assert.equal(priceAtPercent(10_000_000, 0, 'BUY', 'profit'), undefined);
  assert.equal(priceAtPercent(10_000_000, Number.NaN, 'BUY', 'loss'), undefined);
});

test('برای قیمت دلاری می‌توان دقت اعشار را حفظ کرد', () => {
  assert.equal(priceAtPercent(4056.28, 1, 'BUY', 'profit', 2), 4096.84);
  assert.equal(priceAtPercent(4056.28, 1, 'SELL', 'loss', 2), 4096.84);
});

test('فاصله‌ی قیمت به درصد قابل تبدیل است', () => {
  assert.equal(percentAtPrice(4000, 4040), 1);
  assert.equal(percentAtPrice(4000, 3980), 0.5);
  assert.equal(percentAtPrice(0, 100), undefined);
});
