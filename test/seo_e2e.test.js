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
    assert.ok(groupHtml.includes('rel="ugc nofollow noopener noreferrer"'));

    // 3b. Unverified public submission stays noindex until automated link check or engagement/verify
    const ugcRes = await fetch(`${baseUrl}/api/v1/listings/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Fresh Unverified Study Circle',
        url: 'https://chat.whatsapp.com/UnverifiedCircle01',
        platform: 'WhatsApp',
        type: 'Group',
        category: 'Education & Study',
        country: 'India',
        language: 'English',
        description: 'Peer study circle awaiting initial verification.'
      })
    });
    assert.equal(ugcRes.status, 201);
    const ugcId = (await ugcRes.json()).data.listing.id;
    assert.equal((await fetch(`${baseUrl}/api/v1/admin/listings/${ugcId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ action: 'approve' })
    })).status, 200);
    const ugcDetailHtml = await (await fetch(`${baseUrl}/group/fresh-unverified-study-circle-${ugcId}/`)).text();
    assert.ok(ugcDetailHtml.includes('<meta name="robots" content="noindex, follow">'));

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

    // 7. Batch 1 (10 WhatsApp SEO + GEO + AdSense articles), table rendering, and root-slug 301 canonical aliases
    const batch1Slugs = [
      'find-best-whatsapp-groups-india',
      'whatsapp-groups-for-students',
      'whatsapp-groups-for-job-updates-india',
      'whatsapp-groups-for-business-owners',
      'how-to-join-whatsapp-group-link',
      'how-to-create-whatsapp-group',
      'whatsapp-group-safety-tips',
      'whatsapp-groups-for-coding-programming',
      'tamil-nadu-whatsapp-groups',
      'how-to-grow-whatsapp-community'
    ];
    for (const slug of batch1Slugs) {
      const rootRes = await fetch(`${baseUrl}/${slug}/`, { redirect: 'manual' });
      assert.equal(rootRes.status, 301, `Expected root slug /${slug}/ to 301 redirect`);
      assert.equal(rootRes.headers.get('location'), `https://joingrouplinks.in/guides/${slug}/`);

      const guideRes = await fetch(`${baseUrl}/guides/${slug}/`);
      assert.equal(guideRes.status, 200);
      const guideHtml = await guideRes.text();
      assert.ok(guideHtml.includes('Quick Answer'), `Missing GEO Quick Answer on ${slug}`);
      assert.ok(guideHtml.includes('"@type":"Article"'));
      assert.ok(guideHtml.includes('"@type":"FAQPage"'));
      assert.ok(guideHtml.includes('id="guide-ad-top"'));
      assert.ok(guideHtml.includes('id="guide-ad-bottom"'));
      if (slug === 'find-best-whatsapp-groups-india' || slug === 'whatsapp-groups-for-coding-programming' || slug === 'how-to-grow-whatsapp-community') {
        assert.ok(guideHtml.includes('<table'), `Expected rendered Markdown table on ${slug}`);
      }
    }
    const updatedSitemap = await (await fetch(`${baseUrl}/sitemap-guides.xml`)).text();
    assert.ok(updatedSitemap.includes('https://joingrouplinks.in/guides/find-best-whatsapp-groups-india/'));
    assert.ok(updatedSitemap.includes('https://joingrouplinks.in/guides/how-to-grow-whatsapp-community/'));

    // 8. Batch 2 (10 Telegram SEO + GEO + AdSense articles) & root-slug 301 canonical aliases
    const batch2Slugs = [
      'best-telegram-groups-india',
      'telegram-groups-for-students',
      'telegram-channels-government-jobs-india',
      'telegram-groups-it-jobs-software-developers',
      'telegram-groups-vs-channels',
      'how-to-join-telegram-groups-safely',
      'telegram-groups-for-business-owners',
      'telegram-groups-programming-ai',
      'tamil-nadu-telegram-groups',
      'telegram-privacy-security-tips'
    ];
    for (const slug of batch2Slugs) {
      const rootRes = await fetch(`${baseUrl}/${slug}/`, { redirect: 'manual' });
      assert.equal(rootRes.status, 301, `Expected root slug /${slug}/ to 301 redirect`);
      assert.equal(rootRes.headers.get('location'), `https://joingrouplinks.in/guides/${slug}/`);

      const guideRes = await fetch(`${baseUrl}/guides/${slug}/`);
      assert.equal(guideRes.status, 200);
      const guideHtml = await guideRes.text();
      assert.ok(guideHtml.includes('Quick Answer'), `Missing GEO Quick Answer on ${slug}`);
      assert.ok(guideHtml.includes('"@type":"Article"'));
      assert.ok(guideHtml.includes('"@type":"FAQPage"'));
      assert.ok(guideHtml.includes('id="guide-ad-top"'));
      assert.ok(guideHtml.includes('id="guide-ad-bottom"'));
    }
    assert.ok(updatedSitemap.includes('https://joingrouplinks.in/guides/best-telegram-groups-india/'));
    assert.ok(updatedSitemap.includes('https://joingrouplinks.in/guides/telegram-privacy-security-tips/'));

    // 9. Pillar guide (/whatsapp-group-links-2027/ -> /guides/whatsapp-group-links-2027/) & supporting URL 301 aliases
    const pillarAlias = await fetch(`${baseUrl}/whatsapp-group-links-2027/`, { redirect: 'manual' });
    assert.equal(pillarAlias.status, 301);
    assert.equal(pillarAlias.headers.get('location'), 'https://joingrouplinks.in/guides/whatsapp-group-links-2027/');

    const pillarRes = await fetch(`${baseUrl}/guides/whatsapp-group-links-2027/`);
    assert.equal(pillarRes.status, 200);
    const pillarHtml = await pillarRes.text();
    assert.ok(pillarHtml.includes('10,000+ Active WhatsApp Group Links 2027'));
    assert.ok(pillarHtml.includes('JoinGroupLinks.com'));
    assert.ok(pillarHtml.includes('Quick Answer'));
    assert.ok(pillarHtml.includes('2027 Directory Growth Roadmap'));
    assert.ok(pillarHtml.includes('Verified Public Groups Related to This Topic'));
    assert.ok(pillarHtml.includes('Sources &amp; Official References'));
    assert.ok(pillarHtml.includes('"@type":"Article"'));
    assert.ok(pillarHtml.includes('"@type":"FAQPage"'));
    assert.ok(pillarHtml.includes('<table'));
    assert.ok(updatedSitemap.includes('https://joingrouplinks.in/guides/whatsapp-group-links-2027/'));

    // Homepage links directly to the 2027 pillar guide and trust pages
    const homeHtml = await (await fetch(`${baseUrl}/`)).text();
    assert.ok(homeHtml.includes('href="/guides/whatsapp-group-links-2027/"'));
    assert.ok(homeHtml.includes('id="home-2027-guide-banner"'));
    for (const trustPath of ['/about/', '/privacy-policy/', '/terms/', '/disclaimer/']) {
      const trustRes = await fetch(`${baseUrl}${trustPath}`);
      assert.equal(trustRes.status, 200, `Expected ${trustPath} to return 200`);
    }

    const rulesAlias = await fetch(`${baseUrl}/whatsapp-group-links-rules/`, { redirect: 'manual' });
    assert.equal(rulesAlias.status, 301);
    assert.equal(rulesAlias.headers.get('location'), 'https://joingrouplinks.in/guides/whatsapp-group-safety-tips/');

    const submitAlias = await fetch(`${baseUrl}/submit-whatsapp-group/`, { redirect: 'manual' });
    assert.equal(submitAlias.status, 301);
    assert.equal(submitAlias.headers.get('location'), 'https://joingrouplinks.in/?submit=1');

    // Hub pages render dynamic live stats and data-driven localized FAQs
    const indiaHubHtml = await (await fetch(`${baseUrl}/india/`)).text();
    assert.ok(indiaHubHtml.includes('id="hub-live-stats"'));
    assert.ok(indiaHubHtml.includes('Currently tracking'));
    assert.ok(indiaHubHtml.includes('Which platforms host the most communities in'));

    // 10. Category A (Articles 2-10 from 2027 Master Plan) + root-slug 301 canonical aliases
    const catASlugs = [
      'active-whatsapp-groups',
      'best-whatsapp-groups-india',
      'free-whatsapp-group-links',
      'new-whatsapp-group-links',
      'public-whatsapp-groups',
      'whatsapp-group-links-guide',
      'how-to-join-whatsapp-groups',
      'create-whatsapp-group',
      'submit-whatsapp-group-link'
    ];
    for (const slug of catASlugs) {
      const rootRes = await fetch(`${baseUrl}/${slug}/`, { redirect: 'manual' });
      assert.equal(rootRes.status, 301, `Expected /${slug}/ to 301 redirect`);
      assert.equal(rootRes.headers.get('location'), `https://joingrouplinks.in/guides/${slug}/`);

      const res = await fetch(`${baseUrl}/guides/${slug}/`);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(html.includes('Quick Answer'), `Missing Quick Answer on ${slug}`);
      assert.ok(html.includes('"@type":"Article"'));
      assert.ok(html.includes('"@type":"FAQPage"'));
      assert.ok(html.includes('id="guide-ad-top"'));
      assert.ok(html.includes('id="guide-ad-bottom"'));
    }
  } finally {
    await close();
  }
});
