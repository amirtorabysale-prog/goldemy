import test from 'node:test';
import assert from 'node:assert/strict';

import {
  registryDef, registryForNamespace, validateValue, ContentValidationError,
  NAMESPACES, REGISTRY_LIST,
} from '../server/services/siteContentRegistry.js';

/**
 * رجیستریِ «مدیریت محتوا و ظاهر».
 *
 * سه ادعای مهم که این تست‌ها نگه می‌دارند:
 *
 * ۱. آلوولیست واقعی است: کلیدی که این‌جا تعریف نشده، هرگز پیدا نمی‌شود —
 *    یعنی از راه API هم قابل نوشتن نیست، مهم نیست چه چیزی فرستاده شود.
 * ۲. هر نوع، دقیقاً شکلِ خودش را می‌پذیرد و بس؛ نه HTML، نه JSON دلخواه.
 * ۳. `default` هر کلید با محدودیت‌های خودش سازگار است — وگرنه راه‌اندازیِ
 *    اولیه‌ی همین سیستم یک محتوای نامعتبر می‌ساخت.
 */

test('کلید تعریف‌نشده هرگز پیدا نمی‌شود', () => {
  assert.equal(registryDef('pricing', 'does-not-exist'), null);
  assert.equal(registryDef('trade_dna', 'formula'), null);
  assert.equal(registryDef('auth', 'jwtSecret'), null);
});

test('هر تعریفِ رجیستری یک namespace از فهرست رسمی دارد', () => {
  for (const def of REGISTRY_LIST) {
    assert.ok(NAMESPACES.includes(def.namespace), `namespace ${def.namespace} در NAMESPACES نیست`);
  }
});

test('هیچ دو کلیدی در یک namespace تکراری نیستند', () => {
  const seen = new Set();
  for (const def of REGISTRY_LIST) {
    const id = `${def.namespace}::${def.key}`;
    assert.ok(!seen.has(id), `کلید تکراری: ${id}`);
    seen.add(id);
  }
});

test('مقدار پیش‌فرضِ هر کلید طبق قواعدِ خودش معتبر است', () => {
  for (const def of REGISTRY_LIST) {
    assert.doesNotThrow(() => validateValue(def, def.default), `پیش‌فرضِ ${def.namespace}.${def.key} نامعتبر است`);
  }
});

test('registryForNamespace فقط همان namespace را برمی‌گرداند', () => {
  const pricing = registryForNamespace('pricing');
  assert.ok(pricing.length > 0);
  assert.ok(pricing.every((d) => d.namespace === 'pricing'));
});

// ══════════════════════════════════════════════
// اعتبارسنجیِ نوع به نوع
// ══════════════════════════════════════════════

test('text: خالی، بیش‌ازحد بلند، یا با </> رد می‌شود', () => {
  const def = registryDef('pricing', 'intro.title');
  assert.equal(validateValue(def, 'عنوان تازه'), 'عنوان تازه');
  assert.throws(() => validateValue(def, ''), ContentValidationError);
  assert.throws(() => validateValue(def, 'a'.repeat(500)), ContentValidationError);
  assert.throws(() => validateValue(def, '<script>x</script>'), ContentValidationError);
  assert.throws(() => validateValue(def, 42), ContentValidationError);
});

test('url: فقط http/https، آدرس نامعتبر رد می‌شود، خالی برای فیلد اختیاری مجاز است', () => {
  const def = registryDef('footer', 'supportUrl');
  assert.equal(validateValue(def, 'https://t.me/goldemy'), 'https://t.me/goldemy');
  assert.equal(validateValue(def, ''), '');
  assert.throws(() => validateValue(def, 'javascript:alert(1)'), ContentValidationError);
  assert.throws(() => validateValue(def, 'not a url'), ContentValidationError);
});

test('boolean: فقط true/false خام پذیرفته می‌شود', () => {
  const def = registryDef('faq', 'visible');
  assert.equal(validateValue(def, true), true);
  assert.equal(validateValue(def, false), false);
  assert.throws(() => validateValue(def, 'true'), ContentValidationError);
});

test('price: فقط عدد صحیحِ غیرمنفی، و سقف دارد', () => {
  const def = registryDef('pricing', 'tiers.silver.price');
  assert.equal(validateValue(def, 250000), 250000);
  assert.throws(() => validateValue(def, -1), ContentValidationError);
  assert.throws(() => validateValue(def, 1.5), ContentValidationError);
  assert.throws(() => validateValue(def, 999_999_999_999), ContentValidationError);
});

test('enum: فقط یکی از گزینه‌های از پیش تعریف‌شده', () => {
  const def = registryDef('pricing', 'tiers.gold.accent');
  assert.equal(validateValue(def, 'amber'), 'amber');
  assert.throws(() => validateValue(def, 'rainbow-gradient'), ContentValidationError);
  assert.throws(() => validateValue(def, 'background:url(x)'), ContentValidationError);
});

test('stringList: تعداد و طولِ هر مورد محدود است', () => {
  const def = registryDef('pricing', 'tiers.free.features');
  assert.deepEqual(validateValue(def, ['یک', 'دو']), ['یک', 'دو']);
  assert.throws(() => validateValue(def, []), ContentValidationError, 'کمتر از حداقل');
  assert.throws(() => validateValue(def, Array.from({ length: 20 }, () => 'x')), ContentValidationError, 'بیش از حداکثر');
  assert.throws(() => validateValue(def, ['<b>bold</b>']), ContentValidationError);
  assert.throws(() => validateValue(def, 'یک رشته‌ی تنها'), ContentValidationError);
});

test('qaList: هر مورد باید question و answer معتبر داشته باشد', () => {
  const def = registryDef('faq', 'items');
  const ok = [{ question: 'س؟', answer: 'ج.' }];
  assert.deepEqual(validateValue(def, ok), ok);
  assert.throws(() => validateValue(def, [{ question: '', answer: 'ج' }]), ContentValidationError);
  assert.throws(() => validateValue(def, [{ question: 'س', answer: '<img onerror=x>' }]), ContentValidationError);
  assert.throws(() => validateValue(def, ['نه یک آبجکت']), ContentValidationError);
});

test('هیچ فیلدِ حساس یا موتوری در رجیستری تعریف نشده', () => {
  const forbidden = ['trade_dna', 'trading', 'auth', 'security', 'permissions', 'api', 'database', 'engine'];
  for (const ns of NAMESPACES) {
    assert.ok(!forbidden.includes(ns), `namespace ممنوعه در رجیستری پیدا شد: ${ns}`);
  }
});
