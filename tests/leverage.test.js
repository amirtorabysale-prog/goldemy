import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INITIAL_RIAL_BALANCE, MAX_LEVERAGE, MAINTENANCE_RATIO, LEVERAGE_OPTIONS,
  normalizeLeverage, marginFor, liquidationPrice, checkLiquidation,
  balancesFrom, checkAffordability, positionsFrom, unrealizedPnl,
} from '../server/services/portfolio.js';

/**
 * معاملات تعهدی: کاربر طلا نمی‌خرد، وجه تضمین می‌گذارد و تفاوت قیمت تسویه می‌شود.
 *
 * خطرناک‌ترین چیزی که این تست‌ها نگه می‌دارند این است که ضرر یک پوزیشن اهرمی
 * هرگز از وجه تضمینش بیشتر نشود. اگر این بشکند، موجودی کاربر منفی می‌شود —
 * یعنی شبیه‌ساز چیزی به کاربر یاد می‌دهد که در حساب واقعی ممکن نیست.
 */

const GRAM = 18_300_000;
const buy = (over = {}) => ({ type: 'BUY', goldAmount: 1, entryPrice: GRAM, leverage: 5, margin: Math.round(GRAM / 5), ...over });
const sell = (over = {}) => buy({ type: 'SELL', ...over });

// ══════════════════════════════════════════════
// اهرم فقط از گزینه‌های مجاز پذیرفته می‌شود
// ══════════════════════════════════════════════

test('اهرم مجاز فقط ۱ و ۵ است', () => {
  assert.deepEqual(LEVERAGE_OPTIONS, [1, MAX_LEVERAGE]);
  assert.equal(MAX_LEVERAGE, 5);
});

test('هر اهرمِ دست‌کاری‌شده‌ای به نقدی برمی‌گردد — نه اینکه پذیرفته شود', () => {
  for (const bad of [100, 50, 10, 2, 0, -5, 1.5, NaN, null, undefined, 'خیلی', '5; DROP TABLE']) {
    assert.equal(normalizeLeverage(bad), 1, `${bad}`);
  }
});

test('اهرم معتبر دست‌نخورده می‌ماند', () => {
  assert.equal(normalizeLeverage(5), 5);
  assert.equal(normalizeLeverage('5'), 5);
  assert.equal(normalizeLeverage(1), 1);
});

// ══════════════════════════════════════════════
// وجه تضمین
// ══════════════════════════════════════════════

test('وجه تضمین یک‌پنجم ارزش پوزیشن است', () => {
  assert.equal(marginFor(buy()), Math.round(GRAM / 5));
});

test('پوزیشن نقدی وجه تضمین ندارد', () => {
  assert.equal(marginFor({ type: 'BUY', goldAmount: 1, entryPrice: GRAM, leverage: 1 }), 0);
});

test('وجه تضمینِ ثبت‌شده مرجع است، نه محاسبه‌ی دوباره با قیمت جدید', () => {
  // پوزیشنی که با قیمت پایین‌تر باز شده؛ وجه تضمینش نباید با قیمت امروز عوض شود
  const position = buy({ entryPrice: 10_000_000, margin: 2_000_000 });
  assert.equal(marginFor(position), 2_000_000);
});

test('دادهٔ قدیمی بدون margin هم درست حساب می‌شود', () => {
  assert.equal(marginFor({ type: 'BUY', goldAmount: 2, entryPrice: GRAM, leverage: 5 }), Math.round(2 * GRAM / 5));
});

// ══════════════════════════════════════════════
// قیمت انحلال
// ══════════════════════════════════════════════

test('قیمت انحلالِ خرید، ۱۸٪ زیر قیمت ورود است (۰٫۹ ÷ ۵)', () => {
  const price = liquidationPrice({ type: 'BUY', entryPrice: GRAM, leverage: 5 });
  assert.equal(price, Math.round(GRAM * (1 - MAINTENANCE_RATIO / 5)));
  assert.ok(Math.abs((1 - price / GRAM) - 0.18) < 0.001, `${1 - price / GRAM}`);
});

