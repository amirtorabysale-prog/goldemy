/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config'; // این خط اضافه شد تا سرور بتواند کلید مخفی را از فایل .env بخواند
import express from 'express';
import path from 'path';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { 
  Order, 
  Position, 
  OrderBook, 
  MarketTick, 
  Candle, 
  UserState, 
  ServerMessage, 
  ClientMessage,
  OrderType
} from './src/types.js';

const app = express();
app.use(express.json());
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const url = request.url || '';
  const pathname = url.split('?')[0];
  console.log(`[WebSocket Upgrade] Request URL: ${url}, Pathname: ${pathname}`);
  if (pathname === '/ws' || pathname === '/ws/' || pathname.endsWith('/ws')) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    console.log(`[WebSocket Upgrade] Ignored path: ${pathname}`);
  }
});
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Market Simulation Constants
const INITIAL_GRAM_PRICE = 4250000; // 4,250,000 Tomans per gram of 18k
const MAZNE_MULTIPLIER = 4.33152;  // Gram Price 18k * 4.33152 = Mazne Price (approx. 18,400,000)

// Market State
let currentTick: MarketTick = {
  price: INITIAL_GRAM_PRICE,
  change24h: 1.45,
  high24h: INITIAL_GRAM_PRICE * 1.025,
  low24h: INITIAL_GRAM_PRICE * 0.985,
  lastTickTime: Date.now(),
  maznePrice: Math.round(INITIAL_GRAM_PRICE * MAZNE_MULTIPLIER),
  globalGoldSpot: 2340.0,
  usdIrtPrice: 59000
};

// Historical Candle Data (10-second bars for fast-moving UI)
const CANDLE_INTERVAL_MS = 10000; // 10 seconds
let candles: Candle[] = [];
let activeCandle: Candle | null = null;
let activeCandleStartTime = Date.now();

// Order Book State
let currentOrderBook: OrderBook = { bids: [], asks: [] };

// User Account States (Simulating multiple connected users in memory)
// In a real production app we would persist to Firestore/SQL, but standard in-memory is perfect for this high-frequency demo.
const activeUsers = new Map<WebSocket, UserState>();
const restUserStates = new Map<string, UserState>();
const userNotifications = new Map<string, { message: string; type: string }[]>();

// Generate initial historical candles (100 candles)
function generateHistoricalCandles() {
  const now = Math.floor(Date.now() / 1000);
  let prevClose = INITIAL_GRAM_PRICE * 0.99;
  
  for (let i = 100; i > 0; i--) {
    const time = now - i * (CANDLE_INTERVAL_MS / 1000);
    const volatility = 1500;
    const open = prevClose;
    const close = open + (Math.random() - 0.49) * volatility;
    const high = Math.max(open, close) + Math.random() * 500;
    const low = Math.min(open, close) - Math.random() * 500;
    
    candles.push({
      time,
      open: Math.round(open),
      high: Math.round(high),
      low: Math.round(low),
      close: Math.round(close)
    });
    prevClose = close;
  }
  
  // Initialize first active candle
  const activeTime = Math.floor(Date.now() / 1000);
  activeCandle = {
    time: activeTime,
    open: Math.round(prevClose),
    high: Math.round(prevClose),
    low: Math.round(prevClose),
    close: Math.round(prevClose)
  };
  activeCandleStartTime = Date.now();
}

generateHistoricalCandles();

// Helper to generate the Order Book around current price
function generateOrderBook(currentPrice: number): OrderBook {
  const bids: any[] = [];
  const asks: any[] = [];
  
  // Spacing and volume parameters
  const levels = 8;
  const spread = 80; // Min spread between bid and ask is around 80 Tomans
  
  let totalBidVolume = 0;
  let totalAskVolume = 0;
  
  for (let i = 0; i < levels; i++) {
    // Bid level (Buy orders below current price)
    const bidPrice = Math.round(currentPrice - (spread / 2) - i * 150 - (Math.random() * 40));
    const bidVolume = Math.round((50 + Math.random() * 800) * 10) / 10; // in grams
    totalBidVolume += bidVolume;
    bids.push({ price: bidPrice, volume: bidVolume, percent: 0 });
    
    // Ask level (Sell orders above current price)
    const askPrice = Math.round(currentPrice + (spread / 2) + i * 150 + (Math.random() * 40));
    const askVolume = Math.round((50 + Math.random() * 800) * 10) / 10; // in grams
    totalAskVolume += askVolume;
    asks.push({ price: askPrice, volume: askVolume, percent: 0 });
  }
  
  // Calculate depth percentage
  bids.forEach(item => {
    item.percent = Math.min(100, Math.round((item.volume / totalBidVolume) * 250));
  });
  asks.forEach(item => {
    item.percent = Math.min(100, Math.round((item.volume / totalAskVolume) * 250));
  });
  
  return { bids, asks };
}

