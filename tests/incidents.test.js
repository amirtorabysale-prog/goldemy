import test from 'node:test';
import { localDatabaseUrl, SKIP_REASON } from './localTestDb.js';
import assert from 'node:assert/strict';

import { recordIncident, listIncidents, updateIncidentStatus, openIncidentCounts } from '../server/services/incidents.js';

/**
 * رکوردهای داخلیِ حادثه — با دیتابیس واقعی.
 *
 * ادعاهای مهم: تکرارِ همان خطا ردیفِ تازه نمی‌سازد، فقط شمارنده را بالا می‌برد
 * (وگرنه یک باگِ تکرارشونده جدولِ Incident را پر می‌کرد)؛ و یک حادثه‌ی
 * حل‌شده که دوباره رخ دهد، به NEW برمی‌گردد (وگرنه از چشمِ ادمین می‌افتاد).
 */

const TEST_ROUTE = '/api/__test__/incidents';
const TEST_TITLE = 'خطای آزمایشیِ تستِ Incident';

let prisma;
try {
  // 🔴 هرگز تولید — tests/localTestDb.js
  if (!localDatabaseUrl()) throw new Error('not a local database');
  ({ default: prisma } = await import('../server/config/db.js'));
  await prisma.$queryRaw`SELECT 1`;
} catch { prisma = null; }
const dbTest = (name, fn) => test(name, { skip: prisma ? false : SKIP_REASON }, fn);

async function cleanup() {
  await prisma.incident.deleteMany({ where: { source: 'server', route: TEST_ROUTE } });
}

async function findTestRow() {
  const { incidents } = await listIncidents({});
  return incidents.find((i) => i.route === TEST_ROUTE);
}

dbTest('اولین وقوعِ یک خطا یک حادثه‌ی تازه می‌سازد', async () => {
  await cleanup();
  try {
    const { isNew } = await recordIncident({ severity: 'HIGH', source: 'server', route: TEST_ROUTE, title: TEST_TITLE, userId: 'user-1' });
    assert.equal(isNew, true);
    const row = await findTestRow();
    assert.ok(row);
    assert.equal(row.occurrences, 1);
    assert.equal(row.affectedUsers, 1);
    assert.equal(row.status, 'NEW');
  } finally { await cleanup(); }
});

dbTest('وقوعِ دوباره‌ی همان خطا شمارنده را بالا می‌برد، ردیفِ تازه نمی‌سازد', async () => {
  await cleanup();
  try {
    await recordIncident({ severity: 'HIGH', source: 'server', route: TEST_ROUTE, title: TEST_TITLE, userId: 'user-1' });
    const second = await recordIncident({ severity: 'HIGH', source: 'server', route: TEST_ROUTE, title: TEST_TITLE, userId: 'user-2' });
    assert.equal(second.isNew, false);

    const { incidents } = await listIncidents({});
    const rows = incidents.filter((i) => i.route === TEST_ROUTE);
    assert.equal(rows.length, 1, 'باید فقط یک ردیف باشد، نه دو تا');
    assert.equal(rows[0].occurrences, 2);
    assert.equal(rows[0].affectedUsers, 2, 'کاربرِ دومِ متفاوت به فهرستِ درگیرها اضافه شده');
  } finally { await cleanup(); }
});

dbTest('همان کاربر دوباره درگیر شود، به فهرستِ کاربرانِ درگیر تکراری اضافه نمی‌شود', async () => {
  await cleanup();
  try {
    await recordIncident({ severity: 'HIGH', source: 'server', route: TEST_ROUTE, title: TEST_TITLE, userId: 'user-1' });
    await recordIncident({ severity: 'HIGH', source: 'server', route: TEST_ROUTE, title: TEST_TITLE, userId: 'user-1' });
    const row = await findTestRow();
    assert.equal(row.occurrences, 2);
    assert.equal(row.affectedUsers, 1);
  } finally { await cleanup(); }
});

dbTest('حادثه‌ی FIXED که دوباره رخ دهد به NEW برمی‌گردد و resolvedAt پاک می‌شود', async () => {
  await cleanup();
  try {
    await recordIncident({ severity: 'CRITICAL', source: 'server', route: TEST_ROUTE, title: TEST_TITLE });
    const row = await findTestRow();
    await updateIncidentStatus(row.id, { status: 'FIXED', actor: { phone: '0912' } });

    const { reopened } = await recordIncident({ severity: 'CRITICAL', source: 'server', route: TEST_ROUTE, title: TEST_TITLE });
    assert.equal(reopened, true);
    const after = await findTestRow();
    assert.equal(after.status, 'NEW');
    assert.equal(after.resolvedAt, null);
  } finally { await cleanup(); }
});

dbTest('updateIncidentStatus وضعیتِ نامعتبر را رد می‌کند', async () => {
  await cleanup();
  try {
    await recordIncident({ severity: 'HIGH', source: 'server', route: TEST_ROUTE, title: TEST_TITLE });
    const row = await findTestRow();
    await assert.rejects(updateIncidentStatus(row.id, { status: 'NOT_A_STATUS', actor: { phone: '0912' } }));
  } finally { await cleanup(); }
});

dbTest('openIncidentCounts فقط حوادثِ باز (NEW/INVESTIGATING) را می‌شمارد', async () => {
  await cleanup();
  try {
    await recordIncident({ severity: 'CRITICAL', source: 'server', route: TEST_ROUTE, title: TEST_TITLE });
    const before = await openIncidentCounts();
    assert.ok(before.critical >= 1);

    const row = await findTestRow();
    await updateIncidentStatus(row.id, { status: 'IGNORED', actor: { phone: '0912' } });
    const after = await openIncidentCounts();
    assert.equal(after.critical, before.critical - 1);
  } finally { await cleanup(); }
});

test.after(async () => { if (prisma) { await cleanup(); await prisma.$disconnect(); } });
