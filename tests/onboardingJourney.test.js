import test from 'node:test';
import assert from 'node:assert/strict';

import { journeyState, journeyHeadline, JOURNEY_STEP_IDS } from '../server/services/onboardingJourney.js';

/** کاربر تازه — هیچ کاری نکرده. */
const fresh = { pendingProfileQuestions: 3, finishedAttempts: 0, closedTrades: 0, passedLessons: 0 };

test('ترتیب قدم‌ها ثابت است: آشنایی، میدان تصمیم، ترمینال، آموزش', () => {
  assert.deepEqual(JOURNEY_STEP_IDS, ['profile', 'arena', 'terminal', 'academy']);
});

test('کاربر تازه فقط قدم اول را باز می‌بیند و بقیه قفل‌اند', () => {
  const state = journeyState(fresh);
  assert.deepEqual(state.steps.map((s) => s.status), ['current', 'locked', 'locked', 'locked']);
  assert.equal(state.currentStepId, 'profile');
  assert.equal(state.percent, 0);
  assert.equal(state.active, true);
});

test('با پاسخ دادن به همه‌ی سؤال‌های آشنایی، قدم اول بسته و قدم دوم باز می‌شود', () => {
  const state = journeyState({ ...fresh, pendingProfileQuestions: 0 });
  assert.equal(state.steps[0].status, 'done');
  assert.equal(state.steps[1].status, 'current');
  assert.equal(state.currentStepId, 'arena');
  assert.equal(state.doneCount, 1);
});

test('یک سؤال بی‌پاسخ هم کافی است که قدم اول باز بماند', () => {
  const state = journeyState({ ...fresh, pendingProfileQuestions: 1 });
  assert.equal(state.steps[0].status, 'current');
  assert.equal(state.doneCount, 0);
});

test('کاری که کاربر خودش جلوتر انجام داده انکار نمی‌شود', () => {
  // مستقیم رفته ترمینال و معامله کرده، بدون اینکه سؤال‌ها را جواب دهد.
  const state = journeyState({ ...fresh, closedTrades: 2 });
  assert.equal(state.steps[2].status, 'done', 'قدم ترمینال باید انجام‌شده باشد');
  assert.equal(state.currentStepId, 'profile', 'ولی قدم فعلی همچنان اولین کارِ نکرده است');
  assert.equal(state.steps[1].status, 'locked');
});

test('با انجام هر چهار کار، مسیر تمام می‌شود', () => {
  const state = journeyState({
    pendingProfileQuestions: 0, finishedAttempts: 1, closedTrades: 1, passedLessons: 1,
  });
  assert.equal(state.completed, true);
  assert.equal(state.percent, 100);
  assert.equal(state.currentStepId, null);
  assert.equal(state.active, false, 'مسیرِ تمام‌شده دیگر نشان داده نمی‌شود');
});

test('justCompleted فقط تا وقتی است که سرور لحظه‌ی پایان را مهر نزده', () => {
  const signals = { pendingProfileQuestions: 0, finishedAttempts: 1, closedTrades: 1, passedLessons: 1 };
  assert.equal(journeyState(signals).justCompleted, true);
  assert.equal(journeyState({ ...signals, completedAt: new Date() }).justCompleted, false);
});

test('کنار گذاشتن مسیر آن را غیرفعال می‌کند ولی پیشرفتش را پاک نمی‌کند', () => {
  const state = journeyState({ ...fresh, pendingProfileQuestions: 0, skippedAt: new Date() });
  assert.equal(state.skipped, true);
  assert.equal(state.active, false);
  assert.equal(state.doneCount, 1, 'قدم رفته باید همچنان رفته باشد');
});

test('ورودی خراب هیچ قدمی را باز نمی‌کند', () => {
  const state = journeyState({
    pendingProfileQuestions: Number.NaN, finishedAttempts: -3, closedTrades: 'x', passedLessons: null,
  });
  // pendingProfileQuestions نامعتبر → صفر → یعنی سؤالی نمانده. بقیه صفر می‌مانند.
  assert.deepEqual(state.steps.slice(1).map((s) => s.status), ['current', 'locked', 'locked']);
  assert.equal(state.completed, false);
});

test('هر قدم یک جمله‌ی هوگو دارد و جمله‌ی پس از انجام با پیش از آن فرق می‌کند', () => {
  const before = journeyState(fresh);
  const after = journeyState({ ...fresh, pendingProfileQuestions: 0 });
  for (const step of before.steps) {
    assert.ok(step.hugo.line.length > 0, `قدم ${step.id} جمله ندارد`);
    assert.ok(step.hugo.mood.length > 0, `قدم ${step.id} حالت ندارد`);
  }
  assert.notEqual(before.steps[0].hugo.line, after.steps[0].hugo.line);
});

test('بازنویسیِ محتوا از «مدیریت محتوا و ظاهر» فقط فیلدهای همان قدم را عوض می‌کند', () => {
  const overrides = { 'steps.profile.title': 'عنوان تازه', 'steps.profile.cta': 'دکمه‌ی تازه' };
  const state = journeyState(fresh, overrides);
  assert.equal(state.steps[0].title, 'عنوان تازه');
  assert.equal(state.steps[0].cta, 'دکمه‌ی تازه');
  // فیلدهای بازنویسی‌نشده و قدم‌های دیگر دست‌نخورده می‌مانند.
  assert.equal(state.steps[0].kicker, 'قدم اول');
  assert.equal(state.steps[1].title, 'یک تصمیم بگیر');
});

test('بدون contentOverrides، رفتار دقیقاً مثل قبل از این سیستم است', () => {
  const state = journeyState(fresh);
  assert.equal(state.steps[0].title, 'بگو کی هستی');
});

test('سرتیتر با وضعیت مسیر عوض می‌شود', () => {
  assert.equal(journeyHeadline(journeyState(fresh)).mood, 'playful');

  const done = journeyState({ pendingProfileQuestions: 0, finishedAttempts: 1, closedTrades: 1, passedLessons: 1 });
  assert.equal(journeyHeadline(done).mood, 'celebrate');

  const skipped = journeyState({ ...fresh, skippedAt: new Date() });
  assert.equal(journeyHeadline(skipped).mood, 'worried');
});
