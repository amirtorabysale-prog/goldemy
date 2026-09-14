/**
 * Goldemy — پرونده‌ی کاربر برای مربی
 *
 * تا پیش از این، هر مسیر AI زمینه‌ی خودش را جدا سرِ هم می‌کرد و نتیجه‌اش این
 * شده بود که چت آزاد تقریباً هیچ‌چیز نمی‌دانست: نه الگوهای رفتاری، نه نمره‌های
 * DNA، نه پیمان روزانه، و نه حتی خلاصه‌ی گفتگوهای قبلیِ خودش — که نوشته می‌شد
 * ولی هیچ‌وقت خوانده نمی‌شد.
 *
 * این فایل تنها جایی است که پرونده ساخته می‌شود، و هر دو مسیر از همین می‌خورند.
 * یعنی مربی در چت دقیقاً همان‌قدر می‌داند که در تحلیل معامله.
 *
 * ⚠️ سه قاعده که از بقیه‌ی سرویس‌ها به ارث می‌رسد:
 *   ۱. هر ادعا عددِ خودش را دارد.
 *   ۲. بدون نمونه‌ی کافی، به‌جای حدس، صریحاً گفته می‌شود «هنوز نمی‌دانیم».
 *   ۳. هیچ شناسه‌ای (شماره، آیدی) وارد متن نمی‌شود — آنچه به مدل می‌رود نباید
 *      قابل نسبت دادن به یک شخص مشخص باشد.
 */

import { detectPatterns, describePatterns } from './patterns.js';
import { buildDnaProfile, monthKey, monthRange, previousMonth } from './dnaProfile.js';
import { summarizeAccuracy } from './accuracy.js';
import { dayKey, dayRange, liveStatus, reviewDay, keptStreak, BIASES } from './dailyPlan.js';
import { evaluateCommitment, describeCommitment } from './commitments.js';

const RECENT_TRADES = 100;

/**
 * همه‌ی چیزی که مربی درباره‌ی این کاربر می‌داند.
 *
 * خروجی دو بخش دارد: `data` برای رابط کاربری (که خودش تصمیم می‌گیرد چه نشان
 * دهد) و `brief` که متنِ آماده‌ی پرامپت است.
 */
export async function buildCoachContext(prisma, userId, { initialBalance }) {
  const today = dayKey();
  const thisMonth = monthKey();
  const lastMonth = previousMonth(thisMonth);
  const { start: mStart, end: mEnd } = monthRange(thisMonth);
  const { start: pStart, end: pEnd } = monthRange(lastMonth);
  const { start: dStart, end: dEnd } = dayRange(today);

  const [closedTrades, dna, plan, openedToday, closedToday, commitment, recentPlans] = await Promise.all([
    prisma.trade.findMany({
      where: { userId, status: 'closed' }, orderBy: { closedAt: 'desc' }, take: RECENT_TRADES,
    }),
    prisma.userTradingDNA.findUnique({ where: { userId } }),
    prisma.dailyPlan.findUnique({ where: { userId_date: { userId, date: today } } }),
    prisma.trade.findMany({ where: { userId, createdAt: { gte: dStart, lt: dEnd } } }),
    prisma.trade.findMany({ where: { userId, status: 'closed', closedAt: { gte: dStart, lt: dEnd } } }),
    prisma.commitment.findFirst({ where: { userId, resolvedAt: null }, orderBy: { createdAt: 'desc' } }),
    prisma.dailyPlan.findMany({ where: { userId }, orderBy: { date: 'desc' }, take: 30 }),
  ]);

  // ── پروفایل پویا: ماه جاری در برابر ماه قبل ──
  const inRange = (t, a, b) => t.closedAt && t.closedAt >= a && t.closedAt < b;
  const monthTrades = closedTrades.filter((t) => inRange(t, mStart, mEnd));
  const prevTrades = closedTrades.filter((t) => inRange(t, pStart, pEnd));

  const reviews = await Promise.all(recentPlans.map(async (p) => {
    const { start, end } = dayRange(p.date);
    const [opened, closed] = await Promise.all([
      prisma.trade.findMany({ where: { userId, createdAt: { gte: start, lt: end } } }),
      prisma.trade.findMany({ where: { userId, status: 'closed', closedAt: { gte: start, lt: end } } }),
    ]);
    return reviewDay({ plan: p, openedToday: opened, closedToday: closed });
  }));

  const previousProfile = buildDnaProfile({
    trades: prevTrades, reviews: reviews.filter((r) => r.date.startsWith(lastMonth)),
    initialBalance, period: lastMonth,
  });
  const profile = buildDnaProfile({
    trades: monthTrades, reviews: reviews.filter((r) => r.date.startsWith(thisMonth)),
    initialBalance, period: thisMonth, previous: previousProfile,
  });

  const patterns = detectPatterns(closedTrades);
  const accuracy = summarizeAccuracy(closedTrades.slice(0, 20));
  const status = plan ? liveStatus(plan, { openedToday, closedToday }) : null;
  const todayReview = plan ? reviewDay({ plan, openedToday, closedToday }) : null;
  const streak = keptStreak(reviews, today);
  const evaluation = commitment ? evaluateCommitment(commitment, closedTrades, reviews) : null;

  return {
    data: { profile, patterns, plan, status, todayReview, streak, commitment, evaluation, accuracy },
    brief: composeBrief({
      dna, profile, patterns, plan, status, streak, evaluation, accuracy,
      lastChatSummary: dna?.lastChatSummary ?? null,
    }),
  };
}

