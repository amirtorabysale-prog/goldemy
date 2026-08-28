/**
 * Goldemy — کلِ گردشِ کارِ مارکتینگ از داخلِ تلگرام
 *
 * تولید → بررسی → ویرایش → زمان‌بندی یا انتشارِ فوری، بدونِ باز کردنِ پنل.
 *
 * ⚠️ چرا این‌جا و نه یک بات جدا: همان `TELEGRAM_ALERT_CHAT_ID` و همان
 * وب‌هوک. هر بات فقط یک وب‌هوک دارد، پس بات دوم یعنی سرویسِ دوم.
 *
 * ⚠️ **حالت در خودِ پیام زندگی می‌کند، نه در حافظه‌ی سرور.** ویرایشِ متن و
 * زمانِ دلخواه هر دو با `force_reply` کار می‌کنند: پیامی می‌فرستیم که شناسه‌ی
 * محتوا در متنش هست، و وقتی ادمین رویش reply می‌زند، شناسه را از
 * `reply_to_message` بیرون می‌کشیم. یک نشستِ سمتِ سرور لازم نیست — که یعنی
 * ری‌استارتِ سرور وسطِ ویرایش هیچ‌چیز را خراب نمی‌کند.
 *
 * ⚠️ سقفِ ۶۴ بایتیِ callback_data: بلندترین چیزی که می‌سازیم `mk:sch:<cuid>`
 * است، حدودِ ۳۲ بایت. هر پیشوندِ تازه باید دوباره شمرده شود.
 */

import prisma from '../../config/db.js';
import { escapeHtml } from './adminNotify.js';
import { cardUrl } from '../../routes/marketingCard.js';
import { CONTENT_TYPES, CONTENT_TYPE_LABEL, CONTENT_TYPE_IDS } from '../marketing/contentTypes.js';
import { generateDrafts, reviseContent } from '../marketing/draftFactory.js';
import {
  publishContentNow, isAutomationEnabled, setAutomationEnabled,
} from '../marketing/scheduler.js';
import { nextTehranClockTime, tehranDateKey } from '../marketing/tehranTime.js';
import { INSTAGRAM_PREFIX } from '../marketing/approvalNotice.js';
import { listTopics, addTopic, deactivateTopic } from '../marketing/topics.js';
import { DEFAULT_FOOTER, TELEGRAM_CHANNEL } from '../marketing/brand.js';
import {
  DAY_NAMES, WEEK_ORDER, listPlan, upsertPlanSlot, removePlanSlot, clearPlanDay, planWarnings,
} from '../marketing/plan.js';
import { nextFromBatch } from '../marketing/draftFactory.js';

export const MK = {
  menu: 'mk:menu',
  genPick: 'mk:gen',
  channel: 'mk:ch:',
  type: 'mk:ty:',
  queue: 'mk:q',
  scheduled: 'mk:sq',
  toggle: 'mk:tog',
  approve: 'mk:ok:',
  now: 'mk:now:',
  edit: 'mk:ed:',
  when: 'mk:wh:',
  reject: 'mk:no:',
  show: 'mk:sh:',
  // ── موضوع‌ها ──
  // ⚠️ عمداً پیشوندِ هم نیستند. 'mk:tp' و 'mk:tpa' با === سالم بودند، ولی
  // اولین کسی که به startsWith تغییرشان بدهد، «افزودن» را داخلِ «فهرست»
  // می‌بلعد — بی‌هیچ خطایی.
  topics: 'mk:topics',
  topicAdd: 'mk:topic-add',
  topicOff: 'mk:topic-off:',
  // ── پنلِ اصلی ──
  home: 'mk:home',
  status: 'mk:st',
  reports: 'mk:rp',
  incidents: 'mk:in',
  users: 'mk:us',
  // ── تنظیمات ──
  settings: 'mk:settings',
  footerToggle: 'mk:footer-toggle',
  footerEdit: 'mk:footer-edit',
  footerDefault: 'mk:footer-default',
  // ── برنامه‌ی هفتگی ──
  // ⚠️ `mk:plan` با هیچ‌کدام از پیشوندهای زیر شروعِ مشترک ندارد (`mk:pla`
  // در برابر `mk:pch:`، `mk:pd:`، …) — همان دامی که بالاتر برای موضوع‌ها
  // توضیح داده شد.
  plan: 'mk:plan',
  planCh: 'mk:pch:',
  planDay: 'mk:pd:',
  planSet: 'mk:ps:',
  planOff: 'mk:poff:',
  planAdd: 'mk:pa:',
  planDel: 'mk:pdel:',
  // ── انتخابِ موضوع پیش از تولید ──
  genAuto: 'mk:go:',
  genCustom: 'mk:gc:',
  freeform: 'mk:free:',
};

/** برچسبِ درخواستِ reply — شناسه از همین متن دوباره خوانده می‌شود. */
const EDIT_TAG = '✏️ متنِ تازه را در پاسخِ همین پیام بفرست.';
const WHEN_TAG = '🕐 زمان را در پاسخِ همین پیام بفرست.';
const ID_MARK = 'شناسه: ';
/** نشانه‌ی درخواستِ موضوعِ تازه — مثلِ ID_MARK، حالت را در خودِ پیام نگه می‌دارد. */
const TOPIC_MARK = 'موضوعِ تازه';
/** درخواستِ «موضوعش را خودم می‌گویم»؛ بعدش `<channelId>:<TYPE>` می‌آید. */
const GEN_MARK = 'تولید: ';
/** درخواستِ ساعتِ انتشار؛ بعدش `<channelId>` می‌آید. */
/** نشانگرِ پرسشِ ساعتِ یک اسلات — قالبِ داخلش: <channelId>:<day>:<TYPE> */
const SLOT_MARK = 'اسلاتِ تازه: ';
/** «خودم می‌گویم چه بنویسد» — بدونِ انتخابِ قالب؛ بعدش `<channelId>` می‌آید. */
const FREE_MARK = 'آزاد: ';

const QUEUE_MAX = 8;
const PREVIEW = 350;

/**
 * ⚠️ کارت با عکس می‌رود، و کپشنِ عکس در تلگرام سقفِ ۱۰۲۴ نویسه دارد — نه ۴۰۹۶.
 * اگر رد شود، تلگرام کلِ ارسال را برمی‌گرداند و ادمین *هیچ* پیامی نمی‌گیرد،
 * نه پیامِ بریده. پس این‌جا کوتاه می‌شود، آن‌جا نه.
 */
const CAPTION_MAX = 1000;

const idLine = (contentId) => `\n<code>${ID_MARK}${contentId}</code>`;

/** شناسه را از پیامی که ادمین به آن reply زده بیرون می‌کشد. */
export function contentIdFromReply(text) {
  const m = String(text || '').match(new RegExp(`${ID_MARK}([A-Za-z0-9_-]{10,40})`));
  return m ? m[1] : null;
}

export function isEditPrompt(text) {
  return String(text || '').includes(EDIT_TAG);
}

export function isWhenPrompt(text) {
  return String(text || '').includes(WHEN_TAG);
}

// ══════════════════════════════════════════════
// منو
// ══════════════════════════════════════════════

