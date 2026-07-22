class PriceService {
  static currentMazne = 82000000;
  static currentGoldSpot = 4121.00;
  static currentUsdPrice = 191000;

  // آپدیت قیمت دلار (دریافتی از کلاینت)
  static updateUsdPrice(newPrice) {
    this.currentUsdPrice = newPrice;
    this.recalculateMazne();
  }

  // آپدیت قیمت اونس (دریافتی از کلاینت)
  static updateGoldPrice(newPrice) {
    this.currentGoldSpot = newPrice;
    this.recalculateMazne();
  }

  // محاسبه مظنه ۱۷ عیار تهران
  static recalculateMazne() {
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice) / 9.5742;
    this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
  }

  // این متد خالی می‌ماند تا کدهای قدیمی ارور ندهند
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