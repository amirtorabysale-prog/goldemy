/**
 * Goldemy — Trading Journal
 *
 * یادداشت و برچسب احساس روی هر معامله (باز یا بسته) — ستون‌های notes/emotion
 * که از قبل روی مدل Trade بودند ولی هیچ مسیری آن‌ها را نمی‌نوشت.
 */

export const ALLOWED_EMOTIONS = [
  'calm', 'confident', 'fomo', 'fear', 'greed', 'revenge', 'regret', 'excited',
];

export const MAX_NOTES_LENGTH = 500;

/**
 * فقط فیلدهایی را که واقعاً در ورودی آمده‌اند اعتبارسنجی و برمی‌گرداند —
 * فیلد نیامده در خروجی هم نیست (یعنی «دست‌نخورده بماند»)، برخلاف null که یعنی «پاک شود».
 */
export function validateJournalEntry({ notes, emotion } = {}) {
  const result = { ok: true };

  if (notes !== undefined) {
    if (notes === null) {
      result.notes = null;
    } else if (typeof notes === 'string') {
      const trimmed = notes.trim();
      if (trimmed.length > MAX_NOTES_LENGTH) {
        return { ok: false, error: `یادداشت نباید بیش از ${MAX_NOTES_LENGTH} کاراکتر باشد.` };
      }
      result.notes = trimmed.length > 0 ? trimmed : null;
    } else {
      return { ok: false, error: 'یادداشت نامعتبر است.' };
    }
  }

  if (emotion !== undefined) {
    if (emotion === null) {
      result.emotion = null;
    } else if (typeof emotion === 'string' && ALLOWED_EMOTIONS.includes(emotion)) {
      result.emotion = emotion;
    } else {
      return { ok: false, error: 'احساس انتخاب‌شده نامعتبر است.' };
    }
  }

  return result;
}
