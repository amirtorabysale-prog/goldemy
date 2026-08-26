/**
 * برشِ حالت‌های هوگو از تصویرِ ۳×۳ به فایل‌های جدا.
 *
 * یک بار اجرا می‌شود (و فقط اگر `public/hugo-3d.png` عوض شد):
 *   node scripts/marketing/crop-hugo.mjs
 *
 * ⚠️ چرا از قبل بریده می‌شود و در زمانِ رندر نه: تصویرِ اصلی ۲.۳ مگابایت است
 * و base64 کردنش در هر کارت، هم رندر را کند می‌کند هم SVG را غول. برشِ آماده
 * حدودِ صد کیلوبایت است.
 *
 * ⚠️ نوارِ برچسبِ فارسیِ پایینِ هر خانه عمداً بیرون می‌ماند — روی کارت، متنِ
 * خودمان نوشته می‌شود نه برچسبِ داخلِ تصویر.
 */
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const SRC = 'public/hugo-3d.png';
const OUT_DIR = 'server/assets/hugo';
const IMG_W = 1448;
const IMG_H = 1086;
const TILE_W = IMG_W / 3;
const TILE_H = IMG_H / 3;
/** ارتفاعِ نوارِ برچسب در پایینِ هر خانه. */
/** نوارِ برچسبِ پایینِ هر خانه، به‌علاوه‌ی چند پیکسل برای نوارِ خانه‌ی بالایی
 * که در برشِ اول داخلِ کادر مانده بود. */
const LABEL_H = 40;
const TOP_INSET = 16;
const OUT_PX = 320;

/** فقط حالت‌هایی که برای کارت‌های مارکتینگ معنی دارند. */
const MOODS = [
  { id: 'focused', row: 0, col: 2 },
  { id: 'alert', row: 0, col: 1 },
  { id: 'determined', row: 2, col: 1 },
  { id: 'skeptical', row: 1, col: 2 },
];

const dataUri = `data:image/png;base64,${readFileSync(SRC).toString('base64')}`;
mkdirSync(OUT_DIR, { recursive: true });

for (const { id, row, col } of MOODS) {
  const side = TILE_H - LABEL_H - TOP_INSET;
  // مربعِ وسطِ خانه، بدونِ نوارِ برچسب.
  const x = col * TILE_W + (TILE_W - side) / 2;
  const y = row * TILE_H + TOP_INSET;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"`
    + ` width="${OUT_PX}" height="${OUT_PX}" viewBox="${x} ${y} ${side} ${side}">`
    + `<image xlink:href="${dataUri}" x="0" y="0" width="${IMG_W}" height="${IMG_H}"/></svg>`;

  const png = new Resvg(svg).render().asPng();
  writeFileSync(`${OUT_DIR}/${id}.png`, png);
  console.log(`✅ ${id}.png — ${(png.length / 1024).toFixed(0)}KB`);
}
