import test from 'node:test';
import assert from 'node:assert/strict';

import { detectPatterns, describePatterns, MIN_TRADES_FOR_PATTERNS } from '../server/services/patterns.js';

/**
 * تفاوت «مربی» با «چت‌بات» در این است که ادعاهایش قابل بررسی‌اند.
 *
 * مهم‌ترین چیزی که این تست‌ها نگه می‌دارند: هیچ الگویی بدون نمونه‌ی کافی ادعا
 * نمی‌شود. مربی‌ای که از سه معامله نتیجه‌گیری کند بدتر از مربی ساکت است، چون
 * کاربر بر اساس حرفش تصمیم می‌گیرد.
 */

const E = 18_000_000;
let seq = 0;
const trade = (over = {}) => {
  seq += 1;
  return {
    id: `t${seq}`, status: 'closed', type: 'BUY', goldAmount: 1, entryPrice: E,
    takeProfit: E + 2_000_000, stopLoss: E - 1_000_000, exitPrice: E + 2_000_000,
    pnl: 500_000, isFomo: false, isRevenge: false,
    createdAt: new Date(`2026-08-${String((seq % 27) + 1).padStart(2, '0')}T09:00:00Z`),
    closedAt: new Date(`2026-08-${String((seq % 27) + 1).padStart(2, '0')}T10:00:00Z`),
    ...over,
  };
};
const many = (n, over = {}) => Array.from({ length: n }, () => trade(over));
const idsOf = (r) => r.patterns.map((p) => p.id);

// ══════════════════════════════════════════════
// آستانه‌ی داده — قاعده‌ی سخت‌گیرانه
// ══════════════════════════════════════════════

test('با معاملات کم، هیچ ادعایی نمی‌شود', () => {
  const r = detectPatterns(many(MIN_TRADES_FOR_PATTERNS - 1, { stopLoss: null, pnl: -1 }));
  assert.equal(r.ready, false);
  assert.equal(r.patterns.length, 0);
  assert.equal(r.weeklyRule, null);
  assert.equal(r.needed, 1);
});

test('حساب خالی چیزی را نمی‌شکند', () => {
  const r = detectPatterns([]);
  assert.equal(r.ready, false);
  assert.equal(r.needed, MIN_TRADES_FOR_PATTERNS);
});

test('متنِ پرامپت وقتی داده کم است، صریحاً مربی را از ادعا منع می‌کند', () => {
  const text = describePatterns(detectPatterns(many(3)));
  assert.match(text, /هیچ ادعایی نکن/);
});

test('فقط معاملات بسته‌شده شمرده می‌شوند', () => {
  const open = many(20, { status: 'open', pnl: null });
  assert.equal(detectPatterns(open).ready, false);
});

// ══════════════════════════════════════════════
// زیان بدون حد ضرر
// ══════════════════════════════════════════════

test('وقتی بیشتر زیان‌ها بدون حد ضرر بوده‌اند، الگو با عدد گزارش می‌شود', () => {
  const r = detectPatterns([
    ...many(6, { pnl: -500_000, stopLoss: null, exitPrice: E - 500_000 }),
    ...many(4, { pnl: 500_000 }),
  ]);
  const p = r.patterns.find((x) => x.id === 'stopless-losses');
  assert.ok(p, 'الگو باید پیدا شود');
  assert.match(p.detail, /6 تا از 6/);
  assert.match(p.rule, /حد ضرر/);
});

test('وقتی زیان‌ها حد ضرر داشته‌اند، این الگو ادعا نمی‌شود', () => {
  const r = detectPatterns([
    ...many(6, { pnl: -500_000, exitPrice: E - 1_000_000 }),
    ...many(4, { pnl: 500_000 }),
  ]);
  assert.ok(!idsOf(r).includes('stopless-losses'));
});

