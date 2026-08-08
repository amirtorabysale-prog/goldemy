/**
 * Goldemy — Enterprise Backend Server
 * Architecture: Prisma DB + WebSocket + Real AI + Hardened Price Oracle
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

import prisma from './config/db.js';
import { MarketEngine } from './services/marketEngine.js';
import { PriceService } from './services/priceService.js';
import { fetchUpstreamPrices } from './services/upstreamPrices.js';

import { TICK_INTERVAL_MS } from './types.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import aiRoutes from './routes/ai.js';
import userRoutes from './routes/user.js';
import { createMarketRoutes } from './routes/market.js';

// ══════════════════════════════════════════════
// 🛡️ Logging
// ══════════════════════════════════════════════
const Logger = {
  info: (msg, meta = '') => console.log(`[INFO] ${new Date().toISOString()} - ${msg}`, meta),
  error: (msg, err) => console.error(`[ERROR] ${new Date().toISOString()} - ${msg}`, err?.message || err),
  warn: (msg, meta = '') => console.warn(`[WARN] ${new Date().toISOString()} - ${msg}`, meta),
};

if (!process.env.JWT_SECRET) {
  Logger.error('🔥 CRITICAL FATAL ERROR: JWT_SECRET is missing in environment variables!');
  process.exit(1);
}
const JWT_SECRET = process.env.JWT_SECRET;
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// ══════════════════════════════════════════════
// ⚙️ Constants
// ══════════════════════════════════════════════
const INITIAL_RIAL_BALANCE = 250_000_000;
const MAX_ORDER_AMOUNT = 50_000;
const WS_RATE_LIMIT = 5;                     // پیام بر ثانیه در هر اتصال
const WS_MAX_PAYLOAD_BYTES = 16 * 1024;
const WS_AUTH_TIMEOUT_MS = 15_000;
const WS_HEARTBEAT_MS = 30_000;
const UPSTREAM_REFRESH_MS = 15_000;
const RECENT_CLOSED_TRADES = 50;

class OrderError extends Error {}

const app = express();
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
  credentials: true,
}));

// ══════════════════════════════════════════════
// 🛡️ Content Security Policy
// فقط میزبان‌هایی که برنامه واقعاً به آن‌ها وصل می‌شود مجاز هستند.
// نکته: 'unsafe-inline' برای script فعلاً لازم است چون index.html اسکریپت‌های
// درون‌خطی گوگل آنالیتیکس و Clarity دارد. برداشتن آن نیازمند انتقال آن‌ها به
// فایل جداگانه یا استفاده از nonce است.
// ══════════════════════════════════════════════
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com', 'https://www.clarity.ms', 'https://*.clarity.ms'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      fontSrc: ["'self'", 'data:'],
      workerSrc: ["'self'", 'blob:'],
      connectSrc: [
        "'self'", 'ws:', 'wss:',
        'https://api.nobitex.ir', 'https://api1.tabdeal.org', 'https://api.allorigins.win',
        'https://scanner.tradingview.com',
        'https://www.google-analytics.com', 'https://*.google-analytics.com',
        'https://*.clarity.ms', 'https://c.bing.com',
      ],
      frameSrc: ['https://s.tradingview.com', 'https://www.tradingview.com'],
      upgradeInsecureRequests: IS_PRODUCTION ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(generalLimiter);

const marketEngine = new MarketEngine();
const wss = new WebSocketServer({ noServer: true, maxPayload: WS_MAX_PAYLOAD_BYTES });

server.on('upgrade', (request, socket, head) => {
  const pathname = (request.url || '').split('?')[0];
  if (pathname === '/ws' || pathname === '/ws/' || pathname.endsWith('/ws')) {
    wss.handleUpgrade(request, socket, head, (ws) => wss.emit('connection', ws, request));
  } else {
    socket.destroy();
  }
});

const safeSend = (ws, payload) => {
  if (ws.readyState !== 1) return;
  try {
    ws.send(typeof payload === 'string' ? payload : JSON.stringify(payload));
  } catch (err) {
    Logger.warn('WS send failed', err?.message);
  }
};

const notify = (ws, message, type = 'info') => safeSend(ws, { type: 'NOTIFICATION', data: { message, type } });

// ══════════════════════════════════════════════
// 💰 محاسبه‌ی موجودی — تنها منبع حقیقت، مستقیماً از دیتابیس
// این تابع هم با `prisma` و هم با یک تراکنش (`tx`) کار می‌کند.
// ══════════════════════════════════════════════
const unrealizedPnl = (trade, currentPrice) =>
  trade.type === 'BUY'
    ? (currentPrice - trade.entryPrice) * trade.goldAmount
    : (trade.entryPrice - currentPrice) * trade.goldAmount;

async function computePortfolio(client, userId, currentPrice) {
  const [openTrades, closedAgg] = await Promise.all([
    client.trade.findMany({ where: { userId, status: 'open' } }),
    client.trade.aggregate({ where: { userId, status: 'closed' }, _sum: { pnl: true } }),
  ]);

  const totalClosedPnl = closedAgg._sum.pnl || 0;
  let rialBalance = INITIAL_RIAL_BALANCE + totalClosedPnl;
  let goldBalance = 0;
  const positions = [];

  for (const trade of openTrades) {
    const notional = trade.goldAmount * trade.entryPrice;
    if (trade.type === 'BUY') {
      rialBalance -= notional;
      goldBalance += trade.goldAmount;
    } else {
      rialBalance += notional;
      goldBalance -= trade.goldAmount;
    }
    positions.push({
      id: trade.id, type: trade.type, amount: trade.goldAmount,
      entryPrice: trade.entryPrice, pnl: unrealizedPnl(trade, currentPrice),
    });
  }

  return { rialBalance, goldBalance, positions, totalClosedPnl };
}

/** 🔒 قفل ردیف کاربر — جلوگیری از رقابت هم‌زمان (double-spend) بین چند اتصال */
const lockUserRow = (tx, userId) => tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;

