import test from 'node:test';
import assert from 'node:assert/strict';

import {
  detectFomo, detectRevenge,
  computeGreedFear, computeDiscipline, computeAvgRiskRatio,
  computeDominantTrait, computeDnaSnapshot,
} from '../server/services/dnaEngine.js';

const INITIAL_BALANCE = 250_000_000;
const t0 = new Date('2026-01-01T10:00:00Z').getTime();
const ms = (offset) => new Date(t0 + offset).toISOString();

const winner = (holdMs, overrides = {}) => ({
  type: 'BUY', goldAmount: 1, entryPrice: 79_000_000, pnl: 1_000_000,
  createdAt: ms(0), closedAt: ms(holdMs), isFomo: false, isRevenge: false, ...overrides,
});
const loser = (overrides = {}) => ({
  type: 'BUY', goldAmount: 1, entryPrice: 79_000_000, pnl: -1_000_000,
  createdAt: ms(0), closedAt: ms(60_000), isFomo: false, isRevenge: false, ...overrides,
});

// ══════════════════════════════════════════════
// تشخیص رویداد لحظه‌ای
// ══════════════════════════════════════════════

test('خرید نزدیک سقف ۲۴ ساعته FOMO تشخیص داده می‌شود', () => {
  assert.equal(detectFomo({ type: 'BUY', entryPrice: 99_600_000, high24h: 100_000_000 }), true);
  assert.equal(detectFomo({ type: 'BUY', entryPrice: 90_000_000, high24h: 100_000_000 }), false);
});

test('فروش هرگز FOMO نیست، حتی نزدیک سقف', () => {
  assert.equal(detectFomo({ type: 'SELL', entryPrice: 99_900_000, high24h: 100_000_000 }), false);
});

test('نبود high24h معتبر باعث false مثبت نمی‌شود', () => {
  assert.equal(detectFomo({ type: 'BUY', entryPrice: 100, high24h: NaN }), false);
});

test('معامله‌ی انتقام‌جویانه: باز شدن سریع پس از یک ضرر', () => {
  const previous = { pnl: -1, closedAt: ms(0) };
  assert.equal(detectRevenge({ previousClosedTrade: previous, openedAt: ms(60_000) }), true);
  assert.equal(detectRevenge({ previousClosedTrade: previous, openedAt: ms(6 * 60_000) }), false);
});

test('معامله‌ی سریع پس از یک سود انتقام‌جویانه نیست', () => {
  const previous = { pnl: 5000, closedAt: ms(0) };
  assert.equal(detectRevenge({ previousClosedTrade: previous, openedAt: ms(1000) }), false);
});

test('بدون معامله‌ی قبلی، انتقام‌جویانه نیست', () => {
  assert.equal(detectRevenge({ previousClosedTrade: null, openedAt: ms(0) }), false);
});

// ══════════════════════════════════════════════
// طمع و ترس
// ══════════════════════════════════════════════

test('کمتر از سه معامله‌ی سودده → نمره‌ی خنثی (۵۰)، نه یک عدد جهنده', () => {
  const result = computeGreedFear([winner(60_000), winner(60_000)]);
  assert.equal(result.greedLevel, 50);
  assert.equal(result.fearLevel, 50);
});

test('نگه‌داشتن طولانی‌مدتِ پوزیشن‌های سودده امتیاز طمع را بالا می‌برد', () => {
  const longHolds = [winner(40 * 60_000), winner(45 * 60_000), winner(50 * 60_000)];
  const result = computeGreedFear(longHolds);
  assert.ok(result.greedLevel > 50, `انتظار greedLevel بالای ۵۰، دریافت شد: ${result.greedLevel}`);
});

test('بستن سریع پوزیشن‌های سودده امتیاز ترس را بالا می‌برد', () => {
  const quickCloses = [winner(5_000), winner(10_000), winner(15_000)];
  const result = computeGreedFear(quickCloses);
  assert.equal(result.fearLevel, 100);
  assert.ok(result.greedLevel < 50, `انتظار greedLevel پایین ۵۰، دریافت شد: ${result.greedLevel}`);
});

test('نگه‌داشتن دقیقاً برابر با زمان مرجع، طمع را خنثی نگه می‌دارد', () => {
  const atReference = [winner(5 * 60_000), winner(5 * 60_000), winner(5 * 60_000)];
  const result = computeGreedFear(atReference);
  assert.equal(result.greedLevel, 50);
});

test('معاملات زیان‌ده در محاسبه‌ی طمع/ترس شرکت نمی‌کنند', () => {
  const mixed = [winner(5 * 60_000), winner(5 * 60_000), winner(5 * 60_000), loser(), loser(), loser()];
  const result = computeGreedFear(mixed);
  assert.equal(result.sampleSize, 3);
});

// ══════════════════════════════════════════════
// انضباط
// ══════════════════════════════════════════════

test('کمتر از سه معامله → انضباط خنثی', () => {
  assert.equal(computeDiscipline([winner(1000), winner(1000)]), 50);
});