/**
 * پنلِ اصلی — اولین چیزی که بعد از `/start` دیده می‌شود.
 *
 * ⚠️ هر دکمه به یک بخشِ *مشخص* می‌رود و از همان‌جا راهِ برگشت دارد. نسخه‌ی
 * قبلی فقط یک فهرستِ متنیِ دستورها بود؛ کسی که با گوشی کار می‌کند نباید
 * مجبور باشد `/incident abc123 fixed` تایپ کند.
 */
/**
 * پاسخِ `/start` — کیبوردِ دائمی را می‌نشاند.
 *
 * ⚠️ عمداً دکمه‌ی شیشه‌ای ندارد: تلگرام فقط یک reply_markup می‌پذیرد و اگر
 * دکمه‌های شیشه‌ای هم بدهیم، کیبورد اصلاً ننشیند. کیبورد *خودش* پنل است.
 */
export function startPanel() {
  return {
    text: [
      '🦉 <b>گلدمی</b>',
      '',
      'دکمه‌های پایینِ صفحه همیشه در دسترس‌اند.',
      'هر کدام را بزنی، همان بخش باز می‌شود.',
    ].join('\n'),
    keyboard: KEYBOARD,
  };
}

export async function homePanel() {
  const [drafts, openReports, openIncidents] = await Promise.all([
    prisma.marketingContent.count({ where: { status: { in: ['DRAFT', 'REVIEW'] } } }),
    prisma.issueReport.count({ where: { status: 'open' } }),
    prisma.incident.count({ where: { status: { in: ['NEW', 'INVESTIGATING'] } } }),
  ]);

  // ⚠️ عددِ روی دکمه فقط وقتی می‌آید که صفر نباشد. «(۰)» کنارِ هر دکمه، پنل را
  // شلوغ می‌کند و چشم را از آن یکی که واقعاً عدد دارد پرت می‌کند.
  const badge = (n) => (n ? ` (${n})` : '');

  return {
    text: [
      '🦉 <b>گلدمی</b>',
      '',
      'هر کاری را از همین‌جا می‌شود انجام داد.',
    ].join('\n'),
    buttons: [
      [{ text: '📣 مرکز بازاریابی', callbackData: MK.menu }],
      [
        { text: `📋 صف تأیید${badge(drafts)}`, callbackData: MK.queue },
        { text: '💡 موضوع‌ها', callbackData: MK.topics },
      ],
      [
        { text: '📊 وضعیت سامانه', callbackData: MK.status },
        { text: '👥 کاربران', callbackData: MK.users },
      ],
      [
        { text: `🆘 گزارش‌ها${badge(openReports)}`, callbackData: MK.reports },
        { text: `🩺 حوادث${badge(openIncidents)}`, callbackData: MK.incidents },
      ],
      [{ text: '⚙️ تنظیمات', callbackData: MK.settings }],
    ],
  };
}

const backHome = [{ text: '🏠 خانه', callbackData: MK.home }];

/**
 * کیبوردِ دائمیِ پایینِ چت.
 *
 * ⚠️ این با دکمه‌های شیشه‌ایِ زیرِ پیام فرق دارد و هر دو لازم‌اند: کیبورد
 * *همیشه* در دسترس است و برای رفتن به یک بخش به کار می‌آید؛ دکمه‌های شیشه‌ای
 * به یک پیامِ مشخص چسبیده‌اند و برای اقدام روی *همان* محتوا. اگر اقدام‌ها هم
 * روی کیبورد بیایند، معلوم نیست «تأیید» مالِ کدام پست است.
 *
 * ⚠️ فشردنِ دکمه‌ی کیبورد یک *پیامِ متنیِ معمولی* می‌فرستد، نه callback. پس
 * متنِ دکمه خودش کلید است و باید دقیقاً با آنچه اینجا نوشته شده یکی بماند.
 */
export const KEYBOARD = [
  ['📣 مرکز بازاریابی', '🆕 تولید محتوا'],
  ['📋 صف تأیید', '📅 زمان‌بندی‌شده'],
  ['💡 موضوع‌ها', '📊 وضعیت'],
  ['👥 کاربران', '🆘 گزارش‌ها'],
  ['📅 برنامه‌ی هفتگی', '⚙️ تنظیمات'],
];

/** متنِ دکمه‌ی کیبورد → همان اقدامی که دکمه‌ی شیشه‌ای‌اش انجام می‌دهد. */
const KEYBOARD_ACTION = {
  '📣 مرکز بازاریابی': MK.menu,
  '🆕 تولید محتوا': MK.genPick,
  '📋 صف تأیید': MK.queue,
  '📅 زمان‌بندی‌شده': MK.scheduled,
  '💡 موضوع‌ها': MK.topics,
  '📊 وضعیت': MK.status,
  '👥 کاربران': MK.users,
  '🆘 گزارش‌ها': MK.reports,
  '📅 برنامه‌ی هفتگی': MK.plan,
  '⚙️ تنظیمات': MK.settings,
};

/** @returns {string|null} کلیدِ اقدام، یا null اگر این متن دکمه‌ی کیبورد نیست. */
export function keyboardAction(text) {
  return KEYBOARD_ACTION[String(text || '').trim()] || null;
}

const FOOTER_MARK = 'امضای پست';

/**
 * تنظیماتِ سراسری — فعلاً فقط امضای پایینِ پست‌ها.
 *
 * ⚠️ پیش‌فرض خاموش است: امضای خالی بهتر از امضای اشتباه است، و کسی که هنوز
 * تنظیمش نکرده نباید ناگهان یک خطِ ناشناخته ته پست‌هایش ببیند.
 */
export async function settingsView() {
  const s = await prisma.marketingSetting.findUnique({ where: { id: 'global' } });
  const on = Boolean(s?.footerEnabled && s?.footerText);

  const lines = [
    '⚙️ <b>تنظیمات</b>',
    '',
    `امضای پایینِ پست‌ها: ${on ? '<b>روشن</b>' : 'خاموش'}`,
    '',
    s?.footerText ? escapeHtml(s.footerText) : '<i>هنوز امضایی تعریف نشده.</i>',
  ];

  // ⚠️ هشدارِ آیدیِ غریبه. `@goldemy` یک بار به‌عنوانِ *مثال* در متنِ راهنما
  // نوشته شد و پای پست‌ها نشست؛ آن آیدی مالِ ما نیست. تا وقتی امضا اشتباه
  // است، این خط باید دیده شود — نه اینکه فقط مثالِ راهنما درست شود و امضای
  // نشسته سرِ جایش بماند.
  if (wrongHandle(s?.footerText)) {
    lines.push('', `⚠️ در امضا آیدی‌ای هست که مالِ ما نیست. آیدیِ کانال <code>${TELEGRAM_CHANNEL}</code> است.`);
  }

  lines.push('', 'می‌توانی لینکِ سایت، کانال یا هر آدرسِ دیگری بگذاری. به همه‌ی پست‌ها اضافه می‌شود.');

  return {
    text: lines.join('\n'),
    buttons: [
      [{
        text: on ? '⏸ خاموش کردن امضا' : '▶️ روشن کردن امضا',
        callbackData: MK.footerToggle,
      }],
      [{ text: '✨ امضای پیشنهادی', callbackData: MK.footerDefault }],
      [{ text: '✏️ نوشتنِ امضا', callbackData: MK.footerEdit }],
      backHome,
    ],
  };
}

