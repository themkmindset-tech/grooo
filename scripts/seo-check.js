'use strict';

process.env.LOG_SILENT = 'true';

const path = require('node:path');
const { createApp } = require('../src/app');
const { getContentQualityReport } = require('../src/seo');

function inspectHtml(route, res, html) {
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || '';
  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/i) || [])[1] || '';
  const robots = (html.match(/<meta name="robots" content="([^"]*)"/i) || [])[1] || '';
  const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
  const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((m) => {
    try {
      const j = JSON.parse(m[1]);
      return j['@type'] || (j['@graph'] ? `Graph(${j['@graph'].map((g) => g['@type']).join(',')})` : 'unknown');
    } catch (err) {
      return `INVALID_JSON:${err.message}`;
    }
  });
  return {
    route,
    status: res.status,
    robots: robots || res.headers.get('x-robots-tag') || '',
    h1: h1Count,
    titleLen: title.length,
    descLen: desc.length,
    canonicalOk: canonical.startsWith('https://joingrouplinks.in'),
    canonical,
    schemas: ldBlocks.join(' + ')
  };
}

(async () => {
  const app = createApp({
    rootDir: path.resolve(__dirname, '..'),
    nodeEnv: 'production',
    port: 0,
    host: '127.0.0.1',
    dbPath: ':memory:',
    sessionSecret: 'seo-audit-secret-with-at-least-32-characters',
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

  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  const baseUrl = `http://127.0.0.1:${app.server.address().port}`;

  try {
    const routes = [
      '/',
      '/?q=whatsapp',
      '/india/',
      '/india/tamil/',
      '/india/hindi/',
      '/india/tamil/jobs/',
      '/whatsapp-groups/',
      '/whatsapp-channels/',
      '/telegram-groups/',
      '/arattai-groups/',
      '/group/remote-tech-jobs-india-1/',
      '/group/privacy-and-security-alerts-9/',
      '/guides/',
      '/guides/whatsapp-channels-vs-groups-privacy-guide/',
      '/admin',
      '/non-existent/'
    ];

    const results = [];
    const internalLinks = new Set();
    for (const r of routes) {
      const res = await fetch(baseUrl + r, { redirect: 'manual' });
      const html = await res.text();
      results.push(inspectHtml(r, res, html));
      if (res.status === 200 && r !== '/admin') {
        for (const m of html.matchAll(/<a[^>]+href="(\/[^"#?]*)"/gi)) {
          internalLinks.add(m[1]);
        }
      }
    }

    const brokenInternalLinks = [];
    for (const link of internalLinks) {
      const res = await fetch(baseUrl + link, { redirect: 'manual' });
      if (res.status !== 200) {
        brokenInternalLinks.push({ link, status: res.status });
      }
    }

    const robotsTxt = await (await fetch(`${baseUrl}/robots.txt`)).text();
    const sitemapIndex = await (await fetch(`${baseUrl}/sitemap.xml`)).text();
    const sitemapPages = await (await fetch(`${baseUrl}/sitemap-pages.xml`)).text();
    const sitemapGroups = await (await fetch(`${baseUrl}/sitemap-groups.xml`)).text();
    const sitemapGuides = await (await fetch(`${baseUrl}/sitemap-guides.xml`)).text();

    const quality = getContentQualityReport(app.db);

    console.log('=== ROUTE AUDIT ===');
    console.table(
      results.map((x) => ({
        route: x.route,
        status: x.status,
        robots: x.robots,
        h1: x.h1,
        titleLen: x.titleLen,
        descLen: x.descLen,
        canonicalOk: x.canonicalOk,
        schemas: x.schemas
      }))
    );

    console.log('=== SITEMAPS & ROBOTS ===');
    console.log({
      sitemapInRobots: robotsTxt.includes('Sitemap: https://joingrouplinks.in/sitemap.xml'),
      sitemapIndexSubs: (sitemapIndex.match(/<loc>/g) || []).length,
      pagesLocs: (sitemapPages.match(/<loc>/g) || []).length,
      groupsLocs: (sitemapGroups.match(/<loc>/g) || []).length,
      guidesLocs: (sitemapGuides.match(/<loc>/g) || []).length
    });

    console.log('=== CONTENT QUALITY REPORT ===');
    console.log(JSON.stringify(quality.summary, null, 2));
    console.log('Thin Pages:', JSON.stringify(quality.thinPages, null, 2));
    console.log('=== INTERNAL LINK CRAWL ===');
    console.log({ checkedLinks: internalLinks.size, brokenInternalLinks });
  } finally {
    await app.close();
  }
})();
