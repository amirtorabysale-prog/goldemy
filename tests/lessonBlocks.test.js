import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { BLOCK_TYPES, BLOCK_TYPE_IDS, normalizeBlock, normalizeContentBlocks } from '../server/services/lessonBlocks.js';

const skillPath = readFileSync(new URL('../src/pages/SkillPath.tsx', import.meta.url), 'utf8');

/**
 * ⚠️ مهم‌ترین تستِ این فایل.
 *
 * بلوکی که سرور قبول کند ولی صفحه‌ی درس نشناسد، ذخیره می‌شود، در پنل دیده
 * می‌شود، و برای کاربر **هیچ‌وقت** رندر نمی‌شود. هیچ خطایی هم نمی‌دهد — چون
 * `LessonBlocks` بلوکِ ناشناخته را `null` برمی‌گرداند. این تست همان شکافِ
 * بی‌صدا را می‌بندد.
 */
test('هر نوعِ بلوکِ سرور در صفحه‌ی درس رندر می‌شود', () => {
  const renderer = skillPath.slice(
    skillPath.indexOf('function LessonBlocks'),
    skillPath.indexOf('function SafeVideo'),
  );
  assert.ok(renderer.length > 200, 'رندرکننده‌ی بلوک‌ها پیدا نشد — ساختار SkillPath عوض شده؟');

  for (const id of BLOCK_TYPE_IDS) {
    assert.ok(
      renderer.includes(`'${id}'`),
      `بلوکِ «${id}» سمت سرور قبول می‌شود ولی LessonBlocks رندرش نمی‌کند`,
    );
  }
});

test('بلوکِ متنی متن لازم دارد', () => {
  for (const type of ['heading', 'paragraph', 'tip', 'warning', 'example']) {
    assert.deepEqual(normalizeBlock({ type, text: ' سلام ' }), { block: { type, text: 'سلام' } });
    assert.ok(normalizeBlock({ type, text: '   ' }).problem, `${type} خالی باید رد شود`);
    assert.ok(normalizeBlock({ type }).problem);
  }
});

test('فهرست و چک‌لیست موردهای خالی را دور می‌ریزند', () => {
  const { block } = normalizeBlock({ type: 'list', items: ['یک', '  ', 'دو', ''] });
  assert.deepEqual(block, { type: 'list', items: ['یک', 'دو'] });
  assert.ok(normalizeBlock({ type: 'checklist', items: [] }).problem);
  assert.ok(normalizeBlock({ type: 'list', items: 'یک' }).problem, 'رشته به‌جای آرایه باید رد شود');
});

/**
 * ⚠️ صفحه‌ی درس هر آدرسِ غیر-HTTPS را دور می‌ریزد. اگر این‌جا نمی‌گرفتیم،
 * پنل «ذخیره شد» می‌گفت و کاربر هیچ‌وقت تصویر را نمی‌دید.
 */
test('آدرس فقط HTTPS قبول است', () => {
  assert.ok(normalizeBlock({ type: 'image', url: 'https://x.com/a.png' }).block);
  assert.ok(normalizeBlock({ type: 'image', url: 'http://x.com/a.png' }).problem);
  assert.ok(normalizeBlock({ type: 'image', url: 'javascript:alert(1)' }).problem);
  assert.ok(normalizeBlock({ type: 'image', url: 'x.com/a.png' }).problem, 'آدرسِ بی‌پروتکل باید رد شود');
  assert.ok(normalizeBlock({ type: 'file', url: 'http://x.com/a.pdf' }).problem);
});

test('نامِ فایل اگر نوشته نشده باشد از آدرس درمی‌آید', () => {
  const { block } = normalizeBlock({ type: 'file', url: 'https://cdn.example.com/docs/%D8%AC%D8%B2%D9%88%D9%87.pdf' });
  assert.equal(block.label, 'جزوه.pdf', 'نامِ فارسیِ فایل باید decode شود');

  const named = normalizeBlock({ type: 'file', url: 'https://x.com/a.pdf', label: 'جزوه‌ی جلسه اول' });
  assert.equal(named.block.label, 'جزوه‌ی جلسه اول');
});