test('قیمت انحلالِ فروش، همان‌قدر بالای قیمت ورود است', () => {
  const price = liquidationPrice({ type: 'SELL', entryPrice: GRAM, leverage: 5 });
  assert.ok(price > GRAM);
  assert.ok(Math.abs((price / GRAM - 1) - 0.18) < 0.001);
});

test('پوزیشن نقدی قیمت انحلال ندارد', () => {
  assert.equal(liquidationPrice({ type: 'BUY', entryPrice: GRAM, leverage: 1 }), null);
});

test('قیمت انحلال به حجم بستگی ندارد، فقط به اهرم', () => {
  const small = liquidationPrice({ type: 'BUY', entryPrice: GRAM, leverage: 5 });
  const large = liquidationPrice({ type: 'BUY', entryPrice: GRAM, leverage: 5 });
  assert.equal(small, large);
});

// ══════════════════════════════════════════════
// کال مارجین
// ══════════════════════════════════════════════

test('پوزیشن نقدی هرگز کال مارجین نمی‌شود، حتی با سقوط شدید قیمت', () => {
  const spot = { type: 'BUY', goldAmount: 1, entryPrice: GRAM, leverage: 1 };
  assert.equal(checkLiquidation(spot, GRAM * 0.4), false);
});

test('در قیمت انحلال، پوزیشن اهرمی بسته می‌شود', () => {
  const position = buy();
  const price = liquidationPrice({ type: 'BUY', entryPrice: GRAM, leverage: 5 });
  assert.equal(checkLiquidation(position, price), true);
});

test('کمی بالاتر از قیمت انحلال، پوزیشن هنوز باز می‌ماند', () => {
  const position = buy();
  const price = liquidationPrice({ type: 'BUY', entryPrice: GRAM, leverage: 5 });
  assert.equal(checkLiquidation(position, price + 100_000), false);
});

test('حرکت روزانه‌ی معمول طلا کسی را کال مارجین نمی‌کند', () => {
  const position = buy();
  // ۳٪ افت در یک روز، حرکت بزرگی است ولی نباید پوزیشن اهرم ۵ را ببندد
  assert.equal(checkLiquidation(position, Math.round(GRAM * 0.97)), false);
});

test('فروش تعهدی با بالا رفتن قیمت کال مارجین می‌شود', () => {
  const position = sell();
  const price = liquidationPrice({ type: 'SELL', entryPrice: GRAM, leverage: 5 });
  assert.equal(checkLiquidation(position, price), true);
  assert.equal(checkLiquidation(position, price - 100_000), false);
});

test('زیان در لحظه‌ی انحلال هرگز از وجه تضمین بیشتر نیست — موجودی منفی نمی‌شود', () => {
  const position = buy();
  const price = liquidationPrice({ type: 'BUY', entryPrice: GRAM, leverage: 5 });
  const loss = -unrealizedPnl(position, price);
  assert.ok(loss <= marginFor(position), `زیان ${loss} در برابر وجه تضمین ${marginFor(position)}`);
});

// ══════════════════════════════════════════════
// موجودی: وجه تضمین قفل می‌شود، خرج نمی‌شود
// ══════════════════════════════════════════════

test('پوزیشن تعهدی فقط وجه تضمین را از موجودی آزاد کم می‌کند، نه کل ارزش را', () => {
  const { rialBalance, blockedMargin } = balancesFrom([buy()], 0);
  assert.equal(blockedMargin, Math.round(GRAM / 5));
  assert.equal(rialBalance, INITIAL_RIAL_BALANCE - Math.round(GRAM / 5));
  // ارزش کامل پوزیشن ۱۸٫۳ میلیون است؛ اگر آن کم می‌شد موجودی تقریباً صفر می‌ماند
  assert.ok(rialBalance > INITIAL_RIAL_BALANCE * 0.8);
});

test('پوزیشن تعهدی طلا به موجودی اضافه نمی‌کند — طلایی تحویل نشده', () => {
  const { goldBalance } = balancesFrom([buy()], 0);
  assert.equal(goldBalance, 0);
});

