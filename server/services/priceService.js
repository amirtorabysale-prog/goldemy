import fetch from 'node-fetch';

class PriceService {
  static currentMazne = 115000000; 
  static currentGoldSpot = 2400.00; 
  static currentUsdPrice = process.env.USD_RATE ? Number(process.env.USD_RATE) : 195000;
  
  // متغیری برای جلوگیری از اسپم شدن API اونس
  static lastFetchTime = 0; 

  // دریافت اونس جهانی از metals.dev (فقط هر ۲ دقیقه یک‌بار اجرا می‌شود تا بن نشویم)
  static async fetchGoldSpot() {
    try {
      const res = await fetch('https://api.metals.dev/v1/latest?currency=USD&unit=troy_oz');
      if (res.ok) {
        const data = await res.json();
        if (data?.metals?.gold) {
          this.currentGoldSpot = Number(data.metals.gold.toFixed(2));
          this.recalculateMazne();
        }
      }
    } catch (error) {
      console.error('[PriceEngine] Error fetching metals.dev:', error.message);
    }
  }

  // متد دریافت قیمت دلار زنده از کلاینت (وب‌سوکت)
  static updateUsdPrice(newPrice) {
    if (newPrice && typeof newPrice === 'number' && newPrice > 0) {
      this.currentUsdPrice = newPrice;
      this.recalculateMazne();
    }
  }

  // فرمول محاسبه مظنه بازار تهران
  static recalculateMazne() {
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice * 4.608) / 31.1035;
    this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
  }

  // این متد توسط index.js هر ۵ ثانیه صدا زده می‌شود، اما فقط هر ۲ دقیقه به اینترنت وصل می‌شود
  static async updatePrices() {
    const now = Date.now();
    // 120000 میلی‌ثانیه = ۲ دقیقه
    if (now - this.lastFetchTime > 120000) {
      await this.fetchGoldSpot();
      this.lastFetchTime = now;
    }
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