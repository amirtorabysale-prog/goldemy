/**
 * Goldemy — Unified Server (DNA Engine Enabled)
 * بک‌اند و سرو فایل‌های فرانت‌اند در یک سرور.
 */

import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { PrismaClient } from '@prisma/client'; // 👈 اضافه شدن دیتابیس

// imports
import { MarketEngine } from './services/marketEngine.js';
import { TICK_INTERVAL_MS } from './types.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import aiRoutes from './routes/ai.js';
import userRoutes from './routes/user.js';
import { createMarketRoutes } from './routes/market.js';

// ============ Setup ============
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const app = express();
const prisma = new PrismaClient(); // 👈 روشن شدن موتور دیتابیس

// 🚀 خط طلایی برای رفع خطای Railway
app.set('trust proxy', 1);

const server = http.createServer(app);

// ============ Security ============
app.use(cors({ origin: (origin, callback) => callback(null, true), credentials: true }));
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json());
app.use(cookieParser());
app.use(generalLimiter);

// ============ Market Engine ============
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

const marketInterval = setInterval(() => {
  const result = marketEngine.tick();
  
  const payload = JSON.stringify({ type: 'TICK', data: { tick: result.tick, orderBook: result.orderBook } });
  wss.clients.forEach(client => { if (client.readyState === 1) client.send(payload); });

  if (result.candleUpdate) {
    const candlePayload = JSON.stringify({ type: 'CANDLE_UPDATE', data: result.candleUpdate });
    wss.clients.forEach(client => { if (client.readyState === 1) client.send(candlePayload); });
  }
}, TICK_INTERVAL_MS);

