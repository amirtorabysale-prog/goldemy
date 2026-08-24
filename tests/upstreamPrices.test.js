import test from 'node:test';
import assert from 'node:assert/strict';

import { fetchUsdFromNavasan, fetchUsdIrt, getUsdSourceReport } from '../server/services/upstreamPrices.js';

/** پاسخ Response جعلی برای جایگزینی fetch سراسری در هر تست. */
const fakeResponse = (body, ok = true, status = 200) => ({
  ok,
  status,
  json: async () => body,
});

/** fetch سراسری را برای طول یک تست جایگزین می‌کند و در پایان برمی‌گرداند. */
async function withFetch(handler, run) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  try {
    await run();
  } finally {
    globalThis.fetch = original;
  }
}

// ══════════════════════════════════════════════
// fetchUsdFromNavasan
// ══════════════════════════════════════════════

test('بدون کلید API، حتی یک تلاش برای fetch هم انجام نمی‌شود', async () => {
  let called = false;
  await withFetch(
    async () => { called = true; return fakeResponse({}); },
    async () => {
      const result = await fetchUsdFromNavasan('');
      assert.equal(result, null);
      assert.equal(called, false, 'fetch نباید صدا زده شود');
    }
  );
});

test('usd_sell.value با موفقیت parse می‌شود', async () => {
  await withFetch(
    async (url) => {
      assert.ok(String(url).includes('api_key=test_key'), 'کلید باید در URL باشد');
      return fakeResponse({ usd_sell: { value: '186000' }, usd_buy: { value: '185900' } });
    },
    async () => {
      const result = await fetchUsdFromNavasan('test_key');
      assert.equal(result, 186000);
    }
  );
});

test('اگر usd_sell نبود، از usd_buy استفاده می‌شود', async () => {
  await withFetch(
    async () => fakeResponse({ usd_buy: { value: '185900' } }),
    async () => {
      const result = await fetchUsdFromNavasan('test_key');
      assert.equal(result, 185900);
    }
  );
});

test('پاسخ غیر ۲۰۰ باعث null می‌شود، نه throw', async () => {
  await withFetch(
    async () => fakeResponse({ error: 'invalid key' }, false, 401),
    async () => {
      const result = await fetchUsdFromNavasan('bad_key');
      assert.equal(result, null);
    }
  );
});

test('خطای شبکه باعث null می‌شود، نه throw', async () => {
  await withFetch(
    async () => { throw new Error('network down'); },
    async () => {
      const result = await fetchUsdFromNavasan('test_key');
      assert.equal(result, null);
    }
  );
});

test('مقدار غیرعددی یا صفر رد می‌شود', async () => {
  await withFetch(
    async () => fakeResponse({ usd_sell: { value: 'not-a-number' } }),
    async () => assert.equal(await fetchUsdFromNavasan('k'), null)
  );
  await withFetch(
    async () => fakeResponse({ usd_sell: { value: '0' } }),
    async () => assert.equal(await fetchUsdFromNavasan('k'), null)
  );
});

// ══════════════════════════════════════════════
// fetchUsdIrt — ترتیب تلاش‌ها
// ══════════════════════════════════════════════

test('اگر صرافی ایرانی جواب داد، اصلاً سراغ نواسان نمی‌رود', async () => {
  let navasanCalled = false;
  await withFetch(
    async (url) => {
      if (String(url).includes('nobitex')) {
        return fakeResponse({ status: 'ok', asks: [['1860000']] }); // ریال
      }
      navasanCalled = true;
      return fakeResponse({ usd_sell: { value: '999999' } });
    },
    async () => {
      const result = await fetchUsdIrt('test_key');
      assert.equal(result, 186000); // ریال → تومان
      assert.equal(navasanCalled, false, 'نواسان نباید صدا زده شود وقتی نوبیتکس جواب داده');
    }
  );
});

