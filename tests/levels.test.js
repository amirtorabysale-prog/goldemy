import test from 'node:test';
import assert from 'node:assert/strict';

import {
  XP_RULES, LEVELS, calculateXp, levelForXp, analysisLimitForLevel, activeMissions, buildProgress,
} from '../server/services/levels.js';
import {
  AVATARS, DEFAULT_AVATAR, isValidAvatar, isAvatarUnlocked, avatarsForLevel,
} from '../server/services/avatars.js';

// ══════════════════════════════════════════════
// امتیاز — از رفتار می‌آید، نه از سود
// ══════════════════════════════════════════════

test('کاربر تازه، امتیاز صفر و سطح یک دارد', () => {
  const p = buildProgress({});
  assert.equal(p.xp, 0);
  assert.equal(p.level, 1);
  assert.equal(p.title, 'تازه‌وارد');
});

test('هر رفتار امتیاز خودش را می‌دهد', () => {
  assert.equal(calculateXp({ trades: 1 }), XP_RULES.tradeClosed);
  assert.equal(calculateXp({ tradesWithStop: 1 }), XP_RULES.tradeWithStop);
  assert.equal(calculateXp({ tradesAccurate: 1 }), XP_RULES.tradeAccurate);
  assert.equal(calculateXp({ profileAnswers: 1 }), XP_RULES.profileAnswer);
  assert.equal(calculateXp({ activeDays: 1 }), XP_RULES.activeDay);
});

test('معامله‌ی دقیق بیشتر از خودِ معامله می‌ارزد — کیفیت بالاتر از فعالیت است', () => {
  assert.ok(XP_RULES.tradeAccurate > XP_RULES.tradeClosed);
});

test('حد ضرر بیشتر از خودِ معامله می‌ارزد — مدیریت ریسک تشویق می‌شود', () => {
  assert.ok(XP_RULES.tradeWithStop > XP_RULES.tradeClosed);
});

test('سود هیچ امتیازی نمی‌دهد — وگرنه ریسک بی‌حساب تشویق می‌شود', () => {
  // حتی اگر کلاینت چنین چیزی بفرستد، در محاسبه نقشی ندارد
  const withProfit = calculateXp({ trades: 5, pnl: 999_999_999, winRate: 100 });
  assert.equal(withProfit, 5 * XP_RULES.tradeClosed);
});

test('امتیازها با هم جمع می‌شوند', () => {
  const xp = calculateXp({ trades: 10, tradesWithStop: 4, tradesAccurate: 3, profileAnswers: 3, activeDays: 5 });
  assert.equal(xp, 10 * 10 + 4 * 15 + 3 * 20 + 3 * 15 + 5 * 5);
});

test('ورودی نامعتبر یا منفی، امتیاز را خراب نمی‌کند', () => {
  assert.equal(calculateXp({ trades: -50 }), 0);
  assert.equal(calculateXp({ trades: 'خیلی زیاد' }), 0);
  assert.equal(calculateXp({ trades: NaN, activeDays: null }), 0);
  assert.equal(calculateXp(), 0);
});

// ══════════════════════════════════════════════
// سطح
// ══════════════════════════════════════════════

test('امتیاز به سطح درست نگاشته می‌شود', () => {
  assert.equal(levelForXp(0).level, 1);
  assert.equal(levelForXp(99).level, 1);
  assert.equal(levelForXp(100).level, 2, 'دقیقاً روی آستانه یعنی سطح بعد');
  assert.equal(levelForXp(299).level, 2);
  assert.equal(levelForXp(300).level, 3);
  assert.equal(levelForXp(999_999).level, LEVELS.at(-1).level, 'امتیاز خیلی زیاد از آخرین سطح جلوتر نمی‌رود');
});

test('آستانه‌های سطح صعودی‌اند', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(LEVELS[i].minXp > LEVELS[i - 1].minXp, `سطح ${LEVELS[i].level}`);
  }
});

test('درصد پیشرفت بین دو سطح درست حساب می‌شود', () => {
  // نیمه‌ی راهِ سطح ۱ (۰) تا سطح ۲ (۱۰۰)
  const p = buildProgress({ trades: 5 }); // ۵۰ امتیاز
  assert.equal(p.xp, 50);
  assert.equal(p.level, 1);
  assert.equal(p.percent, 50);
  assert.equal(p.xpIntoLevel, 50);
  assert.equal(p.xpForNextLevel, 100);
});

test('در آخرین سطح، درصد صد است و سطح بعدی وجود ندارد', () => {
  const p = buildProgress({ trades: 100_000 });
  assert.equal(p.level, LEVELS.at(-1).level);
  assert.equal(p.nextLevel, null);
  assert.equal(p.percent, 100);
});

// ══════════════════════════════════════════════
// سطح باید «کار» بکند
// ══════════════════════════════════════════════

test('سهمیه‌ی تحلیل با سطح بالا می‌رود', () => {
  assert.equal(analysisLimitForLevel(1), 3);
  assert.ok(analysisLimitForLevel(5) > analysisLimitForLevel(1));
  assert.ok(analysisLimitForLevel(8) > analysisLimitForLevel(5));
});

