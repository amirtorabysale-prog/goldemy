/**
 * Goldemy — مرکز بازاریابی هوشمند: اعتبارسنجیِ ورودیِ کانال
 */

import { AUTO_PUBLISH_MODES } from './contentTypes.js';

const EMOJI_LEVELS = ['none', 'low', 'normal', 'high'];

/**
 * @param {Record<string, any>} input
 * @param {{partial?: boolean}} opts
 * @returns {{ok: true, data: object} | {ok: false, error: string}}
 */
export function validateChannelInput(input = {}, { partial = false } = {}) {
  const out = {};

  if (input.name !== undefined || !partial) {
    const name = String(input.name || '').trim();
    if (!name || name.length > 120) return { ok: false, error: 'نام کانال لازم است.' };
    out.name = name;
  }

  if (input.slug !== undefined || !partial) {
    const slug = String(input.slug || '').trim().toLowerCase();
    if (!/^[a-z0-9-]{2,60}$/.test(slug)) {
      return { ok: false, error: 'شناسه‌ی کانال باید با حروف لاتین کوچک، عدد و خط تیره باشد.' };
    }
    out.slug = slug;
  }

  if (input.telegramChatId !== undefined || !partial) {
    const chatId = String(input.telegramChatId || '').trim();
    if (!chatId) return { ok: false, error: 'آیدیِ چتِ تلگرام (chat id) لازم است.' };
    out.telegramChatId = chatId;
  }

  if (input.telegramUsername !== undefined) out.telegramUsername = input.telegramUsername ? String(input.telegramUsername).trim() : null;
  if (input.description !== undefined) out.description = input.description ? String(input.description).trim() : null;

  if (input.contentCategory !== undefined || !partial) {
    const category = String(input.contentCategory || '').trim();
    if (!category) return { ok: false, error: 'موضوعِ اصلیِ کانال لازم است.' };
    out.contentCategory = category;
  }

  if (input.tone !== undefined) out.tone = String(input.tone || 'friendly').trim();
  if (input.language !== undefined) out.language = String(input.language || 'fa').trim();
  if (input.isActive !== undefined) out.isActive = Boolean(input.isActive);

  if (input.autoPublishMode !== undefined) {
    if (!AUTO_PUBLISH_MODES.includes(input.autoPublishMode)) {
      return { ok: false, error: `حالتِ انتشار نامعتبر است. مجاز: ${AUTO_PUBLISH_MODES.join('، ')}` };
    }
    out.autoPublishMode = input.autoPublishMode;
  }

  if (input.postingFrequency !== undefined) out.postingFrequency = input.postingFrequency ? String(input.postingFrequency).trim() : null;

  if (input.preferredTimes !== undefined) {
    if (!Array.isArray(input.preferredTimes) || !input.preferredTimes.every((t) => /^\d{2}:\d{2}$/.test(t))) {
      return { ok: false, error: 'ساعت‌های انتشار باید به شکل HH:MM باشند.' };
    }
    out.preferredTimes = input.preferredTimes.slice(0, 10);
  }

  if (input.maxPostsPerDay !== undefined) {
    const n = Math.floor(Number(input.maxPostsPerDay));
    if (!Number.isFinite(n) || n < 1 || n > 20) return { ok: false, error: 'حداکثر پست روزانه باید بین ۱ تا ۲۰ باشد.' };
    out.maxPostsPerDay = n;
  }

  if (input.forbiddenWords !== undefined) {
    out.forbiddenWords = Array.isArray(input.forbiddenWords) ? input.forbiddenWords.map(String).filter(Boolean).slice(0, 100) : [];
  }
  if (input.forbiddenTopics !== undefined) {
    out.forbiddenTopics = Array.isArray(input.forbiddenTopics) ? input.forbiddenTopics.map(String).filter(Boolean).slice(0, 100) : [];
  }

  if (input.toneNotes !== undefined) out.toneNotes = input.toneNotes ? String(input.toneNotes).trim().slice(0, 2000) : null;
  if (input.aiPromptTemplate !== undefined) out.aiPromptTemplate = input.aiPromptTemplate ? String(input.aiPromptTemplate).trim().slice(0, 4000) : null;

  if (input.maxLength !== undefined) {
    const n = Math.floor(Number(input.maxLength));
    if (!Number.isFinite(n) || n < 50 || n > 4096) return { ok: false, error: 'حداکثر طولِ محتوا باید بین ۵۰ تا ۴۰۹۶ نویسه باشد.' };
    out.maxLength = n;
  }

  if (input.emojiLevel !== undefined) {
    if (!EMOJI_LEVELS.includes(input.emojiLevel)) return { ok: false, error: `سطحِ ایموجی نامعتبر است. مجاز: ${EMOJI_LEVELS.join('، ')}` };
    out.emojiLevel = input.emojiLevel;
  }

  if (input.allowHashtags !== undefined) out.allowHashtags = Boolean(input.allowHashtags);
  if (input.defaultCta !== undefined) out.defaultCta = input.defaultCta ? String(input.defaultCta).trim().slice(0, 200) : null;
  if (input.goldemyLinkPath !== undefined) {
    const path = input.goldemyLinkPath ? String(input.goldemyLinkPath).trim() : null;
    if (path && !path.startsWith('/')) return { ok: false, error: 'مسیرِ لینکِ گلدمی باید با / شروع شود.' };
    out.goldemyLinkPath = path;
  }

  return { ok: true, data: out };
}
