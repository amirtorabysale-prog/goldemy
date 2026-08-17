import test from 'node:test';
import assert from 'node:assert/strict';

import {
  detectSwings, lineQuality, lineDirection, alignmentOf, scoreAnalysis,
  levelQuality, zoneQuality, channelQuality,
  FLAGS, MIN_TOUCHES, ANALYSIS_WEIGHTS,
} from '../server/services/analysisScore.js';

/**
 * سنجش تحلیلِ کاربر در میدان تصمیم.
 *
 * 🔴 مهم‌ترین چیزی که این تست‌ها نگه می‌دارند: «پایبندی به تحلیل» از «کیفیت
 * تحلیل» مهم‌تر است. خطِ فنیِ بی‌عیبی که بعد نادیده گرفته می‌شود، از خط متوسطی
 * که واقعاً مبنای تصمیم بوده کم‌ارزش‌تر است.
 */

/**
 * روند صعودی با کف‌های چرخشی روی خط price = 4000 + i.
 * کف‌ها در ۱۰، ۳۰ و ۵۰ می‌نشینند و بقیه بالاتر از خط‌اند.
 */
const PIVOTS = [10, 30, 50];

function upTrend(n = 70) {
  return Array.from({ length: n }, (_, i) => {
    const onLine = 4000 + i;
    const dist = Math.min(...PIVOTS.map((p) => Math.abs(i - p)));
    // کفِ چرخشی دقیقاً روی خط؛ هرچه دورتر، بالاتر — تا نقطه‌ی چرخش واقعاً
    // پایین‌ترین نقطه‌ی محله‌ی خودش باشد.
    const low = onLine + Math.min(90, dist * 7);
    // ⚠️ ارتفاع کندل باید از تلورانس (نیم‌درصد ≈ ۲۰ واحد در این قیمت) بزرگ‌تر
    // باشد، وگرنه خطی که روی سقف‌ها کشیده شده هم در فاصله‌ی مجازِ کف‌ها می‌افتد
    // و تست چیزی را که ادعا می‌کند نمی‌سنجد.
    const high = low + 60;
    return { time: 1786000000 + i * 300, open: low + 12, close: high - 12, high, low };
  });
}

const CANDLES = upTrend();

/** خطی که دقیقاً روی سه کف چرخشی می‌نشیند. */
const goodLine = { a: { index: 10, price: 4010 }, b: { index: 50, price: 4050 } };
/** خطی که از هیچ نقطه‌ی چرخشی رد نمی‌شود. */
const arbitrary = { a: { index: 5, price: 4200 }, b: { index: 60, price: 4260 } };

const drawing = (over = {}) => ({ id: 'd1', kind: 'trendline', atCursor: 0, line: goodLine, ...over });
const trade = (over = {}) => ({ id: 't1', type: 'buy', openCursor: 20, stopLoss: null, ...over });

// ══════════════════════════════════════════════
// نقاط چرخش
// ══════════════════════════════════════════════

test('🔴 کف‌های چرخشی از روی خودِ کندل‌ها پیدا می‌شوند', () => {
  // اینجا کلید جواب نداریم — سناریو یک بازه‌ی واقعی بازار است و ده خط قابل
  // دفاع دارد. پس نقاط باید خودکار پیدا شوند.
  const { lows } = detectSwings(CANDLES);
  for (const p of PIVOTS) assert.ok(lows.includes(p), `کف ${p} باید پیدا شود`);
});

test('کندل‌های ابتدا و انتها چرخش حساب نمی‌شوند', () => {
  const { lows, highs } = detectSwings(CANDLES, 3);
  assert.ok(lows.every((i) => i >= 3 && i < CANDLES.length - 3));
  assert.ok(highs.every((i) => i >= 3 && i < CANDLES.length - 3));
});

test('نمودار خالی یا کوتاه نمی‌شکند', () => {
  assert.deepEqual(detectSwings([]).lows, []);
  assert.deepEqual(detectSwings(CANDLES.slice(0, 4)).lows, []);
  assert.deepEqual(detectSwings(null).lows, []);
});

// ══════════════════════════════════════════════
// کیفیت خط
// ══════════════════════════════════════════════

test('جهت خط از شیبش خوانده می‌شود', () => {
  assert.equal(lineDirection(goodLine), 'up');
  assert.equal(lineDirection({ a: { index: 0, price: 100 }, b: { index: 10, price: 50 } }), 'down');
});