test('اگر همه‌ی صرافی‌های ایرانی شکست بخورند، نواسان امتحان می‌شود', async () => {
  await withFetch(
    async (url) => {
      if (!String(url).includes('navasan')) {
        throw new Error('unreachable from outside Iran');
      }
      return fakeResponse({ usd_sell: { value: '186000' } });
    },
    async () => {
      const result = await fetchUsdIrt('test_key');
      assert.equal(result, 186000);
    }
  );
});

test('اگر هیچ منبعی جواب نداد (حتی نواسان)، در نهایت null برمی‌گردد', async () => {
  await withFetch(
    async () => { throw new Error('all sources down'); },
    async () => {
      const result = await fetchUsdIrt('test_key');
      assert.equal(result, null);
    }
  );
});

// ══════════════════════════════════════════════
// منابعِ رایگانی که از خارج ایران هم جواب می‌دهند
// ⚠️ اضافه شدنشان یک باگ واقعی را بست: سرورِ خارج از ایران به نوبیتکس نمی‌رسید،
// تبدیل ۴۰۴ می‌داد و نواسان هم جواب نمی‌داد، پس نرخ دلار روزها روی مقدارِ موقتِ
// نوشته‌شده در کد (۱۸۵٬۰۰۰) می‌ماند.
// ══════════════════════════════════════════════

test('اگر نوبیتکس نرسید، والکس قبل از نواسان امتحان می‌شود', async () => {
  let navasanCalled = false;
  await withFetch(
    async (url) => {
      const u = String(url);
      if (u.includes('nobitex')) throw new Error('unreachable from outside Iran');
      if (u.includes('wallex')) {
        return fakeResponse({ result: { symbols: { USDTTMN: { stats: { lastPrice: '201420.0000' } } } } });
      }
      navasanCalled = true;
      return fakeResponse({ usd_sell: { value: '999999' } });
    },
    async () => {
      assert.equal(await fetchUsdIrt('test_key'), 201420);
      assert.equal(navasanCalled, false, 'وقتی والکس جواب داده، سهمیه‌ی نواسان نباید خرج شود');
    }
  );
});

test('رکوردِ بیاتِ TGJU پذیرفته نمی‌شود', async () => {
  // کلیدهایی مثل usdt-irr سال‌هاست به‌روز نشده‌اند؛ بدون بررسیِ تازگی، یک عددِ
  // مربوط به ۲۰۲۰ به‌عنوان نرخِ امروز روی کل محصول می‌نشست.
  await withFetch(
    async (url) => {
      const u = String(url);
      if (u.includes('nobitex') || u.includes('wallex')) throw new Error('down');
      if (u.includes('tgju')) {
        return fakeResponse({ current: {
          'crypto-tether-irr': { p: '2,013,770', ts: '2020-11-11 17:00:00' },
          'price_dollar_rl': { p: '2,026,700', ts: new Date().toISOString().replace('T', ' ').slice(0, 19) },
        } });
      }
      return fakeResponse({});
    },
    async () => {
      assert.equal(await fetchUsdIrt(''), 202670, 'باید از رکوردِ تازه استفاده کند، نه بیات');
    }
  );
});

test('گزارشِ منابع می‌گوید هرکدام چه شدند', async () => {
  await withFetch(
    async (url) => {
      if (String(url).includes('nobitex')) throw new Error('ETIMEDOUT');
      return fakeResponse({ result: { symbols: { USDTTMN: { stats: { lastPrice: '201000' } } } } });
    },
    async () => {
      await fetchUsdIrt('');
      const report = getUsdSourceReport();
      assert.equal(report[0].source, 'nobitex');
      assert.equal(report[0].ok, false);
      assert.match(report[0].reason, /ETIMEDOUT/);
      assert.equal(report[1].source, 'wallex');
      assert.equal(report[1].ok, true);
      assert.equal(report[1].value, 201000);
      assert.equal(report.length, 2, 'بعد از اولین موفقیت، منبعِ دیگری امتحان نمی‌شود');
    }
  );
});
