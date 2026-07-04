/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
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
const INITIAL_GRAM_PRICE = 4250000;
const MAZNE_MULTIPLIER = 4.33152;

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

const CANDLE_INTERVAL_MS = 10000;
let candles: Candle[] = [];
let activeCandle: Candle | null = null;
let activeCandleStartTime = Date.now();

let currentOrderBook: OrderBook = { bids: [], asks: [] };

const activeUsers = new Map<WebSocket, UserState>();
const restUserStates = new Map<string, UserState>();
const userNotifications = new Map<string, { message: string; type: string }[]>();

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

function generateOrderBook(currentPrice: number): OrderBook {
  const bids: any[] = [];
  const asks: any[] = [];
  const levels = 8;
  const spread = 80;
  
  let totalBidVolume = 0;
  let totalAskVolume = 0;
  
  for (let i = 0; i < levels; i++) {
    const bidPrice = Math.round(currentPrice - (spread / 2) - i * 150 - (Math.random() * 40));
    const bidVolume = Math.round((50 + Math.random() * 800) * 10) / 10;
    totalBidVolume += bidVolume;
    bids.push({ price: bidPrice, volume: bidVolume, percent: 0 });
    
    const askPrice = Math.round(currentPrice + (spread / 2) + i * 150 + (Math.random() * 40));
    const askVolume = Math.round((50 + Math.random() * 800) * 10) / 10;
    totalAskVolume += askVolume;
    asks.push({ price: askPrice, volume: askVolume, percent: 0 });
  }
  
  bids.forEach(item => { item.percent = Math.min(100, Math.round((item.volume / totalBidVolume) * 250)); });
  asks.forEach(item => { item.percent = Math.min(100, Math.round((item.volume / totalAskVolume) * 250)); });
  
  return { bids, asks };
}

currentOrderBook = generateOrderBook(currentTick.price);

function createDefaultUserState(): UserState {
  const initialTime = Date.now() - 3600000 * 5;
  const mockTrades = [
    { id: 'trade_1', type: 'BUY' as OrderType, amount: 2.0, entryPrice: 4240000, exitPrice: 4245000, pnl: 10000, timestamp: initialTime },
    { id: 'trade_2', type: 'SELL' as OrderType, amount: 1.5, entryPrice: 4248000, exitPrice: 4246000, pnl: 3000, timestamp: initialTime + 3600000 },
    { id: 'trade_3', type: 'BUY' as OrderType, amount: 3.0, entryPrice: 4250000, exitPrice: 4248000, pnl: -6000, timestamp: initialTime + 7200000 }
  ];

  const mockPnlHistory = [
    { time: new Date(initialTime).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 0 },
    { time: new Date(initialTime + 3600000).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 10000 }
  ];

  return {
    rialBalance: 250036500,
    goldBalance: 125.50,
    positions: [],
    orders: [],
    pnl: 0,
    completedTrades: mockTrades,
    pnlHistory: mockPnlHistory
  };
}