currentOrderBook = generateOrderBook(currentTick.price);

// Create a default user state
function createDefaultUserState(): UserState {
  const initialTime = Date.now() - 3600000 * 5; // 5 hours ago
  const mockTrades = [
    {
      id: 'trade_1',
      type: 'BUY' as OrderType,
      amount: 2.0,
      entryPrice: 4240000,
      exitPrice: 4245000,
      pnl: 10000,
      timestamp: initialTime
    },
    {
      id: 'trade_2',
      type: 'SELL' as OrderType,
      amount: 1.5,
      entryPrice: 4248000,
      exitPrice: 4246000,
      pnl: 3000,
      timestamp: initialTime + 3600000
    },
    {
      id: 'trade_3',
      type: 'BUY' as OrderType,
      amount: 3.0,
      entryPrice: 4250000,
      exitPrice: 4248000,
      pnl: -6000,
      timestamp: initialTime + 7200000
    },
    {
      id: 'trade_4',
      type: 'BUY' as OrderType,
      amount: 2.5,
      entryPrice: 4242000,
      exitPrice: 4249000,
      pnl: 17500,
      timestamp: initialTime + 10800000
    },
    {
      id: 'trade_5',
      type: 'SELL' as OrderType,
      amount: 4.0,
      entryPrice: 4245000,
      exitPrice: 4242000,
      pnl: 12000,
      timestamp: initialTime + 14400000
    }
  ];

  const mockPnlHistory = [
    { time: new Date(initialTime).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 0 },
    { time: new Date(initialTime + 3600000).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 10000 },
    { time: new Date(initialTime + 7200000).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 13000 },
    { time: new Date(initialTime + 10800000).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 7000 },
    { time: new Date(initialTime + 14400000).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 24500 },
    { time: new Date(initialTime + 18000000).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 36500 }
  ];

  return {
    rialBalance: 250036500, // Includes the 36,500 realized pnl from initial trades
    goldBalance: 125.50,    // 125.50 grams
    positions: [],
    orders: [],
    pnl: 0,
    completedTrades: mockTrades,
    pnlHistory: mockPnlHistory
  };
}

