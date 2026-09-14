import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CHAPTERS, buildScenarioData } from '../server/services/seedMehdiCourse.js';
import { PAXG_SETS, toCandles } from '../server/services/curriculum/mehdiPaxgData.js';
import { scoreDrawing } from '../server/services/exerciseScore.js';
import { normalizeQuestionMedia, QUESTION_TYPES, BLANK, publicQuestion } from '../server/services/lessonQuiz.js';
import { sessionPayload } from '../server/services/quizSession.js';

const lessons = CHAPTERS.flatMap((c) => c.lessons);
const questions = lessons.flatMap((l) => l.questions);

test('دوره‌ی استاد مهدی: چهار فصل، به همان ترتیبِ سرفصل', () => {
  assert.equal(CHAPTERS.length, 4);
  assert.deepEqual(CHAPTERS.map((c) => c.order), [101, 102, 103, 104]);
  assert.equal(new Set(CHAPTERS.map((c) => c.slug)).size, 4);
});

test('هر سؤال پاسخِ درستِ موجود، نوعِ مجاز و توضیح دارد', () => {
  for (const q of questions) {
    assert.ok(QUESTION_TYPES.includes(q.type), q.question);
    assert.ok(q.options.some((o) => o.value === q.correct), `پاسخ درست در گزینه‌ها نیست: ${q.question}`);
    assert.ok(q.explanation?.length > 20, `توضیح ندارد: ${q.question}`);
    if (q.type === 'fill-blank') assert.equal(q.question.split(BLANK).length, 2, q.question);
    if (q.type === 'true-false') assert.deepEqual(q.options.map((o) => o.value), ['true', 'false']);
  }
  assert.equal(new Set(questions.map((q) => q.question)).size, questions.length, 'صورتِ سؤالِ تکراری اجرای دوم را خراب می‌کند');
});

test('هر درس دست‌کم یک سؤالِ غیرچهارگزینه‌ای دارد', () => {
  for (const l of lessons) assert.ok(l.questions.some((q) => q.type !== 'single-choice'), l.title);
});

test('سؤال‌های تصویری از داده‌ی واقعی‌اند و بعد از نرمال‌سازی چیزی از دست نمی‌دهند', () => {
  const pics = questions.filter((q) => q.media);
  assert.ok(pics.length >= 5);
  for (const q of pics) {
    const n = normalizeQuestionMedia(q.media);
    assert.equal(n.candles.length, q.media.candles.length, q.question);
    assert.equal(n.marks.length, q.media.marks.length, q.question);
    assert.match(n.caption, /^PAXG/);
  }
});

test('هیچ رقمِ فارسی در متنی که به کاربر می‌رسد', () => {
  for (const l of lessons) {
    const visible = JSON.stringify({ ...l, questions: l.questions.map(({ media, ...q }) => q) });
    assert.doesNotMatch(visible, /[۰-۹]/, l.title);
    assert.doesNotMatch(visible, /شما/, l.title);
  }
});

test('تمرینِ رسم واقعاً مهارت می‌سنجد: خطِ درست قبول، خطِ اولین‌تا‌آخرین رد', () => {
  const draws = lessons.flatMap((l) => l.exercises).filter((e) => e.type === 'draw');
  assert.ok(draws.length >= 2);
  for (const ex of draws) {
    const set = PAXG_SETS[ex.setKey];
    const candles = toCandles(set.candles);
    const p = set.pivots;
    const low = (i) => candles[i].low;
    const criteria = { direction: set.direction, pivots: p, tolerancePercent: 0.3 };
    const good = { a: { index: p[0], price: low(p[0]) }, b: { index: p.at(-1), price: set.direction === 'any' ? low(p[0]) : low(p.at(-1)) } };
    const lazy = { a: { index: 0, price: candles[0].close }, b: { index: candles.length - 1, price: candles.at(-1).close } };
    assert.ok(scoreDrawing({ line: good, candles, criteria }).score >= 90, ex.title);
    assert.ok(scoreDrawing({ line: lazy, candles, criteria }).score < 50, ex.title);
  }
});

test('سناریوها از چک‌لیستِ انتشارِ پنل رد نمی‌شوند', () => {
  const scenarios = lessons.map((l) => l.scenario).filter(Boolean);
  assert.equal(scenarios.length, 2);
  for (const s of scenarios) {
    const built = buildScenarioData(s);
    assert.ok(built.ok, built.error);
    assert.equal(built.data.published, false, 'آزمایشی منتشرنشده ساخته می‌شود');
  }
});

test('کندل‌های داده‌ی واقعی سالم‌اند', () => {
  for (const [key, set] of Object.entries(PAXG_SETS)) {
    const candles = toCandles(set.candles);
    candles.forEach((c, i) => {
      assert.ok(c.high >= Math.max(c.open, c.close) && c.low <= Math.min(c.open, c.close), `${key}[${i}]`);
      if (i) assert.equal(c.time - candles[i - 1].time, set.tf * 60, `${key}[${i}] فاصله‌ی زمانی`);
    });
  }
});

test('سؤالِ عمومی نوع و تصویر دارد ولی پاسخ نه؛ درست/نادرست ترتیبِ ثابت دارد', () => {
  const tfq = { id: 't', ...questions.find((q) => q.type === 'true-false') };
  const pic = { id: 'p', ...questions.find((q) => q.media) };
  const pub = publicQuestion(pic);
  assert.equal(pub.correct, undefined);
  assert.equal(pub.media.kind, 'candles');
  const payload = sessionPayload({ optionOrders: { t: ['false', 'true'] } }, [tfq]);
  assert.deepEqual(payload[0].options.map((o) => o.value), ['true', 'false']);
});

test('تصویرِ نامعتبر پذیرفته نمی‌شود', () => {
  assert.equal(normalizeQuestionMedia({ kind: 'image', url: 'javascript:alert(1)' }), null);
  assert.equal(normalizeQuestionMedia({ kind: 'image', url: 'http://x.com/a.png' }), null);
  assert.equal(normalizeQuestionMedia({ kind: 'candles', candles: [[1, 2, 1, 3, 2]] }), null);
  assert.equal(normalizeQuestionMedia({ kind: 'image', url: 'https://x.com/a.png' }).url, 'https://x.com/a.png');
  // Number(null) === 0 — چارتِ بی‌سطح نباید خطِ صفر بگیرد.
  assert.equal(normalizeQuestionMedia({ kind: 'candles', candles: [[1, 2, 3, 1, 2], [2, 2, 3, 1, 2], [3, 2, 3, 1, 2]], level: null }).level, null);
});

test('متنِ درس نشانه‌گذاریِ مارک‌داون ندارد — بلوک‌ها آن را خام نشان می‌دهند', () => {
  for (const l of lessons) assert.doesNotMatch(JSON.stringify({ ...l, questions: l.questions.map(({ media, ...q }) => q) }), /\*[^*\s]/, l.title);
});