test('🔴 خطی که سه کف چرخشی را می‌گیرد، خط روند است', () => {
  const q = lineQuality(goodLine, CANDLES);
  assert.ok(q.touches.length >= MIN_TOUCHES);
  assert.ok(q.score >= 90, `نمره ${q.score}`);
  assert.equal(q.arbitrary, false);
});

test('🔴 خطی که هیچ نقطه‌ی چرخشی را وصل نمی‌کند، دلبخواهی است', () => {
  const q = lineQuality(arbitrary, CANDLES);
  assert.equal(q.score, 0);
  assert.equal(q.arbitrary, true);
});

test('خط صعودی با کف‌ها سنجیده می‌شود، نه سقف‌ها', () => {
  // خطی روی سقف‌ها کشیده شده ولی شیبش صعودی است — نباید با کف‌ها جور دربیاید.
  // نقطه‌ها از خودِ داده گرفته می‌شوند، نه عدد ثابت، وگرنه با هر تغییر در
  // فیکسچر تست بی‌سروصدا چیز دیگری را می‌سنجد.
  const overHighs = {
    a: { index: 10, price: CANDLES[10].high },
    b: { index: 50, price: CANDLES[50].high },
  };
  assert.ok(lineQuality(overHighs, CANDLES).score < lineQuality(goodLine, CANDLES).score,
    'خطی که روی سقف‌ها نشسته نباید به‌اندازه‌ی خطی که کف‌ها را وصل می‌کند امتیاز بگیرد');
});

// ══════════════════════════════════════════════
// 🔴 کیفیت سطح، ناحیه و کانال — ابزارهایی که قبلاً هیچ‌وقت نمره نمی‌گرفتند
// ══════════════════════════════════════════════

test('🔴 سطحی که روی یک کفِ چرخشیِ واقعی نشسته، نمره می‌گیرد', () => {
  const q = levelQuality(CANDLES[10].low, CANDLES);
  assert.ok(q.score > 0, `نمره ${q.score}`);
  assert.equal(q.arbitrary, false);
});

test('🔴 سطحی که از هیچ نقطه‌ی چرخشی رد نمی‌شود، دلبخواهی است', () => {
  const q = levelQuality(CANDLES[10].low + 500, CANDLES);
  assert.equal(q.score, 0);
  assert.equal(q.arbitrary, true);
});

test('🔴 ناحیه‌ای که یک کفِ چرخشی را در بر می‌گیرد، نمره می‌گیرد', () => {
  const q = zoneQuality(CANDLES[10].low - 5, CANDLES[10].low + 5, CANDLES);
  assert.ok(q.score > 0, `نمره ${q.score}`);
  assert.equal(q.arbitrary, false);
});

test('ناحیه‌ی دور از هر چرخشی، دلبخواهی است', () => {
  const q = zoneQuality(CANDLES[10].low + 490, CANDLES[10].low + 510, CANDLES);
  assert.equal(q.score, 0);
});

test('🔴 کانالی که هر دو مرزش کف و سقفِ واقعی را می‌گیرد، بهتر از کانالی با آفستِ اشتباه نمره می‌گیرد', () => {
  // سقف‌های چرخشیِ همین فیکسچر (نه فرضی) در اندیس‌های ۲۰ و ۴۰ نشسته‌اند
  // (detectSwings همین را برمی‌گرداند). آفستی که خطِ پایه را دقیقاً روی همان دو
  // نقطه ببرد، از روی خودِ داده حساب می‌شود — نه عددی ثابت — تا با هر تغییرِ
  // فیکسچر بی‌سروصدا چیز دیگری را نسنجد.
  const { highs } = detectSwings(CANDLES);
  const [i1, i2] = highs;
  const onBaseAt = (index) => goodLine.a.price + (goodLine.b.price - goodLine.a.price) * (index - goodLine.a.index) / (goodLine.b.index - goodLine.a.index);
  const correctOffset = CANDLES[i1].high - onBaseAt(i1);
  assert.ok(Math.abs((onBaseAt(i2) + correctOffset) - CANDLES[i2].high) < 1e-6, 'آفست باید روی هر دو سقف یکسان باشد');

  const correct = channelQuality(goodLine, correctOffset, CANDLES);
  const wrong = channelQuality(goodLine, 0, CANDLES);
  assert.ok(correct.score > wrong.score, `درست ${correct.score} باید از اشتباه ${wrong.score} بیشتر باشد`);
  assert.equal(correct.arbitrary, false);
});

