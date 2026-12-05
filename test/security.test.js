'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  validateHttpsUrl,
  validateListingPayload,
  RateLimiter
} = require('../src/security');

test('hashPassword and verifyPassword validate matching and non-matching secrets', () => {
  const hash = hashPassword('Sup3rS3cret!Pass');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('Sup3rS3cret!Pass', hash), true);
  assert.equal(verifyPassword('WrongPassword!', hash), false);
});

test('signSessionToken and verifySessionToken detect tampering and expiration', () => {
  const secret = 'test-secret-with-more-than-32-characters-12345';
  const token = signSessionToken({ username: 'admin', role: 'admin' }, secret, 60_000);
  const decoded = verifySessionToken(token, secret);
  assert.equal(decoded.sub, 'admin');
  assert.equal(decoded.role, 'admin');

  const tampered = token.slice(0, -2) + 'xx';
  assert.equal(verifySessionToken(tampered, secret), null);

  const expired = signSessionToken({ username: 'admin', role: 'admin' }, secret, -1000);
  assert.equal(verifySessionToken(expired, secret), null);
});

test('validateHttpsUrl rejects non-HTTPS and malformed URLs', () => {
  assert.equal(validateHttpsUrl('javascript:alert(1)').ok, false);
  assert.equal(validateHttpsUrl('http://chat.whatsapp.com/abc').ok, false);
  assert.equal(validateHttpsUrl('https://localhost').ok, false);
  const valid = validateHttpsUrl('https://chat.whatsapp.com/Kq8mP2xR9vL1');
  assert.equal(valid.ok, true);
});

test('validateListingPayload enforces required fields and ignores admin flags for public submissions', () => {
  const pub = validateListingPayload(
    {
      title: 'Test Tech Group',
      url: 'https://t.me/testtechgroup',
      platform: 'Telegram',
      type: 'Channel',
      category: 'Tech & Dev',
      country: 'Global',
      language: 'English',
      description: 'Daily updates on open source software engineering.',
      status: 'active',
      verified: true
    },
    { isAdmin: false }
  );
  assert.equal(pub.ok, true);
  assert.equal(pub.data.status, 'pending');
  assert.equal(pub.data.verified, 0);

  const bad = validateListingPayload({ title: 'ab', url: 'bad' }, { isAdmin: true });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 2);
});

test('RateLimiter blocks requests past maxRequests within window', () => {
  const limiter = new RateLimiter({ windowMs: 60_000, maxRequests: 2 });
  assert.equal(limiter.check('ip1').allowed, true);
  assert.equal(limiter.check('ip1').allowed, true);
  const third = limiter.check('ip1');
  assert.equal(third.allowed, false);
  assert.ok(third.retryAfterSeconds >= 1);
});
