import fetch from 'node-fetch';

class PriceService {
  static currentMazne = 115000000; 
  static currentGoldSpot = 2400.00; 
  static currentUsdPrice = 191000; // قیمت پایه تتر

  // ۱. دریافت اونس جهانی از metals.dev
  static async fetchGoldSpot() {
    try {
      const res = await fetch('https://api.metals.dev/v1/latest?currency=USD&unit=troy_oz');
      if (res.ok) {
        const data = await res.json();
        if (data?.metals?.gold) {
          this.currentGoldSpot = Number(data.metals.gold.toFixed(2));
        }
      }
    } catch (error) {
      console.error('[PriceEngine] Error fetching metals.dev:', error.message);
    }
  }

  // ۲. دریافت مستقیم قیمت زنده تتر از API صرافی تبدیل (Tabdeal)
  static async fetchUsdFromTabdeal() {
    try {
      // معماری API صرافی تبدیل مشابه بایننس است
      // اندپوینت دریافت قیمت لحظه‌ای یک جفت ارز:
      const res = await fetch('https://api1.tabdeal.org/api/v1/ticker/price?symbol=USDTIRT');
      
      if (res.ok) {
        const data = await res.json();
        // خروجی API تبدیل: { "symbol": "USDTIRT", "price": "60500.00" }
        if (data && data.price) {
          const usdtToman = Math.floor(Number(data.price));
          if (usdtToman > 10000) {
            this.currentUsdPrice = usdtToman;
          }
        }
      } else {
        // Fallback: در صورتی که اندپوینت بالا پاسخ نداد، قیمت را از لیست کل بازارها می‌گیریم
        const resAll = await fetch('https://api1.tabdeal.org/api/v1/tickers');
        if (resAll.ok) {
           const dataAll = await resAll.json();
           // پیدا کردن بازار تتر/تومان
           const usdtMarket = dataAll.find(m => m.symbol === 'USDTIRT' || m.symbol === 'USDT_IRT');
           if (usdtMarket && usdtMarket.lastPrice) {
               this.currentUsdPrice = Math.floor(Number(usdtMarket.lastPrice));
           }
        }
      }
    } catch (error) {
      console.error('[PriceEngine] Error fetching Tabdeal price:', error.message);
    }
  }

  // ۳. محاسبه مظنه بازار تهران بر اساس اونس و دلار تبدیل
  static recalculateMazne() {
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice * 4.608) / 31.1035;
    this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
  }

  // این تابع توسط index.js هر ۵ ثانیه فراخوانی می‌شود
  static async updatePrices() {
    // گرفتن اونس و تتر به صورت همزمان (موازی) برای افزایش سرعت سرور
    await Promise.all([
      this.fetchGoldSpot(),
      this.fetchUsdFromTabdeal() // آپدیت شده به صرافی تبدیل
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