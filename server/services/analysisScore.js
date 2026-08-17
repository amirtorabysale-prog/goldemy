/**
 * Goldemy — سنجش تحلیلِ کاربر در میدان تصمیم
 *
 * کاربر روی چارت خط روند و سطح می‌کشد. این فایل جواب می‌دهد به دو سؤال:
 *
 * ۱. **تحلیلت واقعاً تحلیل بود؟** خطی که هیچ کف و سقفی را وصل نمی‌کند، خط روند
 *    نیست؛ یک خط دلبخواهی است.
 * ۲. **به تحلیل خودت پایبند ماندی؟** این مهم‌ترین سؤال است. آدم‌ها معمولاً درست
 *    تحلیل می‌کنند و بعد خلافش معامله می‌کنند.
 *
 * ⚠️ چرا اینجا «کلید جواب» نداریم: در تمرین رسم (exerciseScore.js) ادمین نقاط
 * کلیدی را مشخص می‌کند، چون هدف *یاد دادنِ رسم* است. اینجا هدف فرق دارد —
 * سناریو یک بازه‌ی واقعی بازار است و ده خط روندِ قابل دفاع دارد. پس به‌جای
 * مقایسه با یک جواب، نقاط چرخش *خودکار از روی کندل‌ها* پیدا می‌شوند و سنجیده
 * می‌شود که خط کاربر آن‌ها را محترم شمرده یا نه.
 */

import { priceOnLine, percentAway } from './exerciseScore.js';

/** چند کندل دو طرف، برای اینکه یک نقطه «چرخش» حساب شود. */
export const SWING_LOOKBACK = 3;

/** فاصله‌ی مجازِ خط از نقطه‌ی چرخش، درصدی. */
export const TOUCH_TOLERANCE = 0.5;

/** حداقل نقاط چرخشی که یک خط باید لمس کند تا «خط روند» باشد، نه خط دلبخواهی. */
export const MIN_TOUCHES = 2;

export const FLAGS = {
  NO_ANALYSIS: 'no-analysis',
  ARBITRARY_LINE: 'arbitrary-line',
  TRADED_AGAINST_LINE: 'traded-against-line',
  DREW_AFTER_TRADING: 'drew-after-trading',
  STOP_IGNORES_LINE: 'stop-ignores-line',
  ALIGNED: 'aligned',
};

const FLAG_TEXT = {
  [FLAGS.NO_ANALYSIS]: 'بدون اینکه چیزی روی چارت بکشی وارد معامله شدی. تصمیمی که تحلیلی پشتش نباشد، حدس است.',
  [FLAGS.ARBITRARY_LINE]: 'خط، سطح یا ناحیه‌ای که کشیدی هیچ نقطه‌ی چرخشی واقعی را لمس نمی‌کند. تحلیل باید کف‌ها، سقف‌ها یا سطوح واقعی بازار را بگیرد، نه اینکه از جایی که دوست داریم رد شود.',
  [FLAGS.TRADED_AGAINST_LINE]: 'خلاف جهتی که خودت با تحلیلت (خط روند، کانال یا سطح) مشخص کرده بودی معامله کردی. یا تحلیلت را باور نداشتی، یا وسط کار تغییرش دادی.',
  [FLAGS.DREW_AFTER_TRADING]: 'اول وارد شدی و بعد تحلیل کردی. این ترتیب یعنی تحلیل داشت تصمیمِ گرفته‌شده را توجیه می‌کرد، نه اینکه به آن شکل بدهد.',
  [FLAGS.STOP_IGNORES_LINE]: 'حد ضررت سمتی از تحلیلت (خط روند، کانال، سطح یا ناحیه) است که با آن نمی‌خواند. طبیعی‌ترین جای حد ضرر آن‌طرفِ همان تحلیل است.',
  [FLAGS.ALIGNED]: 'تحلیلت را پیش از ورود کشیدی و در همان جهت معامله کردی — همان چیزی که باید.',
};

