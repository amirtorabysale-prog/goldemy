import rateLimit from 'express-rate-limit';

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'تعداد درخواست‌های شما زیاد است. لطفاً کمی صبر کنید.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const otpLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 3,
  message: { error: 'تعداد دفعات درخواست کد تایید زیاد است. 5 دقیقه صبر کنید.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const otpVerifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'تعداد تلاش‌ها زیاد است. لطفاً کمی صبر کنید.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'تعداد درخواست‌های هوش مصنوعی زیاد است. کمی صبر کنید.' },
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
  message: { error: 'تعداد دفعات ساختن تمرین آزاد زیاد است. چند دقیقه صبر کن.' },
  standardHeaders: true,
  legacyHeaders: false,
});