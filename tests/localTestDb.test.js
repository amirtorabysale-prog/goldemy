import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { localDatabaseUrl } from './localTestDb.js';

test('🔴 تست فقط به دیتابیسِ همین ماشین وصل می‌شود', () => {
  assert.equal(localDatabaseUrl({}), null, '.env هیچ‌وقت کافی نیست');
  assert.equal(localDatabaseUrl({ DATABASE_URL: 'postgresql://u:p@tokaido.proxy.rlwy.net:32336/railway' }), null);
  assert.equal(localDatabaseUrl({ DATABASE_URL: 'not a url' }), null);
  assert.ok(localDatabaseUrl({ DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:55432/postgres' }));
  assert.ok(localDatabaseUrl({ DATABASE_URL: 'postgresql://postgres@localhost/goldemy' }));
});

test('🔴 هر تستی که server/config/db.js را می‌گیرد از دروازه‌ی محلی می‌گذرد', () => {
  const offenders = readdirSync('tests')
    .filter((f) => /\.(m?js)$/.test(f) && !f.startsWith('localTestDb'))
    .filter((f) => {
      const src = readFileSync(`tests/${f}`, 'utf8');
      return /config\/db\.js|new PrismaClient/.test(src) && !/localDatabaseUrl\(\)/.test(src);
    });
  assert.deepEqual(offenders, []);
});
