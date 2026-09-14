/**
 * Goldemy — پروفایل پویای معامله‌گر (DNA)
 *
 * DNA اینجا «تیپ شخصیتی» نیست. یک مجموعه‌ی عددِ قابل‌اندازه‌گیری است که هر ماه
 * از روی رفتار واقعی دوباره حساب می‌شود و می‌تواند بهتر یا بدتر شود.
 *
 * تفاوتش با تست شخصیت این است: تست می‌گوید «تو محافظه‌کاری» و تمام. اینجا
 * می‌گوید «۶۸ از ۱۰۰، ماه پیش ۵۴ بود» — یعنی چیزی که ارزش دارد ماه بعد دوباره
 * ببینی‌اش. همین است که گزارش ماهانه را به دلیلِ تمدید تبدیل می‌کند.
 *
 * ⚠️ سه قاعده که از بقیه‌ی سرویس‌های این پروژه به ارث می‌رسد:
 *
 * ۱. سود امتیاز نمی‌آورد. هر سه نمره از *فرآیند* می‌آیند نه نتیجه.
 * ۲. بدون نمونه‌ی کافی هیچ ادعایی نمی‌شود.
 * ۳. هر جمله عددِ خودش را دارد.
 *
 * آنچه عمداً اینجا نیست: عیار، پلتفرم، فیزیکی/کاغذی، اجرت و اسپرد. گلدمی خودش
 * معامله را اجرا می‌کند — یک ابزار، یک عیار، یک پلتفرم — پس این‌ها متغیر نیستند
 * و پرسیدنشان از کاربر یعنی برگرداندن همان فرمِ دستی که ژورنال را کشت.
 */

import { summarizeAccuracy } from './accuracy.js';

/** زیر این تعداد معامله‌ی بسته‌شده، DNA هنوز «ادعا»ست نه اندازه‌گیری. */
export const MIN_TRADES_FOR_DNA = 20;

const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

/** کلید ماهِ تهران — YYYY-MM. */
export function monthKey(date = new Date()) {
  return new Date(date.getTime() + TEHRAN_OFFSET_MS).toISOString().slice(0, 7);
}

/** بازه‌ی زمانیِ مطلقِ یک ماهِ تهران. */
export function monthRange(key) {
  const [y, m] = key.split('-').map(Number);
  const start = Date.UTC(y, m - 1, 1) - TEHRAN_OFFSET_MS;
  const end = Date.UTC(m === 12 ? y + 1 : y, m === 12 ? 0 : m, 1) - TEHRAN_OFFSET_MS;
  return { start: new Date(start), end: new Date(end) };
}

