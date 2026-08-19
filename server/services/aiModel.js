/**
 * Goldemy — انتخاب/کشِ نامِ مدلِ Gemini در دسترس
 *
 * ⚠️ استخراج‌شده از aiMentor.js بدون تغییرِ رفتار: چند مصرف‌کننده (مربی هوگو،
 * مولد محتوای مارکتینگ) نباید هرکدام جدا مدل را کشف کنند — یک کشِ مشترکِ
 * درون‌پروسه‌ای برای کل سرور کافی است.
 */

const MODEL_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // نتیجه‌ی کشف مدل ۶ ساعت کش می‌شود
const PREFERRED_MODELS = ['gemini-1.5-flash', 'gemini-1.5-pro'];

let modelCache = { name: null, at: 0 };

/** نام بهترین مدل در دسترس را برمی‌گرداند (با کش، تا به ازای هر درخواست یک فراخوانی اضافه به گوگل نرود). */
export async function resolveModelName(apiKey) {
  if (modelCache.name && Date.now() - modelCache.at < MODEL_CACHE_TTL_MS) {
    return modelCache.name;
  }

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  if (!Array.isArray(data?.models)) throw new Error('MODEL_LIST_UNAVAILABLE');

  const available = data.models
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => m.name.replace('models/', ''));

  if (available.length === 0) throw new Error('NO_MODEL_ENABLED');

  const selected = PREFERRED_MODELS.find((name) => available.includes(name)) || available[0];
  modelCache = { name: selected, at: Date.now() };
  console.log(`[AI Engine] 🎯 Selected model: ${selected} (cached for 6h)`);
  return selected;
}
