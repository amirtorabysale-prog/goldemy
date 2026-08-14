/**
 * E2E مسیر آموزش؛ روی سرور seed شده اجرا شود:
 * GOLDEMY_URL=... USER_TOKEN=... ADMIN_TOKEN=... LESSON_ID=... node tests/educationJourney.e2e.mjs
 */
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
const base = process.env.GOLDEMY_URL || 'http://127.0.0.1:3999';
let { USER_TOKEN: user, ADMIN_TOKEN: admin, LESSON_ID: lessonId } = process.env;
const prisma = new PrismaClient();
if (!user || !admin || !lessonId) {
  const suffix = Date.now();
  const userRow = await prisma.user.create({ data: { phone: `e2e-user-${suffix}`, isVerified: true } });
  const adminRow = await prisma.user.create({ data: { phone: `e2e-admin-${suffix}`, role: 'admin', isVerified: true } });
  const course = await prisma.course.create({ data: { slug: `e2e-${suffix}`, title: 'E2E', published: true } });
  const lesson = await prisma.lesson.create({ data: { courseId: course.id, skill: `e2e-${suffix}`, title: 'E2E lesson', published: true, exerciseRequired: false, arenaRequired: false } });
  await prisma.quizQuestion.createMany({ data: ['آزمون یک', 'آزمون دو', 'آزمون سه'].map((question, order) => ({ lessonId: lesson.id, question, order, options: [{ value: 'a', label: 'الف' }, { value: 'b', label: 'ب' }], correct: 'a', status: 'published' })) });
  const secret = process.env.JWT_SECRET || 'test_secret';
  user = jwt.sign({ userId: userRow.id, phone: userRow.phone, type: 'access' }, secret);
  admin = jwt.sign({ userId: adminRow.id, phone: adminRow.phone, type: 'access' }, secret);
  lessonId = lesson.id;
}
const call = async (path, token, init = {}) => { const r = await fetch(base + path, { ...init, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...init.headers } }); const body = await r.json(); return { status: r.status, body }; };

const path = await call('/api/education/path', user); assert.equal(path.status, 200);
let lesson = await call(`/api/education/lessons/${lessonId}`, user); assert.equal(lesson.status, 200);
assert.ok(lesson.body.questions.every((q) => !('correct' in q)), 'پاسخ پیش از ثبت لو رفت');
await call(`/api/education/lessons/${lessonId}/read`, user, { method: 'POST', body: '{}' });
lesson = await call(`/api/education/lessons/${lessonId}`, user); const sessionId = lesson.body.quizSessionId;
for (const q of lesson.body.questions) await call(`/api/education/quiz-sessions/${sessionId}/questions/${q.id}/view`, user, { method: 'POST', body: '{}' });
const reportedQuestion = lesson.body.questions[0];
const report = await call(`/api/education/questions/${reportedQuestion.id}/report`, user, { method: 'POST', body: JSON.stringify({ reason: 'ambiguous', detail: 'صورت سؤال دو برداشت دارد.' }) });
assert.equal(report.status, 200, 'کاربر باید بتواند سؤال دیده‌شده را گزارش کند');
const answers = Object.fromEntries(lesson.body.questions.map((q) => [q.id, q.options[0].value]));
const payload = JSON.stringify({ quizSessionId: sessionId, answers, responseTimes: Object.fromEntries(lesson.body.questions.map((q) => [q.id, 3_599_999])) });
const [first, duplicate] = await Promise.all([call(`/api/education/lessons/${lessonId}/quiz`, user, { method: 'POST', body: payload }), call(`/api/education/lessons/${lessonId}/quiz`, user, { method: 'POST', body: payload })]);
assert.deepEqual([first.status, duplicate.status].sort(), [200, 409], 'دوبار کلیک باید دقیقاً یک تلاش بسازد');
const exposure = await prisma.questionExposure.findUnique({ where: { sessionId_questionId: { sessionId, questionId: reportedQuestion.id } } });
assert.notEqual(exposure.responseMs, 3_599_999, 'زمان دست‌کاری‌شده مرورگر نباید ذخیره شود');
const quality = await call('/api/admin/questions/quality?page=1', admin); assert.equal(quality.status, 200);
const qualityQuestion = quality.body.questions.find((q) => q.id === reportedQuestion.id);
assert.ok(qualityQuestion?.metrics.impressions >= 1); assert.equal(qualityQuestion.reports[0].detail, 'صورت سؤال دو برداشت دارد.');
await prisma.$disconnect();
console.log('✅ تراکنش دوبارثبت، زمان سرور، گزارش سؤال و جزئیات ادمین');
