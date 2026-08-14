import { normalizeOptions } from './lessonQuiz.js';

const hash = (text) => [...String(text)].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const rngOf = (seed) => { let a = hash(seed); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const shuffle = (items, rng) => { const out = [...items]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };

export function selectQuizQuestions(questions, seenIds = [], seed = '0', size = 10, weaknesses = {}) {
  const rng = rngOf(seed); const seen = new Set(seenIds);
  const available = questions.filter((q) => !seen.has(q.id));
  const pool = available.length >= Math.min(size, questions.length) ? available : questions;
  const targets = { easy: 3, medium: 5, hard: 2 }; const picked = [];
  const adaptive = (items) => items.map((q) => ({ q, rank: rng() / (1 + Math.max(0, Number(weaknesses[q.topic ?? q.skill]) || 0) * 2) })).sort((a, b) => a.rank - b.rank).map((x) => x.q);
  for (const level of Object.keys(targets)) picked.push(...adaptive(pool.filter((q) => q.difficulty === level)).slice(0, targets[level]));
  const ids = new Set(picked.map((q) => q.id));
  picked.push(...shuffle(pool.filter((q) => !ids.has(q.id)), rng).slice(0, Math.max(0, size - picked.length)));
  return shuffle(picked.slice(0, size), rng);
}

export function weaknessSummary(questions, answers = {}) {
  const groups = {};
  for (const q of questions) {
    const key = q.topic || q.skill || 'general';
    const row = groups[key] ??= { skill: q.skill ?? null, topic: q.topic ?? null, correct: 0, total: 0, weakness: 0 };
    row.total++; if (String(answers[q.id] ?? '') === String(q.correct)) row.correct++;
  }
  for (const row of Object.values(groups)) row.weakness = Number((1 - row.correct / row.total).toFixed(3));
  return groups;
}

export function sessionPayload(session, questions) {
  const orders = session.optionOrders ?? {};
  return questions.map((q) => ({ id: q.id, question: q.question, order: q.order ?? 0, options: (orders[q.id] ?? normalizeOptions(q.options).map((o) => o.value)).map((value) => normalizeOptions(q.options).find((o) => o.value === value)).filter(Boolean) }));
}

export function optionOrders(questions, seed) {
  const rng = rngOf(seed); return Object.fromEntries(questions.map((q) => [q.id, shuffle(normalizeOptions(q.options).map((o) => o.value), rng)]));
}
