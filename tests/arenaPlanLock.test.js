import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const route = readFileSync(new URL('../server/routes/arena.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/pages/Arena.tsx', import.meta.url), 'utf8');

test('قفل برنامه در سرور تکرارپذیر و اتمیک است', () => {
  assert.match(route, /attempt\.status === 'ACTIVE' && attempt\.plan/);
  assert.match(route, /attempt\.updateMany\([\s\S]*status: 'PLANNING'/);
  assert.match(route, /if \(gate\.count === 0\) return false/);
  assert.match(route, /if \(!transitioned && !\(latest\.status === 'ACTIVE' && latest\.plan\)\)/);
});

test('تلاش قدیمی با plan معتبر و وضعیت PLANNING خودکار ترمیم می‌شود', () => {
  assert.match(route, /const storedPlan = attempt\.plan \? validateAttemptPlan\(attempt\.plan\)/);
  assert.match(route, /const lockedPlan = storedPlan\.ok \? storedPlan\.plan : requestedPlan\.plan/);
  assert.doesNotMatch(route, /attempt\.status !== 'PLANNING' \|\| attempt\.plan/);
});

test('درخواست تکراری رویداد شروع دوباره نمی‌سازد', () => {
  const transaction = route.slice(
    route.indexOf('const transitioned = await prisma.$transaction'),
    route.indexOf('const latest = await loadAttempt'),
  );
  assert.ok(transaction.indexOf('if (gate.count === 0) return false') < transaction.indexOf('attemptEvent.create'));
});

test('کلاینت دوبار کلیک و پاسخ گم‌شده را بازیابی می‌کند', () => {
  assert.match(page, /planRequestRef\.current/);
  assert.match(page, /e\.status === 409/);
  assert.match(page, /api\(\x60\/attempts\/\$\{state\.attemptId\}\x60\)/);
  assert.match(page, /setState\(fresh\)/);
});