function broadcastToAll(message: ServerMessage) {
  const payload = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

setInterval(() => {
  const priceMove = (Math.random() - 0.5) * 200;
  const newPrice = Math.round(currentTick.price + priceMove);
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
  
  currentOrderBook = generateOrderBook(newPrice);
  
  activeUsers.forEach((userState) => {
    userState.orders.forEach(order => {
      if (order.status === 'PENDING') {
        const orderPrice = order.price;
        if (order.type === 'BUY') {
          const match = currentOrderBook.bids.find(b => b.price === orderPrice);
          if (match) match.volume += order.amount;
          else {
            const index = currentOrderBook.bids.findIndex(b => b.price < orderPrice);
            if (index !== -1) {
              currentOrderBook.bids.splice(index, 0, { price: orderPrice, volume: order.amount, percent: 35 });
              currentOrderBook.bids.pop();
            }
          }
        } else {
          const match = currentOrderBook.asks.find(a => a.price === orderPrice);
          if (match) match.volume += order.amount;
          else {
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

  if (activeCandle) {
    activeCandle.high = Math.max(activeCandle.high, newPrice);
    activeCandle.low = Math.min(activeCandle.low, newPrice);
    activeCandle.close = newPrice;
    broadcastToAll({ type: 'CANDLE_UPDATE', data: activeCandle });
  }
  
  if (Date.now() - activeCandleStartTime >= CANDLE_INTERVAL_MS) {
    if (activeCandle) {
      candles.push({ ...activeCandle });
      if (candles.length > 500) candles.shift();
    }
    const nextTime = Math.floor(Date.now() / 1000);
    activeCandle = { time: nextTime, open: newPrice, high: newPrice, low: newPrice, close: newPrice };
    activeCandleStartTime = Date.now();
  }
  
  broadcastToAll({
    type: 'TICK',
    data: { tick: currentTick, orderBook: currentOrderBook }
  });
  
  activeUsers.forEach((userState, ws) => {
    let stateChanged = false;
    
    userState.orders = userState.orders.map(order => {
      if (order.status === 'PENDING') {
        let isFilled = false;
        if (order.type === 'BUY' && currentTick.price <= order.price) isFilled = true;
        else if (order.type === 'SELL' && currentTick.price >= order.price) isFilled = true;
        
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
          
          ws.send(JSON.stringify({
            type: 'NOTIFICATION',
            data: { message: `سفارش لیمیت شما برای ${order.amount} گرم طلای آب شده در قیمت ${order.price.toLocaleString('fa-IR')} تومان انجام شد.`, type: 'success' }
          }));
        }
      }
      return order;
    });
    
    userState.positions = userState.positions.map(pos => {
      const oldPnl = pos.pnl;
      pos.currentPrice = currentTick.price;
      if (pos.type === 'BUY') pos.pnl = Math.round((currentTick.price - pos.entryPrice) * pos.amount);
      else pos.pnl = Math.round((pos.entryPrice - currentTick.price) * pos.amount);
      if (oldPnl !== pos.pnl) stateChanged = true;
      return pos;
    });
    
    const totalPnl = userState.positions.reduce((sum, pos) => sum + pos.pnl, 0);
    if (userState.pnl !== totalPnl) {
      userState.pnl = totalPnl;
      stateChanged = true;
    }
    
    if (stateChanged) {
      ws.send(JSON.stringify({ type: 'USER_UPDATE', data: userState }));
    }
  });

  restUserStates.forEach((userState, userId) => {
    let stateChanged = false;
    userState.orders = userState.orders.map(order => {
      if (order.status === 'PENDING') {
        let isFilled = false;
        if (order.type === 'BUY' && currentTick.price <= order.price) isFilled = true;
        else if (order.type === 'SELL' && currentTick.price >= order.price) isFilled = true;
        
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
          let list = userNotifications.get(userId) || [];
          list.push({ message: `سفارش لیمیت شما انجام شد.`, type: 'success' });
          userNotifications.set(userId, list);
        }
      }
      return order;
    });
    
    userState.positions = userState.positions.map(pos => {
      pos.currentPrice = currentTick.price;
      if (pos.type === 'BUY') pos.pnl = Math.round((currentTick.price - pos.entryPrice) * pos.amount);
      else pos.pnl = Math.round((pos.entryPrice - currentTick.price) * pos.amount);
      return pos;
    });
    
    const totalPnl = userState.positions.reduce((sum, pos) => sum + pos.pnl, 0);
    if (userState.pnl !== totalPnl) userState.pnl = totalPnl;
  });
}, 350);

wss.on('connection', (ws) => {
  const userState = createDefaultUserState();
  activeUsers.set(ws, userState);
  
  ws.send(JSON.stringify({
    type: 'INIT',
    data: { tick: currentTick, orderBook: currentOrderBook, candles: candles, user: userState }
  }));
  
  ws.on('message', (messageBuffer) => {
    try {
      const message: ClientMessage = JSON.parse(messageBuffer.toString());
      const state = activeUsers.get(ws);
      if (!state) return;
      
      switch (message.type) {
        case 'PLACE_ORDER': {
          const { type, amount, price } = message.data;
          const executionPrice = price > 0 ? price : currentTick.price;
          const orderValue = executionPrice * amount;
          
          if (price > 0) {
            const marginRequired = Math.round(orderValue * 0.1);
            if (type === 'BUY' && state.rialBalance < marginRequired) {
              ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'موجودی کافی نیست!', type: 'error' } }));
              break;
            }
            state.orders.unshift({
              id: 'ord_' + Math.random().toString(36).substr(2, 9),
              type, amount, price, status: 'PENDING', timestamp: Date.now()
            });
            ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'سفارش لیمیت ثبت شد.', type: 'info' } }));
          } else {
            const marginRequired = Math.round(orderValue * 0.1);
            if (type === 'BUY' && state.rialBalance < marginRequired) {
              ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'موجودی کافی نیست!', type: 'error' } }));
              break;
            }
            state.positions.push({
              id: 'pos_' + Math.random().toString(36).substr(2, 9),
              type, amount, entryPrice: executionPrice, currentPrice: executionPrice, pnl: 0, timestamp: Date.now()
            });
            ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'معامله مارکت انجام شد.', type: 'success' } }));
          }
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          break;
        }
        case 'CANCEL_ORDER': {
          const orderIndex = state.orders.findIndex(o => o.id === message.data.id);
          if (orderIndex !== -1) {
            state.orders.splice(orderIndex, 1);
            ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'سفارش لغو شد.', type: 'info' } }));
            ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          }
          break;
        }
        case 'CLOSE_POSITION': {
          const posIndex = state.positions.findIndex(p => p.id === message.data.id);
          if (posIndex !== -1) {
            const pos = state.positions[posIndex];
            state.rialBalance = Math.round(state.rialBalance + pos.pnl);
            
            if (!state.completedTrades) state.completedTrades = [];
            state.completedTrades.unshift({
              id: 'trade_' + Math.random().toString(36).substr(2, 9),
              type: pos.type, amount: pos.amount, entryPrice: pos.entryPrice, exitPrice: currentTick.price, pnl: pos.pnl, timestamp: Date.now()
            });
            
            state.positions.splice(posIndex, 1);
            ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: `موقعیت تسویه شد. سود/زیان: ${pos.pnl}`, type: pos.pnl >= 0 ? 'success' : 'error' } }));
            state.pnl = state.positions.reduce((sum, p) => sum + p.pnl, 0);
            ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          }
          break;
        }
        case 'RESET_ACCOUNT': {
          const defaultState = createDefaultUserState();
          state.rialBalance = defaultState.rialBalance;
          state.positions = [];
          state.orders = [];
          ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'حساب ریست شد.', type: 'success' } }));
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          break;
        }
        case 'DEPOSIT': {
          state.rialBalance += message.data.amount;
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: state }));
          break;
        }
      }
    } catch (err) {}
  });
  ws.on('close', () => activeUsers.delete(ws));
});

