import test from 'node:test';
import assert from 'node:assert/strict';

import {
  priceOnLine, percentAway, validateLine, coverageOf, cleanlinessOf,
  directionOf, normalizeCriteria, scoreDrawing, PASS_THRESHOLD,
} from '../server/services/exerciseScore.js';

/**
 * نمره‌دهی هندسی تمرین رسم.
 *
 * 🔴 مهم‌ترین چیزی که این تست‌ها نگه می‌دارند: خط روند یک جواب دقیق ندارد، یک
 * محدوده‌ی قابل دفاع دارد. پس دو خطِ متفاوت که هر دو همان کف‌ها را محترم
 * می‌شمارند باید هر دو قبول شوند.
 */

/**
 * یک روند صعودی تمیز با سه کف روی یک خط.
 * کف‌ها در ایندکس‌های ۰، ۲۰ و ۴۰ دقیقاً روی خط price = 4000 + index قرار دارند.
 */
function upTrend(n = 60) {
  return Array.from({ length: n }, (_, i) => {
    const floor = 4000 + i;               // خط روند واقعی
    const onPivot = i % 20 === 0;
    const low = onPivot ? floor : floor + 8;   // فقط کف‌ها خط را لمس می‌کنند
    const high = low + 20;
    return { time: 1786000000 + i * 300, open: low + 4, close: high - 4, high, low };
  });
}

/** روند نزولی آینه‌ای: سقف‌ها روی خط price = 4600 - index */
function downTrend(n = 60) {
  return Array.from({ length: n }, (_, i) => {
    const ceil = 4600 - i;
    const onPivot = i % 20 === 0;
    const high = onPivot ? ceil : ceil - 8;
    const low = high - 20;
    return { time: 1786000000 + i * 300, open: high - 4, close: low + 4, high, low };
  });
}

const PIVOTS = [0, 20, 40];
const upCriteria = { direction: 'up', pivots: PIVOTS, tolerancePercent: 0.4 };

/** خطی که دقیقاً روی کف‌های تمرین صعودی می‌نشیند. */
const perfectUp = { a: { index: 0, price: 4000 }, b: { index: 40, price: 4040 } };

// ══════════════════════════════════════════════
// هندسه‌ی پایه
// ══════════════════════════════════════════════

test('قیمت روی خط، خطی درون‌یابی می‌شود', () => {
  assert.equal(priceOnLine(perfectUp, 20), 4020);
  assert.equal(priceOnLine(perfectUp, 0), 4000);
});

test('🔴 خط بیرون از دو نقطه‌اش هم امتداد دارد', () => {
  // لازم است: کاربر خط را روی دو کف اول می‌کشد و باید دید همان خط جلوتر چه می‌کند
  assert.equal(priceOnLine(perfectUp, 59), 4059);
  assert.equal(priceOnLine(perfectUp, -10), 3990);
});

test('خط عمودی خط روند نیست', () => {
  assert.equal(priceOnLine({ a: { index: 5, price: 100 }, b: { index: 5, price: 200 } }, 5), null);
});

test('🔴 فاصله درصدی سنجیده می‌شود، نه مطلق', () => {
  // یک تلورانس ثابت روی انس (۴۰۰۰) و مظنه (۸۰ میلیون) دو معنای متفاوت دارد
  const away = percentAway(perfectUp, 20, 4040);
  assert.ok(Math.abs(away - 0.495) < 0.01, `درصد باید حدود ۰٫۵ باشد، شد ${away}`);
});

// ══════════════════════════════════════════════
// اعتبارسنجی ورودی
// ══════════════════════════════════════════════

test('🔴 دو نقطه روی یک کندل رد می‌شود', () => {
  // بدون این، بعداً تقسیم بر صفر و NaN در نمره می‌آمد
  const r = validateLine({ a: { index: 5, price: 100 }, b: { index: 5, price: 200 } }, 60);
  assert.equal(r.ok, false);
});

