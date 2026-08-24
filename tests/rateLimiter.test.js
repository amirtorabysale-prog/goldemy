import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-rate-limit-keys';
const { identityKey, ipKey } = await import('../server/middleware/rateLimiter.js');

/**
 * کلیدِ سقفِ نرخ، مرزِ باریکی است: اگر بیش‌ازحد باز باشد محافظت از بین می‌رود،
 * اگر بیش‌ازحد بسته باشد کاربرانِ بی‌گناهِ پشتِ یک NAT همدیگر را بیرون می‌اندازند.
 */

const req = (over = {}) => ({ headers: {}, ip: '1.2.3.4', ...over });
const tokenFor = (payload) => jwt.sign(payload, process.env.JWT_SECRET);

test('کاربرِ واردشده سطلِ مخصوصِ خودش را دارد، نه سطلِ آی‌پی', () => {
  const key = identityKey(req({ headers: { authorization: `Bearer ${tokenFor({ userId: 'u1' })}` } }));
  assert.equal(key, 'user:u1');
});

test('دو کاربرِ مختلف پشتِ یک آی‌پی، سقفِ مشترک ندارند', () => {
  // این همان چیزی است که کاربرانِ موبایلِ ایران را پشتِ NAT اپراتور قربانی می‌کرد.
  const a = identityKey(req({ headers: { authorization: `Bearer ${tokenFor({ userId: 'a' })}` } }));
  const b = identityKey(req({ headers: { authorization: `Bearer ${tokenFor({ userId: 'b' })}` } }));
  assert.notEqual(a, b);
});

test('توکنِ جعلی سقف را دور نمی‌زند و به آی‌پی برمی‌گردد', () => {
  const forged = jwt.sign({ userId: 'attacker' }, 'wrong-secret');
  assert.equal(identityKey(req({ headers: { authorization: `Bearer ${forged}` } })), '1.2.3.4');
  assert.equal(identityKey(req({ headers: { authorization: 'Bearer not-a-token' } })), '1.2.3.4');
  assert.equal(identityKey(req()), '1.2.3.4');
});

test('آدرس IPv6 تا مرزِ /64 کوتاه می‌شود', () => {
  // بدون این، یک نفر با عوض کردنِ آدرس در هر درخواست سقف را بی‌اثر می‌کند:
  // به هر مشترک یک بلوکِ /64 (میلیاردها آدرس) داده می‌شود.
  const first = ipKey(req({ ip: '2001:db8:85a3:1111:0:0:0:1' }));
  const second = ipKey(req({ ip: '2001:db8:85a3:1111:ffff:ffff:ffff:ffff' }));
  assert.equal(first, second);
  assert.notEqual(first, ipKey(req({ ip: '2001:db8:85a3:2222:0:0:0:1' })));
});

test('آدرس IPv4ِ پوشیده در IPv6 همان IPv4 حساب می‌شود', () => {
  assert.equal(ipKey(req({ ip: '::ffff:5.6.7.8' })), '5.6.7.8');
});
