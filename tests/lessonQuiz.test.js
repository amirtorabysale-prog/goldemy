import test from 'node:test';
import assert from 'node:assert/strict';

import {
  publicQuestion, publicLesson, normalizeOptions, gradeQuiz, nextReviewAt,
  mergeProgress, dueForReview, PASS_THRESHOLD,
} from '../server/services/lessonQuiz.js';

/**
 * درس و آزمون مفهومی.
 *
 * 🔴 مهم‌ترین تست‌های این فایل آن‌هایی هستند که نشتِ پاسخ درست را می‌گیرند. یک
 * آزمونی که جوابش در پاسخ شبکه بیاید، آزمون نیست.
 */

const q = (over = {}) => ({
  id: 'q1',
  lessonId: 'l1',
  question: 'خط روند صعودی از وصل کردن چه چیزی ساخته می‌شود؟',
  options: [{ value: 'a', label: 'کف‌های بالارونده' }, { value: 'b', label: 'سقف‌های پایین‌رونده' }],
  correct: 'a',
  explanation: 'خط روند صعودی زیر قیمت است و کف‌ها را به هم وصل می‌کند.',
  order: 0,
  ...over,
});

// ══════════════════════════════════════════════
// 🔴 نشت پاسخ
// ══════════════════════════════════════════════

test('🔴 پاسخ درست و توضیح هیچ‌وقت در سؤالِ عمومی نیست', () => {
  const pub = publicQuestion(q());
  assert.equal(pub.correct, undefined);
  assert.equal(pub.explanation, undefined);
  assert.equal(pub.question, q().question, 'ولی صورت سؤال باید باشد');
  assert.equal(pub.options.length, 2);
});

test('🔴 ستون تازه‌ی مدل خودبه‌خود لو نمی‌رود', () => {
  // publicQuestion فیلدهای مجاز را می‌سازد، نه اینکه ممنوع‌ها را حذف کند.
  const pub = publicQuestion(q({ answerHint: 'گزینه‌ی الف', internalNote: 'محرمانه' }));
  assert.deepEqual(Object.keys(pub).sort(), ['id', 'media', 'options', 'order', 'question', 'type']);
});

test('🔴 درسِ عمومی هم فیلد ناخواسته حمل نمی‌کند', () => {
  const pub = publicLesson({
    id: 'l1', skill: 'trendline', title: 'خط روند', summary: 's', body: 'b',
    order: 1, questions: [q(), q({ id: 'q2' })],
    published: false, internalDraftNote: 'هنوز آماده نیست',
  });
  assert.equal(pub.internalDraftNote, undefined);
  assert.equal(pub.questionCount, 2);
  assert.equal(pub.progress, null);
});

// ══════════════════════════════════════════════
// یکدست‌سازی گزینه‌ها
// ══════════════════════════════════════════════

test('گزینه‌ها از هر شکلی به {value,label} تبدیل می‌شوند', () => {
  assert.deepEqual(normalizeOptions(['الف', 'ب']), [
    { value: 'الف', label: 'الف' }, { value: 'ب', label: 'ب' },
  ]);
  assert.deepEqual(normalizeOptions([{ id: 'x', text: 'ایکس' }]), [{ value: 'x', label: 'ایکس' }]);
});

test('گزینه‌ی خراب کنار گذاشته می‌شود ولی بقیه می‌مانند', () => {
  assert.deepEqual(normalizeOptions([{ label: 'بدون مقدار' }, { value: 'a', label: 'الف' }, null, 7]),
    [{ value: 'a', label: 'الف' }, { value: '7', label: '7' }]);
});

test('گزینه‌ی غیرآرایه‌ای صفحه را نمی‌شکند', () => {
  assert.deepEqual(normalizeOptions(null), []);
  assert.deepEqual(normalizeOptions('الف'), []);
});

// ══════════════════════════════════════════════
// نمره‌دهی
// ══════════════════════════════════════════════

test('همه درست یعنی صد', () => {
  const r = gradeQuiz([q(), q({ id: 'q2', correct: 'b' })], { q1: 'a', q2: 'b' });
  assert.equal(r.score, 100);
  assert.equal(r.passed, true);
  assert.equal(r.correctCount, 2);
});

