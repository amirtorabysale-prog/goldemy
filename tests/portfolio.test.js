import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INITIAL_RIAL_BALANCE, MIN_ORDER_AMOUNT, MAX_ORDER_AMOUNT,
  normalizeAmount, validateOrder, checkPriceLimit,
  unrealizedPnl, balancesFrom, positionsFrom, checkAffordability, computePortfolio,
  validateTpSl, checkTpSlTrigger,
} from '../server/services/portfolio.js';

// قیمت هر گرم — واحد معامله از مثقال به گرم تغییر کرد، پس نمونه‌ی قیمتِ
// تست‌ها هم باید در همان مقیاس باشد وگرنه سنجه‌ی «توان خرید» بی‌معنا می‌شود.
const MAZNE = 18_380_000;

// ══════════════════════════════════════════════
// اعتبارسنجی سفارش
// ══════════════════════════════════════════════

test('نوع سفارش فقط BUY یا SELL است', () => {
  assert.equal(validateOrder({ type: 'BUY', amount: 1 }).ok, true);
  assert.equal(validateOrder({ type: 'SELL', amount: 1 }).ok, true);
  assert.equal(validateOrder({ type: 'STEAL', amount: 1 }).ok, false);
  assert.equal(validateOrder({ type: undefined, amount: 1 }).ok, false);
});

test('حجم‌های نامعتبر و خارج از بازه رد می‌شوند', () => {
  assert.equal(validateOrder({ type: 'BUY', amount: 0 }).ok, false);
  assert.equal(validateOrder({ type: 'BUY', amount: -5 }).ok, false);
  assert.equal(validateOrder({ type: 'BUY', amount: null }).ok, false);
  assert.equal(validateOrder({ type: 'BUY', amount: NaN }).ok, false);
  assert.equal(validateOrder({ type: 'BUY', amount: MIN_ORDER_AMOUNT / 2 }).ok, false);
  assert.equal(validateOrder({ type: 'BUY', amount: MAX_ORDER_AMOUNT + 1 }).ok, false);
  assert.equal(validateOrder({ type: 'BUY', amount: MAX_ORDER_AMOUNT }).ok, true);
});

test('حجم تا دو رقم اعشار گرد می‌شود و ورودی غیرعددی null می‌دهد', () => {
  assert.equal(normalizeAmount('1.239'), 1.24);
  assert.equal(normalizeAmount(2), 2);
  assert.equal(normalizeAmount('abc'), null);
  assert.equal(normalizeAmount(undefined), null);
});

// ══════════════════════════════════════════════
// محافظ لغزش قیمت — جایگزین قیمت ارسالی کلاینت
// ══════════════════════════════════════════════

test('نبودِ سقف قیمت یعنی سفارش بازار و همیشه قابل قبول است', () => {
  assert.equal(checkPriceLimit({ type: 'BUY', executionPrice: MAZNE }).ok, true);
  assert.equal(checkPriceLimit({ type: 'BUY', executionPrice: MAZNE, limitPrice: null }).ok, true);
});

test('خرید وقتی بازار از سقف کاربر بالاتر باشد رد می‌شود', () => {
  assert.equal(checkPriceLimit({ type: 'BUY', executionPrice: MAZNE, limitPrice: MAZNE - 1 }).ok, false);
  assert.equal(checkPriceLimit({ type: 'BUY', executionPrice: MAZNE, limitPrice: MAZNE }).ok, true);
  assert.equal(checkPriceLimit({ type: 'BUY', executionPrice: MAZNE, limitPrice: MAZNE + 1 }).ok, true);
});

test('فروش وقتی بازار از کف کاربر پایین‌تر باشد رد می‌شود', () => {
  assert.equal(checkPriceLimit({ type: 'SELL', executionPrice: MAZNE, limitPrice: MAZNE + 1 }).ok, false);
  assert.equal(checkPriceLimit({ type: 'SELL', executionPrice: MAZNE, limitPrice: MAZNE }).ok, true);
  assert.equal(checkPriceLimit({ type: 'SELL', executionPrice: MAZNE, limitPrice: MAZNE - 1 }).ok, true);
});

