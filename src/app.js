'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const {
  openDatabase,
  runMigrations,
  seedListingsIfEmpty,
  bootstrapAdminFromEnv,
  computeExpiryIso,
  pruneExpiredListings
} = require('./db');
const { normalizeKeywords, formatPostedWeeksAgo } = require('../public/catalog-data');
const {
  SESSION_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  dummyVerifyPassword,
  signSessionToken,
  verifySessionToken,
  parseCookies,
  buildSessionCookie,
  cleanText,
  validateFaqJson,
  validateListingPayload,
  RateLimiter
} = require('./security');
const {
  slugify,
  buildListingSlug,
  buildListingCanonicalPath,
  computeListingQualityScore,
  backfillListingSlugs,
  seedInitialSeoPages,
  seedInitialArticles,
  getMatchingListingsForPage,
  normalizeSeoPath,
  getSeoPageByPath,
  getRelatedSeoPages,
  getRelatedListings,
  evaluatePageIndexability,
  resolveBaseUrl,
  buildRobotsTxt,
  buildLlmsTxt,
  buildSitemapIndexXml,
  buildSitemapUrlSetXml,
  buildRssFeedXml,
  getIndexableSeoPages,
  getIndexableListings,
  getIndexableArticles,
  injectHomepageSeoHtml,
  screenSubmission,
  generateSeoDraftForPage,
  getContentQualityReport
} = require('./seo');
const {
  renderSeoLandingPageHtml,
  renderGroupDetailPageHtml,
  renderGuidesIndexHtml,
  renderGuideDetailPageHtml,
  renderTrustPageHtml,
  renderNotFoundHtml
} = require('./ssr');
const { runLinkSweep } = require('./link-checker');
const { seedContentTopics, generateGeoDraftFromTopic } = require('./seo-topics');
const logger = require('./logger');

const PUBLIC_HTML_CACHE = 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400';
const PUBLIC_XML_CACHE = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400';
const PUBLIC_STATIC_CACHE = 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400';
const PUBLIC_API_CACHE = 'public, max-age=30, s-maxage=300, stale-while-revalidate=3600';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders
  });
  res.end(body);
}

function sendError(res, statusCode, code, message, details = null, extraHeaders = {}) {
  const error = { code, message };
  if (details) error.details = details;
  sendJson(res, statusCode, { success: false, error }, extraHeaders);
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        const err = new Error('Payload too large.');
        err.statusCode = 413;
        req.destroy(err);
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(
          JSON.parse(raw, (key, value) => {
            if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
              return undefined;
            }
            return value;
          })
        );
      } catch {
        const err = new Error('Malformed JSON body.');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', (err) => reject(err));
  });
}

function getClientIp(req, trustProxy = false) {
  if (trustProxy) {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) {
      return fwd.split(',')[0].trim();
    }
  }
  return req.socket?.remoteAddress || 'unknown';
}

