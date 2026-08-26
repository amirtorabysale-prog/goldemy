/**
 * برداشتنِ پس‌زمینه‌ی سفیدِ تصویرهای هوگو.
 *
 *   node scripts/marketing/hugo-cutout.mjs
 *
 * هر JPEG/PNG داخلِ `server/assets/hugo/` را می‌خواند، پس‌زمینه‌ی سفیدش را
 * شفاف می‌کند و با نامِ انگلیسیِ مرتب‌شده کنارش می‌نویسد.
 *
 * ⚠️ چرا خودکار و نه «PNG شفاف بفرست»: بیست‌وپنج فایل است. یک اسکریپت که
 * یک‌بار نوشته شود، از بیست‌وپنج بار صادر کردنِ دستی مطمئن‌تر است — و اگر
 * روزی تصویرها عوض شدند، دوباره اجرا می‌شود.
 *
 * ⚠️ **سفیدِ داخلِ تصویر دست نمی‌خورد.** الگوریتم از لبه‌ها flood fill می‌کند،
 * نه «هر پیکسلِ سفید». تفاوتش حیاتی است: سفیدیِ چشمِ هوگو به لبه وصل نیست،
 * پس می‌ماند. نسخه‌ی ساده‌ی «هر سفیدی را بردار» چشم‌ها را سوراخ می‌کرد.
 */

import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { deflateSync } from 'node:zlib';

const DIR = 'server/assets/hugo';
const SIZE = 512;

/** بالاتر از این روشنایی و کم‌رنگ‌تر از این اشباع = پس‌زمینه. */
const BG_LUMA = 236;
const BG_SPREAD = 18;
/** حاشیه‌ی نرم: پیکسل‌های لبه‌ی نیمه‌سفید که وگرنه هاله‌ی سفید می‌سازند. */
const EDGE_LUMA = 208;

const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const spread = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);

const isBackground = (p, i) => luma(p[i], p[i + 1], p[i + 2]) >= BG_LUMA
  && spread(p[i], p[i + 1], p[i + 2]) <= BG_SPREAD;

/** JPEG/PNG → پیکسل‌های RGBA، از راهِ resvg (تنها رمزگشای تصویری که داریم). */
function decode(file) {
  const uri = `data:image/${extname(file).slice(1).replace('jpeg', 'jpeg')};base64,`
    + readFileSync(file).toString('base64');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"'
    + ` width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">`
    + `<image xlink:href="${uri}" x="0" y="0" width="${SIZE}" height="${SIZE}"`
    + ' preserveAspectRatio="xMidYMid meet"/></svg>';

  const out = new Resvg(svg).render();
  return { pixels: Buffer.from(out.pixels), w: out.width, h: out.height };
}

/**
 * پس‌زمینه‌ی متصل‌به‌لبه را شفاف می‌کند.
 *
 * ⚠️ resvg خودش پشتِ تصویر را شفاف می‌گذارد، پس بخشی از کادر از قبل alpha=0
 * است. آن‌ها هم نقطه‌ی شروعِ flood fill‌اند، وگرنه سفیدیِ گوشه‌ها که فقط از
 * راهِ ناحیه‌ی شفاف به لبه وصل است، باقی می‌ماند.
 */