test('سقف قیمت نامعتبر رد می‌شود و به صفر یا منفی تکیه نمی‌کند', () => {
  assert.equal(checkPriceLimit({ type: 'BUY', executionPrice: MAZNE, limitPrice: 0 }).ok, false);
  assert.equal(checkPriceLimit({ type: 'BUY', executionPrice: MAZNE, limitPrice: -1 }).ok, false);
  assert.equal(checkPriceLimit({ type: 'BUY', executionPrice: MAZNE, limitPrice: 'abc' }).ok, false);
});

// ══════════════════════════════════════════════
// حد سود / حد ضرر
// ══════════════════════════════════════════════

test('نبودِ TP/SL یعنی هر دو null و اعتبارسنجی موفق است', () => {
  const result = validateTpSl({ type: 'BUY', executionPrice: MAZNE });
  assert.equal(result.ok, true);
  assert.equal(result.takeProfit, null);
  assert.equal(result.stopLoss, null);
});

test('در خرید، حد سود باید بالاتر و حد ضرر باید پایین‌تر از قیمت ورود باشد', () => {
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, takeProfit: MAZNE + 1_000_000 }).ok, true);
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, takeProfit: MAZNE - 1_000_000 }).ok, false);
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, takeProfit: MAZNE }).ok, false);
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, stopLoss: MAZNE - 1_000_000 }).ok, true);
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, stopLoss: MAZNE + 1_000_000 }).ok, false);
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, stopLoss: MAZNE }).ok, false);
});

test('در فروش، جهت TP/SL برعکس خرید است', () => {
  assert.equal(validateTpSl({ type: 'SELL', executionPrice: MAZNE, takeProfit: MAZNE - 1_000_000 }).ok, true);
  assert.equal(validateTpSl({ type: 'SELL', executionPrice: MAZNE, takeProfit: MAZNE + 1_000_000 }).ok, false);
  assert.equal(validateTpSl({ type: 'SELL', executionPrice: MAZNE, stopLoss: MAZNE + 1_000_000 }).ok, true);
  assert.equal(validateTpSl({ type: 'SELL', executionPrice: MAZNE, stopLoss: MAZNE - 1_000_000 }).ok, false);
});

test('مقادیر نامعتبر TP/SL رد می‌شوند', () => {
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, takeProfit: 'abc' }).ok, false);
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, takeProfit: -1 }).ok, false);
  assert.equal(validateTpSl({ type: 'BUY', executionPrice: MAZNE, stopLoss: 0 }).ok, false);
});

test('checkTpSlTrigger برای خرید: رسیدن به سقف یا کف را تشخیص می‌دهد', () => {
  const args = { type: 'BUY', takeProfit: MAZNE + 1_000_000, stopLoss: MAZNE - 1_000_000 };
  assert.equal(checkTpSlTrigger({ ...args, currentPrice: MAZNE }), null);
  assert.equal(checkTpSlTrigger({ ...args, currentPrice: MAZNE + 1_000_000 }), 'takeProfit');
  assert.equal(checkTpSlTrigger({ ...args, currentPrice: MAZNE + 2_000_000 }), 'takeProfit');
  assert.equal(checkTpSlTrigger({ ...args, currentPrice: MAZNE - 1_000_000 }), 'stopLoss');
  assert.equal(checkTpSlTrigger({ ...args, currentPrice: MAZNE - 2_000_000 }), 'stopLoss');
});

test('checkTpSlTrigger برای فروش: جهت برعکس است', () => {
  const args = { type: 'SELL', takeProfit: MAZNE - 1_000_000, stopLoss: MAZNE + 1_000_000 };
  assert.equal(checkTpSlTrigger({ ...args, currentPrice: MAZNE }), null);
  assert.equal(checkTpSlTrigger({ ...args, currentPrice: MAZNE - 1_000_000 }), 'takeProfit');
  assert.equal(checkTpSlTrigger({ ...args, currentPrice: MAZNE + 1_000_000 }), 'stopLoss');
});

