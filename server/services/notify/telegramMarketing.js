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
};

/** برچسبِ درخواستِ reply — شناسه از همین متن دوباره خوانده می‌شود. */
const EDIT_TAG = '✏️ متنِ تازه را در پاسخِ همین پیام بفرست.';
const WHEN_TAG = '🕐 زمان را در پاسخِ همین پیام بفرست.';
const ID_MARK = 'شناسه: ';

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
      [{ text: on ? '⏸ خاموش کردن اتوماسیون' : '▶️ روشن کردن اتوماسیون', callbackData: MK.toggle }],
    ],
  };
}

export async function channelPicker() {
  const channels = await prisma.marketingChannel.findMany({
    where: { isActive: true }, orderBy: { name: 'asc' }, take: 10,
  });
  if (!channels.length) {
    return { text: 'هیچ کانالِ فعالی نیست. اول از پنل ادمین یک کانال بساز.' };
  }
  return {
    text: '🆕 <b>تولید محتوا</b>\n\nبرای کدام کانال؟',
    buttons: channels.map((c) => [{
      text: c.name || c.slug, callbackData: MK.channel + c.id,
    }]),
  };
}

/**
 * ⚠️ فقط نوع‌هایی که واقعاً از بات معنی می‌دهند. دوازده نوع در دو ستون یعنی
 * شش ردیف دکمه که در گوشی نصفِ صفحه را می‌گیرد و انتخاب را سخت‌تر می‌کند،
 * نه آسان‌تر. بقیه از پنل در دسترس‌اند.
 */
export const BOT_TYPES = ['MARKET_NEWS', 'HUGO_TIP', 'EDUCATIONAL', 'RISK_MANAGEMENT', 'PSYCHOLOGY', 'PRODUCT_FEATURE'];

export function typePicker(channelId) {
  const rows = [];
  for (let i = 0; i < BOT_TYPES.length; i += 2) {
    rows.push(BOT_TYPES.slice(i, i + 2).map((t) => ({
      text: CONTENT_TYPE_LABEL[t] || t,
      callbackData: `${MK.type}${channelId}:${t}`,
    })));
  }
  rows.push([{ text: '↩️ برگرد', callbackData: MK.menu }]);
  return { text: 'چه نوع محتوایی؟', buttons: rows };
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
export async function handleMarketingCallback(data, actor) {
  if (data === MK.menu) return { toast: '', replace: await marketingMenu() };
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

  if (data.startsWith(MK.type)) {
    const [channelId, type] = data.slice(MK.type.length).split(':');
    return generateFlow(channelId, type, actor);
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

async function generateFlow(channelId, type, actor) {
  if (!CONTENT_TYPE_IDS.includes(type)) return { toast: 'نوعِ نامعتبر.' };
  const channel = await prisma.marketingChannel.findUnique({ where: { id: channelId } });
  if (!channel) return { toast: 'کانال پیدا نشد.' };

  const drafts = await generateDrafts({ channel, type, createdBy: `telegram:${actor}` });
  return {
    toast: `${drafts.length} نسخه ساخته شد.`,
    replace: {
      text: `✅ <b>${drafts.length} نسخه ساخته شد</b>\n\n`
        + `${escapeHtml(CONTENT_TYPE_LABEL[type] || type)} · ${escapeHtml(channel.name || channel.slug)}`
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

async function reject(contentId) {
  const content = await load(contentId);
  if (!content) return { toast: 'این محتوا دیگر وجود ندارد.' };
  const updated = await prisma.marketingContent.update({
    where: { id: contentId }, data: { status: 'CANCELLED' }, include: { channel: true },
  });
  return { toast: 'رد شد.', replace: contentCard(updated) };
}

// ══════════════════════════════════════════════
// پاسخِ ادمین به force_reply
// ══════════════════════════════════════════════

/** @returns {Promise<{text: string, buttons?: Array} | null>} */
export async function handleReply(promptText, replyText, actor) {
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