/** آیدیِ تلگرامی در امضا که آیدیِ کانالِ ما نیست. */
export function wrongHandle(footerText) {
  const handles = String(footerText || '').match(/@[A-Za-z0-9_]{4,}/g) || [];
  return handles.some((h) => h.toLowerCase() !== TELEGRAM_CHANNEL.toLowerCase());
}

export async function topicsView() {
  const rows = await listTopics({ limit: 12 });

  // ⚠️ این توضیح هر بار می‌آید و کوتاه نمی‌شود. «موضوع» و «قالب» دو چیزِ
  // جدا هستند و بدونِ گفتنش، این بخش شبیه نسخه‌ی دومِ «نوعِ محتوا» به نظر
  // می‌رسد و کسی نمی‌فهمد به چه دردی می‌خورد.
  const WHAT_IS_IT = [
    '<b>موضوع = پست درباره‌ی چه چیزی باشد.</b>',
    '(قالبِ پست — خبر، کوییز، نکته — چیزِ دیگری است و موقعِ تولید انتخاب می‌شود.)',
    '',
    'این فهرست فقط یک بانکِ ایده است: هر وقت موقعِ تولید بزنی «🎲 خودت انتخاب کن»،',
    'کم‌استفاده‌ترینِ همین فهرست برداشته می‌شود تا کانال دورِ دو سه ایده نچرخد.',
    '',
    '⚠️ برای موضوعِ دلخواه <b>لازم نیست اینجا اضافه‌اش کنی</b> — موقعِ تولید',
    '«✍️ موضوعش را خودم می‌گویم» را بزن و همان‌جا بنویس.',
  ];

  if (!rows.length) {
    return {
      text: ['💡 <b>موضوع‌ها</b>', '', ...WHAT_IS_IT, '', 'هنوز موضوعی در فهرست نیست.'].join('\n'),
      buttons: [[{ text: '➕ افزودن موضوع', callbackData: MK.topicAdd }], backHome],
    };
  }

  const total = await prisma.marketingTopic.count({ where: { isActive: true } });
  const lines = [`💡 <b>بانکِ موضوع</b> — ${total} تا`, '', ...WHAT_IS_IT, '',
    `<i>${rows.length} تای کم‌استفاده‌تر:</i>`, ''];
  for (const t of rows) {
    lines.push(`• ${escapeHtml(t.title)}`
      + ` <i>${escapeHtml(t.type ? (CONTENT_TYPE_LABEL[t.type] || t.type) : 'همه')}</i>`
      + (t.useCount ? ` · ${t.useCount}×` : ''));
  }

  return {
    text: lines.join('\n'),
    buttons: [
      [{ text: '➕ افزودن موضوع', callbackData: MK.topicAdd }],
      // حذف با دکمه‌ی هر موضوع، پنل را به بیست ردیف دکمه تبدیل می‌کند. سه‌تای
      // پرمصرف‌ترین کافی است؛ بقیه از پنل ادمین.
      ...rows.slice(0, 3).map((t) => [{
        text: `🗑 ${t.title.slice(0, 34)}`, callbackData: MK.topicOff + t.id,
      }]),
      backHome,
    ],
  };
}

export async function marketingMenu() {
  const [drafts, scheduled, on] = await Promise.all([
    prisma.marketingContent.count({ where: { status: { in: ['DRAFT', 'REVIEW'] } } }),
    prisma.marketingContent.count({ where: { status: 'SCHEDULED' } }),
    isAutomationEnabled(),
  ]);

  return {
    text: [
      '📣 <b>مرکز بازاریابی</b>',
      '',
      `پیش‌نویسِ منتظر: <code>${drafts}</code>`,
      `زمان‌بندی‌شده: <code>${scheduled}</code>`,
      `اتوماسیونِ خودکار: ${on ? 'روشن' : '<b>خاموش</b>'}`,
    ].join('\n'),
    buttons: [
      [{ text: '🆕 تولید محتوا', callbackData: MK.genPick }],
      [
        { text: `📋 صف تأیید (${drafts})`, callbackData: MK.queue },
        { text: `📅 زمان‌بندی‌شده (${scheduled})`, callbackData: MK.scheduled },
      ],
      [{ text: '📅 برنامه‌ی هفتگی', callbackData: MK.plan }],
      [{ text: on ? '⏸ خاموش کردن اتوماسیون' : '▶️ روشن کردن اتوماسیون', callbackData: MK.toggle }],
      [{ text: '💡 موضوع‌ها', callbackData: MK.topics }, { text: '🏠 خانه', callbackData: MK.home }],
    ],
  };
}

export async function channelPicker() {
  const channels = await prisma.marketingChannel.findMany({
    where: { isActive: true }, orderBy: { name: 'asc' }, take: 10,
  });
  if (!channels.length) {
    return {
      text: 'هیچ کانالِ فعالی نیست. اول از پنل ادمین یک کانال بساز.',
      buttons: [backHome],
    };
  }
  return {
    text: '🆕 <b>تولید محتوا</b>\n\nبرای کدام کانال؟',
    buttons: [
      ...channels.map((c) => [{ text: c.name || c.slug, callbackData: MK.channel + c.id }]),
      [{ text: '↩️ برگرد', callbackData: MK.menu }],
    ],
  };
}

/**
 * 🐛 نسخه‌ی اول فقط شش نوع از دوازده‌تا را نشان می‌داد، با این استدلال که
 * دوازده دکمه در گوشی نصفِ صفحه را می‌گیرد. نتیجه‌اش این شد که کوییز،
 * نظرسنجی، اطلاعیه، آپدیتِ سایت، آمار و تعامل — که کدشان کاملاً آماده بود —
 * از بات اصلاً قابلِ ساخت نبودند. شش ردیفِ دکمه ارزشِ نصف شدنِ محصول را نداشت.
 */
/**
 * ⚠️ ترتیب عمدی است، نه ترتیبِ `CONTENT_TYPES`: گلدمی تازه شروع کرده و یک
 * کانالِ نو اول باید بگوید چیست. معرفی محصول و اخبار بالای فهرست می‌مانند و
 * `tests/telegramMarketing.test.js` نگهبانِ همین است.
 *
 * ⚠️ ولی *همه‌شان* هستند — این فهرست باید همیشه پوشش کاملِ `CONTENT_TYPE_IDS`
 * باشد، وگرنه همان باگ برمی‌گردد.
 */
const TYPE_ORDER = ['PRODUCT_FEATURE', 'MARKET_NEWS', 'EDUCATIONAL', 'HUGO_TIP'];
export const BOT_TYPES = [
  ...TYPE_ORDER.filter((t) => CONTENT_TYPE_IDS.includes(t)),
  ...CONTENT_TYPE_IDS.filter((t) => !TYPE_ORDER.includes(t)),
];

// ══════════════════════════════════════════════
// برنامه‌ی هفتگی
// ══════════════════════════════════════════════