test('checkTpSlTrigger فقط سطح تنظیم‌شده را بررسی می‌کند', () => {
  assert.equal(checkTpSlTrigger({ type: 'BUY', takeProfit: null, stopLoss: null, currentPrice: MAZNE + 10 }), null);
  assert.equal(checkTpSlTrigger({ type: 'BUY', takeProfit: MAZNE, stopLoss: null, currentPrice: MAZNE }), 'takeProfit');
});

test('اگر هر دو هم‌زمان برخورد کنند، حد ضرر اولویت دارد (محافظه‌کارانه‌تر)', () => {
  // جهش بزرگ قیمت که همزمان از هر دو سطح رد شده — سناریوی نادر ولی ممکن
  const result = checkTpSlTrigger({
    type: 'BUY', takeProfit: MAZNE + 1_000_000, stopLoss: MAZNE - 1_000_000, currentPrice: MAZNE - 5_000_000,
  });
  assert.equal(result, 'stopLoss');
});

// ══════════════════════════════════════════════
// سود و زیان
// ══════════════════════════════════════════════

test('سود خرید با بالا رفتن قیمت مثبت و با پایین آمدن منفی است', () => {
  const buy = { type: 'BUY', entryPrice: 79_000_000, goldAmount: 2 };
  assert.equal(unrealizedPnl(buy, 80_000_000), 2_000_000);
  assert.equal(unrealizedPnl(buy, 78_000_000), -2_000_000);
  assert.equal(unrealizedPnl(buy, 79_000_000), 0);
});

test('سود فروش دقیقاً برعکس خرید است', () => {
  const sell = { type: 'SELL', entryPrice: 79_000_000, goldAmount: 2 };
  assert.equal(unrealizedPnl(sell, 80_000_000), -2_000_000);
  assert.equal(unrealizedPnl(sell, 78_000_000), 2_000_000);
});

test('محاسبه با هر دو شکل حجم کار می‌کند (goldAmount در دیتابیس، amount در پوزیشن)', () => {
  const fromDb = { type: 'BUY', entryPrice: 100, goldAmount: 3 };
  const fromClient = { type: 'BUY', entryPrice: 100, amount: 3 };
  assert.equal(unrealizedPnl(fromDb, 110), unrealizedPnl(fromClient, 110));
});

// ══════════════════════════════════════════════
// موجودی
// ══════════════════════════════════════════════

test('حساب بدون معامله دقیقاً موجودی اولیه دارد', () => {
  assert.deepEqual(balancesFrom([], 0), { rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0, blockedMargin: 0 });
});

test('خرید باز پول را کم و طلا را زیاد می‌کند', () => {
  const { rialBalance, goldBalance } = balancesFrom(
    [{ type: 'BUY', goldAmount: 2, entryPrice: 79_000_000 }], 0
  );
  assert.equal(rialBalance, INITIAL_RIAL_BALANCE - 158_000_000);
  assert.equal(goldBalance, 2);
});

test('فروش باز پول را زیاد و طلا را منفی می‌کند', () => {
  const { rialBalance, goldBalance } = balancesFrom(
    [{ type: 'SELL', goldAmount: 1, entryPrice: 79_000_000 }], 0
  );
  assert.equal(rialBalance, INITIAL_RIAL_BALANCE + 79_000_000);
  assert.equal(goldBalance, -1);
});

test('سود معاملات بسته‌شده به موجودی اضافه و زیان کم می‌شود', () => {
  assert.equal(balancesFrom([], 5_000_000).rialBalance, INITIAL_RIAL_BALANCE + 5_000_000);
  assert.equal(balancesFrom([], -5_000_000).rialBalance, INITIAL_RIAL_BALANCE - 5_000_000);
});

test('سفارش گران‌تر از موجودی رد می‌شود', () => {
  const args = { type: 'BUY', executionPrice: MAZNE, rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0 };
  assert.equal(checkAffordability({ ...args, amount: 1 }).ok, true);   // ~۱۸٫۴ میلیون از ۲۵ میلیون
  assert.equal(checkAffordability({ ...args, amount: 2 }).ok, false);  // ~۳۶٫۸ میلیون — بیشتر از موجودی
});