function cutout({ pixels, w, h }) {
  const seen = new Uint8Array(w * h);
  const stack = [];

  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const n = y * w + x;
    if (seen[n]) return;
    const i = n * 4;
    // ⚠️ پیکسلِ *نیمه‌شفاف* هم پس‌زمینه است، نه فقط پیکسلِ سفید. resvg لبه‌ی
    // خودِ تصویر را ضدلبه می‌کند و آن‌جا آلفا بین صفر و ۲۵۵ می‌افتد؛ چون رنگ
    // premultiplied می‌شود، روشنایی‌اش پایین می‌آید و از فیلترِ «سفید» رد
    // می‌شد. نتیجه دو خطِ عمودیِ تمام‌قدِ کم‌رنگ در دو لبه بود.
    //
    // بدنه‌ی خودِ هوگو همیشه آلفای ۲۵۵ دارد (روی سفید رندر شده)، پس این شرط
    // چیزی از او نمی‌خورد.
    if (pixels[i + 3] >= 250 && !isBackground(pixels, i)) return;
    seen[n] = 1;
    stack.push(n);
  };

  for (let x = 0; x < w; x += 1) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y += 1) { push(0, y); push(w - 1, y); }

  while (stack.length) {
    const n = stack.pop();
    pixels[n * 4 + 3] = 0;
    const x = n % w;
    const y = (n - x) / w;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }

  // ── پایینِ کادر: فاصله‌ی بینِ اندام‌ها و سایه‌ی روی زمین ──
  //
  // 🐛 flood fill از لبه‌ها فقط چیزی را می‌گیرد که به بیرون *وصل* باشد. فاصله‌ی
  // بینِ دو پای هوگو از هر طرف با خودِ بدن بسته شده، پس دست‌نخورده می‌ماند —
  // یک لکه‌ی سفیدِ روشن وسطِ کارتِ تیره. سایه‌ی زیرِ پا هم برای فیلترِ «سفید»
  // زیادی خاکستری بود و همان‌جا می‌ماند.
  //
  // ⚠️ حل‌کننده *رنگ* است نه روشنایی: خودِ هوگو همه‌جا گرم است (اختلافِ
  // کانال‌هایش ۶۰ تا ۹۰ است، حتی روی شکمِ کرمی‌اش)، ولی هم پس‌زمینه هم سایه
  // کاملاً بی‌رنگ‌اند — اختلافِ کانالِ زیرِ ۵. پس «خاکستریِ روشن» چیزی از
  // بدنش نمی‌خورد.
  //
  // ⚠️ ولی فقط در پایینِ کادر. سفیدیِ چشم و شیشه‌ی عینک هم بی‌رنگ‌اند و همین
  // شرط بالای کادر، صورتش را سوراخ می‌کند — دقیقاً همان چیزی که این اسکریپت
  // از اول با flood fill از آن پرهیز کرد.
  const LOWER = h * 0.55;
  const GRAY_LUMA = 150;
  const GRAY_SPREAD = 20;
  const isGroundGray = (p, i) => p[i + 3] > 0
    && spread(p[i], p[i + 1], p[i + 2]) <= GRAY_SPREAD
    && luma(p[i], p[i + 1], p[i + 2]) >= GRAY_LUMA;

  const holeSeen = new Uint8Array(w * h);

  for (let n = 0; n < w * h; n += 1) {
    if (holeSeen[n] || !isGroundGray(pixels, n * 4)) continue;

    const region = [];
    const stack2 = [n];
    holeSeen[n] = 1;
    let top = h;

    while (stack2.length) {
      const c = stack2.pop();
      region.push(c);
      const x = c % w;
      const y = (c - x) / w;
      if (y < top) top = y;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const m = ny * w + nx;
        if (holeSeen[m] || !isGroundGray(pixels, m * 4)) continue;
        holeSeen[m] = 1;
        stack2.push(m);
      }
    }

    // ⚠️ لکه‌های ریز دست نمی‌خورند: بازتابِ نور روی نوکِ کفش هم بی‌رنگ است و
    // برداشتنش یک سوراخِ بی‌معنی می‌گذارد.
    if (top >= LOWER && region.length >= 100) {
      for (const c of region) pixels[c * 4 + 3] = 0;
    }
  }

  // ── نرم کردنِ لبه ──
  // پیکسل‌های نیمه‌سفیدِ چسبیده به ناحیه‌ی شفاف، هاله‌ی سفید می‌سازند. آلفایشان
  // به‌نسبتِ روشنایی کم می‌شود تا مرز طبیعی بیفتد، نه اره‌ای.
  const alpha = new Uint8Array(w * h);
  for (let n = 0; n < w * h; n += 1) alpha[n] = pixels[n * 4 + 3];

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const n = y * w + x;
      if (alpha[n] === 0) continue;
      const i = n * 4;
      const l = luma(pixels[i], pixels[i + 1], pixels[i + 2]);
      if (l < EDGE_LUMA || spread(pixels[i], pixels[i + 1], pixels[i + 2]) > BG_SPREAD * 2) continue;

      const touchesHole = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < w && ny < h && alpha[ny * w + nx] === 0;
      });
      if (!touchesHole) continue;

      const t = Math.min(1, Math.max(0, (255 - l) / (255 - EDGE_LUMA)));
      pixels[i + 3] = Math.round(255 * t);
    }
  }

  return { pixels, w, h };
}