test('معامله‌ی سودده بدون حد ضرر، الگوی زیان را فعال نمی‌کند', () => {
  const r = detectPatterns(many(12, { stopLoss: null, pnl: 400_000 }));
  assert.ok(!idsOf(r).includes('stopless-losses'));
});

// ══════════════════════════════════════════════
// معامله‌ی انتقامی
// ══════════════════════════════════════════════

test('انتقامی فقط وقتی گزارش می‌شود که واقعاً بدتر بوده باشد', () => {
  const r = detectPatterns([
    ...many(4, { isRevenge: true, pnl: -600_000, exitPrice: E - 600_000 }),
    ...many(6, { pnl: 600_000 }),
  ]);
  const p = r.patterns.find((x) => x.id === 'revenge');
  assert.ok(p);
  assert.match(p.detail, /0٪/);
  assert.match(p.detail, /100٪/);
});

test('اگر معاملات انتقامی بدتر نبوده‌اند، ادعایی نمی‌شود', () => {
  const r = detectPatterns([
    ...many(4, { isRevenge: true, pnl: 600_000 }),
    ...many(6, { pnl: 600_000 }),
  ]);
  assert.ok(!idsOf(r).includes('revenge'));
});

test('با نمونه‌ی کم در یک دسته، مقایسه انجام نمی‌شود', () => {
  const r = detectPatterns([
    ...many(2, { isRevenge: true, pnl: -900_000, exitPrice: E - 900_000 }),
    ...many(10, { pnl: 600_000 }),
  ]);
  assert.ok(!idsOf(r).includes('revenge'), 'دو معامله الگو نیست');
});

// ══════════════════════════════════════════════
// حالت روحی (چک‌این احساسیِ اختیاری)
// ══════════════════════════════════════════════

test('وقتی نرخ بردِ حالتِ مضطرب/هیجانی بدتر از آرام است، الگو با عدد گزارش می‌شود', () => {
  const r = detectPatterns([
    ...many(4, { emotionScore: 5, pnl: -600_000, exitPrice: E - 600_000 }),
    ...many(6, { emotionScore: 1, pnl: 600_000 }),
  ]);
  const p = r.patterns.find((x) => x.id === 'emotion-state');
  assert.ok(p);
  assert.match(p.detail, /0٪/);
  assert.match(p.detail, /100٪/);
});

test('اگر حالتِ مضطرب/هیجانی بدتر نبوده، ادعایی نمی‌شود', () => {
  const r = detectPatterns([
    ...many(4, { emotionScore: 5, pnl: 600_000 }),
    ...many(6, { emotionScore: 1, pnl: 600_000 }),
  ]);
  assert.ok(!idsOf(r).includes('emotion-state'));
});

test('معاملاتِ بدونِ چک‌این احساسی، در این الگو شمرده نمی‌شوند', () => {
  const r = detectPatterns([
    ...many(4, { emotionScore: 5, pnl: -600_000, exitPrice: E - 600_000 }),
    ...many(6, {}), // بدون emotionScore
  ]);
  assert.ok(!idsOf(r).includes('emotion-state'), 'گروهِ آرام باید حداقل ۳ نمونه‌ی *پاسخ‌داده‌شده* داشته باشد');
});

test('با نمونه‌ی کم در یک دسته، مقایسه‌ی حالتِ روحی انجام نمی‌شود', () => {
  const r = detectPatterns([
    ...many(2, { emotionScore: 5, pnl: -900_000, exitPrice: E - 900_000 }),
    ...many(10, { emotionScore: 1, pnl: 600_000 }),
  ]);
  assert.ok(!idsOf(r).includes('emotion-state'), 'دو معامله الگو نیست');
});

// ══════════════════════════════════════════════
// بزرگ کردن حجم بعد از ضرر
// ══════════════════════════════════════════════

