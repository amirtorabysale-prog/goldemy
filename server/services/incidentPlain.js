/**
 * Goldemy — ترجمه‌ی حادثه به زبانِ آدمیزاد
 *
 * ⚠️ چرا لازم است: `title`ِ یک حادثه، متنِ خامِ خطای برنامه است
 * (`incidentReporter.js` فقط مسیرِ فایل را از آن می‌کَنَد). چیزی مثل
 * «P2024: Timed out fetching a new connection from the connection pool»
 * برای کسی که کد ننوشته هیچ معنایی ندارد — نه می‌گوید کاربر چه دید، نه
 * می‌گوید حالا باید چه کرد.
 *
 * این ماژول همان قاعده‌ی «حالتِ خطا» ی CLAUDE.md را روی حادثه‌ها اجرا می‌کند:
 * **چه شد + تقصیرِ که بود + حالا چه کند.**
 *
 * ⚠️ همه‌ی توابع اینجا خالص‌اند و به دیتابیس دست نمی‌زنند — تستشان بدونِ
 * پایگاه داده اجرا می‌شود.
 */

/**
 * ناحیه: از `route` می‌آید که برای خطاهای پس‌زمینه همان نامِ `feature` است و
 * برای خطاهای درخواست، مسیرِ HTTP.
 *
 * ⚠️ ترتیب مهم است — اولین کلیدی که در مسیر پیدا شود برنده است، پس
 * خاص‌ترها باید بالاتر از عام‌ترها بنشینند.
 */
const AREAS = [
  ['auto-settlement', {
    area: 'بسته شدنِ خودکارِ معامله‌ها',
    impact: 'حد سود و حد ضررِ کاربرها ممکن است سرِ وقت اجرا نشده باشد — یعنی معامله‌ای که باید بسته می‌شد، باز مانده.',
  }],
  ['market-tick', {
    area: 'موتورِ بازار',
    impact: 'قیمت روی چارت و ترمینال ممکن است چند لحظه تکان نخورده باشد.',
  }],
  ['marketing-planner', {
    area: 'ساختِ خودکارِ محتوا',
    impact: 'محتوای آن روز ساخته نشده — کانال آن روز پستی نگرفته.',
  }],
  ['marketing-scheduler', {
    area: 'انتشارِ زمان‌بندی‌شده',
    impact: 'پستی که برای آن ساعت زمان‌بندی شده بود منتشر نشده.',
  }],
  ['ws-action', {
    area: 'اتصالِ زنده‌ی کاربر',
    impact: 'یک کاربر وسطِ کار قطع شده یا سفارشش ثبت نشده.',
  }],
  ['uncaught-exception', {
    area: 'خودِ سرور',
    impact: 'سرور یک خطای مهارنشده خورده. اگر تکرار شود، ری‌استارت می‌شود و همه چند ثانیه قطع می‌شوند.',
  }],
  ['unhandled-rejection', {
    area: 'خودِ سرور',
    impact: 'کاری در پس‌زمینه نیمه‌کاره مانده، بدونِ اینکه کسی نتیجه‌اش را بررسی کند.',
  }],
  ['/api/auth', { area: 'ورود و ثبت‌نام', impact: 'کاربر ممکن است نتوانسته باشد وارد شود.' }],
  ['/api/trade', { area: 'ثبتِ سفارش', impact: 'سفارشِ کاربر ثبت نشده.' }],
  ['/api/admin', { area: 'پنلِ مدیریت', impact: 'فقط خودت درگیرش می‌شوی، نه کاربرها.' }],
  ['/api/marketing', { area: 'مرکزِ بازاریابی', impact: 'یک اقدامِ بازاریابی انجام نشده.' }],
];

/**
 * علت: از متنِ خطا حدس زده می‌شود.
 *
 * ⚠️ اینها *الگو*اند نه فهرستِ کامل. هر چیزی که در هیچ‌کدام نیفتد، صریحاً
 * «علتش از متنِ خطا معلوم نیست» می‌گیرد — نه یک حدسِ خوش‌بینانه. یک تشخیصِ
 * اشتباه بدتر از «نمی‌دانم» است.
 */
