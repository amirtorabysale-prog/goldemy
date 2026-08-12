import test from 'node:test';
import assert from 'node:assert/strict';

import {
  tehranDayStart, tehranDayKey, activeUserIds, retention, dailySeries, overview, healthReport,
} from '../server/services/adminStats.js';

/**
 * آمار پنل ادمین.
 *
 * دو چیزی که این تست‌ها نگه می‌دارند:
 *
 * ۱. همه‌ی بازه‌ها بر مبنای روزِ تهران‌اند. اگر با مرز UTC حساب شوند، صاحب سایت
 *    که در ایران است نصف روز جابه‌جا گزارش می‌گیرد و تصمیمش را روی عدد غلط
 *    می‌سازد.
 *
 * ۲. گزارش سلامت هیچ‌وقت مقدار کلیدها را برنمی‌گرداند — فقط «تنظیم شده یا نه».
 */

const NOW = new Date('2026-08-15T10:00:00Z'); // ۱۳:۳۰ تهران
const user = (id, daysAgo, over = {}) => ({
  id, createdAt: new Date(NOW.getTime() - daysAgo * 86_400_000),
  isVerified: true, role: 'user', ...over,
});
const trade = (userId, daysAgo, over = {}) => ({
  userId, createdAt: new Date(NOW.getTime() - daysAgo * 86_400_000),
  status: 'closed', leverage: 1, stopLoss: 1, ...over,
});

// ══════════════════════════════════════════════
// مرز روز — تهران، نه UTC
// ══════════════════════════════════════════════

test('ابتدای روز، نیمه‌شب تهران است نه نیمه‌شب UTC', () => {
  assert.equal(tehranDayStart(0, NOW).toISOString(), '2026-08-14T20:30:00.000Z');
});

test('ساعت ۲۲ به وقت UTC، فردای تهران حساب می‌شود', () => {
  assert.equal(tehranDayKey(new Date('2026-08-14T22:00:00Z')), '2026-08-15');
  assert.equal(tehranDayKey(new Date('2026-08-14T18:00:00Z')), '2026-08-14');
});

test('n روز پیش دقیقاً n ضربدر ۲۴ ساعت عقب‌تر است', () => {
  const diff = tehranDayStart(0, NOW) - tehranDayStart(7, NOW);
  assert.equal(diff, 7 * 86_400_000);
});

// ══════════════════════════════════════════════
// فعال بودن = کار کردن، نه صرفاً وارد شدن
// ══════════════════════════════════════════════

test('کاربر فعال کسی است که معامله کرده', () => {
  const ids = activeUserIds([trade('a', 0), trade('b', 0), trade('a', 0)], tehranDayStart(0, NOW));
  assert.deepEqual([...ids].sort(), ['a', 'b']);
});

test('معاملات قدیمی‌تر از بازه، کاربر را فعال نمی‌کنند', () => {
  const ids = activeUserIds([trade('a', 10)], tehranDayStart(0, NOW));
  assert.equal(ids.size, 0);
});

// ══════════════════════════════════════════════
// نگه‌داشت — تنها عددی که می‌گوید محصول کار می‌کند
// ══════════════════════════════════════════════

test('نگه‌داشت: از کاربران هفته‌ی پیش، چند درصد هنوز فعال‌اند', () => {
  const users = [user('a', 9), user('b', 10), user('c', 11), user('d', 12)];
  // فقط دو نفرشان این هفته معامله کرده‌اند
  const trades = [trade('a', 1), trade('b', 2)];
  const r = retention(users, trades, { now: NOW });
  assert.equal(r.cohort, 4);
  assert.equal(r.retained, 2);
  assert.equal(r.rate, 50);
});

test('بدون کاربرِ آن هفته، نرخی ادعا نمی‌شود', () => {
  const r = retention([user('a', 1)], [], { now: NOW });
  assert.equal(r.cohort, 0);
  assert.equal(r.rate, null, 'صفر درصد با «داده نداریم» یکی نیست');
});

// ══════════════════════════════════════════════
// سری روزانه
// ══════════════════════════════════════════════

test('سری روزانه دقیقاً به تعداد روزهای خواسته‌شده ردیف دارد', () => {
  const s = dailySeries([], [], { days: 14, now: NOW });
  assert.equal(s.length, 14);
  assert.equal(s[13].date, tehranDayKey(NOW), 'آخرین ردیف باید امروز باشد');
});

test('ثبت‌نام و معامله در روز درست می‌نشینند', () => {
  const s = dailySeries([user('a', 0), user('b', 1)], [trade('a', 0), trade('a', 0), trade('b', 1)], { days: 3, now: NOW });
  const today = s[s.length - 1];
  assert.equal(today.signups, 1);
  assert.equal(today.trades, 2);
  assert.equal(today.active, 1, 'دو معامله از یک کاربر، یک کاربر فعال است');
});

