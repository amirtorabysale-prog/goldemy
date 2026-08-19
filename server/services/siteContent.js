/**
 * Goldemy — لایه‌ی داده‌ی «مدیریت محتوا و ظاهر»
 *
 * هر عملیاتی این‌جا اول باید در server/services/siteContentRegistry.js تعریف
 * شده باشد؛ (namespace,key) ناشناخته همیشه رد می‌شود، حتی برای ادمین. این همان
 * قاعده‌ای است که تضمین می‌کند این سیستم فقط متنِ نمایشی را لمس می‌کند.
 *
 * ⚠️ کش: فقط برای خواندنِ عمومی (resolvePublicContent) است، در حافظه‌ی خودِ
 * پروسه، و با هر نوشتنِ ادمین بی‌درنگ باطل می‌شود — یعنی تغییرِ محتوا نیازی به
 * دیپلوی یا ری‌استارت ندارد و حداکثر تا نوشتنِ بعدی همان لحظه به‌روز است.
 *
 * ⚠️ اگر دیتابیس در دسترس نباشد، resolvePublicContent هرگز پرتاب نمی‌کند —
 * بی‌صدا به پیش‌فرض‌های رجیستری (همان متنِ قبلیِ هاردکد) برمی‌گردد. یک محتوایِ
 * گم‌شده هیچ‌وقت نباید رابط کاربری را بشکند.
 */

import prisma from '../config/db.js';
import {
  registryDef, registryForNamespace, validateValue, ContentValidationError, REGISTRY_LIST,
} from './siteContentRegistry.js';

export { ContentValidationError };

/** namespace → Map(key → value) | null. فقط برای مسیر عمومی؛ کوچک و کوتاه‌عمر است. */
const publicCache = new Map();

export function invalidateContentCache(namespace) {
  publicCache.delete(namespace);
}

/** مقادیرِ نهایی و امنِ یک namespace — همیشه هر کلیدِ رجیستری‌شده را برمی‌گرداند. */
export async function resolvePublicContent(namespace) {
  const defs = registryForNamespace(namespace);
  if (defs.length === 0) return {};

  if (publicCache.has(namespace)) return publicCache.get(namespace);

  let rows = [];
  try {
    rows = await prisma.siteContent.findMany({ where: { namespace } });
  } catch {
    // دیتابیس در دسترس نیست — همه‌چیز از پیش‌فرض‌های کد خوانده می‌شود (پایین).
  }
  const byKey = new Map(rows.map((r) => [r.key, r.value]));

  const result = {};
  for (const def of defs) {
    result[def.key] = byKey.has(def.key) ? byKey.get(def.key) : def.default;
  }
  publicCache.set(namespace, result);
  return result;
}

/**
 * تعریفِ کاملِ رجیستری (شاملِ محدودیت‌های نوع: maxLength، minItems، options و…)
 * به‌علاوه‌ی وضعیتِ فعلی — پنل ادمین از همین محدودیت‌ها ویرایشگر تایپ‌شده و
 * شمارنده می‌سازد، به‌جای اینکه آن‌ها را دوباره در فرانت‌اند حدس بزند.
 */
function describeItem(def, row) {
  return {
    ...def,
    value: row ? row.value : def.default,
    isOverridden: Boolean(row),
    updatedAt: row?.updatedAt ?? null,
    updatedByPhone: row?.updatedByPhone ?? null,
  };
}

/** فهرستِ کامل برای پنل ادمین — شامل موارد ویرایش‌نشده هم، با مقدار پیش‌فرض. */
export async function listContentForAdmin({ namespace, q } = {}) {
  const allDefs = namespace ? registryForNamespace(namespace) : REGISTRY_LIST;

  const rows = await prisma.siteContent.findMany(namespace ? { where: { namespace } } : {});
  const byKey = new Map(rows.map((r) => [`${r.namespace}::${r.key}`, r]));

  const term = (q || '').trim().toLowerCase();
  const items = allDefs
    .map((def) => describeItem(def, byKey.get(`${def.namespace}::${def.key}`)))
    .filter((item) => {
      if (!term) return true;
      const haystack = `${item.label} ${item.namespace} ${item.key} ${item.group} ${JSON.stringify(item.value)}`.toLowerCase();
      return haystack.includes(term);
    });

  return items;
}

export async function getContentItem(namespace, key) {
  const def = registryDef(namespace, key);
  if (!def) return null;
  const row = await prisma.siteContent.findUnique({ where: { namespace_key: { namespace, key } } });
  return describeItem(def, row);
}

export async function getContentHistory(namespace, key) {
  const def = registryDef(namespace, key);
  if (!def) return null;
  return prisma.siteContentHistory.findMany({
    where: { namespace, key },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}

/** ویرایش یک کلید — اعتبارسنجی طبق نوعِ رجیستری، سپس upsert + یک ردیف تاریخچه. */
export async function updateContentItem(namespace, key, rawValue, actor) {
  const def = registryDef(namespace, key);
  if (!def) {
    const err = new ContentValidationError('این کلید در فهرست محتوای قابل‌ویرایش نیست.');
    err.notFound = true;
    throw err;
  }
  const value = validateValue(def, rawValue);

  const existing = await prisma.siteContent.findUnique({ where: { namespace_key: { namespace, key } } });
  const oldValue = existing ? existing.value : def.default;

  const row = await prisma.siteContent.upsert({
    where: { namespace_key: { namespace, key } },
    create: { namespace, key, value, updatedBy: actor.id, updatedByPhone: actor.phone },
    update: { value, updatedBy: actor.id, updatedByPhone: actor.phone },
  });

  await prisma.siteContentHistory.create({
    data: {
      contentId: row.id, namespace, key, oldValue, newValue: value,
      changedBy: actor.id, changedByPhone: actor.phone,
    },
  });

  invalidateContentCache(namespace);
  return getContentItem(namespace, key);
}

/** بازگردانی به مقدار پیش‌فرضِ کد — ردیفِ override حذف می‌شود. */
export async function revertContentToDefault(namespace, key, actor) {
  const def = registryDef(namespace, key);
  if (!def) return null;

  const existing = await prisma.siteContent.findUnique({ where: { namespace_key: { namespace, key } } });
  if (!existing) return getContentItem(namespace, key);

  await prisma.siteContentHistory.create({
    data: {
      contentId: existing.id, namespace, key, oldValue: existing.value, newValue: def.default,
      changedBy: actor.id, changedByPhone: actor.phone,
    },
  });
  await prisma.siteContent.delete({ where: { id: existing.id } });

  invalidateContentCache(namespace);
  return getContentItem(namespace, key);
}

/** بازگردانی به یک نسخه‌ی مشخص از تاریخچه. */
export async function revertContentToHistory(namespace, key, historyId, actor) {
  const def = registryDef(namespace, key);
  if (!def) return null;

  const entry = await prisma.siteContentHistory.findUnique({ where: { id: historyId } });
  if (!entry || entry.namespace !== namespace || entry.key !== key) return null;

  return updateContentItem(namespace, key, entry.newValue, actor);
}
