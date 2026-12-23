// Runs the server in Node against a real SQLite database (what Cloudflare's D1 is), with the live tables from schema.sql.
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';

const world = () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const prepare = (sql) => {
    const make = (args) => {
      // D1 allows a value to be used more than once (?1); node:sqlite takes those by name.
      const st = db.prepare(sql);
      const a = /\?\d/.test(sql) ? [Object.fromEntries(args.map((v, i) => [`?${i + 1}`, v]))] : args;
      return {
        first: async () => st.get(...a) ?? null,
        all: async () => ({ results: st.all(...a) }),
        run: async () => { const r = st.run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
      };
    };
    return { ...make0(make), bind: (...args) => make(args) };
  };
  const make0 = (make) => ({ first: () => make([]).first(), all: () => make([]).all(), run: () => make([]).run() });
  const env = { DB: { prepare }, ADMIN_PASSWORD: 'a long admin password' };
  const call = async (method, path, { body, token, ip = '1.1.1.1' } = {}) => {
    const res = await worker.fetch(new Request('https://x.example' + path, {
      method, headers: { 'CF-Connecting-IP': ip, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body),
    }), env);
    return { status: res.status, ...(await res.json()) };
  };
  return { db, env, call };
};
const sam = { name: 'Sam', age: 5, passcode: '1234' };

test('sign up, earn a star once, and see it on a second device', async () => {
  const { call } = world();
  const a = await call('POST', '/api/signup', { body: sam });
  assert.strictEqual(a.status, 200);
  const op = { id: 'op-1', t: 'star', skill: 'count-match' };
  const first = await call('POST', '/api/ops', { token: a.token, body: { ops: [op] } });
  assert.strictEqual(first.results[0].ok, true, JSON.stringify(first));
  const again = await call('POST', '/api/ops', { token: a.token, body: { ops: [op] } });
  assert.strictEqual(again.results[0].repeat, true);
  const b = await call('POST', '/api/login', { body: { name: 'sam', passcode: '1234' } });
  assert.strictEqual(b.state.totalStars, 1);
  assert.strictEqual((await call('POST', '/api/signup', { body: sam })).status, 409);
});

test('five wrong passcodes lock the account for 10 minutes, even when sent at the same moment', async () => {
  const { call, db } = world();
  await call('POST', '/api/signup', { body: sam });
  const tries = await Promise.all(Array.from({ length: 20 }, (_, i) => call('POST', '/api/login', { body: { name: 'Sam', passcode: String(5000 + i) } })));
  assert.strictEqual(tries.filter((t) => t.status === 401).length, 5);
  assert.strictEqual(tries.filter((t) => t.status === 429).length, 15);
  assert.strictEqual((await call('POST', '/api/login', { body: sam })).status, 429);
  db.exec('UPDATE users SET locked_until = 1'); // 10 minutes later
  assert.strictEqual((await call('POST', '/api/login', { body: { ...sam, passcode: '9999' } })).status, 401);
  assert.strictEqual((await call('POST', '/api/login', { body: sam })).status, 200);
});

test('a right passcode after four wrong ones works and clears the count', async () => {
  const { call, db } = world();
  await call('POST', '/api/signup', { body: sam });
  for (let i = 0; i < 4; i++) await call('POST', '/api/login', { body: { ...sam, passcode: '000' + i } });
  assert.strictEqual((await call('POST', '/api/login', { body: sam })).status, 200);
  const u = db.prepare('SELECT failed, locked_until FROM users').get();
  assert.deepStrictEqual([u.failed, u.locked_until], [0, 0]);
});

test('sign-in tokens are stored as fingerprints; sign-ins from before the change keep working', async () => {
  const { call, db } = world();
  const { token } = await call('POST', '/api/signup', { body: sam });
  const row = db.prepare('SELECT token FROM sessions').get().token;
  assert.ok(row.startsWith('h:') && !row.includes(token));
  assert.strictEqual((await call('GET', '/api/state', { token: row })).status, 401);
  const old = 'ab'.repeat(32);
  db.prepare("INSERT INTO sessions (token, user_id, role, created) VALUES (?, 1, 'player', 1)").run(old);
  assert.strictEqual((await call('GET', '/api/state', { token: old })).status, 200);
  assert.strictEqual(db.prepare('SELECT COUNT(*) n FROM sessions WHERE token = ?').get(old).n, 0);
  assert.strictEqual((await call('GET', '/api/state', { token: old })).status, 200);
  await call('POST', '/api/logout', { token: old });
  assert.strictEqual((await call('GET', '/api/state', { token: old })).status, 401);
});

test("a stranger's wrong admin passwords don't lock the grown-ups out", async () => {
  const { call } = world();
  for (let i = 0; i < 6; i++) await call('POST', '/api/admin/login', { body: { password: 'no' }, ip: '9.9.9.9' });
  assert.strictEqual((await call('POST', '/api/admin/login', { body: { password: 'a long admin password' }, ip: '9.9.9.9' })).status, 429);
  const ok = await call('POST', '/api/admin/login', { body: { password: 'a long admin password' } });
  assert.strictEqual(ok.status, 200);
  assert.strictEqual((await call('GET', '/api/admin/students', { token: ok.token })).status, 200);
});

test('the grown-ups pages need an admin sign-in, and a new passcode signs the player out', async () => {
  const { call } = world();
  const p = await call('POST', '/api/signup', { body: sam });
  for (const [m, path] of [['GET', '/api/admin/students'], ['POST', '/api/admin/reset'], ['POST', '/api/admin/passcode'], ['POST', '/api/admin/age'], ['POST', '/api/admin/delete']]) {
    assert.strictEqual((await call(m, path, { token: p.token, body: m === 'POST' ? { userId: 1 } : undefined })).status, 401, path);
  }
  const { token } = await call('POST', '/api/admin/login', { body: { password: 'a long admin password' } });
  await call('POST', '/api/admin/passcode', { token, body: { userId: 1, passcode: '4321' } });
  assert.strictEqual((await call('GET', '/api/state', { token: p.token })).status, 401);
  assert.strictEqual((await call('POST', '/api/login', { body: { ...sam, passcode: '4321' } })).status, 200);
  await call('POST', '/api/admin/delete', { token, body: { userId: 1 } });
  assert.strictEqual((await call('GET', '/api/admin/students', { token })).students.length, 0);
});

test('one address can only make so many new players in a row', async () => {
  const { call } = world();
  const r = [];
  for (let i = 0; i < 31; i++) r.push((await call('POST', '/api/signup', { body: { ...sam, name: 'P' + i } })).status);
  assert.deepStrictEqual([r[28], r[30]], [200, 429]);
  assert.strictEqual((await call('POST', '/api/signup', { body: { ...sam, name: 'Other' }, ip: '2.2.2.2' })).status, 200);
});
