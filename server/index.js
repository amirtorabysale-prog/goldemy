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
import { PriceService } from './services/priceService.js'; 

import { TICK_INTERVAL_MS } from './types.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import aiRoutes from './routes/ai.js';
import userRoutes from './routes/user.js';
import { createMarketRoutes } from './routes/market.js';

// ══════════════════════════════════════════════
// 🛡️ TIER 2: Error Logging System
// ══════════════════════════════════════════════
const Logger = {
  info: (msg, meta = '') => console.log(`[INFO] ${new Date().toISOString()} - ${msg}`, meta),
  error: (msg, err) => console.error(`[ERROR] ${new Date().toISOString()} - ${msg}`, err?.message || err),
  warn: (msg, meta = '') => console.warn(`[WARN] ${new Date().toISOString()} - ${msg}`, meta)
};

if (!process.env.JWT_SECRET) {
  Logger.error("🔥 CRITICAL FATAL ERROR: JWT_SECRET is missing in environment variables!");
  process.exit(1);
}
const JWT_SECRET = process.env.JWT_SECRET;
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

const app = express();
const prisma = new PrismaClient({ log: ['warn', 'error'] });

app.set('trust proxy', 1);
const server = http.createServer(app);

const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',') 
  : ['http://localhost:5173', 'https://goldemy.org', 'https://www.goldemy.org', 'https://goldemy.up.railway.app'];

