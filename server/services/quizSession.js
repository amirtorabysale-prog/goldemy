import { normalizeOptions, normalizeQuestionMedia, normalizeQuestionType } from './lessonQuiz.js';

const hash = (text) => [...String(text)].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const rngOf = (seed) => { let a = hash(seed); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const shuffle = (items, rng) => { const out = [...items]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };

export function selectQuizQuestions(questions, seenIds = [], seed = '0', size = 10, focus = []) {
  const rng = rngOf(seed); const seen = new Set(seenIds); const wanted = Math.min(size, questions.length);
  const unseen = questions.filter((q) => !seen.has(q.id));
  // Unseen questions always have priority. When fewer than ten remain, they are
  // all consumed before previously seen questions are used to fill the session.
  const unseenPool = shuffle(unseen, rng);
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
  // حداکثر نیمی از آزمون را از همان موضوع/مهارتِ ضعیف می‌گیریم؛ بقیه پوشش
  // عمومی را حفظ می‌کند. سؤال قبلی اولویت ندارد و سؤال متفاوت هم‌موضوع می‌آید.
  const focusKeys = new Set((Array.isArray(focus) ? focus : []).map((x) => `${x.topic ?? ''}|${x.skill ?? ''}`));
  if (focusKeys.size) {
    const matches = pool.filter((q) => focusKeys.has(`${q.topic ?? ''}|${q.skill ?? ''}`) && !ids.has(q.id));
    const desired = Math.min(Math.ceil(wanted / 2), matches.length);
    const nonFocusedIndexes = picked.map((q, i) => ({ q, i })).filter(({ q }) => !focusKeys.has(`${q.topic ?? ''}|${q.skill ?? ''}`)).slice(0, desired);
    nonFocusedIndexes.forEach(({ i }, n) => { if (matches[n]) picked[i] = matches[n]; });
  }
  return shuffle(picked, rng);
}

/** خروجی شفاف و قابل ذخیره از اشتباه‌ها، گروه‌شده بر اساس موضوع و مهارت. */
export function extractWeaknesses(questions, results) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const groups = new Map();
  for (const result of results.filter((r) => !r.isCorrect)) {
    const q = byId.get(result.id); if (!q) continue;
    const key = `${q.topic ?? 'عمومی'}|${q.skill ?? 'عمومی'}`;
    const item = groups.get(key) ?? { topic: q.topic ?? 'عمومی', skill: q.skill ?? 'عمومی', mistakes: 0, questionIds: [] };
    item.mistakes++; item.questionIds.push(q.id); groups.set(key, item);
  }
  return [...groups.values()].sort((a, b) => b.mistakes - a.mistakes || a.topic.localeCompare(b.topic, 'fa'));
}

export function sessionPayload(session, questions) {
  const orders = session.optionOrders ?? {};
  // ⚠️ true-false ترتیبِ ثابت دارد («درست» همیشه اول): جابه‌جا کردنِ دو دکمه‌ای که
  // همیشه همین دوتا هستند فقط کاربر را به اشتباهِ کلیک می‌اندازد.
  return questions.map((q) => ({ id: q.id, question: q.question, type: normalizeQuestionType(q.type), media: normalizeQuestionMedia(q.media), order: q.order ?? 0, options: normalizeQuestionType(q.type) === 'true-false' ? normalizeOptions(q.options) : (orders[q.id] ?? normalizeOptions(q.options).map((o) => o.value)).map((value) => normalizeOptions(q.options).find((o) => o.value === value)).filter(Boolean) }));
}

export function optionOrders(questions, seed) {
  const rng = rngOf(seed); return Object.fromEntries(questions.map((q) => [q.id, shuffle(normalizeOptions(q.options).map((o) => o.value), rng)]));
}
