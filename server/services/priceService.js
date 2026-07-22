import fetch from 'node-fetch';
import WebSocket from 'ws';

class PriceService {
  static currentMazne = 82000000; 
  static currentGoldSpot = 4118.00; // قیمت لایو اونس تریدینگ‌ویو
  static currentUsdPrice = 191000;  // قیمت لایو تتر تبدیل
  static tvWs = null;

  // 🌐 ۱. اتصال مستقیم و لایو به وب‌سوکت رسمی تریدینگ‌ویو (OANDA:XAUUSD)
  static initTradingViewWS() {
    try {
      // اتصال به سرور دیتای تریدینگ‌ویو
      const ws = new WebSocket('wss://data.tradingview.com/socket.io/websocket', {
        headers: { 'Origin': 'https://www.tradingview.com' }
      });

      ws.on('open', () => {
        // ایجاد یک سشن دریافت دیتای زنده
        const session = "qs_" + Math.random().toString(36).substring(2, 12);
        
        // ارسال دستورات پروتکل تریدینگ‌ویو برای اشتراک روی نماد طلا
        const msg1 = JSON.stringify({ m: "quote_create_session", p: [session] });
        const msg2 = JSON.stringify({ m: "quote_set_fields", p: [session], ch: ["lp", "ch", "chp"] });
        const msg3 = JSON.stringify({ m: "quote_add_symbols", p: [session, "OANDA:XAUUSD"] });

        ws.send(`~m~${msg1.length}~m~${msg1}`);
        ws.send(`~m~${msg2.length}~m~${msg2}`);
        ws.send(`~m~${msg3.length}~m~${msg3}`);
      });

      ws.on('message', (data) => {
        const str = data.toString();
        // دریافت پکت‌های قیمت از تریدینگ‌ویو
        if (str.includes('"m":"qsd"')) {
          try {
            const parts = str.split(/~m~\d+~m~/).filter(Boolean);
            parts.forEach(p => {
              const json = JSON.parse(p);
              if (json.m === 'qsd' && json.p[1]?.v?.lp) {
                const newPrice = Number(json.p[1].v.lp);
                if (newPrice > 0) {
                  // 🎯 دریافت آخرین قیمت دقیق تا صدم دلار
                  this.currentGoldSpot = Number(newPrice.toFixed(2));
                  this.recalculateMazne();
                }
              }
            });
          } catch (e) {}
        }
      });

      // اتصال مجدد خودکار در صورت قطع شدن اینترنت سرور
      ws.on('close', () => {
        setTimeout(() => this.initTradingViewWS(), 3000);
      });

      ws.on('error', () => {
        ws.close();
      });

      this.tvWs = ws;
    } catch (err) {
      console.error('[TV-WS Engine] Error initializing WebSocket:', err.message);
    }
  }

  // 💵 ۲. دریافت قیمت دلار/تتر از صرافی تبدیل
  static async fetchUsdFromTabdeal() {
    try {
      const res = await fetch('https://api1.tabdeal.org/api/v1/ticker/price?symbol=USDTIRT');
      if (res.ok) {
        const data = await res.json();
        if (data && data.price) {
          const usdtToman = Math.floor(Number(data.price));
          if (usdtToman > 10000) {
            this.currentUsdPrice = usdtToman;
            this.recalculateMazne();
          }
        }
      }
    } catch (error) {
      console.error('[PriceEngine] Error fetching Tabdeal price:', error.message);
    }
  }

  // 📐 ۳. محاسبه دقیق مظنه ۱۷ عیار بازار تهران بر اساس قیمت‌های وب‌سوکت
  static recalculateMazne() {
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice) / 9.5742;
    this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
  }

  // آپدیت دوره‌ای قیمت دلار
  static async updatePrices() {
    await this.fetchUsdFromTabdeal();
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

// 🚀 فعال‌سازی وب‌سوکت تریدینگ‌ویو به محض بالا آمدن سرور
PriceService.initTradingViewWS();

export { PriceService };