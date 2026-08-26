/**
 * نسخه‌ی وبِ تصویرهای هوگو.
 *
 *   node scripts/marketing/hugo-web.mjs
 *
 * از `server/assets/hugo/*.png` (خروجیِ hugo-cutout.mjs، پانصد‌ودوازده پیکسل،
 * حدودِ ۳۰۰ کیلوبایت) نسخه‌ی کوچکِ سایت را در `public/hugo/` می‌سازد.
 *
 * ⚠️ چرا کپیِ جدا و نه همان فایل‌ها: آن‌ها برای کارتِ تلگرام‌اند و روی سرور
 * زندگی می‌کنند؛ مرورگر هیچ‌وقت لمسشان نمی‌کند. سه‌صد کیلوبایت برای تصویری که
 * روی صفحه ۱۲۰ پیکسل نشان داده می‌شود، ده برابرِ چیزی است که لازم است.
 *
 * ⚠️ فقط حالت‌هایی ساخته می‌شوند که `src/hugo/portraits.ts` واقعاً به آن‌ها
 * ارجاع می‌دهد. اگر همه‌ی بیست‌وهشت‌تا ساخته شوند، بیست‌وچند فایلِ بی‌مصرف در
 * دیپلوی می‌نشیند که هیچ‌وقت درخواست نمی‌شوند.
 */

import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { encodePng, decodeImage } from './png.mjs';

const SRC = 'server/assets/hugo';
const OUT = 'public/hugo';

/**
 * ⚠️ دو برابرِ بزرگ‌ترین جایی که نشان داده می‌شود (۱۲۸ پیکسل)، تا روی نمایشگرِ
 * رتینا هم تیز بماند. بزرگ‌تر از این فقط بایت است، نه وضوح.
 */
const SIZE = 256;

/**
 * فهرست از خودِ `portraits.ts` خوانده می‌شود تا دو جا از هم جدا نیفتند.
 *
 * ⚠️ با regex، نه با import: آن فایل TypeScript است و این اسکریپت با نودِ
 * خام اجرا می‌شود. رشته‌های داخلِ آرایه‌ها همان چیزی‌اند که لازم داریم.
 */
function wantedMoods() {
  const src = readFileSync('src/hugo/portraits.ts', 'utf8');
  const block = src.slice(src.indexOf('PORTRAITS'));
  return [...new Set(block.match(/'[a-z]+(?:-[a-z]+)*'/g).map((s) => s.slice(1, -1)))]
    .filter((name) => existsSync(join(SRC, `${name}.png`)));
}

mkdirSync(OUT, { recursive: true });

const moods = wantedMoods();
if (!moods.length) {
  console.error('هیچ حالتی در portraits.ts پیدا نشد — مسیر یا نامِ آرایه عوض شده؟');
  process.exit(1);
}

let total = 0;
for (const mood of moods) {
  const svg = decodeImage(join(SRC, `${mood}.png`), SIZE, { readFileSync, extname });
  const out = new Resvg(svg).render();
  const png = encodePng({ pixels: Buffer.from(out.pixels), w: out.width, h: out.height });

  writeFileSync(join(OUT, `${mood}.png`), png);
  total += png.length;
  console.log(`✅ ${mood}.png — ${(png.length / 1024).toFixed(0)}KB`);
}

console.log(`\n${moods.length} تصویر — ${(total / 1024).toFixed(0)}KB روی هم.`);
console.log('⚠️ هر بار فقط یکی از این‌ها دانلود می‌شود، نه همه‌شان.');
