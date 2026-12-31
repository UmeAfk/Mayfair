'use strict';

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { randomBytes, randomUUID, scryptSync } = require('node:crypto');

// Keep integration tests completely separate from deployment and local data.
const directory = mkdtempSync(path.join(tmpdir(), 'mayfair-test-'));
if (!/^yb_test_[a-f0-9]+$/.test(process.env.MYSQL_DATABASE||'') || process.env.YB_TEST_MYSQL!=='1') delete process.env.DB_ENGINE;
else after(()=>require('../server/mysql.cjs').close());
delete process.env.DATABASE_URL;
delete process.env.VERCEL;
process.env.MAYFAIR_LOCAL_DB = path.join(directory, 'test.sqlite');
const salt = randomBytes(16).toString('hex');
process.env.ADMIN_PASSWORD_HASH = `scrypt$32768$8$1$${salt}$${scryptSync('temporary-test-password', salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('hex')}`;
process.env.CRM_FIELDS='name,favourites,clicks';
const {handler}=require('../server/crm.cjs');
const curation = require('../api/curation.js');
const admin = require('../api/admin.js');
const { query } = require('../server/curation-store.cjs');
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/curation')) return curation(req, res);
  if (req.url.startsWith('/api/admin')) return admin(req, res);
  if (/^\/api\/(crm|team)/.test(req.url)) return handler(req,res);
  res.writeHead(404).end();
});
const listening = new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
after(async () => {
  await new Promise(resolve => server.close(resolve));
  // Windows may retain the SQLite handle until this process exits.
  try { rmSync(directory, { recursive: true, force: true }); } catch {}
});

test('visitor collection and protected admin export work end to end', async () => {
  await listening;
  const origin = 'http://127.0.0.1:' + server.address().port;
  async function call(url, method = 'GET', body, cookie) {
    return fetch(origin + url, { method, headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(method !== 'GET' ? { Origin: process.env.DB_ENGINE==='mysql' && /crm|team/.test(url)?origin.replace('http:', 'https:'):origin } : {}),
      ...(cookie ? { Cookie: cookie } : {})
    }, body: body ? JSON.stringify(body) : undefined });
  }
  assert.equal((await call('/api/admin')).status, 401);
  assert.equal((await call('/api/curation', 'POST', { name: 'Test User', phone: '9999999999', consent: true })).status, 400);
  const registration = await call('/api/curation', 'POST', { name: 'Test User', phone: '9826 547 310', consent: true, salesOptIn:true });
  assert.equal(registration.status, 201);
  const visitor = registration.headers.get('set-cookie').split(';')[0];
  const favourite = await call('/api/curation', 'PATCH', { action: 'favourite', unit: 1201, saved: true }, visitor);
  assert.equal(favourite.status, 200);
  assert.deepEqual((await favourite.json()).profile.favourites, [1201]);
  const activity = { id: randomUUID(), sessionId: randomUUID(), page: 'gallery', clicks: 4, seconds: 25, screenWidth: 1200, screenHeight: 800 };
  const tracked = await call('/api/curation', 'PATCH', { action: 'activity', activity, context: { floor: 12, unit: 1201 } }, visitor);
  assert.equal(tracked.status, 200);
  assert.equal((await call('/api/curation', 'PATCH', { action: 'activity', activity: { ...activity, clicks: 2, seconds: 10 }, context: { floor: 12, unit: 1201 } }, visitor)).status, 200);
  const login = await call('/api/admin', 'POST', { password: 'temporary-test-password' });
  assert.equal(login.status, 200);
  const adminCookie = login.headers.get('set-cookie').split(';')[0];
  const list = await (await call('/api/admin', 'GET', null, adminCookie)).json();
  assert.equal(Number(list.totals.visitors), 1);
  assert.deepEqual(list.visitors[0].favourites, [1201]);
  assert.deepEqual(list.visitors[0].floors, [12]);
  assert.equal(Number(list.visitors[0].total_clicks), 4);
  assert.equal(Number(list.visitors[0].total_active_seconds), 25);
  const detail = await (await call('/api/admin?action=detail&id=' + list.visitors[0].id, 'GET', null, adminCookie)).json();
  assert.equal(detail.history[0].action, 'favourite');
  assert.equal((await call('/api/admin?action=overview','GET',null,adminCookie)).status,200);
  assert.equal((await call('/api/admin?action=settings','POST',{mode:3},adminCookie)).status,200);
  assert.equal((await call('/api/team')).status,401);
  const agent=await call('/api/team','POST',{login:'sales-01'},adminCookie);
  assert.equal(agent.status,201);
  const credentials=await agent.json();
  const sales=await call('/api/crm','POST',credentials);
  assert.equal(sales.status,200);
  const session=sales.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/api/admin','GET',null,session)).status,401);
  assert.equal((await call('/api/team','GET',null,session)).status,401);
  const other=await call('/api/curation','POST',{name:'Private User',phone:'9826547311',consent:true});
  assert.equal(other.status,201);
  const result=await (await call('/api/crm?fields=phone','GET',null,session)).json();
  assert.deepEqual(result.leads,[{name:'Test User',favourites:'1201',clicks:4}]);
  assert.equal((await call('/api/team','DELETE',{login:'sales-01'},adminCookie)).status,200);
  assert.equal((await call('/api/crm','GET',null,session)).status,401);
  const exportResponse = await call('/api/admin?action=export', 'GET', null, adminCookie);
  assert.equal(exportResponse.status, 200);
  const workbook = new (require('exceljs').Workbook)();
  await workbook.xlsx.load(Buffer.from(await exportResponse.arrayBuffer()));
  assert.ok(workbook.getWorksheet('Visitors'));
  assert.ok(workbook.getWorksheet('Activity'));
  assert.equal((await call('/api/admin', 'DELETE', null, adminCookie)).status, 200);
  assert.equal((await call('/api/admin', 'GET', null, adminCookie)).status, 401);
  assert.equal((await call('/api/curation', 'DELETE', null, visitor)).status, 200);
  assert.equal(Number((await query('SELECT COUNT(*) AS n FROM mayfair_activity'))[0].n), 0);
});