test('الگوی مارتینگل تشخیص داده می‌شود', () => {
  const rows = [];
  for (let i = 0; i < 5; i++) {
    rows.push(trade({ pnl: -500_000, goldAmount: 1, exitPrice: E - 500_000, createdAt: new Date(`2026-08-01T0${i}:00:00Z`) }));
    rows.push(trade({ pnl: 400_000, goldAmount: 3, createdAt: new Date(`2026-08-01T0${i}:30:00Z`) }));
  }
  const p = detectPatterns(rows).patterns.find((x) => x.id === 'size-up-after-loss');
  assert.ok(p);
  assert.match(p.detail, /5 مورد از 5/);
});

test('حجم ثابت بعد از ضرر، الگوی مارتینگل نمی‌سازد', () => {
  const rows = [];
  for (let i = 0; i < 5; i++) {
    rows.push(trade({ pnl: -500_000, goldAmount: 1, exitPrice: E - 500_000, createdAt: new Date(`2026-08-01T0${i}:00:00Z`) }));
    rows.push(trade({ pnl: 400_000, goldAmount: 1, createdAt: new Date(`2026-08-01T0${i}:30:00Z`) }));
  }
  assert.ok(!idsOf(detectPatterns(rows)).includes('size-up-after-loss'));
});

// ══════════════════════════════════════════════
// بستن زودهنگام سود
// ══════════════════════════════════════════════

test('بستن سود قبل از هدف، وقتی تکرار شود گزارش می‌شود', () => {
  const r = detectPatterns([
    ...many(6, { pnl: 200_000, exitPrice: E + 200_000 }),
    ...many(4, { pnl: -400_000, exitPrice: E - 1_000_000 }),
  ]);
  const p = r.patterns.find((x) => x.id === 'early-exit');
  assert.ok(p);
  assert.match(p.detail, /6/);
});

test('صبر تا هدف، الگوی بستن زودهنگام نمی‌سازد', () => {
  const r = detectPatterns([
    ...many(6, { pnl: 2_000_000, exitPrice: E + 2_000_000 }),
    ...many(4, { pnl: -400_000, exitPrice: E - 1_000_000 }),
  ]);
  assert.ok(!idsOf(r).includes('early-exit'));
});

// ══════════════════════════════════════════════
// ساعت پرخطر
// ══════════════════════════════════════════════

test('ساعتی که نتیجه‌اش مشخصاً بدتر است، پیدا می‌شود', () => {
  const rows = [
    ...Array.from({ length: 4 }, (_, i) => trade({ pnl: -900_000, exitPrice: E - 900_000, createdAt: new Date(`2026-08-0${i + 1}T18:00:00Z`) })),
    ...Array.from({ length: 6 }, (_, i) => trade({ pnl: 700_000, createdAt: new Date(`2026-08-0${i + 1}T05:00:00Z`) })),
  ];
  const p = detectPatterns(rows).patterns.find((x) => x.id === 'worst-hour');
  assert.ok(p);
  assert.match(p.detail, /4 معامله/);
});

test('وقتی همه‌ی ساعت‌ها مثبت‌اند، ساعت پرخطری ادعا نمی‌شود', () => {
  const rows = [
    ...Array.from({ length: 5 }, (_, i) => trade({ pnl: 100_000, createdAt: new Date(`2026-08-0${i + 1}T18:00:00Z`) })),
    ...Array.from({ length: 5 }, (_, i) => trade({ pnl: 700_000, createdAt: new Date(`2026-08-0${i + 1}T05:00:00Z`) })),
  ];
  assert.ok(!idsOf(detectPatterns(rows)).includes('worst-hour'));
});

// ══════════════════════════════════════════════
// قانون هفته
// ══════════════════════════════════════════════

