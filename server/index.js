/**
 * Goldemy — Unified Server
 * 
 * بک‌اند و سرو فایل‌های فرانت‌اند در یک سرور.
 * در پروداکشن: فایل‌های بیلد شده (dist/) رو سرو می‌کنه.
 */

import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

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

// 🚀 خط طلایی برای رفع خطای Railway و express-rate-limit
app.set('trust proxy', 1);

const server = http.createServer(app);

// ============ Security ============

app.use(cors({
  origin: (origin, callback) => {
    callback(null, true); // موقتاً همه مجاز
  },
  credentials: true,
}));

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(express.json());
app.use(cookieParser());
app.use(generalLimiter);

// ============ WebSocket ============

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const url = request.url || '';
  const pathname = url.split('?')[0];

  if (pathname === '/ws' || pathname === '/ws/' || pathname.endsWith('/ws')) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

// ============ Market Engine ============

const marketEngine = new MarketEngine();

const marketInterval = setInterval(() => {
  const result = marketEngine.tick();

  const payload = JSON.stringify({ type: 'TICK', data: { tick: result.tick, orderBook: result.orderBook } });
  wss.clients.forEach(client => {
    if (client.readyState === 1) client.send(payload);
  });

  if (result.candleUpdate) {
    const candlePayload = JSON.stringify({ type: 'CANDLE_UPDATE', data: result.candleUpdate });
    wss.clients.forEach(client => {
      if (client.readyState === 1) client.send(candlePayload);
    });
  }
}, TICK_INTERVAL_MS);

// ============ WebSocket Connection Handler ============

wss.on('connection', (ws) => {
  const snapshot = marketEngine.getSnapshot();
  const initState = {
    rialBalance: 250036500,
    goldBalance: 125.50,
    positions: [],
    orders: [],
    pnl: 0,
    completedTrades: [
      { id: 'demo_t1', type: 'BUY', amount: 2.0, entryPrice: 4240000, exitPrice: 4245000, pnl: 10000, timestamp: Date.now() - 18000000 },
    ],
    pnlHistory: [{ time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }), pnl: 0 }],
  };

  ws.send(JSON.stringify({
    type: 'INIT',
    data: { tick: snapshot.tick, orderBook: snapshot.orderBook, candles: snapshot.candles, user: initState },
  }));

  ws.on('close', () => {});
});

// ============ Routes ============

app.use('/api', createMarketRoutes({ marketEngine }));
app.use('/api/auth', authRoutes);
app.use('/api', aiRoutes);
app.use('/api/user', userRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ============ Serve Frontend (Production) ============

const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// ============ Error Handler ============

app.use(errorHandler);

// ============ Start Server ============

server.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║       Goldemy Unified Server         ║
  ║       Port: ${PORT}                     ║
  ║       Env: ${process.env.NODE_ENV || 'development'}                 ║
  ╚══════════════════════════════════════╝
  `);
});

// Graceful Shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM — shutting down...');
  clearInterval(marketInterval);
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('SIGINT — shutting down...');
  clearInterval(marketInterval);
  server.close(() => process.exit(0));
});