// ══════════════════════════════════════════════
// 🔴 پایبندی به تحلیل
// ══════════════════════════════════════════════

test('🔴 معامله در جهت خطِ کشیده‌شده، هم‌راستا است', () => {
  const r = alignmentOf([drawing()], [trade({ type: 'buy' })]);
  assert.equal(r.score, 100);
  assert.ok(r.flags.includes(FLAGS.ALIGNED));
});

test('🔴 معامله خلاف جهت خطِ خودت، علامت می‌خورد', () => {
  const r = alignmentOf([drawing()], [trade({ type: 'sell' })]);
  assert.equal(r.score, 0);
  assert.ok(r.flags.includes(FLAGS.TRADED_AGAINST_LINE));
});

test('🔴 خطی که بعد از ورود کشیده شده، مبنای آن ورود حساب نمی‌شود', () => {
  // وگرنه «تحلیل» فقط توجیهِ تصمیمِ گرفته‌شده می‌شد
  const r = alignmentOf([drawing({ atCursor: 40 })], [trade({ openCursor: 20 })]);
  assert.ok(r.flags.includes(FLAGS.DREW_AFTER_TRADING));
  assert.deepEqual(r.details[0].verdict, 'no-line-before');
});

test('ورود بدون هیچ تحلیلی، نمره‌ی پایین و پیام روشن می‌گیرد', () => {
  const r = alignmentOf([], [trade()]);
  assert.equal(r.score, 40);
  assert.ok(r.flags.includes(FLAGS.NO_ANALYSIS));
});

test('بدون معامله، پایبندی سنجیده نمی‌شود', () => {
  assert.equal(alignmentOf([drawing()], []).score, null);
});

test('🔴 حد ضررِ سمتِ اشتباهِ خط روند علامت می‌خورد', () => {
  // در خرید روی خط صعودی، حد ضرر باید زیر خط باشد
  const above = alignmentOf([drawing()], [trade({ type: 'buy', openCursor: 20, stopLoss: 4100 })]);
  assert.ok(above.flags.includes(FLAGS.STOP_IGNORES_LINE));

  const below = alignmentOf([drawing()], [trade({ type: 'buy', openCursor: 20, stopLoss: 4005 })]);
  assert.ok(!below.flags.includes(FLAGS.STOP_IGNORES_LINE));
});

test('چند معامله: نسبت هم‌راستاها ملاک است', () => {
  const r = alignmentOf([drawing()], [
    trade({ id: 'a', type: 'buy' }),
    trade({ id: 'b', type: 'sell' }),
  ]);
  assert.equal(r.score, 50);
});

// ══════════════════════════════════════════════
// 🔴 هم‌راستایی با سطح و ناحیه — نقشِ حمایت/مقاومت از قیمتِ ورود معلوم می‌شود
// ══════════════════════════════════════════════

const level = (over = {}) => ({ id: 'l1', kind: 'level', atCursor: 0, price: 4020, ...over });
const zone = (over = {}) => ({ id: 'z1', kind: 'zone', atCursor: 0, min: 4015, max: 4025, ...over });

test('🔴 ورود بالای سطح یعنی کاربر آن را حمایت می‌بیند — خرید هم‌راستاست', () => {
  const r = alignmentOf([level()], [trade({ type: 'buy', entryPrice: 4030 })]);
  assert.equal(r.score, 100);
});

test('🔴 ورود پایین سطح یعنی کاربر آن را مقاومت می‌بیند — فروش هم‌راستاست', () => {
  const r = alignmentOf([level()], [trade({ type: 'sell', entryPrice: 4010 })]);
  assert.equal(r.score, 100);
});

test('خرید زیرِ سطحی که به‌عنوان مقاومت دیده می‌شود، خلاف‌جهت است', () => {
  const r = alignmentOf([level()], [trade({ type: 'buy', entryPrice: 4010 })]);
  assert.equal(r.score, 0);
  assert.ok(r.flags.includes(FLAGS.TRADED_AGAINST_LINE));
});

test('همان قاعده برای ناحیه هم برقرار است', () => {
  const r = alignmentOf([zone()], [trade({ type: 'buy', entryPrice: 4030 })]);
  assert.equal(r.score, 100);
});

// ══════════════════════════════════════════════
// 🔴 نمره‌ی نهایی تحلیل
// ══════════════════════════════════════════════