test('بلوکِ ناشناخته با پیام رد می‌شود، نه بی‌صدا', () => {
  const bad = normalizeBlock({ type: 'headnig', text: 'تایپو' });
  assert.match(bad.problem, /ناشناخته/);
  assert.ok(normalizeBlock(null).problem);
  assert.ok(normalizeBlock({}).problem);
});

test('بلوکِ خراب بقیه را نمی‌برد و شماره‌اش گفته می‌شود', () => {
  const { blocks, problems } = normalizeContentBlocks([
    { type: 'heading', text: 'عنوان' },
    { type: 'image', url: 'http://ناامن' },
    { type: 'paragraph', text: 'متن' },
  ]);
  assert.equal(blocks.length, 2);
  assert.equal(problems.length, 1);
  assert.equal(problems[0].index, 2, 'شماره‌ی بلوکِ خراب باید دقیق باشد');
});

test('ورودیِ غیرآرایه یعنی «بلوکی ندارد»، نه خطا', () => {
  for (const raw of [null, undefined, 'متن', 42, {}]) {
    assert.deepEqual(normalizeContentBlocks(raw), { blocks: null, problems: [] });
  }
});

test('آرایه‌ی خالی هم null می‌دهد نه آرایه‌ی خالی', () => {
  // ⚠️ صفحه‌ی درس با `contentBlocks?.length` تصمیم می‌گیرد؛ آرایه‌ی خالی یعنی
  // «بلوک دارد ولی هیچی» و متنِ body را هم نشان نمی‌دهد.
  assert.deepEqual(normalizeContentBlocks([]), { blocks: null, problems: [] });
  assert.equal(normalizeContentBlocks([{ type: 'bad' }]).blocks, null);
});

test('سقفِ تعداد بلوک رعایت می‌شود', () => {
  const many = Array.from({ length: 150 }, (_, i) => ({ type: 'paragraph', text: `پاراگراف ${i}` }));
  assert.equal(normalizeContentBlocks(many).blocks.length, 100);
});

test('هر نوع بلوک برچسبِ فارسی و فیلدِ شناخته‌شده دارد', () => {
  for (const spec of BLOCK_TYPES) {
    assert.ok(spec.label, `«${spec.type}» برچسب ندارد`);
    assert.ok(['text', 'items', 'url'].includes(spec.field), `«${spec.type}» فیلدِ ناشناخته دارد`);
  }
});

test('🐛 درصدِ نامعتبر در نامِ فایل ذخیره‌ی درس را نمی‌اندازد', () => {
  // `decodeURIComponent('100%.pdf')` پرت می‌کند. نسخه‌ی اول همین را مستقیم
  // صدا می‌زد و یک بلوکِ فایل کلِ PUT /lessons/:id را ۵۰۰ می‌کرد.
  for (const url of ['https://cdn.example.com/100%.pdf', 'https://cdn.example.com/%E0%A4%A.pdf']) {
    let result;
    assert.doesNotThrow(() => { result = normalizeBlock({ type: 'file', url }); }, url);
    assert.equal(result.block?.type, 'file', url);
    assert.ok(result.block.label.length > 0, url);
  }
  // نامِ درستِ کدگذاری‌شده هنوز باز می‌شود.
  assert.equal(normalizeBlock({ type: 'file', url: 'https://x.com/%D8%AC%D8%B2%D9%88%D9%87.pdf' }).block.label, 'جزوه.pdf');
});

test('بلوک‌های بیش از سقف هم گفته می‌شوند، نه بی‌صدا', () => {
  const many = Array.from({ length: 105 }, () => ({ type: 'paragraph', text: 'x' }));
  const { blocks, problems } = normalizeContentBlocks(many);
  assert.equal(blocks.length, 100);
  assert.equal(problems.length, 1);
  assert.match(problems[0].message, /5 بلوکِ آخر ذخیره نشد/);
});
