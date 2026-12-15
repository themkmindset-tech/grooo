'use strict';

process.env.LOG_SILENT = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createApp } = require('../src/app');

function startGeoLocalTestApp() {
  const app = createApp({
    rootDir: path.resolve(__dirname, '..'),
    nodeEnv: 'production',
    port: 0,
    host: '127.0.0.1',
    dbPath: ':memory:',
    sessionSecret: 'geo-local-seo-secret-at-least-32-chars',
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

test('GEO + Local SEO: Tamil Nadu/Chennai hubs, Quick Answer boxes, llms.txt, and 50-topic draft pipeline', async () => {
  const { baseUrl, db, close } = await startGeoLocalTestApp();
  try {
    // 1. Tamil Nadu, Chennai & /tamil-whatsapp-groups/ are indexable with GEO Quick Answer & FAQPage
    for (const hub of ['/india/tamil-nadu/', '/india/tamil-nadu/chennai/', '/tamil-whatsapp-groups/']) {
      const res = await fetch(`${baseUrl}${hub}`);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(html.includes('<meta name="robots" content="index, follow">'), `Expected ${hub} to be indexable`);
      assert.ok(html.includes('aria-label="Quick Answer"'), `Expected Quick Answer box on ${hub}`);
      assert.ok(html.includes('"@type":"BreadcrumbList"'));
    }

    // Coimbatore (1 listing < 3 threshold) stays noindex, follow
    const cbeHtml = await (await fetch(`${baseUrl}/india/tamil-nadu/coimbatore/`)).text();
    assert.ok(cbeHtml.includes('<meta name="robots" content="noindex, follow">'));

    // 2. /llms.txt exposes structured AI discovery endpoints
    const llmsRes = await fetch(`${baseUrl}/llms.txt`);
    assert.equal(llmsRes.status, 200);
    const llmsTxt = await llmsRes.text();
    assert.ok(llmsTxt.includes('# Join Group Link'));
    assert.ok(llmsTxt.includes('https://joingrouplinks.in/india/tamil-nadu/'));
    assert.ok(llmsTxt.includes('https://joingrouplinks.in/guides/'));

    // 3. Admin authenticates and inspects all 50 SEO+GEO topics
    const setupRes = await fetch(`${baseUrl}/api/v1/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'geoadmin', password: 'GeoAdminPassword123!' })
    });
    assert.equal(setupRes.status, 201);
    const cookie = setupRes.headers.get('set-cookie').split(';')[0];

    const topicsRes = await fetch(`${baseUrl}/api/v1/admin/seo/topics`, {
      headers: { Cookie: cookie }
    });
    assert.equal(topicsRes.status, 200);
    const topicsJson = await topicsRes.json();
    assert.equal(topicsJson.data.items.length, 50);

    // 4. Generate a GEO draft for Topic #26 (Chennai Job Vacancy WhatsApp Groups) & publish it
    const topic26 = topicsJson.data.items.find((t) => t.topic_number === 26);
    assert.ok(topic26);
    const draftRes = await fetch(`${baseUrl}/api/v1/admin/seo/topics/${topic26.id}/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: '{}'
    });
    assert.equal(draftRes.status, 201);
    const draftJson = await draftRes.json();
    const articleId = draftJson.data.article.id;
    assert.ok(draftJson.data.article.geo_answer.length > 40);

    const pubRes = await fetch(`${baseUrl}/api/v1/admin/articles/${articleId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ status: 'published' })
    });
    assert.equal(pubRes.status, 200);

    const guideRes = await fetch(`${baseUrl}/guides/${draftJson.data.article.slug}/`);
    assert.equal(guideRes.status, 200);
    const guideHtml = await guideRes.text();
    assert.ok(guideHtml.includes('aria-label="Quick Answer"'));
    assert.ok(guideHtml.includes('"@type":"FAQPage"'));
    assert.ok(guideHtml.includes('"@type":"Article"'));

    // 5. Native Tamil script page (/ta/india/tamil-nadu/) + hreflang pairing
    const taRes = await fetch(`${baseUrl}/ta/india/tamil-nadu/`);
    assert.equal(taRes.status, 200);
    const taHtml = await taRes.text();
    assert.ok(taHtml.includes('<html lang="ta">'));
    assert.ok(taHtml.includes('hreflang="ta-IN"'));
    assert.ok(taHtml.includes('hreflang="en-IN"'));
    assert.ok(taHtml.includes('அடிக்கடி கேட்கப்படும் கேள்விகள்'));

    // Hyper-local TN industrial hubs render safely as noindex, follow below threshold
    for (const hub of ['/india/tamil-nadu/chennai/it-jobs/', '/india/tamil-nadu/tiruppur/', '/india/tamil-nadu/hosur/', '/ta/tnpsc/']) {
      const r = await fetch(`${baseUrl}${hub}`);
      assert.equal(r.status, 200);
      const h = await r.text();
      assert.ok(h.includes('<meta name="robots" content="noindex, follow">'), `Expected ${hub} to gate below threshold`);
    }

    // 6. Admin Growth Loop: referral bump /r/:id & detail widget
    const refRes = await fetch(`${baseUrl}/r/2`, { redirect: 'manual' });
    assert.equal(refRes.status, 302);
    const bumpedRow = db.prepare('SELECT bump_score, canonical_path FROM listings WHERE id = 2').get();
    assert.equal(bumpedRow.bump_score, 1);
    assert.equal(refRes.headers.get('location'), `https://joingrouplinks.in${bumpedRow.canonical_path}`);
    const detailHtml = await (await fetch(`${baseUrl}${bumpedRow.canonical_path}`)).text();
    assert.ok(detailHtml.includes('id="admin-growth-box"'));

    // 7. Auto-hide dead link after 3 reports
    const targetListingId = 3;
    for (let i = 1; i <= 3; i++) {
      const rep = await fetch(`${baseUrl}/api/v1/listings/${targetListingId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `198.51.100.${i}` },
        body: JSON.stringify({ reason: 'Expired invite link' })
      });
      assert.equal(rep.status, 200);
      const repJson = await rep.json();
      assert.equal(repJson.data.autoHidden, i === 3);
    }
    const hiddenRow = db.prepare('SELECT status, index_status, report_count FROM listings WHERE id = ?').get(targetListingId);
    assert.equal(hiddenRow.status, 'archived');
    assert.equal(hiddenRow.index_status, 'noindex');
    assert.equal(hiddenRow.report_count, 3);
  } finally {
    await close();
  }
});
