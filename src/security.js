'use strict';

const crypto = require('node:crypto');
const net = require('node:net');
const { TRENDING_CATEGORIES, normalizeKeywords } = require('../public/catalog-data');

const ALLOWED_PLATFORMS = [
  'WhatsApp',
  'Arattai',
  'Telegram',
  'Discord',
  'Signal',
  'Facebook',
  'Slack',
  'Reddit'
];

const ALLOWED_TYPES = ['Group', 'Channel'];

const ALLOWED_CATEGORIES = TRENDING_CATEGORIES;

const ALLOWED_STATUSES = ['active', 'pending', 'rejected', 'archived'];

const SESSION_COOKIE_NAME = 'jgl_admin_session';

function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new Error('Password must be between 8 and 128 characters.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

const DUMMY_SALT = '0123456789abcdef0123456789abcdef';
function dummyVerifyPassword(password) {
  if (typeof password !== 'string') return false;
  crypto.scryptSync(password, DUMMY_SALT, 64);
  return false;
}

function signSessionToken(payload, secret, ttlMs) {
  const data = {
    jti: crypto.randomUUID(),
    sub: payload.username,
    role: payload.role || 'admin',
    iat: Date.now(),
    exp: Date.now() + ttlMs
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token, secret) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const cookies = Object.create(null);
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

function buildSessionCookie(token, { maxAgeSeconds, secure }) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function cleanText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function validateHttpsUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return { ok: false, error: 'URL is required.' };
  const trimmed = rawUrl.trim();
  if (trimmed.length < 10 || trimmed.length > 500) {
    return { ok: false, error: 'URL must be between 10 and 500 characters.' };
  }
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Invite URL must use HTTPS.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Invite URL must not contain embedded credentials.' };
  }
  if (parsed.port && parsed.port !== '443') {
    return { ok: false, error: 'Invite URL must not use non-standard ports.' };
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host || !host.includes('.')) {
    return { ok: false, error: 'Invite URL must contain a valid domain.' };
  }
  if (net.isIP(host) !== 0) {
    return { ok: false, error: 'Direct IP addresses are not allowed in invite URLs.' };
  }
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return { ok: false, error: 'Local or internal hostnames are not allowed.' };
  }
  return { ok: true, value: parsed.toString() };
}

function validateFaqJson(raw) {
  if (!raw) return '[]';
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed)) return null;
  const cleaned = [];
  for (const item of parsed.slice(0, 20)) {
    const q = cleanText(item?.q || '', 200);
    const a = cleanText(item?.a || '', 500);
    if (q && a) cleaned.push({ q, a });
  }
  return JSON.stringify(cleaned);
}

function inferPlatformFromUrl(urlStr) {
  const lower = urlStr.toLowerCase();
  if (lower.includes('whatsapp.com') || lower.includes('wa.me')) return 'WhatsApp';
  if (lower.includes('arattai.in')) return 'Arattai';
  if (lower.includes('t.me') || lower.includes('telegram.me')) return 'Telegram';
  if (lower.includes('discord.gg') || lower.includes('discord.com')) return 'Discord';
  if (lower.includes('signal.group') || lower.includes('signal.me')) return 'Signal';
  if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'Facebook';
  if (lower.includes('slack.com')) return 'Slack';
  if (lower.includes('reddit.com')) return 'Reddit';
  return 'WhatsApp';
}

function validateListingPayload(body, { isAdmin = false } = {}) {
  const errors = [];
  const title = cleanText(body?.title, 120);
  if (title.length < 3) {
    errors.push({ field: 'title', message: 'Community name must be at least 3 characters.' });
  }

  const urlCheck = validateHttpsUrl(body?.url);
  if (!urlCheck.ok) {
    errors.push({ field: 'url', message: urlCheck.error });
  }

  const rawPlatform = cleanText(body?.platform, 40) || (urlCheck.ok ? inferPlatformFromUrl(urlCheck.value) : '');
  if (!ALLOWED_PLATFORMS.includes(rawPlatform)) {
    errors.push({ field: 'platform', message: `Platform must be one of: ${ALLOWED_PLATFORMS.join(', ')}.` });
  }

  const rawType = cleanText(body?.type, 20) || 'Group';
  if (!ALLOWED_TYPES.includes(rawType)) {
    errors.push({ field: 'type', message: `Type must be one of: ${ALLOWED_TYPES.join(', ')}.` });
  }

  const rawCategory = cleanText(body?.category, 60);
  if (!ALLOWED_CATEGORIES.includes(rawCategory)) {
    errors.push({ field: 'category', message: `Category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.` });
  }

  const country = cleanText(body?.country, 60) || 'Global';
  if (country.length < 2) {
    errors.push({ field: 'country', message: 'Country must be at least 2 characters.' });
  }

  const language = cleanText(body?.language, 40) || 'English';
  if (language.length < 2) {
    errors.push({ field: 'language', message: 'Language must be at least 2 characters.' });
  }

  const state = cleanText(body?.state || '', 60) || null;
  const city = cleanText(body?.city || '', 60) || null;
  const keywordsList = normalizeKeywords(body?.keywords);
  const keywords = keywordsList.join(', ');

  const description = cleanText(body?.description, 500) || (isAdmin ? '' : 'Community-submitted invite link awaiting verification.');
  if (description.length < 10) {
    errors.push({ field: 'description', message: 'Description must be at least 10 characters.' });
  }

  let status = 'active';
  let verified = 0;
  if (isAdmin) {
    const rawStatus = cleanText(body?.status, 20) || 'active';
    if (!ALLOWED_STATUSES.includes(rawStatus)) {
      errors.push({ field: 'status', message: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}.` });
    } else {
      status = rawStatus;
    }
    verified = body?.verified ? 1 : 0;
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      title,
      platform: rawPlatform,
      type: rawType,
      category: rawCategory,
      country,
      state,
      city,
      keywords,
      keywordsList,
      language,
      url: urlCheck.value,
      description,
      status,
      verified
    }
  };
}

class RateLimiter {
  constructor({ windowMs, maxRequests }) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    this.hits = new Map();
  }

  check(key) {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const timestamps = (this.hits.get(key) || []).filter((ts) => ts > cutoff);
    if (timestamps.length >= this.maxRequests) {
      this.hits.set(key, timestamps);
      return { allowed: false, retryAfterSeconds: Math.ceil((timestamps[0] + this.windowMs - now) / 1000) };
    }
    timestamps.push(now);
    this.hits.set(key, timestamps);
    if (this.hits.size > 5000) {
      for (const [k, list] of this.hits.entries()) {
        if (list.every((ts) => ts <= cutoff)) this.hits.delete(k);
      }
    }
    return { allowed: true };
  }
}

module.exports = {
  ALLOWED_PLATFORMS,
  ALLOWED_TYPES,
  ALLOWED_CATEGORIES,
  ALLOWED_STATUSES,
  SESSION_COOKIE_NAME,
  hashPassword,
  verifyPassword,
  dummyVerifyPassword,
  signSessionToken,
  verifySessionToken,
  parseCookies,
  buildSessionCookie,
  cleanText,
  validateHttpsUrl,
  validateFaqJson,
  inferPlatformFromUrl,
  validateListingPayload,
  RateLimiter
};
