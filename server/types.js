// ============ ثابت‌های بازار ============
export const INITIAL_GRAM_PRICE = 4250000;
export const MAZNE_MULTIPLIER = 4.33152;
export const CANDLE_INTERVAL_MS = 10000;
export const MAX_CANDLES = 500;

// ══════════════════════════════════════════════
// ⚡ TIER 3 FIX: Tick Frequency Optimization
// تغییر از 350 به 1000 میلی‌ثانیه برای جلوگیری از فشار روی پردازنده سرور
// ══════════════════════════════════════════════
export const TICK_INTERVAL_MS = 1000; 

export const MAX_ORDER_BOOK_ROWS = 8;