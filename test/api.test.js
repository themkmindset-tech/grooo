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

    // 2. Unauthenticated admin access is rejected
    const unauthRes = await fetch(`${baseUrl}/api/v1/admin/listings`);
    assert.equal(unauthRes.status, 401);

    // 3. Public submission creates a pending listing (not visible in active directory yet)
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
    assert.equal(submitJson.data.listing.status, 'pending');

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

    // 11. HTML pages serve cleanly
    const indexHtml = await fetch(`${baseUrl}/`);
    assert.equal(indexHtml.status, 200);
    const adminHtml = await fetch(`${baseUrl}/admin`);
    assert.equal(adminHtml.status, 200);
  } finally {
    await close();
  }
});
