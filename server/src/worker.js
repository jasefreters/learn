// Let's Learn! sync server (Cloudflare Worker + D1 database).
//
// Players sign in with a name + passcode. Every change (earn a star, buy a hat) is sent
// as an "op" with its own id. The server applies each op once, in order, using the shared
// rules in js/rules.js, and saves with a version check, so two devices playing at the same
// time can't overwrite each other's progress.
//
// The admin password is a Worker secret (ADMIN_PASSWORD), never in this code.

import Rules from '../../js/rules.js';

const ALLOWED_ORIGINS = ['https://jasefreters.github.io', 'http://localhost:8123'];
const PBKDF2_ROUNDS = 10000;
const MAX_FAILS = 5;
const LOCK_MS = 10 * 60 * 1000;
const MAX_ADMIN_FAILS_ANYWHERE = 50; // wrong admin passwords from every address together
const MAX_SIGNUPS = 30; // new players from one address before a 10-minute wait
const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
const OPS_REMEMBERED = 400; // recent op ids kept to ignore repeats

// ---------- Small helpers ----------

const cors = (req) => {
  const origin = req.headers.get('Origin');
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
  };
};
const json = (req, body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });
const fail = (req, status, error) => json(req, { error }, status);

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randomHex = (bytes) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const hashPasscode = async (passcode, saltHex) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ROUNDS }, key, 256));
};
const sameText = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const sha = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const addressOf = async (req) => (await sha(req.headers.get('CF-Connecting-IP') || 'unknown')).slice(0, 32);

// Counts one try for `key` and says whether it may go ahead. The count goes up in one step, before anything is
// checked, so tries sent at the same moment can't slip past the limit. After `max` tries, `key` waits 10 minutes.
const allowTry = async (env, key, max) => {
  const now = Date.now();
  const r = await env.DB.prepare(`INSERT INTO throttle (key, failed, locked_until) VALUES (?1, 1, 0)
    ON CONFLICT(key) DO UPDATE SET
      locked_until = CASE WHEN failed < ?2 AND failed + 1 >= ?2 THEN ?3 ELSE 0 END,
      failed = CASE WHEN failed >= ?2 THEN 1 ELSE failed + 1 END
    WHERE locked_until <= ?4`).bind(key, max, now + LOCK_MS, now).run();
  return r.meta.changes === 1;
};

