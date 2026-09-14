import test from 'node:test';
import { localDatabaseUrl, SKIP_REASON } from './localTestDb.js';
import assert from 'node:assert/strict';

import { reliabilityHealth } from '../server/services/reliability.js';

/**
 * سلامتِ عمیقِ سامانه — با دیتابیس واقعی.
 *
 * ادعای مهم: هیچ سنجه‌ای ساختگی نیست. اگر دیتابیسِ واقعی در دسترس است، سرویسِ
 * «دیتابیس» باید healthy باشد چون واقعاً پینگ شده، نه چون هاردکد شده.
 */

let prisma;
try {
  // 🔴 هرگز تولید — tests/localTestDb.js
  if (!localDatabaseUrl()) throw new Error('not a local database');
  ({ default: prisma } = await import('../server/config/db.js'));
  await prisma.$queryRaw`SELECT 1`;
} catch { prisma = null; }
const dbTest = (name, fn) => test(name, { skip: prisma ? false : SKIP_REASON }, fn);

dbTest('با دیتابیسِ واقعاً در دسترس، سرویسِ دیتابیس healthy گزارش می‌شود', async () => {
  const result = await reliabilityHealth({ tick: { price: 1, lastTickTime: Date.now() }, wsClients: 3, env: process.env });
  assert.ok(['HEALTHY', 'DEGRADED', 'CRITICAL'].includes(result.status));
  const db = result.services.find((s) => s.id === 'database');
  assert.equal(db.status, 'healthy');
  assert.ok(db.detail.length > 0);
});

dbTest('ساختارِ کامل: هر پنج سرویسِ اصلی حاضرند', async () => {
  const result = await reliabilityHealth({ tick: { price: 1, lastTickTime: Date.now() }, wsClients: 0, env: process.env });
  const ids = result.services.map((s) => s.id);
  assert.deepEqual(ids, ['backend', 'database', 'market_data', 'auth', 'ai']);
});

dbTest('بدون تیکِ تازه (یا تیکِ خیلی قدیمی)، منبع قیمت بازار degraded گزارش می‌شود', async () => {
  const result = await reliabilityHealth({ tick: null, wsClients: 0, env: process.env });
  const market = result.services.find((s) => s.id === 'market_data');
  assert.equal(market.status, 'degraded');
});

dbTest('کلید Gemini تنظیم‌نشده صادقانه not_configured گزارش می‌شود، نه healthy', async () => {
  const original = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const result = await reliabilityHealth({ tick: { price: 1, lastTickTime: Date.now() }, wsClients: 0, env: process.env });
    const ai = result.services.find((s) => s.id === 'ai');
    assert.equal(ai.status, 'not_configured');
  } finally {
    if (original !== undefined) process.env.GEMINI_API_KEY = original;
  }
});

dbTest('openIncidents یک شیء با اعدادِ critical/high معتبر برمی‌گرداند', async () => {
  const result = await reliabilityHealth({ tick: { price: 1, lastTickTime: Date.now() }, wsClients: 0, env: process.env });
  assert.equal(typeof result.openIncidents.critical, 'number');
  assert.equal(typeof result.openIncidents.high, 'number');
});

test.after(async () => { if (prisma) await prisma.$disconnect(); });