test('نقطه‌ی بیرون از چارت رد می‌شود', () => {
  assert.equal(validateLine({ a: { index: -1, price: 100 }, b: { index: 5, price: 200 } }, 60).ok, false);
  assert.equal(validateLine({ a: { index: 0, price: 100 }, b: { index: 60, price: 200 } }, 60).ok, false);
});

test('ورودی ناقص یا غیرعددی رد می‌شود', () => {
  assert.equal(validateLine(null, 60).ok, false);
  assert.equal(validateLine({ a: { index: 1 }, b: { index: 5, price: 2 } }, 60).ok, false);
  assert.equal(validateLine({ a: { index: 1, price: 'x' }, b: { index: 5, price: 2 } }, 60).ok, false);
});

test('نقاط همیشه از چپ به راست مرتب می‌شوند', () => {
  const r = validateLine({ a: { index: 40, price: 4040 }, b: { index: 0, price: 4000 } }, 60);
  assert.equal(r.ok, true);
  assert.equal(r.line.a.index, 0, 'کوچک‌تر باید اول بیاید تا شیب یک شکل حساب شود');
});

// ══════════════════════════════════════════════
// پوشش نقاط
// ══════════════════════════════════════════════

test('خط دقیق، همه‌ی نقاط کلیدی را می‌گیرد', () => {
  const r = coverageOf(perfectUp, upTrend(), PIVOTS, 'up', 0.4);
  assert.equal(r.score, 100);
  assert.equal(r.misses.length, 0);
});

test('🔴 خطی که فقط دو کف اول را وصل کرده، سومی را از دست می‌دهد', () => {
  const short = { a: { index: 0, price: 4000 }, b: { index: 20, price: 4030 } };  // شیب تندتر
  const r = coverageOf(short, upTrend(), PIVOTS, 'up', 0.4);
  assert.ok(r.score < 100);
  assert.ok(r.misses.some((m) => m.index === 40));
});

test('در روند نزولی، سقف‌ها سنجیده می‌شوند نه کف‌ها', () => {
  const perfectDown = { a: { index: 0, price: 4600 }, b: { index: 40, price: 4560 } };
  assert.equal(coverageOf(perfectDown, downTrend(), PIVOTS, 'down', 0.4).score, 100);
  assert.ok(coverageOf(perfectDown, downTrend(), PIVOTS, 'up', 0.4).score < 100,
    'همان خط اگر با کف‌ها سنجیده شود نباید قبول شود');
});

// ══════════════════════════════════════════════
// تمیزی
// ══════════════════════════════════════════════

test('خط درست از هیچ کندلی رد نمی‌شود', () => {
  assert.equal(cleanlinessOf(perfectUp, upTrend(), PIVOTS, 'up', 0.4).breaches.length, 0);
});

test('🔴 خطی که بالای کف‌ها کشیده شده، از قیمت رد می‌شود', () => {
  const tooHigh = { a: { index: 0, price: 4060 }, b: { index: 40, price: 4100 } };
  const r = cleanlinessOf(tooHigh, upTrend(), PIVOTS, 'up', 0.4);
  assert.ok(r.breaches.length > 0);
  assert.ok(r.score < 100);
});

test('🔴 بیرون از بازه‌ی نقاط، شکستن خط جریمه نمی‌شود', () => {
  // شکستنِ خط بعد از آخرین کف دقیقاً همان چیزی است که درس درباره‌اش حرف می‌زند
  const candles = upTrend();
  candles[50] = { ...candles[50], low: 3500 };   // ریزش شدید بعد از آخرین نقطه
  assert.equal(cleanlinessOf(perfectUp, candles, PIVOTS, 'up', 0.4).breaches.length, 0);
});

// ══════════════════════════════════════════════
// جهت
// ══════════════════════════════════════════════

test('🔴 جهت اشتباه صفر می‌گیرد، نه نمره‌ی جزئی', () => {
  // خطی که در تمرینِ صعودی شیب نزولی دارد «کمی درست» نیست — اشتباه است
  assert.equal(directionOf({ a: { index: 0, price: 4100 }, b: { index: 40, price: 4000 } }, 'up'), 0);
  assert.equal(directionOf(perfectUp, 'up'), 100);
});

