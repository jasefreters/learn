// Shared code for every page: signing in, syncing progress, voice, and the game loop.
// Needs js/config.js and js/rules.js loaded first.
//
// An activity calls Learn.start({ id, title, emoji, back, makeQuestion(level) }).
// makeQuestion gets 'little' or 'big' and returns:
//   { prompt, say?, show?, answer, choices: [{ key, html, label }], and optional extras
//     layout / words / flash / lead (see next() below) }
//
// How rewards work (the rules live in js/rules.js and are checked by the server):
//   - Each round is 5 questions. Get enough right first time (3 for age 4, otherwise 4)
//     and one of the game's 3 stars fills in. Stars also go in the wallet for the shop.
//   - Fill all 3 stars to win a trophy (unlocks a special reward). After that the game is
//     practice only, until a grown-up resets it on the admin page.
//
// Syncing: every change is an "op" saved on this device first, then sent to the server.
// If the device is offline the ops wait and are sent later, so nothing is lost.

const Learn = (() => {
  const QUESTIONS_PER_STAR = 5;
  const STORE_KEY = 'learn-v2';
  const needed = (level) => (level === 'big' ? 4 : 3);

  // ---------- Saved accounts on this device ----------

  const load = () => {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || { current: null, accounts: {} }; } catch { return { current: null, accounts: {} }; }
  };
  const save = (store) => localStorage.setItem(STORE_KEY, JSON.stringify(store));
  const account = () => {
    const store = load();
    return store.current ? store.accounts[store.current] || null : null;
  };
  const updateAccount = (id, change) => {
    const store = load();
    if (!store.accounts[id]) return;
    change(store.accounts[id]);
    save(store);
  };

  const opId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

  // The player as this device sees them: last server copy + changes not yet sent.
  const player = () => {
    const acc = account();
    if (!acc) return null;
    const state = JSON.parse(JSON.stringify({ ...Rules.newState(), ...acc.state }));
    acc.pending.forEach((op) => Rules.apply(state, op, acc.user.age));
    return {
      ...state,
      id: acc.user.id,
      name: acc.user.name,
      age: acc.user.age,
      stage: Rules.stageForAge(acc.user.age),
      level: Rules.levelForAge(acc.user.age),
      unsent: acc.pending.length,
    };
  };

  const changed = () => window.dispatchEvent(new Event('learn:update'));

  // ---------- Talking to the server ----------

  const api = async (method, path, body, token) => {
    const res = await fetch(LEARN_CONFIG.api + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) {
      const err = new Error(data.error || 'Something went wrong');
      err.status = res.status;
      throw err;
    }
    return data;
  };

  const signedIn = (data) => {
    const store = load();
    const old = store.accounts[data.user.id];
    store.accounts[data.user.id] = { user: data.user, token: data.token, state: data.state, pending: old ? old.pending : [] };
    store.current = data.user.id;
    save(store);
    changed();
    flush();
  };
  const signUp = async (name, age, passcode) => signedIn(await api('POST', '/api/signup', { name, age, passcode }));
  const signIn = async (name, passcode) => signedIn(await api('POST', '/api/login', { name, passcode }));
  const switchTo = (id) => {
    const store = load();
    store.current = store.accounts[id] ? id : null;
    save(store);
    changed();
    refresh();
  };
  const signOut = async (id) => {
    const store = load();
    const acc = store.accounts[id];
    if (!acc) return;
    if (acc.pending.length) await flush();
    try { await api('POST', '/api/logout', null, acc.token); } catch { /* offline is fine */ }
    const fresh = load();
    delete fresh.accounts[id];
    if (fresh.current === id) fresh.current = null;
    save(fresh);
    changed();
  };
  const savedAccounts = () => Object.values(load().accounts);

  // The server said this device's sign-in is no longer valid (e.g. passcode changed).
  const expired = (id) => {
    updateAccount(id, (acc) => { acc.expired = true; });
    changed();
  };

  let sending = false;
  let retryTimer = null;
  let retryDelay = 3000;
  const flush = async () => {
    const acc = account();
    if (!acc || !acc.pending.length || sending) return;
    sending = true;
    const batch = acc.pending.slice(0, 50);
    try {
      const data = await api('POST', '/api/ops', { ops: batch }, acc.token);
      const done = new Set(data.results.map((r) => r.id));
      updateAccount(acc.user.id, (a) => {
        a.state = data.state;
        a.user = data.user;
        a.pending = a.pending.filter((op) => !done.has(op.id));
      });
      retryDelay = 3000;
      changed();
      sending = false;
      if (account() && account().pending.length) flush();
    } catch (err) {
      sending = false;
      if (err.status === 401) { expired(acc.user.id); return; }
      clearTimeout(retryTimer);
      retryTimer = setTimeout(flush, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 60000);
    }
  };
  const refresh = async () => {
    const acc = account();
    if (!acc) return;
    try {
      const data = await api('GET', '/api/state', null, acc.token);
      updateAccount(acc.user.id, (a) => { a.state = data.state; a.user = data.user; delete a.expired; });
      changed();
      flush();
    } catch (err) {
      if (err.status === 401) expired(acc.user.id);
    }
  };

  // Make a change: it shows straight away and is sent to the server in the background.
  const act = (op) => {
    const acc = account();
    if (!acc) return { ok: false, reason: 'signed-out' };
    const full = { ...op, id: opId() };
    const check = JSON.parse(JSON.stringify({ ...Rules.newState(), ...acc.state }));
    acc.pending.forEach((o) => Rules.apply(check, o, acc.user.age));
    const result = Rules.apply(check, full, acc.user.age);
    if (result.ok) {
      updateAccount(acc.user.id, (a) => { a.pending.push(full); });
      changed();
      flush();
    }
    return result;
  };

  window.addEventListener('online', () => { flush(); refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);

  // Pages other than the home page send you to sign in first.
  const requirePlayer = () => {
    const p = player();
    if (!p) { location.replace('index.html'); return null; }
    refresh();
    return p;
  };

  // ---------- Little helpers ----------

  const esc = (text) => String(text).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const withDistractors = (correct, pool, count) =>
    shuffle([correct, ...shuffle(pool.filter((x) => x !== correct)).slice(0, count - 1)]);
  const numbersNear = (n, min, max, count) => {
    const pool = [];
    for (let i = Math.max(min, n - 3); i <= Math.min(max, n + 3); i++) pool.push(i);
    if (pool.length < count) for (let i = min; i <= max && pool.length < count; i++) if (!pool.includes(i)) pool.push(i);
    return withDistractors(n, pool, count);
  };

  const applyBackground = (p = player()) => {
    const bg = p && Rules.BACKGROUNDS[p.background] ? Rules.BACKGROUNDS[p.background] : Rules.BACKGROUNDS.sunny;
    document.body.style.background = bg.css;
    document.body.style.backgroundAttachment = 'fixed';
  };
  const starSlots = (filled) =>
    [...Array(Rules.STARS_PER_ACTIVITY)].map((_, i) => `<span class="${i < filled ? 'on' : ''}">★</span>`).join('');
  const face = (p) => `<span class="face">${Avatar.of(p, { cls: 'avatar-svg mini', withPet: false })}</span>`;

  // ---------- Voice ----------

  let voice = null;
  const findVoice = () => {
    const voices = speechSynthesis.getVoices();
    voice = voices.find((v) => v.lang === 'en-AU') || voices.find((v) => v.lang === 'en-GB')
      || voices.find((v) => v.lang.startsWith('en')) || null;
  };
  if ('speechSynthesis' in window) {
    findVoice();
    speechSynthesis.addEventListener('voiceschanged', findVoice);
  }
  const say = (text) => {
    if (!text || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = 0.85;
    u.pitch = 1.1;
    speechSynthesis.speak(u);
  };

  const confetti = (bits = ['🎉', '⭐', '🌈', '🎈', '✨', '💖']) => {
    for (let i = 0; i < 26; i++) {
      const bit = document.createElement('span');
      bit.className = 'confetti';
      bit.textContent = pick(bits);
      bit.style.left = `${Math.random() * 100}vw`;
      bit.style.animationDelay = `${Math.random() * 0.6}s`;
      document.body.append(bit);
      setTimeout(() => bit.remove(), 3200);
    }
  };

  // A pop-up card. buttons: [{ label, href } or { label, onClick, plain }]
  const panel = ({ icon, title, text = '', buttons }) => {
    const cover = document.createElement('div');
    cover.className = 'cover';
    cover.innerHTML = `<div class="panel" role="dialog" aria-label="${esc(title)}">
      <div class="panel-icon">${icon}</div><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
      <div class="panel-buttons"></div></div>`;
    buttons.forEach((b) => {
      const el = document.createElement(b.href ? 'a' : 'button');
      el.className = b.plain ? 'pill' : 'pill go-pill';
      el.textContent = b.label;
      if (b.href) el.href = b.href;
      el.addEventListener('click', () => { cover.remove(); if (b.onClick) b.onClick(); });
      cover.querySelector('.panel-buttons').append(el);
    });
    document.body.append(cover);
    return cover;
  };

  // Header bar used on most pages.
  const bar = (title, back = 'index.html') => `
    <header class="bar">
      <a class="round" href="${back}" aria-label="Back">⬅️</a>
      <h1>${title}</h1>
      <div class="wallet" data-wallet aria-live="polite"></div>
      <a class="round me" href="me.html" aria-label="My avatar" data-face></a>
    </header>`;
  const fillBar = () => {
    const p = player();
    if (!p) return;
    document.querySelectorAll('[data-wallet]').forEach((el) => { el.textContent = `⭐ ${p.wallet}`; });
    document.querySelectorAll('[data-face]').forEach((el) => { el.innerHTML = face(p); });
  };
  window.addEventListener('learn:update', fillBar);

  // ---------- Game loop ----------

  const start = (activity) => {
    const id = activity.id;
    let p = requirePlayer();
    if (!p) return;
    document.title = `${activity.title} · Let's Learn!`;
    applyBackground(p);
    document.body.innerHTML = `
      ${bar(`${activity.emoji} ${activity.title}`, activity.back)}
      <div class="slots big-slots" id="slots" aria-label="Stars in this game"></div>
      <main class="play">
        <p class="practice" id="practice" hidden>🎯 Practice mode: you've won all the stars here!</p>
        <div class="dots" id="dots" aria-hidden="true"></div>
        <div class="ask">
          <p class="prompt" id="prompt"></p>
          <button class="round" id="again" aria-label="Hear it again">🔊</button>
        </div>
        <div class="show" id="show"></div>
        <div class="choices" id="choices"></div>
      </main>`;

    const $ = (el) => document.getElementById(el);
    const allowed = Rules.skillsForAge(p.age).includes(id);
    let current = null;
    let busy = false;
    let missed = false;
    let results = [];

    const showStatus = () => {
      p = player();
      if (!p) return;
      $('slots').innerHTML = starSlots(p.activityStars[id] || 0);
      $('practice').hidden = !Rules.isDone(p, id) && allowed;
      if (!allowed) $('practice').textContent = '🎯 Practice mode: this game is for a different age.';
      $('dots').innerHTML = [...Array(QUESTIONS_PER_STAR)].map((_, i) =>
        `<span class="${i < results.length ? (results[i] ? 'good' : 'ok') : ''}"></span>`).join('');
      fillBar();
    };
    window.addEventListener('learn:update', showStatus);

    // What the voice reads: the question, plus the answers when they are words.
    const speech = () => {
      const q = current.say || current.prompt;
      return current.words ? `${q} ${current.choices.map((c) => c.label).join(', or, ')}?` : q;
    };

    let flashTimer = null;
    const next = () => {
      busy = false;
      missed = false;
      clearTimeout(flashTimer);
      current = activity.makeQuestion(p.level);
      $('prompt').textContent = current.prompt;
      $('show').innerHTML = current.show || '';
      // Optional extras a question can ask for:
      //   layout: 'column'  answers stacked (good for comparing lengths)
      //   words: true       answers are words: smaller text, read aloud
      //   flash: ms         hide the picture after a quick look
      //   lead: html        a picture placed before the answers
      $('choices').className = `choices ${current.layout || ''}`;
      const buttons = current.choices.map((choice) => {
        const button = document.createElement('button');
        button.className = `choice ${current.words ? 'words' : ''}`;
        button.innerHTML = choice.html;
        button.setAttribute('aria-label', choice.label);
        button.addEventListener('click', () => answer(button, choice));
        return button;
      });
      if (current.lead) {
        const lead = document.createElement('span');
        lead.className = 'lead';
        lead.innerHTML = current.lead;
        buttons.unshift(lead);
      }
      $('choices').replaceChildren(...buttons);
      if (current.flash) {
        flashTimer = setTimeout(() => { $('show').innerHTML = '<div class="peek">🙈</div>'; }, current.flash);
      }
      say(speech());
    };

    const endRound = () => {
      const rightFirstTime = results.filter(Boolean).length;
      results = [];
      p = player();
      if (rightFirstTime < needed(p.level)) {
        showStatus();
        say("So close! Let's try again.");
        panel({ icon: '💪', title: 'So close!',
          text: `You got ${rightFirstTime} right first time. Get ${needed(p.level)} to fill a star.`,
          buttons: [{ label: 'Try again', onClick: next }] });
        return;
      }
      const r = act({ t: 'star', skill: id });
      showStatus();
      if (!r.ok) {
        say('Great practice!');
        panel({ icon: '🎯', title: 'Great practice!', text: `You got ${rightFirstTime} out of ${QUESTIONS_PER_STAR}.`,
          buttons: [{ label: 'Keep going', onClick: next }, { label: 'Pick another game', plain: true, href: activity.back }] });
        return;
      }
      if (r.event === 'trophy') {
        confetti(['🏆', '⭐', '🎉', '✨']);
        say('You won a trophy! You can unlock a special reward!');
        panel({ icon: '🏆', title: 'You won a trophy!', text: 'Pick a special reward to unlock.',
          buttons: [{ label: '🎁 Unlock a reward', href: 'me.html#rewards' },
                    { label: 'Pick another game', plain: true, href: activity.back }] });
        return;
      }
      const filled = player().activityStars[id] || 0;
      confetti(['⭐', '✨']);
      say('You earned a star!');
      panel({ icon: '⭐', title: 'You earned a star!', text: `${Rules.STARS_PER_ACTIVITY - filled} more for a trophy!`,
        buttons: [{ label: 'Keep going', onClick: next }] });
    };

    const answer = (button, choice) => {
      if (busy || button.disabled) return;
      if (choice.key !== current.answer) {
        missed = true;
        button.classList.add('wrong');
        button.disabled = true;
        say('Try again!');
        return;
      }
      busy = true;
      button.classList.add('right');
      results.push(!missed);
      showStatus();
      say(missed ? 'You got it!' : pick(['Great job!', 'Well done!', 'Brilliant!', 'Super!', 'Yes!']));
      setTimeout(results.length === QUESTIONS_PER_STAR ? endRound : next, 1300);
    };

    $('again').addEventListener('click', () => { if (current) say(speech()); });
    showStatus();
    // Browsers only allow speech after a tap, so the first question waits for "Play!".
    panel({ icon: `<span class="panel-avatar">${Avatar.of(p)}</span>`, title: `Hi ${p.name}!`,
      text: Rules.isDone(p, id) ? 'You already won the trophy here. Play for practice!' : `Fill the ${Rules.STARS_PER_ACTIVITY} stars to win a trophy!`,
      buttons: [{ label: '▶ Play!', onClick: next }] });
  };

  return {
    player, act, signUp, signIn, signOut, switchTo, savedAccounts, refresh, flush, requirePlayer, api,
    esc, rand, pick, shuffle, withDistractors, numbersNear,
    applyBackground, starSlots, face, say, confetti, panel, bar, fillBar, start,
  };
})();