async function hydrateUserState(userId, currentPrice) {
  let dna = await prisma.userTradingDNA.findUnique({ where: { userId } });
  if (!dna) dna = await prisma.userTradingDNA.create({ data: { userId } });

  const [portfolio, recentClosedRaw] = await Promise.all([
    computePortfolio(prisma, userId, currentPrice),
    prisma.trade.findMany({
      where: { userId, status: 'closed' },
      orderBy: { closedAt: 'desc' },
      take: RECENT_CLOSED_TRADES,
    }),
  ]);

  const completedTrades = recentClosedRaw.map((t) => ({
    id: t.id, type: t.type, amount: t.goldAmount, entryPrice: t.entryPrice,
    exitPrice: t.exitPrice, pnl: t.pnl ?? 0,
    timestamp: t.closedAt ? t.closedAt.getTime() : t.createdAt.getTime(),
  }));

  let pnlAccumulated = 0;
  const chartData = [...completedTrades].reverse().map((t) => {
    pnlAccumulated += t.pnl;
    return {
      time: new Date(t.timestamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      pnl: pnlAccumulated,
    };
  });

  return {
    rialBalance: portfolio.rialBalance,
    goldBalance: portfolio.goldBalance,
    positions: portfolio.positions,
    completedTrades,
    pnl: portfolio.totalClosedPnl,
    pnlHistory: chartData.length > 0 ? chartData : [{ time: new Date().toLocaleTimeString('fa-IR'), pnl: 0 }],
    tradingDNA: dna,
  };
}

// ══════════════════════════════════════════════
// 🚀 REAL TIME PRICE ENGINE
// ══════════════════════════════════════════════
const OPTIMIZED_TICK_INTERVAL = Math.max(TICK_INTERVAL_MS || 1000, 1000);

/** قیمت مورد اعتماد را در تیک موتور بازار تزریق می‌کند. */
const applyOraclePrices = () => {
  const prices = PriceService.getLiveTick();
  const tick = marketEngine.currentTick;
  if (!tick) return prices;

  tick.price = prices.maznePrice;
  tick.maznePrice = prices.maznePrice;
  tick.globalGoldSpot = prices.globalGoldSpot;
  tick.usdIrtPrice = prices.usdIrtPrice;
  // کف/سقف و درصد تغییر در MarketEngine.tick() نگهداری می‌شوند تا منطق در یک جا بماند.

  return prices;
};

// واکشی قیمت از منبع مورد اعتماد سرور (مستقل از کلاینت‌ها)
const refreshUpstreamPrices = async () => {
  try {
    const prices = await fetchUpstreamPrices();
    if (prices.globalGoldSpot === null && prices.usdIrtPrice === null) {
      Logger.warn('⚠️ Upstream price sources unreachable — falling back to client consensus.');
      return;
    }
    PriceService.setUpstream(prices);
  } catch (err) {
    Logger.error('Upstream price refresh failed', err);
  }
};

refreshUpstreamPrices();
const upstreamInterval = setInterval(refreshUpstreamPrices, UPSTREAM_REFRESH_MS);

const marketInterval = setInterval(() => {
  PriceService.reconcile();
  applyOraclePrices();

  const result = marketEngine.tick();
  const payload = JSON.stringify({ type: 'TICK', data: { tick: result.tick, orderBook: result.orderBook } });

  wss.clients.forEach((client) => {
    if (client.readyState !== 1) return;
    safeSend(client, payload);

    if (client.isAuthenticated && client.userState?.positions?.length > 0) {
      let changed = false;
      client.userState.positions.forEach((p) => {
        const newPnl = unrealizedPnl(p, result.tick.price);
        if (newPnl !== p.pnl) { p.pnl = newPnl; changed = true; }
      });
      if (changed) safeSend(client, { type: 'USER_UPDATE', data: client.userState });
    }
  });

  if (result.candleUpdate) {
    const candlePayload = JSON.stringify({ type: 'CANDLE_UPDATE', data: result.candleUpdate });
    wss.clients.forEach((client) => safeSend(client, candlePayload));
  }
}, OPTIMIZED_TICK_INTERVAL);

// اتصال‌های نیمه‌باز را پاک می‌کند تا حافظه و لیست گزارش‌دهنده‌ها نشت نکند
const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((client) => {
    if (client.isAlive === false) return client.terminate();
    client.isAlive = false;
    try { client.ping(); } catch { /* در حال بسته شدن */ }
  });
}, WS_HEARTBEAT_MS);