test('🔴 پایبندی وزن بیشتری از کیفیت دارد', () => {
  assert.ok(ANALYSIS_WEIGHTS.alignment > ANALYSIS_WEIGHTS.quality);

  // خط عالی ولی معامله‌ی خلافش، در برابر خط متوسط ولی معامله‌ی هم‌جهت
  const ignoredPerfect = scoreAnalysis({
    drawings: [drawing()], trades: [trade({ type: 'sell' })], candles: CANDLES,
  });
  const followedAverage = scoreAnalysis({
    drawings: [drawing({ line: { a: { index: 10, price: 4010 }, b: { index: 30, price: 4030 } } })],
    trades: [trade({ type: 'buy' })], candles: CANDLES,
  });
  assert.ok(followedAverage.score > ignoredPerfect.score,
    `پایبندی ${followedAverage.score} باید از کیفیتِ نادیده‌گرفته‌شده ${ignoredPerfect.score} بالاتر باشد`);
});

test('تحلیل خوب و پایبندی کامل، نمره‌ی بالا می‌گیرد', () => {
  const r = scoreAnalysis({ drawings: [drawing()], trades: [trade({ type: 'buy' })], candles: CANDLES });
  assert.ok(r.score >= 90, `نمره ${r.score}`);
  assert.ok(r.notes.some((n) => n.flag === FLAGS.ALIGNED));
});

test('🔴 بهترین خط ملاک است، نه میانگین', () => {
  // کسی که چند خط امتحان کرده نباید به‌خاطر خط‌های کنارگذاشته جریمه شود
  const r = scoreAnalysis({
    drawings: [drawing({ id: 'x', line: arbitrary }), drawing({ id: 'y', line: goodLine })],
    trades: [trade({ type: 'buy' })], candles: CANDLES,
  });
  assert.ok(r.quality >= 90);
});

test('همه‌ی خط‌ها دلبخواهی باشند، علامت می‌خورد', () => {
  const r = scoreAnalysis({
    drawings: [drawing({ line: arbitrary })], trades: [trade({ type: 'buy' })], candles: CANDLES,
  });
  assert.ok(r.flags.includes(FLAGS.ARBITRARY_LINE));
});

test('نه خطی و نه معامله‌ای: تحلیل سنجیده نمی‌شود', () => {
  assert.equal(scoreAnalysis({ drawings: [], trades: [], candles: CANDLES }).score, null);
});

test('کشیدن خط بدون معامله، فقط کیفیتش سنجیده می‌شود', () => {
  const r = scoreAnalysis({ drawings: [drawing()], trades: [], candles: CANDLES });
  assert.equal(r.score, r.quality);
  assert.equal(r.alignment, null);
});

test('سطح افقی در سنجش خط روند («quality») دخالت نمی‌کند', () => {
  // این فیلد عمداً همیشه فقط مالِ trendline می‌ماند. نمره‌ی کلیِ تحلیل اما زیر
  // تست بعدی، از سطح هم تأثیر می‌گیرد — همان چیزی که analysisQuality نشان می‌دهد.
  const r = scoreAnalysis({
    drawings: [{ id: 'l1', kind: 'level', atCursor: 0, price: 4020 }],
    trades: [trade()], candles: CANDLES,
  });
  assert.equal(r.quality, null, 'سطح، خط روند نیست');
});

test('🔴 ولی سطح در نمره‌ی کلیِ تحلیل (analysisQuality) حساب می‌شود', () => {
  // 🐛 قبلاً کاربری که با سطح حمایت/مقاومت تحلیل می‌کرد هیچ نمره‌ای نمی‌گرفت،
  // انگار اصلاً چیزی نکشیده — دقیقاً همین باگ.
  const r = scoreAnalysis({
    drawings: [level()], trades: [trade({ type: 'buy', entryPrice: 4030 })], candles: CANDLES,
  });
  assert.ok(r.analysisQuality > 0, `کیفیت کلی ${r.analysisQuality}`);
  assert.equal(r.alignment, 100);
  assert.ok(r.score > 0, `نمره ${r.score}`);
});

test('هر علامت متن فارسی قابل‌فهم دارد', () => {
  const r = scoreAnalysis({ drawings: [], trades: [trade()], candles: CANDLES });
  for (const n of r.notes) {
    assert.ok(n.text.length > 25, `متن ${n.flag} باید توضیح باشد`);
    assert.ok(!/^[a-z-]+$/.test(n.text));
  }
});
