// ══════════════════════════════════════════════
// Goldemy — Frontend Type Definitions
// Must match server data structures exactly
// ══════════════════════════════════════════════

export type OrderType = 'BUY' | 'SELL';

// Server sends: price, change24h, high24h, low24h, lastTickTime, maznePrice, globalGoldSpot, usdIrtPrice
export interface MarketTick {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  lastTickTime: number;
  maznePrice: number;
  globalGoldSpot: number;
  usdIrtPrice: number;
}

// Server sends: { bids: [{price, volume, percent}], asks: [{price, volume, percent}] }
export interface OrderBookEntry {
  price: number;
  volume: number;
  percent: number;
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
}

// Server sends: { time, open, high, low, close }
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface Position {
  id: string;
  type: OrderType;
  amount: number;
  entryPrice: number;
  pnl?: number;
}

export interface CompletedTrade {
  id: string;
  type: OrderType;
  amount: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  timestamp: number;
}

// Server INIT user: { rialBalance, goldBalance, positions, orders, pnl, completedTrades, pnlHistory }
export interface UserState {
  rialBalance: number;
  goldBalance: number;
  positions: Position[];
  orders: unknown[];
  pnl: number;
  totalPnl?: number; // alias for compatibility
  completedTrades: CompletedTrade[];
  pnlHistory: { time: string; pnl: number }[];
}

// WebSocket message envelope
export interface ServerMessage {
  type: 'INIT' | 'TICK' | 'CANDLE_UPDATE' | 'USER_UPDATE' | 'NOTIFICATION';
  data: any;
}