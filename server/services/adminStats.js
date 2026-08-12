/**
 * Goldemy — آمار پنل ادمین
 *
 * محاسبه‌ها اینجا از خواندنِ دیتابیس جدا شده‌اند تا قابل تست باشند. مسیرهای
 * admin.js فقط داده را می‌آورند و به این توابع می‌دهند.
 *
 * ⚠️ همه‌ی بازه‌های زمانی بر مبنای روزِ تهران‌اند، نه UTC. اگر «کاربران امروز» با
 * مرز UTC حساب شود، برای صاحب سایت که در ایران است نصف روز جابه‌جا گزارش می‌شود
 * و تصمیم‌هایش را بر اساس عدد غلط می‌گیرد.
 */

const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;

/** ابتدای روزِ تهرانِ n روز پیش، به‌صورت زمان مطلق. */
export function tehranDayStart(daysAgo = 0, now = new Date()) {
  const local = new Date(now.getTime() + TEHRAN_OFFSET_MS);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return new Date(midnight - daysAgo * 86_400_000 - TEHRAN_OFFSET_MS);
}

/** کلید روزِ تهران برای گروه‌بندی. */
export function tehranDayKey(date) {
  return new Date(new Date(date).getTime() + TEHRAN_OFFSET_MS).toISOString().slice(0, 10);
}

const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/**
 * کاربران فعال در بازه — «فعال» یعنی معامله‌ای باز یا بسته کرده، نه اینکه
 * صرفاً وارد شده. ورود بدون کار، سیگنالِ ماندگاری نیست.
 */
export function activeUserIds(trades, since) {
  const ids = new Set();
  for (const t of trades) {
    const at = new Date(t.createdAt);
    if (at >= since) ids.add(t.userId);
  }
  return ids;
}

/**
 * نرخ نگه‌داشتِ کاربران تازه: از کسانی که n روز پیش ثبت‌نام کرده‌اند، چند درصد
 * هنوز فعال‌اند؟
 *
 * این تنها عددی است که می‌گوید محصول کار می‌کند یا نه — بقیه‌ی آمارها حجم را
 * نشان می‌دهند نه ارزش.
 */
export function retention(users, trades, { cohortDays = 7, now = new Date() } = {}) {
  const cohortStart = tehranDayStart(cohortDays + 6, now);
  const cohortEnd = tehranDayStart(cohortDays, now);
  const cohort = users.filter((u) => {
    const at = new Date(u.createdAt);
    return at >= cohortStart && at < cohortEnd;
  });
  if (cohort.length === 0) return { cohort: 0, retained: 0, rate: null, cohortDays };

  const recent = activeUserIds(trades, tehranDayStart(cohortDays - 1, now));
  const retained = cohort.filter((u) => recent.has(u.id)).length;
  return { cohort: cohort.length, retained, rate: pct(retained, cohort.length), cohortDays };
}

/** نمودار ثبت‌نام و فعالیت در n روز گذشته. */
export function dailySeries(users, trades, { days = 14, now = new Date() } = {}) {
  const buckets = new Map();
  for (let i = days - 1; i >= 0; i--) {
    buckets.set(tehranDayKey(tehranDayStart(i, now)), { date: tehranDayKey(tehranDayStart(i, now)), signups: 0, trades: 0, active: new Set() });
  }
  for (const u of users) {
    const b = buckets.get(tehranDayKey(u.createdAt));
    if (b) b.signups += 1;
  }
  for (const t of trades) {
    const b = buckets.get(tehranDayKey(t.createdAt));
    if (b) { b.trades += 1; b.active.add(t.userId); }
  }
  return [...buckets.values()].map((b) => ({ date: b.date, signups: b.signups, trades: b.trades, active: b.active.size }));
}

/** خلاصه‌ی وضعیت کل سامانه. */
export function overview({ users, trades, analyses, now = new Date() }) {
  const today = tehranDayStart(0, now);
  const week = tehranDayStart(6, now);
  const month = tehranDayStart(29, now);

  const since = (list, from, field = 'createdAt') => list.filter((x) => new Date(x[field]) >= from).length;
  const openTrades = trades.filter((t) => t.status === 'open');

  return {
    users: {
      total: users.length,
      today: since(users, today),
      week: since(users, week),
      month: since(users, month),
      verified: users.filter((u) => u.isVerified).length,
      admins: users.filter((u) => u.role === 'admin').length,
    },
    activity: {
      dau: activeUserIds(trades, today).size,
      wau: activeUserIds(trades, week).size,
      mau: activeUserIds(trades, month).size,
    },
    trades: {
      total: trades.length,
      today: since(trades, today),
      week: since(trades, week),
      open: openTrades.length,
      leveraged: trades.filter((t) => (t.leverage ?? 1) > 1).length,
      withStop: trades.filter((t) => t.stopLoss != null).length,
    },
    // 💸 تنها بخشی از سامانه که هزینه‌ی واقعی دارد — باید جلوی چشم باشد.
    ai: {
      total: analyses.length,
      today: since(analyses, today),
      week: since(analyses, week),
      uniqueUsersToday: new Set(analyses.filter((a) => new Date(a.createdAt) >= today).map((a) => a.userId)).size,
    },
    retention: retention(users, trades, { now }),
  };
}

/** سلامت سرویس‌های بیرونی و پیکربندی — بدون فاش کردن هیچ کلیدی. */
export function healthReport({ tick, wsClients, env }) {
  const stale = (ms) => !ms || Date.now() - ms > 5 * 60_000;
  return {
    oracle: {
      maznePrice: tick?.maznePrice ?? 0,
      gramPrice: tick?.price ?? 0,
      globalGoldSpot: tick?.globalGoldSpot ?? 0,
      usdIrtPrice: tick?.usdIrtPrice ?? 0,
      lastTickTime: tick?.lastTickTime ?? null,
      stale: stale(tick?.lastTickTime),
    },
    websocket: { connected: wsClients },
    // فقط «تنظیم شده یا نه» — هرگز خودِ مقدار.
    config: {
      geminiKey: !!env.GEMINI_API_KEY,
      navasanKey: !!env.NAVASAN_API_KEY,
      smsKey: !!env.SMS_API_KEY,
      adminPhones: (env.ADMIN_PHONES || '').split(',').filter(Boolean).length,
    },
  };
}
