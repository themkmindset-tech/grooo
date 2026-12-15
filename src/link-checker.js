'use strict';

const { computeListingQualityScore } = require('./seo');
const { computeExpiryIso } = require('./db');

const ALLOWED_INVITE_HOSTS = new Set([
  'chat.whatsapp.com',
  'whatsapp.com',
  'www.whatsapp.com',
  'wa.me',
  'arattai.in',
  'www.arattai.in',
  't.me',
  'telegram.me',
  'discord.gg',
  'discord.com',
  'signal.group',
  'signal.me',
  'facebook.com',
  'www.facebook.com',
  'join.slack.com',
  'slack.com',
  'reddit.com',
  'www.reddit.com'
]);

const REVOKED_PATTERNS = [
  'invite link was revoked',
  'invite link has expired',
  'this invite is invalid',
  'invite invalid',
  'group does not exist'
];

function isAllowedInviteHost(hostname) {
  if (!hostname) return false;
  const lower = hostname.toLowerCase();
  if (ALLOWED_INVITE_HOSTS.has(lower)) return true;
  // Allow *.slack.com subdomains for workspace invites
  if (lower.endsWith('.slack.com') && /^[a-z0-9-]+\.slack\.com$/.test(lower)) {
    return true;
  }
  return false;
}

async function checkListingUrl(rawUrl, { fetchFn = globalThis.fetch, timeoutMs = 5000 } = {}) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { isAlive: false, httpStatus: null, errorMessage: 'Malformed URL' };
  }

  if (parsed.protocol !== 'https:') {
    return { isAlive: false, httpStatus: null, errorMessage: 'Non-HTTPS protocol blocked' };
  }
  if (!isAllowedInviteHost(parsed.hostname)) {
    return { isAlive: false, httpStatus: null, errorMessage: `Host not in allowlist: ${parsed.hostname}` };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  timer.unref?.();

  try {
    const res = await fetchFn(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'JoinGroupLinkChecker/1.0 (+https://joingrouplinks.in)'
      }
    });

    const status = res.status;
    if (status >= 300 && status < 400) {
      const loc = res.headers?.get?.('location') || '';
      if (loc) {
        try {
          const target = new URL(loc, parsed);
          if (target.protocol !== 'https:' || !isAllowedInviteHost(target.hostname)) {
            return { isAlive: false, httpStatus: status, errorMessage: 'Unsafe redirect target' };
          }
        } catch {
          return { isAlive: false, httpStatus: status, errorMessage: 'Invalid redirect URL' };
        }
      }
      return { isAlive: true, httpStatus: status, errorMessage: null };
    }

    if (status === 404 || status === 410 || status >= 500) {
      return { isAlive: false, httpStatus: status, errorMessage: `HTTP ${status}` };
    }

    const contentType = (res.headers?.get?.('content-type') || '').toLowerCase();
    if (contentType.includes('text/html') || contentType.includes('application/json')) {
      const text = (await res.text()).slice(0, 16384).toLowerCase();
      for (const pattern of REVOKED_PATTERNS) {
        if (text.includes(pattern)) {
          return { isAlive: false, httpStatus: status, errorMessage: `Detected revoked/expired pattern: ${pattern}` };
        }
      }
    }

    return { isAlive: status >= 200 && status < 400, httpStatus: status, errorMessage: status >= 400 ? `HTTP ${status}` : null };
  } catch (err) {
    return {
      isAlive: false,
      httpStatus: null,
      errorMessage: err.name === 'AbortError' ? 'Request timed out' : err.message
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runLinkSweep(db, { listingId = null, limit = 15, fetchFn = globalThis.fetch } = {}) {
  const candidates = listingId
    ? db.prepare('SELECT * FROM listings WHERE id = ?').all(Number(listingId))
    : db
        .prepare(
          `SELECT * FROM listings
           WHERE status IN ('active', 'pending')
           ORDER BY COALESCE(last_link_check_at, '1970-01-01') ASC, id ASC
           LIMIT ?`
        )
        .all(Math.min(50, Math.max(1, Number(limit) || 15)));

  const results = [];
  const insertCheck = db.prepare(
    'INSERT INTO link_checks (listing_id, http_status, is_alive, error_message, checked_at) VALUES (?, ?, ?, ?, ?)'
  );
  const updateListing = db.prepare(
    `UPDATE listings
     SET last_http_status = ?, last_link_check_at = ?, last_checked_at = ?,
         report_count = CASE WHEN ? = 0 AND report_count = 0 THEN 1 ELSE report_count END,
         index_status = CASE WHEN ? = 0 THEN 'noindex' WHEN status = 'active' THEN 'index' ELSE index_status END,
         expires_at = CASE WHEN ? = 1 THEN ? ELSE expires_at END,
         quality_score = ?, updated_at = ?
     WHERE id = ?`
  );

  for (const item of candidates) {
    const check = await checkListingUrl(item.url, { fetchFn });
    const now = new Date().toISOString();
    const nextExpiry = computeExpiryIso(now);
    const isAliveInt = check.isAlive ? 1 : 0;
    const nextReportCount = !check.isAlive && item.report_count === 0 ? 1 : item.report_count;
    const nextScore = computeListingQualityScore({ ...item, report_count: nextReportCount });

    db.exec('BEGIN;');
    try {
      insertCheck.run(item.id, check.httpStatus, isAliveInt, check.errorMessage, now);
      updateListing.run(check.httpStatus, now, now, isAliveInt, isAliveInt, isAliveInt, nextExpiry, nextScore, now, item.id);
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    results.push({
      listingId: item.id,
      title: item.title,
      url: item.url,
      isAlive: check.isAlive,
      httpStatus: check.httpStatus,
      errorMessage: check.errorMessage,
      checkedAt: now
    });
  }

  return {
    checkedCount: results.length,
    aliveCount: results.filter((r) => r.isAlive).length,
    brokenCount: results.filter((r) => !r.isAlive).length,
    results
  };
}

module.exports = {
  ALLOWED_INVITE_HOSTS,
  isAllowedInviteHost,
  checkListingUrl,
  runLinkSweep
};
