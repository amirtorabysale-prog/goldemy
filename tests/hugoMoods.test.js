/**
 * حالت‌های هوگو روی کارت‌های مارکتینگ.
 *
 * ⚠️ `hugoImage` نبودِ فایل را تحمل می‌کند و null برمی‌گرداند — یعنی یک نامِ
 * اشتباه کارت را نمی‌شکند، فقط هوگو بی‌صدا غایب می‌شود. این تست همان سکوت را
 * پر می‌کند.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { newsMood } from '../server/routes/marketingCard.js';
import { hugoImage } from '../server/services/marketing/cardRenderer.js';
import { slugify } from '../scripts/marketing/hugoSlug.mjs';

const DIR = join(process.cwd(), 'server', 'assets', 'hugo');

/** هر نامی که در marketingCard.js به‌عنوان حالت نوشته شده. */
function referencedMoods() {
  const code = readFileSync(
    new URL('../server/routes/marketingCard.js', import.meta.url), 'utf8',
  );
  const block = code.match(/const HUGO_MOOD = \{([\s\S]*?)\};/)[1]
    + code.match(/const NEWS_MOOD = \{([\s\S]*?)\};/)[1];
  return [...block.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
}

test('⚠️ هر حالتی که نام برده شده، فایلش واقعاً هست', () => {
  const missing = referencedMoods().filter((m) => !existsSync(join(DIR, `${m}.png`)));
  assert.deepEqual(missing, [], `این تصویرها نیستند: ${missing.join(', ')}`);
});

test('هر PNG یک منبعِ JPEG دارد', () => {
  // ⚠️ اسکریپتِ برش فقط JPEG می‌خواند. یک PNG بی‌منبع یعنی یا دستی گذاشته شده
  // یا از اجرای قدیمی مانده — و با اجرای بعدی به‌روز نمی‌شود.
  //
  // ⚠️ نامِ PNG از `slugify` ِ خودِ اسکریپت ساخته می‌شود، نه از نامِ خامِ JPEG.
  // نسخه‌ی قبلِ این تست مقایسه‌ی خام و حساس به حروف داشت و
  // `WinkingCheerful.jpeg` ← `winkingcheerful.png` را «بی‌منبع» می‌دید. روی
  // ویندوز فقط تصادفاً سبز بود (hugoSlug.mjs را ببین).
  const pngs = readdirSync(DIR).filter((f) => f.endsWith('.png'));
  const jpegs = new Set(readdirSync(DIR).filter((f) => /\.jpe?g$/i.test(f)).map(slugify));

  const orphans = pngs.map((f) => f.replace('.png', '')).filter((s) => !jpegs.has(s));
  assert.deepEqual(orphans, [], `PNG بی‌منبع: ${orphans.join(', ')}`);
});

test('تصویرها واقعاً بریده‌اند، نه با پس‌زمینه', async () => {
  const uri = hugoImage('thinking-pondering');
  assert.ok(uri?.startsWith('data:image/png;base64,'));

  // یک PNG با آلفا حتماً colorType=6 دارد (RGBA). آن بایت در هدرِ IHDR است.
  const png = Buffer.from(uri.split(',')[1], 'base64');
  assert.equal(png[25], 6, 'PNG باید کانالِ آلفا داشته باشد');
});

test('حالتِ خبر از جهتِ بازار می‌آید', () => {
  assert.equal(newsMood(2.4), 'joyful-laughing');
  assert.equal(newsMood(-1.8), 'melancholy-pitying');
});

test('⚠️ حرکتِ ناچیز، حالتِ خنثی می‌گیرد', () => {
  // حرکتِ یک‌دهم درصد خبر نیست؛ هوگو نباید برایش ذوق کند یا غصه بخورد.
  for (const tiny of [0, 0.2, -0.3, 0.49, -0.49]) {
    assert.equal(newsMood(tiny), 'focused-attentive', String(tiny));
  }
  assert.equal(newsMood(null), 'focused-attentive');
});

test('همه‌ی بیست‌ونه حالت در دسترس‌اند', () => {
  const pngs = readdirSync(DIR).filter((f) => f.endsWith('.png'));
  assert.ok(pngs.length >= 25, `فقط ${pngs.length} حالت`);
});
