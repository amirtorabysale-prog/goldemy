/**
 * Goldemy — دستورهای متنیِ باتِ ادمین
 *
 * چرا وجود دارد: پنل ادمین لازم دارد که پای کامپیوتر باشی و بتوانی وارد سایت
 * شوی. دقیقاً وقتی که سایت بالا نمی‌آید، همان لحظه‌ای است که بیشتر از همیشه
 * لازم است بدانی چه خبر است و بتوانی به کاربرها خبر بدهی. این ماژول همان
 * حداقلِ ضروری را از راهِ تلگرام در دسترس می‌گذارد.
 *
 * ⚠️ **این جایگزینِ پنل ادمین نیست و نباید بشود.** فقط کارهایی اینجا هستند که
 * (الف) در قطعی به درد می‌خورند و (ب) برگشت‌پذیرند. حذفِ کاربر، تغییرِ نقش،
 * تغییرِ پلن و ریستِ حساب عمداً *نیستند*: اگر گوشی یا حسابِ تلگرام از دست
 * برود، این‌ها برگشت‌ناپذیرند و تلگرام لایه‌ی احرازِ دومی ندارد که جبرانش کند.
 *
 * ⚠️ همه‌ی توابعِ `format*` خالص‌اند و به دیتابیس دست نمی‌زنند — تستشان
 * (tests/telegramCommands.test.js) بدونِ پایگاه داده اجرا می‌شود. فقط
 * `runCommand` است که I/O دارد.
 */

import prisma from '../../config/db.js';
import { listIncidents, updateIncidentStatus } from '../incidents.js';
import { plainIncident } from '../incidentPlain.js';
import { escapeHtml } from './adminNotify.js';
import { marketingMenu, contentCard, startPanel } from './telegramMarketing.js';

/**
 * ⚠️ callback_data تلگرام حداکثر ۶۴ بایت است (همان محدودیتی که
 * marketing/approvalNotice.js توضیحش می‌دهد). `inc:f:<cuid>` حدود ۳۱ بایت
 * می‌شود؛ هر چیزِ تازه‌ای که اضافه شود باید دوباره شمرده شود.
 */
export const INCIDENT_FIX_PREFIX = 'inc:f:';
export const REPORT_DONE_PREFIX = 'rep:d:';

/** منبعِ یکتای فهرستِ دستورها — هم `/help` از این ساخته می‌شود هم منوی BotFather. */
export const COMMANDS = [
  { name: 'start', usage: '/start', about: 'پنلِ اصلی — همه‌چیز با دکمه' },
  { name: 'marketing', usage: '/marketing', about: 'تولید، بررسی، ویرایش و انتشارِ محتوا' },
  { name: 'status', usage: '/status', about: 'قیمت‌ها، منابع دلار، بار سرور، کاربران آنلاین' },
  { name: 'users', usage: '/users', about: 'کل کاربران، تازه‌های امروز، فعالِ 24 ساعت' },
  { name: 'reports', usage: '/reports', about: 'گزارش‌های بازِ کاربران' },
  { name: 'incidents', usage: '/incidents', about: 'حادثه‌های بازِ سامانه' },
  { name: 'pending', usage: '/pending', about: 'محتوای منتظرِ تأیید' },
  { name: 'announce', usage: '/announce <متن>', about: 'نوار اعلان روی سایت — `/announce off` خاموشش می‌کند' },
  { name: 'report', usage: '/report <کد> done', about: 'بستنِ گزارشِ کاربر' },
  { name: 'incident', usage: '/incident <شناسه> fixed', about: 'بستنِ حادثه' },
  { name: 'help', usage: '/help', about: 'همین فهرست' },
];

const LIST_MAX = 5;
const NAMES = new Set(COMMANDS.map((c) => c.name));

/** ارقامِ لاتین، جداکننده‌ی هزارگان — همان قاعده‌ی محصول، ولی سمتِ سرور. */
const n = (v) => new Intl.NumberFormat('en-US').format(Number(v) || 0);

const clock = (d) => (d
  ? new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      timeZone: 'Asia/Tehran', dateStyle: 'short', timeStyle: 'short',
    }).format(new Date(d))
  : '—');

/**
 * `/announce سلام` → `{ name: 'announce', args: 'سلام' }`
 *
 * ⚠️ در گروه‌ها تلگرام دستور را به شکلِ `/status@goldemy_admin_bot` می‌فرستد؛
 * بدونِ برداشتنِ آن پسوند، هیچ دستوری در گروه شناخته نمی‌شد.
 *
 * @returns {{name: string, args: string} | null} null یعنی این متن اصلاً دستور نیست.
 */
