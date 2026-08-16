import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stagePassed,
  lessonState,
  mergeStage,
  overallLessonScore,
  practiceAccessDecision,
  reviewDate,
} from '../server/services/educationProgress.js';

const lesson = { quizPassScore: 80, exercisePassScore: 70, arenaPassScore: 70, exerciseRequired: true, arenaRequired: true };

test('نمره کل سه مرحله با وزن ۲۵، ۳۵ و ۴۰ محاسبه می‌شود', () => {
  assert.equal(overallLessonScore({ theory: 80, practice: 70, arena: 90 }, { theory: true, practice: true, arena: true }), 81);
});
test('وزن مرحله ناموجود میان مراحل موجود نرمال می‌شود', () => {
  assert.equal(overallLessonScore({ theory: 80, practice: 70 }, { theory: true, practice: true, arena: false }), 74);
});
test('محتوا پیش‌نیاز آزمون و آزمون پیش‌نیاز تمرین است', () => {
  assert.equal(lessonState({ progress: {}, lesson, hasQuiz: true, hasPractice: true, hasArena: true }).nextStage, 'content');
  assert.equal(lessonState({ progress: { contentCompletedAt: new Date() }, lesson, hasQuiz: true, hasPractice: true, hasArena: true }).nextStage, 'quiz');
  assert.equal(lessonState({ progress: { contentCompletedAt: new Date(), theoryBest: 80 }, lesson, hasQuiz: true, hasPractice: true, hasArena: true }).nextStage, 'practice');
});
test('مرحله ناموجود درس را قفل نمی‌کند', () => {
  const state = lessonState({ progress: { contentCompletedAt: new Date(), theoryBest: 80 }, lesson, hasQuiz: true, hasPractice: false, hasArena: false });
  assert.equal(state.complete, true);
});
test('بهترین و آخرین نمره مستقل می‌مانند', () => {
  const update = mergeStage({ theoryBest: 95, theoryAttempts: 2 }, 'theory', 80, 80);
  assert.equal(update.theoryBest, 95); assert.equal(update.theoryLast, 80); assert.equal(update.theoryAttempts, 3);
});
test('مرور نمره بالا دیرتر از نمره مرزی است', () => {
  const now = new Date('2026-08-13T00:00:00Z');
  assert.ok(reviewDate(95, now) > reviewDate(80, now));
});
test('وضعیت درس فقط پیشرفت ثبت‌شده در سرور را معتبر می‌داند', () => {
  assert.equal(lessonState({ progress: { contentCompleted: true }, lesson, hasQuiz: true, hasPractice: true, hasArena: true }).nextStage, 'content');
  assert.equal(lessonState({ progress: { contentCompletedAt: new Date() }, lesson, hasQuiz: true, hasPractice: true, hasArena: true }).nextStage, 'quiz');
});


test('تمرین بدون آزمون منتشرشده بعد از مطالعه باز می‌شود', () => {
  const progress = { contentCompletedAt: new Date() };
  assert.equal(practiceAccessDecision(progress, false).allowed, true);
});

test('تمرین فقط وقتی آزمون منتشرشده وجود دارد قبولی نظری می‌خواهد', () => {
  const progress = { contentCompletedAt: new Date() };
  assert.equal(practiceAccessDecision(progress, true).code, 'QUIZ_REQUIRED');
  assert.equal(practiceAccessDecision({ ...progress, theoryPassedAt: new Date() }, true).allowed, true);
});

test('مطالعه محتوا حتی در درس بدون آزمون پیش‌نیاز تمرین است', () => {
  assert.equal(practiceAccessDecision({}, false).code, 'CONTENT_REQUIRED');
});

// ══════════════════════════════════════════════
// 🔴 یک تعریف برای «قبول شده» — بن‌بست کف قبولی
// ══════════════════════════════════════════════

test('🔴 کاهش کف قبولی نباید کاربر را بین صفحه و قفل تمرین گیر بیندازد', () => {
  // کاربر وقتی کف ۸۰ بود نمره‌ی ۷۵ گرفت، پس theoryPassedAt ثبت نشد.
  // بعد ادمین کف را به ۷۰ کاهش داد.
  const progress = { contentCompletedAt: new Date(), theoryBest: 75, theoryPassedAt: null };
  const lesson = { quizPassScore: 70, exercisePassScore: 70, arenaPassScore: 70 };

  const state = lessonState({ progress, lesson, hasQuiz: true, hasPractice: true, hasArena: false });
  const access = practiceAccessDecision(progress, true, lesson.quizPassScore);

  assert.equal(state.passed.theory, true, 'صفحه می‌گوید نظری تمام شده');
  assert.equal(access.allowed, true, 'پس در تمرین هم باید باز باشد — وگرنه بن‌بست است');
});

test('🔴 بالا رفتن کف قبولی، قبولیِ به‌دست‌آمده را پس نمی‌گیرد', () => {
  // چیزی که کاربر یک بار به دست آورده مال اوست، حتی اگر ادمین سخت‌گیرتر شود
  const progress = { contentCompletedAt: new Date(), theoryBest: 82, theoryPassedAt: new Date() };
  assert.equal(stagePassed(progress, 'theory', 95), true);
  assert.equal(practiceAccessDecision(progress, true, 95).allowed, true);
});

test('نمره‌ی کمتر از کف، بدون مهر قبولی، همچنان قبول نیست', () => {
  const progress = { contentCompletedAt: new Date(), theoryBest: 60, theoryPassedAt: null };
  assert.equal(stagePassed(progress, 'theory', 70), false);
  assert.equal(practiceAccessDecision(progress, true, 70).code, 'QUIZ_REQUIRED');
});

test('پیشرفتِ نبوده هیچ مرحله‌ای را قبول نمی‌کند', () => {
  assert.equal(stagePassed(undefined, 'theory', 70), false);
  assert.equal(stagePassed({}, 'practice', 70), false);
});
