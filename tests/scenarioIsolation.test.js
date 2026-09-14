import test from 'node:test';
import { localDatabaseUrl, SKIP_REASON } from './localTestDb.js';
import assert from 'node:assert/strict';

/**
 * 🔴 جداسازی معاملات تمرینی از معاملات واقعی.
 *
 * این مهم‌ترین تست کل سیستم آموزش است.
 *
 * بیست‌وچهار کوئری در پنج فایل بدون هیچ فیلتری از جدول Trade می‌خوانند. اگر
 * معامله‌ی سناریو آنجا بنشیند، کاربری که در تمرینِ FOMO عمداً بد معامله کرده در
 * Trading DNA واقعی‌اش برچسب FOMO می‌گیرد، موجودی واقعی‌اش عوض می‌شود، و آمار
 * پنل ادمین دروغ می‌گوید.
 *
 * جداسازی اینجا *ساختاری* است (جدول جدا)، نه مبتنی بر فیلتر. این تست همان
 * ساختار را تضمین می‌کند: با داده‌ی واقعی در دیتابیس واقعی.
 *
 * ⚠️ به دیتابیس نیاز دارد. اگر در دسترس نباشد رد می‌شود تا `npm test` برای کسی
 * که Postgres محلی ندارد نشکند — ولی در محیط توسعه واقعاً اجرا می‌شود.
 */

const PHONE = '09990000001'; // شماره‌ی مخصوص تست، با هیچ کاربر واقعی‌ای برخورد ندارد

let prisma = null;
let portfolio = null;

try {
  // 🔴 هرگز تولید — tests/localTestDb.js
  if (!localDatabaseUrl()) throw new Error('not a local database');
  ({ default: prisma } = await import('../server/config/db.js'));
  portfolio = await import('../server/services/portfolio.js');
  await prisma.$queryRaw`SELECT 1`;
} catch {
  prisma = null;
}

const dbTest = (name, fn) => test(name, { skip: prisma ? false : SKIP_REASON }, fn);

async function freshUser() {
  await prisma.user.deleteMany({ where: { phone: PHONE } });
  return prisma.user.create({ data: { phone: PHONE, isVerified: true } });
}

/** یک معامله‌ی واقعیِ بسته‌شده با سود مشخص. */
const realTrade = (userId, pnl) => ({
  userId, type: 'BUY', goldAmount: 1, entryPrice: 17_000_000,
  exitPrice: 17_000_000 + pnl, pnl, status: 'closed', closedAt: new Date(),
});

/** یک معامله‌ی تمرینی — عمداً فاجعه‌بار، تا اگر نشت کند حتماً دیده شود. */
const practiceTrade = (attemptId, pnl) => ({
  attemptId, type: 'BUY', goldAmount: 50, entryPrice: 17_000_000,
  exitPrice: 17_000_000 + pnl, pnl, status: 'closed',
  stopLoss: null, leverage: 5, openCursor: 10, closeCursor: 40, closedAt: new Date(),
});

async function seed() {
  const user = await freshUser();

  // دو معامله‌ی واقعی: مجموعاً یک میلیون سود
  await prisma.trade.createMany({
    data: [realTrade(user.id, 700_000), realTrade(user.id, 300_000)],
  });

  // یک تلاش تمرینی با دو معامله‌ی خانمان‌برانداز
  const dataset = await prisma.scenarioDataset.create({
    data: { title: 'تست', candles: [], timeframe: 1, startTime: 0, endTime: 0 },
  });
  const scenario = await prisma.scenario.create({
    data: { datasetId: dataset.id, title: 'تست', testedBehavior: 'fomo', endIndex: 10 },
  });
  const attempt = await prisma.attempt.create({
    data: { userId: user.id, scenarioId: scenario.id, mode: 'assess' },
  });
  await prisma.scenarioTrade.createMany({
    data: [practiceTrade(attempt.id, -900_000_000), practiceTrade(attempt.id, -100_000_000)],
  });

  return { user, attempt, scenario, dataset };
}

async function cleanup(ids) {
  if (!prisma) return;
  await prisma.user.deleteMany({ where: { phone: PHONE } });
  if (ids?.scenario) await prisma.scenario.deleteMany({ where: { id: ids.scenario.id } });
  if (ids?.dataset) await prisma.scenarioDataset.deleteMany({ where: { id: ids.dataset.id } });
}

// ══════════════════════════════════════════════

