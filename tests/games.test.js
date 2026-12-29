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
      for (const level of s.levels || (s.stage === 'S1' ? ['big', 'tricky'] : ['little', 'big'])) for (let i = 0; i < 300; i++) {
        let q; try { q = await s.make(level); } catch (e) { bad[id + ' ' + level] = 'error: ' + e.message; break; }
        if (!q) { bad[id + ' ' + level] = 'no question'; break; }
        const kind = q.choices ? 'choices' : 'other'; kinds[kind] = (kinds[kind] || 0) + 1;
        if (/undefined|NaN|\[object/.test([q.prompt, q.say, q.show].join(' '))) bad[id + ' ' + level] = 'shows a code word: ' + q.prompt;
        if (q.build) {
          // A drag question: the answer can be made with what's there.
          const bd = q.build; const n = q.answer;
          const can = bd.kind === 'frame' ? Number.isInteger(n) && n > (bd.given || 0) && n <= bd.max
            : bd.kind === 'line' ? Number.isInteger(n) && n >= bd.min && n <= bd.max && n !== bd.start
            : bd.kind === 'place' ? Number.isInteger(n) && n >= 1 && n <= 99 : false;
          if (!can) bad[id + ' ' + level] = `drag question can't be answered: ${q.prompt} (${n})`;
          continue;
        }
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

// Stories star the child: her name goes in for the hero's. Whatever her name, each question still has
// one right answer and no {me} left over (a name already in the story keeps the story's own hero).
test('stories with her name still have one right answer', async () => {
  const bad = await page.evaluate(() => {
    const out = [];
    const real = Learn.player;
    try {
      for (const name of ['Mia', 'Dad', 'Nan', 'Grandpa', 'Biscuit', 'Leo', "Ma'ya", 'Jo-Anne', 'X']) {
        Learn.player = () => ({ name, look: {}, wearing: {} });
        for (const id of ['story-time', 'story-time-s1']) for (let i = 0; i < 300; i++) {
          const q = Topics.SKILLS[id].make('tricky');
          const keys = q.choices.map((c) => String(c.key));
          if (JSON.stringify(q).includes('{me}')) out.push(`${name}: {me} left in ${q.prompt}`);
          if (keys.filter((k) => k === String(q.answer)).length !== 1 || new Set(keys).size !== keys.length) out.push(`${name}: ${q.prompt} ${keys}`);
        }
      }
    } finally { Learn.player = real; }
    return [...new Set(out)];
  });
  assert.deepStrictEqual(bad, []);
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

// A wi-fi sign-in page or web filter can answer in the server's place. That must never wipe a saved
// player, and a player already damaged that way must still leave the sign-in buttons on the first page.
test('a saved player missing its details never leaves a blank first page', async () => {
  const p = await browser.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>Sign in to this wi-fi</p>' }));
  await p.goto(`${ROOT}/index.html`);
  await p.evaluate(() => localStorage.setItem('learn-v2', JSON.stringify({ current: 'u1', accounts: {
    u1: { token: 'x', pending: [] }, u2: { user: { id: 'u2', name: 'Sam', age: 5 }, token: 'y' } } })));
  await p.reload();
  await p.waitForTimeout(300);
  const seen = await p.evaluate(() => ({ buttons: !!document.getElementById('show-login').offsetParent, names: [...document.querySelectorAll('.player b')].map((b) => b.textContent) }));
  await p.evaluate(() => Learn.switchTo('u2'));
  await p.evaluate(() => Learn.refresh());
  await p.waitForTimeout(300);
  const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('learn-v2')).accounts.u2.user);
  await p.close();
  assert.deepStrictEqual(errs, []);
  assert.deepStrictEqual(seen, { buttons: true, names: ['Sam'] });
  assert.deepStrictEqual(kept, { id: 'u2', name: 'Sam', age: 5 });
});

// The 💡 help button may take one wrong answer away, but never the right one, and always leaves at least two.
test('help never takes away the right answer', async () => {
  const ids = await page.evaluate(() => Object.entries(Topics.SKILLS).filter(([, s]) => s.make).map(([id]) => id));
  const jobs = ids.flatMap((id) => [4, 6].map((age) => [id, age]));
  const bad = [];
  let checked = 0;
  await Promise.all([0, 1, 2, 3].map(async (k) => {
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    await p.route(/^https?:/, (r) => r.abort());
    await p.goto(ROOT + '/index.html');
    for (const [id, age] of jobs.filter((_, i) => i % 4 === k)) {
      await p.evaluate((a) => localStorage.setItem('learn-v2', JSON.stringify({ current: 't', accounts: { t: { user: { id: 't', name: 'Test', age: a }, token: 'x', state: {}, pending: [] } } })), age);
      await p.goto(`${ROOT}/play.html?skill=${id}`);
      await p.click('.panel .pill');
      const r = await p.evaluate(async () => {
        const help = document.getElementById('help');
        help.click(); help.click(); help.click();
        const gone = document.querySelector('#choices button.choice.taken-away');
        if (!gone) return { gone: false };
        const left = [...document.querySelectorAll('#choices button.choice')].filter((b) => !b.disabled).length;
        // Put it back and tap it: it must be a wrong answer.
        gone.disabled = false;
        gone.classList.remove('taken-away');
        gone.click();
        await new Promise((res) => setTimeout(res, 20));
        return { gone: true, left, wrong: gone.classList.contains('wrong') || gone.classList.contains('wobble'), right: gone.classList.contains('right') || gone.classList.contains('used') };
      });
      if (r.gone) {
        checked += 1;
        if (!r.wrong || r.right) bad.push(`${id} (age ${age}): took away the right answer`);
        if (r.left < 2) bad.push(`${id} (age ${age}): only ${r.left} left`);
      }
    }
    await p.close();
  }));
  assert.deepStrictEqual(bad, []);
  assert.ok(checked > 50, `only ${checked} games took an answer away`);
});

// The 💡 tips are ways to think, never the answer: a tip must not name the right answer.
test('help tips never name the right answer', async () => {
  assert.match(require('fs').readFileSync(path.join(__dirname, '..', 'play.html'), 'utf8'), /js\/hints\.js/, 'play.html loads js/hints.js');
  await page.addScriptTag({ path: path.join(__dirname, '..', 'js', 'hints.js') });
  const leaks = await page.evaluate(async () => {
    const tipOf = (id, q) => {
      const h = HINTS[id];
      if (!h) return HINT_DEFAULT;
      if (typeof h === 'string') return h;
      const words = `${q.prompt} ${q.say || ''}`;
      const m = h.find((t) => Array.isArray(t) && new RegExp(t[0], 'i').test(words));
      return m ? m[1] : h.find((t) => typeof t === 'string');
    };
    const out = new Set();
    for (const [id, s] of Object.entries(Topics.SKILLS)) {
      if (!s.make) continue;
      for (const level of s.levels || (s.stage === 'S1' ? ['big', 'tricky'] : ['little', 'big'])) for (let i = 0; i < 200; i++) {
        const q = await s.make(level);
        const tip = tipOf(id, q);
        const word = (t) => new RegExp(`\\b${String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        // Word answers, and the letters or words of tap-in-order answers.
        const answers = q.choices ? q.choices.filter((c) => c.key === q.answer).map((c) => c.label)
          : q.order ? q.order.tiles.filter((t) => q.order.answer.includes(t.value)).map((t) => t.label) : [];
        const others = q.choices ? q.choices.filter((c) => c.key !== q.answer).map((c) => c.label) : [];
        answers.filter((a) => /^[a-z' -]{2,}$/i.test(a || '') && word(a).test(tip))
          // Fine when the tip names every choice the same way (it can't point to one).
          .filter(() => !others.length || !others.every((o) => word(o).test(tip)))
          .forEach((a) => out.add(`${id}: "${a}" is in the tip for: ${q.prompt}`));
      }
    }
    return [...out];
  });
  assert.deepStrictEqual(leaks, []);
});

// How tricky: 2 in a row that need another go move down a step, 3 right first time in a row move up,
// each device remembers the step, and the easier Stage 1 step has one wrong answer taken away.
test('the how-tricky meter moves down and up and is remembered', async () => {
  const p = await browser.newPage();
  p.setDefaultTimeout(8000);
  await p.route(/^https?:/, (r) => r.abort());
  await p.goto(ROOT + '/index.html');
  // Keep each question the game makes, from the moment the page opens, so the test knows the right answer.
  // Tap questions only: drag questions have no answer buttons.
  await p.addInitScript(() => {
    const id = localStorage.getItem('test-tap-only');
    if (!id) return;
    window.made = [];
    const swap = () => {
      const s = typeof Topics !== 'undefined' && Topics.SKILLS[id];
      if (!s || s.watched) return;
      s.watched = true;
      const make = s.make;
      Object.defineProperty(s, 'make', { get: () => (l) => { let q; do { q = make(l); } while (q.build); window.made.push(q); return q; }, set() {} });
    };
    new MutationObserver(swap).observe(document, { childList: true, subtree: true });
  });
  // plan: 'any' (the first question, in case it was made before the test could watch), 'right' first time, or 'miss' then right.
  const play = async (id, age, plan) => {
    // If the page made a question before the test could watch, open the game again.
    for (let tries = 0; tries < 8; tries++) {
      await p.evaluate(([a, i]) => { localStorage.setItem('test-tap-only', i); localStorage.removeItem('learn-steps'); localStorage.setItem('learn-v2', JSON.stringify({ current: 't', accounts: { t: { user: { id: 't', name: 'Test', age: a }, token: 'x', state: {}, pending: [] } } })); }, [age, id]);
      await p.goto(`${ROOT}/play.html?skill=${id}`);
      try { await p.click('.panel .pill', { timeout: 3000 }); } catch (e) { continue; } // sent back to sign in: again
      if (await p.evaluate(() => (window.made || []).length >= 2)) break;
    }
    return p.evaluate(async (moves) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const seen = [];
      for (const move of moves) {
        const buttons = [...document.querySelectorAll('#choices button.choice')];
        const q = window.made.find((m) => m.choices && m.choices.includes(buttons[0].choice));
        const look = { shown: buttons.length, made: q && q.choices.length };
        if (move === 'any') {
          for (const b of buttons) { b.click(); if (b.classList.contains('right')) break; }
        } else {
          const answers = [].concat(q.answer).map(String);
          const right = buttons.find((b) => answers.includes(String(b.choice.key)));
          if (move === 'miss') buttons.find((b) => b !== right).click();
          right.click();
        }
        await wait(1500);
        look.meter = document.getElementById('meter').className;
        seen.push(look);
      }
      return { seen, saved: JSON.parse(localStorage.getItem('learn-steps')) };
    }, plan);
  };

  // Age 4 starts on Easy in a younger game, and 3 right first time moves up.
  let r = await play('count-match', 4, ['any', 'miss', 'right', 'right', 'right']);
  assert.match(r.seen[3].meter, /step-0/);
  assert.match(r.seen[4].meter, /step-1 up/);
  assert.strictEqual(r.saved.t['count-match'], 1);

  // Age 6 starts on Just right in a Stage 1 game; 2 that need another go move down, and then
  // the questions have one wrong answer taken away.
  r = await play('add-subtract', 6, ['any', 'right', 'miss', 'miss', 'right']);
  assert.match(r.seen[2].meter, /step-1/);
  assert.strictEqual(r.seen[2].shown, r.seen[2].made);
  assert.match(r.seen[3].meter, /step-0 down/);
  // (Never fewer than 2 answers: a question with only 2 keeps both.)
  assert.strictEqual(r.seen[4].shown, r.seen[4].made >= 3 ? r.seen[4].made - 1 : 2);
  assert.strictEqual(r.saved.t['add-subtract'], 0);
  await p.close();
});

test('drag questions: make the number, then Done', async () => {
  const p = await browser.newPage();
  p.setDefaultTimeout(8000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/^https?:/, (r) => r.abort());
  await p.goto(ROOT + '/index.html');
  // The game makes its first question as the page opens, so the question is swapped in while it loads,
  // as soon as the game's file has run (each script is followed by a check for changes to the page).
  await p.addInitScript(() => {
    const w = JSON.parse(localStorage.getItem('test-question') || 'null');
    if (!w) return;
    const swap = () => { const s = typeof Topics !== 'undefined' && Topics.SKILLS[w.id]; if (s && !s.forced) { s.forced = true; Object.defineProperty(s, 'make', { get: () => () => JSON.parse(JSON.stringify(w.q)), set() {} }); } };
    new MutationObserver(swap).observe(document, { childList: true, subtree: true });
  });
  const go = async (id, age, q) => {
    await p.goto(ROOT + '/css/styles.css'); // leave the last game first, or it saves its player over this one
    // The swap can land just after the first question is made, or an earlier page can still be saving
    // its player: then set up the player again and open the game again.
    for (let tries = 0; tries < 8; tries++) {
      await p.evaluate(([a, w]) => {
        localStorage.setItem('test-question', JSON.stringify(w));
        localStorage.setItem('learn-v2', JSON.stringify({ current: 't', accounts: { t: { user: { id: 't', name: 'Test', age: a }, token: 'x', state: {}, pending: [] } } }));
      }, [age, { id, q }]);
      await p.goto(`${ROOT}/play.html?skill=${id}`);
      try { await p.click('.panel .pill', { timeout: 3000 }); } catch (e) { continue; }
      await p.waitForTimeout(400);
      if (await p.locator('#prompt').textContent() === q.prompt) break;
    }
    assert.strictEqual(await p.locator('#prompt').textContent(), q.prompt);
  };
  // Ten frame: 3 taps on the pile, one taken off, Done is wrong; one more, Done is right.
  await go('count-match', 5, { prompt: 'Put 3 apples in the frame.', build: { kind: 'frame', given: 0, max: 10, emoji: '🍎' }, answer: 3 });
  for (let i = 0; i < 4; i++) await p.click('.pile');
  await p.click('.cell.put >> nth=0');
  await p.click('.pile');
  await p.click('.cell.put >> nth=0');
  assert.strictEqual(await p.locator('.cell.put').count(), 3);
  await p.click('.done-btn');
  assert.ok(await p.locator('.done-btn.right').count());
  // Dragging works too: drag a counter from the pile into the frame.
  await go('count-match', 5, { prompt: 'Put 1 apple in the frame.', build: { kind: 'frame', given: 0, max: 10, emoji: '🍎' }, answer: 1 });
  const pile = await p.locator('.pile').boundingBox(); const frame = await p.locator('.frame').boundingBox();
  await p.mouse.move(pile.x + pile.width / 2, pile.y + pile.height / 2); await p.mouse.down();
  await p.mouse.move(frame.x + 40, frame.y + 30, { steps: 8 }); await p.mouse.up();
  assert.strictEqual(await p.locator('.cell.put').count(), 1);
  // Number line: tap 8 from 5, Done is right.
  await go('number-line', 7, { prompt: 'Start at 5. Hop on 3.', build: { kind: 'line', min: 0, max: 20, start: 5 }, answer: 8 });
  await p.click('.tick[data-v="8"]');
  await p.click('.done-btn');
  assert.ok(await p.locator('.done-btn.right').count());
  // Tens and ones: 3 tens and 4 ones make 34.
  await go('tens-ones', 7, { prompt: 'Make 34.', build: { kind: 'place' }, answer: 34 });
  for (let i = 0; i < 3; i++) await p.click('.source.sticks');
  for (let i = 0; i < 4; i++) await p.click('.source.cubes');
  await p.click('.done-btn');
  assert.ok(await p.locator('.done-btn.right').count());
  assert.deepStrictEqual(errs, []);
  await p.close();
});
