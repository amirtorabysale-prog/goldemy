/**
 * پرتره‌های هوگو روی خودِ سایت.
 *
 * ⚠️ `HugoPortrait` نبودِ فایل را تحمل می‌کند و بی‌صدا به SVG برمی‌گردد — یعنی
 * یک نامِ اشتباه چیزی را نمی‌شکند و بیلد هم کاملاً سبز می‌ماند. این تست همان
 * سکوت را پر می‌کند: کسی که حالتی به `portraits.ts` اضافه کند و
 * `scripts/marketing/hugo-web.mjs` را اجرا نکند، اینجا می‌فهمد.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(process.cwd(), 'src', 'hugo', 'portraits.ts');
const WEB = join(process.cwd(), 'public', 'hugo');
const RENDERS = join(process.cwd(), 'server', 'assets', 'hugo');

/**
 * نام‌های داخلِ `PORTRAITS` و `POSES`.
 *
 * ⚠️ با regex خوانده می‌شود، نه import: فایل TypeScript است و تست‌ها با نودِ
 * خام اجرا می‌شوند. همان راهی که `hugoMoods.test.js` هم می‌رود.
 */
function referenced() {
  const src = readFileSync(SRC, 'utf8').slice(readFileSync(SRC, 'utf8').indexOf('PORTRAITS'));
  return [...new Set(src.match(/'[a-z]+(?:-[a-z]+)*'/g) || [])].map((s) => s.slice(1, -1));
}

/** حالت‌های سایت — منبعش `moods.ts` است، نه فهرستِ دستی. */
function siteMoods() {
  const src = readFileSync(join(process.cwd(), 'src', 'hugo', 'moods.ts'), 'utf8');
  const block = src.match(/export const MOODS[^{]*\{([\s\S]*?)\n\};/)[1];
  return [...block.matchAll(/^\s{2}([a-z]+):\s*\{/gm)].map((m) => m[1]);
}

test('⚠️ هر پرتره‌ای که نام برده شده، فایلِ وبش ساخته شده', () => {
  const missing = referenced().filter((name) => !existsSync(join(WEB, `${name}.png`)));
  assert.deepEqual(
    missing, [],
    `این‌ها در public/hugo نیستند — «node scripts/marketing/hugo-web.mjs» را اجرا کن: ${missing.join(', ')}`,
  );
});

test('هر حالتِ سایت دستِ‌کم یک پرتره دارد', () => {
  // ⚠️ اگر حالتی جا بیفتد، `portraitFor` بی‌صدا به idle برمی‌گردد و کاربر در
  // لحظه‌ی «ضرر بزرگ» یک هوگوی خوش‌وبش می‌بیند.
  const src = readFileSync(SRC, 'utf8');
  for (const mood of siteMoods()) {
    assert.match(src, new RegExp(`\\n\\s*${mood}:\\s*\\[`), `حالتِ «${mood}» پرتره ندارد`);
  }
});

test('⚠️ نسخه‌ی وب واقعاً سبک‌تر از رندرِ کارت است', () => {
  // 🐛 دلیلِ وجودِ نسخه‌ی جدا همین است. اگر روزی کسی فایل‌های ۵۱۲ پیکسلیِ
  // سرور را مستقیم در public کپی کند، سه مگابایت روی هر بازدیدکننده می‌نشیند
  // و هیچ‌چیز دیگری از کار نمی‌افتد تا کسی بفهمد.
  for (const name of referenced()) {
    const web = statSync(join(WEB, `${name}.png`)).size;
    assert.ok(web < 120_000, `${name}.png در public برابرِ ${(web / 1024).toFixed(0)}KB است`);

    // منبع باید هنوز سرِ جایش باشد، وگرنه دفعه‌ی بعد قابلِ ساختن نیست.
    assert.ok(existsSync(join(RENDERS, `${name}.png`)), `منبعِ ${name} در server/assets/hugo نیست`);
  }
});
