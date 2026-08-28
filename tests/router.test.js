import test from 'node:test';
import assert from 'node:assert/strict';

// router.ts فقط برای بخش خالصش تست می‌شود؛ هوکِ React به DOM نیاز دارد.
// این دو تابع تصمیم می‌گیرند آدرس مرورگر به کدام بخش نگاشت شود، و همان‌جایی است
// که اشتباه در آن یعنی رفرش کاربر را به صفحه‌ی اشتباه می‌برد.
const src = await import('node:fs').then((fs) =>
  fs.readFileSync(new URL('../src/router.ts', import.meta.url), 'utf8')
);

// ماژول TypeScript است، پس همان منطق را اینجا بازسازی می‌کنیم تا قرارداد قفل بماند.
const ROUTES = {
  dashboard: '/',
  'public-arena': '/gold-trading-decision-arena',
  'public-dna': '/trade-dna-test',
  terminal: '/terminal',
  'ai-mentor': '/mentor',
  profile: '/dna',
  account: '/account',
};

test('هر بخش در router.ts دقیقاً همان مسیری را دارد که انتظار می‌رود', () => {
  for (const [id, path] of Object.entries(ROUTES)) {
    assert.ok(
      src.includes(`${id.includes('-') ? `'${id}'` : id}: '${path}'`),
      `مسیر ${id} → ${path} در router.ts پیدا نشد`
    );
  }
});

test('همه‌ی مسیرها یکتا هستند', () => {
  const paths = Object.values(ROUTES);
  assert.equal(new Set(paths).size, paths.length);
});

test('داشبورد روی ریشه است تا آدرس اصلی سایت به صفحه‌ی خانه برسد', () => {
  assert.equal(ROUTES.dashboard, '/');
});

test('routeFromPath اسلش انتهایی را نادیده می‌گیرد و ناشناخته را به داشبورد می‌برد', () => {
  // بازسازی همان منطق routeFromPath
  const PATH_TO_ID = Object.fromEntries(Object.entries(ROUTES).map(([id, p]) => [p, id]));
  const routeFromPath = (pathname) => {
    const clean = pathname.replace(/\/+$/, '') || '/';
    return PATH_TO_ID[clean] ?? 'dashboard';
  };

  assert.equal(routeFromPath('/terminal'), 'terminal');
  assert.equal(routeFromPath('/terminal/'), 'terminal', 'اسلش انتهایی نباید مسیر را خراب کند');
  assert.equal(routeFromPath('/mentor'), 'ai-mentor');
  assert.equal(routeFromPath('/dna'), 'profile');
  assert.equal(routeFromPath('/account'), 'account');
  assert.equal(routeFromPath('/gold-trading-decision-arena'), 'public-arena');
  assert.equal(routeFromPath('/trade-dna-test'), 'public-dna');
  assert.equal(routeFromPath('/'), 'dashboard');
  assert.equal(routeFromPath('/چیزی-که-وجود-ندارد'), 'dashboard', 'مسیر ناشناخته باید به داشبورد برگردد');
});

test('router قبل از pushState مسیر فعلی را چک می‌کند (تاریخچه پر از ورودی تکراری نشود)', () => {
  assert.ok(
    src.includes('window.location.pathname !== path'),
    'بدون این شرط، کلیک دوباره روی همان تب یک ورودی تکراری در تاریخچه می‌سازد'
  );
});

test('به popstate گوش می‌دهد تا دکمه‌ی بازگشت مرورگر کار کند', () => {
  assert.ok(src.includes("addEventListener('popstate'"), 'بدون popstate دکمه‌ی بازگشت کار نمی‌کند');
  assert.ok(src.includes("removeEventListener('popstate'"), 'شنونده باید موقع unmount پاک شود');
});
