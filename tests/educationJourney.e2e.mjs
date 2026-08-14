/**
 * E2E مسیر آموزش؛ روی سرور seed شده اجرا شود:
 * GOLDEMY_URL=... USER_TOKEN=... ADMIN_TOKEN=... LESSON_ID=... node tests/educationJourney.e2e.mjs
 */
import assert from 'node:assert/strict';
const base = process.env.GOLDEMY_URL || 'http://127.0.0.1:3999';
const { USER_TOKEN: user, ADMIN_TOKEN: admin, LESSON_ID: lessonId } = process.env;
if (!user || !admin || !lessonId) throw new Error('USER_TOKEN، ADMIN_TOKEN و LESSON_ID لازم‌اند.');
const call = async (path, token, init = {}) => { const r = await fetch(base + path, { ...init, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...init.headers } }); const body = await r.json(); return { status: r.status, body }; };

const path = await call('/api/education/path', user); assert.equal(path.status, 200);
let lesson = await call(`/api/education/lessons/${lessonId}`, user); assert.equal(lesson.status, 200);
assert.ok(lesson.body.questions.every((q) => !('correct' in q)), 'پاسخ پیش از ثبت لو رفت');
await call(`/api/education/lessons/${lessonId}/read`, user, { method: 'POST', body: '{}' });
lesson = await call(`/api/education/lessons/${lessonId}`, user); const sessionId = lesson.body.quizSessionId;
for (const q of lesson.body.questions) await call(`/api/education/quiz-sessions/${sessionId}/questions/${q.id}/view`, user, { method: 'POST', body: '{}' });
const answers = Object.fromEntries(lesson.body.questions.map((q) => [q.id, q.options[0].value]));
const payload = JSON.stringify({ quizSessionId: sessionId, answers, responseTimes: Object.fromEntries(lesson.body.questions.map((q) => [q.id, 1000])) });
const [first, duplicate] = await Promise.all([call(`/api/education/lessons/${lessonId}/quiz`, user, { method: 'POST', body: payload }), call(`/api/education/lessons/${lessonId}/quiz`, user, { method: 'POST', body: payload })]);
assert.deepEqual([first.status, duplicate.status].sort(), [200, 409], 'دوبار کلیک باید دقیقاً یک تلاش بسازد');
const quality = await call('/api/admin/questions/quality?page=1', admin); assert.equal(quality.status, 200); assert.ok(quality.body.questions.some((q) => q.metrics.impressions >= 1));
console.log('✅ مسیر کاربر، عدم نشت پاسخ، دوبار کلیک و داشبورد ادمین');