test('بدون هیچ معامله‌ی FOMO یا انتقام‌جویانه، انضباط کامل است', () => {
  const clean = [winner(1000), winner(1000), winner(1000), winner(1000)];
  assert.equal(computeDiscipline(clean), 100);
});

test('نیمی از معاملات FOMO یا انتقام‌جویانه، انضباط را نصف می‌کند', () => {
  const half = [
    winner(1000, { isFomo: true }), winner(1000, { isRevenge: true }),
    winner(1000), winner(1000),
  ];
  assert.equal(computeDiscipline(half), 50);
});

// ══════════════════════════════════════════════
// ریسک‌پذیری
// ══════════════════════════════════════════════

test('بدون معامله، ریسک صفر است', () => {
  assert.equal(computeAvgRiskRatio([], INITIAL_BALANCE), 0);
});

test('یک معامله با ۱۰٪ سرمایه، نسبت ۰٫۱ می‌دهد', () => {
  const trade = { goldAmount: 1, entryPrice: INITIAL_BALANCE * 0.1, createdAt: ms(0), closedAt: ms(1000), pnl: 0 };
  const ratio = computeAvgRiskRatio([trade], INITIAL_BALANCE);
  assert.ok(Math.abs(ratio - 0.1) < 1e-9, `انتظار ۰٫۱، دریافت شد: ${ratio}`);
});

test('سود معاملات قبلی، سرمایه‌ی محاسبه‌شده برای معامله‌ی بعدی را بالا می‌برد', () => {
  const first = { goldAmount: 1, entryPrice: 1000, createdAt: ms(0), closedAt: ms(1000), pnl: INITIAL_BALANCE }; // سرمایه را دو برابر می‌کند
  const second = { goldAmount: 1, entryPrice: INITIAL_BALANCE * 0.1, createdAt: ms(2000), closedAt: ms(3000), pnl: 0 };
  const ratios = computeAvgRiskRatio([first, second], INITIAL_BALANCE);
  // میانگین دو نسبت: معامله‌ی اول با سرمایه‌ی اولیه (نسبت ~۰) و معامله‌ی دوم با سرمایه‌ی دوبرابر (نسبت ۰٫۰۵)
  assert.ok(ratios < 0.1, `سود قبلی باید نسبت را کاهش دهد، دریافت شد: ${ratios}`);
});

test('زیان سنگین سرمایه را زیر کف مجاز نمی‌برد (بدون تقسیم بر عدد نامعقول)', () => {
  const trade = {
    goldAmount: 1, entryPrice: 1000,
    createdAt: ms(1000), closedAt: ms(2000), pnl: 0,
  };
  const hugeLoss = { goldAmount: 1, entryPrice: 1, createdAt: ms(0), closedAt: ms(500), pnl: -INITIAL_BALANCE * 10 };
  const ratio = computeAvgRiskRatio([hugeLoss, trade], INITIAL_BALANCE);
  assert.ok(Number.isFinite(ratio) && ratio >= 0, `نسبت باید عددی محدود و غیرمنفی باشد، دریافت شد: ${ratio}`);
});

// ══════════════════════════════════════════════
// برچسب غالب
// ══════════════════════════════════════════════

test('کمتر از سه معامله، برچسب «در حال شکل‌گیری» است', () => {
  assert.equal(computeDominantTrait({ greedLevel: 90, fearLevel: 90, disciplineScore: 10, totalTrades: 2 }), 'در حال شکل‌گیری');
});

test('همه‌چیز نزدیک خنثی، برچسب «متعادل» است', () => {
  assert.equal(computeDominantTrait({ greedLevel: 55, fearLevel: 10, disciplineScore: 60, totalTrades: 10 }), 'متعادل');
});

test('طمع بالا برچسب طمع‌کار می‌دهد', () => {
  assert.equal(computeDominantTrait({ greedLevel: 95, fearLevel: 20, disciplineScore: 70, totalTrades: 10 }), 'طمع‌کار');
});

test('انضباط پایین برچسب احساساتی می‌دهد', () => {
  assert.equal(computeDominantTrait({ greedLevel: 50, fearLevel: 10, disciplineScore: 10, totalTrades: 10 }), 'احساساتی');
});

// ══════════════════════════════════════════════
// خروجی کامل — computeDnaSnapshot
// ══════════════════════════════════════════════

test('بدون هیچ معامله، snapshot مقادیر پیش‌فرض خنثی می‌دهد', () => {
  const snapshot = computeDnaSnapshot([], INITIAL_BALANCE);
  assert.deepEqual(snapshot, {
    totalTrades: 0, winRate: 0, totalPnl: 0, fomoTrades: 0, revengeTrades: 0,
    greedLevel: 50, fearLevel: 50, disciplineScore: 50, avgRiskReward: 0,
    dominantTrait: 'در حال شکل‌گیری',
  });
});

