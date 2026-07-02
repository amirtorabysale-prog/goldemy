/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type OrderType = 'BUY' | 'SELL';
export type OrderStatus = 'PENDING' | 'FILLED' | 'CANCELLED';

export interface Order {
  id: string;
  type: OrderType;
  amount: number; // in grams
  price: number;  // in Tomans per gram
  status: OrderStatus;
  timestamp: number;
}

export interface Position {
  id: string;
  type: OrderType; // BUY (Long) or SELL (Short)
  amount: number;  // in grams
  entryPrice: number; // in Tomans per gram
  currentPrice: number; // in Tomans per gram
  pnl: number; // in Tomans
  timestamp: number;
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

export interface PnlHistoryPoint {
  time: string;
  pnl: number;
}

export interface OrderBookItem {
  price: number;  // in Tomans
  volume: number; // in grams
  percent: number; // for depth visualization bar (0-100)
}

export interface OrderBook {
  bids: OrderBookItem[]; // Buy orders
  asks: OrderBookItem[]; // Sell orders
}

export interface MarketTick {
  price: number; // Current price of 1 gram of 18k gold (in Tomans)
  change24h: number; // percentage change
  high24h: number;
  low24h: number;
  lastTickTime: number;
  maznePrice: number; // Current Mazne price (price of 4.608g of 17k gold)
  globalGoldSpot?: number; // Global Gold Spot (XAU/USD)
  usdIrtPrice?: number; // USD/IRT exchange rate
}

export interface Candle {
  time: number; // UNIX timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface UserState {
  rialBalance: number; // in Tomans
  goldBalance: number;  // in grams
  positions: Position[];
  orders: Order[];
  pnl: number; // total unrealized PnL in Tomans
  completedTrades?: CompletedTrade[];
  pnlHistory?: PnlHistoryPoint[];
}

export type ServerMessage =
  | { type: 'INIT'; data: { tick: MarketTick; orderBook: OrderBook; candles: Candle[]; user: UserState } }
  | { type: 'TICK'; data: { tick: MarketTick; orderBook: OrderBook } }
  | { type: 'CANDLE_UPDATE'; data: Candle }
  | { type: 'USER_UPDATE'; data: UserState }
  | { type: 'NOTIFICATION'; data: { message: string; type: 'success' | 'info' | 'error' } };

export type ClientMessage =
  | { type: 'PLACE_ORDER'; data: { type: OrderType; amount: number; price: number } }
  | { type: 'CANCEL_ORDER'; data: { id: string } }
  | { type: 'CLOSE_POSITION'; data: { id: string } }
  | { type: 'RESET_ACCOUNT' }
  | { type: 'DEPOSIT'; data: { amount: number } };
