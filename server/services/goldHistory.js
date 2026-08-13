/**
 * Goldemy — واردکردن تاریخچه‌ی طلا برای سناریوهای آموزشی
 *
 * سناریوهای «میدان تصمیم» به تاریخچه‌ی واقعی بازار نیاز دارند. بایگانی مظنه از
 * حالا شروع به انباشت کرده (CANDLE_RETENTION_DAYS در server/types.js) ولی تا
 * پر شدنش ماه‌ها طول می‌کشد. تا آن موقع از تاریخچه‌ی رایگانِ انس جهانی استفاده
 * می‌شود.
 *
 * ⚠️ این یک انتخاب آگاهانه است: محور آموزش «درک شرایط معامله» است، نه اینکه
 * نماد دقیقاً مظنه باشد. رفتار FOMO، شکست کاذب و پولبک روی هر نمودار قیمتی
 * یکسان‌اند. سناریو با منبعش برچسب می‌خورد تا هیچ‌وقت وانمود نشود مظنه است.
 *
 * منبع: کندل‌های PAXG/USDT از بایننس. PAX Gold یک توکن پشتوانه‌دار است که هر
 * واحدش یک اونس تروآی طلاست، پس قیمتش عملاً همان انس جهانی است. دلیل انتخابش:
 * رایگان، بدون کلید، کندل یک‌دقیقه‌ای، و تاریخچه‌ی عمیق.
 */

const BINANCE_KLINES = 'https://api.binance.com/api/v3/klines';

/** بایننس در هر درخواست حداکثر همین تعداد کندل می‌دهد. */
const PAGE_LIMIT = 1000;

/** سقف کندلِ یک سناریو. بیشتر از این نه خوانده می‌شود نه کسی تا آخرش می‌رود. */
export const MAX_DATASET_CANDLES = 5000;

/** بازه‌های پشتیبانی‌شده و طولشان بر حسب ثانیه. */
export const INTERVALS = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '4h': 14400,
};

export const DEFAULT_SYMBOL = 'PAXGUSDT';

/**
 * تبدیل پاسخ خام بایننس به شکل کندلِ داخلی.
 *
 * هر ردیف بایننس یک آرایه است:
 *   [openTime(ms), open, high, low, close, volume, closeTime, ...]
 *
 * تابع خالص است تا بشود بدون شبکه تستش کرد — همان الگویی که بقیه‌ی سرویس‌ها
 * دارند.
 */
export function normalizeKlines(rows) {
  if (!Array.isArray(rows)) return [];

  const out = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 5) continue;

    const time = Math.floor(Number(row[0]) / 1000);
    const open = Number(row[1]);
    const high = Number(row[2]);
    const low = Number(row[3]);
    const close = Number(row[4]);

    // ردیف خراب بی‌صدا کنار گذاشته می‌شود؛ یک کندل ناقص نباید کل واردکردن را
    // بشکند، ولی نباید هم وارد داده‌ی سناریو شود.
    if (![time, open, high, low, close].every(Number.isFinite)) continue;
    // 🐛 شرط «مثبت بودنِ زمان» لازم است، نه فقط عددی بودنش: Number(null) برابر
    // صفر است، پس ردیفی که اصلاً زمان ندارد به‌عنوان کندلِ سال ۱۹۷۰ پذیرفته
    // می‌شد و بی‌سروصدا وارد داده‌ی سناریو می‌شد.
    if (time <= 0) continue;
    if (open <= 0 || high <= 0 || low <= 0 || close <= 0) continue;
    if (high < low) continue;

    out.push({ time, open, high, low, close });
  }

  // بایننس ترتیب صعودی می‌دهد، ولی به آن تکیه نمی‌کنیم: چارت و تبدیلِ
  // زمان‌به‌اندیس هر دو به ترتیب صعودی و بدون تکرار نیاز دارند.
  out.sort((a, b) => a.time - b.time);
  return dedupeByTime(out);
}

/** حذف کندل‌های هم‌زمان — آخرینِ هر زمان برنده است. */
export function dedupeByTime(candles) {
  const out = [];
  for (const c of candles) {
    if (out.length > 0 && out[out.length - 1].time === c.time) out[out.length - 1] = c;
    else out.push(c);
  }
  return out;
}

