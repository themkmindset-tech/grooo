'use strict';

process.env.LOG_SILENT = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createApp } = require('../src/app');
const { validateHttpsUrl, validateFaqJson } = require('../src/security');

function startSecurityTestApp() {
  const app = createApp({
    rootDir: path.resolve(__dirname, '..'),
    nodeEnv: 'production',
    port: 0,
    host: '127.0.0.1',
    dbPath: ':memory:',
    sessionSecret: 'security-audit-secret-with-at-least-32-chars',
    sessionTtlMs: 3600_000,
    cookieSecure: true,
    trustProxy: false,
    corsOrigin: '',
    publicBaseUrl: 'https://joingrouplinks.in',
    adminUsername: '',
    adminPassword: '',
    maxBodyBytes: 64 * 1024,
    seedOnBoot: true
  });

  return new Promise((resolve) => {
    app.server.listen(0, '127.0.0.1', () => {
      const addr = app.server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        db: app.db,
        close: app.close
      });
    });
  });
}

test('validateHttpsUrl blocks private IPs, credentials, non-443 ports, and internal domains', () => {
  assert.equal(validateHttpsUrl('https://127.0.0.1/admin').ok, false);
  assert.equal(validateHttpsUrl('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(validateHttpsUrl('https://[::1]/test').ok, false);
  assert.equal(validateHttpsUrl('https://user:pass@chat.whatsapp.com/abc').ok, false);
  assert.equal(validateHttpsUrl('https://chat.whatsapp.com:8443/abc').ok, false);
  assert.equal(validateHttpsUrl('https://db.internal/abc').ok, false);
  assert.equal(validateHttpsUrl('https://chat.whatsapp.com/Kq8mP2xR9vL1').ok, true);
});

test('validateFaqJson rejects invalid JSON and sanitizes items', () => {
  assert.equal(validateFaqJson('{not-json'), null);
  assert.equal(validateFaqJson('{"q":"a"}'), null);
  const clean = validateFaqJson(JSON.stringify([{ q: 'Question?', a: 'Answer.' }, { q: '', a: 'skip' }]));
  assert.deepEqual(JSON.parse(clean), [{ q: 'Question?', a: 'Answer.' }]);
});

test('Security controls: token revocation, CSRF origin check, Content-Type 415, CSP, no-store, dotfile block, and protocol-relative markdown fix', async () => {
  const { baseUrl, close } = await startSecurityTestApp();
  try {
    // 1. Setup admin & capture session cookie
    const setupRes = await fetch(`${baseUrl}/api/v1/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'secadmin', password: 'StrongSecurityPassword123!' })
    });
    assert.equal(setupRes.status, 201);
    const cookie = setupRes.headers.get('set-cookie').split(';')[0];

    // 2. CSP removes unsafe-inline from script-src and admin API sends Cache-Control: no-store
    const statsRes = await fetch(`${baseUrl}/api/v1/admin/stats`, {
      headers: { Cookie: cookie }
    });
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.headers.get('cache-control'), 'no-store');
    const csp = statsRes.headers.get('content-security-policy');
    const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src'));
    assert.ok(scriptSrc && !scriptSrc.includes('unsafe-inline'));
    assert.ok(csp.includes("object-src 'none'"));

    // 3. Cross-origin CSRF on mutation rejected with 403
    const csrfRes = await fetch(`${baseUrl}/api/v1/admin/listings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://attacker.example',
        Cookie: cookie
      },
      body: JSON.stringify({ title: 'Blocked CSRF' })
    });
    assert.equal(csrfRes.status, 403);

    // 4. Non-JSON Content-Type rejected with 415
    const ctRes = await fetch(`${baseUrl}/api/v1/listings/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{"title":"test"}'
    });
    assert.equal(ctRes.status, 415);

    // 5. Dotfile access blocked with 403
    const dotRes = await fetch(`${baseUrl}/.env`);
    assert.equal(dotRes.status, 403);

    // 6. Protocol-relative link in Markdown guide is neutralized to #
    const artRes = await fetch(`${baseUrl}/api/v1/admin/articles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        title: 'Security Markdown Test',
        category: 'Safety',
        author: 'Sec',
        status: 'published',
        excerpt: 'Testing markdown link sanitization.',
        bodyMarkdown: 'Test [phish](//evil.example/login) and [ok](/india/).'
      })
    });
    assert.equal(artRes.status, 201);
    const guideHtml = await (await fetch(`${baseUrl}/guides/security-markdown-test/`)).text();
    assert.equal(guideHtml.includes('//evil.example'), false);
    assert.ok(guideHtml.includes('href="#"'));
    assert.ok(guideHtml.includes('href="/india/"'));

    // 7. Logout revokes token server-side so reusing the captured cookie fails with 401
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: '{}'
    });
    assert.equal(logoutRes.status, 200);

    const replayRes = await fetch(`${baseUrl}/api/v1/admin/stats`, {
      headers: { Cookie: cookie }
    });
    assert.equal(replayRes.status, 401);
  } finally {
    await close();
  }
});