// ============ WebSocket (Trade DNA Engine) ============
wss.on('connection', async (ws) => {
  try {
    // پیدا کردن یا ساخت یک کاربر دیفالت (برای اتصال دمو به دیتابیس واقعی)
    let user = await prisma.user.findFirst();
    if (!user) {
      user = await prisma.user.create({ data: { phone: '09123456789', isVerified: true } });
    }

    // ساخت شناسنامه DNA اگر کاربر نداشت
    let dna = await prisma.userTradingDNA.findUnique({ where: { userId: user.id } });
    if (!dna) {
      dna = await prisma.userTradingDNA.create({ data: { userId: user.id } });
    }

    // 📡 تابع ارسال وضعیت زنده کاربر (پوزیشن‌ها و تاریخچه)
    const sendUserUpdate = async () => {
      const openPositions = await prisma.trade.findMany({ where: { userId: user.id, status: 'open' } });
      const closedTrades = await prisma.trade.findMany({ where: { userId: user.id, status: 'closed' }, orderBy: { closedAt: 'desc' }, take: 50 });

      const currentPrice = marketEngine.currentTick.price;
      
      const mappedPositions = openPositions.map(p => ({
        id: p.id, type: p.type, amount: p.goldAmount, entryPrice: p.entryPrice,
        pnl: p.type === 'BUY' ? (currentPrice - p.entryPrice) * p.goldAmount : (p.entryPrice - currentPrice) * p.goldAmount
      }));

      const mappedHistory = closedTrades.map(t => ({
        id: t.id, type: t.type, amount: t.goldAmount, entryPrice: t.entryPrice, exitPrice: t.exitPrice,
        pnl: t.pnl, timestamp: t.closedAt.getTime()
      }));

      // تاریخچه PnL برای نمودار (از قدیم به جدید)
      let pnlAccumulated = 0;
      const chartData = [...mappedHistory].reverse().map(t => {
        pnlAccumulated += t.pnl;
        return { time: new Date(t.timestamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: pnlAccumulated };
      });

      ws.send(JSON.stringify({
        type: 'USER_UPDATE',
        data: {
          rialBalance: 250000000, // فعلاً ثابت تا اتصال کیف پول
          goldBalance: 125.5,
          positions: mappedPositions,
          completedTrades: mappedHistory,
          pnl: mappedHistory.reduce((s, t) => s + t.pnl, 0),
          pnlHistory: chartData.length > 0 ? chartData : [{ time: new Date().toLocaleTimeString('fa-IR'), pnl: 0 }]
        }
      }));
    };

    // ارسال دیتای اولیه در لحظه ورود
    const snapshot = marketEngine.getSnapshot();
    ws.send(JSON.stringify({
      type: 'INIT',
      data: { tick: snapshot.tick, orderBook: snapshot.orderBook, candles: snapshot.candles, user: { rialBalance: 0, goldBalance: 0, positions: [], completedTrades: [], pnlHistory: [] } }
    }));
    await sendUserUpdate();

    // 📡 گوش دادن به پیام‌های فرانت‌اند (خرید، فروش، تسویه)
    ws.on('message', async (message) => {
      try {
        const parsed = JSON.parse(message);
        const currentPrice = marketEngine.currentTick.price;

        // 🟢 ثبت معامله جدید
        if (parsed.type === 'PLACE_ORDER') {
          const { type, amount } = parsed.data;
          await prisma.trade.create({
            data: { userId: user.id, type, goldAmount: amount, entryPrice: currentPrice }
          });
          ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: `معامله ${type === 'BUY' ? 'خرید' : 'فروش'} با موفقیت ثبت شد.`, type: 'success' }}));
          await sendUserUpdate();

        // 🔴 تسویه و کشف DNA
        } else if (parsed.type === 'CLOSE_POSITION') {
          const { id } = parsed.data;
          const position = await prisma.trade.findUnique({ where: { id } });
          
          if (position && position.status === 'open') {
            const pnl = position.type === 'BUY' ? (currentPrice - position.entryPrice) * position.goldAmount : (position.entryPrice - currentPrice) * position.goldAmount;

            // 🧠 تشخیص FOMO: اگر در سقف قیمتی خریده باشد
            const isFomo = (position.type === 'BUY' && position.entryPrice >= marketEngine.currentTick.high24h * 0.995);

            // 🧠 تشخیص انتقام‌جویی: اگر فاصله معامله قبلی که با ضرر بسته شده کمتر از 5 دقیقه باشد
            const lastTrade = await prisma.trade.findFirst({ where: { userId: user.id, status: 'closed' }, orderBy: { closedAt: 'desc' } });
            let isRevenge = false;
            if (lastTrade && lastTrade.pnl < 0) {
              const timeSinceLastClose = Date.now() - new Date(lastTrade.closedAt).getTime();
              if (timeSinceLastClose < 5 * 60000) isRevenge = true; // کمتر از 5 دقیقه
            }

            // ذخیره تسویه در دیتابیس
            await prisma.trade.update({
              where: { id },
              data: { status: 'closed', exitPrice: currentPrice, pnl, closedAt: new Date() }
            });

            // آپدیت کردنِ دی‌ان‌ای (Win Rate و سایر آمارها)
            const allClosed = await prisma.trade.findMany({ where: { userId: user.id, status: 'closed' } });
            const wins = allClosed.filter(t => t.pnl > 0).length;
            const newWinRate = Math.round((wins / allClosed.length) * 100);
            const totalPnl = allClosed.reduce((sum, t) => sum + (t.pnl || 0), 0);

            await prisma.userTradingDNA.update({
              where: { userId: user.id },
              data: {
                totalTrades: allClosed.length,
                winRate: newWinRate,
                totalPnl: totalPnl,
                fomoTrades: { increment: isFomo ? 1 : 0 },
                revengeTrades: { increment: isRevenge ? 1 : 0 }
              }
            });

            ws.send(JSON.stringify({ type: 'NOTIFICATION', data: { message: `معامله تسویه شد. سود/زیان: ${pnl.toLocaleString('fa-IR')} ت`, type: pnl >= 0 ? 'success' : 'error' }}));
            await sendUserUpdate();
          }

        // 🔄 ریست کردن حساب
        } else if (parsed.type === 'RESET_ACCOUNT') {
          await prisma.trade.deleteMany({ where: { userId: user.id } });
          await prisma.userTradingDNA.update({
            where: { userId: user.id },
            data: { totalTrades: 0, winRate: 0, fomoTrades: 0, revengeTrades: 0, totalPnl: 0 }
          });
          await sendUserUpdate();
        }
      } catch (err) {
        console.error('Action Error:', err);
      }
    });

    ws.on('close', () => {});
  } catch (err) {
    console.error('WS Connection Error:', err);
  }
});

// ============ Routes ============
app.use('/api', createMarketRoutes({ marketEngine }));
app.use('/api/auth', authRoutes);
app.use('/api', aiRoutes);
app.use('/api/user', userRoutes);

app.get('/api/health', (req, res) => { res.json({ status: 'ok', time: new Date().toISOString() }); });

// ============ Serve Frontend (Production) ============
const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => { res.sendFile(path.join(distPath, 'index.html')); });

// ============ Error Handler ============
app.use(errorHandler);

// ============ Start Server ============
server.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║    Goldemy Server & DNA Engine ON    ║
  ║    Port: ${PORT}                        ║
  ╚══════════════════════════════════════╝
  `);
});

process.on('SIGTERM', () => { clearInterval(marketInterval); server.close(() => process.exit(0)); });
process.on('SIGINT', () => { clearInterval(marketInterval); server.close(() => process.exit(0)); });