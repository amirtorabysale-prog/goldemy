import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  LEVELS, SECTIONS, SECTION_IDS, TAB_SECTION, PRESETS,
  allows, fullScopes, isSuperOnly, levelForMethod, normalizeScopes, sectionForPath,
} from '../server/services/adminScopes.js';

const adminSrc = readFileSync(new URL('../server/routes/admin.js', import.meta.url), 'utf8');
const marketingSrc = readFileSync(new URL('../server/routes/marketing.js', import.meta.url), 'utf8');
const panelSrc = readFileSync(new URL('../src/pages/AdminPanel.tsx', import.meta.url), 'utf8');

/** هر `router.get('/x'` در admin.js → { method, path } */
function routesOf(src) {
  return [...src.matchAll(/router\.(get|post|put|patch|delete)\('([^']+)'/g)]
    .map((m) => ({ method: m[1].toUpperCase(), path: m[2] }));
}

/**
 * ⚠️ مهم‌ترین تستِ این فایل.
 *
 * گاردِ دسترسی یک `router.use` است که از روی *مسیر* تصمیم می‌گیرد. یعنی مسیرِ
 * تازه‌ای که کسی در `admin.js` اضافه کند ولی در `ROUTE_SECTIONS` ثبت نکند،
 * fail closed می‌شود و برای هر ادمینِ غیرارشد ۴۰۳ می‌دهد — بدونِ اینکه معلوم
 * باشد چرا. این تست همان لحظه می‌شکند و می‌گوید کدام مسیر جا مانده.
 */
test('هر مسیرِ پنل ادمین به یک بخش نگاشت شده است', () => {
  const orphans = [];
  for (const { method, path } of routesOf(adminSrc)) {
    // پارامترها با یک مقدارِ نمونه جایگزین می‌شوند تا مسیر واقعی شبیه‌سازی شود.
    const concrete = path.replace(/:[A-Za-z]+/g, 'x1');
    if (isSuperOnly(method, concrete)) continue;
    if (sectionForPath(concrete) === null) orphans.push(`${method} ${path}`);
  }
  assert.deepEqual(orphans, [], `این مسیرها در ROUTE_SECTIONS ثبت نشده‌اند:\n  ${orphans.join('\n  ')}`);
});

test('گارد روی هر دو روترِ ادمین سوار است', () => {
  assert.match(adminSrc, /router\.use\(authMiddleware, requireAdmin, requireScope\(\)\)/);
  // ⚠️ روترِ بازاریابی زیرِ /api/admin/marketing سوار می‌شود و مسیرهایش از دیدِ
  // خودش با «/» شروع می‌شوند، پس بخشش نمی‌تواند از مسیر حدس زده شود.
  assert.match(marketingSrc, /requireScope\('marketing'\)/);
});

/**
 * ⚠️ اگر تبی در پنل باشد که بخشی نداشته باشد، آن تب برای هر ادمینِ غیرارشد
 * پنهان می‌ماند و هیچ‌کس نمی‌فهمد چرا. و اگر بخشی باشد که تبی ندارد، ارشد
 * دسترسی‌ای می‌دهد که به هیچ‌جا وصل نیست.
 */
test('بخش‌های سرور با تب‌های پنل یکی‌اند', () => {
  const start = panelSrc.indexOf('const TABS');
  const block = panelSrc.slice(start, panelSrc.indexOf('];', start));
  const tabIds = [...block.matchAll(/id: '([A-Za-z]+)'/g)].map((m) => m[1]);
  assert.ok(tabIds.length > 5, 'تب‌های پنل خوانده نشدند — ساختار TABS عوض شده؟');

  for (const tab of tabIds) {
    assert.ok(TAB_SECTION[tab], `تبِ «${tab}» در پنل هست ولی به هیچ بخشی وصل نیست`);
    assert.ok(SECTION_IDS.includes(TAB_SECTION[tab]), `تبِ «${tab}» به بخشِ ناشناخته وصل است`);
  }
  const covered = new Set(Object.values(TAB_SECTION).filter((s) => tabIds.some((t) => TAB_SECTION[t] === s)));
  for (const id of SECTION_IDS) {
    assert.ok(covered.has(id), `بخشِ «${id}» تعریف شده ولی هیچ تبی ندارد`);
  }
});

test('نبودِ دسترسی یعنی نبود، نه همه‌چیز', () => {
  assert.equal(allows({}, 'lessons', 'view'), false);
  assert.equal(allows(undefined, 'lessons', 'view'), false);
  // مسیرِ ثبت‌نشده هم بسته است
  assert.equal(allows(fullScopes(), null, 'view'), false);
});

test('سطح‌ها نردبانی‌اند', () => {
  assert.equal(allows({ lessons: 'view' }, 'lessons', 'view'), true);
  assert.equal(allows({ lessons: 'view' }, 'lessons', 'edit'), false);
  assert.equal(allows({ lessons: 'edit' }, 'lessons', 'view'), true);
  assert.equal(allows({ lessons: 'edit' }, 'lessons', 'edit'), true);
  // دسترسی به یک بخش، دری به بخشِ دیگر باز نمی‌کند
  assert.equal(allows({ lessons: 'edit' }, 'users', 'view'), false);
});

test('GET خواندن است و بقیه تغییر', () => {
  assert.equal(levelForMethod('GET'), 'view');
  for (const m of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.equal(levelForMethod(m), 'edit');
});

test('normalizeScopes ورودیِ خراب را تمیز می‌کند', () => {
  assert.deepEqual(normalizeScopes(null), {});
  assert.deepEqual(normalizeScopes('admin'), {});
  assert.deepEqual(normalizeScopes(['lessons']), {});
  assert.deepEqual(normalizeScopes({ ناشناخته: 'edit' }), {});
  assert.deepEqual(normalizeScopes({ lessons: 'خدا' }), {});
  // none ذخیره نمی‌شود؛ نبودنِ کلید خودش یعنی none
  assert.deepEqual(normalizeScopes({ lessons: 'none' }), {});
  // ⚠️ سطحِ بالاتر از سقفِ بخش، تا سقف پایین می‌آید — نه خطا، نه ارتقای بی‌جا
  assert.deepEqual(normalizeScopes({ health: 'edit' }), { health: 'view' });
  assert.deepEqual(normalizeScopes({ lessons: 'edit', users: 'view' }), { lessons: 'edit', users: 'view' });
});

test('ارشد همه‌ی بخش‌ها را در سقفِ خودشان دارد', () => {
  const full = fullScopes();
  for (const s of SECTIONS) {
    assert.equal(full[s.id], s.maxLevel);
    assert.equal(allows(full, s.id, s.maxLevel), true);
  }
});

/**
 * ⚠️ اگر ادمینِ محدود می‌توانست نقش عوض کند یا دسترسی بدهد، خودش را ارشد
 * می‌کرد و کلِ این سطح‌بندی نمایشی می‌شد. این سه مسیر باید *حتی با*
 * `users: 'edit'` هم بسته بمانند.
 */
test('تغییر نقش، دادنِ دسترسی و حذف کاربر فقط دستِ ارشد است', () => {
  assert.equal(isSuperOnly('POST', '/users/abc123/role'), true);
  assert.equal(isSuperOnly('POST', '/users/abc123/scopes'), true);
  assert.equal(isSuperOnly('DELETE', '/users/abc123'), true);
  assert.equal(isSuperOnly('GET', '/admins'), true);

  // ولی کارهای معمولِ همان بخش نه — وگرنه `users: 'edit'` بی‌معنی می‌شد
  assert.equal(isSuperOnly('GET', '/users'), false);
  assert.equal(isSuperOnly('GET', '/users/abc123'), false);
  assert.equal(isSuperOnly('POST', '/users/abc123/plan'), false);
  assert.equal(isSuperOnly('POST', '/users/abc123/reset'), false);
});

test('مسیرِ /me برای هر ادمینی باز است', () => {
  // بدونِ این، کسی با دسترسیِ محدود پنلِ خالی می‌بیند و نمی‌فهمد چرا.
  assert.equal(sectionForPath('/me'), 'open');
  assert.equal(allows({}, sectionForPath('/me'), 'view'), true);
});

test('پیش‌تنظیم‌ها معتبرند و هیچ‌کدام دسترسیِ ارشد نمی‌دهند', () => {
  for (const preset of PRESETS) {
    assert.ok(preset.id && preset.label && preset.description, `پیش‌تنظیم «${preset.id}» ناقص است`);
    // پیش‌تنظیم نباید چیزی بدهد که normalizeScopes پسش بزند
    assert.deepEqual(normalizeScopes(preset.scopes), preset.scopes, `پیش‌تنظیم «${preset.id}» مقدارِ نامعتبر دارد`);
  }
  const author = PRESETS.find((p) => p.id === 'author');
  assert.equal(allows(author.scopes, 'lessons', 'edit'), true, 'مدرس باید بتواند درس بسازد');
  assert.equal(allows(author.scopes, 'users', 'view'), false, 'مدرس نباید کاربران را ببیند');
  assert.equal(allows(author.scopes, 'marketing', 'view'), false, 'مدرس نباید بازاریابی را ببیند');
});

test('سطح‌های تعریف‌شده همان سه‌تای شناخته‌شده‌اند', () => {
  assert.deepEqual(LEVELS, ['none', 'view', 'edit']);
  for (const s of SECTIONS) assert.ok(LEVELS.includes(s.maxLevel));
});

/**
 * ── خودِ گارد، نه فقط توابعش ──
 *
 * ⚠️ تست کردنِ `allows` و `sectionForPath` به‌تنهایی کافی نیست: تصمیمِ واقعی
 * داخلِ `requireScope` گرفته می‌شود، و یک `return` جا افتاده در آن‌جا همه‌ی
 * تست‌های بالا را سبز نگه می‌دارد در حالی که در عمل هیچ دری قفل نیست.
 */
const { requireScope } = await import('../server/middleware/requireAdmin.js');

/** یک req/res ساختگی؛ نتیجه یا کدِ خطاست یا رشته‌ی 'next'. */
function run(admin, method, path) {
  let outcome = null;
  const req = { admin, method, path };
  const res = {
    status(code) { outcome = code; return this; },
    json() { return this; },
  };
  requireScope()(req, res, () => { outcome = 'next'; });
  return outcome;
}

const superAdmin = { bootstrap: true, scopes: fullScopes() };
const author = { bootstrap: false, scopes: { lessons: 'edit', overview: 'view' } };

test('گارد: ارشد از همه‌جا رد می‌شود', () => {
  assert.equal(run(superAdmin, 'GET', '/users'), 'next');
  assert.equal(run(superAdmin, 'DELETE', '/users/x1'), 'next');
  assert.equal(run(superAdmin, 'POST', '/lessons'), 'next');
});

test('گارد: مدرس درس می‌سازد ولی به کاربران نمی‌رسد', () => {
  assert.equal(run(author, 'GET', '/lessons/x1/questions/suggested'), 'next');
  assert.equal(run(author, 'POST', '/lessons'), 'next');
  assert.equal(run(author, 'DELETE', '/questions/x1'), 'next');
  assert.equal(run(author, 'GET', '/users'), 403);
  assert.equal(run(author, 'POST', '/users/x1/plan'), 403);
});

test('گارد: «دیدن» اجازه‌ی نوشتن نمی‌دهد', () => {
  const viewer = { bootstrap: false, scopes: { lessons: 'view' } };
  assert.equal(run(viewer, 'GET', '/lessons/x1/questions/suggested'), 'next');
  assert.equal(run(viewer, 'POST', '/lessons'), 403);
  assert.equal(run(viewer, 'DELETE', '/lessons/x1'), 403);
});

/** ⚠️ اگر این بشکند، ادمینِ محدود می‌تواند خودش را ارشد کند. */
test('گارد: کارهای فقط-ارشد حتی با users:edit هم بسته‌اند', () => {
  const userManager = { bootstrap: false, scopes: { users: 'edit' } };
  assert.equal(run(userManager, 'GET', '/users'), 'next');
  assert.equal(run(userManager, 'POST', '/users/x1/plan'), 'next');
  assert.equal(run(userManager, 'POST', '/users/x1/role'), 403);
  assert.equal(run(userManager, 'POST', '/users/x1/scopes'), 403);
  assert.equal(run(userManager, 'DELETE', '/users/x1'), 403);
  assert.equal(run(userManager, 'GET', '/admins'), 403);
});

test('گارد: مسیرِ ثبت‌نشده بسته است، نه باز', () => {
  // مسیرِ فردا که کسی یادش برود در ROUTE_SECTIONS ثبت کند
  assert.equal(run(author, 'GET', '/something-new'), 403);
  assert.equal(run({ bootstrap: false, scopes: fullScopes() }, 'POST', '/something-new'), 403);
});

test('گارد: بدونِ req.admin هیچ‌چیز رد نمی‌شود', () => {
  assert.equal(run(undefined, 'GET', '/overview'), 404);
});

test('گارد: روترِ بازاریابی بخشِ ثابت می‌گیرد', () => {
  const marketer = { bootstrap: false, scopes: { marketing: 'edit' } };
  const other = { bootstrap: false, scopes: { lessons: 'edit' } };
  const call = (admin) => {
    let outcome = null;
    requireScope('marketing')({ admin, method: 'POST', path: '/plan' },
      { status(c) { outcome = c; return this; }, json() { return this; } },
      () => { outcome = 'next'; });
    return outcome;
  };
  // ⚠️ مسیرش از دیدِ آن روتر «/plan» است و هیچ الگویی نمی‌خورد؛ اگر بخش ثابت
  // داده نمی‌شد، مرکز بازاریابی برای همه بسته می‌شد.
  assert.equal(call(marketer), 'next');
  assert.equal(call(other), 403);
});

/**
 * ⚠️ این تست از یک شکستِ واقعیِ CI جلوگیری می‌کند که یک بار پیش آمد.
 *
 * `tests/educationJourney.e2e.mjs` یک ادمینِ ساختگی با شماره‌ی تصادفی می‌سازد.
 * آن شماره هیچ‌وقت در `ADMIN_PHONES` نیست، پس از وقتی دسترسی بخش‌به‌بخش شد،
 * `role: 'admin'` به‌تنهایی هیچ دری باز نمی‌کند و درخواستِ ادمینیِ آن تست ۴۰۳
 * می‌گیرد — با پیامی که هیچ ربطی به موضوعِ آن تست ندارد.
 */
test('ادمینِ ساختگیِ تستِ E2E دسترسی می‌گیرد، نه فقط نقش', () => {
  const e2e = readFileSync(new URL('../tests/educationJourney.e2e.mjs', import.meta.url), 'utf8');
  assert.match(e2e, /role: 'admin'/, 'ساختارِ تستِ E2E عوض شده — این نگهبان را به‌روز کن');
  assert.match(
    e2e, /adminScopes:\s*fullScopes\(\)/,
    'ادمینِ E2E باید adminScopes بگیرد وگرنه همه‌ی مسیرهای ادمین برایش ۴۰۳ می‌شوند',
  );
});
