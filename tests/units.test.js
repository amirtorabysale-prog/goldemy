import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INITIAL_RIAL_BALANCE, GRAMS_PER_MESGHAL, MIN_ORDER_AMOUNT, UNIT_LABEL,
  gramPriceFromMazne, validateOrder, balancesFrom, normalizeAmount,
} from '../server/services/portfolio.js';
import { dropOutOfScaleCandles } from '../server/services/candleStore.js';

/**
 * واحد معامله از مثقال به گرم رفت و سرمایه‌ی اولیه از ۲۵۰ به ۲۵ میلیون.
 *
 * مهم‌ترین چیزی که این تست‌ها نگه می‌دارند این است: «ارزش معامله» زیر تبدیل
 * واحد دست‌نخورده می‌ماند. اگر این بشکند، مهاجرت داده‌ی کاربران، موجودی‌ها را
 * خراب می‌کند — و برخلاف یک باگ رابط کاربری، برگشت‌پذیر نیست.
 */

import { convertTrade, convertCandle, ACCOUNT_SCALE } from '../server/services/unitMigration.js';

// ══════════════════════════════════════════════
// قیمت هر گرم
// ══════════════════════════════════════════════

test('قیمت گرم از مظنه تقسیم بر ۴٫۶۰۸۳ می‌آید', () => {
  assert.equal(gramPriceFromMazne(84_702_000), Math.round(84_702_000 / GRAMS_PER_MESGHAL));
});

test('قیمت گرم حدوداً یک‌پنجمِ مظنه است — عددی که کاربر انتظارش را دارد', () => {
  const gram = gramPriceFromMazne(84_702_000);
  assert.ok(gram > 18_000_000 && gram < 18_600_000, `${gram}`);
});

test('با یک‌دهمِ گرم می‌شود معامله کرد، و رقمش چند میلیون است نه ده‌ها میلیون', () => {
  const gram = gramPriceFromMazne(84_702_000);
  const smallest = gram * MIN_ORDER_AMOUNT;
  assert.ok(smallest < 2_000_000, `کوچک‌ترین معامله ${smallest} تومان`);
});

test('مظنه‌ی نامعتبر، قیمت منفی یا NaN نمی‌سازد', () => {
  assert.equal(gramPriceFromMazne(0), 0);
  assert.equal(gramPriceFromMazne(-5), 0);
  assert.equal(gramPriceFromMazne('چیزی'), 0);
  assert.equal(gramPriceFromMazne(undefined), 0);
});

// ══════════════════════════════════════════════
// سرمایه و واحد
// ══════════════════════════════════════════════

test('سرمایه‌ی اولیه ۲۵ میلیون تومان است', () => {
  assert.equal(INITIAL_RIAL_BALANCE, 25_000_000);
});

test('واحد گرم است و حداقل سفارش یک‌دهمِ گرم', () => {
  assert.equal(UNIT_LABEL, 'گرم');
  assert.equal(MIN_ORDER_AMOUNT, 0.1);
});

test('پیام خطای حداقل حجم، واحد درست را می‌گوید', () => {
  const res = validateOrder({ type: 'BUY', amount: 0.05 });
  assert.equal(res.ok, false);
  assert.match(res.error, /گرم/);
  assert.ok(!res.error.includes('مثقال'));
});

test('با ۲۵ میلیون سرمایه، کاربر بیش از یک گرم می‌تواند بخرد', () => {
  const gram = gramPriceFromMazne(84_702_000);
  assert.ok(INITIAL_RIAL_BALANCE / gram > 1.3, `${INITIAL_RIAL_BALANCE / gram} گرم`);
});

// ══════════════════════════════════════════════
// تبدیل مثقال → گرم: ارزش معامله نباید عوض شود
// ══════════════════════════════════════════════

/**
 * ⚠️ عمداً کپیِ محلی نیست: خودِ تابعی که مهاجرت واقعی از آن استفاده می‌کند
 * صدا زده می‌شود. نسخه‌ی قبلی این تست یک کپی داشت، یعنی می‌توانست سبز بماند
 * در حالی که مهاجرت واقعی عوض شده بود.
 */
const migrateTrade = convertTrade;

