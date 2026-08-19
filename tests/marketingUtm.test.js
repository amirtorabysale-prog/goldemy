import test from 'node:test';
import assert from 'node:assert/strict';

import { buildTrackedLink } from '../server/services/marketing/utm.js';

test('buildTrackedLink: پارامترهای UTM استاندارد را می‌سازد', () => {
  const url = buildTrackedLink('/pricing', { channelSlug: 'hugo', contentId: 'abc123' });
  const parsed = new URL(url);
  assert.equal(parsed.pathname, '/pricing');
  assert.equal(parsed.searchParams.get('utm_source'), 'telegram');
  assert.equal(parsed.searchParams.get('utm_medium'), 'social');
  assert.equal(parsed.searchParams.get('utm_campaign'), 'hugo');
  assert.equal(parsed.searchParams.get('utm_content'), 'abc123');
});

test('buildTrackedLink: campaign صریح بر channelSlug اولویت دارد', () => {
  const url = buildTrackedLink('/pricing', { channelSlug: 'hugo', campaign: 'ramadan-push' });
  assert.equal(new URL(url).searchParams.get('utm_campaign'), 'ramadan-push');
});

test('buildTrackedLink: مسیرِ بدونِ / خودکار اصلاح می‌شود', () => {
  const url = buildTrackedLink('pricing', {});
  assert.equal(new URL(url).pathname, '/pricing');
});
