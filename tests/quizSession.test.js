import test from 'node:test'; import assert from 'node:assert/strict';
import { selectQuizQuestions, optionOrders, sessionPayload } from '../server/services/quizSession.js';
const questions = Array.from({ length: 20 }, (_, i) => ({ id: `q${i}`, question: `Q${i}`, difficulty: i < 6 ? 'easy' : i < 16 ? 'medium' : 'hard', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], correct: 'a' }));
test('ترکیب ده‌تایی ۳ آسان، ۵ متوسط و ۲ سخت است', () => { const q = selectQuizQuestions(questions, [], 'seed'); assert.deepEqual(q.reduce((a,x)=>(a[x.difficulty]=(a[x.difficulty]||0)+1,a),{}), { easy:3, medium:5, hard:2 }); });
test('seed یکسان سؤال و گزینه یکسان می‌دهد و پاسخ لو نمی‌رود', () => { const q = selectQuizQuestions(questions, [], 'x'); const session={ optionOrders: optionOrders(q,'x') }; assert.deepEqual(selectQuizQuestions(questions, [], 'x').map(x=>x.id),q.map(x=>x.id)); assert.ok(sessionPayload(session,q).every(x=>!('correct' in x))); });
test('تا کفایت بانک سؤال تکراری انتخاب نمی‌شود', () => assert.ok(selectQuizQuestions(questions, questions.slice(0,10).map(x=>x.id), 'z').every(x=>!x.id.match(/^q[0-9]$/) || !questions.slice(0,10).some(s=>s.id===x.id))));