export function parseCommand(raw) {
  const text = String(raw || '').trim();
  if (!text.startsWith('/')) return null;

  const space = text.search(/\s/);
  const head = (space === -1 ? text : text.slice(0, space)).slice(1);
  const args = space === -1 ? '' : text.slice(space + 1).trim();
  const name = head.split('@')[0].toLowerCase();

  return name ? { name, args } : null;
}

export function isKnownCommand(name) {
  return NAMES.has(name);
}

export function helpText() {
  const lines = ['🤖 <b>دستورهای گلدمی</b>', ''];
  for (const c of COMMANDS) lines.push(`<code>${escapeHtml(c.usage)}</code>\n${escapeHtml(c.about)}`);
  lines.push('', 'کارهای برگشت‌ناپذیر (حذف کاربر، تغییر نقش و پلن) عمداً اینجا نیستند — از پنل ادمین.');
  return lines.join('\n');
}

export function unknownText(name) {
  return `دستورِ <code>/${escapeHtml(name)}</code> را نمی‌شناسم. <code>/help</code> بزن.`;
}

// ══════════════════════════════════════════════
// قالب‌بندی — خالص، بدون I/O
// ══════════════════════════════════════════════

export function formatStatus({ oracle, usdSources, runtime, delivery }) {
  const gold = oracle?.gold;
  const usd = oracle?.usd;
  const lag = runtime?.eventLoopLagMs;

  // منبعی که شکسته باشد مهم‌ترین خبرِ این پیام است، پس اول می‌آید و علامت
  // می‌گیرد — نه اینکه لای فهرست گم شود.
  const broken = (usdSources || []).filter((s) => !s.ok);

  const lines = [
    broken.length ? '⚠️ <b>وضعیت سامانه</b>' : '✅ <b>وضعیت سامانه</b>',
    '',
    `طلای آبشده: <code>${n(gold?.value)}</code> (${escapeHtml(gold?.source || '—')})`,
    `دلار: <code>${n(usd?.value)}</code> (${escapeHtml(usd?.source || '—')})`,
  ];

  if (broken.length) {
    lines.push('', '<b>منابعِ شکسته:</b>');
    for (const s of broken) lines.push(`• ${escapeHtml(s.source)} — ${escapeHtml(s.reason || 'نامعلوم')}`);
  }

  lines.push(
    '',
    `تأخیر حلقه‌ی رویداد: <code>p95 ${n(lag?.p95)}ms</code> · <code>max ${n(lag?.max)}ms</code>`,
    `کاربران متصل: <code>${n(runtime?.wsClients)}</code> · پوزیشن باز: <code>${n(runtime?.openPositions)}</code>`,
    `حافظه: <code>${n(runtime?.rssMb)}MB</code> · بالا از: <code>${n(runtime?.uptimeSec)}s</code>`,
  );

  if (delivery && !delivery.otpTelegram && !delivery.otpSms) {
    lines.push('', '🚨 هیچ مسیرِ ارسالِ کدِ ورودی پیکربندی نشده — کسی نمی‌تواند وارد شود.');
  }

  return lines.join('\n');
}

export function formatUsers({ total, verified, today, active24h }) {
  return [
    '👥 <b>کاربران</b>',
    '',
    `کل: <code>${n(total)}</code> · تأییدشده: <code>${n(verified)}</code>`,
    `ثبت‌نامِ امروز: <code>${n(today)}</code>`,
    `معامله‌کرده در 24 ساعت: <code>${n(active24h)}</code>`,
  ].join('\n');
}

export function formatReports({ open, rows }) {
  if (!open) return '✅ <b>گزارش‌های کاربران</b>\n\nهیچ گزارشِ بازی نیست.';

  const lines = [`🆘 <b>${n(open)} گزارشِ باز</b>`, ''];
  for (const r of rows.slice(0, LIST_MAX)) {
    lines.push(
      `<code>${escapeHtml(r.trackingCode)}</code> · ${escapeHtml(r.page || '—')} · ${escapeHtml(clock(r.createdAt))}`,
      escapeHtml(String(r.message || '').slice(0, 200)),
      '',
    );
  }
  if (open > LIST_MAX) lines.push(`و ${n(open - LIST_MAX)} تای دیگر — پنل ادمین.`);
  lines.push('بستن: <code>/report &lt;کد&gt; done</code>');
  return lines.join('\n');
}

/**
 * ⚠️ عنوانِ حادثه متنِ خامِ خطای برنامه است و به‌تنهایی به کسی چیزی نمی‌گوید.
 * پس اول ترجمه‌ی آدمیزادش می‌آید (چه بخشی، چه اثری، چه علتی، حالا چه کنم) و
 * متنِ فنی *آخر* و کوتاه — برای وقتی که بخواهی همان را کپی کنی و بفرستی.
 */
const INCIDENT_DETAIL_MAX = 3;