/** وضعیت پیمان امروز، به زبان آدمیزاد. */
function describePact(plan, status, streak) {
  if (!plan) {
    return streak > 0
      ? `امروز هنوز پیمان روز را نبسته. زنجیره‌ی ${streak} روزه‌اش در خطر است — اگر جایش آمد، یادآوری کن.`
      : 'امروز پیمان روز را نبسته و زنجیره‌ای هم ندارد.';
  }
  const bias = BIASES.find((b) => b.value === plan.bias)?.label ?? plan.bias;
  const lines = [
    `پیمان امروزش: سناریو «${bias}»، سقف زیان ${plan.maxLoss.toLocaleString('fa-IR-u-nu-latn')} تومان، حداکثر ${plan.maxTrades} ورود.`,
    `تا این لحظه: ${status.tradesUsed} ورود، ${status.lossUsed.toLocaleString('fa-IR-u-nu-latn')} تومان از بودجه‌ی زیان مصرف شده.`,
  ];
  if (plan.note) lines.push(`شرطی که خودش صبح نوشته: «${plan.note}»`);
  if (status.lossBreached) lines.push('⚠️ سقف زیان امروزش رد شده است.');
  if (status.tradesBreached) lines.push('⚠️ از سقف تعداد ورودش گذشته است.');
  if (status.offBias > 0) lines.push(`⚠️ ${status.offBias} معامله خلاف سناریوی خودش زده.`);
  if (streak > 0) lines.push(`${streak} روز پیاپی سر پیمانش مانده.`);
  return lines.join('\n');
}

/** نمره‌های DNA و جهت حرکتشان. */
function describeProfile(profile) {
  if (!profile.ready) {
    return `پروفایل DNA این ماه هنوز ساخته نشده (${profile.needed} معامله‌ی دیگر لازم است). درباره‌ی سبک یا نمره‌اش ادعایی نکن.`;
  }
  const arrow = (d) => (d === null || d === undefined ? '' : d > 0 ? ` (${d}+ نسبت به ماه قبل)` : d < 0 ? ` (${d} نسبت به ماه قبل)` : ' (بدون تغییر)');
  const lines = [
    `سبک واقعی‌اش: ${profile.styleTitle} — ${profile.style.label} در ${profile.style[profile.style.dominant]}٪ معاملات.`,
    `نمره‌ها: اجرا ${profile.scores.execution}${arrow(profile.delta?.execution)}، انضباط ${profile.scores.discipline}${arrow(profile.delta?.discipline)}، ریسک ${profile.scores.risk}${arrow(profile.delta?.risk)}.`,
  ];
  if (profile.strengths.length) lines.push(`نقاط قوتش: ${profile.strengths.map((s) => s.text).join('؛ ')}.`);
  if (profile.leaks.length) lines.push(`نشت سرمایه‌اش: ${profile.leaks.map((l) => l.text).join('؛ ')}.`);
  return lines.join('\n');
}

