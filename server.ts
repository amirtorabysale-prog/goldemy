/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MemoryEngine } from './src/services/MemoryEngine.js';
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
  if (pathname === '/ws' || pathname === '/ws/' || pathname.endsWith('/ws')) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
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
    candles.push({ time, open: Math.round(open), high: Math.round(high), low: Math.round(low), close: Math.round(close) });
    prevClose = close;
  }
  activeCandle = { time: Math.floor(Date.now() / 1000), open: Math.round(prevClose), high: Math.round(prevClose), low: Math.round(prevClose), close: Math.round(prevClose) };
  activeCandleStartTime = Date.now();
}
generateHistoricalCandles();

function generateOrderBook(currentPrice: number): OrderBook {
  const bids: any[] = [];
  const asks: any[] = [];
  let totalBidVolume = 0;
  let totalAskVolume = 0;
  for (let i = 0; i < 8; i++) {
    const bidPrice = Math.round(currentPrice - 40 - i * 150 - (Math.random() * 40));
    const bidVolume = Math.round((50 + Math.random() * 800) * 10) / 10;
    totalBidVolume += bidVolume;
    bids.push({ price: bidPrice, volume: bidVolume, percent: 0 });
    const askPrice = Math.round(currentPrice + 40 + i * 150 + (Math.random() * 40));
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
  return {
    rialBalance: 250036500, goldBalance: 125.50, positions: [], orders: [], pnl: 0,
    completedTrades: [
      { id: 't1', type: 'BUY', amount: 2.0, entryPrice: 4240000, exitPrice: 4245000, pnl: 10000, timestamp: initialTime }
    ],
    pnlHistory: [{ time: new Date(initialTime).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 0 }]
  };
}

function broadcastToAll(message: ServerMessage) {
  const payload = JSON.stringify(message);
  wss.clients.forEach(c => { if (c.readyState === WebSocket.OPEN) c.send(payload); });
}

setInterval(() => {
  const newPrice = Math.round(currentTick.price + (Math.random() - 0.5) * 200);
  currentTick = {
    price: newPrice,
    change24h: Math.round(((newPrice - INITIAL_GRAM_PRICE) / INITIAL_GRAM_PRICE) * 10000) / 100,
    high24h: Math.max(currentTick.high24h, newPrice),
    low24h: Math.min(currentTick.low24h, newPrice),
    lastTickTime: Date.now(),
    maznePrice: Math.round(newPrice * MAZNE_MULTIPLIER),
    globalGoldSpot: Math.round(((currentTick.globalGoldSpot || 2340.0) + (Math.random() - 0.5) * 0.4) * 10) / 10,
    usdIrtPrice: Math.round((currentTick.usdIrtPrice || 59000) + (Math.random() - 0.5) * 15)
  };
  currentOrderBook = generateOrderBook(newPrice);
  
  if (activeCandle) {
    activeCandle.high = Math.max(activeCandle.high, newPrice);
    activeCandle.low = Math.min(activeCandle.low, newPrice);
    activeCandle.close = newPrice;
    broadcastToAll({ type: 'CANDLE_UPDATE', data: activeCandle });
  }
  if (Date.now() - activeCandleStartTime >= CANDLE_INTERVAL_MS) {
    if (activeCandle) { candles.push({ ...activeCandle }); if (candles.length > 500) candles.shift(); }
    activeCandle = { time: Math.floor(Date.now() / 1000), open: newPrice, high: newPrice, low: newPrice, close: newPrice };
    activeCandleStartTime = Date.now();
  }
  broadcastToAll({ type: 'TICK', data: { tick: currentTick, orderBook: currentOrderBook } });
}, 350);

wss.on('connection', (ws) => {
  const userState = createDefaultUserState();
  activeUsers.set(ws, userState);
  ws.send(JSON.stringify({ type: 'INIT', data: { tick: currentTick, orderBook: currentOrderBook, candles, user: userState } }));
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

// 🧠 AI MEMORY ENGINE & STRUCTURED OUTPUT (World-Class Architecture)
app.post('/api/ai-mentor', async (req, res) => {
  try {
    const { tradeData, reflection, chatHistory } = req.body;
    const userId = "goldemy_user_1"; // در آینده این آی‌دی را از اکانت کاربر می‌گیریم
    
    if (!process.env.GEMINI_API_KEY) {
      return res.status(200).json({
        mentorName: "حاج مرتضی",
        greeting: "سلام رفیق، ارتباط من با مرکز قطع شده.",
        shortAnswer: "کلید API شما در سرور ثبت نشده است.",
        visualBlocks: [{ icon: "⚠️", title: "خطای سیستم", content: "لطفاً GEMINI_API_KEY را وارد کن." }],
        followUpQuestion: "می‌خوای بدونی چطور باید تنظیمش کنی؟"
      });
    }

    // ۱. فراخوانی حافظه کاربر از دیتابیس قبل از جواب دادن
    const userDNA = await MemoryEngine.getUserDNA(userId);
    const ai = getGeminiClient();
    
    const recentHistory = chatHistory && chatHistory.length > 0 
      ? chatHistory.map((m: any) => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n') 
      : 'این اولین پیام است.';

    const prompt = `
    شما 'حاج مرتضی' هستید، مربی اختصاصی و هوشمند بازار طلای آبشده.
    
    🧠 حافظه دیتابیس شما از این کاربر (Trading DNA):
    - سطح: ${userDNA.level}
    - روزهای فعالیت: ${userDNA.daysActive}
    - سطح طمع: ${userDNA.psychology.greedLevel} از ۱۰۰
    - ویژگی بارز او: ${userDNA.psychology.dominantTrait}
    - خلاصه گفتگوی قبلی: ${userDNA.lastChatSummary}
    
    📜 تاریخچه گفتگوی اخیر:
    ${recentHistory}
    
    📩 پیام جدید کاربر: "${reflection}"

    ماموریت شما:
    ۱. با توجه به پیام کاربر و حافظه بالا، یک پاسخ مینیمال، دوستانه و تعاملی بده.
    ۲. اگر کاربر رفتاری نشان داد که ویژگی‌های روانشناسی‌اش (مثل طمع) تغییر کرده، آن را برای دیتابیس ثبت کن.
    ۳. همیشه مکالمه را با یک سوال باز تمام کن.
    
    شما باید دو کار انجام دهید: پاسخ کاربر (uiResponse) و آپدیت حافظه (dnaUpdate) را برگردانید.
    `;
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            uiResponse: {
              type: Type.OBJECT,
              properties: {
                mentorName: { type: Type.STRING },
                greeting: { type: Type.STRING },
                shortAnswer: { type: Type.STRING },
                visualBlocks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      icon: { type: Type.STRING },
                      title: { type: Type.STRING },
                      content: { type: Type.STRING }
                    }
                  }
                },
                psychMetrics: {
                  type: Type.OBJECT,
                  properties: {
                    emotion: { type: Type.STRING },
                    score: { type: Type.NUMBER },
                    advice: { type: Type.STRING }
                  }
                },
                followUpQuestion: { type: Type.STRING }
              },
              required: ["mentorName", "greeting", "shortAnswer", "visualBlocks", "followUpQuestion"]
            },
            dnaUpdate: {
              type: Type.OBJECT,
              properties: {
                psychology: {
                  type: Type.OBJECT,
                  properties: {
                    greedLevel: { type: Type.NUMBER },
                    fearLevel: { type: Type.NUMBER },
                    dominantTrait: { type: Type.STRING }
                  }
                },
                lastChatSummary: { type: Type.STRING }
              }
            }
          },
          required: ["uiResponse", "dnaUpdate"]
        },
        systemInstruction: "شما یک موتور هوشمند با حافظه هستید. پاسخ‌های مقاله‌ای ممنوع. کاربر را بشناسید.",
      }
    });
    
    const responseText = response.text || "{}";
    const aiData = JSON.parse(responseText.trim());

    // ۲. ذخیره پنهان (Silent Save): آپدیت دیتابیس در پس‌زمینه بدون معطل کردن کاربر
    if (aiData.dnaUpdate) {
      MemoryEngine.updateUserDNA(userId, aiData.dnaUpdate).catch(err => console.error("DB Save Error:", err));
    }

    // ۳. ارسال بخشِ نمایشی به مرورگر
    res.json(aiData.uiResponse);

  } catch (err: any) {
    console.error('Error in AI Mentor API:', err);
    res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
});
    }

    const ai = getGeminiClient();
    
    // تبدیل تاریخچه به فرمت خوانا برای AI
    const recentHistory = chatHistory && chatHistory.length > 0 
      ? chatHistory.map((m: any) => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.content}`).join('\n') 
      : 'این اولین پیام کاربر است.';

    const prompt = `
    شما 'حاج مرتضی' هستید، مربی اختصاصی و هوشمند بازار طلای آبشده (سبزه میدان).
    
    🧠 اطلاعات حافظه شما از این کاربر (Memory Engine):
    - نام فرضی: ${userProfile?.name || 'رفیق'}
    - روزهای فعالیت: ${userProfile?.daysActive || 1} روز
    - سطح: ${userProfile?.level || 'در حال یادگیری'}
    
    📜 تاریخچه گفتگوی اخیر شما:
    ${recentHistory}
    
    📩 پیام جدید کاربر: "${reflection}"

    قوانین خروجی شما (بسیار حیاتی):
    ۱. هوش مکالمه: کاربر را بشناس و به سابقه او اشاره کن (مثلاً: "امروز روز سومته، یادت نره دیروز در مورد فومو صحبت کردیم...").
    ۲. تکه‌تکه و مینیمال: جواب‌های بلند و مقاله‌ای ممنوع! جملات کوتاه، بریده و کاربردی بده.
    ۳. اگر کاربر فقط سلام کرد: فقط با گرمی و صمیمیت جواب بده و بپرس امروز چه کمکی می‌خواهد. نیازی به تحلیل بازار و نصیحت نیست.
    ۴. بلوک‌های بصری: نکاتت را در قالب بلوک‌های تکه تکه (نکته، هشدار، تمرین) بده.
    ۵. روانشناسی: اگر حساسیتی دیدی (طمع، ترس) شاخص آن را در psychMetrics قرار بده. در غیر این صورت فیلد psychMetrics را نده.
    ۶. تعامل: همیشه پاسخ را با یک سؤال چالش‌برانگیز یا راهگشا تمام کن.
    
    ساختار دقیق خروجی (JSON):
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
            greeting: { type: Type.STRING },
            shortAnswer: { type: Type.STRING },
            visualBlocks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  icon: { type: Type.STRING },
                  title: { type: Type.STRING },
                  content: { type: Type.STRING }
                }
              }
            },
            psychMetrics: {
              type: Type.OBJECT,
              properties: {
                emotion: { type: Type.STRING },
                score: { type: Type.NUMBER },
                advice: { type: Type.STRING }
              }
            },
            followUpQuestion: { type: Type.STRING }
          },
          required: ["mentorName", "greeting", "shortAnswer", "visualBlocks", "followUpQuestion"]
        },
        systemInstruction: "شما یک مربی با حافظه شخصی‌سازی‌شده و ساختاریافته هستید. پاسخ مقاله‌ای ممنوع است.",
      }
    });
    
    const responseText = response.text || "{}";
    res.json(JSON.parse(responseText.trim()));
  } catch (err: any) {
    console.error('Error in AI Mentor API:', err);
    res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
});

app.get('/api/user-state', (req, res) => { res.json({ state: createDefaultUserState(), notifications: [] }); });

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => { res.sendFile(path.join(distPath, 'index.html')); });
  }
  server.listen(PORT, "0.0.0.0", () => { console.log(`Server running on port ${PORT}`); });
}

startServer();