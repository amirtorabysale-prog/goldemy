/**
 * Goldemy — مرکز بازاریابی هوشمند: انواعِ محتوا
 *
 * ⚠️ ALWAYS_REQUIRE_APPROVAL یک قفلِ کدی است، نه تنظیمِ کانال: حتی اگر ادمین
 * کانالی را روی FULL_AUTO بگذارد، محتوای این نوع‌ها هرگز بدون تأیید منتشر
 * نمی‌شود (server/services/marketing/scheduler.js → canAutoPublish).
 */

export const CONTENT_TYPES = [
  { id: 'EDUCATIONAL', label: 'آموزشی' },
  { id: 'PRODUCT_FEATURE', label: 'معرفی قابلیت' },
  { id: 'HUGO_TIP', label: 'نکته‌ی هوگو' },
  { id: 'QUIZ', label: 'کوییز' },
  { id: 'POLL', label: 'نظرسنجی' },
  { id: 'ANNOUNCEMENT', label: 'اطلاعیه' },
  { id: 'RELEASE_NOTE', label: 'آپدیت سایت' },
  { id: 'RISK_MANAGEMENT', label: 'مدیریت ریسک' },
  { id: 'PSYCHOLOGY', label: 'روانشناسی معامله' },
  { id: 'MARKET_NEWS', label: 'اخبار بازار' },
  { id: 'GOLDEMY_STATS', label: 'آمار گلدمی' },
  { id: 'ENGAGEMENT', label: 'تعامل با مخاطب' },
];

export const CONTENT_TYPE_IDS = CONTENT_TYPES.map((t) => t.id);

export const CONTENT_TYPE_LABEL = Object.fromEntries(CONTENT_TYPES.map((t) => [t.id, t.label]));

/** این نوع‌ها هیچ‌وقت — صرف‌نظر از تنظیم کانال — بدون تأیید ادمین منتشر نمی‌شوند. */
export const ALWAYS_REQUIRE_APPROVAL = ['MARKET_NEWS'];

/** فقط این نوع‌ها در MVP واجدِ شرایطِ Full-Auto‌اند (کم‌ریسک). */
export const FULL_AUTO_ELIGIBLE = ['HUGO_TIP', 'PRODUCT_FEATURE', 'EDUCATIONAL'];

export const AUTO_PUBLISH_MODES = ['MANUAL', 'APPROVAL', 'FULL_AUTO'];

export const CONTENT_STATUSES = [
  'DRAFT', 'REVIEW', 'APPROVED', 'SCHEDULED', 'PUBLISHING', 'PUBLISHED', 'FAILED', 'CANCELLED',
];
