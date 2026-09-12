/**
 * Goldemy — بلوک‌های محتوای درس
 *
 * `Lesson.contentBlocks` یک ستونِ Json است و تا امروز هرچه می‌آمد خام ذخیره
 * می‌شد (`slice(0, 100)` و تمام). صفحه‌ی درس محتاط است و بلوکِ ناشناخته را
 * نادیده می‌گیرد، پس چیزی نمی‌شکست — ولی نتیجه‌اش این بود که یک تایپو در
 * `type` یعنی بلوکی که ذخیره می‌شود، در پنل دیده می‌شود، و برای کاربر **هیچ
 * وقت** رندر نمی‌شود. خرابیِ بی‌صدا، دقیقاً همان چیزی که سخت پیدا می‌شود.
 *
 * ⚠️ فهرستِ زیر باید با `LessonBlocks` در `src/pages/SkillPath.tsx` یکی بماند.
 * `tests/lessonBlocks.test.js` هر دو فایل را می‌خواند و اگر از هم جدا افتادند
 * می‌شکند — همان الگوی `tests/chartTokens.test.js`.
 */

/** بلوک‌هایی که صفحه‌ی درس واقعاً رندرشان می‌کند. */
export const BLOCK_TYPES = [
  { type: 'heading', label: 'سرتیتر', field: 'text' },
  { type: 'paragraph', label: 'پاراگراف', field: 'text' },
  { type: 'tip', label: 'نکته', field: 'text' },
  { type: 'warning', label: 'هشدار', field: 'text' },
  { type: 'example', label: 'مثال', field: 'text' },
  { type: 'list', label: 'فهرست', field: 'items' },
  { type: 'checklist', label: 'چک‌لیست', field: 'items' },
  { type: 'image', label: 'تصویر', field: 'url' },
  { type: 'file', label: 'فایل پیوست', field: 'url' },
];

export const BLOCK_TYPE_IDS = BLOCK_TYPES.map((b) => b.type);

const MAX_BLOCKS = 100;
const MAX_ITEMS = 30;
const MAX_TEXT = 5000;

/**
 * آدرس فقط وقتی قبول است که HTTPS باشد.
 *
 * ⚠️ صفحه‌ی درس هم همین را چک می‌کند و بلوکِ غیر-HTTPS را دور می‌ریزد. اگر
 * این‌جا نمی‌گرفتیم، مدرس آدرسِ `http://` می‌گذاشت، پنل ذخیره‌اش می‌کرد و
 * می‌گفت «انجام شد» — و کاربر هیچ‌وقت تصویری نمی‌دید.
 */
function safeHttpsUrl(raw) {
  try {
    const u = new URL(String(raw ?? '').trim());
    return u.protocol === 'https:' ? u.toString() : null;
  } catch { return null; }
}

const text = (v) => String(v ?? '').trim().slice(0, MAX_TEXT);

/**
 * یک بلوک را تمیز می‌کند، یا `null` می‌دهد اگر قابل نمایش نباشد.
 * @returns {{block: object}|{problem: string}}
 */
export function normalizeBlock(raw) {
  const spec = BLOCK_TYPES.find((b) => b.type === raw?.type);
  if (!spec) return { problem: `بلوکِ ناشناخته: «${String(raw?.type ?? 'بی‌نوع')}»` };

  if (spec.field === 'text') {
    const value = text(raw.text);
    if (!value) return { problem: `${spec.label} بدون متن است.` };
    return { block: { type: spec.type, text: value } };
  }

  if (spec.field === 'items') {
    const items = (Array.isArray(raw.items) ? raw.items : [])
      .map((i) => text(i)).filter(Boolean).slice(0, MAX_ITEMS);
    if (!items.length) return { problem: `${spec.label} هیچ موردی ندارد.` };
    return { block: { type: spec.type, items } };
  }

  const url = safeHttpsUrl(raw.url);
  if (!url) return { problem: `${spec.label}: آدرس باید کامل و با https باشد.` };
  return {
    block: spec.type === 'image'
      ? { type: 'image', url, alt: text(raw.alt), caption: text(raw.caption) }
      // نامِ فایل اگر ننوشته شده باشد، آخرین تکه‌ی آدرس است — بهتر از نشان
      // دادنِ یک آدرسِ بلندِ خام به کاربر.
      : { type: 'file', url, label: text(raw.label) || fileNameOf(url) },
  };
}

/**
 * ⚠️ `decodeURIComponent` روی درصدِ نامعتبر **پرت می‌کند** — و نامِ واقعیِ
 * `100%.pdf` دقیقاً همین است. نسخه‌ی اول مستقیم صدایش می‌زد: یک بلوکِ فایل
 * کلِ ذخیره‌ی درس را با خطای ۵۰۰ می‌انداخت و مدرس هیچ نمی‌فهمید چرا.
 */
function fileNameOf(url) {
  const last = new URL(url).pathname.split('/').pop() || '';
  try { return text(decodeURIComponent(last)) || 'فایل پیوست'; }
  catch { return text(last) || 'فایل پیوست'; }
}

/**
 * آرایه‌ی خام → آرایه‌ی تمیز + فهرستِ چیزهایی که کنار گذاشته شدند.
 *
 * ⚠️ بلوکِ خراب حذف می‌شود ولی **بی‌صدا نه**: `problems` برمی‌گردد تا پنل
 * بتواند بگوید کدام بلوک ذخیره نشد و چرا.
 */
export function normalizeContentBlocks(raw) {
  if (!Array.isArray(raw)) return { blocks: null, problems: [] };

  const blocks = [];
  const problems = [];
  for (const [i, item] of raw.slice(0, MAX_BLOCKS).entries()) {
    const result = normalizeBlock(item);
    if (result.problem) problems.push({ index: i + 1, message: result.problem });
    else blocks.push(result.block);
  }
  // همان قاعده: بلوکی که به‌خاطرِ سقف نیفتاد هم باید گفته شود.
  if (raw.length > MAX_BLOCKS) {
    problems.push({ index: MAX_BLOCKS + 1, message: `درس حداکثر ${MAX_BLOCKS} بلوک دارد؛ ${raw.length - MAX_BLOCKS} بلوکِ آخر ذخیره نشد.` });
  }
  return { blocks: blocks.length ? blocks : null, problems };
}
