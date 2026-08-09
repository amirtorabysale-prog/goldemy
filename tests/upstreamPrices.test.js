import test from 'node:test';
import assert from 'node:assert/strict';

import { fetchUsdFromNavasan, fetchUsdIrt } from '../server/services/upstreamPrices.js';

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
      if (String(url).includes('nobitex') || String(url).includes('tabdeal')) {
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
