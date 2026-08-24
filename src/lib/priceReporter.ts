/**
 * Goldemy — گزارش‌گر قیمت سمت کلاینت
 *
 * ⚠️ این داده هرگز مستقیماً قیمت بازار را تعیین نمی‌کند. سرور خودش از منبع اصلی
 * قیمت می‌گیرد؛ این گزارش فقط ورودیِ یک اجماع بین چند کلاینت است و سرور آن را
 * صرفاً به‌عنوان پشتیبان استفاده می‌کند (server/services/priceService.js).
 * هر عدد مالی‌ای که از مرورگر بیاید غیرقابل‌اعتماد است و کد سرور با همین فرض
 * نوشته شده.
 *
 * چرا چند منبع پشت سر هم: کاربر ایرانی ممکن است VPN روشن داشته باشد یا صرافی
 * از سمت او در دسترس نباشد. هر منبع که جواب داد، بقیه امتحان نمی‌شوند.
 */

/** آخرین قیمت معتبرِ دیده‌شده. با شکست همه‌ی منابع، همین می‌ماند و صفر نمی‌شود. */
export type LivePrices = { usd: number | null; gold: number | null };

/** کف پذیرش — عددی کمتر از این یعنی پاسخ خراب یا واحد اشتباه، نه قیمت واقعی. */
const MIN_USD_IRT = 50_000;
const MIN_GOLD_USD = 2_000;

async function fromNobitex(): Promise<number | null> {
  const res = await fetch('https://api.nobitex.ir/v2/orderbook/USDTIRT');
  const data = await res.json();
  if (data?.status === 'ok' && data.asks?.length > 0) {
    // نوبیتکس ریال می‌دهد و سایت تومان کار می‌کند.
    return Math.floor(Number(data.asks[0][0]) / 10);
  }
  return null;
}

/**
 * ⚠️ تبدیل حذف شد: آدرسِ `api1.tabdeal.org/.../ticker/price` الان ۴۰۴ می‌دهد،
 * یعنی مدت‌ها بود بی‌صدا شکست می‌خورد و فقط یک منبعِ ظاهری بود.
 * والکس جایش آمد — همان جفت‌ارز، مستقیم به تومان، و از خارج ایران هم در دسترس.
 */
async function fromWallex(): Promise<number | null> {
  const res = await fetch('https://api.wallex.ir/v1/markets');
  const data = await res.json();
  const raw = data?.result?.symbols?.USDTTMN?.stats?.lastPrice;
  return raw ? Math.floor(Number(raw)) : null;
}

/** پراکسی، برای وقتی که VPN روشن است و دسترسی مستقیم به صرافی ایرانی نیست. */
async function fromProxy(): Promise<number | null> {
  const target = `https://api.nobitex.ir/v2/orderbook/USDTIRT?t=${Date.now()}`;
  const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(target)}`);
  const data = await res.json();
  if (data?.status === 'ok' && data.asks?.length > 0) {
    return Math.floor(Number(data.asks[0][0]) / 10);
  }
  return null;
}

async function fromTradingView(): Promise<number | null> {
  const res = await fetch('https://scanner.tradingview.com/cfd/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: JSON.stringify({ symbols: { tickers: ['OANDA:XAUUSD'] }, columns: ['close'] }),
  });
  const data = await res.json();
  const value = data?.data?.[0]?.d?.[0];
  return value ? Number(value) : null;
}

/** اولین منبعی که عدد بدهد برنده است؛ شکست هر کدام بی‌صداست. */
async function firstOf(sources: (() => Promise<number | null>)[]): Promise<number | null> {
  for (const source of sources) {
    try {
      const value = await source();
      if (value) return value;
    } catch { /* منبع بعدی */ }
  }
  return null;
}

/**
 * قیمت‌های تازه را می‌گیرد و `previous` را به‌روز می‌کند.
 *
 * مقدار قبلی عمداً نگه داشته می‌شود: اگر این دور هیچ منبعی جواب ندهد، بهتر است
 * آخرین قیمت معتبر گزارش شود تا اینکه اجماع سرور با یک صفر مسموم شود.
 */
export async function collectPrices(previous: LivePrices): Promise<LivePrices> {
  const [usd, gold] = await Promise.all([
    firstOf([fromNobitex, fromWallex, fromProxy]),
    firstOf([fromTradingView]),
  ]);

  return {
    usd: usd && usd > MIN_USD_IRT ? usd : previous.usd,
    gold: gold && gold > MIN_GOLD_USD ? gold : previous.gold,
  };
}