test('snapshot نرخ برد و سود کل را درست جمع می‌زند', () => {
  const trades = [
    { ...winner(1000), pnl: 2_000_000 },
    { ...winner(1000), pnl: 3_000_000 },
    { ...loser(), pnl: -1_000_000 },
  ];
  const snapshot = computeDnaSnapshot(trades, INITIAL_BALANCE);
  assert.equal(snapshot.totalTrades, 3);
  assert.equal(snapshot.winRate, 67); // دو از سه، گرد شده
  assert.equal(snapshot.totalPnl, 4_000_000);
});

test('snapshot تعداد FOMO و انتقام را از روی خودِ رکورد می‌شمارد', () => {
  const trades = [
    winner(1000, { isFomo: true }),
    winner(1000, { isRevenge: true }),
    winner(1000, { isFomo: true, isRevenge: true }),
    winner(1000),
  ];
  const snapshot = computeDnaSnapshot(trades, INITIAL_BALANCE);
  assert.equal(snapshot.fomoTrades, 2);
  assert.equal(snapshot.revengeTrades, 2);
});

// ══════════════════════════════════════════════
// computeAvgRiskRatio — بازنویسیِ O(n log n)
// ⚠️ نسخه‌ی قبلی O(n²) بود و داخل تراکنشِ بستنِ هر معامله اجرا می‌شد؛ در تست بار
// همین یک تابع سرورِ تک‌رشته‌ای را ده‌ها ثانیه قفل می‌کرد. این تست تضمین می‌کند
// بازنویسی، عددِ خروجی را عوض نکرده باشد.
// ══════════════════════════════════════════════

/** پیاده‌سازیِ سرراست و کندِ همان تعریف — مرجعِ درستی. */
function naiveAvgRiskRatio(closedTrades, initialBalance) {
  if (closedTrades.length === 0) return 0;
  const ratios = closedTrades.map((trade) => {
    const openedAt = new Date(trade.createdAt).getTime();
    const realizedBeforeOpen = closedTrades
      .filter((other) => other.closedAt && new Date(other.closedAt).getTime() < openedAt)
      .reduce((sum, other) => sum + (other.pnl ?? 0), 0);
    const equityAtOpen = Math.max(initialBalance + realizedBeforeOpen, initialBalance * 0.05);
    return (trade.goldAmount * trade.entryPrice) / equityAtOpen;
  });
  return ratios.reduce((sum, r) => sum + r, 0) / ratios.length;
}

test('نسخه‌ی سریع دقیقاً همان عددِ نسخه‌ی سرراست را می‌دهد', () => {
  // دانه‌ی ثابت تا شکست، تکرارپذیر باشد.
  let seed = 987654321;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

  for (const count of [0, 1, 2, 7, 40, 200]) {
    const base = Date.UTC(2026, 0, 1);
    const trades = Array.from({ length: count }, () => {
      const createdAt = new Date(base + Math.floor(rand() * 5_000_000));
      return {
        createdAt,
        closedAt: new Date(createdAt.getTime() + Math.floor(rand() * 900_000)),
        goldAmount: 0.05 + rand(),
        entryPrice: 4_000_000 + Math.floor(rand() * 500_000),
        pnl: Math.floor((rand() - 0.5) * 4_000_000),
      };
    });

    const fast = computeAvgRiskRatio(trades, 50_000_000);
    const slow = naiveAvgRiskRatio(trades, 50_000_000);
    assert.ok(Math.abs(fast - slow) < 1e-9, `اختلاف در ${count} معامله: ${fast} ≠ ${slow}`);
  }
});

test('معامله‌ای که دقیقاً هم‌زمان با باز شدنِ دیگری بسته شده، جزو «قبل» حساب نمی‌شود', () => {
  // مرزِ «اکیداً قبل‌تر» — اگر جست‌وجوی دودویی به lower_bound تبدیل نمی‌شد،
  // این حالت بی‌سروصدا عوض می‌شد.
  const at = new Date('2026-01-01T10:00:00Z');
  const trades = [
    { createdAt: new Date('2026-01-01T09:00:00Z'), closedAt: at, goldAmount: 1, entryPrice: 1000, pnl: -500 },
    { createdAt: at, closedAt: new Date('2026-01-01T11:00:00Z'), goldAmount: 1, entryPrice: 1000, pnl: 0 },
  ];
  assert.equal(computeAvgRiskRatio(trades, 10_000), naiveAvgRiskRatio(trades, 10_000));
});

test('۵٬۰۰۰ معامله در کسری از ثانیه محاسبه می‌شود', () => {
  const base = Date.UTC(2026, 0, 1);
  const trades = Array.from({ length: 5000 }, (_, i) => ({
    createdAt: new Date(base + i * 1000),
    closedAt: new Date(base + i * 1000 + 60_000),
    goldAmount: 0.5, entryPrice: 4_000_000, pnl: i % 3 === 0 ? -10_000 : 12_000,
  }));

  const started = performance.now();
  computeAvgRiskRatio(trades, 50_000_000);
  const elapsed = performance.now() - started;

  // با پیاده‌سازیِ O(n²) این حدود ۲۵ میلیون عملیات بود و ثانیه‌ها طول می‌کشید.
  assert.ok(elapsed < 250, `خیلی کند است: ${Math.round(elapsed)}ms`);
});
