import fetch from 'node-fetch';

class PriceService {
  static currentMazne = 82000000; 
  static currentGoldSpot = 4117.50; // قیمت اونس تریدینگ‌ویو
  static currentUsdPrice = 191000;  // قیمت دلار/تتر صرافی تبدیل

  // ۱. دریافت مستقیم و دقیق قیمت اونس طلا از API اسکنر تریدینگ‌ویو (OANDA:XAUUSD)
  static async fetchGoldSpotFromTradingView() {
    try {
      const res = await fetch('https://scanner.tradingview.com/cfd/scan', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0'
        },
        body: JSON.stringify({
          symbols: { tickers: ["OANDA:XAUUSD"] },
          columns: ["close"]
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.data?.[0]?.d?.[0]) {
          // دیتای دقیقی که روی چارت تریدینگ‌ویو قرار دارد
          this.currentGoldSpot = Number(Number(data.data[0].d[0]).toFixed(2));
          return;
        }
      }

      // Fallback 1: در صورت پاسخ ندادن اسکنر تریدینگ‌ویو، استفاده از Gold-API
      const fallbackRes = await fetch('https://api.gold-api.com/price/XAU');
      if (fallbackRes.ok) {
        const fallbackData = await fallbackRes.json();
        if (fallbackData?.price) {
          this.currentGoldSpot = Number(Number(fallbackData.price).toFixed(2));
        }
      }
    } catch (error) {
      console.error('[PriceEngine] Error fetching TradingView price:', error.message);
    }
  }

  // ۲. دریافت زنده قیمت تتر از صرافی تبدیل
  static async fetchUsdFromTabdeal() {
    try {
      const res = await fetch('https://api1.tabdeal.org/api/v1/ticker/price?symbol=USDTIRT');
      if (res.ok) {
        const data = await res.json();
        if (data && data.price) {
          const usdtToman = Math.floor(Number(data.price));
          if (usdtToman > 10000) {
            this.currentUsdPrice = usdtToman;
          }
        }
      }
    } catch (error) {
      console.error('[PriceEngine] Error fetching Tabdeal price:', error.message);
    }
  }

  // ۳. محاسبه دقیق مظنه ۱۷ عیار بازار تهران بر اساس فرمول استاندارد
  static recalculateMazne() {
    // فرمول بازار تهران: (اونس تریدینگ‌ویو * دلار تبدیل) / 9.5742
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice) / 9.5742;
    this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
  }

  static async updatePrices() {
    await Promise.all([
      this.fetchGoldSpotFromTradingView(),
      this.fetchUsdFromTabdeal()
    ]);
    this.recalculateMazne();
  }

  static getLiveTick() {
    return {
      maznePrice: this.currentMazne,
      globalGoldSpot: this.currentGoldSpot,
      usdIrtPrice: this.currentUsdPrice,
      lastUpdate: new Date().toISOString()
    };
  }
}

export { PriceService };