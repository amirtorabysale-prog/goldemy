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

/** نرخ تتر به تومان — نوبیتکس به‌عنوان منبع اول، تبدیل به‌عنوان جایگزین */
export async function fetchUsdIrt() {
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
    /* منبعی باقی نماند */
  }

  return null;
}

/** هر دو قیمت را هم‌زمان می‌گیرد؛ هر کدام که شکست بخورد null می‌شود. */
export async function fetchUpstreamPrices() {
  const [globalGoldSpot, usdIrtPrice] = await Promise.all([fetchGoldSpot(), fetchUsdIrt()]);
  return { globalGoldSpot, usdIrtPrice };
}
