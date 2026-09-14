/**
 * هیچ رقمِ فارسی در رشته‌ها و متنِ JSX ِ سایت.
 *
 * CLAUDE.md: «همه ارقام لاتین. هیچ رقم فارسی در هیچ کجای محصول.» فاز ۲ این را
 * از ۱۹ رشته به صفر رساند، ولی هیچ نگهبانی نداشت — و ۱۳ سپتامبر ۲۰۲۶ «هر گرم
 * ۱۸ عیار» در نوارِ قیمتِ تازه‌ی صفحه‌ی فرود دوباره نوشته شد، با بیلد و tsc سبز.
 *
 * ⚠️ کامنت‌ها عمداً بیرون‌اند: توضیحِ فارسیِ کد («۲۶ میلی‌ثانیه») محصول نیست.
 * پنل ادمین هم بیرون است (CLAUDE.md: معوق).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PERSIAN_DIGIT = /[۰-۹٠-٩]/;

/** کامنت‌های // و /* *\/ و {/* *\/} را برمی‌دارد، بدونِ دست زدن به رشته‌ها. */
function stripComments(code) {
  let out = '';
  let i = 0;
  let quote = null;
  while (i < code.length) {
    const c = code[i];
    const n = code[i + 1];
    if (quote) {
      out += c;
      if (c === '\\') { out += n ?? ''; i += 2; continue; }
      if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; out += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < code.length && code[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++; i += 2; continue; }
    out += c;
    i++;
  }
  return out;
}

test('رشته‌ها و متنِ رابط رقمِ فارسی ندارند', () => {
  const walk = (d) => readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const files = walk('src').filter((f) => /\.tsx?$/.test(f) && !/AdminPanel|[\\/]admin[\\/]|hugo-lab/.test(f));
  const offenders = [];
  for (const f of files) {
    stripComments(readFileSync(f, 'utf8')).split('\n').forEach((line, i) => {
      if (PERSIAN_DIGIT.test(line)) offenders.push(`${f}: ${line.trim().slice(0, 90)}`);
    });
  }
  assert.deepEqual(offenders, [], `رقمِ فارسی در رابط:\n${offenders.join('\n')}`);
});