test('تمرین بدون جهتِ مشخص، جهت را نمی‌سنجد', () => {
  assert.equal(directionOf({ a: { index: 0, price: 4100 }, b: { index: 40, price: 4000 } }, 'any'), 100);
});

// ══════════════════════════════════════════════
// معیارها
// ══════════════════════════════════════════════

test('معیارهای ناقص با پیش‌فرض کامل می‌شوند', () => {
  const c = normalizeCriteria({});
  assert.equal(c.direction, 'any');
  assert.deepEqual(c.pivots, []);
  assert.ok(c.tolerancePercent > 0);
});

test('نقاط تکراری و نامرتب پاک‌سازی می‌شوند', () => {
  assert.deepEqual(normalizeCriteria({ pivots: [40, 0, 20, 20, -3, 'x'] }).pivots, [0, 20, 40]);
});

// ══════════════════════════════════════════════
// 🔴 نمره‌ی نهایی
// ══════════════════════════════════════════════

test('🔴 خط درست قبول می‌شود', () => {
  const r = scoreDrawing({ line: perfectUp, candles: upTrend(), criteria: upCriteria });
  assert.equal(r.passed, true);
  assert.ok(r.score >= 95, `نمره ${r.score}`);
});

test('🔴 دو خطِ متفاوت که هر دو همان کف‌ها را می‌گیرند، هر دو قبول می‌شوند', () => {
  // خط روند یک جواب دقیق ندارد؛ یک محدوده‌ی قابل دفاع دارد
  const viaFirstTwo = { a: { index: 0, price: 4000 }, b: { index: 20, price: 4020 } };
  const viaLastTwo = { a: { index: 20, price: 4020 }, b: { index: 40, price: 4040 } };

  const r1 = scoreDrawing({ line: viaFirstTwo, candles: upTrend(), criteria: upCriteria });
  const r2 = scoreDrawing({ line: viaLastTwo, candles: upTrend(), criteria: upCriteria });
  assert.equal(r1.passed, true);
  assert.equal(r2.passed, true);
});

test('🔴 خط با جهت اشتباه رد می‌شود', () => {
  const wrong = { a: { index: 0, price: 4100 }, b: { index: 40, price: 4000 } };
  const r = scoreDrawing({ line: wrong, candles: upTrend(), criteria: upCriteria });
  assert.equal(r.passed, false);
  assert.ok(r.feedback.some((f) => /صعودی/.test(f)), 'باید بگوید مشکل از جهت است');
});

test('خط بی‌ربط نمره‌ی پایین و بازخورد روشن می‌گیرد', () => {
  const far = { a: { index: 0, price: 4500 }, b: { index: 40, price: 4600 } };
  const r = scoreDrawing({ line: far, candles: upTrend(), criteria: upCriteria });
  assert.ok(r.score < PASS_THRESHOLD);
  assert.ok(r.feedback.length > 0);
});

test('بازخورد فارسی و قابل‌فهم است، نه شناسه', () => {
  const r = scoreDrawing({
    line: { a: { index: 0, price: 4060 }, b: { index: 40, price: 4100 } },
    candles: upTrend(), criteria: upCriteria,
  });
  for (const f of r.feedback) {
    assert.ok(f.length > 20, `بازخورد باید توضیح باشد: «${f}»`);
    assert.ok(!/^[a-z-]+$/.test(f));
  }
});

test('تفکیک نمره برمی‌گردد تا کاربر بفهمد کجا را باخت', () => {
  const r = scoreDrawing({ line: perfectUp, candles: upTrend(), criteria: upCriteria });
  for (const key of ['coverage', 'cleanliness', 'direction', 'hits', 'misses', 'breaches']) {
    assert.ok(key in r.breakdown, `${key} باید در تفکیک باشد`);
  }
});

test('تمرین بدون نقطه‌ی کلیدی نمی‌شکند', () => {
  const r = scoreDrawing({ line: perfectUp, candles: upTrend(), criteria: { direction: 'up', pivots: [] } });
  assert.ok(Number.isInteger(r.score));
});