// ══════════════════════════════════════════════
// 🔌 WebSocket
// احراز هویت با پیام AUTH پس از اتصال انجام می‌شود — توکن دیگر در URL نیست.
// ══════════════════════════════════════════════
let connectionCounter = 0;

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.isAuthenticated = false;
  ws.userId = null;
  ws.reporterId = `ws_${++connectionCounter}_${Date.now()}`;
  ws.messageCount = 0;
  ws.lastMessageTime = Date.now();

  ws.on('pong', () => { ws.isAlive = true; });

  applyOraclePrices();
  const snapshot = marketEngine.getSnapshot();
  safeSend(ws, {
    type: 'INIT',
    data: {
      tick: snapshot.tick,
      orderBook: snapshot.orderBook,
      candles: snapshot.candles,
      user: { rialBalance: INITIAL_RIAL_BALANCE, goldBalance: 0, positions: [], completedTrades: [], pnlHistory: [], pnl: 0 },
    },
  });

  const authTimer = setTimeout(() => {
    if (!ws.isAuthenticated) {
      notify(ws, 'احراز هویت انجام نشد. لطفاً دوباره وارد شوید.', 'error');
      ws.close(4001, 'Unauthorized');
    }
  }, WS_AUTH_TIMEOUT_MS);

  ws.on('close', () => {
    clearTimeout(authTimer);
    PriceService.dropReporter(ws.reporterId);
  });

  ws.on('error', (err) => Logger.warn('WS socket error', err?.message));

  ws.on('message', async (message) => {
    try {
      const now = Date.now();
      if (now - ws.lastMessageTime > 1000) {
        ws.messageCount = 0;
        ws.lastMessageTime = now;
      }
      ws.messageCount++;
      if (ws.messageCount > WS_RATE_LIMIT) {
        return notify(ws, 'درخواست‌های شما بیش از حد مجاز است. لطفا کمی صبر کنید.', 'warning');
      }

      let parsed;
      try {
        parsed = JSON.parse(message);
      } catch {
        return notify(ws, 'قالب پیام نامعتبر است.', 'error');
      }

      // ── احراز هویت ──
      if (parsed.type === 'AUTH') {
        if (ws.isAuthenticated) return;

        let decoded;
        try {
          decoded = jwt.verify(String(parsed.data?.token || ''), JWT_SECRET);
        } catch {
          notify(ws, 'توکن نامعتبر است. لطفا دوباره وارد شوید.', 'error');
          return ws.close(4001, 'Unauthorized');
        }

        const userId = decoded.userId || decoded.id;
        const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true } }) : null;
        if (!user) {
          notify(ws, 'کاربر یافت نشد. لطفا دوباره وارد شوید.', 'error');
          return ws.close(4001, 'Unauthorized');
        }

        clearTimeout(authTimer);
        ws.isAuthenticated = true;
        ws.userId = user.id;
        ws.userState = await hydrateUserState(user.id, marketEngine.currentTick.price);
        return safeSend(ws, { type: 'USER_UPDATE', data: ws.userState });
      }

      // 🛡️ هر دستور دیگری فقط پس از احراز هویت پذیرفته می‌شود
      if (!ws.isAuthenticated) return;

      const userId = ws.userId;
      const currentPrice = marketEngine.currentTick.price;

      // ── گزارش قیمت از کلاینت (غیرقابل‌اعتماد؛ فقط ورودی اجماع) ──
      if (parsed.type === 'REPORT_PRICES') {
        PriceService.ingestClientReport(ws.reporterId, parsed.data || {});
        return;
      }

      // ── ثبت سفارش ──
      if (parsed.type === 'PLACE_ORDER') {
        const orderAmount = Number(parsed.data?.amount);
        const orderPrice = Math.round(Number(parsed.data?.price));
        const type = parsed.data?.type;

        if (!['BUY', 'SELL'].includes(type) || !Number.isFinite(orderAmount) || orderAmount <= 0 || !Number.isFinite(orderPrice) || orderPrice <= 0) {
          return notify(ws, 'دیتای سفارش نامعتبر است!', 'error');
        }
        if (orderAmount > MAX_ORDER_AMOUNT) {
          return notify(ws, 'حجم سفارش بیش از سقف مجاز است!', 'error');
        }

        try {
          // ✅ چک موجودی داخل تراکنش و روی داده‌ی دیتابیس انجام می‌شود، نه روی کش اتصال
          await prisma.$transaction(async (tx) => {
            await lockUserRow(tx, userId);
            const { rialBalance, goldBalance } = await computePortfolio(tx, userId, currentPrice);

            if (type === 'BUY' && orderAmount * orderPrice > rialBalance) {
              throw new OrderError('موجودی ریالی شما کافی نیست!');
            }
            if (type === 'SELL' && orderAmount > goldBalance) {
              throw new OrderError('موجودی طلای شما کافی نیست!');
            }

            await tx.trade.create({ data: { userId, type, goldAmount: orderAmount, entryPrice: orderPrice } });
          });
        } catch (err) {
          if (err instanceof OrderError) return notify(ws, err.message, 'error');
          throw err;
        }

        ws.userState = await hydrateUserState(userId, currentPrice);
        safeSend(ws, { type: 'USER_UPDATE', data: ws.userState });
        return notify(ws, `سفارش ${type === 'BUY' ? 'خرید' : 'فروش'} ثبت شد.`, 'success');
      }

      // ── تسویه‌ی پوزیشن ──
      if (parsed.type === 'CLOSE_POSITION') {
        const id = parsed.data?.id;
        if (!id || typeof id !== 'string') {
          return notify(ws, 'آیدی معامله نامعتبر است.', 'error');
        }

        const position = await prisma.trade.findFirst({ where: { id, userId, status: 'open' } });
        if (!position) return notify(ws, 'معامله‌ی بازی با این مشخصات یافت نشد.', 'error');

        // ⚠️ pnl در دیتابیس Int است — بدون گرد کردن، تسویه‌ی حجم‌های اعشاری خطا می‌داد
        const pnl = Math.round(unrealizedPnl(position, currentPrice));
        const isFomo = position.type === 'BUY' && position.entryPrice >= marketEngine.currentTick.high24h * 0.995;

        const lastTrade = await prisma.trade.findFirst({
          where: { userId, status: 'closed' },
          orderBy: { closedAt: 'desc' },
        });
        const isRevenge = Boolean(
          lastTrade && lastTrade.pnl < 0 && lastTrade.closedAt &&
          Date.now() - new Date(lastTrade.closedAt).getTime() < 5 * 60000
        );

        try {
          await prisma.$transaction(async (tx) => {
            await lockUserRow(tx, userId);

            // ✅ شرط status:'open' داخل خودِ update — تسویه‌ی دوباره غیرممکن می‌شود
            const updated = await tx.trade.updateMany({
              where: { id, userId, status: 'open' },
              data: { status: 'closed', exitPrice: currentPrice, pnl, closedAt: new Date() },
            });
            if (updated.count !== 1) throw new OrderError('این معامله پیش‌تر تسویه شده است.');

            const [totalClosedCount, winningTradesCount, totalPnlAgg] = await Promise.all([
              tx.trade.count({ where: { userId, status: 'closed' } }),
              tx.trade.count({ where: { userId, status: 'closed', pnl: { gt: 0 } } }),
              tx.trade.aggregate({ where: { userId, status: 'closed' }, _sum: { pnl: true } }),
            ]);

            const dnaData = {
              totalTrades: totalClosedCount,
              winRate: totalClosedCount > 0 ? Math.round((winningTradesCount / totalClosedCount) * 100) : 0,
              totalPnl: totalPnlAgg._sum.pnl || 0,
            };

            await tx.userTradingDNA.upsert({
              where: { userId },
              create: { userId, ...dnaData, fomoTrades: isFomo ? 1 : 0, revengeTrades: isRevenge ? 1 : 0 },
              update: {
                ...dnaData,
                fomoTrades: { increment: isFomo ? 1 : 0 },
                revengeTrades: { increment: isRevenge ? 1 : 0 },
              },
            });
          });
        } catch (err) {
          if (err instanceof OrderError) return notify(ws, err.message, 'error');
          throw err;
        }

        ws.userState = await hydrateUserState(userId, currentPrice);
        safeSend(ws, { type: 'USER_UPDATE', data: ws.userState });
        return notify(ws, `تسویه شد. سود/زیان: ${pnl.toLocaleString('fa-IR')} ت`, pnl >= 0 ? 'success' : 'error');
      }

      // ── ریست حساب ──
      if (parsed.type === 'RESET_ACCOUNT') {
        await prisma.$transaction(async (tx) => {
          await lockUserRow(tx, userId);
          await tx.trade.deleteMany({ where: { userId } });
          await tx.userTradingDNA.upsert({
            where: { userId },
            create: { userId },
            update: { totalTrades: 0, winRate: 0, fomoTrades: 0, revengeTrades: 0, totalPnl: 0 },
          });
        });

        ws.userState = await hydrateUserState(userId, currentPrice);
        safeSend(ws, { type: 'USER_UPDATE', data: ws.userState });
        return notify(ws, 'حساب با موفقیت ریست شد.', 'info');
      }
    } catch (err) {
      Logger.error('WS Action Error:', err);
      notify(ws, 'خطای داخلی سرور در پردازش درخواست.', 'error');
    }
  });
});

