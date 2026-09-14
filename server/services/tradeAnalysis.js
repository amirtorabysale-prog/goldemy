/**
 * Goldemy — تحلیل تک‌معامله توسط مربی
 *
 * تفاوتش با گفتگوی آزاد: اینجا مربی یک معامله‌ی مشخص را با تمام بافتارش می‌بیند —
 * قیمت ورود و خروج، حد سود و ضرر، مدت نگه‌داری، یادداشت و احساسِ خودِ کاربر، و
 * آنچه کاربر روی چارت کشیده بوده. یعنی می‌تواند بگوید «ورودت درست بود ولی خروجت
 * زود بود»، نه یک نصیحت کلی.
 *
 * ⚠️ این فراخوانی هزینه دارد (مدل زبانی)، پس سهمیه‌ی روزانه دارد. ساختارش طوری
 * است که وقتی اشتراک اضافه شد، فقط عدد سهمیه به پلن کاربر وصل می‌شود.
 */

/** سهمیه‌ی روزانه‌ی تحلیل برای کاربر رایگان. */
export const FREE_DAILY_ANALYSES = 3;

/** نام فارسی ابزارهای رسم — باید با CHART_TOOLS در فرانت‌اند یکی بماند. */
import { scoreTrade } from './accuracy.js';

const TOOL_LABELS = {
  trend: 'خط روند', hline: 'خط افقی', vline: 'خط عمودی', channel: 'کانال',
  rect: 'ناحیه', fib: 'فیبوناچی', measure: 'خط‌کش', text: 'یادداشت',
};

