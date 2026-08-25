/**
 * Goldemy — سنجه‌های زنده‌ی خودِ پردازه
 *
 * چرا لازم شد: در تست بار می‌دیدیم پاسخ‌ها از ۱ ثانیه به ۲۰ ثانیه می‌روند، ولی
 * از بیرون هیچ راهی نبود بفهمیم علت کدام است — حلقه‌ی رویدادِ Node بلاک شده؟
 * استخرِ اتصالِ دیتابیس پر شده؟ حافظه؟ یا اصلاً گلوگاه بیرون از سرور است؟
 * هر جوابی بدون این اعداد حدس بود.
 *
 * تأخیرِ حلقه‌ی رویداد (event loop lag) گویاترین عدد است: یک تایمر هر ۵۰۰
 * میلی‌ثانیه ست می‌شود و اختلافِ زمانِ واقعیِ اجرا با زمانِ انتظار، دقیقاً یعنی
 * «چقدر Node مشغولِ کارِ دیگری بود و نمی‌توانست به کسی جواب بدهد».
 */

const SAMPLE_MS = 500;
const WINDOW = 120; // یک دقیقه تاریخچه

let lags = [];
let timer = null;

export function startRuntimeHealth() {
  if (timer) return;
  let expected = Date.now() + SAMPLE_MS;

  timer = setInterval(() => {
    const now = Date.now();
    const lag = Math.max(0, now - expected);
    expected = now + SAMPLE_MS;

    lags.push(lag);
    if (lags.length > WINDOW) lags = lags.slice(-WINDOW);
  }, SAMPLE_MS);

  timer.unref?.();
}

export function stopRuntimeHealth() {
  if (timer) clearInterval(timer);
  timer = null;
}

const percentile = (sorted, p) =>
  sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] : 0;

export function runtimeSnapshot({ wsClients = null, openPositions = null } = {}) {
  const sorted = [...lags].sort((a, b) => a - b);
  const memory = process.memoryUsage();

  return {
    // «تأخیر حلقه‌ی رویداد» بر حسب میلی‌ثانیه، در یک دقیقه‌ی گذشته.
    // زیر ۵۰ یعنی سالم؛ بالای ۱٬۰۰۰ یعنی سرور عملاً برای همان مدت پاسخ‌گو نبوده.
    eventLoopLagMs: { p50: percentile(sorted, 50), p95: percentile(sorted, 95), max: sorted[sorted.length - 1] ?? 0 },
    wsClients,
    openPositions,
    rssMb: Math.round(memory.rss / 1024 / 1024),
    heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
    uptimeSec: Math.round(process.uptime()),
  };
}