export const analysisFlagText = (flag) => FLAG_TEXT[flag] ?? flag;

// ══════════════════════════════════════════════
// پیدا کردن نقاط چرخش
// ══════════════════════════════════════════════

/**
 * نقاط چرخش نمودار.
 *
 * یک کف چرخش است اگر از همه‌ی کندل‌های چند تا این‌طرف و آن‌طرفش پایین‌تر باشد.
 *
 * ⚠️ کندل‌های ابتدا و انتها کنار گذاشته می‌شوند: نقطه‌ای که فقط یک طرفش دیده
 * شده «چرخش» نیست، چون هنوز معلوم نیست بازار از آن برگشته یا نه.
 */
export function detectSwings(candles, lookback = SWING_LOOKBACK) {
  const lows = [];
  const highs = [];
  const list = Array.isArray(candles) ? candles : [];

  for (let i = lookback; i < list.length - lookback; i++) {
    const c = list[i];
    if (!c) continue;

    let isLow = true;
    let isHigh = true;
    for (let j = i - lookback; j <= i + lookback; j++) {
      if (j === i) continue;
      const other = list[j];
      if (!other) continue;
      if (other.low <= c.low) isLow = false;
      if (other.high >= c.high) isHigh = false;
    }
    if (isLow) lows.push(i);
    if (isHigh) highs.push(i);
  }

  return { lows, highs };
}

// ══════════════════════════════════════════════
// کیفیت خط
// ══════════════════════════════════════════════

/** جهت خط از روی شیبش. */
export const lineDirection = (line) => (line.b.price > line.a.price ? 'up' : 'down');

/**
 * از تعداد لمس‌ها به نمره — پله‌ای و نه خطی: تفاوت بین «هیچ» و «دو نقطه» یک
 * جهش است، نه یک قدم. با دو نقطه خط/سطح تازه *وجود* پیدا می‌کند؛ نقطه‌ی سوم
 * اعتبارش می‌دهد. همه‌ی ابزارهای این فایل (خط، سطح، ناحیه، کانال) از همین یک
 * قاعده استفاده می‌کنند تا «چند لمس یعنی چند نمره» برای کاربر همه‌جا یکسان باشد.
 */
function scoreFromTouchCount(count) {
  return count >= 4 ? 100 : count === 3 ? 90 : count === 2 ? 70 : 0;
}

/** نقاط چرخشِ یک جهتِ مشخص (کف یا سقف) که در فاصله‌ی مجاز از خط می‌نشینند. */
function touchesForDirection(line, candles, dir, tolerance) {
  const { lows, highs } = detectSwings(candles);
  const swings = dir === 'up' ? lows : highs;
  return swings.filter((i) => {
    const c = candles[i];
    if (!c) return false;
    return percentAway(line, i, dir === 'up' ? c.low : c.high) <= tolerance;
  });
}

/**
 * خط کاربر چند نقطه‌ی چرخش را لمس کرده.
 *
 * خط صعودی با کف‌ها سنجیده می‌شود و نزولی با سقف‌ها — همان قاعده‌ای که در درس
 * خط روند نوشته شده.
 */
export function lineQuality(line, candles, tolerance = TOUCH_TOLERANCE) {
  const dir = lineDirection(line);
  const touched = touchesForDirection(line, candles, dir, tolerance);
  return { score: scoreFromTouchCount(touched.length), touches: touched, direction: dir, arbitrary: touched.length < MIN_TOUCHES };
}

/**
 * کیفیتِ یک سطحِ افقی (حمایت/مقاومت).
 *
 * ⚠️ برخلاف خط روند، سطح شیب ندارد تا از رویش بفهمیم کدام نوع چرخش (کف یا
 * سقف) را باید بسنجیم — یک سطحِ واقعی می‌تواند هم از پایین حمایت باشد هم از
 * بالا مقاومت (قیمت بین‌شان جابه‌جا می‌شود). پس هر دو نوع چرخش را می‌شماریم.
 */
