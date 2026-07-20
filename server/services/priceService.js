import fetch from 'node-fetch';

class PriceService {
  static currentMazne = 17000000; 
  static currentGoldSpot = 4004.00; 
  static currentUsdPrice = 195000;

  static async updatePrices() {
    try {
      const res = await fetch('https://api.tabdeal.org/v3/ticker/24hr');
      
      if (res.ok) {
        const data = await res.json();
        
        // پیدا کردن نماد PAXG در صرافی تبدیل
        const paxgTicker = data.find(item => 
          item.symbol && item.symbol.toLowerCase().includes('paxg')
        );

        if (paxgTicker && paxgTicker.lastPrice) {
          let ouncePrice = Number(paxgTicker.lastPrice);
          
          // اگر قیمت به صورت ریال خام باشد، به تومان تبدیل می‌کنیم
          if (paxgTicker.symbol.toLowerCase().includes('irt') && ouncePrice > 500000000) {
            ouncePrice = Math.floor(ouncePrice / 10);
          }

          // 🚀 فرمول حیاتی: تبدیل قیمت "یک اونس" PAXG به "یک مثقال" (مظنه بازار تهران)
          // ضریب تبدیل = (4.608 گرم مثقال / 31.1035 گرم اونس)
          const rawMazne = ouncePrice * (4.608 / 31.1035);

          this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
          this.currentGoldSpot = ouncePrice; // ذخیره قیمت اونس واقعی برای نمایش در هدر
        }
      }
    } catch (error) {
      console.error('[Price Engine] خطا در دریافت PAXG از صرافی تبدیل:', error.message);
    }
  }

  static getLiveTick() {
    return {
      maznePrice: this.currentMazne,
      globalGoldSpot: this.currentGoldSpot,
      usdIrtPrice: this.currentUsdPrice
    };
  }
}

export { PriceService };