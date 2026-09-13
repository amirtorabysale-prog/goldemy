/**
 * ورودیِ عددی باید رقمِ لاتین نشان بدهد — حتی وقتی زبانِ مرورگرِ کاربر فارسی است.
 *
 * 🐛 کروم ارقامِ `<input type="number">` را بر اساسِ زبانِ *المان* محلی می‌کند.
 * سند `lang="fa"` دارد، پس روی مرورگری با زبانِ فارسی «سقف زیان» به‌صورتِ
 * «۱۰۰۰۰۰۰» دیده می‌شد — درست کنارِ دکمه‌هایی که «1,000,000» نوشته بودند.
 * CLAUDE.md: «همه ارقام لاتین. هیچ رقم فارسی در هیچ کجای محصول.»
 *
 * روی مرورگرِ انگلیسی دیده نمی‌شد؛ با کرومِ `--lang=fa` پیدا شد. راهش
 * `lang="en"` روی خودِ ورودی است — چینش و جهت دست نمی‌خورد.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

test('هر <input type="number"> ‏lang="en" دارد', () => {
  const walk = (d) => readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const offenders = [];
  for (const f of walk('src').filter((x) => x.endsWith('.tsx'))) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/type="number"/.test(line) && !/lang="en"/.test(line)) offenders.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [], `ورودیِ عددیِ بی lang="en":\n${offenders.join('\n')}`);
});