app.get('/api/market-data', (req, res) => {
  res.json({ tick: currentTick, orderBook: currentOrderBook, candles: candles });
});

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is required');
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

// AI Senior Trading Mentor feedback endpoint (کاملاً اصلاح شد و مهربان شد)
app.post('/api/ai-mentor', async (req, res) => {
  try {
    const { tradeData, marketContext, reflection } = req.body;
    
    if (!process.env.GEMINI_API_KEY) {
      return res.status(200).json({
        mentorName: "حاج مرتضی",
        overallRating: 50,
        ratingLabel: "خطای سیستم",
        harshTruth: "",
        detailedFeedback: "پسر جان، کلید دسترسی به هوش مصنوعی (GEMINI_API_KEY) رو تنظیم نکردی. تا تنظیمش نکنی نمی‌تونم راهنماییت کنم.",
        actionableTips: [],
        toneIndicator: "سیستمی"
      });
    }

    const ai = getGeminiClient();
    
    // دستورالعمل جدید، صبورانه و بسیار هوشمندانه
    const prompt = `
    شما 'حاج مرتضی' هستید، یک استاد پیر، مهربان، باانصاف و دلسوز در بازار طلای سبزه میدان تهران.
    کاربر این پیام را فرستاده است: "${reflection || 'سلام'}"

    قوانین رفتار شما (بسیار مهم):
    ۱. هوش مکالمه: اگر کاربر فقط سلام کرد، احوال‌پرسی کرد، تشکر کرد یا حرف روزمره زد، اصلاً او را نصیحت نکن و دعوا راه نینداز! فقط با گرمی و لحن بازاری جواب سلامش را بده و بگو که آماده‌ای کمکش کنی.
    ۲. در صورت احوال‌پرسی ساده، فیلد "harshTruth" را دقیقاً خالی ("") بگذار و "actionableTips" را یک آرایه خالی ([]) بده.
    ۳. اگر کاربر راهنمایی خواست، سوال پرسید یا از ضررهایش گفت، دلسوزانه راهنمایی‌اش کن و "harshTruth" را با یک نکته آموزنده پر کن.
    ۴. تحت هیچ شرایطی به کاربر توهین نکن.

    وضعیت حساب کاربر (فقط در صورت نیاز به تحلیل استفاده شود):
    موجودی ریالی: ${tradeData?.rialBalance || 'نامشخص'} تومان
    سود/زیان باز: ${tradeData?.pnl || '0'} تومان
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
        systemInstruction: "شما حاج مرتضی هستید، استاد مهربان بازار طلا. با کاربر صمیمی باشید. اگر سلام کرد، با مهربانی جواب سلامش را بدهید بدون نصیحت اضافی.",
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
  const notifications = userNotifications.get(userId) || [];
  userNotifications.set(userId, []);
  res.json({ state, notifications });
});

app.post('/api/action', (req, res) => {
  const { userId, type, data } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  let state = restUserStates.get(userId);
  if (!state) { state = createDefaultUserState(); restUserStates.set(userId, state); }
  
  try {
    switch (type) {
      case 'PLACE_ORDER': {
        const { type: orderSide, amount, price } = data;
        const executionPrice = price > 0 ? price : currentTick.price;
        if (price > 0) {
          state.orders.unshift({ id: 'ord_' + Date.now(), type: orderSide, amount, price, status: 'PENDING', timestamp: Date.now() });
        } else {
          state.positions.push({ id: 'pos_' + Date.now(), type: orderSide, amount, entryPrice: executionPrice, currentPrice: executionPrice, pnl: 0, timestamp: Date.now() });
        }
        break;
      }
      case 'CANCEL_ORDER': {
        const idx = state.orders.findIndex(o => o.id === data.id);
        if (idx !== -1) state.orders.splice(idx, 1);
        break;
      }
      case 'CLOSE_POSITION': {
        const idx = state.positions.findIndex(p => p.id === data.id);
        if (idx !== -1) {
          state.rialBalance += state.positions[idx].pnl;
          state.positions.splice(idx, 1);
        }
        break;
      }
      case 'DEPOSIT': {
        state.rialBalance += data.amount;
        break;
      }
    }
    res.json({ state, notifications: [] });
  } catch (err) {
    res.status(500).json({ error: 'Error' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => { res.sendFile(path.join(distPath, 'index.html')); });
  }
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();