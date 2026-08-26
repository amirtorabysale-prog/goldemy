/**
 * Goldemy — تأییدِ محتوا از داخلِ تلگرام
 *
 * 🐛 مشکلی که این را لازم کرد: برنامه‌ریز هر روز یک پیش‌نویس می‌ساخت و آن
 * پیش‌نویس بی‌صدا در پنل ادمین می‌نشست. تا وقتی کسی پنل را باز نمی‌کرد، هیچ
 * نمی‌فهمید چیزی منتظر است — از بیرون دقیقاً شبیهِ «اتوماسیون کار نمی‌کند»
 * دیده می‌شد، در حالی که محتوا هر روز ساخته شده بود.
 *
 * ⚠️ callback_data تلگرام حداکثر ۶۴ بایت است. `mkt:a:<cuid>` حدود ۳۱ بایت
 * می‌شود، پس جا هست — ولی هر چیزی که به این اضافه شود باید دوباره شمرده شود.
 */

import { notifyAdmin, escapeHtml } from '../notify/adminNotify.js';
import { CONTENT_TYPE_LABEL } from './contentTypes.js';

export const APPROVE_PREFIX = 'mkt:a:';
export const REJECT_PREFIX = 'mkt:r:';
/** نسخه‌ی مربعِ همین محتوا را برای ادمین می‌فرستد تا خودش در اینستاگرام بگذارد. */
export const INSTAGRAM_PREFIX = 'mkt:i:';

/** بدنه‌ی طولانی در نوتیفیکیشن بی‌فایده است؛ ادمین برای متنِ کامل پنل را باز می‌کند. */
const PREVIEW_MAX = 600;

export async function notifyContentAwaitingApproval(content, channel) {
  const preview = content.body?.length > PREVIEW_MAX
    ? `${content.body.slice(0, PREVIEW_MAX)}…`
    : content.body || '';

  return notifyAdmin({
    level: 'info',
    title: 'محتوای تازه منتظرِ تأیید',
    fields: [
      ['کانال', channel?.name || channel?.slug],
      ['نوع', CONTENT_TYPE_LABEL[content.type] || content.type],
      ['کیفیت', content.qualityScore != null ? `${content.qualityScore}/100` : null],
      ['عنوان', content.title],
    ],
    body: preview,
    buttons: [
      [
        { text: '✅ تأیید و زمان‌بندی', callbackData: APPROVE_PREFIX + content.id },
        { text: '❌ رد', callbackData: REJECT_PREFIX + content.id },
      ],
      // ⚠️ ردیفِ جدا، و عمداً مصرف‌شدنی نیست: تأیید/رد پیام را عوض می‌کنند و
      // دکمه‌ها می‌روند، ولی نسخه‌ی اینستاگرام را ممکن است چند بار بخواهی.
      [{ text: '📸 نسخه‌ی اینستاگرام', callbackData: INSTAGRAM_PREFIX + content.id }],
    ],
  });
}

/** متنی که بعد از فشردنِ دکمه جایگزینِ پیام می‌شود تا دکمه‌ها مصرف‌شده بمانند. */
export function decisionSummary({ approved, title, scheduledAt, actor }) {
  const when = scheduledAt
    ? new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
        timeZone: 'Asia/Tehran', dateStyle: 'short', timeStyle: 'short',
      }).format(scheduledAt)
    : null;

  const head = approved ? '✅ <b>تأیید شد</b>' : '❌ <b>رد شد</b>';
  const lines = [head, escapeHtml(title || '')];
  if (approved && when) lines.push(`زمانِ انتشار: <code>${escapeHtml(when)}</code>`);
  if (actor) lines.push(`توسط: ${escapeHtml(actor)}`);
  return lines.join('\n');
}