const CAUSES = [
  [/P1001|P1002|Can't reach database|ECONNREFUSED.*5432/i, {
    cause: 'سرور نتوانست به پایگاه داده وصل شود.',
    action: 'وضعیتِ دیتابیس را در Railway ببین. معمولاً خودش برمی‌گردد؛ اگر ادامه دارد، سرویسِ دیتابیس را ری‌استارت کن.',
  }],
  [/P2024|connection pool/i, {
    cause: 'همه‌ی اتصال‌های پایگاه داده اشغال بودند و درخواستِ تازه در صف ماند.',
    action: 'یعنی بار بالا رفته یا یک کوئری گیر کرده. اگر تکرار شد، خبرم کن — سقفِ اتصال‌ها باید بالا برود.',
  }],
  [/P2002|Unique constraint/i, {
    cause: 'برنامه خواست چیزی را دوباره بسازد که از قبل وجود داشت.',
    action: 'باگِ کد است، نه مشکلِ سرور. خبرم کن.',
  }],
  [/P2025|Record to (update|delete) does not exist|not found/i, {
    cause: 'برنامه دنبالِ چیزی گشت که دیگر وجود نداشت — معمولاً چیزی که هم‌زمان حذف شده.',
    action: 'اگر یک بار بوده بی‌خیال؛ اگر تکرار می‌شود باگ است.',
  }],
  [/ETIMEDOUT|ESOCKETTIMEDOUT|timeout|AbortError/i, {
    cause: 'یک سرویسِ بیرونی جواب نداد و مهلت تمام شد.',
    action: 'معمولاً موقتی است. اگر ادامه دارد، آن سرویس (منبعِ قیمت یا تلگرام) بالا نیست.',
  }],
  [/ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|fetch failed/i, {
    cause: 'ارتباطِ شبکه با یک سرویسِ بیرونی قطع شد.',
    action: 'معمولاً موقتی است و خودش درست می‌شود. اگر ساعت‌ها ادامه دارد، خبرم کن.',
  }],
  [/40[13]|Unauthorized|Forbidden|invalid token|bot token/i, {
    cause: 'یک کلید یا توکن پذیرفته نشد.',
    action: 'یعنی یک متغیرِ محیطی در Railway اشتباه یا منقضی است. خبرم کن تا بگویم کدام.',
  }],
  [/429|rate limit|too many requests/i, {
    cause: 'یک سرویسِ بیرونی گفت «زیادی درخواست دادی».',
    action: 'خودش بعد از چند دقیقه باز می‌شود. اگر روزانه تکرار می‌شود، فاصله‌ی درخواست‌ها باید بیشتر شود.',
  }],
  [/Cannot read propert|undefined is not|is not a function|TypeError/i, {
    cause: 'برنامه انتظارِ داده‌ای را داشت که نرسید و همان‌جا متوقف شد.',
    action: 'باگِ کد است. متنِ کاملِ همین حادثه را برایم بفرست.',
  }],
  [/JSON|Unexpected token/i, {
    cause: 'پاسخِ یک سرویسِ بیرونی آن چیزی نبود که انتظار می‌رفت.',
    action: 'معمولاً یعنی آن سرویس صفحه‌ی خطا برگردانده. اگر ادامه دارد خبرم کن.',
  }],
];

const SEVERITY_LABEL = {
  CRITICAL: 'بحرانی — کاربر همین حالا درگیرش است',
  HIGH: 'مهم — بخشی از کار درست انجام نشده',
  MEDIUM: 'متوسط',
  LOW: 'کم‌اهمیت',
};

/**
 * @param {{title?: string, route?: string, severity?: string, source?: string}} incident
 * @returns {{area: string, impact: string, cause: string, action: string, severity: string}}
 */
export function plainIncident(incident = {}) {
  const route = String(incident.route || '').toLowerCase();
  const title = String(incident.title || '');

  const matched = AREAS.find(([key]) => route.includes(key));
  const area = matched ? matched[1] : {
    area: incident.source === 'client' ? 'صفحه‌ی کاربر در مرورگر' : 'سرور',
    impact: 'معلوم نیست دقیقاً کدام بخش را گرفته.',
  };

  const cause = CAUSES.find(([re]) => re.test(title));
  const explained = cause ? cause[1] : {
    cause: 'علتش از متنِ خطا معلوم نیست.',
    action: 'متنِ کاملِ همین حادثه را برایم بفرست تا نگاه کنم.',
  };

  return {
    area: area.area,
    impact: area.impact,
    cause: explained.cause,
    action: explained.action,
    severity: SEVERITY_LABEL[incident.severity] || 'نامشخص',
  };
}
