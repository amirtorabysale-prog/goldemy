import test from 'node:test';
import assert from 'node:assert/strict';

import { hugoReaction, reactionForClosedTrade, HUGO_EVENTS } from '../src/hugo/reactions.ts';
import { MOODS } from '../src/hugo/moods.ts';

test('هر رویداد یک واکنش کامل دارد: جمله، حالتِ شناخته‌شده و زمان ماندن', () => {
  for (const event of HUGO_EVENTS) {
    const r = hugoReaction(event, 0);
    assert.ok(r.line.length > 0, `رویداد ${event} جمله ندارد`);
    assert.ok(MOODS[r.mood], `رویداد ${event} حالتِ ناشناخته دارد: ${r.mood}`);
    assert.ok(r.ttl > 0, `رویداد ${event} زمان ماندن ندارد`);
    assert.ok(r.priority > 0, `رویداد ${event} اولویت ندارد`);
  }
});

test('با seed یکسان، خروجی قطعی است — تست‌ها به تصادف وابسته نمی‌شوند', () => {
  assert.equal(hugoReaction('trade_loss', 3).line, hugoReaction('trade_loss', 3).line);
});

test('seed خارج از بازه هم به یک جمله‌ی معتبر می‌رسد', () => {
  for (const seed of [0, 1, 7, 99, -4]) {
    assert.ok(hugoReaction('trade_no_stop', seed).line.length > 0);
  }
});

test('رویدادهای پرخطر، اولویت بالاتری از حرف‌های تعارفی دارند', () => {
  // یک «حد ضرر نگذاشتی» نباید با یک «هنوز این‌جایی؟» از صفحه پاک شود.
  assert.ok(hugoReaction('trade_no_stop', 0).priority > hugoReaction('idle_nudge', 0).priority);
  assert.ok(hugoReaction('liquidation', 0).priority > hugoReaction('trade_profit', 0).priority);
  assert.ok(hugoReaction('revenge_trade', 0).priority > hugoReaction('trade_opened', 0).priority);
});

test('واکنش به رویداد ناشناخته چیزی نمایش نمی‌دهد و چیزی هم نمی‌شکند', () => {
  const r = hugoReaction('does_not_exist' as any, 0);
  assert.equal(r.line, '');
  assert.equal(r.ttl, 0);
});

test('سود، ضرر و کال مارجین سه واکنش متفاوت می‌گیرند', () => {
  assert.equal(reactionForClosedTrade({ pnl: 120_000, equity: 10_000_000 }), 'trade_profit');
  assert.equal(reactionForClosedTrade({ pnl: -120_000, equity: 10_000_000 }), 'trade_loss');
  assert.equal(reactionForClosedTrade({ pnl: -900_000, equity: 10_000_000, liquidated: true }), 'liquidation');
});

test('«ضرر بزرگ» نسبت به دارایی سنجیده می‌شود، نه با عدد مطلق', () => {
  // همان یک میلیون تومان: برای حساب کوچک فاجعه است، برای حساب بزرگ یک خراش.
  assert.equal(reactionForClosedTrade({ pnl: -1_000_000, equity: 10_000_000 }), 'trade_big_loss');
  assert.equal(reactionForClosedTrade({ pnl: -1_000_000, equity: 500_000_000 }), 'trade_loss');
});

test('معامله‌ی انتقامی حتی وقتی سود داده هم علامت‌گذاری می‌شود', () => {
  assert.equal(reactionForClosedTrade({ pnl: 50_000, equity: 10_000_000, isRevenge: true }), 'revenge_trade');
});

test('دارایی صفر یا نامعتبر باعث تقسیم بر صفر نمی‌شود', () => {
  assert.equal(reactionForClosedTrade({ pnl: -50_000, equity: 0 }), 'trade_loss');
  assert.equal(reactionForClosedTrade({ pnl: -50_000, equity: -10 }), 'trade_loss');
});

// ══════════════════════════════════════════════
// بازنویسیِ خط از «مدیریت محتوا و ظاهر» (HugoProvider آن را از سرور می‌خواند)
// ══════════════════════════════════════════════

test('override.lines معتبر جایگزین جمله‌های پیش‌فرض می‌شود', () => {
  const r = hugoReaction('level_up', 0, { lines: ['یک سلامِ تازه از ادمین'] });
  assert.equal(r.line, 'یک سلامِ تازه از ادمین');
  // فیلدهای دست‌نخورده (مود، اولویت، ttl) از جدولِ اصلی می‌آیند.
  assert.equal(r.mood, hugoReaction('level_up', 0).mood);
  assert.equal(r.ttl, hugoReaction('level_up', 0).ttl);
});

test('override.lines خالی یا نامعتبر نادیده گرفته می‌شود و پیش‌فرض جایش را می‌گیرد', () => {
  assert.equal(hugoReaction('level_up', 0, { lines: [] }).line, hugoReaction('level_up', 0).line);
  assert.equal(hugoReaction('level_up', 0, undefined).line, hugoReaction('level_up', 0).line);
});

test('override می‌تواند مود، اولویت و مدتِ نمایش را هم عوض کند', () => {
  const r = hugoReaction('idle_nudge', 0, { mood: 'sad', priority: 10, ttl: 500 });
  assert.equal(r.mood, 'sad');
  assert.equal(r.priority, 10);
  assert.equal(r.ttl, 500);
  // جمله همچنان از جدولِ اصلی می‌آید چون override.lines نیامده.
  assert.equal(r.line, hugoReaction('idle_nudge', 0).line);
});

test('override.action می‌تواند دکمه را عوض کند یا کاملاً حذفش کند', () => {
  const withAction = hugoReaction('trade_no_stop', 0, { action: { label: 'برو ببین', route: 'academy' } });
  assert.deepEqual(withAction.action, { label: 'برو ببین', route: 'academy' });

  const noAction = hugoReaction('trade_no_stop', 0, { action: null });
  assert.equal(noAction.action, undefined);

  // بدونِ کلیدِ action در override، دکمه‌ی پیش‌فرضِ جدول دست‌نخورده می‌ماند.
  assert.deepEqual(hugoReaction('trade_no_stop', 0, {}).action, hugoReaction('trade_no_stop', 0).action);
});
