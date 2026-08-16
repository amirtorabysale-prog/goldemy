export const quizDraftKey = (sessionId: string) => `goldemy:quiz:${sessionId}`;

export function parseQuizDraft(raw: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    // ⚠️ با Object.fromEntries نوع خروجی unknown می‌ماند و با Record<string,string>
    // جور درنمی‌آید. حلقه‌ی صریح هم تایپ را درست نگه می‌دارد و هم فیلتر را —
    // چون این داده از localStorage می‌آید و هر شکلی ممکن است داشته باشد.
    const out: Record<string, string> = {};
    for (const [key, answer] of Object.entries(value)) {
      if (key && typeof answer === 'string') out[key] = answer;
    }
    return out;
  } catch { return {}; }
}

export const serializeQuizDraft = (answers: Record<string, string>) => JSON.stringify(answers);