const activeChannels = () => prisma.marketingChannel.findMany({
  where: { isActive: true }, orderBy: { name: 'asc' }, take: 10,
});

/**
 * ورودیِ بخشِ برنامه.
 *
 * ⚠️ با یک کانال، انتخابِ کانال یک صفحه‌ی اضافیِ بی‌معناست — مستقیم می‌رود
 * داخل. با چندتا، اول باید معلوم شود کدام.
 */
export async function planEntry() {
  const channels = await activeChannels();
  if (!channels.length) {
    return { text: 'هیچ کانالِ فعالی نیست. اول از پنل ادمین یک کانال بساز.', buttons: [backHome] };
  }
  if (channels.length === 1) return planView(channels[0]);

  return {
    text: '📅 <b>برنامه‌ی هفتگی</b>\n\nبرای کدام کانال؟',
    buttons: [
      ...channels.map((c) => [{ text: c.name || c.slug, callbackData: MK.planCh + c.id }]),
      [{ text: '↩️ منو', callbackData: MK.menu }],
    ],
  };
}

/**
 * ⚠️ متنِ «چطور کار می‌کند» عمداً اینجاست و نه در یک صفحه‌ی راهنمای جدا:
 * جدولِ `MarketingPlanItem` از روزِ اول وجود داشت و هیچ‌وقت پر نشد، چون هیچ
 * جای محصول نمی‌گفت که این کلید بدونِ برنامه هیچ کاری نمی‌کند.
 */
export async function planView(channel) {
  const [plan, on] = await Promise.all([listPlan(channel.id), isAutomationEnabled()]);
  const warnings = planWarnings(plan, channel);

  const lines = [
    `📅 <b>برنامه‌ی هفتگی</b> — ${escapeHtml(channel.name || channel.slug)}`,
    '',
    '<b>چطور کار می‌کند</b>',
    '۱. هر روز هرچند اسلات که خواستی می‌گذاری — هرکدام با نوع و ساعتِ خودش.',
    '۲. گلدمی سرِ وقتِ هر اسلات محتوا را می‌سازد و همین‌جا می‌فرستد.',
    '۳. تو «✅ زمان‌بندی» را می‌زنی و سرِ ساعتِ همان اسلات منتشر می‌شود.',
    '',
    `اتوماسیون: ${on ? '<b>روشن</b>' : '<b>خاموش</b> — تا روشن نشود هیچ‌کدامِ اینها اجرا نمی‌شود'}`,
    `سقفِ روزانه: <code>${channel.maxPostsPerDay ?? 3}</code> پست`,
  ];

  // ⚠️ تناقضِ «اسلات بیشتر از سقفِ انتشار» باید دیده شود. بدونِ این، ادمین شش
  // اسلات می‌گذارد، شش پیش‌نویس می‌بیند و بعد سه‌تا منتشر می‌شوند — بی‌توضیح.
  if (warnings.length) {
    lines.push('', '⚠️ <b>هشدار</b>', ...warnings.map((w) => `• ${escapeHtml(w)}`));
  }
  lines.push('', 'روی هر روز بزن تا اسلات‌هایش را ببینی:');

  return {
    text: lines.join('\n'),
    buttons: [
      ...WEEK_ORDER.map((d) => {
        const slots = (plan[d] || []).filter((x) => x.isActive);
        const label = slots.length ? slots.map((x) => x.timeOfDay).join(' · ') : '—';
        return [{ text: `${DAY_NAMES[d]} · ${label}`, callbackData: `${MK.planDay}${channel.id}:${d}` }];
      }),
      [{ text: on ? '⏸ خاموش کردن اتوماسیون' : '▶️ روشن کردن اتوماسیون', callbackData: MK.toggle }],
      [{ text: '↩️ منو', callbackData: MK.menu }],
    ],
  };
}

/** اسلات‌های یک روز — هرکدام قابلِ برداشتن، به‌علاوه‌ی افزودنِ اسلاتِ تازه. */
export async function planDayView(channelId, day) {
  const plan = await listPlan(channelId);
  const slots = (plan[day] || []).filter((x) => x.isActive);

  const rows = slots.map((x) => [{
    text: `❌ ${x.timeOfDay} · ${CONTENT_TYPE_LABEL[x.contentType] || x.contentType}`,
    callbackData: MK.planDel + x.id,
  }]);
  rows.push([{ text: '➕ افزودن اسلات', callbackData: `${MK.planAdd}${channelId}:${day}` }]);
  if (slots.length) {
    rows.push([{ text: '🗑 پاک کردنِ کلِ این روز', callbackData: `${MK.planOff}${channelId}:${day}` }]);
  }
  rows.push([{ text: '↩️ برگرد', callbackData: MK.planCh + channelId }]);

  const body = slots.length
    ? slots.map((x) => `• <code>${x.timeOfDay}</code> — ${escapeHtml(CONTENT_TYPE_LABEL[x.contentType] || x.contentType)}`).join('\n')
    : 'هیچ اسلاتی ندارد — این روز چیزی ساخته نمی‌شود.';

  return {
    text: `📅 <b>${DAY_NAMES[day]}</b>\n\n${body}\n\nروی هر اسلات بزنی، برداشته می‌شود.`,
    buttons: rows,
  };
}

/** نوعِ اسلاتِ تازه — قدمِ بعدش پرسیدنِ ساعت است. */
export function planTypePicker(channelId, day) {
  const rows = [];
  for (let i = 0; i < BOT_TYPES.length; i += 2) {
    rows.push(BOT_TYPES.slice(i, i + 2).map((t) => ({
      text: CONTENT_TYPE_LABEL[t] || t,
      callbackData: `${MK.planSet}${channelId}:${day}:${t}`,
    })));
  }
  rows.push([{ text: '↩️ برگرد', callbackData: `${MK.planDay}${channelId}:${day}` }]);

  return {
    text: `📅 <b>${DAY_NAMES[day]}</b>\n\nاسلاتِ تازه چه نوع محتوایی باشد؟`,
    buttons: rows,
  };
}

// ══════════════════════════════════════════════
// انتخابِ موضوع پیش از تولید
// ══════════════════════════════════════════════

/**
 * ⚠️ موضوع دیگر تحمیلی نیست. تا امروز تولید یک‌راست از فهرستِ آماده
 * برمی‌داشت و هیچ راهی نبود که ادمین بگوید «امروز درباره‌ی *این* بنویس» —
 * باید اول موضوع را به فهرست اضافه می‌کرد، بعد امیدوار می‌بود نوبتش برسد.
 */
export async function topicGate(channelId, type) {
  const suggestions = await listTopics({ type, limit: 6 });

  const lines = [
    `🆕 <b>${escapeHtml(CONTENT_TYPE_LABEL[type] || type)}</b>`,
    '',
    'موضوعش را خودت می‌گویی، یا بگذارم خودم از فهرست بردارم؟',
  ];
  if (suggestions.length) {
    lines.push('', '<i>چند پیشنهاد از فهرست:</i>');
    for (const t of suggestions) lines.push(`• ${escapeHtml(t.title)}`);
  }

  return {
    text: lines.join('\n'),
    buttons: [
      [{ text: '✍️ موضوعش را خودم می‌گویم', callbackData: `${MK.genCustom}${channelId}:${type}` }],
      [{ text: '🎲 خودت انتخاب کن', callbackData: `${MK.genAuto}${channelId}:${type}` }],
      [{ text: '↩️ برگرد', callbackData: MK.channel + channelId }],
    ],
  };
}

