import test from 'node:test';
import { localDatabaseUrl, SKIP_REASON } from './localTestDb.js';
import assert from 'node:assert/strict';

import { practiceCandles } from '../server/services/seedEducation.js';
import { scoreDrawing } from '../server/services/exerciseScore.js';

/**
 * کاشت محتوای پایه.
 *
 * 🔴 تست‌های دیتابیسیِ این فایل دقیقاً همان باگی را می‌گیرند که روی سرور واقعی
 * افتاد: دوره از قبل وجود داشت، پس تابع کاشت همان اول برمی‌گشت و تمرین رسم
 * *هیچ‌وقت* ساخته نمی‌شد. روی محیط توسعه دیده نشد چون دیتابیس آنجا خالی بود.
 *
 * ⚠️ به دیتابیس نیاز دارند. اگر در دسترس نباشد رد می‌شوند تا `npm test` برای
 * کسی که Postgres محلی ندارد نشکند.
 */

const PIVOTS = [8, 34, 62];
const CRITERIA = { direction: 'up', pivots: PIVOTS, tolerancePercent: 0.45 };

// ══════════════════════════════════════════════
// داده‌ی تمرین (بدون دیتابیس)
// ══════════════════════════════════════════════

test('🔴 خط دقیقاً روی کف‌های کلیدی، نمره‌ی کامل می‌گیرد', () => {
  // اگر داده‌ی تمرین روزی عوض شود و این بشکند، یعنی تمرینی ساخته‌ایم که
  // جواب درستش هم رد می‌شود — بدترین حالت ممکن برای یک تمرین.
  const c = practiceCandles();
  const line = { a: { index: 8, price: c[8].low }, b: { index: 62, price: c[62].low } };
  const r = scoreDrawing({ line, candles: c, criteria: CRITERIA });
  assert.equal(r.score, 100, `نمره ${r.score}`);
});

test('کف‌های کلیدی واقعاً پایین‌ترین نقطه‌ی محله‌ی خودشان‌اند', () => {
  const c = practiceCandles();
  for (const p of PIVOTS) {
    const around = c.slice(Math.max(0, p - 5), p + 6);
    const lowest = Math.min(...around.map((x) => x.low));
    assert.equal(c[p].low, lowest, `کندل ${p} باید کفِ محله‌اش باشد، وگرنه کاربر پیدایش نمی‌کند`);
  }
});

test('هر کندل از نظر ساختاری معتبر است', () => {
  for (const c of practiceCandles()) {
    assert.ok(c.high >= c.low, 'سقف نباید زیر کف باشد');
    assert.ok(c.open >= c.low && c.open <= c.high);
    assert.ok(c.close >= c.low && c.close <= c.high);
    assert.ok(c.time > 0);
  }
});

test('زمان‌ها صعودی و بدون تکرارند', () => {
  const times = practiceCandles().map((c) => c.time);
  for (let i = 1; i < times.length; i++) {
    assert.ok(times[i] > times[i - 1], 'زمان تکراری یا نزولی، چارت را کاملاً خالی می‌کند');
  }
});

// ══════════════════════════════════════════════
// 🔴 کاشت (نیازمند دیتابیس)
// ══════════════════════════════════════════════

let prisma = null;
let seedEducation = null;

try {
  // 🔴 هرگز تولید — tests/localTestDb.js
  if (!localDatabaseUrl()) throw new Error('not a local database');
  ({ default: prisma } = await import('../server/config/db.js'));
  ({ seedEducation } = await import('../server/services/seedEducation.js'));
  await prisma.$queryRaw`SELECT 1`;
} catch {
  prisma = null;
}

const dbTest = (name, fn) => test(name, { skip: prisma ? false : SKIP_REASON }, fn);

const SLUG = 'trend-basics';
const silent = { info: () => {}, warn: () => {} };

async function wipe() {
  await prisma.course.deleteMany({ where: { slug: SLUG } });
  await prisma.scenarioDataset.deleteMany({ where: { title: { contains: 'تمرین خط روند' } } });
}

dbTest('🔴 دوره‌ای که از قبل هست، تمرینِ جامانده‌اش را می‌گیرد', async () => {
  // این دقیقاً همان چیزی است که روی سرور واقعی افتاد
  await wipe();
  await seedEducation(prisma, silent);                 // کاشت کامل

  // تمرین و دیتاستش را پاک می‌کنیم ولی دوره را نگه می‌داریم — یعنی همان وضعیتی
  // که سرور بعد از استقرارِ فاز ۳ داشت
  await prisma.exercise.deleteMany({ where: { lesson: { course: { slug: SLUG } } } });
  await prisma.scenarioDataset.deleteMany({ where: { title: { contains: 'تمرین خط روند' } } });

  const again = await seedEducation(prisma, silent);
  assert.equal(again.created, false, 'دوره دوباره ساخته نمی‌شود');
  assert.equal(again.addedExercise, true, 'ولی تمرینِ جامانده باید ساخته شود');

  const count = await prisma.exercise.count({ where: { lesson: { course: { slug: SLUG } } } });
  assert.equal(count, 1);
  await wipe();
});

dbTest('کاشتِ دوباره هیچ چیزی را تکرار نمی‌کند', async () => {
  await wipe();
  await seedEducation(prisma, silent);
  const second = await seedEducation(prisma, silent);
  assert.equal(second.addedExercise, false);

  const exercises = await prisma.exercise.count({ where: { lesson: { course: { slug: SLUG } } } });
  const datasets = await prisma.scenarioDataset.count({ where: { title: { contains: 'تمرین خط روند' } } });
  assert.equal(exercises, 1, 'دو بار اجرا نباید دو تمرین بسازد');
  assert.equal(datasets, 1);
  await wipe();
});

dbTest('🔴 تمرینی که ادمین عمداً حذف کرده، برنمی‌گردد', async () => {
  // معیارِ «قبلاً کاشته شده» دیتاست است، نه خودِ تمرین
  await wipe();
  await seedEducation(prisma, silent);
  await prisma.exercise.deleteMany({ where: { lesson: { course: { slug: SLUG } } } });

  const again = await seedEducation(prisma, silent);
  assert.equal(again.addedExercise, false, 'دیتاست هنوز هست، پس حذف عمدی بوده');
  await wipe();
});

dbTest('متن ویرایش‌شده‌ی درس با ری‌استارت پاک نمی‌شود', async () => {
  await wipe();
  await seedEducation(prisma, silent);

  const lesson = await prisma.lesson.findFirst({ where: { course: { slug: SLUG } } });
  await prisma.lesson.update({ where: { id: lesson.id }, data: { body: 'متن ویرایش‌شده توسط ادمین' } });

  await seedEducation(prisma, silent);
  const after = await prisma.lesson.findUnique({ where: { id: lesson.id } });
  assert.equal(after.body, 'متن ویرایش‌شده توسط ادمین');
  await wipe();
});