// Broadcaster helper
function broadcastToAll(message: ServerMessage) {
  const payload = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// Tick Simulator (Every 350ms)
setInterval(() => {
  const priceMove = (Math.random() - 0.5) * 200; // Drift volatility
  const newPrice = Math.round(currentTick.price + priceMove);
  
  // Day boundaries check
  const high24h = Math.max(currentTick.high24h, newPrice);
  const low24h = Math.min(currentTick.low24h, newPrice);
  const change24h = Math.round(((newPrice - INITIAL_GRAM_PRICE) / INITIAL_GRAM_PRICE) * 10000) / 100;
  
  const goldSpotMove = (Math.random() - 0.5) * 0.4;
  const newGoldSpot = Math.round(((currentTick.globalGoldSpot || 2340.0) + goldSpotMove) * 10) / 10;
  
  const usdMove = (Math.random() - 0.5) * 15;
  const newUsdIrt = Math.round((currentTick.usdIrtPrice || 59000) + usdMove);

  currentTick = {
    price: newPrice,
    change24h,
    high24h,
    low24h,
    lastTickTime: Date.now(),
    maznePrice: Math.round(newPrice * MAZNE_MULTIPLIER),
    globalGoldSpot: newGoldSpot,
    usdIrtPrice: newUsdIrt
  };
  
  // Dynamic order book updating slightly
  currentOrderBook = generateOrderBook(newPrice);
  
  // Inject pending user orders into the order book to show them live!
  activeUsers.forEach((userState) => {
    userState.orders.forEach(order => {
      if (order.status === 'PENDING') {
        const orderPrice = order.price;
        if (order.type === 'BUY') {
          // Find matching price level or insert
          const match = currentOrderBook.bids.find(b => b.price === orderPrice);
          if (match) {
            match.volume += order.amount;
          } else {
            // Find insertion index
            const index = currentOrderBook.bids.findIndex(b => b.price < orderPrice);
            if (index !== -1) {
              currentOrderBook.bids.splice(index, 0, { price: orderPrice, volume: order.amount, percent: 35 });
              currentOrderBook.bids.pop(); // keep 8 items
            }
          }
        } else {
          const match = currentOrderBook.asks.find(a => a.price === orderPrice);
          if (match) {
            match.volume += order.amount;
          } else {
            const index = currentOrderBook.asks.findIndex(a => a.price > orderPrice);
            if (index !== -1) {
              currentOrderBook.asks.splice(index, 0, { price: orderPrice, volume: order.amount, percent: 35 });
              currentOrderBook.asks.pop();
            }
          }
        }
      }
    });
  });

  restUserStates.forEach((userState) => {
    userState.orders.forEach(order => {
      if (order.status === 'PENDING') {
        const orderPrice = order.price;
        if (order.type === 'BUY') {
          const match = currentOrderBook.bids.find(b => b.price === orderPrice);
          if (match) {
            match.volume += order.amount;
          } else {
            const index = currentOrderBook.bids.findIndex(b => b.price < orderPrice);
            if (index !== -1) {
              currentOrderBook.bids.splice(index, 0, { price: orderPrice, volume: order.amount, percent: 35 });
              currentOrderBook.bids.pop();
            }
          }
        } else {
          const match = currentOrderBook.asks.find(a => a.price === orderPrice);
          if (match) {
            match.volume += order.amount;
          } else {
            const index = currentOrderBook.asks.findIndex(a => a.price > orderPrice);
            if (index !== -1) {
              currentOrderBook.asks.splice(index, 0, { price: orderPrice, volume: order.amount, percent: 35 });
              currentOrderBook.asks.pop();
            }
          }
        }
      }
    });
  });

  // Update Candle
  if (activeCandle) {
    activeCandle.high = Math.max(activeCandle.high, newPrice);
    activeCandle.low = Math.min(activeCandle.low, newPrice);
    activeCandle.close = newPrice;
    
    // Broadcast active candle update
    broadcastToAll({ type: 'CANDLE_UPDATE', data: activeCandle });
  }
  
  // Check if candle period has expired (10 seconds)
  if (Date.now() - activeCandleStartTime >= CANDLE_INTERVAL_MS) {
    if (activeCandle) {
      candles.push({ ...activeCandle });
      if (candles.length > 500) {
        candles.shift();
      }
    }
    
    // Start new candle
    const nextTime = Math.floor(Date.now() / 1000);
    activeCandle = {
      time: nextTime,
      open: newPrice,
      high: newPrice,
      low: newPrice,
      close: newPrice
    };
    activeCandleStartTime = Date.now();
  }
  
  // Broadcast tick & order book
  broadcastToAll({
    type: 'TICK',
    data: { tick: currentTick, orderBook: currentOrderBook }
  });
  
  // High-Frequency Matching Engine: Update User states (filled orders, unrealized PnL updates)
  activeUsers.forEach((userState, ws) => {
    let stateChanged = false;
    let filledOrdersCount = 0;
    
    // 1. Process limit orders
    userState.orders = userState.orders.map(order => {
      if (order.status === 'PENDING') {
        let isFilled = false;
        
        if (order.type === 'BUY' && currentTick.price <= order.price) {
          isFilled = true;
        } else if (order.type === 'SELL' && currentTick.price >= order.price) {
          isFilled = true;
        }
        
        if (isFilled) {
          order.status = 'FILLED';
          stateChanged = true;
          filledOrdersCount++;
          
          // Match and open position
          const totalCost = order.price * order.amount;
          
          // Create Margin open position
          const newPosition: Position = {
            id: 'pos_' + Math.random().toString(36).substr(2, 9),
            type: order.type,
            amount: order.amount,
            entryPrice: order.price,
            currentPrice: currentTick.price,
            pnl: 0,
            timestamp: Date.now()
          };
          
          userState.positions.push(newPosition);
          
          // Trigger custom system message notification
          const sideText = order.type === 'BUY' ? 'خرید تعهدی' : 'فروش تعهدی';
          ws.send(JSON.stringify({
            type: 'NOTIFICATION',
            data: {
              message: `سفارش لیمیت شما برای ${order.amount} گرم طلای آب شده در قیمت ${order.price.toLocaleString('fa-IR')} تومان انجام شد.`,
              type: 'success'
            }
          }));
        }
      }
      return order;
    });
    
    // 2. Update live Positions Current Price & PnL
    userState.positions = userState.positions.map(pos => {
      const oldPnl = pos.pnl;
      pos.currentPrice = currentTick.price;
      
      if (pos.type === 'BUY') {
        pos.pnl = Math.round((currentTick.price - pos.entryPrice) * pos.amount);
      } else {
        pos.pnl = Math.round((pos.entryPrice - currentTick.price) * pos.amount);
      }
      
      if (oldPnl !== pos.pnl) {
        stateChanged = true;
      }
      return pos;
    });
    
    // Calculate total unrealized PnL
    const totalPnl = userState.positions.reduce((sum, pos) => sum + pos.pnl, 0);
    if (userState.pnl !== totalPnl) {
      userState.pnl = totalPnl;
      stateChanged = true;
    }
    
    // If state changed, send updated state to this user
    if (stateChanged) {
      ws.send(JSON.stringify({
        type: 'USER_UPDATE',
        data: userState
      }));
    }
  });

  // Also process matching and updates for REST-based users
  restUserStates.forEach((userState, userId) => {
    let stateChanged = false;
    
    // 1. Process limit orders
    userState.orders = userState.orders.map(order => {
      if (order.status === 'PENDING') {
        let isFilled = false;
        
        if (order.type === 'BUY' && currentTick.price <= order.price) {
          isFilled = true;
        } else if (order.type === 'SELL' && currentTick.price >= order.price) {
          isFilled = true;
        }
        
        if (isFilled) {
          order.status = 'FILLED';
          stateChanged = true;
          
          const newPosition: Position = {
            id: 'pos_' + Math.random().toString(36).substr(2, 9),
            type: order.type,
            amount: order.amount,
            entryPrice: order.price,
            currentPrice: currentTick.price,
            pnl: 0,
            timestamp: Date.now()
          };
          
          userState.positions.push(newPosition);
          
          // Queue a notification for REST user
          let list = userNotifications.get(userId) || [];
          list.push({
            message: `سفارش لیمیت شما برای ${order.amount} گرم طلای آب شده در قیمت ${order.price.toLocaleString('fa-IR')} تومان انجام شد.`,
            type: 'success'
          });
          userNotifications.set(userId, list);
        }
      }
      return order;
    });
    
    // 2. Update live Positions Current Price & PnL
    userState.positions = userState.positions.map(pos => {
      pos.currentPrice = currentTick.price;
      if (pos.type === 'BUY') {
        pos.pnl = Math.round((currentTick.price - pos.entryPrice) * pos.amount);
      } else {
        pos.pnl = Math.round((pos.entryPrice - currentTick.price) * pos.amount);
      }
      return pos;
    });
    
    // Calculate total unrealized PnL
    const totalPnl = userState.positions.reduce((sum, pos) => sum + pos.pnl, 0);
    if (userState.pnl !== totalPnl) {
      userState.pnl = totalPnl;
    }
  });
}, 350);

// WebSocket Handler
wss.on('connection', (ws) => {
  console.log('New trader client connected');
  
  // Register default state for this trader session
  const userState = createDefaultUserState();
  activeUsers.set(ws, userState);
  
  // Send full initial state
  const initMessage: ServerMessage = {
    type: 'INIT',
    data: {
      tick: currentTick,
      orderBook: currentOrderBook,
      candles: candles,
      user: userState
    }
  };
  ws.send(JSON.stringify(initMessage));
  
  // Receive Client actions
  ws.on('message', (messageBuffer) => {
    try {
      const message: ClientMessage = JSON.parse(messageBuffer.toString());
      const state = activeUsers.get(ws);
      if (!state) return;
      
      switch (message.type) {
        case 'PLACE_ORDER': {
          const { type, amount, price } = message.data;
          
          // Verify they have enough balance
          // If price is 0, it means MARKET order
          const executionPrice = price > 0 ? price : currentTick.price;
          const orderValue = executionPrice * amount;
          
          // Limit validation
          if (price > 0) {
            // Check if Buy Limit user has enough Rial margin (let's say 10% margin needed for تعهدی, or 100% for spot)
            const marginRequired = Math.round(orderValue * 0.1); // 10% Margin
            if (type === 'BUY' && state.rialBalance < marginRequired) {
              ws.send(JSON.stringify({
                type: 'NOTIFICATION',
                data: { message: 'موجودی ریالی شما برای ثبت این سفارش کافی نیست! (حداقل ۱۰٪ بیعانه نیاز است)', type: 'error' }
              }));
              break;
            }
            
            const newOrder: Order = {
              id: 'ord_' + Math.random().toString(36).substr(2, 9),
              type,
              amount,
              price,
              status: 'PENDING',
              timestamp: Date.now()
            };
            
            state.orders.unshift(newOrder);
            
            // Deduct some tentative margin block
            ws.send(JSON.stringify({
              type: 'NOTIFICATION',
              data: { message: `سفارش لیمیت ${type === 'BUY' ? 'خرید' : 'فروش'} برای ${amount} گرم طلا در قیمت ${price.toLocaleString('fa-IR')} ثبت شد.`, type: 'info' }
            }));
            
          } else {
            // MARKET ORDER - Instant Fill
            // Check Spot or Position
            // Let's create an open position instantly
            const marginRequired = Math.round(orderValue * 0.1); // 10% margin
            if (type === 'BUY' && state.rialBalance < marginRequired) {
              ws.send(JSON.stringify({
                type: 'NOTIFICATION',
                data: { message: 'موجودی ریالی کافی برای ثبت معامله مارکت وجود ندارد!', type: 'error' }
              }));
              break;
            }
            
            const newPosition: Position = {
              id: 'pos_' + Math.random().toString(36).substr(2, 9),
              type,
              amount,
              entryPrice: executionPrice,
              currentPrice: executionPrice,
              pnl: 0,
              timestamp: Date.now()
            };
            
            state.positions.push(newPosition);
            
            ws.send(JSON.stringify({
              type: 'NOTIFICATION',
              data: { message: `معامله مارکت ${type === 'BUY' ? 'خرید تعهدی' : 'فروش تعهدی'} برای ${amount} گرم طلا در قیمت ${executionPrice.toLocaleString('fa-IR')} انجام شد.`, type: 'success' }
            }));
          }
          
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          break;
        }
        
        case 'CANCEL_ORDER': {
          const { id } = message.data;
          const orderIndex = state.orders.findIndex(o => o.id === id);
          if (orderIndex !== -1) {
            const order = state.orders[orderIndex];
            order.status = 'CANCELLED';
            // Remove from list or flag as cancelled
            state.orders.splice(orderIndex, 1);
            ws.send(JSON.stringify({
              type: 'NOTIFICATION',
              data: { message: 'سفارش شما با موفقیت لغو شد.', type: 'info' }
            }));
            ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          }
          break;
        }
        
        case 'CLOSE_POSITION': {
          const { id } = message.data;
          const posIndex = state.positions.findIndex(p => p.id === id);
          if (posIndex !== -1) {
            const pos = state.positions[posIndex];
            
            // Realize PnL and add to Rial Balance
            state.rialBalance = Math.round(state.rialBalance + pos.pnl);
            
            // Create a completed trade record
            const newCompletedTrade = {
              id: 'trade_' + Math.random().toString(36).substr(2, 9),
              type: pos.type,
              amount: pos.amount,
              entryPrice: pos.entryPrice,
              exitPrice: currentTick.price,
              pnl: pos.pnl,
              timestamp: Date.now()
            };
            
            if (!state.completedTrades) {
              state.completedTrades = [];
            }
            state.completedTrades.unshift(newCompletedTrade);
            
            // Calculate new cumulative PnL history point
            if (!state.pnlHistory) {
              state.pnlHistory = [{ time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 0 }];
            }
            
            const lastPnl = state.pnlHistory[state.pnlHistory.length - 1]?.pnl || 0;
            const newHistoryPoint = {
              time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              pnl: lastPnl + pos.pnl
            };
            state.pnlHistory.push(newHistoryPoint);
            if (state.pnlHistory.length > 30) {
              state.pnlHistory.shift();
            }
            
            state.positions.splice(posIndex, 1);
            
            ws.send(JSON.stringify({
              type: 'NOTIFICATION',
              data: { 
                message: `موقعیت باز با موفقیت تسویه شد. سود/زیان حاصله: ${pos.pnl >= 0 ? '+' : ''}${pos.pnl.toLocaleString('fa-IR')} تومان`, 
                type: pos.pnl >= 0 ? 'success' : 'error' 
              }
            }));
            
            // Recalculate PnL
            state.pnl = state.positions.reduce((sum, p) => sum + p.pnl, 0);
            ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          }
          break;
        }
        
        case 'RESET_ACCOUNT': {
          // Reset balances to default
          const defaultState = createDefaultUserState();
          state.rialBalance = defaultState.rialBalance;
          state.goldBalance = defaultState.goldBalance;
          state.positions = [];
          state.orders = [];
          state.pnl = 0;
          state.completedTrades = defaultState.completedTrades;
          state.pnlHistory = defaultState.pnlHistory;
          
          ws.send(JSON.stringify({
            type: 'NOTIFICATION',
            data: { message: 'حساب دمو شما با موفقیت به مقدار اولیه شارژ شد.', type: 'success' }
          }));
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          break;
        }

        case 'DEPOSIT': {
          // Fast demo cash deposit to test trades
          const { amount } = message.data;
          state.rialBalance += amount;
          ws.send(JSON.stringify({
            type: 'NOTIFICATION',
            data: { message: `مبلغ ${amount.toLocaleString('fa-IR')} تومان به موجودی ریالی اضافه شد.`, type: 'success' }
          }));
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          break;
        }
      }
    } catch (err) {
      console.error('Error handling client message:', err);
    }
  });
  
  ws.on('close', () => {
    console.log('Trader client disconnected');
    activeUsers.delete(ws);
  });
});

// REST Fallback Endpoints
app.get('/api/market-data', (req, res) => {
  res.json({
    tick: currentTick,
    orderBook: currentOrderBook,
    candles: candles
  });
});

// Lazy-initialization of Gemini client to prevent server crashes on startup if GEMINI_API_KEY is not defined
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// AI Senior Trading Mentor feedback endpoint
app.post('/api/ai-mentor', async (req, res) => {
  try {
    const { tradeData, marketContext, reflection } = req.body;
    
    // Check if key exists; if not, return a friendly custom error instead of throwing a generic server crash
    if (!process.env.GEMINI_API_KEY) {
      return res.status(200).json({
        mentorName: "حاج مرتضی (بازار طلا)",
        overallRating: 50,
        ratingLabel: "بازار بدون ناظر",
        harshTruth: "کلید ارتباطی با مربی در سیستم ثبت نشده است! (GEMINI_API_KEY خالی است)",
        detailedFeedback: "پسر جان، برای اینکه بتونم معاملاتت رو ارزیابی کنم و فوت و فن‌های بازار طلا رو یادت بدم، باید ابتدا کلید دسترسی به هوش مصنوعی (GEMINI_API_KEY) رو در بخش تنظیمات پروژه (Settings > Secrets) وارد کنی. بدون این کلید، انگار حجره من تو سبزه میدان بسته است! تا اون موقع حواست باشه، بازار طلای آبشده بدون مربی و راهنما مثل شنا کردن در حوض پر از کوسه است؛ نگذار سرمایه‌ات نابود بشه.",
        actionableTips: [
          "کلید API گمینی (GEMINI_API_KEY) را در بخش تنظیمات پروژه وارد کنید.",
          "در غیاب مربی، از ثبت موقعیت‌های سنگین و اهرم‌دار خودداری کنید.",
          "موجودی شبیه‌ساز خود را با دکمه شارژ ریال شارژ کرده و با حجم‌های بسیار پایین تمرین کنید."
        ],
        toneIndicator: "دلسوز اما نگران"
      });
    }

    const ai = getGeminiClient();
    
    const prompt = `
    You are Haj Morteza (حاج مرتضی), a legendary senior trading mentor and a veteran of Tehran's Gold Bazaar (سبزه میدان / پله آهنی) with over 10 years of experience.
    You are brutally honest, strict, but deeply caring. You despise greed, lack of discipline, emotional over-leveraging, and lack of risk management rules.
    Your mission is to analyze the trader's psychological reflection and their current trading portfolio state.
    
    Your response MUST be in Persian, using gold bazaar slang ("مظنه", "آبشده", "حواله", "کف بازار", "سبزه میدان", "تعهدی", "بیعانه", "حباب طلا") naturally and professionally.
    
    Current Gold Market Context:
    - Gold Price per Gram (18k): ${marketContext?.price ? marketContext.price.toLocaleString('fa-IR') : 'N/A'} Tomans
    - Mazne Price (1 Mesghal): ${marketContext?.maznePrice ? marketContext.maznePrice.toLocaleString('fa-IR') : 'N/A'} Tomans
    - Global Gold Spot (XAU/USD): $${marketContext?.globalGoldSpot || 'N/A'}
    - USD/IRT Rate: ${marketContext?.usdIrtPrice ? marketContext.usdIrtPrice.toLocaleString('fa-IR') : 'N/A'} Tomans
    
    Trader's Account & Position State:
    - Rial Balance: ${tradeData?.rialBalance ? tradeData.rialBalance.toLocaleString('fa-IR') : 'N/A'} Tomans
    - Gold Balance: ${tradeData?.goldBalance || '0'} grams
    - Unrealized P&L: ${tradeData?.pnl ? tradeData.pnl.toLocaleString('fa-IR') : '0'} Tomans
    - Active Positions: ${JSON.stringify(tradeData?.positions || [])}
    - Recent Completed Trades (History): ${JSON.stringify(tradeData?.completedTrades?.slice(0, 5) || [])}
    
    Trader's Written Psychological Reflection:
    "${reflection || 'هیچ متنی نوشته نشده است و معامله‌گر در سکوت است.'}"
    
    Analysis Requirements:
    1. Psychological Evaluation: Read the reflection carefully. Identify specific psychological biases such as FOMO (ترس از جا ماندن), Revenge Trading (انتقام‌جویی از بازار), Tilt (سرخوردگی و لجبازی), Overconfidence (غرور مفرط), or greed.
    2. Risk Management Audit: Check their active/recent trades. Are they risking too much of their Rial balance as margin/commitment (بیعانه)? Do they have a clear entry/exit zone?
    3. Harsh Truth (حقیقت تلخ): Provide a single, punchy, direct sentence calling out their biggest flaw or warning them about market traps.
    4. Detailed Feedback: Provide a constructive, deep paragraph in Persian explaining how to master their emotions, use proper order sizing, and trade like a seasoned bazaar merchant rather than a gambler.
    5. Actionable Tips: Give exactly 3 highly specific, practical tips for trading gold in the current market conditions and psychological state.
    `;
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mentorName: { type: Type.STRING },
            overallRating: { type: Type.NUMBER },
            ratingLabel: { type: Type.STRING },
            harshTruth: { type: Type.STRING },
            detailedFeedback: { type: Type.STRING },
            actionableTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            toneIndicator: { type: Type.STRING }
          },
          required: ["mentorName", "overallRating", "ratingLabel", "harshTruth", "detailedFeedback", "actionableTips", "toneIndicator"]
        },
        systemInstruction: "You are Haj Morteza, a wise but incredibly strict, old-school, brutally honest 10-year veteran gold trader in Tehran's bazaar. You provide Persian gold trading critique.",
      }
    });
    
    const responseText = response.text || "{}";
    res.json(JSON.parse(responseText.trim()));
  } catch (err: any) {
    console.error('Error in AI Mentor API:', err);
    res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
});