/** `<channelId>:<TYPE>` را از پیامی که ادمین به آن reply زده بیرون می‌کشد. */
export function genTargetFromReply(text) {
  const m = String(text || '').match(new RegExp(`${GEN_MARK}([A-Za-z0-9_-]{10,40}):([A-Z_]{3,30})`));
  return m ? { channelId: m[1], type: m[2] } : null;
}

/**
 * دو انتخابِ متفاوت که مدام با هم اشتباه گرفته می‌شدند:
 *
 * - **قالب** (همین صفحه) = پست چه *شکلی* باشد — کوییز، خبر، نکته، اطلاعیه.
 * - **موضوع** (صفحه‌ی بعد) = پست درباره‌ی *چه چیزی* باشد.
 *
 * ⚠️ متنِ صفحه این را صریح می‌گوید. نسخه‌ی قبلی فقط می‌پرسید «چه نوع
 * محتوایی؟» و بعد بی‌آنکه چیزی بپرسد موضوع را خودش از فهرست برمی‌داشت — پس
 * ادمین اصلاً نمی‌فهمید موضوعی هم در کار بوده، و «💡 موضوع‌ها» در منو برایش
 * یک بخشِ بی‌ربط بود.
 */
export function typePicker(channelId) {
  const rows = [];
  for (let i = 0; i < BOT_TYPES.length; i += 2) {
    rows.push(BOT_TYPES.slice(i, i + 2).map((t) => ({
      text: CONTENT_TYPE_LABEL[t] || t,
      callbackData: `${MK.type}${channelId}:${t}`,
    })));
  }
  // ⚠️ راهِ فرار از فهرست، *بالای* فهرست نیست ولی هست: کسی که دقیقاً می‌داند
  // چه می‌خواهد نباید مجبور باشد اول قالبش را از دوازده‌تا حدس بزند.
  rows.push([{ text: '✍️ خودم می‌گویم چه بنویسد', callbackData: MK.freeform + channelId }]);
  rows.push([{ text: '↩️ برگرد', callbackData: MK.menu }]);

  return {
    text: [
      '🆕 <b>تولید محتوا</b>',
      '',
      '<b>قالبِ پست</b> را انتخاب کن — یعنی پست چه شکلی باشد.',
      'موضوعش را صفحه‌ی بعد می‌پرسم.',
      '',
      'یا اگر دقیقاً می‌دانی چه می‌خواهی، «✍️ خودم می‌گویم» را بزن و آزاد بنویس.',
    ].join('\n'),
    buttons: rows,
  };
}

/**
 * قالب را از متنِ آزادِ ادمین حدس می‌زند.
 *
 * ⚠️ حدس است و همان‌طور هم اعلام می‌شود. هدف این نیست که همیشه درست حدس
 * بزند؛ این است که ادمین پیش از نوشتنِ حرفش مجبور نباشد از یک فهرستِ
 * دوازده‌تایی انتخاب کند. اگر اشتباه حدس زد، پیش‌نویس همان‌جا قابلِ ویرایش است.
 */
const TYPE_HINTS = [
  [/کوییز|آزمون|چند گزینه/, 'QUIZ'],
  [/نظرسنج|رأی‌گیری|رای‌گیری/, 'POLL'],
  [/اطلاعیه|به اطلاع|اعلام می/, 'ANNOUNCEMENT'],
  [/آپدیت|به‌روزرسانی|نسخه‌ی جدید|قابلیتِ تازه|قابلیت تازه/, 'RELEASE_NOTE'],
  [/خبر|اونس|دلار|فدرال|بازار امروز|قیمت امروز/, 'MARKET_NEWS'],
  [/ریسک|حد ضرر|حد سود|اندازه‌ی پوزیشن|اهرم|مارجین/, 'RISK_MANAGEMENT'],
  [/روان|ترس|طمع|انتقام|احساس|استرس|صبر/, 'PSYCHOLOGY'],
  [/آمار|چند کاربر|این هفته چند/, 'GOLDEMY_STATS'],
  [/نظرت|تجربه‌ات|شما چه|بگو ببینم/, 'ENGAGEMENT'],
  [/گلدمی|سایت|میدان تصمیم|ترمینال|مسیر آموزش|شبیه‌ساز|هوگو/, 'PRODUCT_FEATURE'],
  [/نکته|یادت باشد|هیچ‌وقت|همیشه/, 'HUGO_TIP'],
];

export function guessType(text) {
  const hit = TYPE_HINTS.find(([re]) => re.test(String(text || '')));
  return hit ? hit[1] : 'EDUCATIONAL';
}

// ══════════════════════════════════════════════
// کارتِ یک محتوا
// ══════════════════════════════════════════════

const STATUS_LABEL = {
  DRAFT: 'پیش‌نویس', REVIEW: 'در بررسی', APPROVED: 'تأییدشده',
  SCHEDULED: 'زمان‌بندی‌شده', PUBLISHING: 'در حالِ انتشار',
  PUBLISHED: 'منتشرشده', FAILED: 'ناموفق', CANCELLED: 'لغوشده',
};

const clock = (d) => (d
  ? new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
      timeZone: 'Asia/Tehran', dateStyle: 'short', timeStyle: 'short',
    }).format(new Date(d))
  : null);

/** یک محتوا با همه‌ی دکمه‌هایش. متنِ خالص — فرستادنش کارِ فراخوان است. */
export function contentCard(content) {
  const quality = content.qualityScore;
  const issues = Array.isArray(content.qualityIssues) ? content.qualityIssues : [];

  const lines = [
    `<b>${escapeHtml(content.title || '—')}</b>`,
    `${escapeHtml(CONTENT_TYPE_LABEL[content.type] || content.type)}`
    + ` · ${escapeHtml(content.channel?.name || content.channel?.slug || '—')}`
    + ` · ${escapeHtml(STATUS_LABEL[content.status] || content.status)}`
    + (quality != null ? ` · کیفیت <code>${quality}</code>` : ''),
  ];

  if (content.scheduledAt) lines.push(`زمانِ انتشار: <code>${escapeHtml(clock(content.scheduledAt))}</code>`);
  // ⚠️ ایرادهای کیفیت *قبل* از متن می‌آیند. اگر پایین بیایند، در پیامِ بلند
  // دیده نمی‌شوند — و همان چیزی‌اند که باید پیش از تأیید خوانده شوند.
  if (issues.length) lines.push('', `⚠️ ${issues.map((i) => escapeHtml(i.message || i)).join(' · ')}`);

  const body = String(content.body || '');
  lines.push('', escapeHtml(body.length > PREVIEW ? `${body.slice(0, PREVIEW)}…` : body));
  if (content.cta) lines.push('', `↩️ ${escapeHtml(content.cta)}`);

  const decided = ['PUBLISHED', 'PUBLISHING', 'CANCELLED'].includes(content.status);
  const buttons = decided ? [] : [
    [
      { text: '✅ زمان‌بندی', callbackData: MK.approve + content.id },
      { text: '⚡ انتشار فوری', callbackData: MK.now + content.id },
    ],
    [
      { text: '✏️ ویرایش', callbackData: MK.edit + content.id },
      { text: '🕐 زمان دلخواه', callbackData: MK.when + content.id },
    ],
    [
      { text: '📸 اینستاگرام', callbackData: INSTAGRAM_PREFIX + content.id },
      { text: '❌ رد', callbackData: MK.reject + content.id },
    ],
  ];

  // ⚠️ خطِ شناسه *بعد* از بریدن اضافه می‌شود. اگر پیش از آن اضافه شود، برشِ
  // کپشن همان خط را می‌خورد — و چون کلِ ویرایش و زمان‌بندی شناسه را از همین
  // متن بازمی‌خوانند، دکمه‌هایشان بی‌صدا از کار می‌افتادند.
  const idText = idLine(content.id);
  const text = clampCaption(lines.join('\n'), idText.length) + idText;

  // ⚠️ همان تصویری که واقعاً منتشر می‌شود، نه یک پیش‌نمایشِ تقریبی: هر دو از
  // `cardUrl` می‌آیند. اگر PUBLIC_URL نباشد، عکس نیست و کارت متنی می‌ماند —
  // همان‌طور که خودِ پست هم بی‌عکس منتشر می‌شود.
  return { text, buttons, photoUrl: cardUrl(content.id) };
}

