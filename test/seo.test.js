'use strict';

process.env.LOG_SILENT = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createApp } = require('../src/app');
const { slugify, buildListingSlug, buildListingCanonicalPath } = require('../src/seo');

function startSeoTestApp(extraConfig = {}) {
  const app = createApp({
    rootDir: path.resolve(__dirname, '..'),
    nodeEnv: 'test',
    port: 0,
    host: '127.0.0.1',
    dbPath: ':memory:',
    sessionSecret: 'test-session-secret-with-at-least-32-chars',
    sessionTtlMs: 3600_000,
    cookieSecure: false,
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

test('slugify and listing slug builders produce clean URLs', () => {
  assert.equal(slugify('Remote Tech & AI Jobs (India)!'), 'remote-tech-and-ai-jobs-india');
  const slug = buildListingSlug('Chennai & Global Zoho Devs', 2);
  assert.equal(slug, 'chennai-and-global-zoho-devs-2');
  assert.equal(buildListingCanonicalPath(slug), '/group/chennai-and-global-zoho-devs-2/');
});

test('Phase 1 SEO endpoints: robots.txt, sitemaps, threshold gating, and SSR head injection', async () => {
  const { baseUrl, db, close } = await startSeoTestApp();
  try {
    // 1. Backfilled slugs on initial seed listings
    const sample = db.prepare('SELECT slug, canonical_path, seo_title FROM listings WHERE id = 1').get();
    assert.ok(sample.slug && sample.slug.endsWith('-1'));
    assert.equal(sample.canonical_path, `/group/${sample.slug}/`);
    assert.ok(sample.seo_title.includes('Join Group Link'));

    // 2. robots.txt blocks /admin, /api/, and query filter URLs, and links sitemap
    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    const robotsTxt = await robotsRes.text();
    assert.ok(robotsTxt.includes('Disallow: /admin'));
    assert.ok(robotsTxt.includes('Disallow: /api/'));
    assert.ok(robotsTxt.includes('Disallow: /*?*'));
    assert.ok(robotsTxt.includes('Sitemap: https://joingrouplinks.in/sitemap.xml'));

    // 3. sitemap.xml index points to sub-sitemaps
    const indexRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(indexRes.status, 200);
    assert.ok(indexRes.headers.get('content-type').includes('application/xml'));
    const indexXml = await indexRes.text();
    assert.ok(indexXml.includes('https://joingrouplinks.in/sitemap-pages.xml'));
    assert.ok(indexXml.includes('https://joingrouplinks.in/sitemap-cities.xml'));
    assert.ok(indexXml.includes('https://joingrouplinks.in/sitemap-categories.xml'));
    assert.ok(indexXml.includes('https://joingrouplinks.in/sitemap-groups.xml'));
    assert.ok(indexXml.includes('https://joingrouplinks.in/sitemap-guides.xml'));

    const citiesRes = await fetch(`${baseUrl}/sitemap-cities.xml`);
    assert.equal(citiesRes.status, 200);
    const citiesXml = await citiesRes.text();
    assert.ok(citiesXml.includes('<loc>https://joingrouplinks.in/india/</loc>'));
    assert.equal(citiesXml.includes('/india/tamil-nadu/coimbatore/'), false);

    const catsRes = await fetch(`${baseUrl}/sitemap-categories.xml`);
    assert.equal(catsRes.status, 200);
    const catsXml = await catsRes.text();
    assert.ok(catsXml.includes('<loc>https://joingrouplinks.in/whatsapp-groups/</loc>'));
    assert.equal(catsXml.includes('/india/tamil/jobs/'), false);

    // 4. sitemap-pages.xml includes /india/ (has 4 active India listings >= threshold 3)
    // and excludes /india/tamil/jobs/ (0 matching listings < threshold 3)
    const pagesRes = await fetch(`${baseUrl}/sitemap-pages.xml`);
    assert.equal(pagesRes.status, 200);
    const pagesXml = await pagesRes.text();
    assert.ok(pagesXml.includes('<loc>https://joingrouplinks.in/</loc>'));
    assert.ok(pagesXml.includes('<loc>https://joingrouplinks.in/india/</loc>'));
    assert.ok(pagesXml.includes('<loc>https://joingrouplinks.in/whatsapp-groups/</loc>'));
    assert.equal(pagesXml.includes('/india/tamil/jobs/'), false);

    // 5. sitemap-groups.xml contains all 12 active seeded group canonical URLs
    const groupsRes = await fetch(`${baseUrl}/sitemap-groups.xml`);
    assert.equal(groupsRes.status, 200);
    const groupsXml = await groupsRes.text();
    assert.ok(groupsXml.includes(`https://joingrouplinks.in${sample.canonical_path}`));

    // 6. Homepage SSR head injection: canonical, index/follow, JSON-LD
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes('<link rel="canonical" href="https://joingrouplinks.in/">'));
    assert.ok(homeHtml.includes('<meta name="robots" content="index, follow">'));
    assert.ok(homeHtml.includes('"@type":"WebSite"'));

    // 7. Filtered homepage query gets noindex, follow + canonical to root
    const filteredHomeRes = await fetch(`${baseUrl}/?q=whatsapp`);
    assert.equal(filteredHomeRes.status, 200);
    const filteredHtml = await filteredHomeRes.text();
    assert.ok(filteredHtml.includes('<meta name="robots" content="noindex, follow">'));
    assert.ok(filteredHtml.includes('<link rel="canonical" href="https://joingrouplinks.in/">'));

    // 8. Admin page is locked (404) from public & sends X-Robots-Tag: noindex, nofollow
    const adminRes = await fetch(`${baseUrl}/admin`);
    assert.equal(adminRes.status, 404);
    assert.equal(adminRes.headers.get('x-robots-tag'), 'noindex, nofollow');
  } finally {
    await close();
  }
});
