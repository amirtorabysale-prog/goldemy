import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FREE_DAILY_ANALYSES, formatHoldingTime, describeChartContext, describeTrade, checkQuota,
} from '../server/services/tradeAnalysis.js';

// ══════════════════════════════════════════════
// سهمیه — پایه‌ی اشتراک آینده
// ══════════════════════════════════════════════

test('کاربر با سهمیه‌ی مصرف‌نشده اجازه دارد', () => {
  const q = checkQuota(0);
  assert.equal(q.allowed, true);
  assert.equal(q.remaining, FREE_DAILY_ANALYSES);
  assert.equal(q.limit, FREE_DAILY_ANALYSES);
});

test('با پر شدن سهمیه، اجازه گرفته می‌شود', () => {
  assert.equal(checkQuota(FREE_DAILY_ANALYSES).allowed, false);
  assert.equal(checkQuota(FREE_DAILY_ANALYSES).remaining, 0);
});

test('مصرف بیشتر از سهمیه، باقی‌مانده را منفی نمی‌کند', () => {
  const q = checkQuota(FREE_DAILY_ANALYSES + 5);
  assert.equal(q.allowed, false);
  assert.equal(q.remaining, 0);
});

test('سهمیه‌ی دلخواه (پلن اشتراک) قابل تنظیم است', () => {
  const q = checkQuota(3, 20);
  assert.equal(q.allowed, true);
  assert.equal(q.remaining, 17);
  assert.equal(q.limit, 20);
});

// ══════════════════════════════════════════════
// مدت نگه‌داری
// ══════════════════════════════════════════════

test('مدت نگه‌داری به زبان آدمیزاد نوشته می‌شود', () => {
  const t0 = new Date('2026-08-10T10:00:00Z');
  assert.match(formatHoldingTime(t0, new Date('2026-08-10T10:00:30Z')), /30 ثانیه/);
  assert.match(formatHoldingTime(t0, new Date('2026-08-10T10:05:00Z')), /5 دقیقه/);
  assert.match(formatHoldingTime(t0, new Date('2026-08-10T12:30:00Z')), /2 ساعت و 30 دقیقه/);
});

test('زمان ناقص باعث خطا نمی‌شود', () => {
  assert.equal(formatHoldingTime(null, new Date()), 'نامشخص');
  assert.equal(formatHoldingTime(new Date(), null), 'نامشخص');
});

// ══════════════════════════════════════════════
// بافتار چارت — داده‌ای که کلاینت گزارش می‌دهد
// ══════════════════════════════════════════════

test('وقتی کاربر چیزی رسم نکرده، صادقانه گفته می‌شود', () => {
  assert.match(describeChartContext({}), /چیزی رسم نکرده/);
});

test('تایم‌فریم و تعداد کندل و رسم‌ها در توضیح می‌آیند', () => {
  const text = describeChartContext({ timeframe: 15, visibleCandles: 120, hlines: [84000000], trendCount: 2 });
  assert.match(text, /15 دقیقه/);
  assert.match(text, /120 کندل/);
  assert.match(text, /84,000,000/);
  assert.match(text, /2 خط روند/);
});

test('ورودی غول‌پیکر از کلاینت محدود می‌شود (پرامپت پر نشود)', () => {
  const many = Array.from({ length: 500 }, (_, i) => 80_000_000 + i);
  const text = describeChartContext({ hlines: many, visibleCandles: 99999, trendCount: 9999 });
  // فقط ۱۰ سطح اول
  assert.equal(text.split('،').length <= 10, true);
  assert.match(text, /5000 کندل/, 'تعداد کندل باید سقف بخورد');
  assert.match(text, /50 خط روند/, 'تعداد خط روند باید سقف بخورد');
});

test('مقادیر نامعتبر نادیده گرفته می‌شوند، نه اینکه خطا بدهند', () => {
  const text = describeChartContext({
    timeframe: 'abc', visibleCandles: NaN, hlines: 'not-array', trendCount: null,
    tools: 'not-array', notes: 42,
  });
  assert.match(text, /چیزی رسم نکرده/);
});