// ══════════════════════════════════════════════
// 🚀 API Routes
// ══════════════════════════════════════════════
// oracle در پاسخ می‌آید تا بتوان تأیید کرد منبع مورد اعتماد سرور در دسترس است.
// اگر source برابر 'upstream' نبود، یعنی سرور به APIهای قیمت نمی‌رسد و
// سیستم روی اجماع کلاینت‌ها (حالت پشتیبان) کار می‌کند.
app.get('/api/health', (req, res) => res.json({ status: 'ok', oracle: PriceService.getDiagnostics() }));
app.use('/api', createMarketRoutes({ marketEngine }));
app.use('/api/auth', authRoutes);
app.use('/api', aiRoutes);
app.use('/api/user', userRoutes);

// ✅ بدون این، مسیرهای ناشناخته‌ی /api به catch-all پایین می‌رسیدند و
// به‌جای ۴۰۴ صفحه‌ی HTML برمی‌گرداندند (که در فرانت‌اند خطای parse می‌داد).
app.use('/api', (req, res) => res.status(404).json({ success: false, error: 'مسیر API یافت نشد.' }));

const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));

app.use(errorHandler);

server.listen(PORT, '0.0.0.0', () => {
  Logger.info(`🚀 Goldemy Enterprise Backend running on port ${PORT}`);
});