test('🔴 سؤال بی‌جواب غلط حساب می‌شود، نه حذف', () => {
  // وگرنه کسی که فقط به یک سؤال جواب می‌داد صد می‌گرفت
  const r = gradeQuiz([q(), q({ id: 'q2', correct: 'b' })], { q1: 'a' });
  assert.equal(r.total, 2);
  assert.equal(r.score, 50);
  assert.equal(r.results[1].chosen, null);
  assert.equal(r.results[1].isCorrect, false);
});

test('توضیح فقط بعد از نمره‌دهی برمی‌گردد', () => {
  const r = gradeQuiz([q()], { q1: 'b' });
  assert.equal(r.results[0].isCorrect, false);
  assert.equal(r.results[0].correct, 'a', 'حالا دیگر گفتنش اشکالی ندارد');
  assert.match(r.results[0].explanation, /کف/);
});

test('مقایسه‌ی پاسخ رشته‌ای است، پس عدد و رشته یکی حساب می‌شوند', () => {
  const r = gradeQuiz([q({ correct: 2, options: [{ value: 2, label: 'دو' }] })], { q1: 2 });
  assert.equal(r.results[0].isCorrect, true);
});

test('آزمون بدون سؤال، صفر می‌دهد و نمی‌شکند', () => {
  const r = gradeQuiz([], { q1: 'a' });
  assert.equal(r.score, 0);
  assert.equal(r.passed, false);
  assert.deepEqual(r.results, []);
});

test('مرز قبولی دقیقاً روی خودش قبول است', () => {
  const ten = Array.from({ length: 10 }, (_, i) => q({ id: `q${i}` }));
  const answers = {};
  for (let i = 0; i < 8; i++) answers[`q${i}`] = 'a';
  const r = gradeQuiz(ten, answers);
  assert.equal(r.score, PASS_THRESHOLD);
  assert.equal(r.passed, true);
});

// ══════════════════════════════════════════════
// مهارت و مرور
// ══════════════════════════════════════════════

test('نمره‌ی بالاتر، مرور دیرتر', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const high = nextReviewAt(95, now).getTime();
  const mid = nextReviewAt(75, now).getTime();
  const low = nextReviewAt(20, now).getTime();
  assert.ok(high > mid && mid > low);
});

test('🔴 نمره‌ی مهارت پایین نمی‌آید، ولی تلاش شمرده می‌شود', () => {
  // اگر تلاش دوباره نمره را خراب می‌کرد، کسی که یک بار ۹۰ گرفته دیگر تمرین نمی‌کرد
  const after = mergeProgress({ score: 90, attempts: 2 }, 40);
  assert.equal(after.score, 90);
  assert.equal(after.attempts, 3);
});

test('مهارت تازه از صفر شروع می‌شود', () => {
  const after = mergeProgress(null, 60);
  assert.equal(after.score, 60);
  assert.equal(after.attempts, 1);
  assert.ok(after.lastPracticed instanceof Date);
});

test('نمره‌ی ضعیف، مرور را جلو می‌اندازد حتی وقتی مهارت بالا مانده', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const after = mergeProgress({ score: 95, attempts: 1 }, 30, now);
  assert.equal(after.score, 95, 'بهترین نمره می‌ماند');
  assert.equal(after.nextReviewAt.getTime(), nextReviewAt(30, now).getTime(),
    'ولی زمان مرور از نمره‌ی همین بار می‌آید — چون تسلط همین حالا لنگ زده');
});

test('سررسیدِ مرور درست تشخیص داده می‌شود', () => {
  const now = new Date('2026-06-01T00:00:00Z');
  const lessons = [{ id: 'l1', skill: 'trendline' }, { id: 'l2', skill: 'risk' }, { id: 'l3', skill: 'new' }];
  const progress = {
    trendline: { nextReviewAt: new Date('2026-05-30T00:00:00Z') },
    risk: { nextReviewAt: new Date('2026-06-10T00:00:00Z') },
  };
  const due = dueForReview(lessons, progress, now);
  assert.deepEqual(due.map((l) => l.id), ['l1'], 'درسِ هرگز تمرین‌نشده «سررسید» نیست');
});