export function levelQuality(price, candles, tolerance = TOUCH_TOLERANCE) {
  const { lows, highs } = detectSwings(candles);
  const near = (index, side) => {
    const c = candles[index];
    if (!c || !(price > 0)) return false;
    const value = side === 'low' ? c.low : c.high;
    return (Math.abs(value - price) / price) * 100 <= tolerance;
  };
  const touched = [
    ...lows.filter((i) => near(i, 'low')).map((index) => ({ index, side: 'low' })),
    ...highs.filter((i) => near(i, 'high')).map((index) => ({ index, side: 'high' })),
  ];
  return { score: scoreFromTouchCount(touched.length), touches: touched, arbitrary: touched.length < MIN_TOUCHES };
}

/**
 * کیفیتِ یک ناحیه‌ی عرضه/تقاضا (ابزار مستطیل).
 * همان منطقِ levelQuality، فقط به‌جای یک قیمتِ دقیق، یک بازه‌ی [کف، سقف] پذیرفته
 * می‌شود — چرخشی که *داخل* ناحیه یا در فاصله‌ی مجاز از لبه‌اش بنشیند لمس حساب می‌شود.
 */
export function zoneQuality(minPrice, maxPrice, candles, tolerance = TOUCH_TOLERANCE) {
  const lo = Math.min(minPrice, maxPrice);
  const hi = Math.max(minPrice, maxPrice);
  const { lows, highs } = detectSwings(candles);
  const inZone = (value) => {
    if (!(hi > 0)) return false;
    const margin = hi * (tolerance / 100);
    return value >= lo - margin && value <= hi + margin;
  };
  const touched = [
    ...lows.filter((i) => candles[i] && inZone(candles[i].low)).map((index) => ({ index, side: 'low' })),
    ...highs.filter((i) => candles[i] && inZone(candles[i].high)).map((index) => ({ index, side: 'high' })),
  ];
  return { score: scoreFromTouchCount(touched.length), touches: touched, arbitrary: touched.length < MIN_TOUCHES };
}

/**
 * کیفیتِ یک کانال موازی: دو مرز، هرکدام باید نوعِ مخالفِ دیگری را بگیرد — مرزِ
 * پایه (کف‌ها یا سقف‌ها بسته به شیب) و مرزِ موازی (طرفِ مقابل). امتیاز از میانگینِ
 * دو مرز است، نه جمعشان — کانالی که فقط یک مرزش معتبر است نباید مثل کانالی با
 * هر دو مرزِ معتبر نمره بگیرد.
 */
export function channelQuality(line, offset, candles, tolerance = TOUCH_TOLERANCE) {
  const dir = lineDirection(line);
  const baseTouches = touchesForDirection(line, candles, dir, tolerance);

  const parallelDir = dir === 'up' ? 'down' : 'up';
  const parallelLine = {
    a: { index: line.a.index, price: line.a.price + offset },
    b: { index: line.b.index, price: line.b.price + offset },
  };
  const parallelTouches = touchesForDirection(parallelLine, candles, parallelDir, tolerance);

  const score = Math.round((scoreFromTouchCount(baseTouches.length) + scoreFromTouchCount(parallelTouches.length)) / 2);
  return {
    score,
    touches: [...baseTouches, ...parallelTouches],
    direction: dir,
    arbitrary: baseTouches.length < MIN_TOUCHES && parallelTouches.length < MIN_TOUCHES,
  };
}

// ══════════════════════════════════════════════
// هم‌راستایی تصمیم با تحلیل
// ══════════════════════════════════════════════

/**
 * آیا معامله با خطی که کاربر کشیده می‌خواند.
 *
 * ⚠️ فقط خط‌هایی که *پیش از* ورود کشیده شده‌اند حساب می‌شوند. خطی که بعد از
 * ورود کشیده شده نمی‌تواند مبنای آن ورود بوده باشد — و اتفاقاً همان الگویی است
 * که باید گرفته شود، نه اینکه به نفع کاربر حساب شود.
 */
