import fetch from 'node-fetch';
import WebSocket from 'ws';

class PriceService {
  static currentMazne = 82000000; 
  static currentGoldSpot = 4120.80; // آپدیت اولیه
  static currentUsdPrice = 191000;
  static tvWs = null;

  // 🛠 تابع کمکی برای ساختاربندی دقیق پیام‌های تریدینگ‌ویو
  static createMessage(func, paramList) {
    const msg = JSON.stringify({ m: func, p: paramList });
    return `~m~${msg.length}~m~${msg}`;
  }

  // 🌐 ۱. اتصال لایو به تریدینگ‌ویو (نسخه مقاوم در برابر قطعی)
  static initTradingViewWS() {
    try {
      const ws = new WebSocket('wss://data.tradingview.com/socket.io/websocket', {
        headers: { 'Origin': 'https://www.tradingview.com' }
      });

      ws.on('open', () => {
        console.log('[TV-WS] Connected to TradingView!');
        
        // ۱. ارسال توکن ورود رایگان (بدون این سرور مسدود می‌شود)
        ws.send(this.createMessage("set_auth_token", ["unauthorized_user_token"]));

        // ۲. ساخت سشن ارتباطی
        const session = "qs_" + Math.random().toString(36).substring(2, 12);
        ws.send(this.createMessage("quote_create_session", [session]));
        
        // ۳. درخواست فقط برای آخرین قیمت (lp) جهت افزایش سرعت
        ws.send(this.createMessage("quote_set_fields", [session, "lp"]));
        
        // ۴. اشتراک روی نماد اونس اواندا
        ws.send(this.createMessage("quote_add_symbols", [session, "OANDA:XAUUSD"]));
      });

      ws.on('message', (data) => {
        const str = data.toString();
        
        // 🏓 پاسخ به ضربان قلب (پینگ) تریدینگ‌ویو برای جلوگیری از قطع شدن اتصال
        if (str.match(/~m~\d+~m~~h~\d+/)) {
          ws.send(str); // اکو کردن همان پینگ به سمت سرور
          return;
        }

        // 📥 دریافت قیمت جدید
        if (str.includes('"m":"qsd"')) {
          try {
            const parts = str.split(/~m~\d+~m~/).filter(Boolean);
            parts.forEach(p => {
              const json = JSON.parse(p);
              // استخراج آخرین قیمت (lp)
              if (json.m === 'qsd' && json.p[1]?.v?.lp) {
                const newPrice = Number(json.p[1].v.lp);
                if (newPrice > 0 && newPrice !== this.currentGoldSpot) {
                  this.currentGoldSpot = Number(newPrice.toFixed(2));
                  this.recalculateMazne();
                }
              }
            });
          } catch (e) {}
        }
      });

      // 🔄 اتصال مجدد خودکار در صورت ری‌استارت شدن سرور
      ws.on('close', () => {
        console.log('[TV-WS] Connection lost. Reconnecting in 3s...');
        setTimeout(() => this.initTradingViewWS(), 3000);
      });

      ws.on('error', (err) => {
        console.error('[TV-WS] Error:', err.message);
        ws.close();
      });

      this.tvWs = ws;
    } catch (err) {
      console.error('[TV-WS] Fatal Error:', err.message);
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

  // 📐 ۳. محاسبه دقیق مظنه ۱۷ عیار بازار تهران
  static recalculateMazne() {
    const rawMazne = (this.currentGoldSpot * this.currentUsdPrice) / 9.5742;
    this.currentMazne = Math.floor(rawMazne / 1000) * 1000;
  }

  // آپدیت دوره‌ای قیمت دلار (اونس به صورت لایو از وب‌سوکت تغذیه می‌شود)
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

// 🚀 اجرای وب‌سوکت تریدینگ‌ویو به محض راه‌اندازی سرور
PriceService.initTradingViewWS();

export { PriceService };