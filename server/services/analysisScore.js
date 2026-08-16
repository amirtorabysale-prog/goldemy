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
  [FLAGS.ARBITRARY_LINE]: 'خطی که کشیدی هیچ دو نقطه‌ی چرخشی را به هم وصل نمی‌کند. خط روند باید کف‌ها یا سقف‌های واقعی را بگیرد، نه اینکه از جایی که دوست داریم رد شود.',
  [FLAGS.TRADED_AGAINST_LINE]: 'خلاف جهت خط روندی که خودت کشیدی معامله کردی. یا تحلیلت را باور نداشتی، یا وسط کار تغییرش دادی.',
  [FLAGS.DREW_AFTER_TRADING]: 'اول وارد شدی و بعد تحلیل کردی. این ترتیب یعنی تحلیل داشت تصمیمِ گرفته‌شده را توجیه می‌کرد، نه اینکه به آن شکل بدهد.',
  [FLAGS.STOP_IGNORES_LINE]: 'حد ضررت سمتی از خط روند است که با آن نمی‌خواند. وقتی خط روند داری، طبیعی‌ترین جای حد ضرر آن‌طرفِ همان خط است.',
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
 * خط کاربر چند نقطه‌ی چرخش را لمس کرده.
 *
 * خط صعودی با کف‌ها سنجیده می‌شود و نزولی با سقف‌ها — همان قاعده‌ای که در درس
 * خط روند نوشته شده.
 */
export function lineQuality(line, candles, tolerance = TOUCH_TOLERANCE) {
  const dir = lineDirection(line);
  const { lows, highs } = detectSwings(candles);
  const swings = dir === 'up' ? lows : highs;

  const touched = swings.filter((i) => {
    const c = candles[i];
    if (!c) return false;
    return percentAway(line, i, dir === 'up' ? c.low : c.high) <= tolerance;
  });

  // ⚠️ پله‌ای و نه خطی: تفاوت بین «هیچ» و «دو نقطه» یک جهش است، نه یک قدم.
  // با دو نقطه خط تازه *وجود* پیدا می‌کند؛ نقطه‌ی سوم اعتبارش می‌دهد.
  const score = touched.length >= 4 ? 100
    : touched.length === 3 ? 90
      : touched.length === 2 ? 70
        : 0;

  return { score, touches: touched, direction: dir, arbitrary: touched.length < MIN_TOUCHES };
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
export function alignmentOf(drawings, trades) {
  const flags = [];
  const trendlines = drawings.filter((d) => d.kind === 'trendline');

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
    const before = trendlines.filter((d) => d.atCursor <= trade.openCursor);

    if (before.length === 0) {
      if (trendlines.length > 0) flags.push(FLAGS.DREW_AFTER_TRADING);
      details.push({ tradeId: trade.id, verdict: 'no-line-before' });
      continue;
    }

    // نزدیک‌ترین خطی که پیش از ورود کشیده شده — همانی که احتمالاً مبنای تصمیم بوده
    const line = before[before.length - 1];
    const dir = lineDirection(line.line);
    const matches = (dir === 'up' && trade.type === 'buy') || (dir === 'down' && trade.type === 'sell');

    checked += 1;
    if (matches) agree += 1;
    else flags.push(FLAGS.TRADED_AGAINST_LINE);

    // حد ضرر باید آن‌طرفِ خط باشد: در خرید روی خط صعودی، زیر خط.
    if (trade.stopLoss != null && matches) {
      const on = priceOnLine(line.line, trade.openCursor);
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
 * ⚠️ پایبندی وزن بیشتری از کیفیت دارد. خطِ فنیِ بی‌عیبی که بعد نادیده گرفته
 * می‌شود، از خط متوسطی که واقعاً مبنای تصمیم بوده کم‌ارزش‌تر است.
 *
 * ⚠️ اگر کاربر اصلاً معامله نکرده باشد، فقط کیفیت خط سنجیده می‌شود — چون
 * پایبندی به چیزی که اجرا نشده قابل سنجش نیست.
 */
export function scoreAnalysis({ drawings = [], trades = [], candles = [] }) {
  const trendlines = drawings.filter((d) => d.kind === 'trendline' && d.line);

  const qualities = trendlines.map((d) => lineQuality(d.line, candles));
  // بهترین خط ملاک است، نه میانگین: کسی که چند خط امتحان کرده نباید به‌خاطر
  // خط‌های کنارگذاشته جریمه شود.
  const quality = qualities.length === 0 ? null : Math.max(...qualities.map((q) => q.score));

  const alignment = alignmentOf(trendlines, trades);

  const flags = [...alignment.flags];
  if (trendlines.length > 0 && qualities.every((q) => q.arbitrary)) flags.push(FLAGS.ARBITRARY_LINE);

  let score;
  if (quality === null && alignment.score === null) score = null;          // نه خطی، نه معامله‌ای
  else if (quality === null) score = alignment.score;
  else if (alignment.score === null) score = quality;
  else score = Math.round(quality * ANALYSIS_WEIGHTS.quality + alignment.score * ANALYSIS_WEIGHTS.alignment);

  return {
    score,
    quality,
    alignment: alignment.score,
    flags: [...new Set(flags)],
    notes: [...new Set(flags)].map((f) => ({ flag: f, text: analysisFlagText(f) })),
    touchesByLine: qualities.map((q) => q.touches),
  };
}