test('قانون هفته از مهم‌ترین الگوی منفی می‌آید', () => {
  // زیان‌ها حد ضرر دارند، پس تنها الگوی جدی، بزرگ کردن حجم بعد از ضرر است
  const rows = [];
  for (let i = 0; i < 5; i++) {
    rows.push(trade({ pnl: -500_000, goldAmount: 1, exitPrice: E - 1_000_000, createdAt: new Date(`2026-08-01T0${i}:00:00Z`) }));
    rows.push(trade({ pnl: 400_000, goldAmount: 3, exitPrice: E + 2_000_000, createdAt: new Date(`2026-08-01T0${i}:30:00Z`) }));
  }
  const r = detectPatterns(rows);
  assert.equal(r.weeklyRule.from, 'size-up-after-loss');
  assert.ok(r.weeklyRule.rule.length > 0);
});

test('وقتی چند الگو هم‌زمان‌اند، شدیدترین قانون هفته می‌شود', () => {
  // همه‌ی زیان‌ها بدون حد ضرر (شدت ۱٫۰) در کنار مارتینگل (شدت ۰٫۷۵)
  const rows = [];
  for (let i = 0; i < 5; i++) {
    rows.push(trade({ pnl: -500_000, goldAmount: 1, stopLoss: null, exitPrice: E - 500_000, createdAt: new Date(`2026-08-01T0${i}:00:00Z`) }));
    rows.push(trade({ pnl: 400_000, goldAmount: 3, exitPrice: E + 2_000_000, createdAt: new Date(`2026-08-01T0${i}:30:00Z`) }));
  }
  const r = detectPatterns(rows);
  assert.ok(idsOf(r).includes('size-up-after-loss'), 'هر دو باید تشخیص داده شوند');
  assert.equal(r.weeklyRule.from, 'stopless-losses', 'نبودِ حد ضرر در همه‌ی زیان‌ها، شدیدتر است');
});

test('برای کاربری که مشکلی ندارد، قانونی تراشیده نمی‌شود', () => {
  const r = detectPatterns(many(15, { pnl: 800_000, exitPrice: E + 2_000_000 }));
  assert.equal(r.ready, true);
  assert.equal(r.weeklyRule, null, 'ساختن مشکل برای کاربر بی‌مشکل، اعتماد را می‌برد');
});

test('الگوی مثبت هیچ‌وقت قانون هفته نمی‌شود', () => {
  const r = detectPatterns([
    ...many(6, { type: 'BUY', pnl: 800_000, exitPrice: E + 2_000_000 }),
    ...many(6, { type: 'SELL', pnl: -100_000, exitPrice: E - 1_000_000 }),
  ]);
  const positive = r.patterns.find((p) => p.positive);
  if (positive) assert.notEqual(r.weeklyRule?.from, positive.id);
});

test('الگوها از مهم به کم‌اهمیت مرتب‌اند', () => {
  const rows = [];
  for (let i = 0; i < 5; i++) {
    rows.push(trade({ pnl: -500_000, goldAmount: 1, stopLoss: null, exitPrice: E - 500_000, createdAt: new Date(`2026-08-01T0${i}:00:00Z`) }));
    rows.push(trade({ pnl: 400_000, goldAmount: 3, createdAt: new Date(`2026-08-01T0${i}:30:00Z`) }));
  }
  const { patterns } = detectPatterns(rows);
  for (let i = 1; i < patterns.length; i++) {
    assert.ok(patterns[i - 1].severity >= patterns[i].severity);
  }
});

// ══════════════════════════════════════════════
// متن پرامپت
// ══════════════════════════════════════════════

test('متن پرامپت، الگوها را با عددشان منتقل می‌کند', () => {
  const r = detectPatterns([
    ...many(6, { pnl: -500_000, stopLoss: null, exitPrice: E - 500_000 }),
    ...many(4, { pnl: 500_000 }),
  ]);
  const text = describePatterns(r);
  assert.match(text, /زیان بدون حد ضرر/);
  assert.match(text, /6 تا از 6/);
});

test('وقتی الگویی نیست، مربی صریحاً از تراشیدن الگو منع می‌شود', () => {
  const text = describePatterns(detectPatterns(many(15, { pnl: 800_000, exitPrice: E + 2_000_000 })));
  assert.match(text, /نتراش/);
});
