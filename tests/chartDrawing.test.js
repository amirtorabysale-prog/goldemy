import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * هندسه‌ی تشخیصِ «کلیک روی کدام رسم» — بازسازی‌شده از src/chartDrawing.ts.
 * (فایل منبع TypeScript است و اجراکننده‌ی تست نود آن را مستقیم نمی‌خواند.)
 *
 * این منطق ظاهراً ساده است ولی اگر بشکند، کاربر یا نمی‌تواند خطی را انتخاب کند
 * یا با هر کلیک روی چارت یک خط تصادفی انتخاب می‌شود — هر دو به‌شدت آزاردهنده‌اند.
 */

const HIT_TOLERANCE = 7;

function distanceToSegment(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - a.x, py - a.y);
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

function lineAt(segments, x, y) {
  let best = null;
  for (const s of segments) {
    if (s.preview || !s.id) continue;
    const d = distanceToSegment(x, y, s.a, s.b);
    if (d <= HIT_TOLERANCE && (!best || d < best.d)) best = { id: s.id, d };
  }
  return best?.id ?? null;
}

const horizontal = { id: 'h', a: { x: 0, y: 100 }, b: { x: 200, y: 100 }, preview: false };

// ══════════════════════════════════════════════
// فاصله تا پاره‌خط
// ══════════════════════════════════════════════

test('نقطه‌ی روی خط فاصله‌ی صفر دارد', () => {
  assert.equal(distanceToSegment(100, 100, horizontal.a, horizontal.b), 0);
});

test('فاصله‌ی عمودی از خط درست حساب می‌شود', () => {
  assert.equal(distanceToSegment(100, 105, horizontal.a, horizontal.b), 5);
});

test('فراتر از دو سرِ خط، فاصله تا نزدیک‌ترین سر حساب می‌شود — نه تا امتدادِ خط', () => {
  // اگر پاره‌خط با خطِ بی‌نهایت اشتباه گرفته شود، این نقطه فاصله‌ی ۰ می‌گیرد
  // و کلیک در فضای دور از خط، خط را انتخاب می‌کند.
  assert.equal(distanceToSegment(260, 100, horizontal.a, horizontal.b), 60);
});

test('خطِ نقطه‌ای (دو سرِ یکسان) خطا نمی‌دهد', () => {
  const dot = { x: 50, y: 50 };
  assert.equal(distanceToSegment(53, 54, dot, dot), 5);
});

test('خط مورب هم درست سنجیده می‌شود', () => {
  // خط y=x از (0,0) تا (100,100)؛ نقطه‌ی (10,0) فاصله‌اش √50 است
  const d = distanceToSegment(10, 0, { x: 0, y: 0 }, { x: 100, y: 100 });
  assert.ok(Math.abs(d - Math.sqrt(50)) < 1e-9, `فاصله ${d}`);
});

// ══════════════════════════════════════════════
// انتخاب خط
// ══════════════════════════════════════════════

test('کلیک نزدیک خط، همان خط را انتخاب می‌کند', () => {
  assert.equal(lineAt([horizontal], 100, 104), 'h');
});

test('کلیک دورتر از آستانه هیچ خطی را انتخاب نمی‌کند', () => {
  assert.equal(lineAt([horizontal], 100, 120), null);
});

test('مرزِ آستانه شامل می‌شود، یک پیکسل آن‌طرف‌تر نه', () => {
  assert.equal(lineAt([horizontal], 100, 100 + HIT_TOLERANCE), 'h');
  assert.equal(lineAt([horizontal], 100, 100 + HIT_TOLERANCE + 1), null);
});

test('وقتی دو خط نزدیک‌اند، نزدیک‌ترین انتخاب می‌شود', () => {
  const far = { id: 'far', a: { x: 0, y: 106 }, b: { x: 200, y: 106 } };
  const near = { id: 'near', a: { x: 0, y: 101 }, b: { x: 200, y: 101 } };
  assert.equal(lineAt([far, near], 100, 100), 'near');
  // ترتیب نباید نتیجه را عوض کند
  assert.equal(lineAt([near, far], 100, 100), 'near');
});

test('خطِ پیش‌نمایش انتخاب نمی‌شود — هنوز رسم نشده که بخواهد حذف شود', () => {
  const preview = { id: null, a: { x: 0, y: 100 }, b: { x: 200, y: 100 }, preview: true };
  assert.equal(lineAt([preview], 100, 100), null);
});

test('بدون هیچ رسمی، انتخاب خالی است', () => {
  assert.equal(lineAt([], 100, 100), null);
});
