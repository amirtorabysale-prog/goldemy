/**
 * Goldemy — گزارش هفتگی
 *
 * چرا «خودش می‌آید» مهم است: پلتفرم‌های ژورنال معاملاتی معمولاً می‌میرند چون از
 * کاربر کار می‌خواهند — برو، وارد کن، مرور کن. گلدمی خودش معامله را اجرا می‌کند،
 * پس می‌تواند همه‌چیز را خودش حساب کند و آماده روی میز کاربر بگذارد.
 *
 * گزارش عمداً *ذخیره نمی‌شود*: هر بار از روی معاملات واقعی همان بازه ساخته
 * می‌شود. تنها چیزی که ذخیره می‌شود این است که کاربر کدام هفته را دیده، تا
 * بشود نشانِ «گزارش تازه» را نشان داد. این یعنی هیچ‌وقت گزارشِ بیاتِ ناسازگار
 * با داده‌ی واقعی وجود ندارد.
 */

import { summarizeAccuracy, scoreTrade } from './accuracy.js';

/** ایران از ۱۴۰۱ ساعت تابستانی ندارد، پس اختلاف ثابت است. */
const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

/** شروع هفته در ایران شنبه است، نه یکشنبه یا دوشنبه. */
const WEEK_START_DAY = 6; // getUTCDay: شنبه

/** نیمه‌شبِ شنبه‌ی هفته‌ای که این لحظه در آن است، به‌صورت زمان مطلق. */
export function weekStartOf(date) {
  const local = new Date(date.getTime() + TEHRAN_OFFSET_MS);
  const daysSinceSaturday = (local.getUTCDay() - WEEK_START_DAY + 7) % 7;
  const midnightLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return new Date(midnightLocal - daysSinceSaturday * 86_400_000 - TEHRAN_OFFSET_MS);
}

/** شناسه‌ی پایدار یک هفته — برای اینکه بدانیم کاربر کدام گزارش را دیده. */
export function weekKey(date) {
  return weekStartOf(date).toISOString().slice(0, 10);
}

/**
 * گزارشِ «قابل ارائه» همیشه هفته‌ی *تمام‌شده* است، نه هفته‌ی جاری.
 * گزارش نیمه‌کاره‌ی هفته‌ای که هنوز تمام نشده، هم گمراه‌کننده است هم دلیلی برای
 * برگشتن باقی نمی‌گذارد.
 */
export function reportableWeek(now = new Date()) {
  const start = new Date(weekStartOf(now).getTime() - 7 * 86_400_000);
  return { key: weekKey(start), start, end: new Date(start.getTime() + 7 * 86_400_000) };
}

const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/**
 * گزارش یک هفته از روی معاملات همان هفته و هفته‌ی قبلش.
 * تابع خالص است — هیچ دسترسی‌ای به دیتابیس ندارد تا کامل قابل تست بماند.
 */
export function buildWeeklyReport({ weekKey: key, start, end, trades, previousTrades = [] }) {
  const current = summarizeAccuracy(trades);
  const previous = summarizeAccuracy(previousTrades);

  const withStop = trades.filter((t) => t.stopLoss != null).length;
  const netPnl = trades.reduce((sum, t) => sum + (t.pnl ?? 0), 0);
  const wins = trades.filter((t) => (t.pnl ?? 0) > 0).length;

  // مقایسه با هفته‌ی قبل — بدون این، عددِ دقت فقط یک عدد است نه یک جهت.
  const delta = current.average !== null && previous.average !== null
    ? current.average - previous.average
    : null;

  return {
    weekKey: key,
    start: start.toISOString(),
    end: end.toISOString(),
    isEmpty: trades.length === 0,

    trades: trades.length,
    accuracy: current.average,
    accuracyDelta: delta,
    previousAccuracy: previous.average,

    // سود جدا از دقت گزارش می‌شود و عمداً *دوم* می‌آید: کاربر باید یاد بگیرد
    // اول به فرآیندش نگاه کند، بعد به نتیجه.
    netPnl,
    winRate: pct(wins, trades.length),
    stopLossRate: pct(withStop, trades.length),

    biggestMistake: current.weakestFactor
      ? {
          label: current.weakestFactor.label,
          misses: current.weakestFactor.misses,
          total: trades.length,
          hint: current.weakestFactor.hint,
        }
      : null,

    bestTrade: current.best ? shapeTrade(current.best) : null,
    worstTrade: current.worst && current.count > 1 ? shapeTrade(current.worst) : null,

    // روند دقت در طول هفته، برای نمودار
    trend: [...trades]
      .sort((a, b) => new Date(a.closedAt ?? a.createdAt) - new Date(b.closedAt ?? b.createdAt))
      .map((t) => ({ at: (t.closedAt ?? t.createdAt).toISOString?.() ?? String(t.closedAt), score: scoreTrade(t).score })),

    headline: headlineFor({ count: trades.length, accuracy: current.average, delta, stopLossRate: pct(withStop, trades.length) }),
  };
}

function shapeTrade(item) {
  return {
    id: item.trade.id,
    type: item.trade.type,
    amount: item.trade.goldAmount,
    entryPrice: item.trade.entryPrice,
    exitPrice: item.trade.exitPrice,
    pnl: item.trade.pnl ?? 0,
    score: item.score,
    grade: item.grade,
    tone: item.tone,
  };
}

/**
 * یک جمله که کل هفته را می‌گوید.
 *
 * ترتیب شرط‌ها عمدی است: اول بی‌فعالیتی، بعد خطر (بدون حد ضرر)، بعد جهت حرکت،
 * و آخر تعریف. چیزی که باید تغییر کند، جلوتر از چیزی که خوب است می‌آید.
 */
function headlineFor({ count, accuracy, delta, stopLossRate }) {
  if (count === 0) return 'این هفته معامله‌ای نبستی. هفته‌ی بعد حتی یک معامله هم کافی است تا مسیرت را ببینی.';
  if (stopLossRate < 50) return `از ${count} معامله، ${100 - stopLossRate}٪ بدون حد ضرر بود. مهم‌ترین کاری که این هفته می‌توانی بکنی همین یکی است.`;
  if (delta !== null && delta >= 8) return `دقتت ${delta} واحد بالا رفت. هرکاری هفته‌ی پیش شروع کردی، ادامه بده.`;
  if (delta !== null && delta <= -8) return `دقتت ${Math.abs(delta)} واحد افت کرد. معمولاً یعنی سرعت معامله بالا رفته و بررسی کم شده.`;
  if (accuracy >= 85) return `دقت ${accuracy} در ${count} معامله. فرآیندت جا افتاده — حالا وقت بزرگ‌تر کردن حجم است، نه شل کردن قوانین.`;
  if (accuracy >= 70) return `دقت ${accuracy}. پایه‌ات درست است؛ فاصله‌ات تا عالی در جزئیات است.`;
  return `دقت ${accuracy} در ${count} معامله. یک عامل را برای هفته‌ی بعد انتخاب کن، نه همه را.`;
}
