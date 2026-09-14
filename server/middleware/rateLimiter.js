import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';

/**
 * آی‌پی به‌عنوان کلیدِ سقف.
 *
 * ⚠️ IPv6 با IPv4 فرق دارد: به هر مشترک معمولاً یک بلوکِ /64 داده می‌شود، یعنی
 * میلیاردها آدرس. اگر کلید، آدرسِ کامل باشد، همان یک نفر با عوض کردنِ آدرس در
 * هر درخواست سقف را کاملاً بی‌اثر می‌کند. پس تا مرزِ /64 کوتاه می‌شود.
 */
export function ipKey(req) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  if (!ip.includes(':')) return ip;
  const normalized = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  if (!normalized.includes(':')) return normalized;
  return normalized.split(':').slice(0, 4).join(':') + '::/64';
}

/**
 * 🐛 چرا کلیدِ سقف دیگر «فقط آی‌پی» نیست
 *
 * کاربر موبایلِ ایرانی پشتِ NAT اپراتور است: ده‌ها هزار مشترکِ همراه‌اول یا
 * ایرانسل از چند آی‌پیِ محدود بیرون می‌آیند. با کلیدِ آی‌پی، همه‌ی آن‌ها در یک
 * سطلِ مشترک می‌نشینند — یعنی ۱۵ تا ۲۰ کاربرِ همزمان کافی بود تا بقیه‌ی
 * مشترکانِ همان اپراتور پیامِ «تعداد درخواست‌ها زیاد است» بگیرند بدون اینکه
 * کاری کرده باشند. در تست بار، ۱۴۹ خطا از ۲۰۴ خطا دقیقاً همین بود.
 *
 * حالا هر کاربرِ واردشده سطلِ خودش را دارد و آی‌پی فقط برای ترافیکِ ناشناس
 * می‌ماند — که همان جایی است که واقعاً باید محدود شود.
 *
 * ⚠️ امضای توکن این‌جا هم بررسی می‌شود. اگر فقط payload خوانده می‌شد، هر کسی
 * می‌توانست با ساختنِ userId های الکی سقف را بی‌اثر کند.
 */
export function identityKey(req) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
      const userId = decoded.userId || decoded.id;
      if (userId) return `user:${userId}`;
    } catch { /* توکنِ نامعتبر = ناشناس، از آی‌پی حساب می‌شود */ }
  }
  return ipKey(req);
}

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  keyGenerator: identityKey,
  // پایشِ سلامت نباید به سقفِ کاربران بخورد؛ وگرنه دقیقاً وقتی سایت شلوغ است،
  // ابزارِ تشخیصِ ما هم ۴۲۹ می‌گیرد.
  skip: (req) => req.path === '/api/health',
  message: { error: 'تند رفتی. چند لحظه صبر کن و دوباره امتحان کن.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * سقفِ ورود روی *شماره‌ی موبایل* بسته می‌شود، نه آی‌پی — چون حمله‌ی واقعی روی
 * یک شماره است، و کاربرانِ بی‌گناهِ پشتِ همان NAT نباید قربانی شوند.
 * درخواستِ بدون شماره‌ی معتبر به آی‌پی برمی‌گردد تا این مسیر بی‌سقف نماند.
 */
const phoneKey = (req) => {
  const phone = String(req.body?.phone || '');
  return /^09\d{9}$/.test(phone) ? `phone:${phone}` : ipKey(req);
};

export const otpLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 3,
  keyGenerator: phoneKey,
  message: { error: 'کد تایید را زیاد درخواست کردی. 5 دقیقه صبر کن.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const otpVerifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: phoneKey,
  message: { error: 'تعداد تلاش‌هایت زیاد شد. یک دقیقه صبر کن.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  keyGenerator: identityKey,
  message: { error: 'از هوگو زیاد پرسیدی. کمی صبر کن.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * ساختن تمرین آزاد — هر بار حداقل یک تماس با یک سرویس بیرونی (Yahoo/Coinbase/
 * Binance) دارد. بدون سقف، کاربر می‌تواند با ساختن پیاپیِ بازه‌های تازه این
 * سرویس‌های رایگان را از دسترس بقیه‌ی کاربران خارج کند.
 */
export const practiceImportLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  keyGenerator: identityKey,
  message: { error: 'تعداد دفعات ساختن تمرین آزاد زیاد است. چند دقیقه صبر کن.' },
  standardHeaders: true,
  legacyHeaders: false,
});