/**
 * E2E مسیر آموزش؛ روی سرور seed شده اجرا شود:
 * GOLDEMY_URL=... USER_TOKEN=... ADMIN_TOKEN=... LESSON_ID=... node tests/educationJourney.e2e.mjs
 */
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { fullScopes } from '../server/services/adminScopes.js';
import { localDatabaseUrl, SKIP_REASON } from './localTestDb.js';
const base = process.env.GOLDEMY_URL || 'http://127.0.0.1:3999';
let { USER_TOKEN: user, ADMIN_TOKEN: admin, LESSON_ID: lessonId } = process.env;
const prisma = new PrismaClient();
if ((!user || !admin || !lessonId) && !localDatabaseUrl()) {
  // 🔴 بدونِ توکن، این اسکریپت کاربر و دوره‌ی ساختگی *می‌سازد* — و Prisma بی
  // DATABASE_URL ِ صریح، `.env` را می‌خواند که به تولید اشاره می‌کند.
  console.error(SKIP_REASON);
  process.exit(1);
}
if (!user || !admin || !lessonId) {
  const suffix = Date.now();
  const userRow = await prisma.user.create({ data: { phone: `e2e-user-${suffix}`, isVerified: true } });
  // ⚠️ `role: 'admin'` دیگر به‌تنهایی هیچ دری باز نمی‌کند. از وقتی دسترسی
  // بخش‌به‌بخش شد (`server/services/adminScopes.js`)، ادمینی که در
  // `ADMIN_PHONES` نیست فقط همان بخش‌هایی را می‌بیند که به او داده شده — و
  // شماره‌ی این ادمینِ ساختگی هیچ‌وقت آنجا نیست. بدونِ این خط، درخواستِ
  // `/api/admin/questions/quality` پایین‌تر ۴۰۳ می‌گیرد.
  const adminRow = await prisma.user.create({
    data: { phone: `e2e-admin-${suffix}`, role: 'admin', isVerified: true, adminScopes: fullScopes() },
  });
  const course = await prisma.course.create({ data: { slug: `e2e-${suffix}`, title: 'E2E', published: true } });
  const lesson = await prisma.lesson.create({ data: { courseId: course.id, skill: `e2e-${suffix}`, title: 'E2E lesson', published: true, exerciseRequired: false, arenaRequired: false } });
  // ⚠️ سؤال دیگر عضو یک درس نیست، عضو بانک است؛ پیوند با درس از LessonQuestion
  // می‌گذرد (مهاجرت question_bank_decouple). پس اول سؤال ساخته می‌شود و بعد وصل.
  const questions = await Promise.all(['آزمون یک', 'آزمون دو', 'آزمون سه'].map((question, order) => prisma.quizQuestion.create({
    data: { question, order, options: [{ value: 'a', label: 'الف' }, { value: 'b', label: 'ب' }], correct: 'a', status: 'published' },
  })));
  await prisma.lessonQuestion.createMany({ data: questions.map((q, order) => ({ lessonId: lesson.id, questionId: q.id, order })) });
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
// ⚠️ فهرست کیفیت صفحه‌بندی‌شده است و بانک سؤال حالا صدها ردیفِ سیدشده دارد، پس
// سؤالِ این تست هیچ تضمینی ندارد در صفحه‌ی اول باشد. صفحه‌ها جلو می‌روند تا پیدا
// شود — همان کاری که ادمین در پنل می‌کند.
const findQuality = async () => {
  for (let page = 1; ; page += 1) {
    const res = await call(`/api/admin/questions/quality?page=${page}`, admin);
    assert.equal(res.status, 200);
    const hit = res.body.questions.find((q) => q.id === reportedQuestion.id);
    if (hit) return hit;
    if (page * res.body.pageSize >= res.body.total) return null;
  }
};
const qualityQuestion = await findQuality();
assert.ok(qualityQuestion, 'سؤال گزارش‌شده در فهرست کیفیت ادمین پیدا نشد');
assert.ok(qualityQuestion.metrics.impressions >= 1); assert.equal(qualityQuestion.reports[0].detail, 'صورت سؤال دو برداشت دارد.');
await prisma.$disconnect();
console.log('✅ تراکنش دوبارثبت، زمان سرور، گزارش سؤال و جزئیات ادمین');