test('ارزش معامله بعد از تبدیل، دقیقاً یک‌دهمِ قبل است', () => {
  const before = { goldAmount: 1, entryPrice: 84_702_000, type: 'BUY', pnl: 0 };
  const after = migrateTrade(before);

  const valueBefore = before.goldAmount * before.entryPrice;
  const valueAfter = after.goldAmount * after.entryPrice;

  // فقط به‌خاطر گرد کردن، اختلاف ناچیزی مجاز است
  const ratio = valueAfter / (valueBefore / ACCOUNT_SCALE);
  assert.ok(Math.abs(ratio - 1) < 0.001, `نسبت ${ratio}`);
});

test('یک مثقال به ۴٫۶۰۸۳ گرم تبدیل می‌شود (و بعد یک‌دهم)', () => {
  const after = migrateTrade({ goldAmount: 1, entryPrice: 84_702_000 });
  assert.ok(Math.abs(after.goldAmount - GRAMS_PER_MESGHAL / ACCOUNT_SCALE) < 0.0001, `${after.goldAmount}`);
});

test('حد سود و ضرر هم به مقیاس گرم می‌روند', () => {
  const after = migrateTrade({ goldAmount: 1, entryPrice: 84_000_000, takeProfit: 86_000_000, stopLoss: 82_000_000 });
  assert.equal(after.takeProfit, Math.round(86_000_000 / GRAMS_PER_MESGHAL));
  assert.equal(after.stopLoss, Math.round(82_000_000 / GRAMS_PER_MESGHAL));
  // ترتیبشان نسبت به قیمت ورود باید حفظ شود، وگرنه حد ضرر بالای ورود می‌افتد
  assert.ok(after.stopLoss < after.entryPrice && after.entryPrice < after.takeProfit);
});

test('مقادیر خالیِ حد سود/ضرر دست‌نخورده می‌مانند', () => {
  const after = migrateTrade({ goldAmount: 1, entryPrice: 84_000_000, takeProfit: null, stopLoss: null, exitPrice: null });
  assert.equal(after.takeProfit, null);
  assert.equal(after.stopLoss, null);
  assert.equal(after.exitPrice, null);
});

test('موجودی کاربر بعد از مهاجرت، دقیقاً یک‌دهمِ قبل می‌شود', () => {
  // وضعیت قدیم: سرمایه ۲۵۰ میلیون، یک پوزیشن باز و یک سود بسته‌شده
  const OLD_INITIAL = 250_000_000;
  const openOld = [{ type: 'BUY', goldAmount: 1, entryPrice: 84_702_000 }];
  const closedPnlOld = 5_000_000;
  const oldBalance = OLD_INITIAL + closedPnlOld - openOld[0].goldAmount * openOld[0].entryPrice;

  const openNew = [migrateTrade(openOld[0])];
  const closedPnlNew = Math.round(closedPnlOld / ACCOUNT_SCALE);
  const { rialBalance, goldBalance } = balancesFrom(openNew, closedPnlNew);

  const ratio = rialBalance / (oldBalance / ACCOUNT_SCALE);
  assert.ok(Math.abs(ratio - 1) < 0.001, `${rialBalance} در برابر ${oldBalance / ACCOUNT_SCALE}`);
  // و طلا حالا بر حسب گرم است
  assert.ok(Math.abs(goldBalance - GRAMS_PER_MESGHAL / ACCOUNT_SCALE) < 0.0001, `${goldBalance}`);
});

test('مهاجرت روی معامله‌ی فروش هم همان نسبت را نگه می‌دارد', () => {
  const OLD_INITIAL = 250_000_000;
  const sellOld = { type: 'SELL', goldAmount: 0.5, entryPrice: 84_702_000 };
  const oldBalance = OLD_INITIAL + 0 + sellOld.goldAmount * sellOld.entryPrice;

  const { rialBalance } = balancesFrom([migrateTrade(sellOld)], 0);
  const ratio = rialBalance / (oldBalance / ACCOUNT_SCALE);
  assert.ok(Math.abs(ratio - 1) < 0.001, `${rialBalance}`);
});

test('حساب دست‌نخورده بعد از مهاجرت دقیقاً ۲۵ میلیون می‌شود', () => {
  const { rialBalance, goldBalance } = balancesFrom([], 0);
  assert.equal(rialBalance, 25_000_000);
  assert.equal(goldBalance, 0);
});

// ══════════════════════════════════════════════
// حجم‌های ریز باید قابل ثبت باشند
// ══════════════════════════════════════════════

test('یک‌دهمِ گرم سفارش معتبری است', () => {
  assert.equal(validateOrder({ type: 'BUY', amount: normalizeAmount(0.1) }).ok, true);
});

