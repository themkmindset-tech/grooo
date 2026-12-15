'use strict';

process.env.LOG_SILENT = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createApp } = require('../src/app');

function startTestApp() {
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
        close: app.close
      });
    });
  });
}

test('Full public directory & admin CRUD lifecycle', async () => {
  const { baseUrl, close } = await startTestApp();
  try {
    // 1. Health & initial seeded public listings
    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.data.status, 'ok');

    const listRes = await fetch(`${baseUrl}/api/v1/listings?type=Channel`);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.success, true);
    assert.ok(listJson.data.items.length >= 3);
    assert.ok(listJson.data.items.every((i) => i.type === 'Channel' && i.status === 'active'));
    assert.ok(listJson.data.stats.totalActive >= 1000, `Expected >= 1000 active links, got ${listJson.data.stats.totalActive}`);
    assert.ok(listJson.data.stats.countriesCount >= 50, `Expected >= 50 countries, got ${listJson.data.stats.countriesCount}`);

    // 2. Unauthenticated admin access is rejected
    const unauthRes = await fetch(`${baseUrl}/api/v1/admin/listings`);
    assert.equal(unauthRes.status, 401);

    // 3. Public submission auto-publishes immediately as active listing
    const submitRes = await fetch(`${baseUrl}/api/v1/listings/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Node.js Builders Guild',
        url: 'https://discord.gg/nodejsbuilders',
        platform: 'Discord',
        type: 'Group',
        category: 'Tech & Dev',
        country: 'Global',
        language: 'English',
        description: 'Community for backend Node.js developers sharing architecture patterns.'
      })
    });
    assert.equal(submitRes.status, 201);
    const submitJson = await submitRes.json();
    const submittedId = submitJson.data.listing.id;
    assert.equal(submitJson.data.listing.status, 'active');

    const liveSearchRes = await fetch(`${baseUrl}/api/v1/listings?q=Node.js+Builders+Guild`);
    const liveSearchJson = await liveSearchRes.json();
    assert.ok(liveSearchJson.data.items.some((item) => item.id === submittedId));

    // Duplicate URL returns 409
    const dupRes = await fetch(`${baseUrl}/api/v1/listings/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Duplicate Guild',
        url: 'https://discord.gg/nodejsbuilders',
        platform: 'Discord',
        type: 'Group',
        category: 'Tech & Dev',
        country: 'Global',
        language: 'English',
        description: 'Duplicate submission test description.'
      })
    });
    assert.equal(dupRes.status, 409);

    // 4. First-run admin setup
    const statusBefore = await (await fetch(`${baseUrl}/api/v1/auth/status`)).json();
    assert.equal(statusBefore.data.setupRequired, true);

    const setupRes = await fetch(`${baseUrl}/api/v1/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'TestAdminPassword123!' })
    });
    assert.equal(setupRes.status, 201);
    const cookieHeader = setupRes.headers.get('set-cookie').split(';')[0];
    assert.ok(cookieHeader.includes('jgl_admin_session='));

    // Second setup attempt blocked
    const setupAgain = await fetch(`${baseUrl}/api/v1/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin2', password: 'TestAdminPassword123!' })
    });
    assert.equal(setupAgain.status, 409);

    // 5. Admin approves submitted listing
    const approveRes = await fetch(`${baseUrl}/api/v1/admin/listings/${submittedId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ action: 'approve' })
    });
    assert.equal(approveRes.status, 200);
    const approveJson = await approveRes.json();
    assert.equal(approveJson.data.listing.status, 'active');

    // Now visible in public search
    const searchRes = await fetch(`${baseUrl}/api/v1/listings?q=Node.js%20Builders`);
    const searchJson = await searchRes.json();
    assert.equal(searchJson.data.items.length, 1);
    assert.equal(searchJson.data.items[0].id, submittedId);

    // 6. Public reports dead link; admin inspects and clears flags via PUT update
    const reportRes = await fetch(`${baseUrl}/api/v1/listings/${submittedId}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Invite expired' })
    });
    assert.equal(reportRes.status, 200);

    const getDetailRes = await fetch(`${baseUrl}/api/v1/admin/listings/${submittedId}`, {
      headers: { Cookie: cookieHeader }
    });
    const getDetailJson = await getDetailRes.json();
    assert.equal(getDetailJson.data.listing.reportCount, 1);
    assert.equal(getDetailJson.data.reports.length, 1);

    const updateRes = await fetch(`${baseUrl}/api/v1/admin/listings/${submittedId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        title: 'Node.js Builders Guild (Updated)',
        url: 'https://discord.gg/nodejsbuilders-v2',
        platform: 'Discord',
        type: 'Group',
        category: 'Tech & Dev',
        country: 'Global',
        language: 'English',
        status: 'active',
        verified: true,
        clearReports: true,
        description: 'Updated description for backend Node.js developers.'
      })
    });
    assert.equal(updateRes.status, 200);
    const updateJson = await updateRes.json();
    assert.equal(updateJson.data.listing.title, 'Node.js Builders Guild (Updated)');
    assert.equal(updateJson.data.listing.verified, true);
    assert.equal(updateJson.data.listing.reportCount, 0);

    // 7. Admin creates and bulk-archives, then deletes
    const createRes = await fetch(`${baseUrl}/api/v1/admin/listings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        title: 'London Python Meetup',
        url: 'https://chat.whatsapp.com/LondonPyTest123',
        platform: 'WhatsApp',
        type: 'Group',
        category: 'Tech & Dev',
        country: 'United Kingdom',
        language: 'English',
        status: 'active',
        verified: false,
        description: 'Monthly meetup coordination and job referrals in London.'
      })
    });
    assert.equal(createRes.status, 201);
    const createdId = (await createRes.json()).data.listing.id;

    const bulkRes = await fetch(`${baseUrl}/api/v1/admin/listings/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ action: 'archive', ids: [createdId] })
    });
    assert.equal(bulkRes.status, 200);
    assert.equal((await bulkRes.json()).data.affected, 1);

    const delRes = await fetch(`${baseUrl}/api/v1/admin/listings/${createdId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieHeader }
    });
    assert.equal(delRes.status, 200);

    // 8. Audit logs recorded
    const auditRes = await fetch(`${baseUrl}/api/v1/admin/audit-logs`, {
      headers: { Cookie: cookieHeader }
    });
    const auditJson = await auditRes.json();
    assert.ok(auditJson.data.items.some((a) => a.action === 'DELETE_LISTING'));

    // 9. Logout invalidates cookie
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookieHeader }
    });
    assert.equal(logoutRes.status, 200);

    // 10. Re-login succeeds
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'TestAdminPassword123!' })
    });
    assert.equal(loginRes.status, 200);
    const reloginCookie = loginRes.headers.get('set-cookie').split(';')[0];

    // 11. Public homepage hides admin links & /admin is locked (404) for unauthenticated users
    const indexRes = await fetch(`${baseUrl}/`);
    assert.equal(indexRes.status, 200);
    const indexHtml = await indexRes.text();
    assert.equal(indexHtml.includes('href="/admin"'), false);

    const lockedAdminRes = await fetch(`${baseUrl}/admin`);
    assert.equal(lockedAdminRes.status, 404);
    assert.equal(lockedAdminRes.headers.get('x-robots-tag'), 'noindex, nofollow');

    const lockedAdminScript = await fetch(`${baseUrl}/admin.js`);
    assert.equal(lockedAdminScript.status, 404);

    const authedAdminRes = await fetch(`${baseUrl}/admin`, {
      headers: { Cookie: reloginCookie }
    });
    assert.equal(authedAdminRes.status, 200);
  } finally {
    await close();
  }
});

