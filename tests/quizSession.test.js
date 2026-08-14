import test from 'node:test'; import assert from 'node:assert/strict';
import { selectQuizQuestions, optionOrders, sessionPayload, extractWeaknesses } from '../server/services/quizSession.js';
const questions = Array.from({ length: 20 }, (_, i) => ({ id: `q${i}`, question: `Q${i}`, difficulty: i < 6 ? 'easy' : i < 16 ? 'medium' : 'hard', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], correct: 'a' }));
test('ترکیب ده‌تایی ۳ آسان، ۵ متوسط و ۲ سخت است', () => { const q = selectQuizQuestions(questions, [], 'seed'); assert.deepEqual(q.reduce((a,x)=>(a[x.difficulty]=(a[x.difficulty]||0)+1,a),{}), { easy:3, medium:5, hard:2 }); });
test('seed یکسان سؤال و گزینه یکسان می‌دهد و پاسخ لو نمی‌رود', () => { const q = selectQuizQuestions(questions, [], 'x'); const session={ optionOrders: optionOrders(q,'x') }; assert.deepEqual(selectQuizQuestions(questions, [], 'x').map(x=>x.id),q.map(x=>x.id)); assert.ok(sessionPayload(session,q).every(x=>!('correct' in x))); });
test('تا کفایت بانک سؤال تکراری انتخاب نمی‌شود', () => assert.ok(selectQuizQuestions(questions, questions.slice(0,10).map(x=>x.id), 'z').every(x=>!questions.slice(0,10).some(s=>s.id===x.id))));
test('آخرین سؤال‌های دیده‌نشده پیش از شروع چرخه بعدی همگی مصرف می‌شوند', () => { const unseen = new Set(['q18','q19']); const selected = selectQuizQuestions(questions, questions.slice(0,18).map(x=>x.id), 'last'); assert.ok([...unseen].every(id=>selected.some(q=>q.id===id))); });

test('ضعف‌ها بر اساس موضوع و مهارت استخراج می‌شوند', () => {
  const qs = [{ id: 'a', topic: 'شکست', skill: 'تأیید' }, { id: 'b', topic: 'شکست', skill: 'تأیید' }, { id: 'c', topic: 'کانال', skill: 'رسم' }];
  assert.deepEqual(extractWeaknesses(qs, [{ id: 'a', isCorrect: false }, { id: 'b', isCorrect: false }, { id: 'c', isCorrect: true }]), [{ topic: 'شکست', skill: 'تأیید', mistakes: 2, questionIds: ['a', 'b'] }]);
});

test('آزمون بعدی سؤال‌های متفاوت هم‌موضوع را بیشتر می‌کند', () => {
  const qs = Array.from({ length: 20 }, (_, i) => ({ id: `a${i}`, difficulty: i % 2 ? 'medium' : 'easy', topic: i < 10 ? 'ورود' : 'خروج', skill: 'تصمیم', options: [] }));
  const selected = selectQuizQuestions(qs, ['a0'], 'adaptive', 10, [{ topic: 'ورود', skill: 'تصمیم' }]);
  assert.ok(selected.filter((q) => q.topic === 'ورود').length >= 5);
  assert.ok(!selected.some((q) => q.id === 'a0'));
});
