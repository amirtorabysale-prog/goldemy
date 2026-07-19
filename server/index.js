/**
 * Goldemy — Enterprise Backend Server
 * Architecture: Prisma DB + WebSocket + Real AI + Bulletproof Hydration
 */

import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

import { MarketEngine } from './services/marketEngine.js';
import { TICK_INTERVAL_MS } from './types.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import aiRoutes from './routes/ai.js';
import userRoutes from './routes/user.js';
import { createMarketRoutes } from './routes/market.js';

// 🛑 قفل امنیتی JWT در فایل اصلی
if (!process.env.JWT_SECRET) {
  console.error("🔥 CRITICAL FATAL ERROR: JWT_SECRET is missing in environment variables!");
  process.exit(1);
}
const JWT_SECRET = process.env.JWT_SECRET;
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

const app = express();
const prisma = new PrismaClient();

app.set('trust proxy', 1);
const server = http.createServer(app);

// 🛡️ قفل امنیتی CORS (Tier 1 Fix) - فقط دامنه‌های مجاز اجازه دسترسی دارند
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : ['http://localhost:5173', 'https://goldemy.org', 'https://www.goldemy.org', 'https://goldemy.up.railway.app'];

app.use(cors({ 
  origin: (origin, callback) => {
    // اجازه به درخواست‌های بدون origin (مثل ابزارهای سرور یا موبایل) یا دامنه‌های تایید شده
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('دسترسی توسط CORS مسدود شد.'));
    }
  }, 
  credentials: true 
}));

app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json());
app.use(cookieParser());
app.use(generalLimiter);

const marketEngine = new MarketEngine();
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const pathname = (request.url || '').split('?')[0];
  if (pathname === '/ws' || pathname === '/ws/' || pathname.endsWith('/ws')) {
    wss.handleUpgrade(request, socket, head, (ws) => wss.emit('connection', ws, request));
  } else {
    socket.destroy();
  }
});

// ── موتور لود کردنِ دیتای واقعی کاربر از دیتابیس ──
const hydrateUserState = async (userId, currentPrice) => {
  const trades = await prisma.trade.findMany({ where: { userId } });
  let dna = await prisma.userTradingDNA.findUnique({ where: { userId } });
  
  if (!dna) dna = await prisma.userTradingDNA.create({ data: { userId } });

  let rialBalance = 250000000; 
  let goldBalance = 0;         
  let openPositions = [];
  let closedTrades = [];
  let totalPnl = 0;

  trades.forEach(t => {
    if (t.status === 'open') {
      if (t.type === 'BUY') {
        rialBalance -= (t.goldAmount * t.entryPrice);
        goldBalance += t.goldAmount;
        const pnl = (currentPrice - t.entryPrice) * t.goldAmount;
        openPositions.push({ id: t.id, type: t.type, amount: t.goldAmount, entryPrice: t.entryPrice, pnl });
      } else {
        rialBalance += (t.goldAmount * t.entryPrice);
        goldBalance -= t.goldAmount;
        const pnl = (t.entryPrice - currentPrice) * t.goldAmount;
        openPositions.push({ id: t.id, type: t.type, amount: t.goldAmount, entryPrice: t.entryPrice, pnl });
      }
    } else {
      closedTrades.push({ id: t.id, type: t.type, amount: t.goldAmount, entryPrice: t.entryPrice, exitPrice: t.exitPrice, pnl: t.pnl, timestamp: t.closedAt.getTime() });
      totalPnl += t.pnl;
      rialBalance += t.pnl; 
    }
  });

  closedTrades.sort((a, b) => b.timestamp - a.timestamp);
  const recentClosed = closedTrades.slice(0, 50);

  let pnlAccumulated = 0;
  const chartData = [...recentClosed].reverse().map(t => {
    pnlAccumulated += t.pnl;
    return { time: new Date(t.timestamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: pnlAccumulated };
  });

  return {
    rialBalance,
    goldBalance,
    positions: openPositions,
    completedTrades: recentClosed,
    pnl: totalPnl,
    pnlHistory: chartData.length > 0 ? chartData : [{ time: new Date().toLocaleTimeString('fa-IR'), pnl: 0 }],
    tradingDNA: dna
  };
};

const marketInterval = setInterval(() => {
  const result = marketEngine.tick();
  const payload = JSON.stringify({ type: 'TICK', data: { tick: result.tick, orderBook: result.orderBook } });
  
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(payload);
      if (client.userState && client.userState.positions.length > 0) {
        let changed = false;
        client.userState.positions.forEach(p => {
          const newPnl = p.type === 'BUY' ? (result.tick.price - p.entryPrice) * p.amount : (p.entryPrice - result.tick.price) * p.amount;
          if (newPnl !== p.pnl) { p.pnl = newPnl; changed = true; }
        });
        if (changed) client.send(JSON.stringify({ type: 'USER_UPDATE', data: client.userState }));
      }
    }
  });

  if (result.candleUpdate) {
    const candlePayload = JSON.stringify({ type: 'CANDLE_UPDATE', data: result.candleUpdate });
    wss.clients.forEach(client => { if (client.readyState === 1) client.send(candlePayload); });
  }
}, TICK_INTERVAL_MS);