test('6-month retention deletes expired listings from SQLite and shows Posted X weeks ago everywhere', async () => {
  const { pruneExpiredListings } = require('../src/db');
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
    adminUsername: 'admin',
    adminPassword: 'TestAdminPassword123!',
    maxBodyBytes: 64 * 1024,
    seedOnBoot: true
  });

  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${app.server.address().port}`;

  try {
    // 1. Fresh listings carry expiresAt (~180 days out) and postedWeeksAgo
    const listRes = await fetch(`${baseUrl}/api/v1/listings?limit=5`);
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    const first = listJson.data.items[0];
    assert.match(first.postedWeeksAgo, /^Posted \d+ weeks? ago$/);
    assert.ok(first.expiresAt);
    const daysRemaining = (Date.parse(first.expiresAt) - Date.now()) / (24 * 60 * 60 * 1000);
    assert.ok(daysRemaining >= 175 && daysRemaining <= 181, `Expected ~180d TTL, got ${daysRemaining}`);

    // 2. Backdate a listing's created_at by 21 days -> "Posted 3 weeks ago" in API, homepage SSR, and detail HTML
    const threeWeeksAgo = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000 - 60_000).toISOString();
    app.db.prepare('UPDATE listings SET created_at = ? WHERE id = ?').run(threeWeeksAgo, first.id);

    const agedApiRes = await fetch(`${baseUrl}/api/v1/listings?limit=50`);
    const agedApiJson = await agedApiRes.json();
    const agedItem = agedApiJson.data.items.find((item) => item.id === first.id);
    assert.equal(agedItem.postedWeeksAgo, 'Posted 3 weeks ago');

    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes('Posted 3 weeks ago'));

    const detailRes = await fetch(`${baseUrl}${first.canonicalPath}`);
    assert.equal(detailRes.status, 200);
    const detailHtml = await detailRes.text();
    assert.ok(detailHtml.includes('Posted 3 weeks ago'));
    assert.ok(detailHtml.includes('Active Retention'));

    // 3. Listing older than 6 months (expires_at <= now) is deleted from SQLite database
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'TestAdminPassword123!' })
    });
    assert.equal(loginRes.status, 200);
    const cookieHeader = loginRes.headers.get('set-cookie').split(';')[0];

    const createRes = await fetch(`${baseUrl}/api/v1/admin/listings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        title: 'Expired Test Community 6M',
        url: 'https://chat.whatsapp.com/ExpiredSixMonths999',
        platform: 'WhatsApp',
        type: 'Group',
        category: 'Tech & Dev',
        country: 'India',
        language: 'English',
        status: 'active',
        verified: true,
        description: 'Testing automatic removal from database after 6 months.'
      })
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data.listing;

    const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    app.db.prepare('UPDATE listings SET expires_at = ? WHERE id = ?').run(pastIso, created.id);

    const pruneRes = await fetch(`${baseUrl}/api/v1/admin/seo/prune-expired`, {
      method: 'POST',
      headers: { Cookie: cookieHeader }
    });
    assert.equal(pruneRes.status, 200);
    const pruneJson = await pruneRes.json();
    assert.equal(pruneJson.data.deletedCount, 1);

    const dbRow = app.db.prepare('SELECT * FROM listings WHERE id = ?').get(created.id);
    assert.equal(dbRow, undefined, 'Expired listing must be removed from SQLite database');

    const goneDetail = await fetch(`${baseUrl}${created.canonicalPath}`);
    assert.equal(goneDetail.status, 404);
    assert.equal(pruneExpiredListings(app.db), 0);
  } finally {
    await app.close();
  }
});
