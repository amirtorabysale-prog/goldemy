import test from 'node:test';
import assert from 'node:assert/strict';

import { isRateLimited, canAutoPublish } from '../server/services/marketing/scheduler.js';

test('isRateLimited: رسیدن به سقفِ روزانه پست را متوقف می‌کند', () => {
  assert.equal(isRateLimited({ maxPostsPerDay: 3 }, 3), true);
  assert.equal(isRateLimited({ maxPostsPerDay: 3 }, 2), false);
  assert.equal(isRateLimited({}, 3), true); // پیش‌فرضِ ۳
});

test('canAutoPublish: نوعِ MARKET_NEWS هرگز خودکار منتشر نمی‌شود، حتی روی FULL_AUTO', () => {
  const channel = { autoPublishMode: 'FULL_AUTO' };
  const content = { type: 'MARKET_NEWS' };
  assert.equal(canAutoPublish(channel, content, 95), false);
});

test('canAutoPublish: کانالِ APPROVAL هیچ‌وقت خودکار منتشر نمی‌کند', () => {
  const channel = { autoPublishMode: 'APPROVAL' };
  const content = { type: 'HUGO_TIP' };
  assert.equal(canAutoPublish(channel, content, 95), false);
});

test('canAutoPublish: نوعِ خارج از فهرستِ کم‌ریسک حتی روی FULL_AUTO منتشر نمی‌شود', () => {
  const channel = { autoPublishMode: 'FULL_AUTO' };
  const content = { type: 'QUIZ' };
  assert.equal(canAutoPublish(channel, content, 95), false);
});

test('canAutoPublish: کیفیتِ زیرِ آستانه مانعِ Full-Auto می‌شود', () => {
  const channel = { autoPublishMode: 'FULL_AUTO' };
  const content = { type: 'HUGO_TIP' };
  assert.equal(canAutoPublish(channel, content, 50), false);
});

test('canAutoPublish: با همه‌ی شرایط برقرار، مجاز است', () => {
  const channel = { autoPublishMode: 'FULL_AUTO' };
  const content = { type: 'HUGO_TIP' };
  assert.equal(canAutoPublish(channel, content, 90), true);
});
