'use strict';

process.env.LOG_SILENT = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createApp } = require('../src/app');

function startCompetitiveSeoApp() {
  const app = createApp({
    rootDir: path.resolve(__dirname, '..'),
    nodeEnv: 'production',
    port: 0,
    host: '127.0.0.1',
    dbPath: ':memory:',
    sessionSecret: 'competitive-seo-secret-at-least-32-chars',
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

test('Competitive SEO: SSR homepage cards, ItemList/FAQPage/Twitter tags, populated hubs, RSS feed, and click popularity', async () => {
  const { baseUrl, db, close } = await startCompetitiveSeoApp();
  try {
    // 1. Homepage SSR includes ItemList JSON-LD, OpenGraph/Twitter meta, RSS alternate, SSR community cards & hub links
    const homeHtml = await (await fetch(`${baseUrl}/`)).text();
    assert.ok(homeHtml.includes('"@type":"ItemList"'));
    assert.ok(homeHtml.includes('name="twitter:card" content="summary"'));
    assert.ok(homeHtml.includes('type="application/rss+xml"'));
    assert.ok(homeHtml.includes('/group/remote-tech-jobs-india-1/'));
    assert.ok(homeHtml.includes('/whatsapp-channels/'));
    assert.ok(homeHtml.includes('/jobs-whatsapp-groups/'));

    // 2. Populated high-intent hubs now index cleanly & /jobs-whatsapp-groups/ includes FAQPage schema
    for (const hubPath of ['/whatsapp-channels/', '/india/tamil/', '/india/hindi/', '/telegram-groups/', '/jobs-whatsapp-groups/']) {
      const res = await fetch(`${baseUrl}${hubPath}`);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(html.includes('<meta name="robots" content="index, follow">'), `Expected ${hubPath} to be indexable`);
      if (hubPath === '/jobs-whatsapp-groups/') {
        assert.ok(html.includes('"@type":"FAQPage"'));
      }
    }

    // 3. RSS /feed.xml serves valid RSS 2.0 with active communities and guides
    const feedRes = await fetch(`${baseUrl}/feed.xml`);
    assert.equal(feedRes.status, 200);
    assert.ok(feedRes.headers.get('content-type').includes('application/rss+xml'));
    const feedXml = await feedRes.text();
    assert.ok(feedXml.includes('<rss version="2.0"'));
    assert.ok(feedXml.includes('https://joingrouplinks.in/group/remote-tech-jobs-india-1/'));

    // 4. Join-click popularity tracking increments join_clicks
    const clickRes = await fetch(`${baseUrl}/api/v1/listings/2/click`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    assert.equal(clickRes.status, 200);
    const updatedRow = db.prepare('SELECT join_clicks FROM listings WHERE id = 2').get();
    assert.equal(updatedRow.join_clicks, 1);
  } finally {
    await close();
  }
});
