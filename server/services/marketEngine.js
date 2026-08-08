import {
  INITIAL_GRAM_PRICE, MAZNE_MULTIPLIER, CANDLE_INTERVAL_MS, MAX_CANDLES, MAX_ORDER_BOOK_ROWS,
} from '../types.js';

class MarketEngine {
  constructor() {
    this.currentTick = {
      price: INITIAL_GRAM_PRICE, change24h: 0,
      high24h: INITIAL_GRAM_PRICE * 1.025, low24h: INITIAL_GRAM_PRICE * 0.985,
      lastTickTime: Date.now(), maznePrice: Math.round(INITIAL_GRAM_PRICE * MAZNE_MULTIPLIER),
      globalGoldSpot: 2340.0, usdIrtPrice: 59000,
    };
    // مرجع محاسبه‌ی درصد تغییر — با اولین قیمت واقعیِ اوراکل مقداردهی می‌شود
    this.sessionOpenPrice = null;
    this.candles = [];
    this.activeCandle = null;
    this.activeCandleStartTime = 0;
    this.orderBook = { bids: [], asks: [] };
    this._init();
  }

  _init() {
    const now = Math.floor(Date.now() / 1000);
    let prevClose = INITIAL_GRAM_PRICE * 0.99;
    for (let i = 100; i > 0; i--) {
      const time = now - i * (CANDLE_INTERVAL_MS / 1000);
      const volatility = 1500;
      const open = prevClose;
      const close = open + (Math.random() - 0.49) * volatility;
      const high = Math.max(open, close) + Math.random() * 500;
      const low = Math.min(open, close) - Math.random() * 500;
      this.candles.push({ time, open: Math.round(open), high: Math.round(high), low: Math.round(low), close: Math.round(close) });
      prevClose = close;
    }
    this.activeCandle = { time: Math.floor(Date.now() / 1000), open: Math.round(prevClose), high: Math.round(prevClose), low: Math.round(prevClose), close: Math.round(prevClose) };
    this.activeCandleStartTime = Date.now();
    this.orderBook = this._generateOrderBook(this.currentTick.price);
  }

  _generateOrderBook(currentPrice) {
    const bids = [], asks = [];
    let totalBidVolume = 0, totalAskVolume = 0;
    for (let i = 0; i < MAX_ORDER_BOOK_ROWS; i++) {
      const bidPrice = Math.round(currentPrice - 40 - i * 150 - Math.random() * 40);
      const bidVolume = Math.round((50 + Math.random() * 800) * 10) / 10;
      totalBidVolume += bidVolume;
      bids.push({ price: bidPrice, volume: bidVolume, percent: 0 });
      const askPrice = Math.round(currentPrice + 40 + i * 150 + Math.random() * 40);
      const askVolume = Math.round((50 + Math.random() * 800) * 10) / 10;
      totalAskVolume += askVolume;
      asks.push({ price: askPrice, volume: askVolume, percent: 0 });
    }
    bids.forEach(item => { item.percent = Math.min(100, Math.round((item.volume / totalBidVolume) * 250)); });
    asks.forEach(item => { item.percent = Math.min(100, Math.round((item.volume / totalAskVolume) * 250)); });
    return { bids, asks };
  }

  tick() {
    const previous = this.currentTick;
    const newPrice = Math.round(previous.price + (Math.random() - 0.5) * 200);

    // اولین تیک پس از رسیدن قیمت واقعی، مرجع و کف/سقف را بازنشانی می‌کند.
    // بدون این، change24h نسبت به قیمت «گرم» سنجیده می‌شد در حالی که price یک «مظنه» است.
    if (this.sessionOpenPrice === null) {
      this.sessionOpenPrice = newPrice;
      previous.high24h = newPrice;
      previous.low24h = newPrice;
    }

    this.currentTick = {
      price: newPrice,
      change24h: Math.round(((newPrice - this.sessionOpenPrice) / this.sessionOpenPrice) * 10000) / 100,
      high24h: Math.max(previous.high24h, newPrice),
      low24h: Math.min(previous.low24h, newPrice),
      lastTickTime: Date.now(),
      // ⚠️ price خودش مظنه است — ضرب دوباره در MAZNE_MULTIPLIER قیمت را ۴٫۳۳ برابر می‌کرد.
      maznePrice: newPrice,
      // این دو فیلد متعلق به اوراکل هستند و نباید با نویز تصادفی بازنویسی شوند.
      globalGoldSpot: previous.globalGoldSpot,
      usdIrtPrice: previous.usdIrtPrice,
    };
    this.orderBook = this._generateOrderBook(newPrice);

    let candleUpdate = null;
    let newCandle = false;
    if (this.activeCandle) {
      this.activeCandle.high = Math.max(this.activeCandle.high, newPrice);
      this.activeCandle.low = Math.min(this.activeCandle.low, newPrice);
      this.activeCandle.close = newPrice;
      candleUpdate = this.activeCandle;
    }
    if (Date.now() - this.activeCandleStartTime >= CANDLE_INTERVAL_MS) {
      if (this.activeCandle) { this.candles.push({ ...this.activeCandle }); if (this.candles.length > MAX_CANDLES) this.candles.shift(); }
      this.activeCandle = { time: Math.floor(Date.now() / 1000), open: newPrice, high: newPrice, low: newPrice, close: newPrice };
      this.activeCandleStartTime = Date.now();
      newCandle = true;
    }
    return { tick: this.currentTick, orderBook: this.orderBook, candleUpdate, newCandle };
  }

  getSnapshot() {
    return { tick: this.currentTick, orderBook: this.orderBook, candles: [...this.candles] };
  }
}

export { MarketEngine };