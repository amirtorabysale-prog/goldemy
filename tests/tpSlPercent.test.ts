import test from 'node:test';
import assert from 'node:assert/strict';

import { priceAtPercent } from '../src/trading/tpSl.ts';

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