export function formatIncidents({ total, rows }) {
  if (!total) return '✅ <b>حوادثِ سامانه</b>\n\nهیچ حادثه‌ی بازی نیست. همه‌چیز سرِ جایش است.';

  const mark = { CRITICAL: '🚨', HIGH: '⚠️', MEDIUM: 'ℹ️', LOW: 'ℹ️' };
  const lines = [
    `🩺 <b>${n(total)} حادثه‌ی باز</b>`,
    '',
    '<i>«حادثه» یعنی برنامه جایی به خطا خورده و خودش ثبتش کرده. لزوماً یعنی سایت خراب است، نه — پایین نوشته هرکدام چه اثری داشته.</i>',
    '',
  ];

  rows.slice(0, LIST_MAX).forEach((i, index) => {
    const p = plainIncident(i);
    lines.push(`${mark[i.severity] || 'ℹ️'} <b>${escapeHtml(p.area)}</b> — ${escapeHtml(p.severity)}`);

    if (index < INCIDENT_DETAIL_MAX) {
      lines.push(
        `چه شد: ${escapeHtml(p.cause)}`,
        `اثرش: ${escapeHtml(p.impact)}`,
        `حالا چه کنم: ${escapeHtml(p.action)}`,
      );
    }

    lines.push(
      `${n(i.occurrences)} بار · آخرین: ${escapeHtml(clock(i.lastSeenAt))}`,
      `<code>${escapeHtml(i.id)}</code>`,
      `<code>${escapeHtml(String(i.title || '').slice(0, 160))}</code>`,
      '',
    );
  });

  if (total > LIST_MAX) lines.push(`و ${n(total - LIST_MAX)} تای دیگر — پنل ادمین.`);
  lines.push('بستن: <code>/incident &lt;شناسه&gt; fixed</code>');
  return lines.join('\n');
}

/**
 * ⚠️ این فقط سرصفحه است — خودِ محتواها بعدش هرکدام در پیامِ *جداگانه* با
 * دکمه‌های خودشان می‌آیند.
 *
 * 🐛 نسخه‌ی اول یک فهرستِ متنی می‌داد و می‌گفت «پیامِ خودِ هر محتوا را بالاتر
 * پیدا کن» — ولی آن پیام فقط وقتی وجود داشت که برنامه‌ریزِ روزانه ساخته باشدش.
 * محتوایی که ادمین دستی از پنل تولید می‌کرد هیچ اعلانی نداشت، پس `/pending`
 * یک بن‌بست بود: می‌گفت چیزی منتظر است و هیچ راهی برای تأییدش نمی‌داد.
 */
export function formatPending(rows) {
  if (!rows.length) return '✅ <b>محتوای منتظرِ تأیید</b>\n\nچیزی منتظر نیست.';
  return `📣 <b>${n(rows.length)} محتوا منتظرِ تأیید</b>\n\nهرکدام را جدا می‌فرستم؛ دکمه‌ها زیرِ خودشان‌اند.`;
}

// ══════════════════════════════════════════════
// اجرا
// ══════════════════════════════════════════════

const DAY_MS = 24 * 60 * 60 * 1000;
const OPEN_INCIDENT = { in: ['NEW', 'INVESTIGATING'] };

/**
 * @param {{name: string, args: string}} parsed
 * @param {{getStatus?: () => object}} deps تزریق می‌شود چون سنجه‌های زنده در
 *   server/index.js زندگی می‌کنند و این ماژول نباید به موتور بازار وابسته شود.
 * @returns {Promise<{text: string, buttons?: Array}>}
 */