test('کمتر از یک‌دهمِ گرم رد می‌شود', () => {
  assert.equal(validateOrder({ type: 'BUY', amount: normalizeAmount(0.05) }).ok, false);
});

test('حجم‌های گرمیِ معمول (یک تا چند گرم) معتبرند', () => {
  for (const amount of [0.1, 0.5, 1, 2.5, 10]) {
    assert.equal(validateOrder({ type: 'BUY', amount: normalizeAmount(amount) }).ok, true, `${amount} گرم`);
  }
});

// ══════════════════════════════════════════════
// کندل‌ها: فقط مقیاس عوض می‌شود، شکل نمودار نه
// ══════════════════════════════════════════════

test('تبدیل کندل فقط ضریب واحد را اعمال می‌کند، نه مقیاس حساب', () => {
  const before = { time: 100, open: 84_000_000, high: 85_000_000, low: 83_000_000, close: 84_500_000 };
  const after = convertCandle(before);
  assert.equal(after.open, Math.round(84_000_000 / GRAMS_PER_MESGHAL));
  assert.equal(after.time, 100, 'زمان نباید دست بخورد');
});

test('ترتیب کف/سقف/باز/بسته بعد از تبدیل حفظ می‌شود — شکل کندل عوض نمی‌شود', () => {
  const after = convertCandle({ time: 1, open: 84_000_000, high: 85_000_000, low: 83_000_000, close: 84_500_000 });
  assert.ok(after.low < after.open && after.open < after.close && after.close < after.high);
});

test('نسبت دو کندل بعد از تبدیل ثابت می‌ماند (نمودار کشیده یا فشرده نمی‌شود)', () => {
  const a = convertCandle({ time: 1, open: 84_000_000, high: 84_000_000, low: 84_000_000, close: 84_000_000 });
  const b = convertCandle({ time: 2, open: 88_200_000, high: 88_200_000, low: 88_200_000, close: 88_200_000 });
  // ۵٪ اختلاف قبل، باید ۵٪ بماند
  assert.ok(Math.abs((b.close / a.close) - 1.05) < 0.0001, `${b.close / a.close}`);
});

// ══════════════════════════════════════════════
// تور ایمنی: کندل‌های بازمانده از واحد قبلی
// ══════════════════════════════════════════════

/** پریزمای قلابی که فقط شرط deleteMany را ثبت می‌کند. */
function fakePrisma(rows) {
  return {
    deleted: [],
    marketCandle: {
      deleteMany({ where }) {
        const [gt, lt] = [where.OR[0].close.gt, where.OR[1].close.lt];
        const kept = rows.filter((r) => r.close <= gt && r.close >= lt);
        const count = rows.length - kept.length;
        this.kept = kept;
        return Promise.resolve({ count });
      },
    },
  };
}

test('کندل‌های مقیاس مثقال کنار قیمت گرمی حذف می‌شوند', async () => {
  const live = 18_300_000;
  const rows = [
    { time: 1, close: 84_000_000 },  // مقیاس قدیم — باید برود
    { time: 2, close: 85_000_000 },  // مقیاس قدیم — باید برود
    { time: 3, close: 18_250_000 },  // سالم
    { time: 4, close: 18_400_000 },  // سالم
  ];
  const prisma = fakePrisma(rows);
  const dropped = await dropOutOfScaleCandles(prisma, live);
  assert.equal(dropped, 2);
  assert.deepEqual(prisma.marketCandle.kept.map((r) => r.time), [3, 4]);
});

test('نوسان عادی بازار حذف نمی‌شود — تور ایمنی نباید داده‌ی سالم را بخورد', async () => {
  const live = 18_300_000;
  // حتی ۴۰٪ حرکت هم باید سالم بماند؛ فقط تغییر واحد است که فاصله‌ی چندبرابری می‌سازد
  const rows = [{ time: 1, close: 13_000_000 }, { time: 2, close: 25_000_000 }];
  const prisma = fakePrisma(rows);
  assert.equal(await dropOutOfScaleCandles(prisma, live), 0);
});

test('قیمت مرجع نامعتبر باعث حذف هیچ کندلی نمی‌شود', async () => {
  const prisma = fakePrisma([{ time: 1, close: 84_000_000 }]);
  assert.equal(await dropOutOfScaleCandles(prisma, 0), 0);
  assert.equal(await dropOutOfScaleCandles(prisma, undefined), 0);
});