dbTest('🔴 معامله‌ی تمرینی در پرتفوی واقعی دیده نمی‌شود', async () => {
  const ids = await seed();
  try {
    const result = await portfolio.computePortfolio(prisma, ids.user.id, 17_000_000);

    // موجودی باید فقط یک میلیون سودِ واقعی را نشان بدهد
    assert.equal(
      result.rialBalance,
      portfolio.INITIAL_RIAL_BALANCE + 1_000_000,
      'یک میلیارد ضررِ تمرینی نباید به موجودی واقعی راه پیدا کند',
    );
    assert.equal(result.totalClosedPnl, 1_000_000);
    assert.equal(result.positions.length, 0);
  } finally { await cleanup(ids); }
});

dbTest('🔴 شمارش معاملات کاربر، تمرین‌ها را نمی‌شمارد', async () => {
  const ids = await seed();
  try {
    // همان کوئری‌ای که hydrateUserState و Trading DNA استفاده می‌کنند
    const trades = await prisma.trade.findMany({ where: { userId: ids.user.id } });
    assert.equal(trades.length, 2, 'فقط دو معامله‌ی واقعی');
    assert.ok(trades.every((t) => t.goldAmount === 1), 'حجم پنجاه‌گرمیِ تمرینی نباید بیاید');
    assert.ok(trades.every((t) => (t.leverage ?? 1) === 1), 'اهرم پنجِ تمرینی نباید بیاید');
  } finally { await cleanup(ids); }
});

dbTest('🔴 آمار کل سامانه (پنل ادمین) تمرین‌ها را نمی‌بیند', async () => {
  const ids = await seed();
  try {
    // دقیقاً همان select که در server/routes/admin.js است
    const rows = await prisma.trade.findMany({
      where: { userId: ids.user.id },
      select: { userId: true, createdAt: true, status: true, leverage: true, stopLoss: true },
    });
    assert.equal(rows.length, 2);
    assert.equal(rows.filter((t) => (t.leverage ?? 1) > 1).length, 0, 'هیچ معامله‌ی اهرمی واقعی‌ای نیست');
    assert.equal(rows.filter((t) => t.stopLoss == null).length, 2, 'وضعیت حد ضررِ واقعی دست‌نخورده');
  } finally { await cleanup(ids); }
});

dbTest('🔴 معاملات تمرینی واقعاً ذخیره شده‌اند — تست بی‌معنا نیست', async () => {
  const ids = await seed();
  try {
    // اگر این بیفتد، یعنی سه تست بالا فقط به این دلیل سبزند که چیزی ساخته نشده
    const practice = await prisma.scenarioTrade.findMany({ where: { attemptId: ids.attempt.id } });
    assert.equal(practice.length, 2);
    assert.equal(practice.reduce((s, t) => s + t.pnl, 0), -1_000_000_000);
  } finally { await cleanup(ids); }
});

dbTest('توابع خالص پرتفوی روی معامله‌ی تمرینی هم کار می‌کنند', async () => {
  const ids = await seed();
  try {
    // شکل ستون‌ها عمداً همان Trade است تا موتور مالی دوباره نوشته نشود
    const open = [{
      type: 'BUY', goldAmount: 2, entryPrice: 17_000_000, leverage: 5,
      margin: 6_800_000, status: 'open',
    }];
    const positions = portfolio.positionsFrom(open, 17_500_000);
    assert.equal(positions.length, 1);
    assert.ok(positions[0].pnl > 0, 'سود پوزیشن تمرینی با همان فرمول واقعی حساب می‌شود');
  } finally { await cleanup(ids); }
});

dbTest('حذف تلاش، معاملات تمرینی‌اش را می‌برد ولی معاملات واقعی را نه', async () => {
  const ids = await seed();
  try {
    await prisma.attempt.delete({ where: { id: ids.attempt.id } });

    assert.equal(await prisma.scenarioTrade.count({ where: { attemptId: ids.attempt.id } }), 0);
    assert.equal(await prisma.trade.count({ where: { userId: ids.user.id } }), 2, 'معاملات واقعی دست‌نخورده');
  } finally { await cleanup(ids); }
});

dbTest('حذف کاربر، هم تلاش‌ها و هم معاملات تمرینی‌اش را پاک می‌کند', async () => {
  const ids = await seed();
  try {
    await prisma.user.delete({ where: { id: ids.user.id } });
    assert.equal(await prisma.attempt.count({ where: { userId: ids.user.id } }), 0);
    assert.equal(await prisma.scenarioTrade.count({ where: { attemptId: ids.attempt.id } }), 0);
  } finally { await cleanup(ids); }
});

test.after(async () => { if (prisma) await prisma.$disconnect(); });
