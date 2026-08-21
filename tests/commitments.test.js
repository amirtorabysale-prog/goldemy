import test from 'node:test';
import assert from 'node:assert/strict';

import {
  evaluateCommitment, describeCommitment, labelFor, KNOWN_COMMITMENTS, MIN_TRADES_TO_JUDGE,
} from '../server/services/commitments.js';

/**
 * تعهد و پیگیری — تفاوت «نصیحت» با «کوچینگ».
 *
 * دو ادعای مهم که این تست‌ها نگه می‌دارند:
 *
 * ۱. فقط رفتارِ *بعد از* تعهد سنجیده می‌شود. اگر گذشته را هم بشماریم، کاربری که
 *    واقعاً عوض شده باز هم شکست‌خورده به‌نظر می‌رسد — و مربی‌ای که تلاش را
 *    نمی‌بیند، دیگر مربی نیست.
 *
 * ۲. با نمونه‌ی کم، حکم صادر نمی‌شود. «pending» یعنی هنوز معلوم نیست، نه شکست.
 */

const E = 18_000_000;
const T0 = new Date('2026-08-10T12:00:00Z');   // لحظه‌ی تعهد
const before = (h) => new Date(T0.getTime() - h * 3600_000);
const after = (h) => new Date(T0.getTime() + h * 3600_000);

let seq = 0;
const trade = (over = {}) => {
  seq += 1;
  const at = over.at ?? after(seq);
  return {
    id: `t${seq}`, type: 'BUY', goldAmount: 1, entryPrice: E,
    takeProfit: E + 2_000_000, stopLoss: E - 1_000_000, exitPrice: E + 2_000_000,
    pnl: 300_000, isFomo: false, isRevenge: false,
    createdAt: at, closedAt: at, ...over,
  };
};
const commitment = (patternId, over = {}) => ({
  patternId, rule: 'قانون آزمایشی', createdAt: T0, ...over,
});

// ══════════════════════════════════════════════
// 🔴 فقط رفتار بعد از تعهد شمرده می‌شود
// ══════════════════════════════════════════════

test('🔴 تخلف‌های قبل از تعهد، تعهد را شکسته حساب نمی‌کنند', () => {
  const trades = [
    // ۵ تخلف، همه *قبل* از تعهد
    ...Array.from({ length: 5 }, (_, i) => trade({ stopLoss: null, at: before(i + 1) })),
    // ۴ معامله‌ی درست، بعد از تعهد
    ...Array.from({ length: 4 }, (_, i) => trade({ at: after(i + 1) })),
  ];
  const e = evaluateCommitment(commitment('stopless-losses'), trades);
  assert.equal(e.status, 'kept', 'گذشته نباید تلاش بعدی را باطل کند');
  assert.equal(e.tradesSince, 4);
});

test('تخلف بعد از تعهد، شکسته حساب می‌شود', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ stopLoss: null, at: after(i + 1) }));
  const e = evaluateCommitment(commitment('stopless-losses'), trades);
  assert.equal(e.status, 'broken');
  assert.match(e.detail, /0 از 5/);
});

// ══════════════════════════════════════════════
// نمونه‌ی کم = هنوز معلوم نیست، نه شکست
// ══════════════════════════════════════════════

test('با معاملات کم، حکمی صادر نمی‌شود', () => {
  const trades = Array.from({ length: MIN_TRADES_TO_JUDGE - 1 }, (_, i) => trade({ stopLoss: null, at: after(i + 1) }));
  const e = evaluateCommitment(commitment('stopless-losses'), trades);
  assert.equal(e.status, 'pending');
  assert.match(e.detail, /کافی نیست/);
});

test('بدون هیچ معامله‌ای بعد از تعهد، وضعیت معلق است', () => {
  const e = evaluateCommitment(commitment('stopless-losses'), []);
  assert.equal(e.status, 'pending');
  assert.equal(e.tradesSince, 0);
});

test('متن پیگیریِ حالت معلق، مربی را از حکم دادن منع می‌کند', () => {
  const e = evaluateCommitment(commitment('stopless-losses'), []);
  assert.match(describeCommitment(e), /حکم نده/);
});

