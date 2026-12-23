// Makes 300 questions from every game at every level and checks that each can be answered: the right answer is one of the
// choices, once, and no two choices look the same. Then plays each game's page. Run: node --test tests/*.test.js
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = 'file://' + path.join(__dirname, '..');
let browser, page;
const errors = [];
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^https?:/, (r) => r.abort());
  await page.goto(ROOT + '/play.html?skill=count-match');
});
after(async () => { await browser.close(); });

test('every game makes questions that can be answered', async () => {
  const r = await page.evaluate(async () => {
    const bad = {}; const kinds = {};
    for (const [id, s] of Object.entries(Topics.SKILLS)) {
      if (!s.make) continue;
      for (const level of s.levels || (/-s1$/.test(id) ? ['s1'] : ['little', 'big'])) for (let i = 0; i < 300; i++) {
        let q; try { q = await s.make(level); } catch (e) { bad[id + ' ' + level] = 'error: ' + e.message; break; }
        if (!q) { bad[id + ' ' + level] = 'no question'; break; }
        const kind = q.choices ? 'choices' : 'other'; kinds[kind] = (kinds[kind] || 0) + 1;
        if (/undefined|NaN|\[object/.test([q.prompt, q.say, q.show].join(' '))) bad[id + ' ' + level] = 'shows a code word: ' + q.prompt;
        if (!q.choices) continue;
        const keys = q.choices.map((c) => String(c.key));
        const answers = [].concat(q.answer).map(String);
        if (!answers.every((a) => keys.filter((k) => k === a).length === 1)) bad[id + ' ' + level] = `answer ${answers} in ${keys}: ${q.prompt}`;
        else if (new Set(keys).size !== keys.length) bad[id + ' ' + level] = `two the same in ${keys}: ${q.prompt}`;
      }
    }
    return { bad, kinds };
  });
  assert.deepStrictEqual(r.bad, {});
  assert.ok(r.kinds.choices > 3000);
});

test('every game can earn stars and has a place on the map', async () => {
  const r = await page.evaluate(() => {
    const places = Topics.STRANDS.flatMap((s) => s.areas);
    return { ES1: [Rules.skillsForAge(5), places.flatMap((a) => a.skills)], S1: [Rules.skillsForAge(7), places.flatMap((a) => a.s1 || [])],
      missing: [...Rules.skillsForAge(5), ...Rules.skillsForAge(7)].filter((id) => !Topics.SKILLS[id]) };
  });
  assert.deepStrictEqual([...r.ES1[0]].sort(), [...r.ES1[1]].sort());
  assert.deepStrictEqual([...r.S1[0]].sort(), [...r.S1[1]].sort());
  assert.deepStrictEqual(r.missing, []);
});

test('word games read clearly and the voice never gives away the answer', async () => {
  const bad = await page.evaluate(() => {
    const out = [];
    const ids = { rhyme: ['little', 'big'], 'noun-verb': ['little', 'big'], describe: ['little', 'big'], 'detective-s1': ['s1'], 'same-s1': ['s1'], 'rhyme-s1': ['s1'],
      'builder-s1': ['s1'], 'badge-s1': ['s1'], 'beats-s1': ['s1'], 'better-s1': ['s1'] };
    for (const [id, levels] of Object.entries(ids)) for (const level of levels) for (let i = 0; i < 300; i++) {
      const q = Topics.SKILLS[id].make(level);
      const labels = q.choices.map((c) => c.label.toLowerCase());
      if (labels.some((l) => !l || /undefined|_/.test(l)) || q.choices.some((c) => /undefined/.test(c.html))) out.push(`${id}: bad choice in ${q.prompt}`);
      // Two taps that sound the same are only fine in a sentence (The frog hops into the pond).
      if (id !== 'detective-s1' && new Set(labels).size !== labels.length) out.push(`${id}: two the same in ${q.prompt}`);
      if (level === 'little' && !q.choices.every((c) => c.html.includes('emo'))) out.push(`${id}: age 4 needs pictures`);
      // Where the choices are read out, the question itself must not already say which is right.
      const right = q.choices.find((c) => c.key === q.answer).label;
      if (q.words && id !== 'builder-s1' && new RegExp(`\\b${right}\\b`, 'i').test(q.say || q.prompt)) out.push(`${id}: says ${right} in ${q.say || q.prompt}`);
    }
    return [...new Set(out)];
  });
  assert.deepStrictEqual(bad, []);
});

test('every game page opens without errors', async () => {
  const ids = await page.evaluate(() => Object.entries(Topics.SKILLS).filter(([, s]) => s.make).map(([id]) => id));
  const tabs = await Promise.all([0, 1, 2, 3].map(async (k) => {
    const p = await browser.newPage();
    let at = '';
    p.on('pageerror', (e) => errors.push(at + ': ' + e.message));
    await p.route(/^https?:/, (r) => r.abort());
    for (const id of ids.filter((_, i) => i % 4 === k)) {
      at = id;
      await p.goto(`${ROOT}/play.html?skill=${id}`);
      if ((await p.evaluate(() => document.body.innerText)).trim().length < 5) errors.push(id + ': empty page');
    }
    return p.close();
  }));
  assert.strictEqual(tabs.length, 4);
  assert.deepStrictEqual(errors, []);
});
