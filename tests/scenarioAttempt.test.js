import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MODES, ATTEMPT_STATUS, canLockPlan, canAct, REVEAL_BUFFER, scenarioLength, advanceCursor, isFinished,
  visibleCandles, contextCandles, normalizedContextBars, priceAtCursor, publicScenario, fullScenario,
  attemptPayload, coachAllowed, validateAttemptPlan, canFinishAttempt, arenaPassThreshold, decisionDurationMs,
} from '../server/services/scenarioAttempt.js';

/**
 * منطق میدان تصمیم.
 *
 * 🛡️ کل ارزش این قابلیت به یک چیز بند است: کاربر نباید آینده را ببیند و نباید
 * بداند چه رفتاری از او سنجیده می‌شود. اگر این تست‌ها بشکنند، سناریو دیگر رفتار
 * طبیعی کاربر را نمی‌سنجد و کل سیستم بی‌معنا می‌شود.
 */

const candle = (i) => ({ time: 1_800_000_000 + i * 60, open: 100 + i, high: 105 + i, low: 95 + i, close: 100 + i });
const dataset = { candles: Array.from({ length: 200 }, (_, i) => candle(i)), timeframe: 15 };
const scenario = {
  id: 's1', title: 'پولبک به خط روند',
  startIndex: 20, endIndex: 119,
  testedBehavior: 'fomo',
  criticalPoints: [{ at: 40, note: 'شتاب صعودی' }],
  acceptableDecisions: [{ kind: 'wait' }],
  violations: [{ id: 'no-stop', weight: 30 }],
};
const attempt = (over = {}) => ({ id: 'a1', mode: MODES.ASSESS, cursor: 0, ...over });

// ══════════════════════════════════════════════
// طول و نشانگر
// ══════════════════════════════════════════════

test('طول سناریو شامل هر دو سرِ بازه است', () => {
  assert.equal(scenarioLength(scenario), 100);
  assert.equal(scenarioLength({ startIndex: 5, endIndex: 5 }), 1);
});

test('نشانگر با هر درخواست جلو می‌رود', () => {
  assert.equal(advanceCursor(0, 1, scenario), 1);
  assert.equal(advanceCursor(10, 5, scenario), 15);
});

test('🔴 نشانگر هرگز عقب نمی‌رود', () => {
  // عقب رفتن یعنی کاربر می‌تواند تصمیمش را بعد از دیدن نتیجه پس بگیرد
  assert.equal(advanceCursor(50, -10, scenario), 51);
  assert.equal(advanceCursor(50, 0, scenario), 51);
  assert.equal(advanceCursor(50, NaN, scenario), 51);
});

test('🔴 نشانگر از انتهای سناریو جلوتر نمی‌رود', () => {
  assert.equal(advanceCursor(99, 50, scenario), 99);
  assert.equal(advanceCursor(0, 10_000, scenario), 99);
});

test('پایان سناریو درست تشخیص داده می‌شود', () => {
  assert.equal(isFinished(0, scenario), false);
  assert.equal(isFinished(98, scenario), false);
  assert.equal(isFinished(99, scenario), true);
  assert.equal(isFinished(0, { startIndex: 0, endIndex: -1 }), true, 'سناریوی خالی');
});

// ══════════════════════════════════════════════
// 🔴 آینده به مرورگر نمی‌رود
// ══════════════════════════════════════════════

test('🔴 فقط کندل‌های تا نشانگر (به‌علاوه بافر) فرستاده می‌شوند', () => {
  const seen = visibleCandles(dataset, scenario, 30);
  assert.equal(seen.length, 30 + REVEAL_BUFFER + 1);
  // آخرین کندلِ فرستاده‌شده باید کندلِ (startIndex + cursor + buffer) باشد
  assert.equal(seen[seen.length - 1].time, dataset.candles[20 + 30 + REVEAL_BUFFER].time);
});

test('🔴 در ابتدای سناریو، کل تاریخچه لو نمی‌رود', () => {
  const seen = visibleCandles(dataset, scenario, 0);
  assert.equal(seen.length, REVEAL_BUFFER + 1);
  assert.equal(seen[0].time, dataset.candles[20].time, 'از startIndex شروع می‌شود، نه از صفر');
});

