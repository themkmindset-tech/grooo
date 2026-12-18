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
    assert.ok(homeHtml.includes('id="india-priority-channels"'));
    assert.ok(homeHtml.includes('INDIA – 28 STATES &amp; 8 UNION TERRITORIES'));
    assert.ok(homeHtml.includes('Andhra Pradesh – Amaravati'));
    assert.ok(homeHtml.includes('Delhi (NCT) – New Delhi'));
    assert.ok(homeHtml.includes('/whatsapp-channels/'));
    assert.ok(homeHtml.includes('/jobs-whatsapp-groups/'));

    // Priority India State/UT Channels appear FIRST in live API feed
    const apiTopRes = await fetch(`${baseUrl}/api/v1/listings?limit=35`);
    assert.equal(apiTopRes.status, 200);
    const apiTopJson = await apiTopRes.json();
    assert.ok(apiTopJson.data.items[0].title.includes('Andhra Pradesh'));
    assert.ok(apiTopJson.data.items.slice(0, 31).some((it) => it.title.includes('West Bengal')));
    assert.ok(apiTopJson.data.items.slice(0, 31).some((it) => it.title.includes('Puducherry')));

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

    // 5. Group cards link with View & Join Group -> and detail page renders Step 1 top -> Ads -> Step 2 bottom + Scroll Rail
    assert.ok(homeHtml.includes('View &amp; Join Group'));
    const detailHtml = await (await fetch(`${baseUrl}/group/remote-tech-jobs-india-1/`)).text();
    const step1Idx = detailHtml.indexOf('STEP 1: INVITE LINK READY');
    const adTopIdx = detailHtml.indexOf('id="ad-slot-top"');
    const adMidIdx = detailHtml.indexOf('id="ad-slot-mid"');
    const adPreJoinIdx = detailHtml.indexOf('id="ad-slot-pre-join"');
    const step2Idx = detailHtml.indexOf('STEP 2: OFFICIAL VERIFIED JOIN LINK');
    assert.ok(step1Idx > 0 && adTopIdx > step1Idx && adMidIdx > adTopIdx && adPreJoinIdx > adMidIdx && step2Idx > adPreJoinIdx);
    assert.ok(detailHtml.includes('GO TO STEP 2 TO JOIN ↓'));
    assert.ok(detailHtml.includes('JOIN WHATSAPP GROUP NOW ↗'));
    assert.ok(!detailHtml.includes('Copy Invite Link'));
    assert.ok(!detailHtml.includes('id="step-2-url"'));
    assert.ok(detailHtml.indexOf('id="join-click-hint"') > detailHtml.indexOf('id="detail-join-link"'));
    assert.ok(detailHtml.includes('id="right-page-scroll-rail"'));
    assert.ok(detailHtml.includes('STEP 2 · Join Here'));
    assert.ok(homeHtml.includes('click-hand-blink'));
    assert.ok(detailHtml.includes('click-hand-blink') && detailHtml.includes('👆'));
  } finally {
    await close();
  }
});

test('AdSense client renders adsbygoogle script and extends CSP without unsafe-inline in script-src', async () => {
  const app = createApp({
    rootDir: path.resolve(__dirname, '..'),
    nodeEnv: 'production',
    port: 0,
    host: '127.0.0.1',
    dbPath: ':memory:',
    sessionSecret: 'adsense-seo-secret-with-at-least-32-characters',
    sessionTtlMs: 3600_000,
    cookieSecure: true,
    trustProxy: false,
    corsOrigin: '',
    publicBaseUrl: 'https://joingrouplinks.in',
    adminUsername: '',
    adminPassword: '',
    adsenseClient: 'ca-pub-1234567890123456',
    adsenseSlotTop: '1111111111',
    adsenseSlotMid: '2222222222',
    adsenseSlotPreJoin: '3333333333',
    adsenseSlotSidebar: '4444444444',
    maxBodyBytes: 64 * 1024,
    seedOnBoot: true
  });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  const baseUrl = `http://127.0.0.1:${app.server.address().port}`;
  try {
    const res = await fetch(`${baseUrl}/group/remote-tech-jobs-india-1/`);
    assert.equal(res.status, 200);
    const csp = res.headers.get('content-security-policy');
    const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src'));
    assert.ok(scriptSrc && scriptSrc.includes('https://pagead2.googlesyndication.com'));
    assert.ok(!scriptSrc.includes('unsafe-inline'));
    const html = await res.text();
    assert.ok(html.includes('ca-pub-1234567890123456'));
    assert.ok(html.includes('class="adsbygoogle block w-full"'));

    // Floating 3-channel Join Now dock renders on all public pages (homepage, group detail, guides)
    for (const p of ['/', '/group/remote-tech-jobs-india-1/', '/guides/']) {
      const pageHtml = await (await fetch(`${baseUrl}${p}`)).text();
      assert.ok(pageHtml.includes('id="floating-social-dock"'), `Missing floating dock on ${p}`);
      assert.ok(pageHtml.includes('https://aratt.ai/@Joingrouplinks_com'));
      assert.ok(pageHtml.includes('https://t.me/joingrouplinks_com'));
      assert.ok(pageHtml.includes('https://whatsapp.com/channel/0029VbF6po9J3juskZduJy3X'));
      assert.ok(pageHtml.includes('Join Now'));
    }
  } finally {
    await app.close();
  }
});