/**
 * بریدن بدونِ شکستنِ تگِ HTML — تگِ نیمه، ارسال را با خطای entity parsing رد
 * می‌کند. `<code>` شناسه آخرِ متن است، پس اگر برش لازم شد، از وسطِ *متن* برش
 * می‌خورد نه از انتها.
 */
function clampCaption(text, reserved = 0) {
  const limit = CAPTION_MAX - reserved;
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const lastOpen = cut.lastIndexOf('<');
  const lastClose = cut.lastIndexOf('>');
  return `${lastOpen > lastClose ? cut.slice(0, lastOpen) : cut}…`;
}

// ══════════════════════════════════════════════
// زمان
// ══════════════════════════════════════════════

/**
 * `20:30` یا `1405-06-05 20:30` → Date
 *
 * ⚠️ ساعتِ تنها یعنی «نزدیک‌ترین باری که ساعت به آن می‌رسد» — اگر امروز گذشته،
 * فردا. کاربری که ساعتِ ۹ صبح را شب می‌نویسد، منظورش فردا صبح است نه
 * دیروز.
 */
export function parseWhen(raw) {
  const text = String(raw || '').trim().replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

  const hhmm = text.match(/^(\d{1,2}):(\d{2})$/);
  if (hhmm) {
    const h = Number(hhmm[1]);
    const m = Number(hhmm[2]);
    if (h > 23 || m > 59) return null;
    return nextTehranClockTime(`${String(h).padStart(2, '0')}:${hhmm[2]}`);
  }

  const mins = text.match(/^\+(\d{1,4})$/);
  if (mins) return new Date(Date.now() + Number(mins[1]) * 60_000);

  return null;
}

export const WHEN_HELP = 'مثل <code>20:30</code> برای نزدیک‌ترین ساعت، یا <code>+45</code> برای ۴۵ دقیقه‌ی دیگر.';

// ══════════════════════════════════════════════
// اجرای دکمه‌ها
// ══════════════════════════════════════════════

const load = (id) => prisma.marketingContent.findUnique({ where: { id }, include: { channel: true } });

/**
 * @returns {Promise<{toast: string, replace?: {text, buttons}, send?: {text, buttons}, forceReply?: string}>}
 *   `replace` همان پیام را عوض می‌کند، `send` پیامِ تازه می‌فرستد.
 */
