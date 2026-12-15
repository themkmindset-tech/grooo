'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function resolveSessionSecret(rootDir, nodeEnv) {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    return process.env.SESSION_SECRET;
  }
  if (nodeEnv === 'production') {
    throw new Error('SESSION_SECRET environment variable (min 32 chars) is required in production.');
  }
  const secretFile = path.join(rootDir, '.secret');
  if (fs.existsSync(secretFile)) {
    const saved = fs.readFileSync(secretFile, 'utf8').trim();
    if (saved.length >= 32) return saved;
  }
  const generated = crypto.randomBytes(48).toString('hex');
  try {
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  } catch {
    // Non-fatal in ephemeral test environments
  }
  return generated;
}

function loadConfig(overrides = {}) {
  const rootDir = overrides.rootDir || path.resolve(__dirname, '..');
  loadEnvFile(path.join(rootDir, '.env'));

  const isVercel = Boolean(process.env.VERCEL);
  const nodeEnv = overrides.nodeEnv || process.env.NODE_ENV || 'development';
  const port = Number(overrides.port ?? process.env.PORT ?? 3000);
  const host = overrides.host || process.env.HOST || '127.0.0.1';
  const defaultDbPath = isVercel ? '/tmp/directory.db' : path.join(rootDir, 'data', 'directory.db');
  const dbPath = overrides.dbPath || process.env.DB_PATH || defaultDbPath;

  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || '';
  const defaultBaseUrl = vercelHost ? `https://${vercelHost}` : '';

  return {
    rootDir,
    isVercel,
    nodeEnv,
    port,
    host,
    dbPath,
    sessionSecret: overrides.sessionSecret || resolveSessionSecret(rootDir, nodeEnv),
    sessionTtlMs: 1000 * 60 * 60 * 12, // 12 hours
    cookieSecure: String(overrides.cookieSecure ?? process.env.COOKIE_SECURE ?? (isVercel ? 'true' : 'false')) === 'true',
    trustProxy: String(overrides.trustProxy ?? process.env.TRUST_PROXY ?? (isVercel ? 'true' : 'false')) === 'true',
    corsOrigin: overrides.corsOrigin || process.env.CORS_ORIGIN || '',
    publicBaseUrl: (overrides.publicBaseUrl ?? process.env.PUBLIC_BASE_URL ?? defaultBaseUrl).replace(/\/+$/, ''),
    adminUsername: overrides.adminUsername ?? process.env.ADMIN_USERNAME ?? '',
    adminPassword: overrides.adminPassword ?? process.env.ADMIN_PASSWORD ?? '',
    adminAccessKey: String(overrides.adminAccessKey ?? process.env.ADMIN_ACCESS_KEY ?? '').trim(),
    adsenseClient: String(overrides.adsenseClient ?? process.env.ADSENSE_CLIENT_ID ?? '').trim(),
    adsenseSlotTop: String(overrides.adsenseSlotTop ?? process.env.ADSENSE_SLOT_TOP ?? '').trim(),
    adsenseSlotMid: String(overrides.adsenseSlotMid ?? process.env.ADSENSE_SLOT_MID ?? '').trim(),
    adsenseSlotPreJoin: String(overrides.adsenseSlotPreJoin ?? process.env.ADSENSE_SLOT_PRE_JOIN ?? '').trim(),
    adsenseSlotSidebar: String(overrides.adsenseSlotSidebar ?? process.env.ADSENSE_SLOT_SIDEBAR ?? '').trim(),
    maxBodyBytes: 64 * 1024 // 64 KB
  };
}

module.exports = { loadConfig };