/**
 * جهتِ ضمنیِ یک آیتمِ تحلیل، در لحظه‌ی ورود.
 *
 * خط روند و کانال شیب دارند، پس جهتشان مستقل از معامله است. سطح و ناحیه شیب
 * ندارند — نقششان (حمایت یا مقاومت) فقط از رابطه‌ی *قیمتِ ورود* با آن‌ها معلوم
 * می‌شود: اگر ورود بالای سطح بوده، کاربر دارد آن را حمایت می‌بیند (خرید هم‌جهت
 * است)؛ اگر پایین‌تر بوده، مقاومت می‌بیند (فروش هم‌جهت است) — همان قراردادِ
 * up/down خط روند.
 */
function directionOf(item, trade) {
  if (item.kind === 'trendline' || item.kind === 'channel') return lineDirection(item.line);
  const level = item.kind === 'level' ? item.price : (item.min + item.max) / 2;
  if (!(trade.entryPrice > 0) || !(level > 0)) return null;
  return trade.entryPrice >= level ? 'up' : 'down';
}

/** قیمتِ مرجعِ یک آیتمِ تحلیل در یک لحظه‌ی مشخص — برای سنجشِ سمتِ حد ضرر. */
function referenceAt(item, index, dir) {
  if (item.kind === 'trendline' || item.kind === 'channel') return priceOnLine(item.line, index);
  if (item.kind === 'level') return item.price;
  if (item.kind === 'zone') return dir === 'up' ? item.min : item.max;
  return null;
}

export function alignmentOf(drawings, trades) {
  const flags = [];
  const analyzable = drawings.filter((d) => ['trendline', 'channel', 'level', 'zone'].includes(d.kind));

  if (trades.length === 0) {
    return { score: null, flags, details: [] };   // بدون معامله، هم‌راستایی معنا ندارد
  }

  if (drawings.length === 0) {
    return { score: 40, flags: [FLAGS.NO_ANALYSIS], details: [] };
  }

  const details = [];
  let agree = 0;
  let checked = 0;

  for (const trade of trades) {
    const before = analyzable.filter((d) => d.atCursor <= trade.openCursor);

    if (before.length === 0) {
      if (analyzable.length > 0) flags.push(FLAGS.DREW_AFTER_TRADING);
      details.push({ tradeId: trade.id, verdict: 'no-line-before' });
      continue;
    }

    // نزدیک‌ترین آیتمِ تحلیل که پیش از ورود کشیده شده — همانی که احتمالاً مبنای تصمیم بوده
    const item = before[before.length - 1];
    const dir = directionOf(item, trade);
    if (dir === null) {
      details.push({ tradeId: trade.id, verdict: 'no-line-before' });
      continue;
    }
    const matches = (dir === 'up' && trade.type === 'buy') || (dir === 'down' && trade.type === 'sell');

    checked += 1;
    if (matches) agree += 1;
    else flags.push(FLAGS.TRADED_AGAINST_LINE);

    // حد ضرر باید آن‌طرفِ تحلیل باشد: در خرید روی خط/سطحِ صعودی، زیر آن.
    if (trade.stopLoss != null && matches) {
      const on = referenceAt(item, trade.openCursor, dir);
      if (on !== null) {
        const sane = dir === 'up' ? trade.stopLoss < on * 1.001 : trade.stopLoss > on * 0.999;
        if (!sane) flags.push(FLAGS.STOP_IGNORES_LINE);
      }
    }

    details.push({ tradeId: trade.id, verdict: matches ? 'aligned' : 'against' });
  }

  const score = checked === 0 ? 30 : Math.round((agree / checked) * 100);
  if (score === 100 && flags.length === 0) flags.push(FLAGS.ALIGNED);

  return { score, flags: [...new Set(flags)], details };
}

// ══════════════════════════════════════════════
// نمره‌ی تحلیل
// ══════════════════════════════════════════════