export async function handleMarketingCallback(data, actor, deps = {}) {
  if (data === MK.home) return { toast: '', replace: await homePanel() };
  if (data === MK.menu) return { toast: '', replace: await marketingMenu() };
  if (data === MK.topics) return { toast: '', replace: await topicsView() };

  if (data === MK.topicAdd) {
    return {
      toast: '',
      forceReply: 'موضوعِ تازه را در پاسخِ همین پیام بنویس.\n'
        + 'مثل: <code>معرفی میدان تصمیم برای تازه‌کارها</code>\n'
        + `<code>${TOPIC_MARK}</code>`,
    };
  }

  if (data.startsWith(MK.topicOff)) {
    await deactivateTopic(data.slice(MK.topicOff.length));
    return { toast: 'برداشته شد.', replace: await topicsView() };
  }

  if (data === MK.settings) return { toast: '', replace: await settingsView() };

  if (data === MK.footerToggle) {
    const s = await prisma.marketingSetting.findUnique({ where: { id: 'global' } });
    if (!s?.footerText) return { toast: 'اول امضا را بنویس.', replace: await settingsView() };

    await prisma.marketingSetting.update({
      where: { id: 'global' }, data: { footerEnabled: !s.footerEnabled },
    });
    return { toast: s.footerEnabled ? 'خاموش شد.' : 'روشن شد.', replace: await settingsView() };
  }

  if (data === MK.footerDefault) {
    await prisma.marketingSetting.upsert({
      where: { id: 'global' },
      create: { id: 'global', footerText: DEFAULT_FOOTER, footerEnabled: true },
      update: { footerText: DEFAULT_FOOTER, footerEnabled: true },
    });
    return { toast: 'امضا روی نشانی‌های رسمی تنظیم شد.', replace: await settingsView() };
  }

  if (data === MK.footerEdit) {
    return {
      toast: '',
      forceReply: 'امضای پایینِ پست‌ها را در پاسخِ همین پیام بنویس.\n\n'
        // ⚠️ مثال از `brand.js` می‌آید، نه رشته‌ی دستی. نسخه‌ی اول اینجا
        // `@goldemy` نوشته بود، ادمین همان را کپی کرد، و آیدیِ یک غریبه پای
        // هر پستِ کانال امضا شد.
        + `مثال:\n<code>${escapeHtml(DEFAULT_FOOTER)}</code>\n\n`
        + 'برای پاک کردنش، یک خطِ تیره بفرست: <code>-</code>\n'
        + `<code>${FOOTER_MARK}</code>`,
    };
  }

  // ── بخش‌های عملیاتی، همان داده‌ی دستورهای متنی ولی دکمه‌ای ──
  if (data === MK.status || data === MK.users || data === MK.reports || data === MK.incidents) {
    const name = { [MK.status]: 'status', [MK.users]: 'users', [MK.reports]: 'reports', [MK.incidents]: 'incidents' }[data];
    // ⚠️ از همان runCommand رد می‌شود، نه یک نسخه‌ی دوم: دکمه و دستور باید
    // دقیقاً یک چیز را نشان بدهند، وگرنه روزی از هم جدا می‌افتند.
    const { runCommand } = await import('./telegramCommands.js');
    const out = await runCommand({ name, args: '' }, deps);
    return { toast: '', replace: { text: out.text, buttons: [backHome] }, cards: out.cards };
  }
  if (data === MK.genPick) return { toast: '', replace: await channelPicker() };
  if (data === MK.queue) return { toast: '', replace: await queueView(['DRAFT', 'REVIEW']) };
  if (data === MK.scheduled) return { toast: '', replace: await queueView(['SCHEDULED']) };

  if (data === MK.toggle) {
    const next = !(await isAutomationEnabled());
    await setAutomationEnabled(next, { id: actor, phone: actor });
    return { toast: next ? 'روشن شد.' : 'خاموش شد.', replace: await marketingMenu() };
  }

  if (data.startsWith(MK.channel)) {
    return { toast: '', replace: typePicker(data.slice(MK.channel.length)) };
  }

  // ── برنامه‌ی هفتگی ──
  if (data === MK.plan) return { toast: '', replace: await planEntry() };

  if (data.startsWith(MK.planCh)) {
    const channel = await prisma.marketingChannel.findUnique({ where: { id: data.slice(MK.planCh.length) } });
    return channel ? { toast: '', replace: await planView(channel) } : { toast: 'کانال پیدا نشد.' };
  }

  if (data.startsWith(MK.planDay)) {
    const [channelId, day] = data.slice(MK.planDay.length).split(':');
    return { toast: '', replace: await planDayView(channelId, Number(day)) };
  }

  if (data.startsWith(MK.planAdd)) {
    const [channelId, day] = data.slice(MK.planAdd.length).split(':');
    return { toast: '', replace: planTypePicker(channelId, Number(day)) };
  }

  // نوع که انتخاب شد، ساعت را می‌پرسد — اسلات تا رسیدنِ ساعت ساخته نمی‌شود.
  if (data.startsWith(MK.planSet)) {
    const [channelId, day, type] = data.slice(MK.planSet.length).split(':');
    if (!CONTENT_TYPE_IDS.includes(type)) return { toast: 'نوعِ نامعتبر.' };
    return {
      toast: '',
      forceReply: `ساعتِ این اسلات را در پاسخِ همین پیام بنویس — مثل <code>09:00</code>\n`
        + `<code>${SLOT_MARK}${channelId}:${day}:${type}</code>`,
    };
  }

  if (data.startsWith(MK.planDel)) {
    const item = await prisma.marketingPlanItem.findUnique({ where: { id: data.slice(MK.planDel.length) } });
    if (!item) return { toast: 'این اسلات دیگر نیست.' };
    await removePlanSlot(item.id);
    return {
      toast: `${item.timeOfDay} برداشته شد.`,
      replace: await planDayView(item.channelId, item.dayOfWeek),
    };
  }

  if (data.startsWith(MK.planOff)) {
    const [channelId, day] = data.slice(MK.planOff.length).split(':');
    await clearPlanDay(channelId, Number(day));
    const channel = await prisma.marketingChannel.findUnique({ where: { id: channelId } });
    return { toast: `${DAY_NAMES[Number(day)]} برداشته شد.`, replace: await planView(channel) };
  }


  // ── تولید ──
  if (data.startsWith(MK.type)) {
    const [channelId, type] = data.slice(MK.type.length).split(':');
    if (!CONTENT_TYPE_IDS.includes(type)) return { toast: 'نوعِ نامعتبر.' };
    return { toast: '', replace: await topicGate(channelId, type) };
  }

  if (data.startsWith(MK.genAuto)) {
    const [channelId, type] = data.slice(MK.genAuto.length).split(':');
    return generateFlow(channelId, type, actor);
  }

  if (data.startsWith(MK.freeform)) {
    return {
      toast: '',
      forceReply: 'بگو چه بنویسد — هرچه بخواهی، آزاد.\n\n'
        + 'مثل: <code>یک کوییز درباره‌ی تفاوت مظنه و گرم آبشده</code>\n'
        + 'یا: <code>چرا وقتی طلا می‌ریزد همه یادِ دلار می‌افتند</code>\n\n'
        + '<i>قالبش را خودم از روی همین جمله حدس می‌زنم.</i>\n'
        + `<code>${FREE_MARK}${data.slice(MK.freeform.length)}</code>`,
    };
  }

  if (data.startsWith(MK.genCustom)) {
    const [channelId, type] = data.slice(MK.genCustom.length).split(':');
    return {
      toast: '',
      forceReply: 'موضوعش را در پاسخِ همین پیام بنویس — هرچه بخواهی، لازم نیست از فهرست باشد.\n\n'
        + 'مثل: <code>چرا وقتی طلا می‌ریزد همه یادِ دلار می‌افتند</code>\n'
        + `<code>${GEN_MARK}${channelId}:${type}</code>`,
    };
  }

  if (data.startsWith(MK.show)) {
    const content = await load(data.slice(MK.show.length));
    return content
      ? { toast: '', send: contentCard(content) }
      : { toast: 'این محتوا دیگر وجود ندارد.' };
  }

  if (data.startsWith(MK.edit)) {
    return {
      toast: '',
      forceReply: `${EDIT_TAG}${idLine(data.slice(MK.edit.length))}`,
    };
  }

  if (data.startsWith(MK.when)) {
    return {
      toast: '',
      forceReply: `${WHEN_TAG}\n${WHEN_HELP}${idLine(data.slice(MK.when.length))}`,
    };
  }

  if (data.startsWith(MK.approve)) return schedule(data.slice(MK.approve.length), null, actor);
  if (data.startsWith(MK.now)) return publishNow(data.slice(MK.now.length), actor);
  if (data.startsWith(MK.reject)) return reject(data.slice(MK.reject.length));

  return { toast: '' };
}

async function generateFlow(channelId, type, actor, topic = null) {
  if (!CONTENT_TYPE_IDS.includes(type)) return { toast: 'نوعِ نامعتبر.' };
  const channel = await prisma.marketingChannel.findUnique({ where: { id: channelId } });
  if (!channel) return { toast: 'کانال پیدا نشد.' };

  const drafts = await generateDrafts({ channel, type, topic, createdBy: `telegram:${actor}` });
  return {
    toast: `${drafts.length} نسخه ساخته شد.`,
    replace: {
      text: `✅ <b>${drafts.length} نسخه ساخته شد</b>\n\n`
        + `${escapeHtml(CONTENT_TYPE_LABEL[type] || type)} · ${escapeHtml(channel.name || channel.slug)}`
        + (topic ? `\nموضوع: ${escapeHtml(topic)}` : '')
        + '\n\nهرکدام را جدا می‌فرستم.',
      buttons: [[{ text: '↩️ منو', callbackData: MK.menu }]],
    },
    cards: drafts.map((d) => contentCard({ ...d, channel })),
  };
}

async function queueView(statuses) {
  const rows = await prisma.marketingContent.findMany({
    where: { status: { in: statuses } },
    orderBy: statuses.includes('SCHEDULED') ? { scheduledAt: 'asc' } : { createdAt: 'desc' },
    take: QUEUE_MAX,
    include: { channel: true },
  });

  if (!rows.length) {
    return {
      text: 'چیزی در این صف نیست.',
      buttons: [[{ text: '↩️ منو', callbackData: MK.menu }]],
    };
  }

  return {
    text: `<b>${rows.length} مورد</b> — روی هرکدام بزن تا بازش کنم.`,
    buttons: [
      ...rows.map((r) => [{
        text: `${(r.title || '—').slice(0, 40)}${r.scheduledAt ? ` · ${clock(r.scheduledAt)}` : ''}`,
        callbackData: MK.show + r.id,
      }]),
      [{ text: '↩️ منو', callbackData: MK.menu }],
    ],
  };
}

