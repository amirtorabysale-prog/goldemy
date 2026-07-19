import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

// 🛑 قفل امنیتی شماره ۱: جلوگیری از روشن شدن سرور در صورت نبود کلید (قانون Fail-Secure)
if (!process.env.JWT_SECRET) {
  console.error("🔥 CRITICAL FATAL ERROR: JWT_SECRET is missing in environment variables!");
  process.exit(1); // خاموش کردن اجباری سرور برای جلوگیری از هک شدن
}

const JWT_SECRET = process.env.JWT_SECRET;

export function generateAccessToken(userId, phone) {
  return jwt.sign(
    { userId, phone, type: 'access' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function generateRefreshToken(userId) {
  return jwt.sign(
    { userId, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'توکن ارسال نشده. لطفاً دوباره وارد شوید.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { userId: decoded.userId, phone: decoded.phone };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'توکن منقضی شده. لطفاً دوباره وارد شوید.' });
    }
    return res.status(401).json({ error: 'توکن نامعتبر یا دستکاری شده است.' });
  }
}

export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { userId: decoded.userId, phone: decoded.phone };
  } catch {
    // invalid token — ignore
  }
  next();
}