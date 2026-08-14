export const quizDraftKey = (sessionId: string) => `goldemy:quiz:${sessionId}`;

export function parseQuizDraft(raw: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([key, answer]) => key && typeof answer === 'string'));
  } catch { return {}; }
}

export const serializeQuizDraft = (answers: Record<string, string>) => JSON.stringify(answers);

