'use strict';

process.env.LOG_SILENT = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createApp } = require('../src/app');
const { checkListingUrl, isAllowedInviteHost } = require('../src/link-checker');

function startFullSeoTestApp(linkCheckFetchFn) {
  const app = createApp({
    rootDir: path.resolve(__dirname, '..'),
    nodeEnv: 'test',
    port: 0,
    host: '127.0.0.1',
    dbPath: ':memory:',
    sessionSecret: 'full-seo-e2e-secret-with-more-than-32-chars',
    sessionTtlMs: 3600_000,
    cookieSecure: false,
    trustProxy: false,
    corsOrigin: '',
    publicBaseUrl: 'https://joingrouplinks.in',
    adminUsername: '',
    adminPassword: '',
    maxBodyBytes: 64 * 1024,
    seedOnBoot: true,
    linkCheckFetchFn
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

test('Link checker enforces SSRF host allowlist and detects revoked invites', async () => {
  assert.equal(isAllowedInviteHost('chat.whatsapp.com'), true);
  assert.equal(isAllowedInviteHost('127.0.0.1'), false);
  assert.equal(isAllowedInviteHost('localhost'), false);

  const blocked = await checkListingUrl('https://127.0.0.1/secret');
  assert.equal(blocked.isAlive, false);
  assert.ok(blocked.errorMessage.includes('allowlist'));

  const revoked = await checkListingUrl('https://chat.whatsapp.com/Revoked123', {
    fetchFn: async () =>
      new Response('<html><body>This invite link was revoked by an admin.</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' }
      })
  });
  assert.equal(revoked.isAlive, false);
  assert.ok(revoked.errorMessage.includes('revoked'));

  const alive = await checkListingUrl('https://chat.whatsapp.com/Valid123', {
    fetchFn: async () =>
      new Response('<html><title>WhatsApp Group Invite</title></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' }
      })
  });
  assert.equal(alive.isAlive, true);
  assert.equal(alive.httpStatus, 200);
});