test('🔴 هیچ کندلی جلوتر از نشانگر فرستاده نمی‌شود', () => {
  // 🐛 بافر ده‌تایی باعث می‌شد چارت ده کندلِ آینده را رسم کند — یعنی کاربر
  // جواب را می‌دید و بعد تصمیم می‌گرفت. این تست همان را برای همیشه می‌بندد.
  assert.equal(REVEAL_BUFFER, 0, 'پخش درخواستی است، نه پیوسته؛ بافر فقط آینده را لو می‌داد');
  for (const cursor of [0, 1, 17, 50]) {
    const seen = visibleCandles(dataset, scenario, cursor);
    assert.equal(seen.length, cursor + 1, `در نشانگر ${cursor} باید دقیقاً ${cursor + 1} کندل باشد`);
    assert.equal(seen[seen.length - 1].time, dataset.candles[20 + cursor].time,
      'آخرین کندلِ دیده‌شده باید دقیقاً کندلِ نشانگر باشد');
  }
});

test('🔴 کندل‌های زمینه گذشته‌اند، نه آینده', () => {
  const ctx = contextCandles(dataset, scenario);
  assert.ok(ctx.length > 0, 'کاربر باید تصویری از قبلِ سناریو داشته باشد');
  assert.ok(ctx.every((c) => c.time < dataset.candles[20].time),
    'هر کندلِ زمینه باید پیش از شروع سناریو باشد');
});

test('contextBars سفارشی از مرز دیتاست و startIndex بیرون نمی‌رود', () => {
  assert.equal(contextCandles(dataset, { ...scenario, startIndex: 3, contextBars: 60 }).length, 3);
  assert.deepEqual(contextCandles(dataset, { ...scenario, contextBars: 7 }), dataset.candles.slice(13, 20));
  assert.deepEqual(contextCandles(dataset, { ...scenario, contextBars: 0 }), []);
});

test('مقدار پیش‌فرض و نرمال‌سازی contextBars در API و برش داده یکسان است', () => {
  assert.equal(normalizedContextBars({}), 60);
  assert.equal(normalizedContextBars({ contextBars: 7.9 }), 7);
  assert.equal(normalizedContextBars({ contextBars: -10 }), 0);
  assert.equal(publicScenario({ ...scenario, contextBars: 7.9 }, dataset).contextBars, 7);
});

test('🔴 بافر هیچ‌وقت از انتهای سناریو جلو نمی‌زند', () => {
  const seen = visibleCandles(dataset, scenario, 99);
  assert.equal(seen.length, 100, 'کل سناریو، نه یک کندل بیشتر');
  assert.equal(seen[seen.length - 1].time, dataset.candles[119].time);
  // کندل ۱۲۰ به بعد اصلاً بخشی از سناریو نیست و نباید دیده شود
  assert.ok(!seen.some((c) => c.time >= dataset.candles[120].time));
});

test('دیتاست خالی چیزی را نمی‌شکند', () => {
  assert.deepEqual(visibleCandles({ candles: [] }, scenario, 10), []);
  assert.deepEqual(visibleCandles(null, scenario, 10), []);
});

test('قیمت اجرا، بسته‌شدنِ کندلِ نشانگر است', () => {
  assert.equal(priceAtCursor(dataset, scenario, 0), dataset.candles[20].close);
  assert.equal(priceAtCursor(dataset, scenario, 15), dataset.candles[35].close);
  assert.equal(priceAtCursor({ candles: [] }, scenario, 0), null);
});

// ══════════════════════════════════════════════
// 🔴 سناریو رازش را در حالت ارزیابی نمی‌گوید
// ══════════════════════════════════════════════

test('🔴 شکل عمومی timeframe را فقط از دیتاست می‌خواند و اطلاعات حساس ندارد', () => {
  const pub = publicScenario({ ...scenario, timeframe: 999 }, dataset);
  const serialized = JSON.stringify(pub);

  assert.equal('testedBehavior' in pub, false);
  assert.equal('criticalPoints' in pub, false);
  assert.equal('acceptableDecisions' in pub, false);
  assert.equal('violations' in pub, false);
  assert.ok(!serialized.includes('fomo'), 'حتی نام رفتار هم نباید در خروجی باشد');
  assert.ok(!serialized.includes('شتاب صعودی'));
  assert.equal(pub.timeframe, 15);
});

