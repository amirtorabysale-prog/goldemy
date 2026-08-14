import test from 'node:test'; import assert from 'node:assert/strict';
import { duplicateQuestionKeys, parseQuestionCsv, questionQualityFlags } from '../server/services/questionBank.js';

test('CSV استاندارد با کاما، نقل‌قول و options JSON خوانده می‌شود', () => {
  const rows = parseQuestionCsv('lessonId,question,options,correct\nlesson-1,"قیمت ""طلا"", چیست؟","[{""value"":""a"",""label"":""الف""},{""value"":""b"",""label"":""ب""}]",a');
  assert.equal(rows[0].question, 'قیمت "طلا", چیست؟'); assert.equal(rows[0].options[1].value, 'b');
});
test('پرچم‌های کیفیت شامل تکراری، فاقد منبع، قدیمی و بازبینی‌نشده است', () => {
  const duplicate = duplicateQuestionKeys([{ question: ' سؤال طلا ' }, { question: 'سؤال   طلا' }]);
  assert.deepEqual(questionQualityFlags({ question: 'سؤال طلا', explanation: null, source: null, reviewedAt: null }, duplicate), ['missing-source','missing-explanation','unreviewed','duplicate']);
  assert.ok(questionQualityFlags({ question: 'دیگر', explanation: 'x', source: 'x', reviewedAt: new Date('2020-01-01') }, duplicate, new Date('2026-01-01')).includes('stale'));
});