// ── وب‌سوکت با احراز هویت واقعی ──
wss.on('connection', async (ws, request) => {
  try {
    const snapshot = marketEngine.getSnapshot();
    
    // ارسال فوری یک دیتای پایه به فرانت‌اند
    const fastInitState = { rialBalance: 250000000, goldBalance: 0, positions: [], completedTrades: [], pnlHistory: [], pnl: 0 };
    ws.send(JSON.stringify({
      type: 'INIT',
      data: { tick: snapshot.tick, orderBook: snapshot.orderBook, candles: snapshot.candles, user: fastInitState }
    }));

    let userId = null;
    try {
      const url = new URL(request.url || '', `http://${request.headers.host || 'localhost'}`);
      const token = url.searchParams.get('token');
      if (!token) throw new Error('Token missing');
      
      const decoded = jwt.verify(token, JWT_SECRET);
      userId = decoded.userId || decoded.id; 
    } catch (e) { 
      // 🛡️ قفل امنیتی WebSocket (Tier 1 Fix) - قطع اتصال در صورت نبود یا خرابی توکن
      ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'توکن نامعتبر است. لطفا دوباره وارد شوید.', type: 'error' } }));
      return ws.close(4001, 'Unauthorized'); 
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return ws.close(4001, 'User not found');
    }

    // جایگزین کردن دیتای واقعی به جای دیتای Fast INIT
    ws.userState = await hydrateUserState(user.id, marketEngine.currentTick.price);
    ws.send(JSON.stringify({ type: 'USER_UPDATE', data: ws.userState }));

    ws.on('message', async (message) => {
      try {
        const parsed = JSON.parse(message);
        const currentPrice = marketEngine.currentTick.price;

        if (parsed.type === 'PLACE_ORDER') {
          // 🛡️ قفل امنیتی Input Validation (Tier 1 Fix) - جلوگیری از SQL Injection و مقادیر منفی/نامعتبر
          const orderAmount = Number(parsed.data.amount);
          const orderPrice = Math.round(Number(parsed.data.price));
          const type = parsed.data.type;
          
          if (!['BUY', 'SELL'].includes(type) || isNaN(orderAmount) || orderAmount <= 0 || isNaN(orderPrice) || orderPrice <= 0) {
            return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'دیتای سفارش نامعتبر است!', type: 'error' }}));
          }

          if (orderAmount > 50000) { // محدودیت حداکثر حجم معامله برای جلوگیری از خطای سرریز اعداد
            return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'حجم سفارش بیش از سقف مجاز است!', type: 'error' }}));
          }
          
          if (type === 'BUY' && (orderAmount * orderPrice) > ws.userState.rialBalance) {
             return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'موجودی ریالی شما کافی نیست!', type: 'error' }}));
          }
          if (type === 'SELL' && orderAmount > ws.userState.goldBalance) {
             return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'موجودی طلای شما کافی نیست!', type: 'error' }}));
          }

          await prisma.trade.create({
            data: { userId: user.id, type, goldAmount: orderAmount, entryPrice: orderPrice } 
          });
          
          ws.userState = await hydrateUserState(user.id, currentPrice);
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: ws.userState }));
          ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: `سفارش ${type === 'BUY' ? 'خرید' : 'فروش'} با موفقیت ثبت شد.`, type: 'success' }}));

        } else if (parsed.type === 'CLOSE_POSITION') {
          const { id } = parsed.data;
          
          // 🛡️ اعتبار سنجی ID برای جلوگیری از تزریق دیتابیس
          if (!id || typeof id !== 'string') {
            return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'آیدی معامله نامعتبر است.', type: 'error' }}));
          }

          const position = await prisma.trade.findUnique({ where: { id } });
          
          if (position && position.status === 'open' && position.userId === user.id) { // اطمینان از اینکه معامله مال خود کاربر است
            const pnl = position.type === 'BUY' ? (currentPrice - position.entryPrice) * position.goldAmount : (position.entryPrice - currentPrice) * position.goldAmount;
            const isFomo = (position.type === 'BUY' && position.entryPrice >= marketEngine.currentTick.high24h * 0.995);
            
            const lastTrade = await prisma.trade.findFirst({ where: { userId: user.id, status: 'closed' }, orderBy: { closedAt: 'desc' } });
            let isRevenge = false;
            if (lastTrade && lastTrade.pnl < 0) {
              if ((Date.now() - new Date(lastTrade.closedAt).getTime()) < 5 * 60000) isRevenge = true;
            }

            await prisma.trade.update({
              where: { id },
              data: { status: 'closed', exitPrice: currentPrice, pnl, closedAt: new Date() }
            });

            const allClosed = await prisma.trade.findMany({ where: { userId: user.id, status: 'closed' } });
            const wins = allClosed.filter(t => t.pnl > 0).length;
            await prisma.userTradingDNA.update({
              where: { userId: user.id },
              data: {
                totalTrades: allClosed.length,
                winRate: Math.round((wins / allClosed.length) * 100),
                totalPnl: allClosed.reduce((sum, t) => sum + (t.pnl || 0), 0),
                fomoTrades: { increment: isFomo ? 1 : 0 },
                revengeTrades: { increment: isRevenge ? 1 : 0 }
              }
            });

            ws.userState = await hydrateUserState(user.id, currentPrice);
            ws.send(JSON.stringify({ type: 'USER_UPDATE', data: ws.userState }));
            ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: `معامله تسویه شد. سود/زیان: ${Math.round(pnl).toLocaleString('fa-IR')} ت`, type: pnl >= 0 ? 'success' : 'error' }}));
          }

        } else if (parsed.type === 'RESET_ACCOUNT') {
          await prisma.trade.deleteMany({ where: { userId: user.id } });
          await prisma.userTradingDNA.update({
            where: { userId: user.id },
            data: { totalTrades: 0, winRate: 0, fomoTrades: 0, revengeTrades: 0, totalPnl: 0 }
          });
          ws.userState = await hydrateUserState(user.id, currentPrice);
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: ws.userState }));
          ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'حساب با موفقیت ریست شد.', type: 'info' }}));
        }
      } catch (err) {
        console.error('WS Action Error:', err);
      }
    });

  } catch (err) {
    console.error('WS Connection Error:', err);
  }
});

// 🚀 مسیرهای API
app.use('/api', createMarketRoutes({ marketEngine }));
app.use('/api/auth', authRoutes);
app.use('/api', aiRoutes); 
app.use('/api/user', userRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));

app.use(errorHandler);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Goldemy Enterprise Backend running on port ${PORT}\n`);
});

process.on('SIGTERM', () => { clearInterval(marketInterval); server.close(() => process.exit(0)); });
process.on('SIGINT', () => { clearInterval(marketInterval); server.close(() => process.exit(0)); });