test('🔴 ستون تازه‌ی Scenario خودبه‌خود لو نمی‌رود', () => {
  // فردا اگر فیلدی مثل «پاسخ درست» اضافه شود، نباید ناخواسته به مرورگر برود
  const withSecret = { ...scenario, correctAnswer: 'وارد نشو', internalNote: 'راز' };
  const serialized = JSON.stringify(publicScenario(withSecret, dataset));
  assert.ok(!serialized.includes('وارد نشو'));
  assert.ok(!serialized.includes('راز'));
});

test('شکل کامل همه‌چیز را دارد — برای بعد از پایان', () => {
  const full = fullScenario(scenario, dataset);
  assert.equal(full.testedBehavior, 'fomo');
  assert.deepEqual(full.criticalPoints, scenario.criticalPoints);
});

// ══════════════════════════════════════════════
// 🔴 بسته‌ی وضعیت
// ══════════════════════════════════════════════

test('🔴 در حالت ارزیابی و وسط سناریو، راز باز نمی‌شود', () => {
  const payload = attemptPayload({ attempt: attempt({ cursor: 40 }), scenario, dataset });
  assert.equal(payload.finished, false);
  assert.equal('testedBehavior' in payload.scenario, false);
  assert.ok(!JSON.stringify(payload.scenario).includes('fomo'));
});

test('🔴 رسیدن به کندل آخر، پیش از finish رسمی راز را باز نمی‌کند', () => {
  const payload = attemptPayload({ attempt: attempt({ cursor: 99 }), scenario, dataset });
  assert.equal(payload.reachedEnd, true);
  assert.equal(payload.finished, false);
  assert.equal('criticalPoints' in payload.scenario, false);
  assert.equal('acceptableDecisions' in payload.scenario, false);
  assert.equal('violations' in payload.scenario, false);
});

test('فقط پس از finish رسمی راز باز می‌شود', () => {
  const payload = attemptPayload({ attempt: attempt({ cursor: 99, finishedAt: new Date() }), scenario, dataset });
  assert.equal(payload.finished, true);
  assert.equal(payload.scenario.testedBehavior, 'fomo');
});

test('🔴 حالت اصلاح نیز پیش از finish رسمی راز را باز نمی‌کند', () => {
  const payload = attemptPayload({ attempt: attempt({ mode: MODES.COACH, cursor: 5 }), scenario, dataset });
  assert.equal('testedBehavior' in payload.scenario, false);
  assert.equal('violations' in payload.scenario, false);
});

test('بسته‌ی وضعیت، کندل‌ها را از همان تابع محدودکننده می‌گیرد', () => {
  const payload = attemptPayload({ attempt: attempt({ cursor: 25 }), scenario, dataset });
  assert.deepEqual(payload.candles, visibleCandles(dataset, scenario, 25));
});

test('🔴 در PLANNING فقط زمینه برمی‌گردد و اولین کندل تصمیم افشا نمی‌شود', () => {
  const payload = attemptPayload({ attempt: attempt({ status: ATTEMPT_STATUS.PLANNING }), scenario, dataset });
  assert.equal(payload.status, ATTEMPT_STATUS.PLANNING);
  assert.deepEqual(payload.candles, []);
  assert.equal(payload.context.at(-1).time, dataset.candles[19].time);
  assert.equal(payload.canFinish, false);
});

test('Resume مرحله و مکان دقیق PLANNING و ACTIVE را حفظ می‌کند', () => {
  const planning = attemptPayload({ attempt: attempt({ status: ATTEMPT_STATUS.PLANNING, cursor: 0 }), scenario, dataset });
  const active = attemptPayload({ attempt: attempt({ status: ATTEMPT_STATUS.ACTIVE, cursor: 12, activatedAt: new Date('2026-08-14') }), scenario, dataset });
  assert.equal(planning.candles.length, 0);
  assert.equal(active.candles.length, 13);
  assert.equal(active.candles[0].time, dataset.candles[scenario.startIndex].time);
  assert.equal(active.cursor, 12);
  assert.ok(active.activatedAt);
});

test('زمان تصمیم‌گیری از ACTIVE محاسبه می‌شود، نه زمان ساخت Attempt', () => {
  const a = attempt({ startedAt: new Date('2026-08-14T09:00:00Z'), activatedAt: new Date('2026-08-14T10:00:00Z') });
  assert.equal(decisionDurationMs(a, new Date('2026-08-14T10:02:30Z')), 150_000);
  assert.equal(decisionDurationMs(attempt({ activatedAt: null })), 0);
});