// ══════════════════════════════════════════════
// هر تعهد، سنجه‌ی خودش
// ══════════════════════════════════════════════

test('تعهد حد ضرر با نرخ بالا رعایت‌شده است', () => {
  const trades = [
    ...Array.from({ length: 9 }, (_, i) => trade({ at: after(i + 1) })),
    trade({ stopLoss: null, at: after(10) }),
  ];
  const e = evaluateCommitment(commitment('stopless-losses'), trades);
  assert.equal(e.status, 'kept', 'نرخ ۹۰٪ باید قبول شود');
  assert.equal(e.rate, 90);
});

test('تعهد نزدن معامله‌ی انتقامی با یک مورد هم می‌شکند', () => {
  const trades = [
    ...Array.from({ length: 5 }, (_, i) => trade({ at: after(i + 1) })),
    trade({ isRevenge: true, at: after(6) }),
  ];
  assert.equal(evaluateCommitment(commitment('revenge'), trades).status, 'broken');
});

test('تعهد انتقامی وقتی هیچ موردی نبوده، رعایت‌شده است', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ at: after(i + 1) }));
  const e = evaluateCommitment(commitment('revenge'), trades);
  assert.equal(e.status, 'kept');
  assert.match(e.detail, /هیچ ورودِ شتاب‌زده/);
});

test('تعهد آرام‌ماندن با یک معامله‌ی مضطرب/هیجانی هم می‌شکند', () => {
  const trades = [
    ...Array.from({ length: 5 }, (_, i) => trade({ emotionScore: 1, at: after(i + 1) })),
    trade({ emotionScore: 5, at: after(6) }),
  ];
  assert.equal(evaluateCommitment(commitment('emotion-state'), trades).status, 'broken');
});

test('تعهد آرام‌ماندن وقتی هیچ چک‌اینِ مضطرب/هیجانی‌ای نبوده، رعایت‌شده است', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ emotionScore: 2, at: after(i + 1) }));
  const e = evaluateCommitment(commitment('emotion-state'), trades);
  assert.equal(e.status, 'kept');
  assert.match(e.detail, /هیچ‌کدام را مضطرب/);
});

test('تعهد آرام‌ماندن بدونِ هیچ چک‌این احساسی‌ای، هنوز معلوم نیست', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ at: after(i + 1) })); // بدون emotionScore
  const e = evaluateCommitment(commitment('emotion-state'), trades);
  assert.equal(e.status, 'pending');
});

test('تعهد نگه داشتن سود تا هدف، فقط روی معاملات سوددهِ هدف‌دار سنجیده می‌شود', () => {
  const trades = [
    ...Array.from({ length: 4 }, (_, i) => trade({ exitPrice: E + 2_000_000, at: after(i + 1) })),
    // زیان‌ها نباید در این سنجه بیایند
    ...Array.from({ length: 3 }, (_, i) => trade({ pnl: -400_000, exitPrice: E - 1_000_000, at: after(i + 5) })),
  ];
  const e = evaluateCommitment(commitment('early-exit'), trades);
  assert.equal(e.status, 'kept');
  assert.match(e.detail, /4 از 4/);
});

test('بستن زودهنگام سود، تعهدش را می‌شکند', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ pnl: 200_000, exitPrice: E + 200_000, at: after(i + 1) }));
  assert.equal(evaluateCommitment(commitment('early-exit'), trades).status, 'broken');
});

test('تعهد ثابت نگه داشتن حجم، بزرگ شدن بعد از ضرر را می‌گیرد', () => {
  const trades = [];
  for (let i = 0; i < 4; i++) {
    trades.push(trade({ pnl: -300_000, goldAmount: 1, exitPrice: E - 1_000_000, at: after(i * 2 + 1) }));
    trades.push(trade({ goldAmount: 3, at: after(i * 2 + 2) }));
  }
  const e = evaluateCommitment(commitment('size-up-after-loss'), trades);
  assert.equal(e.status, 'broken');
  assert.match(e.detail, /4 مورد از 4/);
});