export async function schedule(contentId, when, actor) {
  const content = await load(contentId);
  if (!content) return { toast: 'این محتوا دیگر وجود ندارد.' };

  const scheduledAt = when || nextPreferred(content.channel?.preferredTimes);
  const updated = await prisma.marketingContent.update({
    where: { id: contentId },
    data: { status: 'SCHEDULED', scheduledAt, approvedBy: `telegram:${actor}` },
    include: { channel: true },
  });
  return { toast: `زمان‌بندی شد: ${clock(scheduledAt)}`, replace: contentCard(updated) };
}

function nextPreferred(preferredTimes) {
  const times = Array.isArray(preferredTimes) && preferredTimes.length ? preferredTimes : ['09:00'];
  // نزدیک‌ترین ساعتِ ترجیحیِ آینده، نه همیشه اولی.
  return times.map((t) => nextTehranClockTime(t))
    .reduce((a, b) => (a.getTime() <= b.getTime() ? a : b));
}

async function publishNow(contentId, actor) {
  try {
    await publishContentNow(contentId, { id: actor, phone: `telegram:${actor}` });
  } catch (err) {
    return { toast: String(err?.message || 'نشد.').slice(0, 190) };
  }
  const content = await load(contentId);
  return { toast: 'منتشر شد.', replace: contentCard(content) };
}

/**
 * رد کردن — و بلافاصله نشان دادنِ گزینه‌ی بعدی.
 *
 * 🐛 پیش از این فقط `status: 'CANCELLED'` بود و تمام. یعنی رد کردن مساوی
 * بود با «امروز محتوایی ندارم» — در حالی که مدل چند نسخه ساخته بود و فقط
 * اولی نگه داشته می‌شد.
 *
 * ⚠️ اگر دسته تمام شد، به‌جای سکوت همین را می‌گوید و راهِ تولیدِ دوباره را
 * نشان می‌دهد. بن‌بستِ بی‌توضیح بدترین حالتِ ممکن است.
 */
async function reject(contentId) {
  const content = await load(contentId);
  if (!content) return { toast: 'این محتوا دیگر وجود ندارد.' };

  await prisma.marketingContent.update({
    where: { id: contentId }, data: { status: 'CANCELLED' },
  });

  const next = await nextFromBatch(content);
  if (next) {
    const remaining = await prisma.marketingContent.count({
      where: { batchId: next.batchId, status: 'DRAFT', id: { not: next.id } },
    });
    const card = contentCard(next);
    return {
      toast: 'رد شد. نسخه‌ی بعدی:',
      replace: {
        ...card,
        text: `🔁 <b>نسخه‌ی جایگزین</b>${remaining ? ` — ${remaining} نسخه‌ی دیگر هم مانده` : ' — آخرین نسخه'}

${card.text}`,
      },
    };
  }

  const updated = await load(contentId);
  return {
    toast: 'رد شد. نسخه‌ی دیگری نمانده.',
    replace: {
      ...contentCard(updated),
      buttons: [[{ text: '✨ یک محتوای تازه بساز', callbackData: MK.genPick }]],
    },
  };
}

// ══════════════════════════════════════════════
// پاسخِ ادمین به force_reply
// ══════════════════════════════════════════════

/** @returns {Promise<{text: string, buttons?: Array} | null>} */
export async function handleReply(promptText, replyText, actor) {
  if (String(promptText || '').includes(FOOTER_MARK)) {
    const raw = String(replyText || '').trim();
    // یک خطِ تیره یعنی «پاکش کن» — و آن‌وقت روشن ماندنش هم بی‌معناست.
    const clearing = raw === '-' || raw === '−';
    await prisma.marketingSetting.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        footerText: clearing ? null : raw.slice(0, 300),
        footerEnabled: !clearing,
      },
      update: {
        footerText: clearing ? null : raw.slice(0, 300),
        ...(clearing ? { footerEnabled: false } : { footerEnabled: true }),
      },
    });
    return settingsView();
  }

  if (String(promptText || '').includes(TOPIC_MARK)) {
    const res = await addTopic({ title: replyText, createdBy: `telegram:${actor}` });
    if (!res.ok) return { text: res.error };
    return topicsView();
  }

  // ⚠️ پیش از `contentIdFromReply` می‌آید: این پیام‌ها شناسه‌ی محتوا ندارند و
  // اگر بعدش بنشینند، همان‌جا `null` برمی‌گردد و پاسخِ ادمین بی‌صدا گم می‌شود.
  const target = genTargetFromReply(promptText);
  if (target) {
    const topic = String(replyText || '').trim();
    if (topic.length < 5) return { text: 'موضوع خیلی کوتاه بود؛ چیزی ساخته نشد.' };
    const { replace, cards } = await generateFlow(target.channelId, target.type, actor, topic);
    return { ...replace, cards };
  }

  const freeMatch = String(promptText || '').match(new RegExp(`${FREE_MARK}([A-Za-z0-9_-]{10,40})`));
  if (freeMatch) {
    const topic = String(replyText || '').trim();
    if (topic.length < 5) return { text: 'خیلی کوتاه بود؛ چیزی ساخته نشد.' };
    const type = guessType(topic);
    const { replace, cards } = await generateFlow(freeMatch[1], type, actor, topic);
    return { ...replace, cards };
  }

  const slotMatch = String(promptText || '').match(new RegExp(`${SLOT_MARK}([A-Za-z0-9_-]{10,40}):(\\d):([A-Z_]+)`));
  if (slotMatch) {
    const [, channelId, day, type] = slotMatch;
    const res = await upsertPlanSlot(channelId, Number(day), replyText, type);
    if (!res.ok) return { text: res.error };
    return planDayView(channelId, Number(day));
  }

  const contentId = contentIdFromReply(promptText);
  if (!contentId) return null;

  if (isEditPrompt(promptText)) {
    const body = String(replyText || '').trim();
    if (!body) return { text: 'متن خالی بود؛ چیزی عوض نشد.' };
    const updated = await reviseContent(contentId, { body });
    if (!updated) return { text: 'این محتوا دیگر وجود ندارد.' };
    // ⚠️ کارتِ تازه فرستاده می‌شود، نه یک «انجام شد» خالی: ادمین باید ببیند
    // متنِ عوض‌شده و امتیازِ کیفیتِ تازه چه شد، نه اینکه حدس بزند.
    return contentCard(updated);
  }

  if (isWhenPrompt(promptText)) {
    const when = parseWhen(replyText);
    if (!when) return { text: `زمان را نفهمیدم. ${WHEN_HELP}` };
    const { replace, toast } = await schedule(contentId, when, actor);
    return replace || { text: toast };
  }

  return null;
}

export { CONTENT_TYPES, tehranDateKey };