test('End-to-end SEO suite: Editorial Guides, UGC Reviews, Link Sweep, Draft Generator, GSC Import & Quality Report', async () => {
  const mockFetch = async (url) => {
    if (url.includes('Kq8mP2xR9vL1')) {
      return new Response('<html>Gone</html>', { status: 410, headers: { 'content-type': 'text/html' } });
    }
    return new Response('<html>OK</html>', { status: 200, headers: { 'content-type': 'text/html' } });
  };

  const { baseUrl, db, close } = await startFullSeoTestApp(mockFetch);
  try {
    // 1. Editorial Guides SSR & Sitemap
    const guidesRes = await fetch(`${baseUrl}/guides/`);
    assert.equal(guidesRes.status, 200);
    const guidesHtml = await guidesRes.text();
    assert.ok(guidesHtml.includes('WhatsApp Channels vs Groups'));

    const guideDetailRes = await fetch(`${baseUrl}/guides/whatsapp-channels-vs-groups-privacy-guide/`);
    assert.equal(guideDetailRes.status, 200);
    const guideDetailHtml = await guideDetailRes.text();
    assert.ok(guideDetailHtml.includes('"@type":"Article"'));
    assert.ok(guideDetailHtml.includes('<link rel="canonical" href="https://joingrouplinks.in/guides/whatsapp-channels-vs-groups-privacy-guide/">'));

    const guidesSitemap = await (await fetch(`${baseUrl}/sitemap-guides.xml`)).text();
    assert.ok(guidesSitemap.includes('https://joingrouplinks.in/guides/whatsapp-channels-vs-groups-privacy-guide/'));

    // 2. Setup admin session
    const setupRes = await fetch(`${baseUrl}/api/v1/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'seoadmin', password: 'SeoAdminPassword123!' })
    });
    assert.equal(setupRes.status, 201);
    const cookie = setupRes.headers.get('set-cookie').split(';')[0];

    // 3. UGC Review submission & Admin approval -> AggregateRating JSON-LD appears on group page
    const revSubmit = await fetch(`${baseUrl}/api/v1/listings/1/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authorName: 'Ananya',
        rating: 5,
        comment: 'Very active job alerts every morning without spam.'
      })
    });
    assert.equal(revSubmit.status, 201);
    const reviewId = (await revSubmit.json()).data.reviewId;

    const modRes = await fetch(`${baseUrl}/api/v1/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ status: 'approved' })
    });
    assert.equal(modRes.status, 200);

    const groupRow = db.prepare('SELECT canonical_path FROM listings WHERE id = 1').get();
    const groupHtml = await (await fetch(`${baseUrl}${groupRow.canonical_path}`)).text();
    assert.ok(groupHtml.includes('Ananya'));
    assert.ok(groupHtml.includes('"@type":"AggregateRating"'));

    // 4. Admin creates SEO page, runs Draft Generator, and imports GSC metrics
    const createSeoRes = await fetch(`${baseUrl}/api/v1/admin/seo/pages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        slugPath: '/india/english/',
        pageType: 'language',
        country: 'India',
        language: 'English',
        primaryKeyword: 'English India WhatsApp groups',
        seoTitle: 'India English Groups — Join Group Link',
        metaDescription: 'Active English-language WhatsApp and Arattai communities in India.',
        h1: 'India English Communities',
        minListingsThreshold: 2,
        indexStatus: 'auto'
      })
    });
    assert.equal(createSeoRes.status, 201);
    const seoPageId = (await createSeoRes.json()).data.id;

    const draftRes = await fetch(`${baseUrl}/api/v1/admin/seo/pages/${seoPageId}/generate-draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: '{}'
    });
    assert.equal(draftRes.status, 200);
    const draftJson = await draftRes.json();
    assert.ok(draftJson.data.draft.matchingCount >= 2);
    assert.ok(draftJson.data.draft.introCopy.includes('English India'));

    const gscRes = await fetch(`${baseUrl}/api/v1/admin/seo/gsc-import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        rows: [{ urlPath: '/india/english/', impressions: 500, clicks: 4, avgPosition: 8.2 }]
      })
    });
    assert.equal(gscRes.status, 200);
    assert.equal((await gscRes.json()).data.updatedCount, 1);

    // 5. Admin runs Link Sweep -> detects HTTP 410 on listing #1 and updates link_checks
    const sweepRes = await fetch(`${baseUrl}/api/v1/admin/seo/link-sweep`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ listingId: 1 })
    });
    assert.equal(sweepRes.status, 200);
    const sweepJson = await sweepRes.json();
    assert.equal(sweepJson.data.checkedCount, 1);
    assert.equal(sweepJson.data.brokenCount, 1);

    // 6. Content Quality Report surfaces low-CTR page & broken listing
    const qualityRes = await fetch(`${baseUrl}/api/v1/admin/seo/quality`, {
      headers: { Cookie: cookie }
    });
    assert.equal(qualityRes.status, 200);
    const qualityJson = await qualityRes.json();
    assert.ok(qualityJson.data.summary.lowCtrPagesCount >= 1);
    assert.ok(qualityJson.data.summary.brokenOrFlaggedCount >= 1);

    // 7. Admin creates and publishes a new Editorial Guide
    const artRes = await fetch(`${baseUrl}/api/v1/admin/articles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        title: 'Best Study Groups for Competitive Exams',
        category: 'Education',
        author: 'Editorial Team',
        status: 'published',
        excerpt: 'Curated study groups for UPSC, GATE, and coding interviews.',
        bodyMarkdown: '## Focus Rules\n\nStay on topic and avoid spam.'
      })
    });
    assert.equal(artRes.status, 201);
    const newGuideRes = await fetch(`${baseUrl}/guides/best-study-groups-for-competitive-exams/`);
    assert.equal(newGuideRes.status, 200);
  } finally {
    await close();
  }
});
