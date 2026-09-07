import test from 'node:test';
import assert from 'node:assert/strict';

import { parseQuestionText, SAMPLE_TEXT } from '../server/services/questionParser.js';

const one = (text) => {
  const { questions, problems } = parseQuestionText(text);
  assert.deepEqual(problems, [], `مشکل نباید می‌داشت: ${JSON.stringify(problems)}`);
  assert.equal(questions.length, 1, 'باید دقیقاً یک سؤال خوانده شود');
  return questions[0];
};

test('نمونه‌ی داخلِ رابط واقعاً پارس می‌شود', () => {
  // ⚠️ اگر این بشکند یعنی متنی که به مدرس نشان می‌دهیم خودش قالب را رعایت
  // نمی‌کند — بدترین شکلِ مستندسازیِ غلط.
  const { questions, problems } = parseQuestionText(SAMPLE_TEXT);
  assert.deepEqual(problems, []);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].correct, '2');
  assert.equal(questions[1].correct, '3');
  assert.match(questions[0].explanation, /مثقال ۱۷ عیار/);
});

test('ستاره جوابِ درست را مشخص می‌کند', () => {
  const q = one(`مظنه چیست؟
الف) یکی
*ب) دوتا
ج) سه‌تا`);
  assert.equal(q.question, 'مظنه چیست؟');
  assert.equal(q.options.length, 3);
  assert.equal(q.correct, '2');
  assert.equal(q.options[1].label, 'دوتا');
});

test('خطِ «پاسخ:» جای ستاره را می‌گیرد', () => {
  for (const line of ['پاسخ: ج', 'جواب: ج', 'پاسخ صحیح: ج', 'جواب درست: گزینه ج']) {
    const q = one(`سؤال؟\nالف) یک\nب) دو\nج) سه\n${line}`);
    assert.equal(q.correct, '3', `«${line}» کار نکرد`);
  }
});

test('جواب با شماره یا با خودِ متنِ گزینه هم پیدا می‌شود', () => {
  assert.equal(one('سؤال؟\nالف) یک\nب) دو\nج) سه\nپاسخ: ۲').correct, '2');
  assert.equal(one('سؤال؟\nالف) یک\nب) دو\nج) سه\nپاسخ: 2').correct, '2');
  assert.equal(one('سؤال؟\nالف) یک\nب) دو\nج) سه\nپاسخ: سه').correct, '3');
});

/**
 * ⚠️ این تست هستهٔ ابهامِ قالب است. «۱) مظنه چیست؟» هم شکلِ «شماره + پرانتز»
 * دارد، دقیقاً مثل یک گزینه‌ی عددی. اگر خطِ اولِ هر بلوک صورتِ سؤال حساب
 * نمی‌شد، *هر* سؤالی که با شماره شروع شود از دست می‌رفت.
 */
test('شماره‌ی سؤال با گزینه اشتباه گرفته نمی‌شود', () => {
  const q = one(`۱) مظنه چیست؟
الف) یک
ب) دو
*ج) سه`);
  assert.equal(q.question, 'مظنه چیست؟', 'شماره باید از صورتِ سؤال برداشته شود');
  assert.equal(q.options.length, 3, 'صورتِ سؤال نباید گزینه شمرده شود');
});

test('گزینه‌های عددی هم کار می‌کنند', () => {
  const q = one(`چند گرم؟
1) یک گرم
2) دو گرم
*3) سه گرم`);
  assert.equal(q.options.length, 3);
  assert.equal(q.correct, '3');
});

test('سؤال‌های پشتِ‌هم بدونِ خطِ خالی هم جدا می‌شوند', () => {
  const { questions, problems } = parseQuestionText(`سؤال یک؟
الف) الف‌ی
*ب) بی
سؤال دو؟
الف) پ
*ب) ت`);
  assert.deepEqual(problems, []);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].question, 'سؤال یک؟');
  assert.equal(questions[1].question, 'سؤال دو؟');
});

test('صورتِ سؤالِ چندخطی به هم می‌چسبد', () => {
  const q = one(`این یک سؤالِ بلند است
که در دو خط نوشته شده؟
الف) یک
*ب) دو`);
  assert.equal(q.question, 'این یک سؤالِ بلند است که در دو خط نوشته شده؟');
});

