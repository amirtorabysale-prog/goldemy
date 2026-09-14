/**
 * ورودیِ عددی باید رقمِ لاتین نشان بدهد — حتی وقتی زبانِ مرورگرِ کاربر فارسی است.
 *
 * 🐛 کروم ارقامِ `<input type="number">` را بر اساسِ زبانِ **مرورگر** محلی می‌کند.
 * روی کرومِ فارسی «سقف زیان» به‌صورتِ «۱۰۰۰۰۰۰» دیده می‌شد — درست کنارِ
 * دکمه‌هایی که «1,000,000» نوشته بودند.
 *
 * ⚠️ نسخه‌ی قبلیِ این تست `lang="en"` روی هر ورودی می‌خواست و سبز بود، ولی
 * `lang="en"` هیچ اثری ندارد (با کرومِ `--lang=fa` آزموده شد). حالا
 * `type="number"` در سایت اصلاً ممنوع است و همه از `src/ui/NumberInput.tsx`
 * می‌گذرند.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const { toLatinNumber } = await import('../src/lib/latinNumber.ts');

test('هیچ <input type="number"> ‌ی بیرون از NumberInput نیست', () => {
  const walk = (d) => readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const offenders = [];
  for (const f of walk('src').filter((x) => x.endsWith('.tsx') && !x.endsWith('NumberInput.tsx'))) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/type=["{']*number/.test(line)) offenders.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [], `از <NumberInput> استفاده کن:\n${offenders.join('\n')}`);
});

test('رقمِ فارسی و عربیِ تایپ‌شده لاتین می‌شود', () => {
  assert.equal(toLatinNumber('۱۰۰۰۰۰۰'), '1000000');
  assert.equal(toLatinNumber('٢٥'), '25');
  assert.equal(toLatinNumber('۴۳۵۹٫۵'), '4359.5');
  assert.equal(toLatinNumber('1,000,000'), '1000000');
});

test('نویسه‌ی غیرعددی حذف می‌شود و فقط یک نقطه و یک منفی می‌ماند', () => {
  assert.equal(toLatinNumber('12a.3.4'), '12.34');
  assert.equal(toLatinNumber('-3.5'), '-3.5');
  assert.equal(toLatinNumber('3-5'), '35');
  assert.equal(toLatinNumber(''), '');
  assert.equal(toLatinNumber('.'), '.');
});
