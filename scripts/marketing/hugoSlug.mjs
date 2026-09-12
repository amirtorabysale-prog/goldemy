/**
 * Goldemy — نامِ PNG ِ هوگو از روی نامِ JPEG ِ منبع
 *
 * جدا از `hugo-cutout.mjs` است چون آن اسکریپت به‌محضِ import اجرا می‌شود و
 * تست نمی‌تواند از آن بخواند. ولی قاعده‌ی نام‌گذاری باید *یک* جا باشد.
 *
 * 🐛 تستِ «هر PNG یک منبعِ JPEG دارد» پیش‌تر نامِ JPEG را خام و حساس به
 * حروف مقایسه می‌کرد، در حالی که این تابع حروف را کوچک می‌کند. منبعِ
 * `WinkingCheerful.jpeg` خروجیِ `winkingcheerful.png` می‌دهد و تست آن را
 * «بی‌منبع» می‌دید. روی ویندوز فقط به این دلیل سبز بود که حروفِ نامِ فایل روی
 * دیسک اتفاقاً کوچک مانده بود؛ یک checkout به کامیتِ قدیمی‌تر حروف را برگرداند
 * و تست قرمز شد. روی لینوکس همیشه قرمز بود.
 */

import { basename, extname } from 'node:path';

/**
 * ⚠️ نامِ غیرلاتین به رشته‌ی خالی تبدیل می‌شود و فایل را «.png» می‌کند — یک بار
 * همین شد و «نگاه به بالا.jpeg» بی‌نام از آب درآمد. اسمِ فارسی باید نگاشت
 * داشته باشد، نه اینکه بی‌صدا حذف شود.
 */
const FA_NAMES = {
  'نگاه به بالا': 'looking-up',
};

/** «Neutral  Friendly.jpeg» → «neutral-friendly» */
export function slugify(name) {
  const base = basename(name, extname(name)).trim();
  if (FA_NAMES[base]) return FA_NAMES[base];

  const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) throw new Error(`نامِ «${base}» به هیچ اسمِ لاتینی تبدیل نشد؛ به FA_NAMES اضافه‌اش کن.`);
  return slug;
}