// ══════════════════════════════════════════════
// 🛡️ Graceful Shutdown
// ══════════════════════════════════════════════
let isShuttingDown = false;

const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  Logger.warn(`🛑 سیگنال ${signal} دریافت شد. در حال آماده‌سازی برای خاموشی...`);

  clearInterval(marketInterval);
  clearInterval(upstreamInterval);
  clearInterval(heartbeatInterval);

  const forceExit = setTimeout(() => {
    Logger.error('⚠️ هشدار: فرآیند توقف طولانی شد. توقف اجباری سیستم!');
    process.exit(1);
  }, 10000);
  forceExit.unref();

  server.close(async () => {
    Logger.info('✅ سرور HTTP متوقف شد.');
    try {
      await prisma.$disconnect();
      Logger.info('✅ ارتباط با دیتابیس (Prisma) در امنیت کامل قطع شد.');
    } catch (error) {
      Logger.error('❌ خطا در هنگام قطع ارتباط با دیتابیس:', error);
    }
    process.exit(0);
  });
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('uncaughtException', (error) => {
  Logger.error('💥 خطای پیش‌بینی نشده (Uncaught Exception):', error);
  gracefulShutdown('uncaughtException');
});

// ⚠️ یک promise رد شده نباید کل سرور را خاموش کند (رفتار قبلی، باعث قطعی سرویس می‌شد).
process.on('unhandledRejection', (reason) => {
  Logger.error('💥 پرامیسِ هندل‌نشده (Unhandled Rejection)', reason);
});
