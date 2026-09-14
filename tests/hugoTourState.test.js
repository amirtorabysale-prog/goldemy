/**
 * تورهای بخش‌بندی‌شده‌ی هوگو.
 *
 * سه چیز این‌جا نگه داشته می‌شود که هر سه با بیلد و tsc سبز می‌شکنند:
 *
 *   ۱. فهرستِ تورها در سرور و کلاینت یکی بماند. اگر جدا بیفتند، سرور یک
 *      بخشِ تازه را با «شناسه‌ی تور نامعتبر است» رد می‌کند و وضعیتِ آن تور
 *      هیچ‌وقت ذخیره نمی‌شود — یعنی همان تور هر بار از اول اجرا می‌شود.
 *
 *   ۲. هیچ قدمی مسیرِ خودش را نداشته باشد. تمامِ نکته‌ی این بازچینی این بود
 *      که تور کاربر را جابه‌جا نکند؛ برگشتنِ `route` روی قدم یعنی برگشتنِ
 *      همان باگ.
 *
 *   ۳. ترجمه‌ی تورهای قدیمی کار کند. کاربری که quickstart را تمام کرده،
 *      نباید بعد از این تغییر دوباره تورِ داشبورد و ترمینال ببیند.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { TOUR_IDS, readTourState, stateUpdateData } from '../server/services/hugoTour.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/**
 * ⚠️ بدونِ این، assert روی *کامنت‌ها* هم می‌افتد. کامنتِ خودِ پرووایدر توضیح
 * می‌دهد چرا `navigate(step.route)` غلط بود — و همین جمله باعث می‌شد تست
 * بشکند در حالی که کد کاملاً درست بود.
 */
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('فهرستِ تورهای سرور با TOUR_ROUTE کلاینت یکی است', () => {
  const types = read('src/hugo/tour/types.ts');
  const block = types.slice(types.indexOf('TOUR_ROUTE'), types.indexOf('export const TOUR_IDS'));
  const clientIds = [...block.matchAll(/^\s{2}'?([a-z-]+)'?:/gm)].map((m) => m[1]);

  assert.ok(clientIds.length >= 5, `فقط ${clientIds.length} تور خوانده شد — regex با شکلِ فایل نمی‌خواند`);
  assert.deepEqual([...clientIds].sort(), [...TOUR_IDS].sort());
});

test('هیچ قدمی مسیرِ خودش را ندارد — تور کاربر را جابه‌جا نمی‌کند', () => {
  const steps = read('src/hugo/tour/steps.ts');
  assert.doesNotMatch(steps, /^\s*route:/m, 'قدمی `route` گرفته — یعنی ناوبریِ اجباری برگشته');

  const provider = code('src/hugo/tour/HugoTourProvider.tsx');
  assert.doesNotMatch(provider, /navigate\(step\./, 'موتور دوباره کاربر را وسطِ تور جابه‌جا می‌کند');
});

test('هر تور قدم دارد و id قدم‌ها در کلِ محصول یکتاست', () => {
  const steps = read('src/hugo/tour/steps.ts');
  const map = steps.slice(steps.indexOf('STEPS_BY_TOUR: Record'));
  for (const id of TOUR_IDS) {
    assert.match(map, new RegExp(`'?${id}'?:`), `تورِ «${id}» در STEPS_BY_TOUR نیست`);
  }
  const ids = [...steps.matchAll(/^\s*id: '([a-z0-9-]+)',/gm)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'id تکراری بینِ قدم‌ها');
});

test('کاربرِ تورِ قدیمی دوباره تور نمی‌بیند', () => {
  const legacy = readTourState({ hugoTourState: null, hugoQuickTourStatus: 'completed', hugoAdvTourStatus: null });
  assert.equal(legacy.dashboard.status, 'completed');
  assert.equal(legacy.terminal.status, 'completed');
  // advanced را تمام نکرده بود، پس این‌ها هنوز باید اجرا شوند.
  assert.equal(legacy.academy.status, 'not_started');
  assert.equal(legacy['terminal-advanced'].status, 'not_started');
});

test('کاربرِ تازه هیچ توری را تمام‌شده نمی‌بیند', () => {
  const fresh = readTourState({});
  for (const id of TOUR_IDS) assert.equal(fresh[id].status, 'not_started', id);
});

test('نوشتنِ وضعیتِ یک تور، بقیه را پاک نمی‌کند', () => {
  // 🐛 دقیقاً همان چیزی که با ستونِ JSON ممکن می‌شود اگر پیش از نوشتن خوانده
  // نشود: هر PUT کلِ ستون را با یک شیءِ تک‌کلیدی جایگزین می‌کند.
  const user = { hugoTourState: { dashboard: { status: 'completed', stepId: null } } };
  const { hugoTourState } = stateUpdateData(user, 'terminal', 'in_progress', 'terminal-chart');

  assert.equal(hugoTourState.dashboard.status, 'completed');
  assert.equal(hugoTourState.terminal.status, 'in_progress');
  assert.equal(hugoTourState.terminal.stepId, 'terminal-chart');
});

test('وضعیتِ قدیمی بعد از اولین نوشتن دیگر خوانده نمی‌شود', () => {
  // ⚠️ وگرنه یک کاربر می‌توانست تورِ داشبورد را replay و رد کند، و ترجمه‌ی
  // ستونِ قدیمی دوباره آن را 'completed' نشان بدهد.
  const user = {
    hugoTourState: { dashboard: { status: 'in_progress', stepId: 'dashboard-home' } },
    hugoQuickTourStatus: 'completed',
  };
  assert.equal(readTourState(user).dashboard.status, 'in_progress');
});

test('دکمه‌های جابه‌جاکننده فقط در پایانِ تورِ داشبورد', () => {
  // 🐛 هر تورِ تک‌قدمیِ بخش‌ها «قدمِ آخر» حساب می‌شد و «اولین تمرینم رو شروع
  // کنم / فعلاً داشبورد رو ببینم» را نشان می‌داد — روی خودِ صفحه‌ی میدان هم.
  const provider = read('src/hugo/tour/HugoTourProvider.tsx')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.match(provider, /showRouteActions=\{isFinale && activeTour === 'dashboard'\}/);
  assert.match(provider, /finaleActions=\{showRouteActions \?/);
  assert.doesNotMatch(provider, /finaleActions=\{isFinale \?/);
});
