/**
 * رمزگذارِ PNG — بدونِ وابستگیِ تازه.
 *
 * ⚠️ چرا دستی و نه یک کتابخانه: این کد فقط در زمانِ *ساخت* اجرا می‌شود، روی
 * چند ده فایلِ داخلی. یک وابستگیِ باینریِ تازه (sharp و امثالش) به کلِ محیطِ
 * توسعه و به بیلدِ Railway تحمیل می‌شود تا کاری بکند که چهار چانک و یک zlib
 * انجامش می‌دهند.
 *
 * ⚠️ فیلترِ هر سطر انتخاب می‌شود، نه ثابت. نسخه‌ی اول همه‌ی سطرها را با فیلترِ
 * صفر (بدونِ فیلتر) می‌نوشت و تصویرِ عکاسی‌شده تقریباً اصلاً فشرده نمی‌شد:
 * همان تصویری که با انتخابِ فیلتر ۷۶ کیلوبایت است، بی‌فیلتر ۲۵۲ کیلوبایت
 * می‌شد. برای بیست فایل یعنی سه مگابایتِ اضافه روی هر بازدیدکننده‌ی سایت.
 */

import { deflateSync } from 'node:zlib';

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

/** پیش‌بینیِ Paeth — همان تعریفِ استانداردِ PNG. */
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

const BPP = 4; // RGBA

/**
 * یک سطر را با هر پنج فیلتر می‌نویسد و کم‌هزینه‌ترین را برمی‌گرداند.
 *
 * معیار، «مجموعِ قدرمطلقِ بایت‌های علامت‌دار» است — همان اکتشافی که خودِ
 * مستندِ PNG پیشنهاد می‌دهد. دقیق نیست، ولی بدونِ اجرای deflate روی هر پنج
 * حالت، بهترین چیزی است که هست.
 */
function filterRow(row, prev, out) {
  const n = row.length;
  let bestType = 0;
  let bestScore = Infinity;

  for (let type = 0; type < 5; type += 1) {
    let score = 0;
    for (let i = 0; i < n; i += 1) {
      const a = i >= BPP ? row[i - BPP] : 0;
      const b = prev ? prev[i] : 0;
      const c = prev && i >= BPP ? prev[i - BPP] : 0;
      let v;
      switch (type) {
        case 1: v = row[i] - a; break;
        case 2: v = row[i] - b; break;
        case 3: v = row[i] - ((a + b) >> 1); break;
        case 4: v = row[i] - paeth(a, b, c); break;
        default: v = row[i];
      }
      v &= 0xff;
      score += v < 128 ? v : 256 - v;
      if (score >= bestScore) break;
    }
    if (score < bestScore) { bestScore = score; bestType = type; }
  }

  out[0] = bestType;
  for (let i = 0; i < n; i += 1) {
    const a = i >= BPP ? row[i - BPP] : 0;
    const b = prev ? prev[i] : 0;
    const c = prev && i >= BPP ? prev[i - BPP] : 0;
    let v;
    switch (bestType) {
      case 1: v = row[i] - a; break;
      case 2: v = row[i] - b; break;
      case 3: v = row[i] - ((a + b) >> 1); break;
      case 4: v = row[i] - paeth(a, b, c); break;
      default: v = row[i];
    }
    out[i + 1] = v & 0xff;
  }
}

/** @param {{pixels: Buffer, w: number, h: number}} image @returns {Buffer} */
export function encodePng({ pixels, w, h }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // عمقِ بیت
  ihdr[9] = 6;   // RGBA
  // 10..12: فشرده‌سازی، فیلتر و درهم‌بافیِ استاندارد — همه صفر.

  const stride = w * BPP;
  const raw = Buffer.alloc((stride + 1) * h);
  let prev = null;

  for (let y = 0; y < h; y += 1) {
    const row = pixels.subarray(y * stride, (y + 1) * stride);
    filterRow(row, prev, raw.subarray(y * (stride + 1), (y + 1) * (stride + 1)));
    prev = row;
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** PNG/JPEG روی دیسک → پیکسل‌های RGBA، در اندازه‌ی دلخواه. */
export function decodeImage(file, size, { readFileSync, extname }) {
  const ext = extname(file).slice(1).toLowerCase();
  const uri = `data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,${readFileSync(file).toString('base64')}`;
  return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"'
    + ` width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`
    + `<image xlink:href="${uri}" x="0" y="0" width="${size}" height="${size}"`
    + ' preserveAspectRatio="xMidYMid meet"/></svg>';
}
