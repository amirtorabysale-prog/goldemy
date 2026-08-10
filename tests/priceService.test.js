import test from 'node:test';
import assert from 'node:assert/strict';

import { median, reconcileStep, isInBounds, clamp } from '../server/services/priceService.js';

const USD_BOUNDS = { min: 20_000, max: 5_000_000 };

test('median: میانه‌ی تعداد فرد و زوج درست است', () => {
  assert.equal(median([1, 2, 3]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(median([5]), 5);
});

test('isInBounds و clamp پایه', () => {
  assert.equal(isInBounds(100, { min: 0, max: 200 }), true);
  assert.equal(isInBounds(-1, { min: 0, max: 200 }), false);
  assert.equal(isInBounds(NaN, { min: 0, max: 200 }), false);
  assert.equal(clamp(500, 0, 100), 100);
  assert.equal(clamp(-5, 0, 100), 0);
});

// ══════════════════════════════════════════════
// رگرسیون اصلی: یک گزارش‌دهنده‌ی تنها دیگر نمی‌تواند سریع قیمت را جابه‌جا کند
// ══════════════════════════════════════════════

test('با یک گزارش‌دهنده‌ی تنها، گام هر تیک ده برابر کندتر از دو گزارش‌دهنده است', () => {
  const current = 185_000;
  const target = 500_000; // گزارش‌دهنده‌ی مخرب یک عدد دور از واقعیت می‌فرستد

  const lone = reconcileStep({ current, samples: [target], bounds: USD_BOUNDS, anchor: null, anchorIsFresh: false });
  const paired = reconcileStep({ current, samples: [target, target], bounds: USD_BOUNDS, anchor: null, anchorIsFresh: false });

  const loneStep = lone - current;
  const pairedStep = paired - current;

  assert.ok(loneStep > 0 && pairedStep > 0, 'هر دو باید به سمت هدف حرکت کنند');
  assert.ok(
    Math.abs(pairedStep / loneStep - 10) < 0.01,
    `انتظار گام ده‌برابری با دو گزارش‌دهنده، نسبت واقعی: ${pairedStep / loneStep}`
  );
});

test('رگرسیون — با یک گزارش‌دهنده‌ی تنها، ۵ دقیقه (۳۰۰ تیک) دیگر کافی نیست تا قیمت ۴٫۵ برابر شود', () => {
  let value = 185_000;
  const forgedTarget = 5_000_000; // بیشترین عددی که یک گزارش‌دهنده‌ی مخرب می‌تواند ادعا کند

  for (let tick = 0; tick < 300; tick++) {
    value = reconcileStep({ current: value, samples: [forgedTarget], bounds: USD_BOUNDS, anchor: null, anchorIsFresh: false });
  }

  const ratio = value / 185_000;
  assert.ok(ratio < 1.2, `انتظار رشد کمتر از ۲۰٪ در ۵ دقیقه با یک گزارش‌دهنده، رشد واقعی: ${((ratio - 1) * 100).toFixed(1)}%`);
});

test('با دو گزارش‌دهنده‌ی هم‌رأی، همگرایی در چند دقیقه به‌طور معقول اتفاق می‌افتد', () => {
  let value = 185_000;
  const realTarget = 90_000;

  for (let tick = 0; tick < 300; tick++) {
    value = reconcileStep({ current: value, samples: [realTarget, realTarget], bounds: USD_BOUNDS, anchor: null, anchorIsFresh: false });
  }

  assert.ok(Math.abs(value - realTarget) / realTarget < 0.1, `انتظار همگرایی نزدیک ۹۰٬۰۰۰، رسید به: ${value}`);
});

// ══════════════════════════════════════════════
// لنگر (وقتی سرور حداقل یک‌بار به upstream رسیده)
// ══════════════════════════════════════════════

test('لنگر تازه، حتی با دو گزارش‌دهنده، اجازه‌ی پرش بیش از ۵٪ نمی‌دهد', () => {
  const current = 100_000;
  const anchor = 100_000;
  const forgedTarget = 200_000; // ۱۰۰٪ بالاتر از لنگر

  const next = reconcileStep({ current, samples: [forgedTarget, forgedTarget], bounds: USD_BOUNDS, anchor, anchorIsFresh: true });

  // هدف باید ابتدا به ۱۰۵٬۰۰۰ (سقف مجاز نسبت به لنگر) کلمپ شود، سپس گام معمول رویش اعمال شود
  assert.ok(next <= 100_500 * 1.01, `انتظار محدودشدن توسط لنگر، دریافت شد: ${next}`);
});

test('نبود لنگر (هرگز تنظیم نشده) قید انحراف را غیرفعال می‌کند، نه اینکه خطا بدهد', () => {
  const next = reconcileStep({ current: 185_000, samples: [190_000, 190_000], bounds: USD_BOUNDS, anchor: null, anchorIsFresh: false });
  assert.ok(Number.isFinite(next));
});

test('لنگر منقضی‌شده نادیده گرفته می‌شود — تفاوت در طول چند تیک آشکار می‌شود، نه یک تیک', () => {
  // با یک تیک تنها فرقی نمی‌کند، چون سقف گام هر تیک (۰٫۵٪) خودش از سقف انحراف
  // لنگر (۵٪) تنگ‌تر است. تفاوت واقعی وقتی است که چند تیک پشت سر هم اجرا شود:
  // نسخه‌ی دارای لنگر باید در ۵٪ بالاتر از لنگر متوقف (اشباع) شود، نسخه‌ی بدون
  // لنگر باید همچنان به سمت هدف دور حرکت کند.
  const runTicks = (anchorIsFresh) => {
    let value = 100_000;
    for (let i = 0; i < 500; i++) {
      value = reconcileStep({ current: value, samples: [500_000, 500_000], bounds: USD_BOUNDS, anchor: 100_000, anchorIsFresh });
    }
    return value;
  };

  const withFreshAnchor = runTicks(true);
  const withExpiredAnchor = runTicks(false);

  assert.ok(Math.abs(withFreshAnchor - 105_000) < 1, `انتظار اشباع در ۱۰۵٬۰۰۰ (۵٪ بالاتر از لنگر)، رسید به: ${withFreshAnchor}`);
  assert.ok(withExpiredAnchor > withFreshAnchor, 'بدون قید لنگر باید فراتر از سقف مجاز لنگر برود');
});

// ══════════════════════════════════════════════
// کران مطلق
// ══════════════════════════════════════════════

test('نتیجه هرگز از کران مطلق فراتر نمی‌رود، حتی با گام‌های بسیار زیاد', () => {
  const next = reconcileStep({
    current: USD_BOUNDS.max - 100, samples: [USD_BOUNDS.max * 10, USD_BOUNDS.max * 10],
    bounds: USD_BOUNDS, anchor: null, anchorIsFresh: false,
  });
  assert.ok(next <= USD_BOUNDS.max);
});

// ══════════════════════════════════════════════
// رگرسیون: صعودِ ساختگی از قیمت seed تا قیمت واقعی
//
// وقتی سرور بالا می‌آید و به منبع اصلی نمی‌رسد، به اجماع کلاینت‌ها می‌افتد. اگر از
// عددِ موقتِ seed گام‌به‌گام به سمت قیمت واقعی برود، آن مسیر روی چارت به‌شکل یک
// حرکت واقعیِ چند درصدی ثبت می‌شود — در حالی که هرگز در بازار رخ نداده.
// ══════════════════════════════════════════════

test('از مقدار seed با دو گزارش‌دهنده، یک‌باره به قیمت واقعی می‌پرد (نه گام‌به‌گام)', () => {
  const seed = 4121;
  const real = 4345.32;
  const next = reconcileStep({
    current: seed, samples: [real, real], bounds: { min: 500, max: 20000 },
    anchor: null, anchorIsFresh: false, isSeed: true,
  });
  assert.equal(next, real, 'باید مستقیم به اجماع برسد تا صعود ساختگی روی چارت ثبت نشود');
});

test('با یک گزارش‌دهنده‌ی تنها، حتی از seed هم گام محدود می‌ماند', () => {
  const seed = 4121;
  const next = reconcileStep({
    current: seed, samples: [19000], bounds: { min: 500, max: 20000 },
    anchor: null, anchorIsFresh: false, isSeed: true,
  });
  assert.ok(next < seed * 1.01, `یک گزارش‌دهنده نباید بتواند قیمت را یک‌باره جابه‌جا کند (شد ${next})`);
});

test('پرش اولیه هم از کران مطلق عبور نمی‌کند', () => {
  const next = reconcileStep({
    current: 4121, samples: [999999, 999999], bounds: { min: 500, max: 20000 },
    anchor: null, anchorIsFresh: false, isSeed: true,
  });
  assert.equal(next, 20000);
});

test('وقتی مقدار جاری دیگر seed نیست، گام محدود دوباره اعمال می‌شود', () => {
  const current = 4300;
  const next = reconcileStep({
    current, samples: [8000, 8000], bounds: { min: 500, max: 20000 },
    anchor: null, anchorIsFresh: false, isSeed: false,
  });
  assert.ok(next < current * 1.01, `بعد از خروج از seed باید گام محدود بماند (شد ${next})`);
});