export async function runCommand({ name, args }, deps = {}) {
  switch (name) {
    // ⚠️ /start کیبوردِ دائمی می‌نشاند، /help فهرستِ متنی می‌دهد. یکی کردنشان
    // یعنی کاربر یا کیبورد نمی‌گیرد یا فهرست.
    case 'start':
      return startPanel();

    case 'help':
      return { text: helpText() };

    case 'm':
    case 'marketing':
      return marketingMenu();

    case 'status': {
      const snapshot = deps.getStatus?.();
      if (!snapshot) return { text: 'سنجه‌های زنده در دسترس نیست.' };
      return { text: formatStatus(snapshot) };
    }

    case 'users': {
      const since = new Date(Date.now() - DAY_MS);
      const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
      const [total, verified, today, recentTrades] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { isVerified: true } }),
        prisma.user.count({ where: { createdAt: { gte: dayStart } } }),
        // ⚠️ مدلِ User فیلدِ «آخرین فعالیت» ندارد. نزدیک‌ترین سیگنالِ واقعی،
        // معامله‌ی ثبت‌شده است — پس عنوانش هم دقیقاً همین را می‌گوید، نه «آنلاین».
        prisma.trade.findMany({
          where: { createdAt: { gte: since } }, select: { userId: true }, distinct: ['userId'],
        }),
      ]);
      return { text: formatUsers({ total, verified, today, active24h: recentTrades.length }) };
    }

    case 'reports': {
      const [open, rows] = await Promise.all([
        prisma.issueReport.count({ where: { status: 'open' } }),
        prisma.issueReport.findMany({
          where: { status: 'open' }, orderBy: { createdAt: 'desc' }, take: LIST_MAX,
        }),
      ]);
      return { text: formatReports({ open, rows }) };
    }

    case 'incidents': {
      const { total, incidents } = await listIncidents({ pageSize: LIST_MAX });
      const open = incidents.filter((i) => ['NEW', 'INVESTIGATING'].includes(i.status));
      const openTotal = await prisma.incident.count({ where: { status: OPEN_INCIDENT } });
      return { text: formatIncidents({ total: openTotal, rows: open.length ? open : incidents }) };
    }

    case 'pending': {
      const rows = await prisma.marketingContent.findMany({
        where: { status: { in: ['DRAFT', 'REVIEW'] } },
        orderBy: { createdAt: 'desc' },
        take: LIST_MAX,
        include: { channel: true },
      });
      // ⚠️ همان کارتی که `/marketing` می‌سازد، نه یک قالبِ دوم: دو نمایشِ
      // متفاوت برای یک چیز یعنی دو مجموعه دکمه که با اولین تغییر از هم جدا
      // می‌افتند. سرصفحه اول می‌رود تا ترتیبِ چت منطقی بماند.
      return { text: formatPending(rows), cards: rows.map(contentCard) };
    }

    case 'announce':
      return announce(args);

    case 'report':
      return closeReport(args);

    case 'incident':
      return closeIncident(args);

    default:
      return { text: unknownText(name) };
  }
}

async function announce(args) {
  if (!args) return { text: 'متنِ اعلان را بنویس: <code>/announce امشب از 2 تا 3 سرویس قطع است</code>\nخاموش کردن: <code>/announce off</code>' };

  if (args === 'off' || args === 'خاموش') {
    const { count } = await prisma.announcement.updateMany({ where: { active: true }, data: { active: false } });
    return { text: count ? '✅ اعلان خاموش شد.' : 'اعلانِ فعالی نبود.' };
  }

  // همان سقفِ پنل ادمین (routes/admin.js): عنوان ۸۰، متن ۴۰۰. عنوان از جمله‌ی
  // اول ساخته می‌شود تا ادمین در قطعی مجبور به نوشتنِ دو تکه نباشد.
  const body = args.slice(0, 400);
  const title = (body.split(/[.!?؟\n]/)[0] || body).trim().slice(0, 80) || 'اطلاعیه';

  // فقط یک اعلانِ فعال — دقیقاً همان قاعده‌ی پنل؛ دو نوار روی هم کاربر را گیج می‌کند.
  await prisma.announcement.updateMany({ where: { active: true }, data: { active: false } });
  await prisma.announcement.create({ data: { title, body, tone: 'warning', createdBy: 'telegram' } });

  return { text: `✅ اعلان روی سایت نشست.\n\n<b>${escapeHtml(title)}</b>\n${escapeHtml(body)}\n\nخاموش کردن: <code>/announce off</code>` };
}

async function closeReport(args) {
  const [code, verb] = args.split(/\s+/);
  if (!code || (verb && verb !== 'done')) return { text: 'شکلِ درست: <code>/report ABC123 done</code>' };

  const report = await prisma.issueReport.findUnique({ where: { trackingCode: code.toUpperCase() } });
  if (!report) return { text: `گزارشی با کدِ <code>${escapeHtml(code)}</code> پیدا نشد.` };
  if (report.status === 'resolved') return { text: 'این گزارش از قبل بسته بود.' };

  await prisma.issueReport.update({
    where: { id: report.id },
    data: { status: 'resolved', resolvedAt: new Date() },
  });
  return { text: `✅ گزارشِ <code>${escapeHtml(report.trackingCode)}</code> بسته شد.` };
}

async function closeIncident(args) {
  const [id, verb] = args.split(/\s+/);
  if (!id || (verb && verb !== 'fixed')) return { text: 'شکلِ درست: <code>/incident abc123 fixed</code>' };

  try {
    const updated = await updateIncidentStatus(id, { status: 'FIXED', actor: { phone: 'telegram' } });
    return { text: `✅ حادثه بسته شد: ${escapeHtml(updated.title)}` };
  } catch {
    // خطای Prisma برای رکوردِ نبوده هم همین‌جا می‌افتد؛ برای ادمین فرقی ندارد.
    return { text: `حادثه‌ای با شناسه‌ی <code>${escapeHtml(id)}</code> پیدا نشد.` };
  }
}