/** ماهِ قبل از یک کلید. */
export function previousMonth(key) {
  const [y, m] = key.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const holdMinutes = (t) => (new Date(t.closedAt) - new Date(t.createdAt)) / 60_000;

// ══════════════════════════════════════════════
// سبک واقعی — از مدت نگه‌داری، نه از ادعای کاربر
// ══════════════════════════════════════════════

const STYLE_BUCKETS = [
  { id: 'scalp', label: 'اسکالپ', max: 15 },
  { id: 'intraday', label: 'نوسان‌گیری روزانه', max: 60 * 8 },
  { id: 'swing', label: 'چندروزه', max: Infinity },
];

/**
 * وزن هر سبک در رفتار واقعی. جمعشان ۱۰۰ است.
 *
 * چرا مدت نگه‌داری: تنها چیزی است که سبک را بدون پرسیدن از کاربر نشان می‌دهد.
 * کسی که می‌گوید «نوسان‌گیرم» ولی هر معامله‌اش ۴ دقیقه است، اسکالپر است.
 */
export function styleVector(trades) {
  const counts = { scalp: 0, intraday: 0, swing: 0 };
  for (const t of trades) {
    const minutes = holdMinutes(t);
    if (!Number.isFinite(minutes) || minutes < 0) continue;
    const bucket = STYLE_BUCKETS.find((b) => minutes < b.max) ?? STYLE_BUCKETS[2];
    counts[bucket.id] += 1;
  }
  const total = counts.scalp + counts.intraday + counts.swing;
  if (total === 0) return { scalp: 0, intraday: 0, swing: 0, dominant: null, label: null };

  const vector = {
    scalp: pct(counts.scalp, total),
    intraday: pct(counts.intraday, total),
    swing: pct(counts.swing, total),
  };
  const dominant = STYLE_BUCKETS.reduce((a, b) => (vector[b.id] > vector[a.id] ? b : a), STYLE_BUCKETS[0]);
  return { ...vector, dominant: dominant.id, label: dominant.label };
}

// ══════════════════════════════════════════════
// سه نمره‌ی اصلی — همه از فرآیند، هیچ‌کدام از سود
// ══════════════════════════════════════════════

/** اجرا: چقدر معاملات با فرآیند درست انجام شده‌اند. */
function executionScore(trades) {
  const { average } = summarizeAccuracy(trades);
  return average === null ? null : clamp(average);
}

/**
 * انضباط: پایبندی به پیمان روزانه، و استفاده از حد ضرر.
 *
 * دو سهم برابر دارند چون دو روی یک سکه‌اند: حد ضرر یعنی قانون داشتن، پیمان
 * یعنی سر قانون ماندن.
 */
function disciplineScore(trades, reviews) {
  const withStop = pct(trades.filter((t) => t.stopLoss != null).length, trades.length);
  if (reviews.length === 0) return clamp(withStop);
  const kept = pct(reviews.filter((r) => r.kept).length, reviews.length);
  return clamp(withStop * 0.5 + kept * 0.5);
}

/**
 * ریسک: چقدر اندازه‌ی پوزیشن‌ها کنترل‌شده است.
 *
 * نمره‌ی بالا یعنی *کنترل‌شده‌تر*، نه پرریسک‌تر — تا جهتِ همه‌ی نمره‌ها یکی باشد
 * و کاربر برای فهمیدن هر کدام جهت را عوض نکند.
 *
 * دو چیز جریمه دارد: پوزیشن بزرگ نسبت به سرمایه، و بزرگ کردن حجم بعد از ضرر.
 */
function riskScore(trades, initialBalance) {
  if (trades.length === 0 || !(initialBalance > 0)) return null;

  const shares = trades.map((t) => (t.goldAmount * t.entryPrice) / initialBalance);
  const avgShare = shares.reduce((a, b) => a + b, 0) / shares.length;
  // ۲۰٪ سرمایه در هر معامله مرزِ «بزرگ» است؛ زیر ۵٪ کاملاً کنترل‌شده.
  const sizeScore = avgShare <= 0.05 ? 100 : avgShare >= 0.5 ? 0 : 100 * (1 - (avgShare - 0.05) / 0.45);

  const ordered = [...trades].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  let afterLoss = 0;
  let bigger = 0;
  for (let i = 1; i < ordered.length; i++) {
    if ((ordered[i - 1].pnl ?? 0) >= 0) continue;
    afterLoss += 1;
    if (ordered[i].goldAmount > ordered[i - 1].goldAmount) bigger += 1;
  }
  const martingale = afterLoss >= 3 ? bigger / afterLoss : 0;

  return clamp(sizeScore * (1 - martingale * 0.5));
}

// ══════════════════════════════════════════════
// نقاط قوت و نشت سرمایه
// ══════════════════════════════════════════════

/**
 * هر گزاره یک شرط دارد و یک عدد. اگر شرط برقرار نباشد اصلاً ساخته نمی‌شود —
 * تعریف الکی همان‌قدر اعتماد را می‌برد که ایراد الکی.
 */
function strengthsAndLeaks(trades, reviews) {
  const strengths = [];
  const leaks = [];
  const n = trades.length;

  const withStop = trades.filter((t) => t.stopLoss != null).length;
  const stopRate = pct(withStop, n);
  if (stopRate >= 85) strengths.push({ id: 'stop', text: `در ${stopRate}٪ معاملات حد ضرر گذاشتی` });
  else if (stopRate < 60) leaks.push({ id: 'stop', text: `${100 - stopRate}٪ معاملاتت بدون حد ضرر بود` });

  const withTarget = trades.filter((t) => t.takeProfit != null && (t.pnl ?? 0) > 0);
  if (withTarget.length >= 3) {
    const held = withTarget.filter((t) => t.exitPrice === t.takeProfit).length;
    const heldRate = pct(held, withTarget.length);
    if (heldRate >= 70) strengths.push({ id: 'let-run', text: `${heldRate}٪ سودهایت را تا هدف نگه داشتی` });
    else if (heldRate <= 40) leaks.push({ id: 'let-run', text: `${100 - heldRate}٪ سودهایت را قبل از هدف بستی` });
  }

  const fomo = trades.filter((t) => t.isFomo).length;
  if (fomo === 0 && n >= 10) strengths.push({ id: 'calm-entry', text: 'هیچ ورودی در اوج روز نداشتی' });
  else if (pct(fomo, n) >= 25) leaks.push({ id: 'calm-entry', text: `${fomo} ورود نزدیک سقف روز` });

  const revenge = trades.filter((t) => t.isRevenge).length;
  if (revenge === 0 && n >= 10) strengths.push({ id: 'no-revenge', text: 'بعد از ضرر، هیچ‌وقت شتاب‌زده وارد نشدی' });
  else if (revenge >= 3) leaks.push({ id: 'no-revenge', text: `${revenge} معامله بلافاصله بعد از ضرر` });

  if (reviews.length >= 5) {
    const keptRate = pct(reviews.filter((r) => r.kept).length, reviews.length);
    if (keptRate >= 80) strengths.push({ id: 'pact', text: `در ${keptRate}٪ روزها سر پیمانت ماندی` });
    else if (keptRate <= 50) leaks.push({ id: 'pact', text: `فقط در ${keptRate}٪ روزها سر پیمانت ماندی` });
  }

  return { strengths: strengths.slice(0, 3), leaks: leaks.slice(0, 3) };
}

/** قوانین ماه، از نشت‌ها ساخته می‌شوند — نه از فهرست عمومیِ نصیحت. */
const RULE_FOR_LEAK = {
  stop: 'هیچ سفارشی بدون حد ضرر ثبت نکن.',
  'let-run': 'هر معامله را تا حد سود یا حد ضرر نگه دار.',
  'calm-entry': 'وقتی قیمت تازه جهیده، منتظر یک اصلاح بمان.',
  'no-revenge': 'بعد از هر ضرر، 30 دقیقه هیچ سفارشی ثبت نکن.',
  pact: 'هر روز پیش از اولین معامله، پیمان روز را ببند.',
};

const CHALLENGE_FOR_LEAK = {
  stop: 'هفت روز، هر معامله با حد ضرر — حتی اگر مطمئنی.',
  'let-run': 'هفت روز، هیچ معامله‌ای را دستی نبند؛ بگذار به هدف یا حد ضرر برسد.',
  'calm-entry': 'هفت روز، فقط وقتی وارد شو که قیمت در نیم‌ساعت گذشته آرام بوده.',
  'no-revenge': 'هفت روز، بعد از هر ضرر تا نیم‌ساعت دست نگه دار.',
  pact: 'هفت روز پشت‌سرهم، پیمان روز را پیش از اولین معامله ببند.',
};

/** عنوان سبک: سبک غالب + برجسته‌ترین ویژگی رفتاری. */
function styleTitle(style, scores, leaks) {
  if (!style.label) return null;
  const trait = scores.discipline >= 80 ? 'منضبط'
    : scores.risk >= 80 ? 'محتاط'
    : leaks.some((l) => l.id === 'no-revenge') ? 'هیجانی'
    : leaks.some((l) => l.id === 'let-run') ? 'با خروج زودهنگام'
    : leaks.some((l) => l.id === 'stop') ? 'بی‌محافظ'
    : 'در حال شکل‌گیری';
  return `${style.label}ِ ${trait}`;
}

// ══════════════════════════════════════════════
// پروفایل کامل
// ══════════════════════════════════════════════

/**
 * @param trades معاملات بسته‌شده‌ی بازه
 * @param reviews گزارش‌های روزانه‌ی همان بازه (برای نمره‌ی انضباط)
 * @param previous پروفایل بازه‌ی قبل، برای مقایسه — اختیاری
 */
export function buildDnaProfile({ trades, reviews = [], initialBalance, previous = null, period = null }) {
  if (trades.length < MIN_TRADES_FOR_DNA) {
    return {
      ready: false,
      needed: MIN_TRADES_FOR_DNA - trades.length,
      period,
      trades: trades.length,
    };
  }

  const scores = {
    execution: executionScore(trades),
    discipline: disciplineScore(trades, reviews),
    risk: riskScore(trades, initialBalance),
  };
  const style = styleVector(trades);
  const { strengths, leaks } = strengthsAndLeaks(trades, reviews);

  // «اطمینان» اینجا احتمال آماری نیست؛ میزان پوشش داده‌ای است که تحلیل روی آن
  // ایستاده. تعداد نمونه ۷۰٪ وزن دارد و کامل بودن اطلاعات تصمیم (حد ضرر/سود)
  // ۳۰٪. سقف ۹۵ عمداً می‌گوید هیچ تحلیل رفتاری قطعیت صددرصد ندارد.
  const sampleCoverage = Math.min(trades.length / (MIN_TRADES_FOR_DNA * 2), 1);
  const decisionCoverage = trades.length
    ? trades.filter((t) => t.stopLoss != null || t.takeProfit != null).length / trades.length
    : 0;
  const confidence = Math.min(95, clamp(sampleCoverage * 70 + decisionCoverage * 30));

  const rules = leaks.map((l) => RULE_FOR_LEAK[l.id]).filter(Boolean).slice(0, 3);
  const challenge = leaks.length ? CHALLENGE_FOR_LEAK[leaks[0].id] ?? null : null;

  // تغییر نسبت به بازه‌ی قبل — همان چیزی که DNA را «پویا» می‌کند.
  const delta = previous?.ready
    ? {
        execution: scores.execution !== null && previous.scores.execution !== null ? scores.execution - previous.scores.execution : null,
        discipline: scores.discipline - previous.scores.discipline,
        risk: scores.risk !== null && previous.scores.risk !== null ? scores.risk - previous.scores.risk : null,
      }
    : null;

  return {
    ready: true,
    needed: 0,
    period,
    trades: trades.length,
    scores,
    delta,
    style,
    styleTitle: styleTitle(style, scores, leaks),
    confidence,
    strengths,
    leaks,
    rules,
    challenge,
    narrative: narrativeFor({ scores, delta, style, strengths, leaks, count: trades.length }),
  };
}

/**
 * یک پاراگراف که کل بازه را می‌گوید.
 *
 * ترتیب عمدی است: اول جهتِ حرکت (چون کاربر برای همین برگشته)، بعد نقطه‌ی
 * تمرکز. اگر همه‌چیز خوب بود، مشکل تراشیده نمی‌شود.
 */
function narrativeFor({ scores, delta, style, strengths, leaks, count }) {
  const parts = [];

  if (delta && delta.discipline !== null && Math.abs(delta.discipline) >= 5) {
    parts.push(delta.discipline > 0
      ? `نمره‌ی انضباطت ${delta.discipline} واحد بالا رفت.`
      : `نمره‌ی انضباطت ${Math.abs(delta.discipline)} واحد افت کرد.`);
  } else if (delta) {
    parts.push('نمره‌هایت نسبت به دوره‌ی قبل تقریباً ثابت مانده‌اند.');
  }

  if (style.label) {
    parts.push(`در ${count} معامله، ${style[style.dominant]}٪ رفتارت ${style.label} بوده.`);
  }

  if (leaks.length === 0) {
    parts.push('نشت مشخصی در فرآیندت پیدا نشد؛ حالا وقت بزرگ‌تر کردن حجم است، نه شل کردن قوانین.');
  } else {
    parts.push(`بزرگ‌ترین نشت سرمایه‌ات: ${leaks[0].text}.`);
  }

  if (strengths.length > 0) parts.push(`آنچه باید حفظش کنی: ${strengths[0].text}.`);

  return parts.join(' ');
}