/** ⚠️ «به» و «در» نباید گزینه خوانده شوند — نشانه باید جداکننده داشته باشد. */
test('کلمه‌ی معمولی گزینه حساب نمی‌شود', () => {
  const q = one(`سؤال؟
به بازار نگاه کن
الف) یک
*ب) دو`);
  assert.match(q.question, /به بازار نگاه کن/);
  assert.equal(q.options.length, 2);
});

test('جداکننده‌های مختلف قبول‌اند', () => {
  for (const sep of [')', '.', '-', '–', ':', '،', ']']) {
    const q = one(`سؤال؟\nالف${sep} یک\n*ب${sep} دو`);
    assert.equal(q.options.length, 2, `جداکننده‌ی «${sep}» کار نکرد`);
    assert.equal(q.correct, '2');
  }
});

test('ی و ک عربی و نیم‌فاصله یکدست می‌شوند', () => {
  const q = one('چه كسي؟\nالف) يكي\n*ب) دومي');
  assert.equal(q.question, 'چه کسی؟');
  assert.equal(q.options[0].label, 'یکی');
});

/**
 * ⚠️ مهم‌ترین رفتارِ این پارسر: یک سؤالِ خراب نباید نودونه‌تای دیگر را ببرد.
 * بدونِ این، مدرس با صد سؤال و یک پیامِ «خطا» تنها می‌ماند.
 */
test('سؤالِ خراب بقیه را نمی‌برد و شماره‌ی خط می‌دهد', () => {
  const { questions, problems } = parseQuestionText(`سؤال سالم؟
الف) یک
*ب) دو

سؤال بی‌جواب؟
الف) یک
ب) دو

سؤال سالمِ دوم؟
الف) یک
*ب) دو`);
  assert.equal(questions.length, 2, 'دو سؤالِ سالم باید بمانند');
  assert.equal(problems.length, 1);
  assert.equal(problems[0].line, 5, 'شماره‌ی خطِ سؤالِ خراب باید دقیق باشد');
  assert.match(problems[0].message, /ستاره|پاسخ/);
});

test('مشکل‌های شناخته‌شده پیام روشن دارند', () => {
  const cases = [
    ['سؤال؟\nالف) تنها گزینه', /دست‌کم/],
    ['سؤال؟\n*الف) یک\n*ب) دو', /بیش از یک گزینه/],
    ['سؤال؟\nالف) یکسان\n*ب) یکسان', /هم‌متن/],
    ['سؤال؟\nالف) یک\nب) دو\nپاسخ: ز', /نمی‌خورد/],
  ];
  for (const [text, pattern] of cases) {
    const { questions, problems } = parseQuestionText(text);
    assert.equal(questions.length, 0, `نباید پارس می‌شد: ${text}`);
    assert.equal(problems.length, 1);
    assert.match(problems[0].message, pattern);
  }
});

test('ورودیِ خالی نه سؤال می‌دهد نه خطا', () => {
  for (const empty of ['', '   ', '\n\n\n', null, undefined]) {
    const { questions, problems, blocks } = parseQuestionText(empty);
    assert.deepEqual(questions, []);
    assert.deepEqual(problems, []);
    assert.equal(blocks, 0);
  }
});

/** خروجی باید مستقیم به `validateQuestionInput` بخورد. */
test('شکلِ خروجی همانی است که بانک سؤال می‌خواهد', () => {
  const q = one('سؤال؟\nالف) یک\n*ب) دو');
  assert.deepEqual(q.options, [{ value: '1', label: 'یک' }, { value: '2', label: 'دو' }]);
  assert.ok(q.options.some((o) => o.value === q.correct), 'correct باید یکی از مقادیرِ گزینه‌ها باشد');
  assert.equal(typeof q.question, 'string');
  assert.ok(q.explanation === null || typeof q.explanation === 'string');
});

/** ⚠️ ویرایشِ متنِ گزینه نباید جوابِ درست را بلغزاند — برای همین مقدار، شماره است نه نشانه. */
test('مقدارِ گزینه شماره‌ی ترتیبی است، نه نشانه‌ی نوشته‌شده', () => {
  const q = one('سؤال؟\nد) اولی\n*الف) دومی');
  assert.deepEqual(q.options.map((o) => o.value), ['1', '2']);
  assert.equal(q.correct, '2', 'ترتیبِ نوشتن مهم است، نه حرفِ نشانه');
});