// ── رمزگذارِ PNG ──
// ⚠️ عمداً بدونِ وابستگیِ تازه: PNG با یک zlib و چهار چانک ساخته می‌شود و این
// اسکریپت فقط روی چند فایلِ داخلی اجرا می‌شود، نه در زمانِ اجرا.

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng({ pixels, w, h }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // عمقِ بیت
  ihdr[9] = 6;   // RGBA
  // 10..12: فشرده‌سازی، فیلتر و درهم‌بافیِ استاندارد — همه صفر.

  // هر سطر با یک بایتِ فیلتر (۰ = بدونِ فیلتر) شروع می‌شود.
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * (w * 4 + 1)] = 0;
    pixels.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * «Neutral  Friendly.jpeg» → «neutral-friendly»
 *
 * ⚠️ نامِ غیرلاتین به رشته‌ی خالی تبدیل می‌شود و فایل را «.png» می‌کند — یک بار
 * همین شد و «نگاه به بالا.jpeg» بی‌نام از آب درآمد. اسمِ فارسی باید نگاشت
 * داشته باشد، نه اینکه بی‌صدا حذف شود.
 */
const FA_NAMES = {
  'نگاه به بالا': 'looking-up',
};

function slugify(name) {
  const base = basename(name, extname(name)).trim();
  if (FA_NAMES[base]) return FA_NAMES[base];

  const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) throw new Error(`نامِ «${base}» به هیچ اسمِ لاتینی تبدیل نشد؛ به FA_NAMES اضافه‌اش کن.`);
  return slug;
}

/**
 * ⚠️ فقط JPEG. خروجیِ خودِ اسکریپت PNG است، پس اگر PNG هم خوانده شود، اجرای
 * دوم روی نتیجه‌ی اجرای اول کار می‌کند و پوشه دو برابر می‌شود. دو بار همین شد
 * — یک بار ۵۷ فایل، بار بعد ۵۶.
 *
 * یعنی: منبع همیشه JPEG است و خروجی همیشه PNG. اسکریپت هر چند بار اجرا شود،
 * همان نتیجه را می‌دهد.
 */
const files = readdirSync(DIR).filter((f) => /\.jpe?g$/i.test(f));
let done = 0;

for (const file of files) {
  const slug = slugify(file);
  const target = join(DIR, `${slug}.png`);

  const png = encodePng(cutout(decode(join(DIR, file))));
  const transparent = (() => {
    // ⚠️ اگر هیچ پیکسلی شفاف نشد، یعنی پس‌زمینه سفید نبوده — فایل را دست‌نخورده
    // بگذار و بگو، نه اینکه یک خروجیِ بی‌تفاوت بنویسی و ادمین فکر کند کار کرد.
    const { pixels } = cutout(decode(join(DIR, file)));
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] === 0) return true;
    return false;
  })();

  if (!transparent) {
    console.log(`⚠️  ${file} — پس‌زمینه‌ی سفیدی پیدا نشد؛ رد شد.`);
    continue;
  }

  // ⚠️ منبع تغییرِ نام *نمی‌دهد*. نسخه‌ی اول به `<slug>.original.jpeg` عوضش
  // می‌کرد و اجرای دوم روی همان نامِ عوض‌شده دوباره کار می‌کرد — پوشه از ۲۹
  // فایل به ۵۷ رسید و نام‌ها «angry-furious-original-original» شدند.
  // اسکریپتی که چندبار اجرا شود باید هربار همان نتیجه را بدهد.
  writeFileSync(target, png);
  console.log(`✅ ${slug}.png — ${(png.length / 1024).toFixed(0)}KB`);
  done += 1;
}

console.log(`\n${done} تصویر آماده شد.`);
