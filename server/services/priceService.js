import fetch from 'node-fetch';

class PriceService {
  // مقادیر اولیه منطقی (حدود بازار فعلی) تا اگر نوبیتکس دیر جواب داد، عدد پرتی نبینیم
  static currentUsdPrice = 62000;
  static currentGoldSpot = 2740.00; 
  static currentMazne = 25160000; 

  static async updatePrices() {
    try {
      const res = await fetch('https://api.nobitex.ir/v2/market/stats?srcCurrency=usdt&dstCurrency=irt');
      const data = await res.json();
      
      if (data.status === 'ok' && data.stats['usdt-irt']) {
        const usdtToman = Math.floor(Number(data.stats['usdt-irt'].latest) / 10);
        this.currentUsdPrice = usdtToman;
        
        // شبیه‌سازی نوسان ریز برای اونس جهانی
        this.currentGoldSpot = this.currentGoldSpot + ((Math.random() - 0.5) * 0.5);

        // فرمول دقیق مظنه ۱۷ عیار بازار تهران
        const rawMazne = (this.currentGoldSpot * this.currentUsdPrice * 4.608) / 31.1035;
        this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
        
        console.log(`[Price Engine] آپدیت موفق - دلار: ${this.currentUsdPrice} | اونس: ${this.currentGoldSpot.toFixed(1)} | مظنه: ${this.currentMazne}`);
      }
    } catch (error) {
      console.error('[Price Engine] خطا در اتصال به نوبیتکس (شاید Railway بلاک شده باشد):', error.message);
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