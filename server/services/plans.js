/**
 * Goldemy — اشتراک
 *
 * هیچ درگاه پرداختی وصل نیست (سایت هنوز حتی پیامک واقعی هم ندارد). خرید یعنی:
 * کاربر از صفحه‌ی قیمت‌گذاری یک IssueReport با category=subscription می‌فرستد،
 * ادمین پرداخت را بیرون از سایت احراز می‌کند، و همین‌جا در پنل پلنِ کاربر را
 * دستی فعال می‌کند (server/routes/admin.js → POST /users/:id/plan).
 *
 * ⚠️ همه‌ی محدودیت‌های پلن یک‌جا همین‌جا جمع شده‌اند تا وقتی خواستی عددها یا
 * قابلیت‌ها را عوض کنی، فقط همین فایل را عوض کنی — نه هر مسیری که ازش استفاده
 * می‌کند.
 */

import { isBootstrapAdmin } from '../middleware/requireAdmin.js';

export const PLAN_IDS = ['free', 'silver', 'gold'];

export const PLAN_META = {
  free: { id: 'free', label: 'رایگان' },
  silver: { id: 'silver', label: 'نقره‌ای' },
  gold: { id: 'gold', label: 'طلایی' },
};

/**
 * محدودیت هر پلن.
 *
 * freePracticeLifetime: سقفِ کلِ عمرِ حساب برای «تمرین آزاد» (نه روزانه — چون
 * تمرین آزاد گران است: هر بار حداقل یک تماس با یک سرویس بیرونی می‌زند).
 *
 * analysisBonusPerDay: به سهمیه‌ی روزانه‌ی سطح کاربر (server/services/levels.js)
 * *اضافه* می‌شود، جایگزینش نمی‌شود — سطح از رفتار منضبط به دست می‌آید و اشتراک
 * نباید آن مسیر را بی‌معنا کند، فقط رویش پاداش می‌گذارد.
 *
 * dailyAttempts: سقفِ روزانه‌ی شروع تلاش تازه در سناریوهای آموزشیِ میدان تصمیم.
 */
export const PLAN_LIMITS = {
  free: { freePracticeLifetime: 3, analysisBonusPerDay: 0, dailyAttempts: 3 },
  silver: { freePracticeLifetime: 20, analysisBonusPerDay: 5, dailyAttempts: 15 },
  gold: { freePracticeLifetime: Infinity, analysisBonusPerDay: Infinity, dailyAttempts: Infinity },
};

/** پلن ثبت‌شده هنوز فعال است یا منقضی شده. */
export function isPlanActive(user, now = new Date()) {
  if (!user?.plan || user.plan === 'free') return false;
  if (user.planExpiresAt && new Date(user.planExpiresAt) < now) return false;
  return true;
}

/**
 * پلنِ *مؤثر* کاربر.
 *
 * ادمین همیشه گلد می‌گیرد — صرف‌نظر از فیلد plan در دیتابیسش — چون خودِ پنل
 * ادمین باید بدون برخورد به هیچ سقفی قابل تست باشد؛ گفتنش دقیقاً همان چیزی است
 * که هنگام طراحی خواسته شد.
 */
export function effectivePlan(user, now = new Date()) {
  if (!user) return 'free';
  if (user.role === 'admin' || isBootstrapAdmin(user.phone)) return 'gold';
  return isPlanActive(user, now) ? user.plan : 'free';
}

export function limitsFor(user, now = new Date()) {
  return PLAN_LIMITS[effectivePlan(user, now)];
}

/** فیلدهایی که برای محاسبه‌ی پلنِ مؤثر لازم است — برای select در Prisma. */
export const PLAN_USER_SELECT = { role: true, phone: true, plan: true, planExpiresAt: true };

export async function loadPlanUser(prisma, userId) {
  return prisma.user.findUnique({ where: { id: userId }, select: PLAN_USER_SELECT });
}
