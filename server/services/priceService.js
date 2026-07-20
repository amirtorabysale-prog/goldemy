import fetch from 'node-fetch'; // (اگر Node.js نسخه ۱۸ به بالا داری، این خط را پاک کنی هم مشکلی نیست)

class PriceService {
  static currentUsdPrice = 59000;
  static currentGoldSpot = 2340.00; 
  static currentMazne = 14250000;

  static async updatePrices() {
    try {
      // دریافت قیمت زنده تتر از نوبیتکس
      const res = await fetch('https://api.nobitex.ir/v2/market/stats?srcCurrency=usdt&dstCurrency=irt');
      const data = await res.json();
      
      if (data.status === 'ok' && data.stats['usdt-irt']) {
        // تبدیل ریال نوبیتکس به تومان
        const usdtToman = Math.floor(Number(data.stats['usdt-irt'].latest) / 10);
        this.currentUsdPrice = usdtToman;
        
        // شبیه‌سازی نوسان ریز برای اونس (تا زمانی که به یک API واقعی اونس وصل شوی)
        this.currentGoldSpot = this.currentGoldSpot + ((Math.random() - 0.5) * 0.5);

        // فرمول بازار تهران: (اونس * دلار * 4.608) / 31.1035
        const rawMazne = (this.currentGoldSpot * this.currentUsdPrice * 4.608) / 31.1035;
        this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
      }
    } catch (error) {
      console.error('[Price Engine] خطا در دریافت قیمت از نوبیتکس:', error.message);
    }
  }

  static getLiveTick() {
    return {
      maznePrice: this.currentMazne,
      globalGoldSpot: Number(this.currentGoldSpot.toFixed(2)),
      usdIrtPrice: this.currentUsdPrice
    };
  }
}

export { PriceService };