test('داده‌ی خارج از بازه، سری را خراب نمی‌کند', () => {
  const s = dailySeries([user('old', 90)], [trade('old', 90)], { days: 7, now: NOW });
  assert.equal(s.reduce((n, d) => n + d.signups, 0), 0);
});

// ══════════════════════════════════════════════
// خلاصه‌ی کلی
// ══════════════════════════════════════════════

test('خلاصه، کاربران و معاملات را در بازه‌های درست می‌شمارد', () => {
  const users = [user('a', 0), user('b', 3), user('c', 40)];
  const trades = [trade('a', 0), trade('b', 3, { status: 'open' }), trade('c', 40)];
  const o = overview({ users, trades, analyses: [], now: NOW });

  assert.equal(o.users.total, 3);
  assert.equal(o.users.today, 1);
  assert.equal(o.users.week, 2);
  assert.equal(o.users.month, 2, 'کاربر ۴۰ روزه در ماه نمی‌آید');
  assert.equal(o.trades.open, 1);
  assert.equal(o.activity.dau, 1);
  assert.equal(o.activity.wau, 2);
});

test('مصرف AI جدا شمرده می‌شود — تنها بخشی که هزینه‌ی واقعی دارد', () => {
  const analyses = [
    { userId: 'a', createdAt: new Date(NOW) },
    { userId: 'a', createdAt: new Date(NOW) },
    { userId: 'b', createdAt: new Date(NOW.getTime() - 3 * 86_400_000) },
  ];
  const o = overview({ users: [], trades: [], analyses, now: NOW });
  assert.equal(o.ai.total, 3);
  assert.equal(o.ai.today, 2);
  assert.equal(o.ai.uniqueUsersToday, 1, 'دو تحلیل از یک کاربر، یک کاربر است');
});

test('معاملات اهرمی و دارای حد ضرر جدا شمرده می‌شوند', () => {
  const trades = [trade('a', 0, { leverage: 5 }), trade('a', 0, { stopLoss: null }), trade('b', 0)];
  const o = overview({ users: [], trades, analyses: [], now: NOW });
  assert.equal(o.trades.leveraged, 1);
  assert.equal(o.trades.withStop, 2);
});

test('سامانه‌ی خالی چیزی را نمی‌شکند', () => {
  const o = overview({ users: [], trades: [], analyses: [], now: NOW });
  assert.equal(o.users.total, 0);
  assert.equal(o.activity.dau, 0);
  assert.equal(o.retention.rate, null);
});

// ══════════════════════════════════════════════
// 🔴 گزارش سلامت هیچ کلیدی را فاش نمی‌کند
// ══════════════════════════════════════════════

test('🔴 گزارش سلامت فقط می‌گوید کلید تنظیم شده یا نه، نه مقدارش', () => {
  const env = {
    GEMINI_API_KEY: 'AIzaSyVERY-SECRET-VALUE',
    NAVASAN_API_KEY: 'navasan-secret',
    SMS_API_KEY: '',
    ADMIN_PHONES: '09120000000,09121111111',
  };
  const h = healthReport({ tick: { price: 1, lastTickTime: Date.now() }, wsClients: 3, env });

  assert.equal(h.config.geminiKey, true);
  assert.equal(h.config.navasanKey, true);
  assert.equal(h.config.smsKey, false);
  assert.equal(h.config.adminPhones, 2);

  const serialized = JSON.stringify(h);
  assert.ok(!serialized.includes('SECRET'), 'مقدار کلید نباید در خروجی باشد');
  assert.ok(!serialized.includes('navasan-secret'));
  assert.ok(!serialized.includes('09120000000'), 'شماره‌ی ادمین هم نباید فاش شود');
});

test('قیمت بیات تشخیص داده می‌شود', () => {
  const fresh = healthReport({ tick: { lastTickTime: Date.now() }, wsClients: 0, env: {} });
  const stale = healthReport({ tick: { lastTickTime: Date.now() - 10 * 60_000 }, wsClients: 0, env: {} });
  assert.equal(fresh.oracle.stale, false);
  assert.equal(stale.oracle.stale, true);
});

test('نبودِ تیک، گزارش را نمی‌شکند و «بیات» علامت می‌خورد', () => {
  const h = healthReport({ tick: null, wsClients: 0, env: {} });
  assert.equal(h.oracle.stale, true);
  assert.equal(h.oracle.gramPrice, 0);
});