test('ابزارهای به‌کاررفته با نام فارسی و تعداد گزارش می‌شوند', () => {
  const text = describeChartContext({ tools: ['fib', 'trend', 'trend', 'rect'] });
  assert.match(text, /فیبوناچی \(1\)/);
  assert.match(text, /خط روند \(2\)/);
  assert.match(text, /ناحیه \(1\)/);
});

test('ابزار ناشناخته از سمت کلاینت نادیده گرفته می‌شود', () => {
  const text = describeChartContext({ tools: ['fib', 'یک‌چیز‌جعلی', 123, null] });
  assert.match(text, /فیبوناچی \(1\)/);
  assert.ok(!text.includes('جعلی'));
});

test('یادداشت‌های روی چارت منتقل می‌شوند ولی محدود می‌مانند', () => {
  const many = Array.from({ length: 20 }, (_, i) => `یادداشت ${i}`);
  const text = describeChartContext({ notes: many });
  assert.match(text, /یادداشت 0/);
  // فقط پنج تای اول
  assert.ok(!text.includes('یادداشت 9'), 'تعداد یادداشت‌ها باید سقف بخورد');
});

test('یادداشت خالی، سطرِ بی‌معنا نمی‌سازد', () => {
  assert.match(describeChartContext({ notes: ['  ', ''] }), /چیزی رسم نکرده/);
});

// ══════════════════════════════════════════════
// خلاصه‌ی معامله
// ══════════════════════════════════════════════

const baseTrade = {
  type: 'BUY', goldAmount: 0.5, entryPrice: 84_000_000, exitPrice: 84_840_000,
  pnl: 420_000, createdAt: new Date('2026-08-10T10:00:00Z'), closedAt: new Date('2026-08-10T10:20:00Z'),
  takeProfit: null, stopLoss: null, isFomo: false, isRevenge: false,
};

test('خلاصه شامل ورود و خروج و نتیجه و مدت است', () => {
  const text = describeTrade(baseTrade, null);
  assert.match(text, /خرید/);
  assert.match(text, /84,000,000/);
  assert.match(text, /84,840,000/);
  assert.match(text, /سود/);
  assert.match(text, /20 دقیقه/);
});

test('درصد حرکت قیمت محاسبه می‌شود', () => {
  const text = describeTrade(baseTrade, null);
  assert.match(text, /1\.00٪/, 'حرکت از ۸۴ به ۸۴٫۸۴ میلیون یعنی یک درصد');
});

test('نبودِ حد سود و ضرر صریحاً گفته می‌شود — چون خودش یک نقد است', () => {
  const text = describeTrade(baseTrade, null);
  assert.match(text, /حد سود تعیین‌شده: نداشت/);
  assert.match(text, /حد ضرر تعیین‌شده: نداشت/);
});

test('برچسب‌های رفتاری و امتیاز دقت به مربی منتقل می‌شوند', () => {
  const text = describeTrade({ ...baseTrade, isFomo: true, isRevenge: true });
  assert.match(text, /احساسی/);
  assert.match(text, /انتقام‌جویانه/);
  // مربی باید همان عددی را ببیند که کاربر روی صفحه می‌بیند، وگرنه تحلیلش با
  // نمره‌ی سایت در تناقض می‌افتد.
  assert.match(text, /امتیاز دقتِ محاسبه‌شده/);
  assert.match(text, /بزرگ‌ترین امتیازِ ازدست‌رفته/);
});

test('معامله‌ی زیان‌ده به‌عنوان زیان توصیف می‌شود', () => {
  const text = describeTrade({ ...baseTrade, exitPrice: 83_000_000, pnl: -500_000 }, null);
  assert.match(text, /زیان/);
  assert.ok(!text.includes('نتیجه: سود'));
});
