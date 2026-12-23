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