function formatRelativeTime(isoString) {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return 'just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

function serializeListing(row) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug || null,
    canonicalPath: row.canonical_path || null,
    seoTitle: row.seo_title || null,
    seoDescription: row.seo_description || null,
    indexStatus: row.index_status || 'index',
    qualityScore: row.quality_score ?? 80,
    rulesSummary: row.rules_summary || null,
    platform: row.platform,
    type: row.type,
    category: row.category,
    country: row.country,
    state: row.state || null,
    city: row.city || null,
    keywords: row.keywords || '',
    keywordsList: normalizeKeywords(row.keywords || ''),
    language: row.language,
    url: row.url,
    description: row.description,
    status: row.status,
    verified: Boolean(row.verified),
    reportCount: row.report_count,
    bumpScore: row.bump_score || 0,
    checkedToday: !Number.isNaN(Date.parse(row.last_checked_at)) && Date.now() - Date.parse(row.last_checked_at) <= 86_400_000,
    lastCheckedAt: row.last_checked_at,
    checked: formatRelativeTime(row.last_checked_at),
    postedWeeksAgo: formatPostedWeeksAgo(row.created_at),
    expiresAt: row.expires_at || computeExpiryIso(row.last_checked_at || row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function createApp(config) {
  const db = openDatabase(config.dbPath);
  runMigrations(db, path.join(config.rootDir, 'migrations'));
  if (config.seedOnBoot !== false) {
    seedListingsIfEmpty(db);
    seedInitialSeoPages(db);
    seedInitialArticles(db);
    seedContentTopics(db);
  }
  backfillListingSlugs(db);
  pruneExpiredListings(db);
  let lastPruneMs = Date.now();
  function maybePruneExpired() {
    const nowMs = Date.now();
    if (nowMs - lastPruneMs >= 60_000) {
      lastPruneMs = nowMs;
      pruneExpiredListings(db);
    }
  }
  bootstrapAdminFromEnv(db, {
    username: config.adminUsername,
    password: config.adminPassword
  });

  const publicDir = path.join(config.rootDir, 'public');
  const submitLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 15 });
  const reportLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 30 });
  const authLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 12 });

  function writeAuditLog(actor, action, entityType, entityId, details = {}) {
    db.prepare(
      'INSERT INTO audit_logs (actor, action, entity_type, entity_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      actor,
      action,
      entityType,
      entityId == null ? null : String(entityId),
      JSON.stringify(details),
      new Date().toISOString()
    );
  }

  function getAdminUnlockDigest(secret) {
    return crypto.createHmac('sha256', secret).update('jgl_admin_unlock_v1').digest('hex');
  }

  function isValidAdminAccessKey(provided, expected) {
    if (!provided || !expected) return false;
    const a = Buffer.from(String(provided), 'utf8');
    const b = Buffer.from(String(expected), 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  function hasAdminAccess(req) {
    if (getAuthSession(req)) return true;
    if (config.adminAccessKey) {
      const headerKey = req.headers['x-admin-access-key'];
      if (headerKey && isValidAdminAccessKey(headerKey, config.adminAccessKey)) {
        return true;
      }
      const cookies = parseCookies(req.headers.cookie);
      const unlockCookie = cookies.jgl_admin_unlock;
      const expectedDigest = getAdminUnlockDigest(config.sessionSecret);
      if (unlockCookie && isValidAdminAccessKey(unlockCookie, expectedDigest)) {
        return true;
      }
    }
    return false;
  }

  function getAuthSession(req) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE_NAME];
    if (!token) return null;
    const payload = verifySessionToken(token, config.sessionSecret);
    if (!payload) return null;
    if (payload.jti) {
      const revoked = db.prepare('SELECT 1 FROM revoked_tokens WHERE jti = ?').get(payload.jti);
      if (revoked) return null;
    }
    const admin = db.prepare('SELECT id, username, role FROM admins WHERE username = ?').get(payload.sub);
    if (!admin) return null;
    return { ...admin, tokenPayload: payload };
  }

  function isSameOriginMutationAllowed(req) {
    const method = req.method || 'GET';
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return true;

    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;
    const candidate = originHeader || refererHeader;
    if (!candidate) return true;

    let candidateOrigin;
    try {
      candidateOrigin = new URL(candidate).origin;
    } catch {
      return false;
    }

    if (config.corsOrigin && candidateOrigin === config.corsOrigin) {
      return true;
    }
    if (config.publicBaseUrl) {
      try {
        if (candidateOrigin === new URL(config.publicBaseUrl).origin) return true;
      } catch {
        // ignore invalid publicBaseUrl
      }
    }
    const hostHeader = req.headers.host;
    if (hostHeader) {
      if (candidateOrigin === `http://${hostHeader}` || candidateOrigin === `https://${hostHeader}`) {
        return true;
      }
    }
    return false;
  }

  function applySecurityHeaders(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const hasAdsense = Boolean(config.adsenseClient);
    const scriptSrc = hasAdsense
      ? "script-src 'self' https://cdn.tailwindcss.com https://pagead2.googlesyndication.com https://ep2.adtrafficquality.google"
      : "script-src 'self' https://cdn.tailwindcss.com";
    const imgSrc = hasAdsense
      ? "img-src 'self' data: https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com"
      : "img-src 'self' data:";
    const connectSrc = hasAdsense
      ? "connect-src 'self' https://pagead2.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google"
      : "connect-src 'self'";
    const frameSrc = hasAdsense
      ? "frame-src 'self' https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://ep2.adtrafficquality.google https://www.google.com"
      : "frame-src 'none'";
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; ${scriptSrc}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; ${imgSrc}; ${connectSrc}; ${frameSrc}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';`
    );
    if (config.nodeEnv === 'production' && config.cookieSecure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    if (config.corsOrigin && req.headers.origin === config.corsOrigin) {
      res.setHeader('Access-Control-Allow-Origin', config.corsOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
  }

  function getActiveSummaryStats() {
    const summary = db
      .prepare(
        `SELECT
          COUNT(*) AS totalActive,
          COUNT(DISTINCT platform) AS platformsCount,
          COUNT(DISTINCT country) AS countriesCount,
          MAX(last_checked_at) AS lastSweep
        FROM listings WHERE status = 'active'`
      )
      .get();
    return {
      totalActive: summary.totalActive || 0,
      platformsCount: summary.platformsCount || 0,
      countriesCount: summary.countriesCount || 0,
      lastSweep: summary.lastSweep ? formatRelativeTime(summary.lastSweep) : 'N/A',
      lastSweepIso: summary.lastSweep || new Date().toISOString()
    };
  }

  function handleSeoSpecialRoutes(req, res, parsedUrl) {
    const pathname = parsedUrl.pathname;
    const baseUrl = resolveBaseUrl(req, config);

    if (pathname === '/robots.txt') {
      const txt = buildRobotsTxt(baseUrl);
      res.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Length': Buffer.byteLength(txt),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(txt);
      return true;
    }

    if (pathname === '/llms.txt') {
      const indexablePages = getIndexableSeoPages(db);
      const articles = db
        .prepare("SELECT slug, title, excerpt, meta_description FROM articles WHERE status = 'published' ORDER BY published_at DESC")
        .all();
      const txt = buildLlmsTxt(baseUrl, indexablePages, articles);
      res.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Length': Buffer.byteLength(txt),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(txt);
      return true;
    }

    if (pathname === '/sitemap.xml') {
      const stats = getActiveSummaryStats();
      const xml = buildSitemapIndexXml(baseUrl, stats.lastSweepIso);
      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/sitemap-pages.xml') {
      const stats = getActiveSummaryStats();
      const indexablePages = getIndexableSeoPages(db);
      const entries = [
        { loc: `${baseUrl}/`, lastmod: stats.lastSweepIso, changefreq: 'hourly', priority: '1.0' },
        ...indexablePages.map(({ page }) => ({
          loc: `${baseUrl}${page.slug_path}`,
          lastmod: page.updated_at,
          changefreq: 'daily',
          priority: page.page_type === 'country' ? '0.9' : '0.8'
        }))
      ];
      const xml = buildSitemapUrlSetXml(entries);
      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/sitemap-cities.xml') {
      const indexableLocationPages = getIndexableSeoPages(db).filter(({ page }) =>
        ['country', 'state', 'city'].includes(page.page_type)
      );
      const entries = indexableLocationPages.map(({ page }) => ({
        loc: `${baseUrl}${page.slug_path}`,
        lastmod: page.updated_at,
        changefreq: 'daily',
        priority: page.page_type === 'country' ? '0.9' : '0.8'
      }));
      const xml = buildSitemapUrlSetXml(entries);
      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/sitemap-categories.xml') {
      const indexableCatPages = getIndexableSeoPages(db).filter(({ page }) =>
        ['category', 'language', 'platform', 'intent'].includes(page.page_type)
      );
      const entries = indexableCatPages.map(({ page }) => ({
        loc: `${baseUrl}${page.slug_path}`,
        lastmod: page.updated_at,
        changefreq: 'daily',
        priority: '0.8'
      }));
      const xml = buildSitemapUrlSetXml(entries);
      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/feed.xml') {
      const listings = db
        .prepare("SELECT * FROM listings WHERE status = 'active' AND index_status = 'index' ORDER BY updated_at DESC LIMIT 20")
        .all();
      const articles = db
        .prepare("SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 10")
        .all();
      const xml = buildRssFeedXml(baseUrl, listings, articles);
      res.writeHead(200, {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/sitemap-groups.xml') {
      const rows = getIndexableListings(db);
      const entries = rows.map((row) => ({
        loc: `${baseUrl}${row.canonical_path}`,
        lastmod: row.updated_at,
        changefreq: 'daily',
        priority: '0.7'
      }));
      const xml = buildSitemapUrlSetXml(entries);
      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/feed.xml') {
      const listings = db
        .prepare("SELECT * FROM listings WHERE status = 'active' AND index_status = 'index' ORDER BY updated_at DESC LIMIT 20")
        .all();
      const articles = db
        .prepare("SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 10")
        .all();
      const xml = buildRssFeedXml(baseUrl, listings, articles);
      res.writeHead(200, {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/sitemap-guides.xml') {
      const articles = getIndexableArticles(db);
      const entries = articles.map((a) => ({
        loc: `${baseUrl}/guides/${a.slug}/`,
        lastmod: a.updated_at || a.published_at,
        changefreq: 'weekly',
        priority: '0.8'
      }));
      const xml = buildSitemapUrlSetXml(entries);
      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/feed.xml') {
      const listings = db
        .prepare("SELECT * FROM listings WHERE status = 'active' AND index_status = 'index' ORDER BY updated_at DESC LIMIT 20")
        .all();
      const articles = db
        .prepare("SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC LIMIT 10")
        .all();
      const xml = buildRssFeedXml(baseUrl, listings, articles);
      res.writeHead(200, {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xml),
        'Cache-Control': PUBLIC_XML_CACHE
      });
      res.end(xml);
      return true;
    }

    if (pathname === '/healthz') {
      const dbOk = db.prepare('SELECT 1 AS ok').get();
      sendJson(res, dbOk?.ok === 1 ? 200 : 503, {
        success: dbOk?.ok === 1,
        data: { status: dbOk?.ok === 1 ? 'ok' : 'degraded' }
      });
      return true;
    }

    // Admin referral bump redirect (/r/:id -> /group/<slug>/)
    const referralMatch = pathname.match(/^\/r\/(\d+)\/?$/);
    if (referralMatch) {
      const listingId = Number(referralMatch[1]);
      const listing = db.prepare('SELECT id, canonical_path, status FROM listings WHERE id = ?').get(listingId);
      if (!listing) {
        const html404 = renderNotFoundHtml({ baseUrl, requestedPath: pathname });
        res.writeHead(404, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(html404),
          'X-Robots-Tag': 'noindex, nofollow'
        });
        res.end(html404);
        return true;
      }
      const ip = getClientIp(req, config.trustProxy);
      const rl = reportLimiter.check(`ref:${listingId}:${ip}`);
      if (rl.allowed && listing.status === 'active') {
        db.prepare('UPDATE listings SET bump_score = bump_score + 1 WHERE id = ?').run(listingId);
      }
      const targetPath = listing.canonical_path || `/group/${listing.id}/`;
      res.writeHead(302, { Location: `${baseUrl}${targetPath}`, 'X-Robots-Tag': 'noindex, nofollow' });
      res.end();
      return true;
    }

    // Individual Group/Channel SSR Detail Page (/group/<slug>-<id>/)
    if (pathname.startsWith('/group/')) {
      const idMatch = pathname.match(/^\/group\/(?:.*-)?(\d+)\/?$/);
      if (!idMatch) {
        const html404 = renderNotFoundHtml({ baseUrl, requestedPath: pathname });
        res.writeHead(404, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(html404),
          'X-Robots-Tag': 'noindex, nofollow'
        });
        res.end(html404);
        return true;
      }

      const id = Number(idMatch[1]);
      const listing = db.prepare("SELECT * FROM listings WHERE id = ? AND status = 'active'").get(id);
      if (!listing) {
        const html404 = renderNotFoundHtml({ baseUrl, requestedPath: pathname });
        res.writeHead(404, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(html404),
          'X-Robots-Tag': 'noindex, nofollow'
        });
        res.end(html404);
        return true;
      }

      const canonicalPath = listing.canonical_path || `/group/${listing.id}/`;
      if (pathname !== canonicalPath) {
        res.writeHead(301, { Location: `${baseUrl}${canonicalPath}` });
        res.end();
        return true;
      }

      const reviews = db
        .prepare("SELECT id, author_name, rating, comment, created_at FROM reviews WHERE listing_id = ? AND status = 'approved' ORDER BY id DESC LIMIT 20")
        .all(id);
      const candidateHub = `/${listing.platform.toLowerCase()}-groups/`;
      const platformHubPath = getSeoPageByPath(db, candidateHub) ? candidateHub : '/';
      const relatedListings = getRelatedListings(db, listing, 6);
      const relatedPages = getRelatedSeoPages(db, '/');
      const html = renderGroupDetailPageHtml({
        baseUrl,
        listing,
        platformHubPath,
        reviews,
        relatedListings,
        relatedPages,
        formatRelativeTime,
        adsense: {
          clientId: config.adsenseClient,
          slotTop: config.adsenseSlotTop,
          slotMid: config.adsenseSlotMid,
          slotPreJoin: config.adsenseSlotPreJoin,
          slotSidebar: config.adsenseSlotSidebar
        }
      });
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': PUBLIC_HTML_CACHE
      });
      res.end(html);
      return true;
    }

    // Trust & Policy Pages (/about/, /privacy-policy/, /terms/, /disclaimer/)
    const trustRoutes = {
      '/about': 'about',
      '/about/': 'about',
      '/privacy-policy': 'privacy-policy',
      '/privacy-policy/': 'privacy-policy',
      '/terms': 'terms',
      '/terms/': 'terms',
      '/disclaimer': 'disclaimer',
      '/disclaimer/': 'disclaimer'
    };
    if (trustRoutes[pathname]) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: `${baseUrl}${pathname}/` });
        res.end();
        return true;
      }
      const html = renderTrustPageHtml({ baseUrl, pageKey: trustRoutes[pathname] });
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': PUBLIC_HTML_CACHE
      });
      res.end(html);
      return true;
    }

    // Editorial Guides Index & Detail Pages (/guides/, /guides/<slug>/)
    if (pathname === '/guides' || pathname === '/guides/') {
      if (pathname === '/guides') {
        res.writeHead(301, { Location: `${baseUrl}/guides/` });
        res.end();
        return true;
      }
      const articles = db
        .prepare("SELECT * FROM articles WHERE status = 'published' ORDER BY published_at DESC, id DESC")
        .all();
      const relatedPages = getRelatedSeoPages(db, '/guides/');
      const html = renderGuidesIndexHtml({ baseUrl, articles, relatedPages });
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': PUBLIC_HTML_CACHE
      });
      res.end(html);
      return true;
    }

    if (pathname.startsWith('/guides/')) {
      const slugMatch = pathname.match(/^\/guides\/([a-z0-9-]+)\/?$/);
      if (!slugMatch) {
        const html404 = renderNotFoundHtml({ baseUrl, requestedPath: pathname });
        res.writeHead(404, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(html404),
          'X-Robots-Tag': 'noindex, nofollow'
        });
        res.end(html404);
        return true;
      }
      const articleSlug = slugMatch[1];
      const article = db.prepare("SELECT * FROM articles WHERE slug = ? AND status = 'published'").get(articleSlug);
      if (!article) {
        const html404 = renderNotFoundHtml({ baseUrl, requestedPath: pathname });
        res.writeHead(404, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(html404),
          'X-Robots-Tag': 'noindex, nofollow'
        });
        res.end(html404);
        return true;
      }
      const canonicalGuidePath = `/guides/${article.slug}/`;
      if (pathname !== canonicalGuidePath) {
        res.writeHead(301, { Location: `${baseUrl}${canonicalGuidePath}` });
        res.end();
        return true;
      }
      const relatedArticles = db
        .prepare("SELECT * FROM articles WHERE status = 'published' AND id != ? ORDER BY published_at DESC, id DESC LIMIT 6")
        .all(article.id);
      const relatedListings = db
        .prepare("SELECT * FROM listings WHERE status = 'active' ORDER BY verified DESC, bump_score DESC, join_clicks DESC, id ASC LIMIT 4")
        .all();
      const totalStats = db
        .prepare("SELECT COUNT(*) AS totalActive, COUNT(DISTINCT country) AS totalCountries FROM listings WHERE status = 'active'")
        .get();
      const relatedPages = getRelatedSeoPages(db, '/guides/');
      const html = renderGuideDetailPageHtml({
        baseUrl,
        article,
        relatedArticles,
        relatedPages,
        relatedListings,
        formatRelativeTime,
        totalStats,
        adsense: {
          clientId: config.adsenseClient,
          slotTop: config.adsenseSlotTop,
          slotMid: config.adsenseSlotMid
        }
      });
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': PUBLIC_HTML_CACHE
      });
      res.end(html);
      return true;
    }

    // Programmatic SEO Landing Pages (/india/, /india/tamil/, /whatsapp-groups/, etc.)
    const seoPage = getSeoPageByPath(db, pathname);
    if (seoPage) {
      if (pathname !== seoPage.slug_path) {
        res.writeHead(301, { Location: `${baseUrl}${seoPage.slug_path}` });
        res.end();
        return true;
      }
      const listings = getMatchingListingsForPage(db, seoPage, 60);
      const indexability = evaluatePageIndexability(db, seoPage);
      const relatedPages = getRelatedSeoPages(db, seoPage.slug_path);
      const html = renderSeoLandingPageHtml({
        baseUrl,
        page: seoPage,
        listings,
        indexability,
        relatedPages,
        formatRelativeTime
      });
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': PUBLIC_HTML_CACHE
      });
      res.end(html);
      return true;
    }

    // Supporting SEO & legacy guide path redirects
    const supportingAliases = {
      '/whatsapp-group-links': '/whatsapp-groups/',
      '/whatsapp-group-links/': '/whatsapp-groups/',
      '/education-whatsapp-group-links': '/education-whatsapp-groups/',
      '/education-whatsapp-group-links/': '/education-whatsapp-groups/',
      '/job-whatsapp-group-links': '/jobs-whatsapp-groups/',
      '/job-whatsapp-group-links/': '/jobs-whatsapp-groups/',
      '/business-whatsapp-group-links': '/business-whatsapp-groups/',
      '/business-whatsapp-group-links/': '/business-whatsapp-groups/',
      '/technology-whatsapp-group-links': '/tech-whatsapp-groups/',
      '/technology-whatsapp-group-links/': '/tech-whatsapp-groups/',
      '/chennai-whatsapp-groups': '/india/tamil-nadu/chennai/',
      '/chennai-whatsapp-groups/': '/india/tamil-nadu/chennai/',
      '/bengaluru-whatsapp-groups': '/india/',
      '/bengaluru-whatsapp-groups/': '/india/',
      '/whatsapp-group-links-rules': '/guides/whatsapp-group-safety-tips/',
      '/whatsapp-group-links-rules/': '/guides/whatsapp-group-safety-tips/',
      '/submit-whatsapp-group': '/?submit=1',
      '/submit-whatsapp-group/': '/?submit=1'
    };
    if (Object.prototype.hasOwnProperty.call(supportingAliases, pathname)) {
      res.writeHead(301, { Location: `${baseUrl}${supportingAliases[pathname]}` });
      res.end();
      return true;
    }

    // Root-slug 301 alias for published articles (e.g. /find-best-whatsapp-groups-india/ -> /guides/find-best-whatsapp-groups-india/)
    const rootArticleMatch = pathname.match(/^\/([a-z0-9-]+)\/?$/);
    if (rootArticleMatch) {
      const aliasSlug = rootArticleMatch[1];
      const aliasArticle = db
        .prepare("SELECT slug FROM articles WHERE slug = ? AND status = 'published'")
        .get(aliasSlug);
      if (aliasArticle) {
        res.writeHead(301, { Location: `${baseUrl}/guides/${aliasArticle.slug}/` });
        res.end();
        return true;
      }
    }

    return false;
  }

  function serveStatic(req, res, parsedUrl) {
    const urlPath = parsedUrl.pathname;
    let relPath = 'index.html';
    const isAdminRoute = urlPath === '/admin' || urlPath === '/admin/' || urlPath === '/admin.html';
    const isAdminAsset = isAdminRoute || urlPath === '/admin.js' || urlPath === '/admin-seo.js';
    const isHomeRoute = urlPath === '/' || urlPath === '/index.html';

    if (isAdminAsset) {
      if (isAdminRoute && config.adminAccessKey) {
        const providedKey = parsedUrl.searchParams.get('access') || '';
        if (providedKey && isValidAdminAccessKey(providedKey, config.adminAccessKey)) {
          const unlockToken = getAdminUnlockDigest(config.sessionSecret);
          const secureFlag = config.cookieSecure ? '; Secure' : '';
          res.writeHead(302, {
            Location: '/admin',
            'Set-Cookie': `jgl_admin_unlock=${unlockToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200${secureFlag}`,
            'X-Robots-Tag': 'noindex, nofollow',
            'Cache-Control': 'no-store'
          });
          res.end();
          return;
        }
      }
      if (!hasAdminAccess(req)) {
        const baseUrl = resolveBaseUrl(req, config);
        const html404 = renderNotFoundHtml({ baseUrl, requestedPath: urlPath });
        res.writeHead(404, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(html404),
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'no-store'
        });
        res.end(html404);
        return;
      }
    }

    if (isAdminRoute) {
      relPath = 'admin.html';
    } else if (!isHomeRoute) {
      relPath = urlPath.replace(/^\/+/, '');
    }

    const resolved = path.resolve(publicDir, relPath);
    if (
      relPath.split('/').some((seg) => seg.startsWith('.')) ||
      (!resolved.startsWith(publicDir + path.sep) && resolved !== path.join(publicDir, relPath))
    ) {
      sendError(res, 403, 'FORBIDDEN', 'Access denied.');
      return;
    }
    if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      const baseUrl = resolveBaseUrl(req, config);
      const html404 = renderNotFoundHtml({ baseUrl, requestedPath: urlPath });
      res.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html404),
        'X-Robots-Tag': 'noindex, nofollow'
      });
      res.end(html404);
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    let content = fs.readFileSync(resolved);

    const isFilteredHome = isHomeRoute && parsedUrl.searchParams.toString().length > 0;
    const headers = {
      'Content-Type': contentType,
      'Cache-Control': ext === '.html' ? (isFilteredHome ? 'no-cache' : PUBLIC_HTML_CACHE) : PUBLIC_STATIC_CACHE
    };

    if (isAdminRoute) {
      headers['X-Robots-Tag'] = 'noindex, nofollow';
      headers['Cache-Control'] = 'no-store';
    }

    if (isHomeRoute) {
      const baseUrl = resolveBaseUrl(req, config);
      const isFiltered = parsedUrl.searchParams.toString().length > 0;
      const stats = getActiveSummaryStats();
      const topListings = db
        .prepare(
          "SELECT * FROM listings WHERE status = 'active' ORDER BY verified DESC, bump_score DESC, join_clicks DESC, last_checked_at DESC, id DESC LIMIT 48"
        )
        .all();
      const priorityIndiaRows = db
        .prepare(
          "SELECT id, url, canonical_path, title FROM listings WHERE status = 'active' AND bump_score >= 10000 ORDER BY bump_score DESC"
        )
        .all();
      const hubPages = getRelatedSeoPages(db, '/');
      const injected = injectHomepageSeoHtml(content.toString('utf8'), {
        baseUrl,
        isFiltered,
        stats,
        listings: topListings,
        priorityIndiaRows,
        hubPages
      });
      content = Buffer.from(injected, 'utf8');
    }

    headers['Content-Length'] = content.length;
    res.writeHead(200, headers);
    res.end(content);
  }

  function buildFilterQuery(searchParams, { includeAllStatuses = false } = {}) {
    const clauses = [];
    const params = [];

    if (!includeAllStatuses) {
      clauses.push("status = 'active'");
    } else {
      const status = (searchParams.get('status') || '').trim();
      if (status && status !== 'all') {
        if (status === 'flagged') {
          clauses.push('report_count > 0');
        } else {
          clauses.push('status = ?');
          params.push(status);
        }
      }
    }

    const type = (searchParams.get('type') || '').trim();
    if (type && type !== 'all') {
      clauses.push('type = ?');
      params.push(type);
    }

    const platform = (searchParams.get('platform') || '').trim();
    if (platform && platform !== 'all') {
      clauses.push('platform = ?');
      params.push(platform);
    }

    const category = (searchParams.get('category') || '').trim();
    if (category && category !== 'all') {
      clauses.push('category = ?');
      params.push(category);
    }

    const country = (searchParams.get('country') || '').trim();
    if (country && country !== 'all') {
      clauses.push('country = ?');
      params.push(country);
    }

    const language = (searchParams.get('language') || '').trim();
    if (language && language !== 'all') {
      clauses.push('language = ?');
      params.push(language);
    }

    const verifiedOnly = searchParams.get('verifiedOnly');
    if (verifiedOnly === 'true' || verifiedOnly === '1') {
      clauses.push('verified = 1');
    }

    const q = cleanText(searchParams.get('q') || '', 120);
    if (q) {
      const like = `%${q.toLowerCase()}%`;
      clauses.push(
        '(LOWER(title) LIKE ? OR LOWER(platform) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ? OR LOWER(country) LIKE ? OR LOWER(language) LIKE ? OR LOWER(keywords) LIKE ? OR LOWER(url) LIKE ?)'
      );
      params.push(like, like, like, like, like, like, like, like);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    return { whereSql, params };
  }

  async function handleApi(req, res, parsedUrl, requestId) {
    const pathname = parsedUrl.pathname;
    const method = req.method || 'GET';
    const ip = getClientIp(req, config.trustProxy);

    if (pathname.startsWith('/api/v1/admin/') || pathname.startsWith('/api/v1/auth/')) {
      res.setHeader('Cache-Control', 'no-store');
    }

    if (!isSameOriginMutationAllowed(req)) {
      return sendError(res, 403, 'CSRF_FORBIDDEN', 'Cross-origin state-changing request rejected.');
    }

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      const ct = String(req.headers['content-type'] || '').toLowerCase();
      const hasBody = Number(req.headers['content-length'] || 0) > 0 || Boolean(req.headers['transfer-encoding']);
      if ((ct && !ct.includes('application/json')) || (!ct && hasBody)) {
        return sendError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json.');
      }
    }

    // Health check
    if (method === 'GET' && pathname === '/api/v1/health') {
      const dbOk = db.prepare('SELECT 1 AS ok').get();
      return sendJson(res, 200, {
        success: true,
        data: { status: 'ok', database: dbOk?.ok === 1 ? 'connected' : 'error', requestId }
      });
    }

    // Public directory listings
    if (method === 'GET' && pathname === '/api/v1/listings') {
      const { whereSql, params } = buildFilterQuery(parsedUrl.searchParams, { includeAllStatuses: false });
      const page = Math.max(1, Number.parseInt(parsedUrl.searchParams.get('page') || '1', 10) || 1);
      const limit = Math.min(100, Math.max(1, Number.parseInt(parsedUrl.searchParams.get('limit') || '50', 10) || 50));
      const offset = (page - 1) * limit;

      const totalFiltered = db.prepare(`SELECT COUNT(*) AS count FROM listings ${whereSql}`).get(...params).count;
      const rows = db
        .prepare(
          `SELECT * FROM listings ${whereSql} ORDER BY verified DESC, bump_score DESC, join_clicks DESC, last_checked_at DESC, id DESC LIMIT ? OFFSET ?`
        )
        .all(...params, limit, offset);

      const summary = db
        .prepare(
          `SELECT
            COUNT(*) AS totalActive,
            COUNT(DISTINCT platform) AS platformsCount,
            COUNT(DISTINCT country) AS countriesCount,
            MAX(last_checked_at) AS lastSweep
          FROM listings WHERE status = 'active'`
        )
        .get();

      const facets = {
        countries: db
          .prepare("SELECT DISTINCT country FROM listings WHERE status = 'active' ORDER BY country ASC")
          .all()
          .map((r) => r.country),
        languages: db
          .prepare("SELECT DISTINCT language FROM listings WHERE status = 'active' ORDER BY language ASC")
          .all()
          .map((r) => r.language)
      };

      return sendJson(
        res,
        200,
        {
          success: true,
          data: {
            items: rows.map(serializeListing),
            total: totalFiltered,
            page,
            limit,
            stats: {
              totalActive: summary.totalActive,
              platformsCount: summary.platformsCount,
              countriesCount: summary.countriesCount,
              lastSweep: summary.lastSweep ? formatRelativeTime(summary.lastSweep) : 'N/A'
            },
            facets
          }
        },
        { 'Cache-Control': parsedUrl.searchParams.has('_ts') ? 'no-store' : PUBLIC_API_CACHE }
      );
    }

    // Public submit link
    if (method === 'POST' && pathname === '/api/v1/listings/submit') {
      const rl = submitLimiter.check(`submit:${ip}`);
      if (!rl.allowed) {
        return sendError(
          res,
          429,
          'RATE_LIMITED',
          'Too many submissions. Please try again shortly.',
          null,
          { 'Retry-After': String(rl.retryAfterSeconds) }
        );
      }

      const body = await readJsonBody(req, config.maxBodyBytes);
      const validation = validateListingPayload(body, { isAdmin: false });
      if (!validation.ok) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid listing submission.', validation.errors);
      }

      const existing = db.prepare('SELECT id FROM listings WHERE url = ?').get(validation.data.url);
      if (existing) {
        return sendError(res, 409, 'DUPLICATE_URL', 'This invite link is already listed in the directory.');
      }

      const now = new Date().toISOString();
      const expiresAt = computeExpiryIso(now);
      const result = db
        .prepare(
          `INSERT INTO listings (
            title, platform, type, category, country, state, city, language, keywords,
            url, description, status, verified, report_count,
            last_checked_at, expires_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, 0, ?, ?, ?, ?)`
        )
        .run(
          validation.data.title,
          validation.data.platform,
          validation.data.type,
          validation.data.category,
          validation.data.country,
          validation.data.state,
          validation.data.city,
          validation.data.language,
          validation.data.keywords,
          validation.data.url,
          validation.data.description,
          now,
          expiresAt,
          now,
          now
        );

      const screening = screenSubmission(db, validation.data);
      const created = db.prepare('SELECT * FROM listings WHERE id = ?').get(result.lastInsertRowid);
      const slug = buildListingSlug(created.title, created.id);
      const canonicalPath = buildListingCanonicalPath(slug);
      const seoTitle = `${created.title} — ${created.platform} ${created.type} Link | Join Group Link`;
      const seoDescription = `${created.description} Join this ${created.language} ${created.platform} ${created.type.toLowerCase()} in ${created.category} (${created.country}).`.slice(
        0,
        160
      );
      db.prepare(
        "UPDATE listings SET slug = ?, canonical_path = ?, seo_title = ?, seo_description = ?, index_status = 'noindex', quality_score = ? WHERE id = ?"
      ).run(slug, canonicalPath, seoTitle, seoDescription, screening.qualityScore, created.id);

      const finalCreated = db.prepare('SELECT * FROM listings WHERE id = ?').get(created.id);
      const baseUrl = resolveBaseUrl(req, config) || '';
      const referralUrl = `${baseUrl}/r/${finalCreated.id}`;
      const badgeSnippet = `Featured on JoinGroupLinks.com — Verified Community: ${referralUrl}`;
      writeAuditLog('public', 'SUBMIT_LISTING', 'listing', finalCreated.id, {
        title: finalCreated.title,
        platform: finalCreated.platform,
        riskLevel: screening.riskLevel,
        warnings: screening.warnings
      });

      return sendJson(res, 201, {
        success: true,
        data: {
          listing: serializeListing(finalCreated),
          screening: { riskLevel: screening.riskLevel, qualityScore: screening.qualityScore },
          growthLoop: {
            referralUrl,
            whatsappShareUrl: `https://wa.me/?text=${encodeURIComponent(`Join our ${finalCreated.title} (${finalCreated.platform} ${finalCreated.type}) on JoinGroupLinks.com: ${referralUrl}`)}`,
            badgeSnippet
          },
          message: 'Group link published! Your community is now live in the directory. Share your referral link below to boost its rank.'
        }
      });
    }

    // Public report dead/spam link
    const reportMatch = pathname.match(/^\/api\/v1\/listings\/(\d+)\/report$/);
    if (method === 'POST' && reportMatch) {
      const rl = reportLimiter.check(`report:${ip}`);
      if (!rl.allowed) {
        return sendError(res, 429, 'RATE_LIMITED', 'Too many reports. Please try again shortly.');
      }
      const listingId = Number(reportMatch[1]);
      const listing = db.prepare('SELECT id, title, status FROM listings WHERE id = ?').get(listingId);
      if (!listing) {
        return sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
      }

      const body = await readJsonBody(req, config.maxBodyBytes);
      const reason = cleanText(body?.reason || 'Dead or revoked invite link', 200) || 'Dead or revoked invite link';
      const now = new Date().toISOString();

      db.exec('BEGIN;');
      let updatedReportCount = 0;
      try {
        db.prepare(
          'INSERT INTO reports (listing_id, reason, reporter_ip, status, created_at) VALUES (?, ?, ?, ?, ?)'
        ).run(listingId, reason, ip, 'open', now);
        db.prepare(
          `UPDATE listings
           SET report_count = report_count + 1,
               status = CASE WHEN report_count + 1 >= 3 THEN 'archived' ELSE status END,
               index_status = CASE WHEN report_count + 1 >= 3 THEN 'noindex' ELSE index_status END,
               updated_at = ?
           WHERE id = ?`
        ).run(now, listingId);
        updatedReportCount = db.prepare('SELECT report_count FROM listings WHERE id = ?').get(listingId)?.report_count || 0;
        db.exec('COMMIT;');
      } catch (err) {
        db.exec('ROLLBACK;');
        throw err;
      }

      return sendJson(res, 200, {
        success: true,
        data: { listingId, reported: true, reportCount: updatedReportCount, autoHidden: updatedReportCount >= 3 }
      });
    }

    // Admin referral bump endpoint (boost rank via community shares)
    const bumpMatch = pathname.match(/^\/api\/v1\/listings\/(\d+)\/bump$/);
    if (method === 'POST' && bumpMatch) {
      const listingId = Number(bumpMatch[1]);
      const rl = reportLimiter.check(`bump:${listingId}:${ip}`);
      if (!rl.allowed) {
        return sendError(res, 429, 'RATE_LIMITED', 'Bump already counted recently from this network.');
      }
      const info = db
        .prepare("UPDATE listings SET bump_score = bump_score + 1 WHERE id = ? AND status = 'active'")
        .run(listingId);
      if (info.changes === 0) {
        return sendError(res, 404, 'NOT_FOUND', 'Active listing not found.');
      }
      const nextBump = db.prepare('SELECT bump_score FROM listings WHERE id = ?').get(listingId)?.bump_score || 0;
      return sendJson(res, 200, { success: true, data: { listingId, bumpScore: nextBump } });
    }

    // Public join-click popularity tracking
    const clickMatch = pathname.match(/^\/api\/v1\/listings\/(\d+)\/click$/);
    if (method === 'POST' && clickMatch) {
      const rl = reportLimiter.check(`click:${ip}`);
      if (!rl.allowed) {
        return sendError(res, 429, 'RATE_LIMITED', 'Too many click events.');
      }
      const listingId = Number(clickMatch[1]);
      const info = db
        .prepare(
          `UPDATE listings
           SET join_clicks = join_clicks + 1,
               index_status = CASE WHEN report_count = 0 AND join_clicks + 1 >= 3 THEN 'index' ELSE index_status END
           WHERE id = ? AND status = 'active'`
        )
        .run(listingId);
      if (info.changes === 0) {
        return sendError(res, 404, 'NOT_FOUND', 'Active listing not found.');
      }
      return sendJson(res, 200, { success: true, data: { listingId, counted: true } });
    }

    // Public UGC review submission
    const reviewSubmitMatch = pathname.match(/^\/api\/v1\/listings\/(\d+)\/reviews$/);
    if (method === 'POST' && reviewSubmitMatch) {
      const rl = reportLimiter.check(`review:${ip}`);
      if (!rl.allowed) {
        return sendError(res, 429, 'RATE_LIMITED', 'Too many review submissions. Please wait.');
      }
      const listingId = Number(reviewSubmitMatch[1]);
      const listing = db.prepare("SELECT id, title FROM listings WHERE id = ? AND status = 'active'").get(listingId);
      if (!listing) {
        return sendError(res, 404, 'NOT_FOUND', 'Active listing not found.');
      }

      const body = await readJsonBody(req, config.maxBodyBytes);
      const authorName = cleanText(body?.authorName || '', 50);
      const rating = Number(body?.rating);
      const comment = cleanText(body?.comment || '', 400);

      if (authorName.length < 2) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Name must be at least 2 characters.');
      }
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Rating must be between 1 and 5.');
      }
      if (comment.length < 10) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Review comment must be at least 10 characters.');
      }

      const now = new Date().toISOString();
      const result = db
        .prepare(
          'INSERT INTO reviews (listing_id, author_name, rating, comment, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        )
        .run(listingId, authorName, rating, comment, 'pending', now);

      return sendJson(res, 201, {
        success: true,
        data: {
          reviewId: Number(result.lastInsertRowid),
          status: 'pending',
          message: 'Review submitted for moderation!'
        }
      });
    }

    // Auth status
    if (method === 'GET' && pathname === '/api/v1/auth/status') {
      const adminCount = db.prepare('SELECT COUNT(*) AS count FROM admins').get().count;
      const sessionAdmin = getAuthSession(req);
      return sendJson(res, 200, {
        success: true,
        data: {
          setupRequired: adminCount === 0,
          authenticated: Boolean(sessionAdmin),
          admin: sessionAdmin ? { username: sessionAdmin.username, role: sessionAdmin.role } : null
        }
      });
    }

    // First-run admin setup
    if (method === 'POST' && pathname === '/api/v1/auth/setup') {
      const rl = authLimiter.check(`setup:${ip}`);
      if (!rl.allowed) {
        return sendError(res, 429, 'RATE_LIMITED', 'Too many setup attempts. Please wait and try again.');
      }
      const adminCount = db.prepare('SELECT COUNT(*) AS count FROM admins').get().count;
      if (adminCount > 0) {
        return sendError(res, 409, 'SETUP_COMPLETED', 'Admin account already configured.');
      }
      const body = await readJsonBody(req, config.maxBodyBytes);
      const username = cleanText(body?.username || '', 40).toLowerCase();
      const password = typeof body?.password === 'string' ? body.password : '';

      if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
        return sendError(
          res,
          400,
          'VALIDATION_ERROR',
          'Username must be 3-40 characters (letters, numbers, dot, underscore, hyphen).'
        );
      }
      if (password.length < 8 || password.length > 128) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Password must be between 8 and 128 characters.');
      }

      const passwordHash = hashPassword(password);
      db.prepare('INSERT INTO admins (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)').run(
        username,
        passwordHash,
        'admin',
        new Date().toISOString()
      );
      writeAuditLog(username, 'ADMIN_SETUP', 'admin', username, {});

      const token = signSessionToken({ username, role: 'admin' }, config.sessionSecret, config.sessionTtlMs);
      const cookie = buildSessionCookie(token, {
        maxAgeSeconds: config.sessionTtlMs / 1000,
        secure: config.cookieSecure
      });

      return sendJson(
        res,
        201,
        {
          success: true,
          data: { authenticated: true, admin: { username, role: 'admin' } }
        },
        { 'Set-Cookie': cookie }
      );
    }

    // Admin login
    if (method === 'POST' && pathname === '/api/v1/auth/login') {
      const rl = authLimiter.check(`login:${ip}`);
      if (!rl.allowed) {
        return sendError(res, 429, 'RATE_LIMITED', 'Too many login attempts. Please wait and try again.');
      }

      const body = await readJsonBody(req, config.maxBodyBytes);
      const username = cleanText(body?.username || '', 40).toLowerCase();
      const password = typeof body?.password === 'string' ? body.password : '';

      const admin = db.prepare('SELECT id, username, password_hash, role FROM admins WHERE username = ?').get(username);
      const validPass = admin ? verifyPassword(password, admin.password_hash) : dummyVerifyPassword(password);
      if (!admin || !validPass) {
        return sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid username or password.');
      }

      const token = signSessionToken({ username: admin.username, role: admin.role }, config.sessionSecret, config.sessionTtlMs);
      const cookie = buildSessionCookie(token, {
        maxAgeSeconds: config.sessionTtlMs / 1000,
        secure: config.cookieSecure
      });
      writeAuditLog(admin.username, 'ADMIN_LOGIN', 'admin', admin.username, { ip });

      return sendJson(
        res,
        200,
        {
          success: true,
          data: { authenticated: true, admin: { username: admin.username, role: admin.role } }
        },
        { 'Set-Cookie': cookie }
      );
    }

    // Admin logout
    if (method === 'POST' && pathname === '/api/v1/auth/logout') {
      const sessionAdmin = getAuthSession(req);
      if (sessionAdmin) {
        if (sessionAdmin.tokenPayload?.jti) {
          db.prepare('DELETE FROM revoked_tokens WHERE expires_at < ?').run(Date.now());
          db.prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)').run(
            sessionAdmin.tokenPayload.jti,
            sessionAdmin.tokenPayload.exp
          );
        }
        writeAuditLog(sessionAdmin.username, 'ADMIN_LOGOUT', 'admin', sessionAdmin.username, {});
      }
      const expiredCookie = buildSessionCookie('', { maxAgeSeconds: 0, secure: config.cookieSecure });
      return sendJson(res, 200, { success: true, data: { authenticated: false } }, { 'Set-Cookie': expiredCookie });
    }

    // All /api/v1/admin/* endpoints require authenticated admin session
    if (pathname.startsWith('/api/v1/admin/')) {
      const admin = getAuthSession(req);
      if (!admin) {
        return sendError(res, 401, 'UNAUTHORIZED', 'Admin authentication required.');
      }

      // Admin dashboard stats
      if (method === 'GET' && pathname === '/api/v1/admin/stats') {
        const stats = db
          .prepare(
            `SELECT
              COUNT(*) AS total,
              SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
              SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
              SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
              SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS archived,
              SUM(CASE WHEN verified = 1 AND status = 'active' THEN 1 ELSE 0 END) AS verified,
              SUM(CASE WHEN report_count > 0 THEN 1 ELSE 0 END) AS flagged
            FROM listings`
          )
          .get();

        const openReports = db.prepare("SELECT COUNT(*) AS count FROM reports WHERE status = 'open'").get().count;

        return sendJson(res, 200, {
          success: true,
          data: {
            total: stats.total || 0,
            active: stats.active || 0,
            pending: stats.pending || 0,
            rejected: stats.rejected || 0,
            archived: stats.archived || 0,
            verified: stats.verified || 0,
            flagged: stats.flagged || 0,
            openReports: openReports || 0
          }
        });
      }

      // Admin list all listings
      if (method === 'GET' && pathname === '/api/v1/admin/listings') {
        const { whereSql, params } = buildFilterQuery(parsedUrl.searchParams, { includeAllStatuses: true });
        const page = Math.max(1, Number.parseInt(parsedUrl.searchParams.get('page') || '1', 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(parsedUrl.searchParams.get('limit') || '25', 10) || 25));
        const offset = (page - 1) * limit;

        const sortParam = parsedUrl.searchParams.get('sort') || 'updated_desc';
        let orderBy = 'updated_at DESC, id DESC';
        if (sortParam === 'reports_desc') orderBy = 'report_count DESC, updated_at DESC';
        if (sortParam === 'title_asc') orderBy = 'LOWER(title) ASC';
        if (sortParam === 'oldest') orderBy = 'created_at ASC';

        const total = db.prepare(`SELECT COUNT(*) AS count FROM listings ${whereSql}`).get(...params).count;
        const rows = db
          .prepare(`SELECT * FROM listings ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
          .all(...params, limit, offset);

        return sendJson(res, 200, {
          success: true,
          data: {
            items: rows.map(serializeListing),
            total,
            page,
            limit
          }
        });
      }

      // Admin create listing
      if (method === 'POST' && pathname === '/api/v1/admin/listings') {
        const body = await readJsonBody(req, config.maxBodyBytes);
        const validation = validateListingPayload(body, { isAdmin: true });
        if (!validation.ok) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid listing data.', validation.errors);
        }

        const existing = db.prepare('SELECT id FROM listings WHERE url = ?').get(validation.data.url);
        if (existing) {
          return sendError(res, 409, 'DUPLICATE_URL', 'A listing with this invite URL already exists.');
        }

        const now = new Date().toISOString();
        const expiresAt = computeExpiryIso(now);
        const result = db
          .prepare(
            `INSERT INTO listings (
              title, platform, type, category, country, state, city, language, keywords,
              url, description, status, verified, report_count,
              last_checked_at, expires_at, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`
          )
          .run(
            validation.data.title,
            validation.data.platform,
            validation.data.type,
            validation.data.category,
            validation.data.country,
            validation.data.state,
            validation.data.city,
            validation.data.language,
            validation.data.keywords,
            validation.data.url,
            validation.data.description,
            validation.data.status,
            validation.data.verified,
            now,
            expiresAt,
            now,
            now
          );

        const created = db.prepare('SELECT * FROM listings WHERE id = ?').get(result.lastInsertRowid);
        const slug = buildListingSlug(created.title, created.id);
        const canonicalPath = buildListingCanonicalPath(slug);
        const seoTitle = cleanText(body?.seoTitle || '', 160) || `${created.title} — ${created.platform} ${created.type} Link | Join Group Link`;
        const seoDescription =
          cleanText(body?.seoDescription || '', 200) ||
          `${created.description} Join this ${created.language} ${created.platform} ${created.type.toLowerCase()} in ${created.category} (${created.country}).`.slice(
            0,
            160
          );
        const indexStatus = body?.indexStatus === 'noindex' ? 'noindex' : 'index';
        const qualityScore = computeListingQualityScore(created);
        db.prepare(
          'UPDATE listings SET slug = ?, canonical_path = ?, seo_title = ?, seo_description = ?, index_status = ?, quality_score = ? WHERE id = ?'
        ).run(slug, canonicalPath, seoTitle, seoDescription, indexStatus, qualityScore, created.id);

        const finalCreated = db.prepare('SELECT * FROM listings WHERE id = ?').get(created.id);
        writeAuditLog(admin.username, 'CREATE_LISTING', 'listing', finalCreated.id, {
          title: finalCreated.title,
          status: finalCreated.status
        });

        return sendJson(res, 201, {
          success: true,
          data: { listing: serializeListing(finalCreated) }
        });
      }

      // Admin bulk actions
      if (method === 'POST' && pathname === '/api/v1/admin/listings/bulk') {
        const body = await readJsonBody(req, config.maxBodyBytes);
        const action = cleanText(body?.action || '', 30);
        const ids = Array.isArray(body?.ids)
          ? [...new Set(body.ids.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0))]
          : [];

        if (ids.length === 0 || ids.length > 100) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Select between 1 and 100 valid listing IDs.');
        }

        const allowedActions = ['approve', 'reject', 'archive', 'verify', 'unverify', 'clearReports', 'delete'];
        if (!allowedActions.includes(action)) {
          return sendError(res, 400, 'VALIDATION_ERROR', `Invalid bulk action: ${action}`);
        }

        const placeholders = ids.map(() => '?').join(', ');
        const now = new Date().toISOString();
        const nextExpiry = computeExpiryIso(now);
        let affected = 0;

        db.exec('BEGIN;');
        try {
          if (action === 'approve') {
            affected = db
              .prepare(`UPDATE listings SET status = 'active', last_checked_at = ?, expires_at = ?, updated_at = ? WHERE id IN (${placeholders})`)
              .run(now, nextExpiry, now, ...ids).changes;
          } else if (action === 'reject') {
            affected = db
              .prepare(`UPDATE listings SET status = 'rejected', updated_at = ? WHERE id IN (${placeholders})`)
              .run(now, ...ids).changes;
          } else if (action === 'archive') {
            affected = db
              .prepare(`UPDATE listings SET status = 'archived', updated_at = ? WHERE id IN (${placeholders})`)
              .run(now, ...ids).changes;
          } else if (action === 'verify') {
            affected = db
              .prepare(`UPDATE listings SET verified = 1, last_checked_at = ?, expires_at = ?, updated_at = ? WHERE id IN (${placeholders})`)
              .run(now, nextExpiry, now, ...ids).changes;
          } else if (action === 'unverify') {
            affected = db
              .prepare(`UPDATE listings SET verified = 0, updated_at = ? WHERE id IN (${placeholders})`)
              .run(now, ...ids).changes;
          } else if (action === 'clearReports') {
            db.prepare(`UPDATE reports SET status = 'resolved' WHERE listing_id IN (${placeholders})`).run(...ids);
            affected = db
              .prepare(`UPDATE listings SET report_count = 0, last_checked_at = ?, expires_at = ?, updated_at = ? WHERE id IN (${placeholders})`)
              .run(now, nextExpiry, now, ...ids).changes;
          } else if (action === 'delete') {
            affected = db.prepare(`DELETE FROM listings WHERE id IN (${placeholders})`).run(...ids).changes;
          }
          db.exec('COMMIT;');
        } catch (err) {
          db.exec('ROLLBACK;');
          throw err;
        }

        writeAuditLog(admin.username, `BULK_${action.toUpperCase()}`, 'listing', ids.join(','), { affected });

        return sendJson(res, 200, {
          success: true,
          data: { action, affected }
        });
      }

      // Admin audit logs
      if (method === 'GET' && pathname === '/api/v1/admin/audit-logs') {
        const limit = Math.min(100, Math.max(1, Number.parseInt(parsedUrl.searchParams.get('limit') || '30', 10) || 30));
        const logs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?').all(limit);
        return sendJson(res, 200, {
          success: true,
          data: {
            items: logs.map((l) => ({
              id: l.id,
              actor: l.actor,
              action: l.action,
              entityType: l.entity_type,
              entityId: l.entity_id,
              details: l.details ? JSON.parse(l.details) : {},
              createdAt: l.created_at
            }))
          }
        });
      }

      // Single listing CRUD by ID
      const listingIdMatch = pathname.match(/^\/api\/v1\/admin\/listings\/(\d+)$/);
      if (listingIdMatch) {
        const id = Number(listingIdMatch[1]);
        const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
        if (!existing) {
          return sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
        }

        if (method === 'GET') {
          const reports = db
            .prepare('SELECT id, reason, status, created_at FROM reports WHERE listing_id = ? ORDER BY id DESC LIMIT 20')
            .all(id);
          return sendJson(res, 200, {
            success: true,
            data: { listing: serializeListing(existing), reports }
          });
        }

        if (method === 'PUT') {
          const body = await readJsonBody(req, config.maxBodyBytes);
          const validation = validateListingPayload(body, { isAdmin: true });
          if (!validation.ok) {
            return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid listing update.', validation.errors);
          }

          const duplicate = db.prepare('SELECT id FROM listings WHERE url = ? AND id != ?').get(validation.data.url, id);
          if (duplicate) {
            return sendError(res, 409, 'DUPLICATE_URL', 'Another listing already uses this invite URL.');
          }

          const now = new Date().toISOString();
          const nextExpiry = computeExpiryIso(now);
          const clearReports = Boolean(body?.clearReports);
          const nextSlug = buildListingSlug(validation.data.title, id);
          const nextCanonicalPath = buildListingCanonicalPath(nextSlug);
          const nextSeoTitle =
            cleanText(body?.seoTitle || '', 160) ||
            `${validation.data.title} — ${validation.data.platform} ${validation.data.type} Link | Join Group Link`;
          const nextSeoDescription =
            cleanText(body?.seoDescription || '', 200) ||
            `${validation.data.description} Join this ${validation.data.language} ${validation.data.platform} ${validation.data.type.toLowerCase()} in ${validation.data.category} (${validation.data.country}).`.slice(
              0,
              160
            );
          const nextIndexStatus = body?.indexStatus === 'noindex' ? 'noindex' : 'index';
          const nextQualityScore = computeListingQualityScore({
            ...validation.data,
            report_count: clearReports ? 0 : existing.report_count
          });

          db.exec('BEGIN;');
          try {
            db.prepare(
              `UPDATE listings
              SET title = ?, slug = ?, canonical_path = ?, seo_title = ?, seo_description = ?,
                  index_status = ?, quality_score = ?,
                  platform = ?, type = ?, category = ?, country = ?, state = ?, city = ?, language = ?, keywords = ?,
                  url = ?, description = ?, status = ?, verified = ?,
                  report_count = CASE WHEN ? THEN 0 ELSE report_count END,
                  last_checked_at = ?, expires_at = ?, updated_at = ?
              WHERE id = ?`
            ).run(
              validation.data.title,
              nextSlug,
              nextCanonicalPath,
              nextSeoTitle,
              nextSeoDescription,
              nextIndexStatus,
              nextQualityScore,
              validation.data.platform,
              validation.data.type,
              validation.data.category,
              validation.data.country,
              validation.data.state,
              validation.data.city,
              validation.data.language,
              validation.data.keywords,
              validation.data.url,
              validation.data.description,
              validation.data.status,
              validation.data.verified,
              clearReports ? 1 : 0,
              now,
              nextExpiry,
              now,
              id
            );
            if (clearReports) {
              db.prepare("UPDATE reports SET status = 'resolved' WHERE listing_id = ?").run(id);
            }
            db.exec('COMMIT;');
          } catch (err) {
            db.exec('ROLLBACK;');
            throw err;
          }

          const updated = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
          writeAuditLog(admin.username, 'UPDATE_LISTING', 'listing', id, {
            title: updated.title,
            status: updated.status,
            verified: Boolean(updated.verified)
          });

          return sendJson(res, 200, {
            success: true,
            data: { listing: serializeListing(updated) }
          });
        }

        if (method === 'DELETE') {
          db.prepare('DELETE FROM listings WHERE id = ?').run(id);
          writeAuditLog(admin.username, 'DELETE_LISTING', 'listing', id, { title: existing.title });
          return sendJson(res, 200, {
            success: true,
            data: { deleted: true, id }
          });
        }
      }

      // Admin quick status patch
      const statusMatch = pathname.match(/^\/api\/v1\/admin\/listings\/(\d+)\/status$/);
      if (method === 'PATCH' && statusMatch) {
        const id = Number(statusMatch[1]);
        const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
        if (!existing) {
          return sendError(res, 404, 'NOT_FOUND', 'Listing not found.');
        }

        const body = await readJsonBody(req, config.maxBodyBytes);
        const action = cleanText(body?.action || '', 30);
        const now = new Date().toISOString();
        const nextExpiry = computeExpiryIso(now);

        if (action === 'approve') {
          db.prepare("UPDATE listings SET status = 'active', last_checked_at = ?, expires_at = ?, updated_at = ? WHERE id = ?").run(now, nextExpiry, now, id);
        } else if (action === 'reject') {
          db.prepare("UPDATE listings SET status = 'rejected', updated_at = ? WHERE id = ?").run(now, id);
        } else if (action === 'archive') {
          db.prepare("UPDATE listings SET status = 'archived', updated_at = ? WHERE id = ?").run(now, id);
        } else if (action === 'verify') {
          db.prepare("UPDATE listings SET verified = 1, index_status = 'index', last_checked_at = ?, expires_at = ?, updated_at = ? WHERE id = ?").run(now, nextExpiry, now, id);
        } else if (action === 'unverify') {
          db.prepare('UPDATE listings SET verified = 0, updated_at = ? WHERE id = ?').run(now, id);
        } else if (action === 'markChecked') {
          db.prepare('UPDATE listings SET last_checked_at = ?, expires_at = ?, updated_at = ? WHERE id = ?').run(now, nextExpiry, now, id);
        } else if (action === 'clearReports') {
          db.exec('BEGIN;');
          try {
            db.prepare("UPDATE reports SET status = 'resolved' WHERE listing_id = ?").run(id);
            db.prepare('UPDATE listings SET report_count = 0, last_checked_at = ?, expires_at = ?, updated_at = ? WHERE id = ?').run(now, nextExpiry, now, id);
            db.exec('COMMIT;');
          } catch (err) {
            db.exec('ROLLBACK;');
            throw err;
          }
        } else {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Unsupported status action.');
        }

        const updated = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
        writeAuditLog(admin.username, `PATCH_${action.toUpperCase()}`, 'listing', id, { title: updated.title });

        return sendJson(res, 200, {
          success: true,
          data: { listing: serializeListing(updated) }
        });
      }

      // --- ADMIN SEO PAGES & KEYWORD MAPPING ---
      if (method === 'GET' && pathname === '/api/v1/admin/seo/pages') {
        const rows = db.prepare('SELECT * FROM seo_pages ORDER BY id ASC').all();
        const items = rows.map((p) => {
          const evalRes = evaluatePageIndexability(db, p);
          return {
            id: p.id,
            slugPath: p.slug_path,
            pageType: p.page_type,
            country: p.country || '',
            state: p.state || '',
            city: p.city || '',
            language: p.language || '',
            category: p.category || '',
            platform: p.platform || '',
            listingType: p.listing_type || '',
            primaryKeyword: p.primary_keyword,
            secondaryKeywords: p.secondary_keywords,
            seoTitle: p.seo_title,
            metaDescription: p.meta_description,
            h1: p.h1,
            geoAnswer: p.geo_answer || '',
            introCopy: p.intro_copy,
            faqJson: p.faq_json,
            minListingsThreshold: p.min_listings_threshold,
            indexStatus: p.index_status,
            indexable: evalRes.indexable,
            indexabilityReason: evalRes.reason,
            matchingCount: evalRes.matchingCount,
            impressions: p.impressions,
            clicks: p.clicks,
            avgPosition: p.avg_position,
            updatedAt: p.updated_at
          };
        });
        return sendJson(res, 200, { success: true, data: { items } });
      }

      if (method === 'POST' && pathname === '/api/v1/admin/seo/pages') {
        const body = await readJsonBody(req, config.maxBodyBytes);
        const slugPath = normalizeSeoPath(cleanText(body?.slugPath || '', 120));
        const pageType = cleanText(body?.pageType || 'category', 20);
        const primaryKeyword = cleanText(body?.primaryKeyword || '', 120);
        const seoTitle = cleanText(body?.seoTitle || '', 160);
        const metaDescription = cleanText(body?.metaDescription || '', 200);
        const h1 = cleanText(body?.h1 || '', 120);

        if (slugPath === '/' || !/^\/[a-z0-9-/]+\/$/.test(slugPath)) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Slug path must use lowercase letters, numbers, hyphens, and slashes (e.g. /india/tamil/).');
        }
        if (!['country', 'state', 'city', 'language', 'category', 'platform', 'intent'].includes(pageType)) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid pageType.');
        }
        if (primaryKeyword.length < 3 || seoTitle.length < 5 || metaDescription.length < 10 || h1.length < 3) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Primary keyword, H1, SEO title, and meta description are required.');
        }

        const existing = db.prepare('SELECT id FROM seo_pages WHERE slug_path = ?').get(slugPath);
        if (existing) {
          return sendError(res, 409, 'DUPLICATE_SLUG', 'An SEO landing page with this slug path already exists.');
        }

        const threshold = Math.max(1, Number.parseInt(body?.minListingsThreshold ?? '5', 10) || 5);
        const indexStatus = ['auto', 'index', 'noindex'].includes(body?.indexStatus) ? body.indexStatus : 'auto';
        const faqJson = validateFaqJson(body?.faqJson);
        if (faqJson === null) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'faqJson must be a valid JSON array of { q, a } objects.');
        }
        const now = new Date().toISOString();

        const resInsert = db
          .prepare(
            `INSERT INTO seo_pages (
              slug_path, page_type, country, state, city, language, category, platform, listing_type,
              primary_keyword, secondary_keywords, seo_title, meta_description, h1, geo_answer, intro_copy,
              faq_json, min_listings_threshold, index_status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            slugPath,
            pageType,
            cleanText(body?.country || '', 60) || null,
            cleanText(body?.state || '', 60) || null,
            cleanText(body?.city || '', 60) || null,
            cleanText(body?.language || '', 40) || null,
            cleanText(body?.category || '', 60) || null,
            cleanText(body?.platform || '', 40) || null,
            cleanText(body?.listingType || '', 20) || null,
            primaryKeyword,
            cleanText(body?.secondaryKeywords || '', 300),
            seoTitle,
            metaDescription,
            h1,
            cleanText(body?.geoAnswer || '', 500),
            cleanText(body?.introCopy || '', 800),
            faqJson,
            threshold,
            indexStatus,
            now,
            now
          );

        writeAuditLog(admin.username, 'CREATE_SEO_PAGE', 'seo_page', resInsert.lastInsertRowid, { slugPath });
        return sendJson(res, 201, { success: true, data: { id: Number(resInsert.lastInsertRowid), slugPath } });
      }

      const seoPageDraftMatch = pathname.match(/^\/api\/v1\/admin\/seo\/pages\/(\d+)\/generate-draft$/);
      if (method === 'POST' && seoPageDraftMatch) {
        const page = db.prepare('SELECT * FROM seo_pages WHERE id = ?').get(Number(seoPageDraftMatch[1]));
        if (!page) return sendError(res, 404, 'NOT_FOUND', 'SEO page not found.');
        const draft = generateSeoDraftForPage(db, page);
        return sendJson(res, 200, { success: true, data: { draft } });
      }

      const seoPageIdMatch = pathname.match(/^\/api\/v1\/admin\/seo\/pages\/(\d+)$/);
      if (seoPageIdMatch) {
        const id = Number(seoPageIdMatch[1]);
        const existing = db.prepare('SELECT * FROM seo_pages WHERE id = ?').get(id);
        if (!existing) return sendError(res, 404, 'NOT_FOUND', 'SEO page not found.');

        if (method === 'PUT') {
          const body = await readJsonBody(req, config.maxBodyBytes);
          const slugPath = normalizeSeoPath(cleanText(body?.slugPath || existing.slug_path, 120));
          const pageType = cleanText(body?.pageType || existing.page_type, 20);
          const primaryKeyword = cleanText(body?.primaryKeyword || existing.primary_keyword, 120);
          const seoTitle = cleanText(body?.seoTitle || existing.seo_title, 160);
          const metaDescription = cleanText(body?.metaDescription || existing.meta_description, 200);
          const h1 = cleanText(body?.h1 || existing.h1, 120);
          const threshold = Math.max(1, Number.parseInt(body?.minListingsThreshold ?? existing.min_listings_threshold, 10) || 3);
          const indexStatus = ['auto', 'index', 'noindex'].includes(body?.indexStatus) ? body.indexStatus : existing.index_status;
          const faqJson = body?.faqJson !== undefined ? validateFaqJson(body.faqJson) : existing.faq_json;
          if (faqJson === null) {
            return sendError(res, 400, 'VALIDATION_ERROR', 'faqJson must be a valid JSON array of { q, a } objects.');
          }

          const dup = db.prepare('SELECT id FROM seo_pages WHERE slug_path = ? AND id != ?').get(slugPath, id);
          if (dup) return sendError(res, 409, 'DUPLICATE_SLUG', 'Another SEO page uses this slug path.');

          const now = new Date().toISOString();
          db.prepare(
            `UPDATE seo_pages SET
              slug_path = ?, page_type = ?, country = ?, state = ?, city = ?, language = ?, category = ?, platform = ?, listing_type = ?,
              primary_keyword = ?, secondary_keywords = ?, seo_title = ?, meta_description = ?, h1 = ?,
              geo_answer = ?, intro_copy = ?, faq_json = ?, min_listings_threshold = ?, index_status = ?, updated_at = ?
            WHERE id = ?`
          ).run(
            slugPath,
            pageType,
            cleanText(body?.country ?? existing.country ?? '', 60) || null,
            cleanText(body?.state ?? existing.state ?? '', 60) || null,
            cleanText(body?.city ?? existing.city ?? '', 60) || null,
            cleanText(body?.language ?? existing.language ?? '', 40) || null,
            cleanText(body?.category ?? existing.category ?? '', 60) || null,
            cleanText(body?.platform ?? existing.platform ?? '', 40) || null,
            cleanText(body?.listingType ?? existing.listing_type ?? '', 20) || null,
            primaryKeyword,
            cleanText(body?.secondaryKeywords ?? existing.secondary_keywords ?? '', 300),
            seoTitle,
            metaDescription,
            h1,
            cleanText(body?.geoAnswer ?? existing.geo_answer ?? '', 500),
            cleanText(body?.introCopy ?? existing.intro_copy ?? '', 800),
            faqJson,
            threshold,
            indexStatus,
            now,
            id
          );

          writeAuditLog(admin.username, 'UPDATE_SEO_PAGE', 'seo_page', id, { slugPath, indexStatus });
          return sendJson(res, 200, { success: true, data: { id, slugPath } });
        }

        if (method === 'DELETE') {
          db.prepare('DELETE FROM seo_pages WHERE id = ?').run(id);
          writeAuditLog(admin.username, 'DELETE_SEO_PAGE', 'seo_page', id, { slugPath: existing.slug_path });
          return sendJson(res, 200, { success: true, data: { deleted: true, id } });
        }
      }

      // --- 50 SEO + GEO CONTENT TOPICS ROADMAP ---
      if (method === 'GET' && pathname === '/api/v1/admin/seo/topics') {
        const cluster = cleanText(parsedUrl.searchParams.get('cluster') || '', 80);
        const statusFilter = cleanText(parsedUrl.searchParams.get('status') || '', 20);
        const clauses = [];
        const params = [];
        if (cluster && cluster !== 'all') {
          clauses.push('cluster = ?');
          params.push(cluster);
        }
        if (statusFilter && statusFilter !== 'all') {
          clauses.push('status = ?');
          params.push(statusFilter);
        }
        const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
        const items = db.prepare(`SELECT * FROM content_topics ${whereSql} ORDER BY topic_number ASC`).all(...params);
        return sendJson(res, 200, { success: true, data: { items } });
      }

      const topicDraftMatch = pathname.match(/^\/api\/v1\/admin\/seo\/topics\/(\d+)\/draft$/);
      if (method === 'POST' && topicDraftMatch) {
        const topic = db.prepare('SELECT * FROM content_topics WHERE id = ?').get(Number(topicDraftMatch[1]));
        if (!topic) return sendError(res, 404, 'NOT_FOUND', 'Content topic not found.');
        const { article, alreadyExists } = generateGeoDraftFromTopic(db, topic);
        writeAuditLog(admin.username, 'GENERATE_TOPIC_DRAFT', 'article', article.id, {
          topicNumber: topic.topic_number,
          slug: article.slug
        });
        return sendJson(res, alreadyExists ? 200 : 201, {
          success: true,
          data: { article, alreadyExists }
        });
      }

      // --- CONTENT QUALITY DASHBOARD ---
      if (method === 'GET' && pathname === '/api/v1/admin/seo/quality') {
        const report = getContentQualityReport(db);
        return sendJson(res, 200, { success: true, data: report });
      }

      // --- LINK FRESHNESS & BROKEN LINK CHECKER SWEEP ---
      if (method === 'POST' && pathname === '/api/v1/admin/seo/link-sweep') {
        const body = await readJsonBody(req, config.maxBodyBytes);
        const prunedCount = pruneExpiredListings(db);
        const sweep = await runLinkSweep(db, {
          listingId: body?.listingId ? Number(body.listingId) : null,
          limit: body?.limit ? Number(body.limit) : 15,
          fetchFn: config.linkCheckFetchFn || globalThis.fetch
        });
        writeAuditLog(admin.username, 'RUN_LINK_SWEEP', 'listing', body?.listingId || 'batch', {
          checkedCount: sweep.checkedCount,
          brokenCount: sweep.brokenCount,
          prunedCount
        });
        return sendJson(res, 200, { success: true, data: { ...sweep, prunedCount } });
      }

      // --- 6-MONTH EXPIRY RETENTION PRUNE ---
      if (method === 'POST' && pathname === '/api/v1/admin/seo/prune-expired') {
        const deletedCount = pruneExpiredListings(db);
        writeAuditLog(admin.username, 'PRUNE_EXPIRED_LISTINGS', 'listing', 'batch', { deletedCount });
        return sendJson(res, 200, { success: true, data: { deletedCount } });
      }

      // --- GOOGLE SEARCH CONSOLE METRICS IMPORT ---
      if (method === 'POST' && pathname === '/api/v1/admin/seo/gsc-import') {
        const body = await readJsonBody(req, config.maxBodyBytes);
        const rows = Array.isArray(body?.rows) ? body.rows : [];
        if (rows.length === 0 || rows.length > 500) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Provide between 1 and 500 GSC metric rows.');
        }

        const updateStmt = db.prepare(
          'UPDATE seo_pages SET impressions = ?, clicks = ?, avg_position = ?, updated_at = ? WHERE slug_path = ?'
        );
        const now = new Date().toISOString();
        let updatedCount = 0;

        db.exec('BEGIN;');
        try {
          for (const row of rows) {
            let rawPath = cleanText(row?.urlPath || '', 200);
            if (!rawPath) continue;
            if (rawPath.startsWith('https://') || rawPath.startsWith('http://')) {
              try {
                rawPath = new URL(rawPath).pathname;
              } catch {
                continue;
              }
            }
            const slugPath = normalizeSeoPath(rawPath);
            const impressions = Math.max(0, Number.parseInt(row?.impressions ?? '0', 10) || 0);
            const clicks = Math.max(0, Number.parseInt(row?.clicks ?? '0', 10) || 0);
            const avgPosition = Math.max(0, Number.parseFloat(row?.avgPosition ?? '0') || 0);
            const info = updateStmt.run(impressions, clicks, avgPosition, now, slugPath);
            if (info.changes > 0) updatedCount += 1;
          }
          db.exec('COMMIT;');
        } catch (err) {
          db.exec('ROLLBACK;');
          throw err;
        }

        writeAuditLog(admin.username, 'GSC_METRICS_IMPORT', 'seo_page', 'batch', { updatedCount });
        return sendJson(res, 200, { success: true, data: { updatedCount } });
      }

      // --- EDITORIAL ARTICLES CMS ---
      if (method === 'GET' && pathname === '/api/v1/admin/articles') {
        const items = db.prepare('SELECT * FROM articles ORDER BY updated_at DESC, id DESC').all();
        return sendJson(res, 200, { success: true, data: { items } });
      }

      if (method === 'POST' && pathname === '/api/v1/admin/articles') {
        const body = await readJsonBody(req, config.maxBodyBytes);
        const title = cleanText(body?.title || '', 160);
        const slug = slugify(body?.slug || title).slice(0, 100);
        const seoTitle = cleanText(body?.seoTitle || title, 160);
        const metaDescription = cleanText(body?.metaDescription || body?.excerpt || '', 200);
        const excerpt = cleanText(body?.excerpt || '', 300);
        const bodyMarkdown = typeof body?.bodyMarkdown === 'string' ? body.bodyMarkdown.trim().slice(0, 20000) : '';
        const category = cleanText(body?.category || 'Guides', 60);
        const author = cleanText(body?.author || 'Editorial Team', 60);
        const status = ['draft', 'published', 'archived'].includes(body?.status) ? body.status : 'draft';
        const geoAnswer = cleanText(body?.geoAnswer || '', 500);
        const faqJson = body?.faqJson !== undefined ? validateFaqJson(body.faqJson) : '[]';
        if (faqJson === null) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'faqJson must be a valid JSON array of { q, a } objects.');
        }

        if (title.length < 5 || excerpt.length < 10 || bodyMarkdown.length < 20) {
          return sendError(res, 400, 'VALIDATION_ERROR', 'Title, excerpt, and article content are required.');
        }

        const dup = db.prepare('SELECT id FROM articles WHERE slug = ?').get(slug);
        if (dup) return sendError(res, 409, 'DUPLICATE_SLUG', 'An article with this slug already exists.');

        const now = new Date().toISOString();
        const publishedAt = status === 'published' ? now : null;
        const result = db
          .prepare(
            `INSERT INTO articles (slug, title, seo_title, meta_description, excerpt, body_markdown, category, author, status, geo_answer, faq_json, published_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(slug, title, seoTitle, metaDescription, excerpt, bodyMarkdown, category, author, status, geoAnswer, faqJson, publishedAt, now, now);

        const created = db.prepare('SELECT * FROM articles WHERE id = ?').get(result.lastInsertRowid);
        db.prepare('UPDATE content_topics SET status = ?, article_id = ?, updated_at = ? WHERE target_slug = ?').run(
          status === 'published' ? 'published' : 'drafted',
          created.id,
          now,
          slug
        );
        writeAuditLog(admin.username, 'CREATE_ARTICLE', 'article', created.id, { slug, status });
        return sendJson(res, 201, { success: true, data: { article: created } });
      }

      const articleIdMatch = pathname.match(/^\/api\/v1\/admin\/articles\/(\d+)$/);
      if (articleIdMatch) {
        const id = Number(articleIdMatch[1]);
        const existing = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
        if (!existing) return sendError(res, 404, 'NOT_FOUND', 'Article not found.');

        if (method === 'PUT') {
          const body = await readJsonBody(req, config.maxBodyBytes);
          const title = cleanText(body?.title || existing.title, 160);
          const slug = slugify(body?.slug || existing.slug).slice(0, 100);
          const seoTitle = cleanText(body?.seoTitle || title, 160);
          const metaDescription = cleanText(body?.metaDescription || existing.meta_description, 200);
          const excerpt = cleanText(body?.excerpt || existing.excerpt, 300);
          const bodyMarkdown = typeof body?.bodyMarkdown === 'string' ? body.bodyMarkdown.trim().slice(0, 20000) : existing.body_markdown;
          const category = cleanText(body?.category || existing.category, 60);
          const author = cleanText(body?.author || existing.author, 60);
          const status = ['draft', 'published', 'archived'].includes(body?.status) ? body.status : existing.status;
          const geoAnswer = body?.geoAnswer !== undefined ? cleanText(body.geoAnswer || '', 500) : existing.geo_answer || '';
          const faqJson = body?.faqJson !== undefined ? validateFaqJson(body.faqJson) : existing.faq_json || '[]';
          if (faqJson === null) {
            return sendError(res, 400, 'VALIDATION_ERROR', 'faqJson must be a valid JSON array of { q, a } objects.');
          }

          const dup = db.prepare('SELECT id FROM articles WHERE slug = ? AND id != ?').get(slug, id);
          if (dup) return sendError(res, 409, 'DUPLICATE_SLUG', 'Another article uses this slug.');

          const now = new Date().toISOString();
          const publishedAt = status === 'published' ? (existing.published_at || now) : existing.published_at;
          db.prepare(
            `UPDATE articles SET slug = ?, title = ?, seo_title = ?, meta_description = ?, excerpt = ?, body_markdown = ?, category = ?, author = ?, status = ?, geo_answer = ?, faq_json = ?, published_at = ?, updated_at = ?
             WHERE id = ?`
          ).run(slug, title, seoTitle, metaDescription, excerpt, bodyMarkdown, category, author, status, geoAnswer, faqJson, publishedAt, now, id);

          const updated = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
          db.prepare('UPDATE content_topics SET status = ?, updated_at = ? WHERE article_id = ? OR target_slug = ?').run(
            status === 'published' ? 'published' : 'drafted',
            now,
            id,
            slug
          );
          writeAuditLog(admin.username, 'UPDATE_ARTICLE', 'article', id, { slug, status });
          return sendJson(res, 200, { success: true, data: { article: updated } });
        }

        if (method === 'DELETE') {
          db.prepare('DELETE FROM articles WHERE id = ?').run(id);
          db.prepare("UPDATE content_topics SET status = 'planned', article_id = NULL WHERE article_id = ?").run(id);
          writeAuditLog(admin.username, 'DELETE_ARTICLE', 'article', id, { slug: existing.slug });
          return sendJson(res, 200, { success: true, data: { deleted: true, id } });
        }
      }

      // --- UGC REVIEWS MODERATION ---
      if (method === 'GET' && pathname === '/api/v1/admin/reviews') {
        const items = db
          .prepare(
            `SELECT r.*, l.title AS listing_title, l.canonical_path
             FROM reviews r
             JOIN listings l ON l.id = r.listing_id
             ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.id DESC
             LIMIT 100`
          )
          .all();
        return sendJson(res, 200, { success: true, data: { items } });
      }

      const reviewIdMatch = pathname.match(/^\/api\/v1\/admin\/reviews\/(\d+)$/);
      if (reviewIdMatch) {
        const id = Number(reviewIdMatch[1]);
        const existing = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
        if (!existing) return sendError(res, 404, 'NOT_FOUND', 'Review not found.');

        if (method === 'PATCH') {
          const body = await readJsonBody(req, config.maxBodyBytes);
          const status = body?.status === 'approved' ? 'approved' : body?.status === 'rejected' ? 'rejected' : null;
          if (!status) return sendError(res, 400, 'VALIDATION_ERROR', 'Status must be approved or rejected.');
          db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(status, id);
          writeAuditLog(admin.username, 'MODERATE_REVIEW', 'review', id, { status, listingId: existing.listing_id });
          return sendJson(res, 200, { success: true, data: { id, status } });
        }

        if (method === 'DELETE') {
          db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
          writeAuditLog(admin.username, 'DELETE_REVIEW', 'review', id, { listingId: existing.listing_id });
          return sendJson(res, 200, { success: true, data: { deleted: true, id } });
        }
      }
    }

    return sendError(res, 404, 'NOT_FOUND', 'API endpoint not found.');
  }

  async function requestHandler(req, res) {
    const requestId = crypto.randomUUID();
    const start = Date.now();
    applySecurityHeaders(req, res);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    try {
      maybePruneExpired();
      const hostHeader = req.headers.host || `${config.host}:${config.port}`;
      const parsedUrl = new URL(req.url || '/', `http://${hostHeader}`);

      if (parsedUrl.pathname.startsWith('/api/')) {
        await handleApi(req, res, parsedUrl, requestId);
      } else if (req.method === 'GET' || req.method === 'HEAD') {
        if (!handleSeoSpecialRoutes(req, res, parsedUrl)) {
          serveStatic(req, res, parsedUrl);
        }
      } else {
        sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Method not allowed.');
      }
    } catch (err) {
      const statusCode = err.statusCode || 500;
      const code = statusCode === 413 ? 'PAYLOAD_TOO_LARGE' : statusCode === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR';
      const message = statusCode < 500 ? err.message : 'An unexpected server error occurred.';
      logger.error('Request failed', { requestId, statusCode, error: err.message });
      if (!res.headersSent) {
        sendError(res, statusCode, code, message);
      }
    } finally {
      logger.info('HTTP request', {
        requestId,
        method: req.method,
        url: req.url,
        status: res.statusCode,
        durationMs: Date.now() - start
      });
    }
  }

  const server = http.createServer(requestHandler);

  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  server.keepAliveTimeout = 5_000;

  function close() {
    return new Promise((resolve) => {
      server.close(() => {
        try {
          db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
        } catch {
          // ignore for :memory: or closed db
        }
        try {
          db.close();
        } catch {
          // ignore if already closed
        }
        resolve();
      });
    });
  }

  return { server, requestHandler, db, close };
}

module.exports = { createApp };
