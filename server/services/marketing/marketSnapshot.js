/**
 * Goldemy — قیمتِ بازار برای محتوای مارکتینگ، با واحدهای درست
 *
 * 🐛 مشکلی که این را لازم کرد: `PriceService.getDiagnostics().gold.value`
 * **دلار بر اونس** است (خطِ ۲۹ همان فایل: `gold: { min: 500, max: 20000 }`).
 * هم کارتِ تصویری و هم پرامپتِ مدل آن را «تومان بر گرم» برچسب زدند، و مدل
 * پستی نوشت که می‌گفت «نرخ طلا ۴۶۱۴ تومان است» — عددی که حدودِ چهار مرتبه‌ی
 * بزرگی با واقعیت فاصله دارد.
 *
 * ⚠️ سه عددِ متفاوت با سه واحدِ متفاوت در این سیستم وجود دارد و اسمشان همه
 * «طلا»ست. هر جا قیمت نشان داده می‌شود باید از این‌جا بیاید، نه مستقیم از
 * PriceService:
 *
 *   `spotUsd`  — اونسِ جهانی، دلار
 *   `mazne`    — مظنه‌ی مثقالِ ۱۷ عیار، تومان
 *   `gram`     — گرمِ آبشده، تومان  ← عددی که کاربرِ ایرانی «قیمت طلا» می‌داندش
 */

import { PriceService } from '../priceService.js';
import { gramPriceFromMazne } from '../portfolio.js';

/**
 * @returns {{spotUsd: number|null, usdIrt: number|null, mazne: number|null, gram: number|null}}
 *   هر کدام که واقعی نباشد null است — عددِ بذر (seed) بهتر است اصلاً نیاید
 *   تا مدل به یک قیمتِ ساختگی استناد نکند.
 */
export function marketSnapshot() {
  const diag = PriceService.getDiagnostics();

  const real = (block) => (block?.source === 'upstream' || block?.source === 'reporter'
    ? Number(block.value) || null
    : null);

  // 🐛 `_mazne` مقدارِ اولیه‌اش از `SEED_GOLD × SEED_USD` ساخته می‌شود، پس
  // *همیشه* عددی دارد — حتی وقتی هیچ قیمتِ واقعی‌ای نیامده. نسخه‌ی اول همان
  // را برمی‌داشت و یعنی صفحه‌ی عمومیِ قیمت می‌توانست قیمتِ بذر را به‌عنوان
  // قیمتِ بازار منتشر کند.
  //
  // `PriceService.isReal()` دقیقاً برای همین در پروژه وجود دارد و توضیحش
  // می‌گوید چرا: مظنه حاصل‌ضربِ اونس و دلار است، پس تا هر دو واقعی نشوند
  // قابلِ استناد نیست.
  const trustworthy = PriceService.isReal();
  const mazne = trustworthy ? Number(PriceService.getLiveTick()?.maznePrice) || null : null;

  return {
    spotUsd: real(diag?.gold),
    usdIrt: real(diag?.usd),
    mazne,
    gram: mazne ? gramPriceFromMazne(mazne) || null : null,
  };
}

const fmt = (v) => new Intl.NumberFormat('en-US').format(Math.round(Number(v) || 0));

/**
 * بخشِ قیمتِ پرامپت.
 *
 * ⚠️ واحدها صریح نوشته می‌شوند و اونسِ دلاری از قیمتِ تومانی جدا می‌ماند. اگر
 * فقط عدد داده شود، مدل خودش واحد را حدس می‌زند — و همان کاری را کرد که این
 * فایل برای رفعش ساخته شد.
 */
export function marketPromptSection(snap) {
  if (!snap?.gram && !snap?.spotUsd) return '';

  const lines = ['قیمتِ زنده‌ی همین لحظه (این اعداد واقعی‌اند و می‌توانی به آن‌ها استناد کنی):'];
  if (snap.gram) lines.push(`- طلای آبشده: ${fmt(snap.gram)} تومان بر هر گرم`);
  if (snap.mazne) lines.push(`- مظنه (مثقالِ ۱۷ عیار): ${fmt(snap.mazne)} تومان`);
  if (snap.usdIrt) lines.push(`- دلار: ${fmt(snap.usdIrt)} تومان`);
  if (snap.spotUsd) lines.push(`- اونسِ جهانی: ${fmt(snap.spotUsd)} دلار (توجه: دلار بر اونس، نه تومان)`);

  lines.push('⚠️ واحدها را جابه‌جا نکن. «تومان بر گرم» با «دلار بر اونس» زمین تا آسمان فرق دارد.');
  return lines.join('\n');
}
