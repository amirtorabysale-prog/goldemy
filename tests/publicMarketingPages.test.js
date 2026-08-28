import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('دموی عمومی از همان چارت میدان تصمیم و تصاویر واقعی هوگو استفاده می‌کند', () => {
  const arena = read('src/pages/DecisionArenaLanding.tsx');
  const dna = read('src/pages/TradeDnaLanding.tsx');

  assert.match(arena, /import \{ ArenaChart \} from '\.\.\/arena\/ArenaChart'/);
  assert.doesNotMatch(arena, /PublicArenaChart/);
  assert.match(arena, /mood="focused-attentive"/);
  assert.match(arena, /mood: 'victorious-celebrating'/);
  assert.match(arena, /mood: 'dejected-sulking'/);
  assert.match(dna, /HugoMarketingImage/);
  assert.match(dna, /function dnaMood/);
  assert.doesNotMatch(dna, /<Bird/);
});

test('سناریوی ثابت ۱۵ دقیقه‌ای، OHLC معتبر و نتیجه تکرارپذیر دارد', () => {
  const source = read('src/marketing/publicArenaScenario.ts');
  // \r? چون روی ویندوز فایل با CRLF چک‌اوت می‌شود و \n\n هیچ‌وقت مچ نمی‌شود.
  const match = source.match(/PUBLIC_ARENA_CANDLES: ArenaCandle\[\] = (\[[\s\S]*?\]);\r?\n\r?\nexport const PUBLIC_ARENA_SCENARIO/);
  assert.ok(match, 'آرایه کندل‌های عمومی پیدا نشد');
  const candles = JSON.parse(match[1]);

  assert.equal(candles.length, 68);
  for (let index = 0; index < candles.length; index += 1) {
    const candle = candles[index];
    assert.ok(Number.isFinite(candle.time));
    assert.ok(candle.low <= Math.min(candle.open, candle.close));
    assert.ok(candle.high >= Math.max(candle.open, candle.close));
    if (index > 0) assert.equal(candle.time - candles[index - 1].time, 15 * 60);
  }

  const future = candles.slice(50);
  const stop = 3816.14;
  const target = 3848.78;
  const firstHit = future.findIndex((candle) => candle.low <= stop || candle.high >= target);
  assert.equal(firstHit, 6, 'تارگت باید پس از شش کندل آینده لمس شود');
  assert.ok(future[firstHit].high >= target);
  assert.ok(future.slice(0, firstHit + 1).every((candle) => candle.low > stop));
  assert.match(source, /dateIso: '2025-09-30'/);
  assert.match(source, /source: 'Coinbase Exchange'/);
  assert.match(source, /timeframeMinutes: 15/);
});

test('هیچ‌جای سایت تصویرهای ۳۲۰ کیلوبایتیِ تلگرام را بار نمی‌کند', () => {
  /**
   * 🐛 نسخه‌ی قبلیِ همین تست دقیقاً *برعکسِ* این را الزامی می‌کرد — یعنی
   * اشتباه را قفل کرده بود. `server/assets/hugo/*.png` پانصد‌ودوازده پیکسل و
   * ~۳۲۰KB اند و طبق CLAUDE.md فقط مالِ کارتِ تلگرام‌اند؛ نسخه‌ی سایت
   * `public/hugo/` است با ~۶۵KB. روی صفحه‌ای که هوگو در ۱۲۸ پیکسل رندر
   * می‌شود، پنج برابرِ لازم دانلود می‌شد.
   */
  const files = readdirSync(new URL('../src', import.meta.url), { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.tsx') || f.endsWith('.ts'));

  // ⚠️ کامنت‌ها strip می‌شوند، وگرنه همین تست روی *توضیحِ* اینکه چرا آن مسیر
  // غلط است می‌افتد — دو فایل دقیقاً همین جمله را در سرصفحه‌شان دارند.
  const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const offenders = files.filter((f) =>
    code(read(`src/${f}`)).includes('server/assets/hugo'));

  assert.deepEqual(offenders, [], `این فایل‌ها هنوز از پوشه‌ی تلگرام می‌خوانند: ${offenders.join(', ')}`);
});

test('هر حالتی که HugoMarketingImage اسم می‌برد، نسخه‌ی وب دارد', () => {
  // ⚠️ کامپوننت روی ۴۰۴ هیچ fallback ی ندارد — نتیجه یک آیکنِ شکسته وسطِ
  // صفحه است، با بیلدِ کاملاً سبز. `annoyed-distracted` واقعاً همین حالت را
  // داشت تا وقتی hugo-web.mjs یاد گرفت این فایل را هم بخواند.
  const component = read('src/marketing/HugoMarketingImage.tsx');
  const alt = component.slice(component.indexOf('MOOD_ALT'), component.indexOf('type HugoMarketingImageProps'));
  const moods = [...new Set((alt.match(/'[a-z]+(?:-[a-z]+)*'/g) || []).map((s) => s.slice(1, -1)))];

  assert.ok(moods.length >= 10, `فقط ${moods.length} حالت خوانده شد — regex با شکلِ فایل نمی‌خواند`);
  const missing = moods.filter((m) => !existsSync(new URL(`../public/hugo/${m}.png`, import.meta.url)));
  assert.deepEqual(missing, [], `نسخه‌ی وب ندارند — hugo-web.mjs را اجرا کن: ${missing.join(', ')}`);
});
