/**
 * Goldemy — Upstream Price Fetchers
 *
 * منبع مورد اعتماد قیمت. این ماژول از خودِ سرور به APIهای عمومی وصل می‌شود تا
 * تعیین قیمت به گزارش کلاینت‌ها (که قابل جعل است) وابسته نباشد.
 * هر تابع در صورت شکست null برمی‌گرداند و هرگز throw نمی‌کند.
 */

const FETCH_TIMEOUT_MS = 6000;

async function fetchJson(url, options = {}) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** اونس جهانی طلا (دلار) از اسکنر تریدینگ‌ویو */
export async function fetchGoldSpot() {
  try {
    const data = await fetchJson('https://scanner.tradingview.com/cfd/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbols: { tickers: ['OANDA:XAUUSD'] }, columns: ['close'] }),
    });
    const value = Number(data?.data?.[0]?.d?.[0]);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * نرخ تتر به تومان — نوبیتکس و تبدیل، صرافی‌های ایرانی که معمولاً فقط از IP
 * داخل ایران در دسترس‌اند. سروری که خارج از ایران میزبانی شده معمولاً به این‌ها
 * نمی‌رسد؛ این تلاش‌ها رایگان و بی‌ضررند، پس همچنان اول امتحان می‌شوند — اگر
 * روزی زیرساخت شبکه عوض شد (مثلاً یک VPS داخل ایران به‌عنوان پراکسی)، بدون
 * تغییر کد به‌طور خودکار استفاده می‌شوند.
 */
async function fetchUsdFromIranianExchanges() {
  try {
    const data = await fetchJson('https://api.nobitex.ir/v2/orderbook/USDTIRT');
    if (data?.status === 'ok' && Array.isArray(data.asks) && data.asks.length > 0) {
      const rial = Number(data.asks[0][0]);
      if (Number.isFinite(rial) && rial > 0) return Math.floor(rial / 10); // ریال → تومان
    }
  } catch {
    /* منبع بعدی امتحان می‌شود */
  }

  try {
    const data = await fetchJson('https://api1.tabdeal.org/api/v1/ticker/price?symbol=USDTIRT');
    const value = Number(data?.price);
    if (Number.isFinite(value) && value > 0) return Math.floor(value);
  } catch {
    /* منبع بعدی امتحان می‌شود */
  }

  return null;
}

/**
 * نرخ آزاد تتر/تومان از وب‌سرویس نواسان (api.navasan.tech) — یک API رسمی و
 * مستندسازی‌شده، برخلاف بونبست که برای جلوگیری از همین کار (اسکرپ خودکار) یک
 * توکن ضدربات دارد. سهمیه‌ی رایگانش ۱۲۰ درخواست در ماه است، پس این تابع باید
 * با فاصله‌ی زیاد صدا زده شود (رجوع کنید به NAVASAN_REFRESH_MS در index.js) —
 * نه با همان فرکانس تیک بازار.
 */
export async function fetchUsdFromNavasan(apiKey) {
  if (!apiKey) return null;
  try {
    const data = await fetchJson(`https://api.navasan.tech/latest/?api_key=${encodeURIComponent(apiKey)}`);
    const raw = data?.usd_sell?.value ?? data?.usd_buy?.value;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
  } catch {
    return null;
  }
}

/**
 * نرخ تتر/تومان: اول منابع رایگان صرافی‌های ایرانی (که معمولاً از خارج ایران
 * شکست می‌خورند)، در نهایت نواسان (اگر کلید API تنظیم شده باشد).
 */
export async function fetchUsdIrt(navasanApiKey) {
  const fromIran = await fetchUsdFromIranianExchanges();
  if (fromIran !== null) return fromIran;
  return fetchUsdFromNavasan(navasanApiKey);
}
