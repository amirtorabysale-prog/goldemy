import test from 'node:test';
import assert from 'node:assert/strict';
import { overallLessonScore, lessonState, mergeStage, reviewDate, canRepairContentProgress, practiceContinuation } from '../server/services/educationProgress.js';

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
test('تأیید صریح کلاینت می‌تواند رکورد مطالعه‌ی گمشده را ترمیم کند', () => {
  assert.equal(canRepairContentProgress(null, true), true);
  assert.equal(canRepairContentProgress({}, true), true);
  assert.equal(canRepairContentProgress(null, false), false);
  assert.equal(canRepairContentProgress(null, 'true'), false);
});
test('پیشرفت ثبت‌شده هرگز دوباره ترمیم نمی‌شود', () => {
  assert.equal(canRepairContentProgress({ contentCompletedAt: new Date() }, true), false);
});
test('بعد از قبولی تمرین همیشه مقصد مرحله بعد برمی‌گردد', () => {
  const scenario = { id: 'scenario-1', title: 'میدان تصمیم' };
  assert.deepEqual(practiceContinuation(true, scenario), { type: 'arena', scenario });
  assert.deepEqual(practiceContinuation(true), { type: 'academy' });
  assert.equal(practiceContinuation(false, scenario), null);
});