/**
 * بررسی درخواست واردکردن، پیش از هر تماس شبکه‌ای.
 *
 * جدا و خالص است تا مسیر ادمین بتواند بدون رفتن به اینترنت خطا برگرداند.
 */
export function validateImportRequest({ symbol, interval, startTime, endTime }) {
  const step = INTERVALS[interval];
  if (!step) {
    return { ok: false, error: `بازه نامعتبر است. مجاز: ${Object.keys(INTERVALS).join('، ')}` };
  }

  const from = Math.floor(Number(startTime));
  const to = Math.floor(Number(endTime));
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    return { ok: false, error: 'بازه‌ی زمانی نامعتبر است.' };
  }
  if (to <= from) return { ok: false, error: 'زمان پایان باید بعد از شروع باشد.' };

  const expected = Math.ceil((to - from) / step);
  if (expected > MAX_DATASET_CANDLES) {
    return {
      ok: false,
      error: `این بازه حدود ${expected} کندل می‌شود؛ حداکثر ${MAX_DATASET_CANDLES} کندل قابل واردکردن است. بازه را کوتاه‌تر کن یا تایم‌فریم را بزرگ‌تر.`,
    };
  }

  const clean = String(symbol || DEFAULT_SYMBOL).toUpperCase();
  if (!/^[A-Z0-9]{5,20}$/.test(clean)) return { ok: false, error: 'نماد نامعتبر است.' };

  return { ok: true, request: { symbol: clean, interval, step, from, to, expected } };
}

/**
 * واکشی یک صفحه از بایننس.
 *
 * جدا نگه داشته شده تا در تست بشود جایش تابع ساختگی گذاشت.
 */
async function fetchPage({ symbol, interval, from, to, fetchImpl }) {
  const url = `${BINANCE_KLINES}?symbol=${symbol}&interval=${interval}`
    + `&startTime=${from * 1000}&endTime=${to * 1000}&limit=${PAGE_LIMIT}`;

  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`منبع تاریخچه پاسخ نداد (کد ${res.status}).`);
  return res.json();
}

/**
 * واردکردن کامل یک بازه، با صفحه‌بندی.
 *
 * بایننس در هر تماس حداکثر هزار کندل می‌دهد، پس بازه‌های بلندتر چند تماس لازم
 * دارند. حلقه با «زمانِ آخرین کندلِ گرفته‌شده» جلو می‌رود، نه با شمارنده — اگر
 * بازار در بخشی از بازه کندل نداشته باشد، شمارنده گیر می‌کرد.
 */
export async function importHistory(options) {
  const check = validateImportRequest(options);
  if (!check.ok) return check;

  const { symbol, interval, step, from, to } = check.request;
  const fetchImpl = options.fetchImpl || fetch;

  const candles = [];
  let cursor = from;
  // سقف تعداد تماس: هر صفحه حداقل یک کندل جلو می‌برد، ولی حلقه‌ی بی‌پایان
  // در برابر پاسخ غیرمنتظره باید غیرممکن باشد.
  const maxPages = Math.ceil(MAX_DATASET_CANDLES / PAGE_LIMIT) + 2;

  for (let page = 0; page < maxPages && cursor < to; page++) {
    const rows = await fetchPage({ symbol, interval, from: cursor, to, fetchImpl });
    const batch = normalizeKlines(rows);
    if (batch.length === 0) break;

    candles.push(...batch);
    const last = batch[batch.length - 1].time;
    if (last <= cursor) break;   // هیچ پیشرفتی نشد — منبع همان صفحه را برمی‌گرداند
    cursor = last + step;
  }

  const merged = dedupeByTime(candles).slice(0, MAX_DATASET_CANDLES);
  if (merged.length === 0) {
    return { ok: false, error: 'برای این بازه هیچ کندلی پیدا نشد.' };
  }

  return {
    ok: true,
    dataset: {
      candles: merged,
      timeframe: Math.round(step / 60),
      startTime: merged[0].time,
      endTime: merged[merged.length - 1].time,
      source: `Binance ${symbol} (${interval})`,
    },
  };
}
