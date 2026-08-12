/**
 * Goldemy — مجوز ادمین
 *
 * ⚠️ نقش از **دیتابیس** خوانده می‌شود، نه از توکن.
 *
 * توکن هفت روز اعتبار دارد. اگر نقش داخل توکن می‌آمد، گرفتنِ دسترسی از یک ادمین
 * تا یک هفته اثری نداشت — یعنی در بدترین لحظه (وقتی می‌خواهی دسترسی کسی را
 * فوراً قطع کنی) کار نمی‌کرد.
 *
 * راه‌اندازی اولیه با ADMIN_PHONES انجام می‌شود: فهرست شماره‌هایی که با ورود،
 * ادمین حساب می‌شوند. این عمداً از طریق متغیر محیطی است نه API — چون هیچ
 * درخواستی نباید بتواند خودش را ادمین کند.
 */

import prisma from '../config/db.js';

/** شماره‌هایی که همیشه ادمین‌اند؛ در Railway تنظیم می‌شود. */
export const BOOTSTRAP_ADMINS = (process.env.ADMIN_PHONES || '')
  .split(',')
  .map((p) => p.trim())
  .filter(Boolean);

export function isBootstrapAdmin(phone) {
  return BOOTSTRAP_ADMINS.includes(String(phone || '').trim());
}

/** آیا این کاربر همین حالا ادمین است؟ */
export async function resolveAdmin(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, phone: true, role: true },
  });
  if (!user) return null;
  const bootstrap = isBootstrapAdmin(user.phone);
  if (user.role !== 'admin' && !bootstrap) return null;
  // نقشِ مؤثر برگردانده می‌شود، نه ستون خام دیتابیس: کسی که از راه ADMIN_PHONES
  // ادمین است ممکن است در دیتابیس هنوز role=user باشد، و نشان دادن «کاربر» به او
  // فقط گیج‌کننده است.
  return { ...user, role: 'admin', bootstrap };
}

export async function requireAdmin(req, res, next) {
  try {
    const admin = await resolveAdmin(req.user?.userId);
    if (!admin) {
      // 🛡️ عمداً همان پیام ۴۰۴ عمومی: وجودِ خودِ پنل هم نباید برای غیرادمین
      // قابل تشخیص باشد.
      return res.status(404).json({ error: 'یافت نشد.' });
    }
    req.admin = admin;
    next();
  } catch (err) {
    res.status(500).json({ error: 'خطای سرور.' });
  }
}

/** ثبت هر عملیات تغییردهنده. بدون این، پنل پاسخگو نیست. */
export async function audit(actor, action, { targetId = null, targetPhone = null, detail = null } = {}) {
  try {
    await prisma.auditLog.create({
      data: { actorId: actor.id, actorPhone: actor.phone, action, targetId, targetPhone, detail },
    });
  } catch { /* ثبت سیاهه نباید خودِ عملیات را بشکند */ }
}
