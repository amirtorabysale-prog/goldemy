import { normalizeOptions } from './lessonQuiz.js';

const hash = (text) => [...String(text)].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const rngOf = (seed) => { let a = hash(seed); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const shuffle = (items, rng) => { const out = [...items]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };

export function selectQuizQuestions(questions, seenIds = [], seed = '0', size = 10, weakTopics = []) {
  const rng = rngOf(seed); const seen = new Set(seenIds); const wanted = Math.min(size, questions.length);
  const weak = new Set(weakTopics.filter(Boolean));
  const unseenQuestions = questions.filter((q) => !seen.has(q.id));
  // هر بخش جدا shuffle می‌شود تا تصادفی‌بودن، اولویت موضوع ضعیف را از بین نبرد.
  const unseen = [...shuffle(unseenQuestions.filter((q) => weak.has(q.topic)), rng), ...shuffle(unseenQuestions.filter((q) => !weak.has(q.topic)), rng)];
  // Unseen questions always have priority. When fewer than ten remain, they are
  // all consumed before previously seen questions are used to fill the session.
  const unseenPool = unseen;
  const pool = unseen.length >= wanted ? unseenPool : [...unseenPool, ...shuffle(questions.filter((q) => seen.has(q.id)), rng)];
  const targets = { easy: Math.round(wanted * .3), medium: Math.round(wanted * .5), hard: wanted - Math.round(wanted * .3) - Math.round(wanted * .5) }; const picked = [];
  // At the end of a cycle every remaining unseen item must be consumed, even
  // where that makes the ideal difficulty ratio impossible for one session.
  if (unseen.length < wanted) picked.push(...unseenPool);
  else for (const level of Object.keys(targets)) picked.push(...pool.filter((q) => q.difficulty === level).slice(0, targets[level]));
  const ids = new Set(picked.map((q) => q.id));
  // Fill shortages without losing unseen questions merely because their
  // difficulty bucket is temporarily under-represented.
  for (const q of pool) {
    if (picked.length >= wanted) break;
    if (!ids.has(q.id)) { picked.push(q); ids.add(q.id); }
  }
  return shuffle(picked, rng);
}

/** موضوع سؤال‌های غلط را بدون وابستگی به Prisma استخراج می‌کند. */
export function extractWeaknesses(attempts, questions) {
  const byId = new Map(questions.map((question) => [question.id, question]));
  return [...new Set(attempts.flatMap((attempt) => Object.entries(attempt?.answers || {})
    .filter(([id, answer]) => byId.get(id)?.correct !== answer)
    .map(([id]) => byId.get(id)?.topic)
    .filter(Boolean)))];
}

export function sessionPayload(session, questions) {
  const orders = session.optionOrders ?? {};
  return questions.map((q) => ({ id: q.id, question: q.question, order: q.order ?? 0, options: (orders[q.id] ?? normalizeOptions(q.options).map((o) => o.value)).map((value) => normalizeOptions(q.options).find((o) => o.value === value)).filter(Boolean) }));
}

export function optionOrders(questions, seed) {
  const rng = rngOf(seed); return Object.fromEntries(questions.map((q) => [q.id, shuffle(normalizeOptions(q.options).map((o) => o.value), rng)]));
}