test('ثبت معامله، Advance و Finish پیش از قفل برنامه ممنوع‌اند', () => {
  assert.equal(canAct(attempt({ status: ATTEMPT_STATUS.PLANNING })), false);
  assert.equal(canAct(attempt({ status: ATTEMPT_STATUS.ACTIVE })), true);
  assert.equal(canAct(attempt({ status: ATTEMPT_STATUS.FINISHED, finishedAt: new Date() })), false);
});

test('Pre-plan فقط یک بار قابل قفل‌کردن است و بعد قابل ویرایش نیست', () => {
  assert.equal(canLockPlan(attempt({ status: ATTEMPT_STATUS.PLANNING, plan: null })), true);
  assert.equal(canLockPlan(attempt({ status: ATTEMPT_STATUS.ACTIVE, plan: validPlan() })), false);
});

// ══════════════════════════════════════════════
// 🔴 مربی در حالت ارزیابی حق حرف زدن ندارد
// ══════════════════════════════════════════════

test('🔴 وسط ارزیابی، مربی رد می‌شود', () => {
  assert.equal(coachAllowed(attempt({ cursor: 0 }), scenario), false);
  assert.equal(coachAllowed(attempt({ cursor: 50 }), scenario), false);
  assert.equal(coachAllowed(attempt({ cursor: 98 }), scenario), false);
});

test('پس از پایان رسمی، مربی اجازه دارد', () => {
  assert.equal(coachAllowed(attempt({ cursor: 99, finishedAt: new Date() }), scenario), true);
});

test('در حالت اصلاح نیز مربی پیش از پایان رسمی اجازه ندارد', () => {
  assert.equal(coachAllowed(attempt({ mode: MODES.COACH, cursor: 0 }), scenario), false);
});

test('🔴 finish زودهنگام فقط با تنظیم صریح سناریو مجاز است', () => {
  assert.equal(canFinishAttempt(attempt({ cursor: 50 }), scenario), false);
  assert.equal(canFinishAttempt(attempt({ cursor: 50 }), { ...scenario, allowEarlyFinish: true }), true);
  assert.equal(canFinishAttempt(attempt({ cursor: 99 }), scenario), true);
});

test('حد قبولی میدان از تنظیم همان درس خوانده می‌شود', () => {
  assert.equal(arenaPassThreshold({ arenaPassScore: 83 }), 83);
  assert.equal(arenaPassThreshold(null), 70);
});

// ══════════════════════════════════════════════
// برنامه‌ی پیش از سناریو
// ══════════════════════════════════════════════

const validPlan = (over = {}) => ({ bias: 'up', maxRiskPercent: 0.5, maxTrades: 2, entryConditions: 'تأیید پولبک', invalidationConditions: 'شکست کف', ...over });

test('برنامه‌ی درست با شروط ورود و ابطال پذیرفته می‌شود', () => {
  const r = validateAttemptPlan(validPlan({ note: 'فقط بعد از پولبک' }));
  assert.equal(r.ok, true);
  assert.equal(r.plan.bias, 'up');
  assert.equal(r.plan.maxRiskPercent, 0.5);
});

test('برنامه‌ی نامعتبر رد می‌شود', () => {
  assert.equal(validateAttemptPlan({}).ok, false);
  assert.equal(validateAttemptPlan({ bias: 'sideways', maxRiskPercent: 1, maxTrades: 1 }).ok, false);
  assert.equal(validateAttemptPlan({ bias: 'up', maxRiskPercent: 0, maxTrades: 1 }).ok, false);
  assert.equal(validateAttemptPlan({ bias: 'up', maxRiskPercent: 200, maxTrades: 1 }).ok, false);
  assert.equal(validateAttemptPlan({ bias: 'up', maxRiskPercent: 1, maxTrades: 2.5 }).ok, false);
  assert.equal(validateAttemptPlan({ bias: 'up', maxRiskPercent: 1, maxTrades: -1 }).ok, false);
  assert.equal(validateAttemptPlan(validPlan({ entryConditions: '' })).ok, false);
  assert.equal(validateAttemptPlan(validPlan({ invalidationConditions: '' })).ok, false);
});

test('یادداشت بلند بریده می‌شود', () => {
  const r = validateAttemptPlan(validPlan({ note: 'ا'.repeat(500) }));
  assert.equal(r.plan.note.length, 300);
});
