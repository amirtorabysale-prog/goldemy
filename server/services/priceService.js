/**
 * Goldemy — Price Service (Oracle Architecture)
 * Manages live gold spot, Tabdeal tether rates, and 17-ayar Mazne calculations.
 */

class PriceService {
  static currentMazne = 82000000;
  static currentGoldSpot = 4121.00;
  static currentUsdPrice = 185000; // قیمت پایه اولیه تتر

  // آپدیت قیمت دلار دریافتی از کلاینت (صرافی تبدیل)
  static updateUsdPrice(newPrice) {
    if (newPrice && typeof newPrice === 'number' && newPrice > 10000) {
      this.currentUsdPrice = newPrice;
      this.recalculateMazne();
    }
  }

  // آپدیت قیمت اونس دریافتی از کلاینت (اسکنر تریدینگ‌ویو)
  static updateGoldPrice(newPrice) {
    if (newPrice && typeof newPrice === 'number' && newPrice > 0) {
      this.currentGoldSpot = Number(Number(newPrice).toFixed(2));
      this.recalculateMazne();
    }
  }

  // محاسبه دقیق مظنه ۱۷ عیار بازار تهران بر اساس فرمول استاندارد
  static recalculateMazne() {
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice) / 9.5742;
    this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
  }

  // متد سازگاری برای جلوگیری از خطای کدهای قدیمی سرور
  static async updatePrices() {}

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