/** متن کامل پرونده — همان چیزی که در پرامپت می‌نشیند. */
function composeBrief({ dna, profile, patterns, plan, status, streak, evaluation, accuracy, lastChatSummary }) {
  const blocks = [];

  blocks.push(`## پیگیری تعهد قبلی\n${describeCommitment(evaluation)}`);

  if (lastChatSummary) {
    // 🐛 این تکه پیش‌تر نوشته می‌شد ولی هرگز خوانده نمی‌شد؛ یعنی مربی هر بار از
    // صفر شروع می‌کرد و همان حرف‌ها را دوباره می‌زد.
    blocks.push(`## آخرین باری که با هم حرف زدیم\n${lastChatSummary}`);
  }

  blocks.push(`## پروفایل رفتاری\n${describeProfile(profile)}`);
  blocks.push(`## الگوهای تکرارشونده\n${describePatterns(patterns)}`);
  blocks.push(`## پیمان روزانه\n${describePact(plan, status, streak)}`);

  if (accuracy.average !== null) {
    blocks.push(`## دقت اخیر\nمیانگین امتیاز دقت ${accuracy.count} معامله‌ی آخرش: ${accuracy.average} از 100.`
      + (accuracy.weakestFactor ? ` ضعیف‌ترین عاملش: ${accuracy.weakestFactor.label}.` : ''));
  }

  if (dna) {
    blocks.push(`## آمار کلی\n${dna.totalTrades ?? 0} معامله، نرخ برد ${dna.winRate ?? 0}٪، `
      + `${dna.fomoTrades ?? 0} معامله‌ی احساسی، ${dna.revengeTrades ?? 0} معامله‌ی انتقامی.`);
  }

  return blocks.join('\n\n');
}

/**
 * قواعد رفتاری مربی — در هر دو پرامپت تکرار می‌شود.
 *
 * ترتیبشان عمدی است: پیگیری اول می‌آید، چون چیزی که کوچ را از پاسخ‌دهنده جدا
 * می‌کند همین است که یادش هست قبلاً چه قراری گذاشته.
 */
export const COACH_RULES = `قواعد رفتار تو به‌عنوان مربی:
- اگر تعهد فعالی هست، **اول** آن را پیگیری کن: یک جمله درباره‌ی اینکه رعایت شده یا نه، با همان عددی که بالا آمده. بعد برو سراغ بقیه.
- اگر تعهد رعایت نشده، بی‌تعارف بگو و بپرس چه اتفاقی افتاد. تعارف کردن با کسی که قانون خودش را شکسته، به او ضرر می‌زند.
- اگر رعایت شده، تأییدش کن — ولی کوتاه. تعریف طولانی، پیام را رقیق می‌کند.
- فقط به عددهایی استناد کن که در پرونده‌ی بالا آمده‌اند. عددِ ازخودت‌درآورده، کل اعتماد را می‌برد.
- الگویی که در فهرست نیست ادعا نکن. اگر داده کافی نبوده، بگو هنوز نمی‌دانی.
- سود و زیان را با درست یا غلط بودنِ تصمیم اشتباه نگیر: می‌شود تصمیم درست گرفت و ضرر کرد.
- هر پاسخ باید به یک اقدام مشخص و قابل‌سنجش ختم شود، نه توصیه‌ی کلی.
- ساده و بازاری بنویس، بدون مقدمه‌چینی.`;
