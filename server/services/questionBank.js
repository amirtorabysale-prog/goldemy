const normalizedText = (value) => String(value ?? '').trim().toLocaleLowerCase('fa').replace(/\s+/g, ' ');

/** RFC 4180-compatible CSV reader (including quotes, commas and embedded lines). */
export function parseQuestionCsv(input) {
  const rows = []; let row = []; let field = ''; let quoted = false;
  const text = String(input ?? '').replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c === '"' && text[i + 1] === '"') { field += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (!quoted && c === ',') { row.push(field); field = ''; }
    else if (!quoted && (c === '\n' || c === '\r')) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  if (quoted) throw new Error('نقل‌قول CSV بسته نشده است.');
  const headers = rows.shift()?.map((h) => h.trim()) ?? [];
  if (!headers.includes('lessonId') || !headers.includes('question') || !headers.includes('options') || !headers.includes('correct')) throw new Error('ستون‌های الزامی CSV ناقص‌اند.');
  return rows.filter((r) => r.some(Boolean)).map((values) => Object.fromEntries(headers.map((h, i) => [h, h === 'options' ? JSON.parse(values[i] || '[]') : values[i]])));
}

export function duplicateQuestionKeys(questions) {
  const counts = new Map();
  for (const q of questions) { const key = normalizedText(q.question); counts.set(key, (counts.get(key) ?? 0) + 1); }
  return new Set([...counts].filter(([, count]) => count > 1).map(([key]) => key));
}

export function questionQualityFlags(question, duplicates = new Set(), now = new Date()) {
  const staleBefore = new Date(now.getTime() - 180 * 86_400_000);
  return [...(!question.source ? ['missing-source'] : []), ...(!question.explanation ? ['missing-explanation'] : []), ...(!question.reviewedAt ? ['unreviewed'] : question.reviewedAt < staleBefore ? ['stale'] : []), ...(duplicates.has(normalizedText(question.question)) ? ['duplicate'] : [])];
}