test('فروش بیش از موجودی طلا رد می‌شود', () => {
  const args = { type: 'SELL', executionPrice: MAZNE, rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 2 };
  assert.equal(checkAffordability({ ...args, amount: 2 }).ok, true);
  assert.equal(checkAffordability({ ...args, amount: 2.1 }).ok, false);
});

// ══════════════════════════════════════════════
// رگرسیون: همان حفره‌ای که T1 بست
// ══════════════════════════════════════════════

test('رگرسیون — قیمت ورودِ ساختگی دیگر نمی‌تواند سود بسازد، چون قیمت اجرا از اوراکل می‌آید', () => {
  // کاربر مخرب عدد ۱ را به‌عنوان قیمت می‌فرستد. سرور آن را فقط به‌عنوان سقف قیمت می‌بیند.
  const forgedPrice = 1;
  const oraclePrice = MAZNE;

  const guard = checkPriceLimit({ type: 'BUY', executionPrice: oraclePrice, limitPrice: forgedPrice });
  assert.equal(guard.ok, false, 'خرید با سقف ۱ تومان باید رد شود، نه اینکه با قیمت ۱ ثبت شود');

  // و اگر اصلاً سقفی نفرستد، سفارش با قیمت اوراکل اجرا می‌شود — نه با عدد او.
  const affordability = checkAffordability({
    type: 'BUY', amount: 50_000, executionPrice: oraclePrice,
    rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0,
  });
  assert.equal(affordability.ok, false, 'حجم بزرگ با قیمت واقعی باید به‌خاطر کمبود موجودی رد شود');
});

test('پوزیشن‌ها با قیمت اوراکل ارزش‌گذاری می‌شوند، نه قیمت دلخواه', () => {
  const positions = positionsFrom([{ id: 't1', type: 'BUY', goldAmount: 1, entryPrice: MAZNE }], MAZNE + 1_000_000);
  assert.equal(positions.length, 1);
  assert.equal(positions[0].pnl, 1_000_000);
  assert.equal(positions[0].amount, 1);
  assert.equal(positions[0].takeProfit, null);
  assert.equal(positions[0].stopLoss, null);
});

test('positionsFrom مقادیر TP/SL موجود در معامله را عبور می‌دهد', () => {
  const positions = positionsFrom(
    [{ id: 't1', type: 'BUY', goldAmount: 1, entryPrice: MAZNE, takeProfit: MAZNE + 1_000_000, stopLoss: MAZNE - 1_000_000 }],
    MAZNE
  );
  assert.equal(positions[0].takeProfit, MAZNE + 1_000_000);
  assert.equal(positions[0].stopLoss, MAZNE - 1_000_000);
});

// ══════════════════════════════════════════════
// computePortfolio با کلاینت ساختگی (بدون دیتابیس)
// ══════════════════════════════════════════════

test('computePortfolio معاملات باز و مجموع سود بسته‌شده را با هم ترکیب می‌کند', async () => {
  const fakeClient = {
    trade: {
      findMany: async () => [{ id: 'a', type: 'BUY', goldAmount: 1, entryPrice: 70_000_000 }],
      aggregate: async () => ({ _sum: { pnl: 3_000_000 } }),
    },
  };

  const portfolio = await computePortfolio(fakeClient, 'user-1', 79_000_000);

  assert.equal(portfolio.totalClosedPnl, 3_000_000);
  assert.equal(portfolio.rialBalance, INITIAL_RIAL_BALANCE + 3_000_000 - 70_000_000);
  assert.equal(portfolio.goldBalance, 1);
  assert.equal(portfolio.positions[0].pnl, 9_000_000);
});

test('حساب بدون هیچ معامله‌ی بسته‌شده، مجموع سود صفر می‌گیرد (نه null)', async () => {
  const fakeClient = {
    trade: {
      findMany: async () => [],
      aggregate: async () => ({ _sum: { pnl: null } }),
    },
  };
  const portfolio = await computePortfolio(fakeClient, 'user-1', MAZNE);
  assert.equal(portfolio.totalClosedPnl, 0);
  assert.equal(portfolio.rialBalance, INITIAL_RIAL_BALANCE);
});
