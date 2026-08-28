import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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

test('تصاویر مستقیماً از پوشه موجود هوگو وارد build می‌شوند', () => {
  const component = read('src/marketing/HugoMarketingImage.tsx');
  assert.match(component, /\.\.\/\.\.\/server\/assets\/hugo\/focused-attentive\.png/);
  assert.match(component, /\.\.\/\.\.\/server\/assets\/hugo\/victorious-celebrating\.png/);
  assert.doesNotMatch(component, /src=\{`\/assets\/hugo/);
});