/** وزن دو نیمه‌ی تحلیل: کیفیت خط، و پایبندی به آن. */
export const ANALYSIS_WEIGHTS = { quality: 0.4, alignment: 0.6 };

/**
 * نمره‌ی تحلیل و بازخوردش.
 *
 * ⚠️ پایبندی وزن بیشتری از کیفیت دارد. تحلیلِ فنیِ بی‌عیبی که بعد نادیده گرفته
 * می‌شود، از تحلیل متوسطی که واقعاً مبنای تصمیم بوده کم‌ارزش‌تر است.
 *
 * ⚠️ اگر کاربر اصلاً معامله نکرده باشد، فقط کیفیت تحلیل سنجیده می‌شود — چون
 * پایبندی به چیزی که اجرا نشده قابل سنجش نیست.
 *
 * 🐛 نسخه‌ی اول فقط خط روند را می‌سنجید و سطح/ناحیه/کانال هیچ نمره‌ای نمی‌گرفتند
 * — کاربری که با کانال یا سطح حمایت/مقاومت تحلیل می‌کرد، انگار اصلاً تحلیل
 * نکرده بود. حالا هر چهار ابزار قابل سنجش‌اند.
 */
export function scoreAnalysis({ drawings = [], trades = [], candles = [] }) {
  const trendlines = drawings.filter((d) => d.kind === 'trendline' && d.line);
  const levels = drawings.filter((d) => d.kind === 'level' && Number.isFinite(d.price));
  const zones = drawings.filter((d) => d.kind === 'zone' && Number.isFinite(d.min) && Number.isFinite(d.max));
  const channels = drawings.filter((d) => d.kind === 'channel' && d.line && Number.isFinite(d.offset));

  const trendQualities = trendlines.map((d) => lineQuality(d.line, candles));
  const levelQualities = levels.map((d) => levelQuality(d.price, candles));
  const zoneQualities = zones.map((d) => zoneQuality(d.min, d.max, candles));
  const channelQualities = channels.map((d) => channelQuality(d.line, d.offset, candles));

  // «quality» عمداً فقط مالِ خط روند می‌ماند، برای سازگاری با هر جایی که قبلاً
  // دقیقاً همین معنا را از آن خوانده. نمره‌ی نهایی اما از بهترینِ *همه‌ی*
  // ابزارهای قابل‌سنجش می‌آید — همان چیزی که analysisQuality نشان می‌دهد.
  const quality = trendQualities.length === 0 ? null : Math.max(...trendQualities.map((q) => q.score));

  const allQualities = [...trendQualities, ...levelQualities, ...zoneQualities, ...channelQualities];
  // بهترین ابزار ملاک است، نه میانگین: کسی که چند تحلیل امتحان کرده نباید
  // به‌خاطر تحلیل‌های کنارگذاشته جریمه شود.
  const analysisQuality = allQualities.length === 0 ? null : Math.max(...allQualities.map((q) => q.score));

  const analyzable = [...trendlines, ...levels, ...zones, ...channels];
  const alignment = alignmentOf(analyzable, trades);

  const flags = [...alignment.flags];
  if (allQualities.length > 0 && allQualities.every((q) => q.arbitrary)) flags.push(FLAGS.ARBITRARY_LINE);

  let score;
  if (analysisQuality === null && alignment.score === null) score = null;   // نه تحلیلی، نه معامله‌ای
  else if (analysisQuality === null) score = alignment.score;
  else if (alignment.score === null) score = analysisQuality;
  else score = Math.round(analysisQuality * ANALYSIS_WEIGHTS.quality + alignment.score * ANALYSIS_WEIGHTS.alignment);

  return {
    score,
    quality,
    analysisQuality,
    alignment: alignment.score,
    flags: [...new Set(flags)],
    notes: [...new Set(flags)].map((f) => ({ flag: f, text: analysisFlagText(f) })),
    touchesByLine: trendQualities.map((q) => q.touches),
  };
}
