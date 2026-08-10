import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ALL_QUESTIONS, MAX_DAILY_QUESTIONS, getQuestion, isValidAnswer,
  pendingOnboarding, pendingDaily, buildProfileSummary, profileCompletion, isDailyQuestion,
} from '../server/services/profileQuestions.js';

const onboardingIds = ALL_QUESTIONS.filter((q) => q.stage === 'onboarding').map((q) => q.id);
const dailyIds = ALL_QUESTIONS.filter((q) => q.stage === 'daily').map((q) => q.id);

// ══════════════════════════════════════════════
// ساختار بانک سؤال
// ══════════════════════════════════════════════

test('هر سؤال شناسه‌ی یکتا دارد', () => {
  const ids = ALL_QUESTIONS.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('هر سؤال حداقل دو گزینه و یک ویژگی دارد', () => {
  for (const q of ALL_QUESTIONS) {
    assert.ok(q.options.length >= 2, `${q.id} گزینه‌ی کافی ندارد`);
    assert.ok(q.trait && q.trait.length > 0, `${q.id} ویژگی ندارد`);
    assert.ok(q.question.length > 0, `${q.id} متن ندارد`);
  }
});

test('گزینه‌های هر سؤال یکتا هستند', () => {
  for (const q of ALL_QUESTIONS) {
    const values = q.options.map((o) => o.value);
    assert.equal(new Set(values).size, values.length, `${q.id} گزینه‌ی تکراری دارد`);
  }
});

test('سؤال‌های شروع کم‌تعداد نگه داشته شده‌اند تا کاربر فراری نشود', () => {
  assert.ok(onboardingIds.length <= 3, `${onboardingIds.length} سؤال در شروع زیاد است`);
  assert.ok(dailyIds.length >= 5, 'مسیر روزانه باید چند روز طول بکشد');
});

// ══════════════════════════════════════════════
// اعتبارسنجی پاسخ
// ══════════════════════════════════════════════

test('گزینه‌ی معتبر پذیرفته و نامعتبر رد می‌شود', () => {
  const q = ALL_QUESTIONS[0];
  assert.equal(isValidAnswer(q.id, q.options[0].value), true);
  assert.equal(isValidAnswer(q.id, 'گزینه‌ی-جعلی'), false);
});

test('سؤال ناشناخته هر پاسخی را رد می‌کند', () => {
  assert.equal(isValidAnswer('سؤال-وجود-ندارد', 'هرچیزی'), false);
  assert.equal(getQuestion('سؤال-وجود-ندارد'), null);
});

// ══════════════════════════════════════════════
// ترتیب پرسیدن
// ══════════════════════════════════════════════

test('کاربر تازه همه‌ی سؤال‌های شروع را می‌بیند', () => {
  assert.equal(pendingOnboarding([]).length, onboardingIds.length);
});

test('تا وقتی سؤال‌های شروع تمام نشده، هیچ سؤال روزانه‌ای پرسیده نمی‌شود', () => {
  assert.deepEqual(pendingDaily([], 0), []);
  assert.deepEqual(pendingDaily([onboardingIds[0]], 0), [], 'حتی با یک سؤال باقی‌مانده');
});

const YESTERDAY = new Date(Date.now() - 24 * 3600 * 1000);

test('پس از تمام شدن سؤال‌های شروع، سؤال روزانه شروع می‌شود', () => {
  const daily = pendingDaily(onboardingIds, 0, { onboardingCompletedAt: YESTERDAY });
  assert.ok(daily.length > 0);
  assert.ok(daily.every((q) => q.stage === 'daily'));
});

test('در همان روزِ آشنایی، سؤال روزانه پرسیده نمی‌شود', () => {
  // وگرنه کاربر روز اول پنج سؤال پشت‌سرهم می‌گیرد — همان خستگی‌ای که
  // این مسیر چندروزه برای پرهیز از آن ساخته شده.
  assert.deepEqual(
    pendingDaily(onboardingIds, 0, { onboardingCompletedAt: new Date() }),
    [],
    'روز اول باید فقط سه سؤال آشنایی باشد'
  );
});

test('از روز بعد، سؤال روزانه شروع می‌شود', () => {
  const daily = pendingDaily(onboardingIds, 0, { onboardingCompletedAt: YESTERDAY });
  assert.equal(daily.length, MAX_DAILY_QUESTIONS);
});

test('در هر روز بیشتر از سقف پرسیده نمی‌شود', () => {
  const opts = { onboardingCompletedAt: YESTERDAY };
  assert.equal(pendingDaily(onboardingIds, 0, opts).length, MAX_DAILY_QUESTIONS);
  assert.equal(pendingDaily(onboardingIds, 1, opts).length, MAX_DAILY_QUESTIONS - 1);
  assert.deepEqual(pendingDaily(onboardingIds, MAX_DAILY_QUESTIONS, opts), [], 'سقف امروز پر شده');
  assert.deepEqual(pendingDaily(onboardingIds, 99, opts), [], 'بیشتر از سقف هم آرایه‌ی خالی');
});

test('فقط سؤال‌های روزانه به سقف روزانه حساب می‌شوند', () => {
  // سه سؤال آشنایی نباید سهمیه‌ی روزهای بعد را مصرف کند
  assert.equal(isDailyQuestion(onboardingIds[0]), false);
  assert.equal(isDailyQuestion(dailyIds[0]), true);
  assert.equal(isDailyQuestion('وجود-ندارد'), false);
});

test('سؤالی که جواب داده شده دوباره پرسیده نمی‌شود', () => {
  const answered = [...onboardingIds, dailyIds[0]];
  const next = pendingDaily(answered, 0, { onboardingCompletedAt: YESTERDAY });
  assert.ok(!next.some((q) => q.id === dailyIds[0]));
});

test('وقتی همه‌ی سؤال‌ها جواب داده شدند، چیزی باقی نمی‌ماند', () => {
  const all = ALL_QUESTIONS.map((q) => q.id);
  assert.deepEqual(pendingOnboarding(all), []);
  assert.deepEqual(pendingDaily(all, 0, { onboardingCompletedAt: YESTERDAY }), []);
});

// ══════════════════════════════════════════════
// خلاصه برای مربی
// ══════════════════════════════════════════════

test('خلاصه به زبان آدمیزاد ساخته می‌شود، نه کد گزینه', () => {
  const q = ALL_QUESTIONS[0];
  const summary = buildProfileSummary([{ questionId: q.id, value: q.options[0].value }]);
  assert.equal(summary.length, 1);
  assert.ok(summary[0].includes(q.trait), 'باید نام ویژگی را داشته باشد');
  assert.ok(summary[0].includes(q.options[0].label), 'باید متن گزینه را داشته باشد، نه مقدارش');
  assert.ok(!summary[0].includes(q.options[0].value), 'کد گزینه نباید به مدل برود');
});

test('پاسخ‌های خراب یا ناشناخته در خلاصه نادیده گرفته می‌شوند', () => {
  const summary = buildProfileSummary([
    { questionId: 'وجود-ندارد', value: 'x' },
    { questionId: ALL_QUESTIONS[0].id, value: 'گزینه‌ی-جعلی' },
  ]);
  assert.deepEqual(summary, []);
});

test('پیشرفت درست شمرده می‌شود', () => {
  assert.equal(profileCompletion([]).percent, 0);
  assert.equal(profileCompletion(ALL_QUESTIONS.map((q) => q.id)).percent, 100);
  const half = profileCompletion(onboardingIds);
  assert.equal(half.done, onboardingIds.length);
  assert.equal(half.total, ALL_QUESTIONS.length);
});