app.get('/api/user-state', (req, res) => {
  const userId = (req.query.userId as string) || 'default_trader';
  let state = restUserStates.get(userId);
  if (!state) {
    state = createDefaultUserState();
    restUserStates.set(userId, state);
  }
  
  // Return the state along with any pending notifications
  const notifications = userNotifications.get(userId) || [];
  userNotifications.set(userId, []); // Clear after delivery
  
  res.json({
    state,
    notifications
  });
});

app.post('/api/action', (req, res) => {
  const { userId, type, data } = req.body;
  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }
  
  let state = restUserStates.get(userId);
  if (!state) {
    state = createDefaultUserState();
    restUserStates.set(userId, state);
  }
  
  // Helper to queue a notification
  const queueNotification = (message: string, notificationType: string) => {
    let list = userNotifications.get(userId);
    if (!list) {
      list = [];
    }
    list.push({ message, type: notificationType });
    userNotifications.set(userId, list);
  };
  
  try {
    switch (type) {
      case 'PLACE_ORDER': {
        const { type: orderSide, amount, price } = data;
        const executionPrice = price > 0 ? price : currentTick.price;
        const orderValue = executionPrice * amount;
        
        if (price > 0) {
          const marginRequired = Math.round(orderValue * 0.1);
          if (orderSide === 'BUY' && state.rialBalance < marginRequired) {
            queueNotification('موجودی ریالی شما برای ثبت این سفارش کافی نیست! (حداقل ۱۰٪ بیعانه نیاز است)', 'error');
            break;
          }
          
          const newOrder = {
            id: 'ord_' + Math.random().toString(36).substr(2, 9),
            type: orderSide,
            amount,
            price,
            status: 'PENDING' as const,
            timestamp: Date.now()
          };
          
          state.orders.unshift(newOrder);
          queueNotification(`سفارش لیمیت ${orderSide === 'BUY' ? 'خرید' : 'فروش'} برای ${amount} گرم طلا در قیمت ${price.toLocaleString('fa-IR')} ثبت شد.`, 'info');
        } else {
          const marginRequired = Math.round(orderValue * 0.1);
          if (orderSide === 'BUY' && state.rialBalance < marginRequired) {
            queueNotification('موجودی ریالی کافی برای ثبت معامله مارکت وجود ندارد!', 'error');
            break;
          }
          
          const newPosition = {
            id: 'pos_' + Math.random().toString(36).substr(2, 9),
            type: orderSide,
            amount,
            entryPrice: executionPrice,
            currentPrice: executionPrice,
            pnl: 0,
            timestamp: Date.now()
          };
          
          state.positions.push(newPosition);
          queueNotification(`معامله مارکت ${orderSide === 'BUY' ? 'خرید تعهدی' : 'فروش تعهدی'} برای ${amount} گرم طلا در قیمت ${executionPrice.toLocaleString('fa-IR')} انجام شد.`, 'success');
        }
        break;
      }
      
      case 'CANCEL_ORDER': {
        const { id } = data;
        const orderIndex = state.orders.findIndex(o => o.id === id);
        if (orderIndex !== -1) {
          state.orders.splice(orderIndex, 1);
          queueNotification('سفارش شما با موفقیت لغو شد.', 'info');
        }
        break;
      }
      
      case 'CLOSE_POSITION': {
        const { id } = data;
        const posIndex = state.positions.findIndex(p => p.id === id);
        if (posIndex !== -1) {
          const pos = state.positions[posIndex];
          state.rialBalance = Math.round(state.rialBalance + pos.pnl);
          
          const newCompletedTrade = {
            id: 'trade_' + Math.random().toString(36).substr(2, 9),
            type: pos.type,
            amount: pos.amount,
            entryPrice: pos.entryPrice,
            exitPrice: currentTick.price,
            pnl: pos.pnl,
            timestamp: Date.now()
          };
          
          if (!state.completedTrades) {
            state.completedTrades = [];
          }
          state.completedTrades.unshift(newCompletedTrade);
          
          if (!state.pnlHistory) {
            state.pnlHistory = [{ time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 0 }];
          }
          
          const lastPnl = state.pnlHistory[state.pnlHistory.length - 1]?.pnl || 0;
          const newHistoryPoint = {
            time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            pnl: lastPnl + pos.pnl
          };
          state.pnlHistory.push(newHistoryPoint);
          if (state.pnlHistory.length > 30) {
            state.pnlHistory.shift();
          }
          
          state.positions.splice(posIndex, 1);
          queueNotification(`موقعیت باز با موفقیت تسویه شد. سود/زیان حاصله: ${pos.pnl >= 0 ? '+' : ''}${pos.pnl.toLocaleString('fa-IR')} تومان`, pos.pnl >= 0 ? 'success' : 'error');
          state.pnl = state.positions.reduce((sum, p) => sum + p.pnl, 0);
        }
        break;
      }
      
      case 'RESET_ACCOUNT': {
        const defaultState = createDefaultUserState();
        state.rialBalance = defaultState.rialBalance;
        state.goldBalance = defaultState.goldBalance;
        state.positions = [];
        state.orders = [];
        state.pnl = 0;
        state.completedTrades = defaultState.completedTrades;
        state.pnlHistory = defaultState.pnlHistory;
        queueNotification('حساب دمو شما با موفقیت به مقدار اولیه شارژ شد.', 'success');
        break;
      }
      
      case 'DEPOSIT': {
        const { amount } = data;
        state.rialBalance += amount;
        queueNotification(`مبلغ ${amount.toLocaleString('fa-IR')} تومان به موجودی ریالی اضافه شد.`, 'success');
        break;
      }
    }
    
    // Return fresh state & any notifications that were just queued
    const notifications = userNotifications.get(userId) || [];
    userNotifications.set(userId, []); // Clear
    
    res.json({
      state,
      notifications
    });
  } catch (err) {
    console.error('Error handling REST action:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Configure Vite or Static Assets based on Environment
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Melted Gold high-frequency trading server running on http://localhost:${PORT}`);
  });
}

startServer();