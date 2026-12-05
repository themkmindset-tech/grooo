'use strict';

process.env.LOG_SILENT = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createApp } = require('../src/app');
const { loadConfig } = require('../src/config');
const { runPreflight } = require('../scripts/preflight');

function startProdTestApp(extraConfig = {}) {
  const app = createApp({
    rootDir: path.resolve(__dirname, '..'),
    nodeEnv: 'production',
    port: 0,
    host: '127.0.0.1',
    dbPath: ':memory:',
    sessionSecret: 'prod-session-secret-with-more-than-32-characters',
    sessionTtlMs: 3600_000,
    cookieSecure: true,
    trustProxy: false,
    corsOrigin: '',
    publicBaseUrl: 'https://joingrouplinks.in',
    adminUsername: '',
    adminPassword: '',
    maxBodyBytes: 64 * 1024,
    seedOnBoot: true,
    ...extraConfig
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

test('Production config rejects missing SESSION_SECRET when NODE_ENV=production', () => {
  const prevSecret = process.env.SESSION_SECRET;
  delete process.env.SESSION_SECRET;
  try {
    assert.throws(() => loadConfig({ nodeEnv: 'production' }), /SESSION_SECRET/);
  } finally {
    if (prevSecret !== undefined) process.env.SESSION_SECRET = prevSecret;
  }
});

test('SSR landing pages, group detail pages, 301 canonicals, 404s, HSTS, and healthz', async () => {
  const { baseUrl, db, close } = await startProdTestApp();
  try {
    // 1. /healthz returns 200
    const healthz = await fetch(`${baseUrl}/healthz`);
    assert.equal(healthz.status, 200);
    assert.ok(healthz.headers.get('strict-transport-security').includes('max-age=31536000'));

    // 2. Indexable SSR hub /india/ (>= 3 active India listings -> index, follow)
    const indiaRes = await fetch(`${baseUrl}/india/`);
    assert.equal(indiaRes.status, 200);
    const indiaHtml = await indiaRes.text();
    assert.ok(indiaHtml.includes('<link rel="canonical" href="https://joingrouplinks.in/india/">'));
    assert.ok(indiaHtml.includes('<meta name="robots" content="index, follow">'));
    assert.ok(indiaHtml.includes('"@type":"CollectionPage"'));
    assert.ok(indiaHtml.includes('Remote Tech Jobs India'));

    // 3. Missing trailing slash redirects 301 to canonical /india/
    const indiaNoSlash = await fetch(`${baseUrl}/india`, { redirect: 'manual' });
    assert.equal(indiaNoSlash.status, 301);
    assert.equal(indiaNoSlash.headers.get('location'), 'https://joingrouplinks.in/india/');

    // 4. Thin SSR hub /india/tamil/jobs/ (0 matching active listings -> noindex, follow)
    const thinHub = await fetch(`${baseUrl}/india/tamil/jobs/`);
    assert.equal(thinHub.status, 200);
    const thinHtml = await thinHub.text();
    assert.ok(thinHtml.includes('<meta name="robots" content="noindex, follow">'));

    // 5. Individual Group SSR page /group/<slug>-<id>/
    const row = db.prepare('SELECT id, slug, canonical_path, title FROM listings WHERE id = 1').get();
    const detailRes = await fetch(`${baseUrl}${row.canonical_path}`);
    assert.equal(detailRes.status, 200);
    const detailHtml = await detailRes.text();
    assert.ok(detailHtml.includes(`<link rel="canonical" href="https://joingrouplinks.in${row.canonical_path}">`));
    assert.ok(detailHtml.includes('<meta name="robots" content="index, follow">'));
    assert.ok(detailHtml.includes('"@type":"BreadcrumbList"'));
    assert.ok(detailHtml.includes(row.title));

    // 6. Outdated group slug redirects 301 to canonical path
    const wrongSlug = await fetch(`${baseUrl}/group/old-slug-${row.id}/`, { redirect: 'manual' });
    assert.equal(wrongSlug.status, 301);
    assert.equal(wrongSlug.headers.get('location'), `https://joingrouplinks.in${row.canonical_path}`);

    // 7. Unknown page returns branded 404 HTML with X-Robots-Tag: noindex, nofollow
    const notFoundRes = await fetch(`${baseUrl}/non-existent-page/`);
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.headers.get('x-robots-tag'), 'noindex, nofollow');
    const notFoundHtml = await notFoundRes.text();
    assert.ok(notFoundHtml.includes('Community or Page Not Found'));
  } finally {
    await close();
  }
});

test('Preflight script validates production requirements', () => {
  const prevSecret = process.env.SESSION_SECRET;
  delete process.env.SESSION_SECRET;
  try {
    const failed = runPreflight({ nodeEnv: 'production', dbPath: ':memory:' });
    assert.equal(failed.ok, false);
    assert.ok(failed.issues.length >= 1);

    const passed = runPreflight({
      nodeEnv: 'production',
      dbPath: ':memory:',
      sessionSecret: 'prod-preflight-secret-at-least-32-characters',
      publicBaseUrl: 'https://joingrouplinks.in',
      cookieSecure: true,
      trustProxy: true
    });
    assert.equal(passed.ok, true);
    assert.equal(passed.issues.length, 0);
  } finally {
    if (prevSecret !== undefined) process.env.SESSION_SECRET = prevSecret;
  }
});
