/**
 * کتابخانه‌های سنگین نباید بی‌صدا به باندلِ اولیه برگردند.
 *
 * بخش‌های ثانویه با `lazy()` در `App.tsx` بارگذاری می‌شوند و باندلِ اولیه از
 * ۳۲۲ به ۱۷۱ kB gzip رسید. ولی `lazy()` فقط خودِ صفحه را عقب می‌اندازد: اگر
 * یک فایلِ *اولیه* چیزی را که آن صفحه لازم دارد به‌صورتِ مقداری import کند،
 * همان کتابخانه دوباره به باندلِ اولیه برمی‌گردد.
 *
 * 🐛 دقیقاً همین شد. `src/lib/theme.ts` برای یک `ColorType.Solid` (که خودش
 * فقط رشته‌ی `'solid'` است) `lightweight-charts` را مقداری import می‌کرد، و
 * زنجیره‌ی داشبورد ← PnlChart ← theme.ts کلِ کتابخانه (۵۸ kB gzip) را به
 * باندلِ اولیه کشید: ۱۷۳ ← ۲۳۳. سه هفته دیده نشد، چون بیلد و tsc و همه‌ی
 * تست‌ها سبز بودند.
 *
 * ⚠️ این تست گرافِ واقعیِ import را از esbuild می‌گیرد، نه با regex. فقط
 * یال‌های ایستا دنبال می‌شوند — `import()` ِ پویا (یعنی همان `lazy`) و
 * `import type` (که esbuild اصلاً نمی‌بیندش) مرزِ باندلِ اولیه‌اند.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

/** هرکدام از این‌ها فقط در یک بخشِ lazy معنی دارد. */
const LAZY_ONLY = [
  'node_modules/lightweight-charts/',
];

test('کتابخانه‌های بخش‌های lazy از main.tsx به‌صورتِ ایستا در دسترس نیستند', async () => {
  const { metafile } = await build({
    entryPoints: ['src/main.tsx'],
    bundle: true,
    write: false,
    metafile: true,
    outdir: 'out',
    logLevel: 'silent',
    // فقط گراف مهم است، نه خروجی.
    loader: { '.png': 'empty', '.svg': 'empty', '.css': 'empty', '.jpg': 'empty', '.webp': 'empty' },
    define: { 'import.meta.env': '{}' },
  });

  const inputs = metafile.inputs;
  const start = Object.keys(inputs).find((k) => k.endsWith('src/main.tsx'));
  assert.ok(start, 'main.tsx در گراف نیست');

  // BFS روی یال‌های ایستا، با نگهداریِ والد تا زنجیره را بشود نشان داد.
  const parent = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    for (const imp of inputs[cur]?.imports ?? []) {
      if (imp.kind === 'dynamic-import' || imp.external || parent.has(imp.path)) continue;
      parent.set(imp.path, cur);
      queue.push(imp.path);
    }
  }

  for (const lib of LAZY_ONLY) {
    const hit = [...parent.keys()].find((k) => k.replaceAll('\\', '/').includes(lib));
    if (!hit) continue;
    const chain = [];
    for (let n = hit; n; n = parent.get(n)) chain.unshift(n);
    assert.fail(
      `${lib} به باندلِ اولیه برگشته. زنجیره:\n  ${chain.join('\n  → ')}\n` +
      'اگر فقط تایپ یا یک ثابت لازم است، `import type` کن.',
    );
  }
});
