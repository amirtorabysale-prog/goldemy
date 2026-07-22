import fetch from 'node-fetch';

class PriceService {
  static currentMazne = 115000000; 
  static currentGoldSpot = 4118.00; // مقدار اولیه منطبق بر بازار
  static currentUsdPrice = 190663;

  // ۱. دریافت زنده اونس جهانی طلا (بدون نیاز به API Key)
  static async fetchGoldSpot() {
    try {
      // استفاده از سرویس رایگان gold-api
      const res = await fetch('https://api.gold-api.com/price/XAU');
      if (res.ok) {
        const data = await res.json();
        if (data && data.price) {
          this.currentGoldSpot = Number(Number(data.price).toFixed(2));
          return;
        }
      }
      
      // Fallback: در صورت عدم پاسخگویی، استفاده از قیمت PAXG (طلا) صرافی تبدیل
      const resTabdeal = await fetch('https://api1.tabdeal.org/api/v1/ticker/price?symbol=PAXGUSDT');
      if (resTabdeal.ok) {
        const dataTabdeal = await resTabdeal.json();
        if (dataTabdeal && dataTabdeal.price) {
          this.currentGoldSpot = Number(Number(dataTabdeal.price).toFixed(2));
        }
      }
    } catch (error) {
      console.error('[PriceEngine] Error fetching Gold Spot:', error.message);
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

  // ۳. محاسبه مظنه بازار تهران
  static recalculateMazne() {
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice * 4.608) / 31.1035;
    this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
  }

  static async updatePrices() {
    await Promise.all([
      this.fetchGoldSpot(),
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