/** مدت نگه‌داری معامله به زبان آدمیزاد. */
export function formatHoldingTime(openedAt, closedAt) {
  if (!openedAt || !closedAt) return 'نامشخص';
  const seconds = Math.max(0, Math.round((new Date(closedAt) - new Date(openedAt)) / 1000));
  if (seconds < 60) return `${seconds} ثانیه`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} دقیقه`;
  const hours = Math.floor(minutes / 60);
  return `${hours} ساعت و ${minutes % 60} دقیقه`;
}

/**
 * بافتار چارت را که کلاینت گزارش می‌دهد به متن قابل‌فهم برای مدل تبدیل می‌کند.
 *
 * ⚠️ این داده از کلاینت می‌آید و هیچ اثر مالی ندارد — فقط برای توضیح دادن است.
 * پس اعتبارسنجی‌اش سخت‌گیرانه نیست، ولی محدود می‌شود تا کسی نتواند با فرستادن
 * آرایه‌ی غول‌پیکر، پرامپت را پر کند.
 */
export function describeChartContext(ctx = {}) {
  const lines = [];

  const timeframe = Number(ctx.timeframe);
  if (Number.isFinite(timeframe) && timeframe > 0) {
    lines.push(`تایم‌فریم فعال: ${timeframe} دقیقه`);
  }

  const visible = Number(ctx.visibleCandles);
  if (Number.isFinite(visible) && visible > 0) {
    lines.push(`حدود ${Math.min(Math.round(visible), 5000)} کندل در دید کاربر بوده است`);
  }

  const hlines = Array.isArray(ctx.hlines) ? ctx.hlines.slice(0, 10).filter((n) => Number.isFinite(Number(n))) : [];
  if (hlines.length > 0) {
    lines.push(`سطوح افقی که کاربر روی چارت کشیده: ${hlines.map((n) => Math.round(Number(n)).toLocaleString('en-US')).join('، ')}`);
  }

  const trends = Number(ctx.trendCount);
  if (Number.isFinite(trends) && trends > 0) {
    lines.push(`${Math.min(Math.round(trends), 50)} خط روند رسم کرده است`);
  }

  // کدام ابزارها را به‌کار برده — خودش نشانه‌ی سبک تحلیل کاربر است: کسی که
  // فیبوناچی و کانال می‌کشد با کسی که فقط یک خط افقی زده، دو جور معامله‌گرند.
  const tools = Array.isArray(ctx.tools) ? ctx.tools.slice(0, 60) : [];
  const counts = new Map();
  for (const t of tools) {
    if (typeof t !== 'string') continue;
    const label = TOOL_LABELS[t];
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  if (counts.size > 0) {
    lines.push(`ابزارهایی که استفاده کرده: ${[...counts].map(([k, v]) => `${k} (${v})`).join('، ')}`);
  }

  const notes = Array.isArray(ctx.notes)
    ? ctx.notes.filter((n) => typeof n === 'string' && n.trim()).slice(0, 5).map((n) => n.trim().slice(0, 60))
    : [];
  if (notes.length > 0) {
    lines.push(`یادداشت‌هایی که روی چارت نوشته: ${notes.map((n) => `«${n}»`).join('، ')}`);
  }

  if (lines.length === 0) return 'کاربر روی چارت چیزی رسم نکرده و ابزاری استفاده نکرده است.';
  return lines.join('\n');
}

/** خلاصه‌ی خود معامله برای پرامپت. */
export function describeTrade(trade) {
  const dir = trade.type === 'BUY' ? 'خرید' : 'فروش';
  const pnl = trade.pnl ?? 0;
  const entry = trade.entryPrice?.toLocaleString('en-US') ?? '—';
  const exit = trade.exitPrice?.toLocaleString('en-US') ?? '—';
  const movePercent = trade.entryPrice
    ? (((trade.exitPrice ?? trade.entryPrice) - trade.entryPrice) / trade.entryPrice) * 100
    : 0;

  const lines = [
    `نوع: ${dir}`,
    `حجم: ${trade.goldAmount} گرم`,
    `قیمت ورود: ${entry}`,
    `قیمت خروج: ${exit}`,
    `تغییر قیمت از ورود تا خروج: ${movePercent.toFixed(2)}٪`,
    `نتیجه: ${pnl >= 0 ? 'سود' : 'زیان'} ${Math.abs(pnl).toLocaleString('en-US')} تومان`,
    `مدت نگه‌داری: ${formatHoldingTime(trade.createdAt, trade.closedAt)}`,
    `حد سود تعیین‌شده: ${trade.takeProfit ? trade.takeProfit.toLocaleString('en-US') : 'نداشت'}`,
    `حد ضرر تعیین‌شده: ${trade.stopLoss ? trade.stopLoss.toLocaleString('en-US') : 'نداشت'}`,
  ];

  if (trade.isFomo) lines.push('سیستم این معامله را احساسی (خرید نزدیک سقف) تشخیص داده است.');
  if (trade.isRevenge) lines.push('سیستم این معامله را انتقام‌جویانه (بلافاصله پس از یک ضرر) تشخیص داده است.');

  // امتیاز دقت را به مربی هم می‌دهیم تا تحلیلش با چیزی که کاربر روی صفحه می‌بیند
  // یکی باشد. بدون این، ممکن بود مربی معامله‌ای را تحسین کند که سایت به آن
  // نمره‌ی پایین داده — و کاربر حق داشت به هر دو بی‌اعتماد شود.
  const accuracy = scoreTrade(trade);
  lines.push(`امتیاز دقتِ محاسبه‌شده: ${accuracy.score} از 100 (${accuracy.grade}).`);
  if (accuracy.biggestMistake) {
    lines.push(`بزرگ‌ترین امتیازِ ازدست‌رفته: ${accuracy.biggestMistake.label} — ${accuracy.biggestMistake.verdict}`);
  }

  return lines.join('\n');
}

/** برچسبِ فارسیِ جهتِ برنامه‌ی میدان تصمیم — باید با BIAS در src/pages/Arena.tsx یکی بماند. */
const BIAS_LABEL = { up: 'صعودی — دنبال خرید بود', down: 'نزولی — دنبال فروش بود', neutral: 'خنثی — منتظر تأیید بود' };

/**
 * خلاصه‌ی کل تحلیل و تصمیم‌گیریِ یک تلاشِ میدان تصمیم — برای پرامپت.
 *
 * برخلاف describeTrade که یک معامله‌ی مشخص را توضیح می‌دهد، این تابع کل تلاش را
 * می‌بیند: برنامه‌ای که پیش از دیدن کندل نوشته، معاملاتی که باز کرده، و نمره‌ای
 * که موتورِ قطعیِ سایت (server/services/analysisScore.js) به تحلیل و پایبندی‌اش
 * داده — تا مربی به‌جای حدس زدن از صفر، همان چیزی را نقد کند که سایت هم دیده.
 */
export function describeAttemptAnalysis(attempt) {
  const lines = [];
  const plan = attempt.plan || {};

  if (plan.bias) lines.push(`جهتِ برنامه‌ریزی‌شده پیش از دیدن میدان تصمیم: ${BIAS_LABEL[plan.bias] ?? plan.bias}`);
  if (plan.entryConditions) lines.push(`شرایط ورودی که خودش پیشاپیش نوشته: «${String(plan.entryConditions).slice(0, 200)}»`);
  if (plan.invalidationConditions) lines.push(`شرایط ابطال تحلیل که خودش نوشته: «${String(plan.invalidationConditions).slice(0, 200)}»`);

  const trades = Array.isArray(attempt.trades) ? attempt.trades : [];
  if (trades.length === 0) {
    lines.push('هیچ معامله‌ای باز نکرده — فقط چارت را تحلیل کرده.');
  } else {
    const summary = trades.map((t) => {
      const dir = t.type === 'buy' ? 'خرید' : 'فروش';
      const outcome = t.pnl != null ? `${t.pnl >= 0 ? 'سود' : 'زیان'} ${Math.abs(t.pnl).toLocaleString('en-US')} تومان` : 'باز مانده';
      return `${dir} (${outcome}${t.stopLoss == null ? '، بدون حد ضرر' : ''})`;
    });
    lines.push(`${trades.length} معامله باز کرده: ${summary.join('؛ ')}`);
  }

  const b = attempt.breakdown;
  if (b) {
    lines.push(`نمره‌ی موتورِ قطعیِ سایت: پایبندی به برنامه ${b.discipline ?? '—'}، انضباط ریسک ${b.risk ?? '—'}، نتیجه ${b.outcome ?? '—'} (هر سه از صد).`);
    if (b.analysis?.analysisQuality != null) lines.push(`کیفیتِ چیزی که روی چارت کشیده (سیستمی، از روی برخوردش با کف/سقف‌های واقعی): ${b.analysis.analysisQuality} از صد.`);
    if (b.analysis?.alignment != null) lines.push(`چقدر معامله‌اش با همان تحلیلی که کشیده هم‌جهت بوده (سیستمی): ${b.analysis.alignment} از صد.`);
    const allNotes = [...(b.notes ?? []), ...(b.analysis?.notes ?? [])].map((n) => n?.text).filter(Boolean);
    if (allNotes.length > 0) lines.push(`نکاتی که موتورِ امتیازدهی گرفته: ${allNotes.join(' ')}`);
  }

  return lines.length > 0 ? lines.join('\n') : 'هیچ برنامه، معامله یا تحلیلی برای این تلاش ثبت نشده.';
}

/** آیا کاربر امروز هنوز سهمیه دارد؟ */
export function checkQuota(usedToday, limit = FREE_DAILY_ANALYSES) {
  const remaining = Math.max(0, limit - usedToday);
  return { allowed: remaining > 0, remaining, limit };
}
