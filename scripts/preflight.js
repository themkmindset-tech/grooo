'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { loadConfig } = require('../src/config');
const { openDatabase, runMigrations } = require('../src/db');

function runPreflight(envOverrides = {}) {
  const issues = [];
  const warnings = [];
  const rootDir = path.resolve(__dirname, '..');

  let config;
  try {
    config = loadConfig({ rootDir, ...envOverrides });
  } catch (err) {
    return { ok: false, issues: [err.message], warnings };
  }

  if (config.nodeEnv === 'production') {
    if (!config.sessionSecret || config.sessionSecret.length < 32) {
      issues.push('SESSION_SECRET must be set to at least 32 characters in production.');
    }
    if (!config.publicBaseUrl || !config.publicBaseUrl.startsWith('https://')) {
      issues.push('PUBLIC_BASE_URL must be set to an https:// URL in production.');
    }
    if (!config.cookieSecure) {
      warnings.push('COOKIE_SECURE is false; set COOKIE_SECURE=true when serving over HTTPS.');
    }
    if (!config.trustProxy) {
      warnings.push('TRUST_PROXY is false; set TRUST_PROXY=true if running behind Nginx/Cloudflare/load balancer.');
    }
  }

  // Verify database path is writable and migrations succeed
  try {
    const db = openDatabase(config.dbPath);
    runMigrations(db, path.join(rootDir, 'migrations'));
    const adminCount = db.prepare('SELECT COUNT(*) AS count FROM admins').get().count;
    if (adminCount === 0 && (!config.adminUsername || !config.adminPassword)) {
      warnings.push('No admin user configured yet. Visit /admin immediately after first boot or set ADMIN_USERNAME & ADMIN_PASSWORD.');
    }
    db.close();
  } catch (err) {
    issues.push(`Database check failed: ${err.message}`);
  }

  // Verify required public assets exist
  for (const file of ['index.html', 'admin.html', 'catalog-data.js', 'app.js', 'admin.js', 'admin-seo.js', 'group-page.js', 'tailwind-config.js']) {
    if (!fs.existsSync(path.join(rootDir, 'public', file))) {
      issues.push(`Missing required static asset: public/${file}`);
    }
  }

  return { ok: issues.length === 0, issues, warnings, config };
}

if (require.main === module) {
  const result = runPreflight();
  for (const w of result.warnings) {
    console.warn(`[WARN] ${w}`);
  }
  for (const i of result.issues) {
    console.error(`[FAIL] ${i}`);
  }
  if (!result.ok) {
    process.exit(1);
  }
  console.log('[OK] Production preflight passed.');
}

module.exports = { runPreflight };
