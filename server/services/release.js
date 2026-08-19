/**
 * Goldemy — شناسه‌ی نسخه‌ی برنامه
 *
 * از package.json خوانده می‌شود، نه هاردکد — تا با هر بالا بردنِ نسخه در
 * package.json، بدون تغییرِ کد دیگری، هم Sentry هم رکوردهای Incident همان
 * نسخه‌ی تازه را برچسب بزنند. اگر روزی CI شماره‌ی کامیت گیت را هم اضافه کرد،
 * فقط همین یک تابع باید عوض شود.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

let cached = null;

export function appRelease() {
  if (cached) return cached;
  try {
    const pkg = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'));
    cached = `goldemy@${pkg.version}`;
  } catch {
    cached = 'goldemy@unknown';
  }
  return cached;
}
