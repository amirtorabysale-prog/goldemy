import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuizDraft, quizDraftKey, serializeQuizDraft } from '../src/lib/quizDraft.ts';

test('پیش‌نویس آزمون به همان جلسه محدود می‌شود', () => assert.equal(quizDraftKey('session-1'), 'goldemy:quiz:session-1'));
test('پاسخ‌های ذخیره‌شده بدون تغییر بازیابی می‌شوند', () => {
  const answers = { q1: 'a', q2: 'c' };
  assert.deepEqual(parseQuizDraft(serializeQuizDraft(answers)), answers);
});
test('پیش‌نویس خراب یا دارای مقدار غیرمتنی امن نادیده گرفته می‌شود', () => {
  assert.deepEqual(parseQuizDraft('{broken'), {});
  assert.deepEqual(parseQuizDraft(JSON.stringify({ q1: 'a', q2: 2 })), { q1: 'a' });
});

