import fetch from 'node-fetch';

class PriceService {
  static currentMazne = 82000000; 
  static currentGoldSpot = 4117.50; // اونس واقعی بازار
  static currentUsdPrice = 191000;  // دلار/تپر واقعی بازار

  // ۱. دریافت زنده اونس جهانی طلا
  static async fetchGoldSpot() {
    try {
      const res = await fetch('https://api.gold-api.com/price/XAU');
      if (res.ok) {
        const data = await res.json();
        if (data && data.price) {
          this.currentGoldSpot = Number(Number(data.price).toFixed(2));
          return;
        }
      }
      
      // Fallback: در صورت عدم پاسخگویی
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

  // ۳. محاسبه دقیق مظنه ۱۷ عیار بازار تهران
  static recalculateMazne() {
    // فرمول دقیق بازار تهران: (اونس * دلار) / 9.5742
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice) / 9.5742;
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