/**
 * ارقامِ لاتین در متنِ سرور.
 *
 * `latinDigitsInUi` فقط `src` را می‌گشت؛ «۴٬۷۲۵٬۰۰۰ تومان» و «۵ دقیقه صبر کن» از
 * سرور می‌آمدند و هیچ تستی نمی‌دیدشان. دو لایه:
 *
 * ۱. رشته‌های ثابتِ سرور لاتین نوشته می‌شوند (این تست).
 * ۲. متنِ دیتابیس هنگامِ خروج لاتین می‌شود (`server/services/latinDigits.js`).
 *
 * ⚠️ فهرستِ استثنا دلیل دارد، نه تنبلی — کنارِ هر کدام نوشته شده.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';

import { toLatinDigits } from '../server/services/latinDigits.js';

const EXEMPT = [
  // متنشان کلیدِ کاشت در دیتابیس است؛ تغییرش سؤال/تمرینِ تکراری در تولید می‌سازد.
  // هنگامِ خروج از API لاتین می‌شوند.
  'server/services/curriculum/questions',
  'server/services/seedCurriculum.js',
  // محتوای کانال‌های تلگرام/اینستاگرام — بیرون از محصول، برای مخاطبِ شبکه‌ی اجتماعی.
  'server/services/marketing/',
  'server/services/notify/telegramMarketing.js',
  // تبدیل‌گرها و الگوهایی که باید رقمِ فارسی را *بشناسند*.
  'server/services/latinDigits.js',
  'server/services/questionParser.js',
];

const FA = /[۰-۹]/;
const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? (f === 'assets' ? [] : walk(p)) : [p];
});

test('رشته‌های ثابتِ سرور رقمِ فارسی ندارند', () => {
  const offenders = [];
  for (const file of walk('server').filter((f) => f.endsWith('.js'))) {
    const rel = file.split(sep).join('/');
    if (EXEMPT.some((e) => rel.startsWith(e))) continue;
    let inBlock = false;
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('/*')) inBlock = true;
      if (inBlock) { if (t.includes('*/')) inBlock = false; return; }
      if (t.startsWith('//') || t.startsWith('*')) return;
      const strings = line.match(/(['"`])(?:\\.|(?!\1).)*\1/g) || [];
      if (strings.some((s) => FA.test(s))) offenders.push(`${rel}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [], `رقمِ فارسی در متنِ سرور:\n${offenders.join('\n')}`);
});

test('متنِ دیتابیس هنگامِ خروج لاتین می‌شود — عمقی، با جداکننده‌ها', () => {
  const body = {
    question: 'نسبت ریسک‌به‌ریوارد «۱ به ۲» یعنی چه؟',
    options: [{ value: 'a', label: '۵۰ هزار تومان' }],
    prompt: 'قیمت ورودت ۴٬۷۲۵٬۰۰۰ تومان است و مثقال ۴٫۶۰۸ گرم.',
    candles: [[1, 2, 3, 1, 2]],
    at: new Date(0),
    n: 7,
    nested: { deep: ['٣ بار'] },
  };
  const out = toLatinDigits(body);
  assert.equal(out.question, 'نسبت ریسک‌به‌ریوارد «1 به 2» یعنی چه؟');
  assert.equal(out.options[0].label, '50 هزار تومان');
  assert.equal(out.prompt, 'قیمت ورودت 4,725,000 تومان است و مثقال 4.608 گرم.');
  assert.equal(out.candles, body.candles, 'آرایه‌ی بی‌تغییر همان مرجع می‌ماند');
  assert.ok(out.at instanceof Date);
  assert.equal(out.n, 7);
  assert.deepEqual(out.nested.deep, ['3 بار']);
});

test('ویرگولِ فارسیِ جمله دست نمی‌خورد، فقط جداکننده‌ی بینِ دو رقم', () => {
  assert.equal(toLatinDigits('الف، ب'), 'الف، ب');
  assert.equal(toLatinDigits('۱۲٬۵۰۰، و ۳'), '12,500، و 3');
});
