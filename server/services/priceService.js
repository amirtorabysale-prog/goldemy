import fetch from 'node-fetch';

class PriceService {
  // مقادیر پشتیبان (Fallback) برای مواقعی که ارتباط با صرافی قطع شود
  static currentMazne = 115000000; 
  static currentGoldSpot = 4004.00; 
  static currentUsdPrice = 195000;

  static async updatePrices() {
    try {
      // دریافت دیتای بازار از API عمومی صرافی تبدیل
      const res = await fetch('https://api.tabdeal.org/v3/ticker/24hr');
      
      if (res.ok) {
        const data = await res.json();
        
        // جستجوی هوشمند برای پیدا کردن نماد PAXG (بر پایه IRT یا تومان)
        const paxgTicker = data.find(item => 
          item.symbol && item.symbol.toLowerCase().includes('paxg')
        );

        if (paxgTicker && paxgTicker.lastPrice) {
          let price = Number(paxgTicker.lastPrice);
          
          // اگر قیمت به صورت ریال خام باشد (بیش از ۵۰۰ میلیون برای یک اونس طلا)، آن را به تومان تبدیل می‌کنیم
          if (paxgTicker.symbol.toLowerCase().includes('irt') && price > 500000000) {
            price = Math.floor(price / 10);
          }

          // ثبت قیمت نهاییِ ریالی/تومانی طلا در موتور سایت
          this.currentMazne = Math.floor(price);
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