app.use(cors({ 
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else callback(new Error('دسترسی توسط CORS مسدود شد.'));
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

// ══════════════════════════════════════════════
// ⚡ TIER 3: Pagination & DB Optimization
// ══════════════════════════════════════════════
const hydrateUserState = async (userId, currentPrice) => {
  let dna = await prisma.userTradingDNA.findUnique({ where: { userId } });
  if (!dna) dna = await prisma.userTradingDNA.create({ data: { userId } });

  const openTrades = await prisma.trade.findMany({ where: { userId, status: 'open' } });
  
  const recentClosedRaw = await prisma.trade.findMany({
    where: { userId, status: 'closed' },
    orderBy: { closedAt: 'desc' },
    take: 50
  });

  const closedAgg = await prisma.trade.aggregate({
    where: { userId, status: 'closed' },
    _sum: { pnl: true }
  });
  const totalClosedPnl = closedAgg._sum.pnl || 0;

  let rialBalance = 250000000 + totalClosedPnl; 
  let goldBalance = 0;         
  let openPositions = [];

  openTrades.forEach(t => {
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
  });

  const completedTrades = recentClosedRaw.map(t => ({
    id: t.id, type: t.type, amount: t.goldAmount, entryPrice: t.entryPrice, exitPrice: t.exitPrice, pnl: t.pnl, timestamp: t.closedAt.getTime()
  }));

  let pnlAccumulated = 0;
  const chartData = [...completedTrades].reverse().map(t => {
    pnlAccumulated += t.pnl;
    return { time: new Date(t.timestamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: pnlAccumulated };
  });

  return {
    rialBalance,
    goldBalance,
    positions: openPositions,
    completedTrades,
    pnl: totalClosedPnl,
    pnlHistory: chartData.length > 0 ? chartData : [{ time: new Date().toLocaleTimeString('fa-IR'), pnl: 0 }],
    tradingDNA: dna
  };
};

const userStateCache = new Map();

const getHydratedUserState = async (userId, currentPrice, forceRefresh = false) => {
  if (!forceRefresh && userStateCache.has(userId)) return userStateCache.get(userId);
  const state = await hydrateUserState(userId, currentPrice);
  userStateCache.set(userId, state);
  return state;
};

// ══════════════════════════════════════════════
// 🚀 TIER 4: REAL TIME PRICE ENGINE 
// ══════════════════════════════════════════════
// دریافت اولیه قیمت‌ها
PriceService.updatePrices();

// آپدیت دوره‌ای قیمت‌ها از منابع (با کنترل Rate Limit داخلی) هر ۵ ثانیه
setInterval(async () => {
  await PriceService.updatePrices();
}, 5000);

const OPTIMIZED_TICK_INTERVAL = Math.max(TICK_INTERVAL_MS || 1000, 1000); 

const marketInterval = setInterval(() => {
  // ۱. اول قیمت واقعی را می‌گیریم
  const realPrices = PriceService.getLiveTick();

  // ۲. 💉 تزریق حیاتی: قیمت واقعی باید قبل از تیک زدن موتور در آن قرار بگیرد
  if (marketEngine.currentTick) {
      marketEngine.currentTick.price = realPrices.maznePrice;
      marketEngine.currentTick.maznePrice = realPrices.maznePrice;
      marketEngine.currentTick.globalGoldSpot = realPrices.globalGoldSpot;
      marketEngine.currentTick.usdIrtPrice = realPrices.usdIrtPrice;
      
      if (!marketEngine.currentTick.high24h || realPrices.maznePrice > marketEngine.currentTick.high24h) {
          marketEngine.currentTick.high24h = realPrices.maznePrice;
      }
  }

  // ۳. حالا موتور با دیتاهای واقعی تیک می‌زند (اردر بوک روی قیمت واقعی ساخته می‌شود)
  const result = marketEngine.tick();

  const payload = JSON.stringify({ type: 'TICK', data: { tick: result.tick, orderBook: result.orderBook } });
  
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(payload);
      if (client.userState && client.userState.positions.length > 0) {
        let changed = false;
        client.userState.positions.forEach(p => {
          // محاسبه PnL با قیمت واقعی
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
}, OPTIMIZED_TICK_INTERVAL);

// ── وب‌سوکت ──
wss.on('connection', async (ws, request) => {
  try {
    const realPrices = PriceService.getLiveTick(); 

    // 💉 تزریق قیمت واقعی برای کلاینتی که تازه وصل شده قبل از گرفتن اسنپ‌شات
    if (marketEngine.currentTick) {
        marketEngine.currentTick.price = realPrices.maznePrice;
        marketEngine.currentTick.maznePrice = realPrices.maznePrice;
        marketEngine.currentTick.globalGoldSpot = realPrices.globalGoldSpot;
        marketEngine.currentTick.usdIrtPrice = realPrices.usdIrtPrice;
    }

    const snapshot = marketEngine.getSnapshot();
    const fastInitState = { rialBalance: 250000000, goldBalance: 0, positions: [], completedTrades: [], pnlHistory: [], pnl: 0 };
    ws.send(JSON.stringify({ type: 'INIT', data: { tick: snapshot.tick, orderBook: snapshot.orderBook, candles: snapshot.candles, user: fastInitState } }));

    let userId = null;
    try {
      const url = new URL(request.url || '', `http://${request.headers.host || 'localhost'}`);
      const token = url.searchParams.get('token');
      if (!token) throw new Error('Token missing');
      
      const decoded = jwt.verify(token, JWT_SECRET);
      userId = decoded.userId || decoded.id; 
    } catch (e) { 
      ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'توکن نامعتبر است. لطفا دوباره وارد شوید.', type: 'error' } }));
      return ws.close(4001, 'Unauthorized'); 
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return ws.close(4001, 'User not found');

    ws.userState = await getHydratedUserState(user.id, marketEngine.currentTick.price);
    ws.send(JSON.stringify({ type: 'USER_UPDATE', data: ws.userState }));

    ws.messageCount = 0;
    ws.lastMessageTime = Date.now();
    const WS_RATE_LIMIT = 5; 

    ws.on('message', async (message) => {
      try {
        const now = Date.now();
        if (now - ws.lastMessageTime > 1000) {
          ws.messageCount = 0;
          ws.lastMessageTime = now;
        }
        ws.messageCount++;

        if (ws.messageCount > WS_RATE_LIMIT) {
          return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'درخواست‌های شما بیش از حد مجاز است. لطفا کمی صبر کنید.', type: 'warning' } }));
        }

        const parsed = JSON.parse(message);
        const currentPrice = marketEngine.currentTick.price; // قیمت واقعی را می‌خواند

        // =========================================================
        // 🚀 سیستم Client-Relay: دریافت قیمت دلار از مرورگر کاربر
        // =========================================================
        if (parsed.type === 'REPORT_USD_PRICE') {
          const { usdIrtPrice } = parsed.data;
          if (usdIrtPrice && typeof usdIrtPrice === 'number') {
            PriceService.updateUsdPrice(usdIrtPrice);
          }
          return; // عملیات تمام شد، از بلاک خارج می‌شویم
        }
        // =========================================================

        if (parsed.type === 'PLACE_ORDER') {
          const orderAmount = Number(parsed.data.amount);
          const orderPrice = Math.round(Number(parsed.data.price));
          const type = parsed.data.type;
          
          if (!['BUY', 'SELL'].includes(type) || isNaN(orderAmount) || orderAmount <= 0 || isNaN(orderPrice) || orderPrice <= 0) {
            return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'دیتای سفارش نامعتبر است!', type: 'error' }}));
          }
          if (orderAmount > 50000) return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'حجم سفارش بیش از سقف مجاز است!', type: 'error' }}));
          if (type === 'BUY' && (orderAmount * orderPrice) > ws.userState.rialBalance) return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'موجودی ریالی شما کافی نیست!', type: 'error' }}));
          if (type === 'SELL' && orderAmount > ws.userState.goldBalance) return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'موجودی طلای شما کافی نیست!', type: 'error' }}));

          await prisma.trade.create({ data: { userId: user.id, type, goldAmount: orderAmount, entryPrice: orderPrice } });
          
          ws.userState = await getHydratedUserState(user.id, currentPrice, true);
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: ws.userState }));
          ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: `سفارش ${type === 'BUY' ? 'خرید' : 'فروش'} ثبت شد.`, type: 'success' }}));

        } else if (parsed.type === 'CLOSE_POSITION') {
          const { id } = parsed.data;
          if (!id || typeof id !== 'string') return ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'آیدی معامله نامعتبر است.', type: 'error' }}));

          const position = await prisma.trade.findUnique({ where: { id } });
          if (position && position.status === 'open' && position.userId === user.id) { 
            const pnl = position.type === 'BUY' ? (currentPrice - position.entryPrice) * position.goldAmount : (position.entryPrice - currentPrice) * position.goldAmount;
            const isFomo = (position.type === 'BUY' && position.entryPrice >= marketEngine.currentTick.high24h * 0.995);
            
            const lastTrade = await prisma.trade.findFirst({ where: { userId: user.id, status: 'closed' }, orderBy: { closedAt: 'desc' } });
            let isRevenge = false;
            if (lastTrade && lastTrade.pnl < 0) {
              if ((Date.now() - new Date(lastTrade.closedAt).getTime()) < 5 * 60000) isRevenge = true;
            }

            await prisma.$transaction(async (tx) => {
              await tx.trade.update({
                where: { id },
                data: { status: 'closed', exitPrice: currentPrice, pnl, closedAt: new Date() }
              });

              const totalClosedCount = await tx.trade.count({ where: { userId: user.id, status: 'closed' } });
              const winningTradesCount = await tx.trade.count({ where: { userId: user.id, status: 'closed', pnl: { gt: 0 } } });
              const totalPnlAgg = await tx.trade.aggregate({ where: { userId: user.id, status: 'closed' }, _sum: { pnl: true } });
              
              await tx.userTradingDNA.update({
                where: { userId: user.id },
                data: {
                  totalTrades: totalClosedCount,
                  winRate: totalClosedCount > 0 ? Math.round((winningTradesCount / totalClosedCount) * 100) : 0,
                  totalPnl: totalPnlAgg._sum.pnl || 0,
                  fomoTrades: { increment: isFomo ? 1 : 0 },
                  revengeTrades: { increment: isRevenge ? 1 : 0 }
                }
              });
            });

            ws.userState = await getHydratedUserState(user.id, currentPrice, true);
            ws.send(JSON.stringify({ type: 'USER_UPDATE', data: ws.userState }));
            ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: `تسویه شد. سود/زیان: ${Math.round(pnl).toLocaleString('fa-IR')} ت`, type: pnl >= 0 ? 'success' : 'error' }}));
          }

        } else if (parsed.type === 'RESET_ACCOUNT') {
          await prisma.$transaction([
            prisma.trade.deleteMany({ where: { userId: user.id } }),
            prisma.userTradingDNA.update({
              where: { userId: user.id },
              data: { totalTrades: 0, winRate: 0, fomoTrades: 0, revengeTrades: 0, totalPnl: 0 }
            })
          ]);
          ws.userState = await getHydratedUserState(user.id, currentPrice, true);
          ws.send(JSON.stringify({ type: 'USER_UPDATE', data: ws.userState }));
          ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: 'حساب با موفقیت ریست شد.', type: 'info' }}));
        }
      } catch (err) {
        Logger.error('WS Action Error:', err);
      }
    });

  } catch (err) {
    Logger.error('WS Connection Error:', err);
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
  Logger.info(`🚀 Goldemy Enterprise Backend running on port ${PORT}`);
});

// ══════════════════════════════════════════════
// 🛡️ TIER 2: Graceful Shutdown & Prisma Disconnect
// ══════════════════════════════════════════════
const gracefulShutdown = async (signal) => {
  Logger.warn(`🛑 سیگنال ${signal} دریافت شد. در حال آماده‌سازی برای خاموشی...`);
  try {
    clearInterval(marketInterval);
    
    server.close(async () => {
      Logger.info('✅ سرور HTTP متوقف شد.');
      await prisma.$disconnect();
      Logger.info('✅ ارتباط با دیتابیس (Prisma) در امنیت کامل قطع شد.');
      process.exit(0);
    });

    setTimeout(() => {
      Logger.error('⚠️ هشدار: فرآیند توقف طولانی شد. توقف اجباری سیستم!');
      process.exit(1);
    }, 10000);

  } catch (error) {
    Logger.error('❌ خطا در هنگام قطع ارتباط با دیتابیس:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('uncaughtException', async (error) => {
  Logger.error('💥 خطای پیش‌بینی نشده (Uncaught Exception):', error);
  await gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', async (reason, promise) => {
  Logger.error(`💥 پرامیسِ هندل‌نشده (Unhandled Rejection)`, reason);
  await gracefulShutdown('unhandledRejection');
});