const cleanName = (name) => String(name || '').trim().replace(/\s+/g, ' ');
const validName = (name) => /^[A-Za-z0-9 '-]{1,20}$/.test(name);
const validPasscode = (p) => /^[0-9]{4,8}$/.test(String(p || ''));
const validAge = (age) => Rules.AGES.includes(Number(age));

const publicUser = (row) => ({ id: row.id, name: row.name, age: row.age, stage: Rules.stageForAge(row.age) });
const stateOf = (row) => {
  const state = { ...Rules.newState(), ...JSON.parse(row.state) };
  return state;
};
const clientState = (state) => {
  const { ops, ...rest } = state;
  return rest;
};

// A short random wait before trying again, so clashing saves spread out.
const pause = (attempt) => new Promise((r) => setTimeout(r, Math.random() * 15 * attempt));

const body = async (req) => {
  try { return await req.json(); } catch { return {}; }
};

// ---------- Sign up / sign in ----------

// Only a fingerprint of each sign-in token is stored, so a copy of the database can't be used to sign in.
// Sign-ins made before December 2026 are stored as they are (64 characters, no 'h:') and are changed over when next used.
const stored = async (token) => 'h:' + (await sha(token));

const newSession = async (env, userId, role = 'player') => {
  const token = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions (token, user_id, role, created) VALUES (?, ?, ?, ?)')
    .bind(await stored(token), userId, role, Date.now()).run();
  return token;
};

const signup = async (req, env) => {
  const { name: rawName, age, passcode } = await body(req);
  const name = cleanName(rawName);
  if (!validName(name)) return fail(req, 400, 'Names can use letters and numbers (up to 20).');
  if (!validAge(age)) return fail(req, 400, 'Pick an age from 4 to 7.');
  if (!validPasscode(passcode)) return fail(req, 400, 'The passcode needs 4 to 8 numbers.');
  const nameKey = name.toLowerCase();
  const exists = await env.DB.prepare('SELECT id FROM users WHERE name_key = ?').bind(nameKey).first();
  if (!exists && !(await allowTry(env, 'signup:' + (await addressOf(req)), MAX_SIGNUPS))) return fail(req, 429, 'Too many new players just now. Wait 10 minutes and try again.');
  if (exists) return fail(req, 409, 'That name is taken. Try adding a number or your last initial.');
  const salt = randomHex(16);
  const hash = await hashPasscode(String(passcode), salt);
  const state = Rules.newState();
  const result = await env.DB.prepare(
    'INSERT INTO users (name, name_key, salt, hash, age, state, version, failed, locked_until, created) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, ?)',
  ).bind(name, nameKey, salt, hash, Number(age), JSON.stringify(state), Date.now()).run();
  const id = result.meta.last_row_id;
  const token = await newSession(env, id);
  return json(req, { token, user: { id, name, age: Number(age), stage: Rules.stageForAge(Number(age)) }, state: clientState(state) });
};

const login = async (req, env) => {
  const { name: rawName, passcode } = await body(req);
  const row = await env.DB.prepare('SELECT * FROM users WHERE name_key = ?').bind(cleanName(rawName).toLowerCase()).first();
  if (!row) return fail(req, 401, "We couldn't find that name and passcode.");
  // Count this try first (in one step, so tries sent together all count), then check the passcode.
  const now = Date.now();
  const counted = await env.DB.prepare(`UPDATE users SET
      locked_until = CASE WHEN failed < ?1 AND failed + 1 >= ?1 THEN ?2 ELSE 0 END,
      failed = CASE WHEN failed >= ?1 THEN 1 ELSE failed + 1 END
    WHERE id = ?3 AND locked_until <= ?4`).bind(MAX_FAILS, now + LOCK_MS, row.id, now).run();
  if (counted.meta.changes !== 1) return fail(req, 429, 'Too many tries. Wait 10 minutes, or ask a grown-up.');
  const hash = await hashPasscode(String(passcode || ''), row.salt);
  if (!sameText(hash, row.hash)) return fail(req, 401, "We couldn't find that name and passcode.");
  await env.DB.prepare('UPDATE users SET failed = 0, locked_until = 0 WHERE id = ?').bind(row.id).run();
  const token = await newSession(env, row.id);
  return json(req, { token, user: publicUser(row), state: clientState(stateOf(row)) });
};

// Who is this request from?
const sessionUser = async (req, env) => {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const safe = await stored(token);
  const s = await env.DB.prepare('SELECT * FROM sessions WHERE token IN (?, ?)').bind(safe, token).first();
  if (!s) return null;
  if (s.token === token) await env.DB.prepare('UPDATE OR IGNORE sessions SET token = ? WHERE token = ?').bind(safe, token).run();
  if (s.role === 'admin') {
    if (Date.now() - s.created > ADMIN_SESSION_MS) return null;
    return { admin: true };
  }
  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(s.user_id).first();
  return row ? { row, token } : null;
};

// ---------- Progress ----------

const getState = async (req, env) => {
  const who = await sessionUser(req, env);
  if (!who || !who.row) return fail(req, 401, 'Please sign in again.');
  return json(req, { user: publicUser(who.row), state: clientState(stateOf(who.row)) });
};

// Apply ops with a version check; if another device saved in between, reload and try again.
const postOps = async (req, env) => {
  const who = await sessionUser(req, env);
  if (!who || !who.row) return fail(req, 401, 'Please sign in again.');
  const { ops } = await body(req);
  if (!Array.isArray(ops) || ops.length > 100) return fail(req, 400, 'Bad ops');

  let row = who.row;
  for (let attempt = 0; attempt < 12; attempt++) {
    if (attempt) await pause(attempt);
    const state = stateOf(row);
    const seen = new Set(state.ops);
    const results = [];
    for (const op of ops) {
      if (!op || typeof op.id !== 'string' || op.id.length > 64) continue;
      if (seen.has(op.id)) { results.push({ id: op.id, ok: true, repeat: true }); continue; }
      const r = Rules.apply(state, op, row.age);
      results.push({ id: op.id, ...r });
      state.ops.push(op.id);
      seen.add(op.id);
    }
    state.ops = state.ops.slice(-OPS_REMEMBERED);
    const saved = await env.DB.prepare('UPDATE users SET state = ?, version = version + 1 WHERE id = ? AND version = ?')
      .bind(JSON.stringify(state), row.id, row.version).run();
    if (saved.meta.changes === 1) {
      return json(req, { user: publicUser(row), state: clientState(state), results });
    }
    row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(row.id).first();
  }
  return fail(req, 503, 'Busy, try again');
};

const logout = async (req, env) => {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (/^[0-9a-f]{64}$/.test(token)) await env.DB.prepare('DELETE FROM sessions WHERE token IN (?, ?)').bind(await stored(token), token).run();
  return json(req, { ok: true });
};

// ---------- Admin ----------

const adminLogin = async (req, env) => {
  const { password } = await body(req);
  // Limited per address, so someone else's wrong tries can't lock the grown-ups out, with a higher limit overall.
  const key = 'admin:' + (await addressOf(req));
  if (!(await allowTry(env, key, MAX_FAILS)) || !(await allowTry(env, 'admin', MAX_ADMIN_FAILS_ANYWHERE))) return fail(req, 429, 'Too many wrong tries. Wait 10 minutes.');
  if (!env.ADMIN_PASSWORD || !sameText(String(password || ''), env.ADMIN_PASSWORD)) return fail(req, 401, 'Wrong password.');
  await env.DB.prepare("DELETE FROM throttle WHERE key IN (?, 'admin')").bind(key).run();
  await env.DB.prepare("DELETE FROM sessions WHERE role = 'admin' AND created < ?").bind(Date.now() - ADMIN_SESSION_MS).run();
  return json(req, { token: await newSession(env, 0, 'admin') });
};

const requireAdmin = async (req, env) => {
  const who = await sessionUser(req, env);
  return Boolean(who && who.admin);
};

const students = async (req, env) => {
  if (!(await requireAdmin(req, env))) return fail(req, 401, 'Admin sign-in needed.');
  const { results } = await env.DB.prepare('SELECT id, name, age, state, locked_until FROM users ORDER BY name_key').all();
  return json(req, {
    students: results.map((r) => {
      const s = stateOf(r);
      return { id: r.id, name: r.name, age: r.age, stage: Rules.stageForAge(r.age), wallet: s.wallet, totalStars: s.totalStars,
        trophies: s.trophies, activityStars: s.activityStars, readings: (s.readings || []).slice(-60), locked: r.locked_until > Date.now(),
        checks: s.checks || [], learnt: s.learnt || {}, lessons: s.lessons || {}, doubles: s.doubles || 0, doubleDay: s.doubleDay || '',
        brave: s.brave || null, stickers: s.stickers || null, quest: s.quest || null, pets: s.pets || {}, pet: (s.wearing || {}).pet || null, look: s.look || null, wearing: s.wearing || {},
        real: s.real || null, days: s.days || {} };
    }),
  });
};

// Change one student's saved state safely (same version check as players).
const editStudent = async (env, id, change) => {
  for (let attempt = 0; attempt < 12; attempt++) {
    if (attempt) await pause(attempt);
    const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
    if (!row) return false;
    const state = stateOf(row);
    change(state);
    const saved = await env.DB.prepare('UPDATE users SET state = ?, version = version + 1 WHERE id = ? AND version = ?')
      .bind(JSON.stringify(state), id, row.version).run();
    if (saved.meta.changes === 1) return true;
  }
  return false;
};

const adminReset = async (req, env) => {
  if (!(await requireAdmin(req, env))) return fail(req, 401, 'Admin sign-in needed.');
  const { userId, skill } = await body(req);
  const ok = await editStudent(env, Number(userId), (state) => {
    if (skill) delete state.activityStars[skill];
    else state.activityStars = {};
  });
  return ok ? json(req, { ok: true }) : fail(req, 404, 'Student not found');
};

const adminPasscode = async (req, env) => {
  if (!(await requireAdmin(req, env))) return fail(req, 401, 'Admin sign-in needed.');
  const { userId, passcode } = await body(req);
  if (!validPasscode(passcode)) return fail(req, 400, 'The passcode needs 4 to 8 numbers.');
  const salt = randomHex(16);
  const hash = await hashPasscode(String(passcode), salt);
  await env.DB.prepare('UPDATE users SET salt = ?, hash = ?, failed = 0, locked_until = 0 WHERE id = ?').bind(salt, hash, Number(userId)).run();
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND role = ?').bind(Number(userId), 'player').run();
  return json(req, { ok: true });
};

const adminAge = async (req, env) => {
  if (!(await requireAdmin(req, env))) return fail(req, 401, 'Admin sign-in needed.');
  const { userId, age } = await body(req);
  if (!validAge(age)) return fail(req, 400, 'Pick an age from 4 to 7.');
  await env.DB.prepare('UPDATE users SET age = ? WHERE id = ?').bind(Number(age), Number(userId)).run();
  return json(req, { ok: true });
};

// Start the check-ups again: the next visit to the Check-up asks every question afresh.
const adminResetChecks = async (req, env) => {
  if (!(await requireAdmin(req, env))) return fail(req, 401, 'Admin sign-in needed.');
  const { userId } = await body(req);
  const ok = await editStudent(env, Number(userId), (state) => { state.checks = []; state.learnt = {}; });
  return ok ? json(req, { ok: true }) : fail(req, 404, 'Student not found');
};

// Delete a student for good: their account, saved progress and sign-ins.
const adminDelete = async (req, env) => {
  if (!(await requireAdmin(req, env))) return fail(req, 401, 'Admin sign-in needed.');
  const { userId } = await body(req);
  const id = Number(userId);
  const gone = await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run();
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND role = ?').bind(id, 'player').run();
  return gone.meta.changes ? json(req, { ok: true }) : fail(req, 404, 'Student not found');
};

// ---------- The cloud AI voice ----------
// For devices that can't run the AI voice themselves (iPads, older tablets): Cloudflare makes the line
// (Deepgram Aura, which keeps nothing) and it is kept in Cloudflare's cache, so each line is only made once.
// Only signed-in players can use it, with a daily limit each. Nothing is saved in the database but a count.
const VOICE_MODEL = '@cf/deepgram/aura-1';
const CLOUD_VOICES = ['luna', 'asteria', 'athena', 'helios'];
const VOICE_CHARS_A_DAY = 20000; // about 400 lines a day for each player
const VOICE_MAX = 400; // characters in one line

const voice = async (req, env) => {
  const who = await sessionUser(req, env);
  if (!who || !who.row) return fail(req, 401, 'Please sign in again.');
  const { text, voice: speaker } = await body(req);
  const words = String(text || '').replace(/\s+/g, ' ').trim();
  if (!words || words.length > VOICE_MAX) return fail(req, 400, 'Bad line');
  if (!CLOUD_VOICES.includes(speaker)) return fail(req, 400, 'Bad voice');
  const key = new Request(`https://learn-voice.cache/${await sha(`${VOICE_MODEL}|${speaker}|${words}`)}.mp3`);
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const hit = cache && await cache.match(key);
  const send = (bytes) => new Response(bytes, { headers: { 'Content-Type': 'audio/mpeg', ...cors(req) } });
  if (hit) return send(await hit.arrayBuffer());
  // Count today's characters for this player (one row each; the day is kept in locked_until).
  const day = Math.floor(Date.now() / 86400000);
  const count = await env.DB.prepare(`INSERT INTO throttle (key, failed, locked_until) VALUES (?1, ?2, ?3)
    ON CONFLICT(key) DO UPDATE SET failed = CASE WHEN locked_until = ?3 THEN failed + ?2 ELSE ?2 END, locked_until = ?3
    RETURNING failed`).bind(`voice|${who.row.id}`, words.length, day).first();
  if (count && count.failed > VOICE_CHARS_A_DAY) return fail(req, 429, 'That is enough talking for today');
  if (!env.AI) return fail(req, 503, 'No voice here');
  const made = await env.AI.run(VOICE_MODEL, { text: words, speaker, encoding: 'mp3' }, { returnRawResponse: true });
  if (!made.ok) return fail(req, 502, 'The voice could not be made');
  const bytes = await made.arrayBuffer();
  if (cache) await cache.put(key, new Response(bytes, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000' } }));
  return send(bytes);
};

// ---------- Router ----------

const ROUTES = {
  'POST /api/signup': signup,
  'POST /api/login': login,
  'POST /api/logout': logout,
  'GET /api/state': getState,
  'POST /api/ops': postOps,
  'POST /api/voice': voice,
  'POST /api/admin/login': adminLogin,
  'GET /api/admin/students': students,
  'POST /api/admin/reset': adminReset,
  'POST /api/admin/passcode': adminPasscode,
  'POST /api/admin/age': adminAge,
  'POST /api/admin/delete': adminDelete,
  'POST /api/admin/reset-checks': adminResetChecks,
};

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const route = ROUTES[`${req.method} ${new URL(req.url).pathname}`];
    if (!route) return fail(req, 404, 'Not found');
    try {
      return await route(req, env);
    } catch (err) {
      console.error(err);
      return fail(req, 500, 'Something went wrong');
    }
  },
};
