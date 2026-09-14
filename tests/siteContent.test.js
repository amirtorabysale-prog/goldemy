import test from 'node:test';
import { localDatabaseUrl, SKIP_REASON } from './localTestDb.js';
import assert from 'node:assert/strict';

import {
  resolvePublicContent, getContentItem, updateContentItem,
  revertContentToDefault, revertContentToHistory, getContentHistory,
  invalidateContentCache, ContentValidationError,
} from '../server/services/siteContent.js';

/**
 * لایه‌ی داده‌ی «مدیریت محتوا و ظاهر» — با دیتابیس واقعی.
 *
 * ادعاهای مهم: کلید ناشناخته همیشه رد می‌شود؛ هر ویرایش یک ردیف تاریخچه
 * می‌سازد؛ بازگردانی به پیش‌فرض ردیفِ override را پاک می‌کند نه اینکه دستکاری‌اش
 * کند؛ و کش عمومی بلافاصله بعد از نوشتن باطل می‌شود — یعنی محتوای تازه بدون
 * دیپلوی یا ری‌استارت روی سایت دیده می‌شود.
 */

const actor = { id: 'test-admin-id', phone: '09990000099' };
const NS = 'pricing';
const KEY = 'tiers.free.title';

let prisma;
try {
  // 🔴 هرگز تولید — tests/localTestDb.js
  if (!localDatabaseUrl()) throw new Error('not a local database');
  ({ default: prisma } = await import('../server/config/db.js'));
  await prisma.$queryRaw`SELECT 1`;
} catch { prisma = null; }
const dbTest = (name, fn) => test(name, { skip: prisma ? false : SKIP_REASON }, fn);

async function cleanup() {
  await prisma.siteContentHistory.deleteMany({ where: { namespace: NS, key: KEY } });
  await prisma.siteContent.deleteMany({ where: { namespace: NS, key: KEY } });
  invalidateContentCache(NS);
}

dbTest('کلید ناشناخته رد می‌شود، حتی برای ادمین', async () => {
  await assert.rejects(
    updateContentItem('trade_dna', 'formula', 'x', actor),
    (err) => err instanceof ContentValidationError && err.notFound === true,
  );
});

dbTest('مقدار نامعتبر (طول بیش‌ازحد) رد می‌شود و چیزی نوشته نمی‌شود', async () => {
  await cleanup();
  try {
    await assert.rejects(updateContentItem(NS, KEY, 'x'.repeat(500), actor), ContentValidationError);
    const item = await getContentItem(NS, KEY);
    assert.equal(item.isOverridden, false, 'نوشتنِ نامعتبر نباید ردیفی بسازد');
  } finally { await cleanup(); }
});

dbTest('ویرایش معتبر ذخیره می‌شود، یک ردیف تاریخچه می‌سازد، و بلافاصله روی خواندنِ عمومی دیده می‌شود', async () => {
  await cleanup();
  try {
    const before = await resolvePublicContent(NS);
    assert.notEqual(before[KEY], 'عنوان تازه‌ی رایگان');

    const updated = await updateContentItem(NS, KEY, 'عنوان تازه‌ی رایگان', actor);
    assert.equal(updated.value, 'عنوان تازه‌ی رایگان');
    assert.equal(updated.isOverridden, true);

    const after = await resolvePublicContent(NS);
    assert.equal(after[KEY], 'عنوان تازه‌ی رایگان', 'کش باید بلافاصله باطل شده باشد');

    const history = await getContentHistory(NS, KEY);
    assert.equal(history.length, 1);
    assert.equal(history[0].newValue, 'عنوان تازه‌ی رایگان');
    assert.equal(history[0].changedByPhone, actor.phone);
  } finally { await cleanup(); }
});

dbTest('بازگردانی به پیش‌فرض، ردیفِ override را حذف می‌کند نه اینکه رویش بنویسد', async () => {
  await cleanup();
  try {
    const original = await getContentItem(NS, KEY);
    await updateContentItem(NS, KEY, 'یک عنوان موقت', actor);
    const reverted = await revertContentToDefault(NS, KEY, actor);
    assert.equal(reverted.value, original.default);
    assert.equal(reverted.isOverridden, false);

    const row = await prisma.siteContent.findUnique({ where: { namespace_key: { namespace: NS, key: KEY } } });
    assert.equal(row, null, 'بازگردانی به پیش‌فرض باید ردیف را کاملاً حذف کند');
  } finally { await cleanup(); }
});

dbTest('تاریخچه بعد از حذفِ ردیفِ SiteContent (بازگردانی به پیش‌فرض) هم می‌ماند — رابطه‌ی cascade ندارد', async () => {
  await cleanup();
  try {
    const original = await getContentItem(NS, KEY);
    await updateContentItem(NS, KEY, 'یک عنوان موقت', actor);
    await revertContentToDefault(NS, KEY, actor);

    const row = await prisma.siteContent.findUnique({ where: { namespace_key: { namespace: NS, key: KEY } } });
    assert.equal(row, null, 'ردیفِ SiteContent باید حذف شده باشد');

    // ترتیب نزولی: [۰] بازگردانی (تازه‌تر)، [۱] ویرایشِ اول (قدیمی‌تر).
    const history = await getContentHistory(NS, KEY);
    assert.equal(history.length, 2, 'ویرایش و بازگردانی هر دو باید در تاریخچه بمانند، حتی بعد از حذفِ ردیف');
    assert.equal(history[0].newValue, original.default, 'رویدادِ بازگردانی باید مقدار پیش‌فرض را ثبت کرده باشد');
    assert.equal(history[0].oldValue, 'یک عنوان موقت');
    assert.equal(history[1].newValue, 'یک عنوان موقت', 'رویدادِ ویرایشِ اول');
  } finally { await cleanup(); }
});

dbTest('بازگردانی به یک نسخه‌ی مشخص از تاریخچه، همان مقدار را برمی‌گرداند', async () => {
  await cleanup();
  try {
    await updateContentItem(NS, KEY, 'نسخه‌ی اول', actor);
    await updateContentItem(NS, KEY, 'نسخه‌ی دوم', actor);
    const history = await getContentHistory(NS, KEY);
    const firstEntry = history.find((h) => h.newValue === 'نسخه‌ی اول');

    const restored = await revertContentToHistory(NS, KEY, firstEntry.id, actor);
    assert.equal(restored.value, 'نسخه‌ی اول');

    const historyAfter = await getContentHistory(NS, KEY);
    assert.equal(historyAfter.length, 3, 'بازگردانی خودش هم یک رویداد تاریخچه‌ی تازه می‌سازد');
  } finally { await cleanup(); }
});

test.after(async () => { if (prisma) { await cleanup(); await prisma.$disconnect(); } });
