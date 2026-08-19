import test from 'node:test';
import assert from 'node:assert/strict';

import { escapeTelegramHtml, buildTelegramMessage } from '../server/services/marketing/telegramFormat.js';

test('escapeTelegramHtml: کاراکترهای HTML خطرناک escape می‌شوند', () => {
  assert.equal(escapeTelegramHtml('<script>&"test"</script>'), '&lt;script&gt;&amp;"test"&lt;/script&gt;');
});

test('buildTelegramMessage: عنوان و متن و CTA را ترکیب می‌کند', () => {
  const msg = buildTelegramMessage({ title: 'نکته‌ی روز', body: 'متنِ اصلی', cta: 'بیشتر بدان', ctaUrl: 'https://goldemy.org/x' });
  assert.ok(msg.includes('<b>نکته‌ی روز</b>'));
  assert.ok(msg.includes('متنِ اصلی'));
  assert.ok(msg.includes('<a href="https://goldemy.org/x">بیشتر بدان</a>'));
});

test('buildTelegramMessage: بدونِ ctaUrl فقط متنِ CTA (بدونِ تگ لینک) درج می‌شود', () => {
  const msg = buildTelegramMessage({ body: 'متن', cta: 'بیشتر بدان' });
  assert.ok(msg.includes('بیشتر بدان'));
  assert.ok(!msg.includes('<a href'));
});

test('buildTelegramMessage: تگِ خطرناکِ داخلِ body escape می‌شود، نه اجرا', () => {
  const msg = buildTelegramMessage({ body: '<b>hack</b>' });
  assert.ok(msg.includes('&lt;b&gt;hack&lt;/b&gt;'));
});