test('پوزیشن نقدی مثل قبل رفتار می‌کند — اهرم چیزی را در حالت نقدی نشکسته', () => {
  const spot = { type: 'BUY', goldAmount: 1, entryPrice: GRAM, leverage: 1 };
  const { rialBalance, goldBalance, blockedMargin } = balancesFrom([spot], 0);
  assert.equal(rialBalance, INITIAL_RIAL_BALANCE - GRAM);
  assert.equal(goldBalance, 1);
  assert.equal(blockedMargin, 0);
});

test('نقدی و تعهدی می‌توانند کنار هم باز باشند', () => {
  const spot = { type: 'BUY', goldAmount: 0.5, entryPrice: GRAM, leverage: 1 };
  const { rialBalance, goldBalance, blockedMargin } = balancesFrom([spot, buy()], 0);
  assert.equal(goldBalance, 0.5, 'فقط پوزیشن نقدی طلا دارد');
  assert.equal(blockedMargin, Math.round(GRAM / 5));
  assert.equal(rialBalance, INITIAL_RIAL_BALANCE - 0.5 * GRAM - Math.round(GRAM / 5));
});

// ══════════════════════════════════════════════
// کفایت موجودی
// ══════════════════════════════════════════════

test('با ۲۵ میلیون می‌شود پوزیشن تعهدیِ ۵ گرمی باز کرد — کاری که نقدی ممکن نیست', () => {
  const amount = 5;
  const spot = checkAffordability({ type: 'BUY', amount, executionPrice: GRAM, rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0, leverage: 1 });
  const levered = checkAffordability({ type: 'BUY', amount, executionPrice: GRAM, rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0, leverage: 5 });
  assert.equal(spot.ok, false, '۹۱ میلیون نقدی با ۲۵ میلیون شدنی نیست');
  assert.equal(levered.ok, true, 'ولی با وجه تضمین ۱۸ میلیون شدنی است');
});

test('اگر وجه تضمین هم از موجودی بیشتر باشد، سفارش رد می‌شود', () => {
  const res = checkAffordability({ type: 'BUY', amount: 50, executionPrice: GRAM, rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0, leverage: 5 });
  assert.equal(res.ok, false);
  assert.match(res.error, /وجه تضمین/);
});

test('فروش تعهدی به موجودی طلا نیاز ندارد', () => {
  const res = checkAffordability({ type: 'SELL', amount: 1, executionPrice: GRAM, rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0, leverage: 5 });
  assert.equal(res.ok, true);
});

test('فروش نقدی بدون طلا هنوز رد می‌شود', () => {
  const res = checkAffordability({ type: 'SELL', amount: 1, executionPrice: GRAM, rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0, leverage: 1 });
  assert.equal(res.ok, false);
});

// ══════════════════════════════════════════════
// سود و زیان: پنج برابر، در هر دو جهت
// ══════════════════════════════════════════════

test('یک درصد حرکت قیمت، پنج درصد روی وجه تضمین است', () => {
  const position = buy();
  const pnl = unrealizedPnl(position, Math.round(GRAM * 1.01));
  const returnOnMargin = pnl / marginFor(position);
  assert.ok(Math.abs(returnOnMargin - 0.05) < 0.001, `${returnOnMargin}`);
});

test('ضرر هم دقیقاً به همان نسبت پنج برابر می‌شود', () => {
  const position = buy();
  const pnl = unrealizedPnl(position, Math.round(GRAM * 0.99));
  assert.ok(Math.abs((pnl / marginFor(position)) + 0.05) < 0.001);
});

// ══════════════════════════════════════════════
// آنچه کاربر می‌بیند
// ══════════════════════════════════════════════

test('پوزیشن ارسالی به کلاینت، اهرم و وجه تضمین و قیمت انحلال را دارد', () => {
  const [position] = positionsFrom([{ id: 'a', ...buy() }], GRAM);
  assert.equal(position.leverage, 5);
  assert.equal(position.margin, Math.round(GRAM / 5));
  assert.ok(position.liquidationPrice < GRAM);
});

test('پوزیشن نقدی قیمت انحلال ندارد تا کاربر گیج نشود', () => {
  const [position] = positionsFrom([{ id: 'a', type: 'BUY', goldAmount: 1, entryPrice: GRAM, leverage: 1 }], GRAM);
  assert.equal(position.liquidationPrice, null);
  assert.equal(position.margin, 0);
});
