/**
 * صفر نه سود است نه زیان.
 *
 * 🐛 سیزده جای سایت رنگ را با `>= 0` تصمیم می‌گرفتند: «سود/زیان: 0» سبز بود و
 * «تغییر امروز: 0.00٪» هم. کاربری که هنوز یک معامله هم نبسته، صفحه‌اش را سبزِ
 * «در سود» می‌دید. همه به `signTone` در `src/lib/tone.ts` رفتند.
 *
 * این تست جلوی چهاردهمی را می‌گیرد — و خودِ تابع را.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const { signTone, directionOf } = await import('../src/lib/tone.ts');

test('signTone سه حالت دارد و صفر خنثی است', () => {
  assert.equal(signTone(5), 'text-up');
  assert.equal(signTone(-5), 'text-down-text');
  assert.equal(signTone(0), 'text-ink-2');
  assert.equal(signTone(null), 'text-ink-2');
  assert.equal(signTone(undefined), 'text-ink-2');
  assert.equal(signTone(0, { flat: 'text-muted' }), 'text-muted');
  assert.equal(directionOf(-0.0001), 'down');
});

test('هیچ رنگِ جهتی با «>= 0» تصمیم گرفته نمی‌شود', () => {
  const walk = (d) => readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  // پنل ادمین عمداً بیرون است (CLAUDE.md: معوق).
  const files = walk('src').filter((f) => f.endsWith('.tsx') && !/AdminPanel|[\\/]admin[\\/]/.test(f));
  const offenders = [];
  for (const f of files) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/>=\s*0\s*\?\s*['"`](?:bg-up\/\d+\s+)?text-up/.test(line)) offenders.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(offenders, [], `صفر را سبز می‌کنند:\n${offenders.join('\n')}`);
});