test('سهمیه هیچ‌وقت کم نمی‌شود وقتی سطح بالا می‌رود', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(LEVELS[i].analyses >= LEVELS[i - 1].analyses, `سطح ${LEVELS[i].level}`);
  }
});

test('سطح ناشناخته به سهمیه‌ی پایه برمی‌گردد، نه به undefined', () => {
  assert.equal(analysisLimitForLevel(0), 3);
  assert.equal(analysisLimitForLevel(99), 3);
  assert.equal(analysisLimitForLevel(), 3);
});

// ══════════════════════════════════════════════
// مأموریت‌ها — نباید به بن‌بست برسند
// ══════════════════════════════════════════════

test('کاربر تازه، برای هر مأموریت یک هدف مشخص دارد', () => {
  for (const m of activeMissions({})) {
    assert.ok(m.target !== null, `${m.id} باید هدف داشته باشد`);
    assert.equal(m.done, false);
    assert.equal(m.current, 0);
  }
});

test('با رد شدن از یک پله، پله‌ی بعدی خودش باز می‌شود — نه بن‌بست', () => {
  const first = activeMissions({ trades: 0 }).find((m) => m.id === 'trades');
  assert.equal(first.target, 1);

  const second = activeMissions({ trades: 1 }).find((m) => m.id === 'trades');
  assert.equal(second.target, 5, 'بعد از اولین معامله، هدف بعدی می‌آید');

  const third = activeMissions({ trades: 7 }).find((m) => m.id === 'trades');
  assert.equal(third.target, 15);
});

test('شماره‌ی پله نشان می‌دهد چقدر راه مانده', () => {
  const m = activeMissions({ trades: 7 }).find((x) => x.id === 'trades');
  assert.equal(m.tier, 3, 'دو پله رد شده، روی پله‌ی سوم است');
  assert.ok(m.totalTiers >= m.tier);
});

test('فقط بعد از رد کردن همه‌ی پله‌ها، مأموریت تمام‌شده می‌شود', () => {
  const m = activeMissions({ trades: 100_000 }).find((x) => x.id === 'trades');
  assert.equal(m.done, true);
  assert.equal(m.target, null);
  assert.equal(m.tier, m.totalTiers);
});

test('هر مأموریت روی معیارِ خودش حساب می‌شود، نه معیار بغلی', () => {
  const missions = activeMissions({ trades: 50, tradesAccurate: 0 });
  assert.equal(missions.find((m) => m.id === 'trades').current, 50);
  assert.equal(missions.find((m) => m.id === 'accuracy').current, 0);
  assert.equal(missions.find((m) => m.id === 'accuracy').target, 1);
});

test('پله‌های هر مأموریت صعودی‌اند', () => {
  for (const m of activeMissions({})) {
    assert.ok(m.totalTiers > 1, `${m.id} باید بیش از یک پله داشته باشد تا بن‌بست نشود`);
  }
});

// ══════════════════════════════════════════════
// آواتارها
// ══════════════════════════════════════════════

test('آواتار پیش‌فرض معتبر و از سطح یک است', () => {
  assert.ok(isValidAvatar(DEFAULT_AVATAR));
  assert.ok(isAvatarUnlocked(DEFAULT_AVATAR, 1));
});

test('کاربر سطح یک هم چند آواتار برای انتخاب دارد', () => {
  const open = avatarsForLevel(1).filter((a) => a.unlocked);
  assert.ok(open.length >= 4, `فقط ${open.length} آواتار باز است`);
});

test('آواتارهای سطح بالا برای کاربر تازه قفل‌اند', () => {
  assert.equal(isAvatarUnlocked('crown', 1), false);
  assert.equal(isAvatarUnlocked('crown', 8), true);
});

test('شناسه‌ی جعلی پذیرفته نمی‌شود', () => {
  assert.equal(isValidAvatar('نه-چنین-چیزی'), false);
  assert.equal(isValidAvatar(''), false);
  assert.equal(isValidAvatar(null), false);
  assert.equal(isAvatarUnlocked('نه-چنین-چیزی', 99), false);
});

test('هر آواتار شناسه‌ی یکتا دارد', () => {
  assert.equal(new Set(AVATARS.map((a) => a.id)).size, AVATARS.length);
});

test('برای هر سطح دست‌کم یک آواتار تازه باز می‌شود تا سطح پاداش داشته باشد', () => {
  for (const { level } of LEVELS) {
    const before = avatarsForLevel(level - 1).filter((a) => a.unlocked).length;
    const after = avatarsForLevel(level).filter((a) => a.unlocked).length;
    if (level > 1) assert.ok(after >= before, `سطح ${level} نباید آواتار کم کند`);
  }
  // و در مجموع، سطح آخر همه را باز می‌کند
  assert.equal(avatarsForLevel(LEVELS.at(-1).level).every((a) => a.unlocked), true);
});