test('تعهد دوری از ساعت پرخطر، ساعتش را از meta می‌گیرد', () => {
  const at = (h) => new Date(`2026-08-12T${String(h).padStart(2, '0')}:00:00Z`);
  const trades = [
    ...Array.from({ length: 4 }, () => trade({ at: at(5) })),   // ۸:۳۰ تهران
    trade({ at: at(14) }),                                       // ۱۷:۳۰ تهران
  ];
  const kept = evaluateCommitment(commitment('worst-hour', { meta: { hour: 20 } }), trades);
  assert.equal(kept.status, 'kept');

  const broken = evaluateCommitment(commitment('worst-hour', { meta: { hour: 17 } }), trades);
  assert.equal(broken.status, 'broken');
  assert.match(broken.detail, /1 معامله در ساعت 17/);
});

test('تعهد ساعت بدون meta، حکم نمی‌دهد', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ at: after(i + 1) }));
  assert.equal(evaluateCommitment(commitment('worst-hour'), trades).status, 'pending');
});

test('تعهد پیمان روزانه از گزارش‌های روز می‌آید، نه از معاملات', () => {
  const reviews = [
    { date: '2026-08-11', kept: true }, { date: '2026-08-12', kept: true },
    { date: '2026-08-13', kept: true }, { date: '2026-08-14', kept: true },
    { date: '2026-08-15', kept: false },
  ];
  const e = evaluateCommitment(commitment('pact'), [], reviews);
  assert.equal(e.status, 'kept', 'نرخ ۸۰٪ باید قبول شود');
  assert.match(e.detail, /4 از 5/);
});

test('گزارش‌های قبل از تعهد در سنجه‌ی پیمان نمی‌آیند', () => {
  const reviews = [
    { date: '2026-08-01', kept: false }, { date: '2026-08-02', kept: false },
    { date: '2026-08-11', kept: true }, { date: '2026-08-12', kept: true },
  ];
  const e = evaluateCommitment(commitment('pact'), [], reviews);
  assert.match(e.detail, /2 از 2/, 'فقط دو روزِ بعد از تعهد');
});

// ══════════════════════════════════════════════
// یکپارچگی با موتور الگوها
// ══════════════════════════════════════════════

test('هر الگوی شناخته‌شده برچسب فارسی دارد', () => {
  for (const id of KNOWN_COMMITMENTS) {
    assert.ok(labelFor(id), id);
  }
});

test('شناسه‌ی ناشناخته چیزی را نمی‌شکند', () => {
  assert.equal(evaluateCommitment(commitment('یک‌چیز‌جعلی'), []), null);
  assert.equal(labelFor('یک‌چیز‌جعلی'), null);
});

// ══════════════════════════════════════════════
// متن پیگیری
// ══════════════════════════════════════════════

test('نبودِ تعهد، مربی را به ساختن یک قانون سنجش‌پذیر هدایت می‌کند', () => {
  assert.match(describeCommitment(null), /قابل‌سنجش/);
});

test('تعهد شکسته، مربی را به بی‌تعارف بودن وادار می‌کند', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ stopLoss: null, at: after(i + 1) }));
  const text = describeCommitment(evaluateCommitment(commitment('stopless-losses'), trades));
  assert.match(text, /بی‌تعارف/);
  assert.match(text, /❌/);
});

test('تعهد رعایت‌شده تأیید می‌شود، ولی کوتاه', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ at: after(i + 1) }));
  const text = describeCommitment(evaluateCommitment(commitment('stopless-losses'), trades));
  assert.match(text, /✅/);
  assert.match(text, /تأیید کن/);
});

test('متن پیگیری همیشه عددِ سنجش را همراه دارد', () => {
  const trades = Array.from({ length: 5 }, (_, i) => trade({ stopLoss: null, at: after(i + 1) }));
  const text = describeCommitment(evaluateCommitment(commitment('stopless-losses'), trades));
  assert.match(text, /\d/, 'ادعای بی‌عدد بی‌فایده است');
});
