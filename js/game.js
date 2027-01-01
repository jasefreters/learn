// Shared code for every page: signing in, syncing progress, voice, sounds, and the game loop.
// Needs js/config.js, js/rules.js, js/avatar.js and js/sound.js loaded first.
//
// An activity calls Learn.start({ id, title, emoji, back, theme, makeQuestion(level) }).
// makeQuestion gets 'little' or 'big' and returns:
//   { prompt, say?, show?, answer, choices: [{ key, html, label }], and optional extras
//     layout / words / flash / lead (see next() below) }
//
// How rewards work (the rules live in js/rules.js and are checked by the server):
//   - Each round is 5 questions. Get enough right first time (3 for age 4, otherwise 4)
//     and one of the game's 3 stars fills in. Stars also go in the star jar for the shop.
//   - Fill all 3 stars to win a trophy (unlocks a special reward). After that the game is
//     practice only, until a grown-up resets it on the admin page.
//
// How tricky (the meter beside the stars): a game can pass steps, easiest first, e.g.
//   steps: [{ level: 'little' }, { level: 'big' }]       the game's own easier and harder questions
//   steps: [{ level: 'big', fewer: true }, { level: 'big' }]   easier = one wrong answer taken away
//     before the question starts, and a longer quick look
// 3 right first time in a row moves up a step; 2 in a row that needed another go (or 💡 taking one
// away) moves down a step. Each device remembers each child's step in each game (STEP_KEY). Stars
// can be won at any step.
//
// Syncing: every change is an "op" saved on this device first, then sent to the server.
// If the device is offline the ops wait and are sent later, so nothing is lost.

const Learn = (() => {
  const QUESTIONS_PER_STAR = 5;
  const STORE_KEY = 'learn-v2';
  const needed = (level) => (level === 'big' ? 4 : 3);
  const STEP_KEY = 'learn-steps';
  const STEP_LOOKS = [{ icon: '🌱', name: 'Easy' }, { icon: '🌿', name: 'Just right' }, { icon: '🌳', name: 'Tricky!' }];
  const TRICKY = 2; // the step that is Tricky
  const WARM_UP = 2; // easy questions to start a game she is learning
  const UP_AFTER = 3;
  const DOWN_AFTER = 2;
  const savedStep = (who, game) => {
    try { const n = (JSON.parse(localStorage.getItem(STEP_KEY)) || {})[who]?.[game]; return Number.isInteger(n) ? n : null; } catch { return null; }
  };
  const saveStep = (who, game, n) => {
    try {
      const all = JSON.parse(localStorage.getItem(STEP_KEY)) || {};
      all[who] = { ...all[who], [game]: n };
      localStorage.setItem(STEP_KEY, JSON.stringify(all));
    } catch { /* private browsing: the step just isn't remembered */ }
  };

  // ---------- Saved accounts on this device ----------

  const load = () => {
    let store = null;
    try { store = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { /* unreadable: start again */ }
    if (!store || typeof store !== 'object' || !store.accounts || typeof store.accounts !== 'object') return { current: store && store.current || null, accounts: {} };
    // Mend a saved player that lost its details (an older copy of the site saved a wi-fi sign-in
    // page's answer as if it came from the server). The sign-in token is kept, so the next
    // refresh from the server fills the details back in; until then it counts as signed out.
    Object.entries(store.accounts).forEach(([key, a]) => {
      if (!a || typeof a !== 'object') { delete store.accounts[key]; return; }
      if (!a.user || a.user.id == null) a.user = { id: a.user && a.user.id != null ? a.user.id : key };
      if (!a.state || typeof a.state !== 'object') a.state = {};
      if (!Array.isArray(a.pending)) a.pending = [];
    });
    return store;
  };
  // A saved player with a name and age (not one waiting for the server to fill its details back in).
  const whole = (a) => !!(a && a.user && a.user.name && Number.isFinite(a.user.age));
  const save = (store) => localStorage.setItem(STORE_KEY, JSON.stringify(store));
  // The signed-in account, or another one saved on this device (playing together).
  const account = (id) => {
    const store = load();
    const key = id ?? store.current;
    return key ? store.accounts[key] || null : null;
  };
  const updateAccount = (id, change) => {
    const store = load();
    if (!store.accounts[id]) return;
    change(store.accounts[id]);
    save(store);
  };

  const opId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

  // The player as this device sees them: last server copy + changes not yet sent.
  const player = (id) => {
    const acc = account(id);
    if (!whole(acc)) return null;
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
    let data = null;
    try { data = await res.json(); } catch { /* not the server: a wi-fi sign-in page or a web filter */ }
    if (res.ok && (!data || typeof data !== 'object')) throw Object.assign(new Error("Can't reach the server"), { status: 0 });
    data = data || {};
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
    if (acc.pending.length) await flush(id);
    try { await api('POST', '/api/logout', null, acc.token); } catch { /* offline is fine */ }
    const fresh = load();
    delete fresh.accounts[id];
    if (fresh.current === id) fresh.current = null;
    save(fresh);
    changed();
  };
  const savedAccounts = () => Object.values(load().accounts).filter(whole);

  // The server said this device's sign-in is no longer valid (e.g. passcode changed).
  const expired = (id) => {
    updateAccount(id, (acc) => { acc.expired = true; });
    changed();
  };

  const sending = new Set(); // accounts with a batch on its way
  const retryTimers = {};
  let retryDelay = 3000;
  const flush = async (id) => {
    const acc = account(id);
    if (!acc || !acc.pending.length || sending.has(acc.user.id)) return;
    const me = acc.user.id;
    sending.add(me);
    const batch = acc.pending.slice(0, 50);
    try {
      const data = await api('POST', '/api/ops', { ops: batch }, acc.token);
      if (!data.state || !data.user || !Array.isArray(data.results)) throw new Error("The server's answer was cut short");
      const done = new Set(data.results.map((r) => r.id));
      updateAccount(acc.user.id, (a) => {
        a.state = data.state;
        a.user = data.user;
        a.pending = a.pending.filter((op) => !done.has(op.id));
      });
      retryDelay = 3000;
      changed();
      sending.delete(me);
      if (account(me) && account(me).pending.length) flush(me);
    } catch (err) {
      sending.delete(me);
      if (err.status === 401) { expired(me); return; }
      clearTimeout(retryTimers[me]);
      retryTimers[me] = setTimeout(() => flush(me), retryDelay);
      retryDelay = Math.min(retryDelay * 2, 60000);
    }
  };
  // Send every saved account's changes (another player may have played together on this device).
  const flushAll = () => Object.keys(load().accounts).forEach((k) => flush(k));
  const refresh = async () => {
    const acc = account();
    if (!acc) return;
    try {
      const data = await api('GET', '/api/state', null, acc.token);
      if (!data.state || !data.user) return;
      updateAccount(acc.user.id, (a) => { a.state = data.state; a.user = data.user; delete a.expired; });
      changed();
      flush();
    } catch (err) {
      if (err.status === 401) expired(acc.user.id);
    }
  };

  // Make a change: it shows straight away and is sent to the server in the background.
  // id: another saved account on this device (playing together); the signed-in one if left out.
  const act = (op, id) => {
    const acc = account(id);
    if (!acc) return { ok: false, reason: 'signed-out' };
    const full = { ...op, id: opId() };
    const check = JSON.parse(JSON.stringify({ ...Rules.newState(), ...acc.state }));
    acc.pending.forEach((o) => Rules.apply(check, o, acc.user.age));
    const result = Rules.apply(check, full, acc.user.age);
    if (result.ok) {
      updateAccount(acc.user.id, (a) => { a.pending.push(full); });
      changed();
      flush(acc.user.id);
    }
    return result;
  };

  window.addEventListener('online', () => { flushAll(); refresh(); });
  setTimeout(flushAll, 1500);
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
  // Filled stars ★ and empty stars ☆ (different shapes, not just colours).
  const starSlots = (filled) =>
    [...Array(Rules.STARS_PER_ACTIVITY)].map((_, i) => (i < filled ? '<span class="on">★</span>' : '<span>☆</span>')).join('');
  const face = (p) => `<span class="face">${Avatar.of(p, { cls: 'avatar-svg mini', withPet: false, faceOnly: true })}</span>`;
  const icon = (name, alt = '') => `<img class="ui-icon" src="img/ui/${name}.png" alt="${alt}">`;

  // Moving between pages. Newer browsers (iPadOS 18.2+, Chrome) blend one page into the next:
  // the island you tap grows into the big picture on its island page, and a game card opens
  // up into the game. The pair share a "morph" name: 'place' (island) or 'game' (game card).
  // Older browsers get a quick zoom-and-fade instead of a hard jump.
  const canMorph = typeof window.CSSViewTransitionRule !== 'undefined';
  const MORPH_KEY = 'learn-morph';
  const morphs = () => { try { return JSON.parse(sessionStorage.getItem(MORPH_KEY)) || {}; } catch (e) { return {}; } };
  // Give el the morph name, taking it off anything else on this page that has it.
  const morph = (el, name) => {
    if (!el) return;
    document.querySelectorAll(`[data-morph="${name}"]`).forEach((o) => { o.style.viewTransitionName = ''; o.removeAttribute('data-morph'); });
    el.style.viewTransitionName = name;
    el.dataset.morph = name;
  };
  // On the map or an island page: name the island or card the child just came back from,
  // so the big picture shrinks back into it.
  const morphBack = (name, find) => {
    const id = morphs()[name];
    if (id) morph(find(id), name);
  };
  // Tap something for pre-readers: it makes a sound, then goes. Opens a place or game.
  // Only a short pop and bounce first, so it feels instant.
  // (`words` was spoken here, but leaving the page cut it off, and waiting for it was slow.)
  const sayThenGo = (el, words, href, name) => {
    Sound.play('pop');
    el.classList.add('chosen');
    const kind = name || (el.classList.contains('spot') ? 'place' : el.classList.contains('game-card') ? 'game' : '');
    if (kind) {
      morph(kind === 'place' ? el.querySelector('.spot-img') : el, kind);
      const id = new URL(href, location.href).searchParams.get(kind === 'place' ? 'id' : 'skill');
      try { sessionStorage.setItem(MORPH_KEY, JSON.stringify({ ...morphs(), [kind]: id })); } catch (e) { /* private mode */ }
    }
    if (canMorph || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTimeout(() => { location.href = href; }, 160);
      return;
    }
    // Older browsers: zoom towards what was tapped while the page fades.
    const box = el.getBoundingClientRect();
    document.documentElement.style.setProperty('--zoom-x', `${box.left + box.width / 2}px`);
    document.documentElement.style.setProperty('--zoom-y', `${box.top + box.height / 2 + window.scrollY}px`);
    document.body.classList.add('leaving');
    setTimeout(() => { location.href = href; }, 300);
  };
  // Travelling between the map and a place goes through its door (see "Flying into a building" in
  // the CSS). tripGo leaves this page: kind 'in' (into a place) or 'out' (back to the map), with the
  // colour of the page being opened and the door's spot on screen. A circle of that colour opens from
  // the door, then the next page opens out of it.
  const stillPlease = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tripGo = (href, { kind = 'in', colour = '#fff', x = innerWidth / 2, y = innerHeight / 2, wait = 0, shrink = false } = {}) => {
    try { sessionStorage.setItem('learn-trip', JSON.stringify({ t: Date.now() + wait, kind, colour })); } catch (e) { /* private mode */ }
    if (stillPlease()) { location.href = href; return; }
    setTimeout(() => {
      const root = document.documentElement;
      root.style.setProperty('--door-x', `${x}px`);
      root.style.setProperty('--door-y', `${y}px`);
      if (shrink) {
        root.style.background = colour;
        document.body.classList.add('shrinking');
        setTimeout(() => { location.href = href; }, 480);
        return;
      }
      const portal = document.createElement('div');
      portal.className = 'portal';
      portal.style.setProperty('--portal', colour);
      document.body.append(portal);
      setTimeout(() => { location.href = href; }, 760);
    }, wait);
  };
  // Where a door is: put it on this page's arrival circle (html.trip-in / trip-out).
  const doorAt = (x, y) => {
    document.documentElement.style.setProperty('--door-x', `${x}px`);
    document.documentElement.style.setProperty('--door-y', `${y}px`);
  };
  // Sounds on arrival only play if this page is already allowed to make sound. (Otherwise they'd
  // wait and all play at once on the first tap.)
  const soundReady = () => { const a = Sound.context(); return Boolean(a && a.state === 'running'); };
  // For the first moments on a page, things arrive one after another (see "Moving between pages" in the CSS).
  const root0 = document.documentElement;
  root0.classList.add('arriving');
  setTimeout(() => root0.classList.remove('arriving'), 2600);
  setTimeout(() => { root0.classList.remove('trip-in', 'trip-out'); root0.style.removeProperty('background'); }, 900);
  // Coming back with the browser's back button: undo the fade and clouds so the page isn't left blank.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    document.body.classList.remove('leaving');
    root0.classList.remove('travelling');
    root0.style.removeProperty('background');
    document.body.classList.remove('shrinking');
    document.querySelectorAll('.portal').forEach((el) => el.remove());
  });

  // ---------- Voice ----------

  // Pick the most natural-sounding English voice this device has. Newer "Natural",
  // "Neural", "Enhanced", "Premium" and Siri voices sound far less robotic than the defaults.
  // Australian voices first, then British, then any English.
  let voice = null;
  const QUALITY = [/natural/i, /neural/i, /premium/i, /enhanced/i, /siri/i, /google/i];
  const LOCALES = ['en-AU', 'en-GB', 'en-NZ', 'en-IE', 'en-US'];
  const score = (v) => {
    const lang = v.lang.replace('_', '-');
    const loc = LOCALES.indexOf(lang);
    const q = QUALITY.findIndex((re) => re.test(v.name));
    return (q >= 0 ? (QUALITY.length - q) * 10 : 0) + (loc >= 0 ? LOCALES.length - loc : 0) + (/karen|catherine|libby|natasha|serena|kate|sonia/i.test(v.name) ? 3 : 0);
  };
  const findVoice = () => {
    const english = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
    english.sort((a, b) => score(b) - score(a));
    voice = english[0] || null;
  };
  if ('speechSynthesis' in window) {
    findVoice();
    speechSynthesis.addEventListener('voiceschanged', findVoice);
  }
  const deviceSay = (text) => {
    if (!text || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = 0.9;
    u.pitch = 1.05;
    speechSynthesis.speak(u);
  };
  // Stop all talking straight away (AI voice, a line about to be said, and the device voice).
  const hush = () => {
    if (typeof Voice !== 'undefined') Voice.stop();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  };
  // The AI voice (js/voice.js) when it's ready on this device, otherwise the device's own voice.
  // When the sound button is off, nothing is read out, except when the child taps a 🔊 button
  // on purpose (say(text, { asked: true })).
  const say = (text, { asked = false } = {}) => {
    if (!text || (Sound.muted && !asked)) return;
    if (typeof Voice !== 'undefined' && Voice.speak(text, deviceSay)) return;
    deviceSay(text);
  };
  // Lines that come up all the time: make them early so they play straight away.
  if (typeof Voice !== 'undefined') {
    Voice.prefetch(['Try again!', 'Great job!', 'You earned a star!', 'Well done!', 'Yes!', 'You got it!', 'Brilliant!', 'Super!', "So close! Let's try again."]);
  }

  const confetti = (bits = ['🎉', '⭐', '🌈', '🎈', '✨', '💖'], count = 26) => {
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('span');
      bit.className = 'confetti';
      bit.textContent = pick(bits);
      bit.style.left = `${Math.random() * 100}vw`;
      bit.style.animationDelay = `${Math.random() * 0.6}s`;
      document.body.append(bit);
      setTimeout(() => bit.remove(), 3200);
    }
  };

  // A pop-up card. buttons: [{ label, href } or { label, onClick, plain }].
  // It's a proper dialog: focus moves into it, Tab stays inside, Escape closes it.
  const panel = ({ icon: art, title, text = '', buttons, big = false }) => {
    const before = document.activeElement;
    const cover = document.createElement('div');
    cover.className = 'cover';
    cover.innerHTML = `<div class="panel ${big ? 'big' : ''}" role="dialog" aria-modal="true" aria-labelledby="panel-title">
      <div class="panel-icon">${art}</div><h2 id="panel-title">${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
      <div class="panel-buttons"></div></div>`;
    const close = (b) => {
      cover.remove();
      if (before && before.focus && document.contains(before)) before.focus();
      if (b && b.onClick) b.onClick();
    };
    const els = buttons.map((b) => {
      const el = document.createElement(b.href ? 'a' : 'button');
      el.className = `${b.plain ? 'pill' : 'pill go-pill'}${b.danger ? ' danger' : ''}`;
      el.textContent = b.label;
      if (b.href) el.href = b.href;
      el.addEventListener('click', () => { Sound.play('tap'); close(b); });
      cover.querySelector('.panel-buttons').append(el);
      return el;
    });
    cover.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        const fallback = buttons.findIndex((b) => b.plain);
        els[fallback >= 0 ? fallback : 0].click();
      }
      if (e.key === 'Tab') {
        const i = els.indexOf(document.activeElement);
        const nextI = e.shiftKey ? (i <= 0 ? els.length - 1 : i - 1) : (i + 1) % els.length;
        e.preventDefault();
        els[nextI].focus();
      }
    });
    document.body.append(cover);
    els[0].focus();
    return cover;
  };

  // ---------- No zooming in games ----------
  // Small fingers pinch by accident, so games and reading don't zoom. Every other page does, for anyone who
  // needs bigger text. iPads ignore "user-scalable=no", so pinches are stopped here (double-tap zoom is
  // stopped by touch-action in the CSS).
  if (/\/(play|read|check|lesson)\.html$/.test(location.pathname)) {
    ['gesturestart', 'gesturechange'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
    document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    document.addEventListener('touchend', (e) => { if (e.touches.length > 0) e.preventDefault(); }, { passive: false });
  }

  // ---------- Full screen ----------
  // Browsers leave full screen whenever a new page opens. So when full screen starts, this page
  // becomes a "frame" that stays on screen and every page after it opens inside, which keeps
  // full screen on. iPhones can't do full screen in the browser: there the button explains
  // Add to Home Screen, which opens it like an app.
  const root = document.documentElement;
  const sameTop = (() => { try { return window.top !== window && window.top.document.body.classList.contains('full-shell'); } catch (e) { return false; } })();
  const topDoc = sameTop ? window.top.document : document;
  const topRoot = topDoc.documentElement;
  const canFull = Boolean(topRoot.requestFullscreen || topRoot.webkitRequestFullscreen);
  const isFull = () => Boolean(topDoc.fullscreenElement || topDoc.webkitFullscreenElement);
  const asApp = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const FULL_SVG = '<svg class="full-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/></svg>';
  const EXIT_SVG = '<svg class="full-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6"/></svg>';
  const fullButton = (cls) => (asApp() ? '' : `<button class="${cls} full-btn${canFull ? '' : ' no-api'}" data-full aria-label="Full screen" title="Full screen">${FULL_SVG}</button>`);
  // Turn this page into the frame that holds every page from now on.
  const makeShell = () => {
    if (sameTop || document.body.classList.contains('full-shell')) return;
    hush();
    const frame = document.createElement('iframe');
    frame.className = 'full-frame';
    frame.title = document.title;
    frame.allow = 'fullscreen; autoplay; microphone';
    frame.src = location.href;
    document.body.className = 'full-shell';
    document.body.removeAttribute('style');
    document.body.replaceChildren(frame);
    frame.addEventListener('load', () => {
      try {
        // Keep the address and tab title in step, so a refresh opens the page being used.
        const inner = frame.contentWindow;
        document.title = inner.document.title;
        history.replaceState(null, '', inner.location.href);
        inner.focus();
      } catch (e) { /* not ours */ }
    });
  };
  const enterFull = () => {
    const go = topRoot.requestFullscreen || topRoot.webkitRequestFullscreen;
    try {
      const r = go.call(topRoot);
      if (r && r.then) r.then(makeShell, () => {}); else makeShell();
    } catch (e) { /* not allowed here */ }
  };
  const exitFull = () => {
    const go = topDoc.exitFullscreen || topDoc.webkitExitFullscreen;
    if (go) { const r = go.call(topDoc); if (r && r.catch) r.catch(() => {}); }
  };
  const showFull = () => {
    const on = isFull();
    document.querySelectorAll('[data-full]').forEach((el) => {
      el.innerHTML = on ? EXIT_SVG : FULL_SVG;
      el.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
      el.title = el.getAttribute('aria-label');
    });
  };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => topDoc.addEventListener(ev, showFull));
  const fullTapped = () => {
    Sound.play('tap');
    if (!canFull) {
      const iPhone = /iPhone|iPod/.test(navigator.userAgent);
      panel({
        icon: '📱',
        title: 'Make it full screen',
        text: iPhone
          ? 'Tap the Share button (the square with an arrow), then "Add to Home Screen". Open Let\'s Learn from the new icon and it fills the whole screen, like an app.'
          : 'Add this site to your home screen from the browser menu, then open it from the new icon to fill the whole screen.',
        buttons: [{ label: 'OK' }],
      });
      return;
    }
    if (isFull()) exitFull(); else enterFull();
  };

  // Header bar used on most pages.
  const bar = (title, back = 'index.html') => `
    <header class="bar">
      <a class="round" href="${back}" aria-label="Back">⬅</a>
      <h1>${title}</h1>
      <button class="round sound-btn" data-sound aria-label="Sounds and talking on or off" title="Sounds and talking on or off"></button>
      ${fullButton('round')}
      <a class="wallet" href="shop.html" data-wallet aria-label="Stars to spend"></a>
      <a class="round me" href="me.html" aria-label="My avatar" data-face></a>
    </header>`;
  const fillBar = () => {
    const p = player();
    if (!p) return;
    document.querySelectorAll('[data-wallet]').forEach((el) => { el.innerHTML = `${icon('star-jar')}<b>${p.wallet}</b>`; });
    document.querySelectorAll('[data-face]').forEach((el) => { el.innerHTML = face(p); });
    document.querySelectorAll('[data-sound]').forEach((el) => {
      el.innerHTML = `${icon('speaker')}${Sound.muted ? '<span class="muted-x" aria-hidden="true">✕</span>' : ''}`;
      el.setAttribute('aria-pressed', String(!Sound.muted));
    });
  };
  window.addEventListener('learn:update', fillBar);
  document.addEventListener('DOMContentLoaded', showFull);
  document.addEventListener('click', (e) => {
    const word = e.target.closest('[data-say]');
    if (word) { Sound.play('tap'); say(word.dataset.say, { asked: true }); return; }
    if (e.target.closest('[data-full]')) { fullTapped(); return; }
    const btn = e.target.closest('[data-sound]');
    if (btn) { if (Sound.toggle()) hush(); fillBar(); }
  });

  // ---------- Tricky ones ----------
  // Questions a child got wrong first time are kept on this device (per player), then asked
  // again in "Practice my tricky ones". Two right-first-time answers later, one is "fixed".
  const TRICKY_MAX = 40;
  const TRICKY_FIXED_AFTER = 2;
  const trickyKey = () => { const p = player(); return p ? `learn-tricky-${p.id || p.name}` : null; };
  const trickyList = () => {
    const key = trickyKey();
    try { return key ? JSON.parse(localStorage.getItem(key) || '[]') : []; } catch { return []; }
  };
  const trickySave = (list) => { const key = trickyKey(); if (key) localStorage.setItem(key, JSON.stringify(list.slice(-TRICKY_MAX))); };
  const trickySig = (skill, q) => `${skill}|${q.say || q.prompt}|${JSON.stringify(q.order ? q.order.answer : q.answer)}|${(q.show || '').length}`;
  // Only plain questions can be kept and asked again later (nothing that needs code to run).
  const plain = (q) => { try { return JSON.stringify(JSON.parse(JSON.stringify(q))) === JSON.stringify(q) && !Object.values(q).some((v) => typeof v === 'function'); } catch { return false; } };
  // Returns 'added', 'again', 'better', 'fixed' or ''.
  const trickyNote = (skill, q, wasMissed) => {
    if (!skill || skill === 'tricky' || !Topics.SKILLS[skill]) return '';
    const list = trickyList();
    const sig = trickySig(skill, q);
    const i = list.findIndex((t) => t.sig === sig);
    if (wasMissed) {
      if (i >= 0) { list[i].misses += 1; list[i].wins = 0; list[i].at = Date.now(); trickySave(list); return 'again'; }
      if (!plain(q)) return '';
      const { _skill, ...clean } = q;
      list.push({ sig, skill, q: clean, misses: 1, wins: 0, at: Date.now() });
      trickySave(list);
      return 'added';
    }
    if (i < 0) return '';
    list[i].wins += 1;
    if (list[i].wins >= TRICKY_FIXED_AFTER) { list.splice(i, 1); trickySave(list); return 'fixed'; }
    trickySave(list);
    return 'better';
  };
  const trickyCount = () => trickyList().length;

  // ---------- Game loop ----------

  const start = (activity) => {
    const id = activity.id;
    let p = requirePlayer();
    if (!p) return;
    document.title = `${activity.title} · Let's Learn!`;
    document.body.classList.add('game-page');
    document.body.style.setProperty('--theme', activity.theme || '#ffd6a5');
    document.body.innerHTML = `
      ${bar(`${activity.emoji} ${activity.title}`, activity.back)}
      <main class="play">
        <aside class="buddy" id="buddy" aria-hidden="true"></aside>
        <section class="board">
          <div class="progress">
            <ol class="path" id="path" aria-label="Questions this round"></ol>
            <div class="meter" id="meter" role="img" hidden></div>
            <div class="slots big-slots" id="slots" aria-label="Stars in this game"></div>
          </div>
          <div class="check-progress" id="check-bar" hidden><div class="check-bar"><i></i><span class="check-rider"></span></div><span class="check-end">🏁</span><b class="check-count"></b></div>
          <p class="practice" id="practice" hidden>🎯 Practice mode: you've won all the stars here!</p>
          <div class="ask">
            <p class="prompt" id="prompt"></p>
            <button class="round" id="again" aria-label="Hear it again">🔊</button>
            <button class="round help-btn" id="help" aria-label="Help me" title="Help me">💡</button>
          </div>
          <p class="hint" id="hint" role="status" hidden></p>
          <div class="show" id="show"></div>
          <div class="choices" id="choices"></div>
          <button class="pill small dunno" id="dunno" hidden>🤷 I don't know</button>
        </section>
      </main>`;

    const $ = (el) => document.getElementById(el);
    const allowed = Rules.skillsForAge(p.age).includes(id);
    let current = null;
    let busy = false;
    let missed = false;
    let helped = false; // a wrong answer was taken away for them
    let helpStep = 0;
    let takeAwayTile = null; // set by tap-in-order questions
    let results = [];
    let trickyRight = []; // for each question this round: right first time on Tricky

    // How tricky: which step this child is on in this game (see the top of this file).
    const steps = activity.steps || [{ level: p.level }];
    const startStep = p.level === 'little' ? 0 : Math.min(1, steps.length - 1);
    let step = activity.easyStart ? 0 : Math.min(steps.length - 1, Math.max(0, savedStep(p.id, id) ?? startStep));
    let rightRun = 0;
    let missRun = 0;
    let moved = 0; // +1 or -1 when the step just changed, for the voice
    // A warm-up: a game she's learning starts with easy questions, so she begins with a win.
    const C0 = typeof Checkup !== 'undefined' ? Checkup : null;
    let warm = !activity.check && !activity.onEnd && C0 && allowed && step > 0 && C0.braveGame(p, id) ? WARM_UP : 0;
    const stepNow = () => (warm > 0 ? 0 : step);
    const level = () => steps[stepNow()].level;
    // Her pet pops up to cheer her on (nothing shows if she has no pet).
    const FUN = typeof Fun !== 'undefined' ? Fun : null;
    const petPop = (words, mood) => Boolean(FUN && FUN.petPop(words, mood));
    let fixedSticker = false; // one "fixed it" sticker a round
    const showMeter = (how) => {
      const el = $('meter');
      el.hidden = steps.length < 2;
      if (el.hidden) return;
      const look = STEP_LOOKS[step];
      el.setAttribute('aria-label', `How tricky: ${look.name}`);
      el.className = `meter step-${step} ${how || ''}`;
      el.innerHTML = `<span class="meter-icon">${look.icon}</span><span class="meter-bar">${
        steps.map((_, i) => `<i class="${i <= step ? 'on' : ''} ${i === step ? 'now' : ''}"></i>`).join('')}</span><span class="meter-name">${look.name}</span>`;
      // On Tricky the question card shows it too, so it's clear these are the tricky questions.
      document.querySelector('.board').classList.toggle('on-tricky', step === TRICKY);
    };
    const moveStep = (by) => {
      step += by;
      moved = by;
      rightRun = 0;
      missRun = 0;
      saveStep(p.id, id, step);
      showMeter(by > 0 ? 'up' : 'down');
      if (by > 0) Sound.play('pop');
      upcoming = makeOne(); // the next question is made again at the new step
      getReady(upcoming);
    };

    // How her avatar reacts: cheer, oops, think ("I don't know"), or dance. A dance lasts longer the
    // more stars she has in this game, and a trophy is the biggest dance of all.
    const buddy = (mood, dances = 1) => {
      const el = $('buddy');
      el.classList.remove('cheer', 'oops', 'dance', 'think', 'trophy-dance');
      el.style.setProperty('--dances', String(Math.max(1, dances) * 2));
      void el.offsetWidth;
      if (mood) el.classList.add(...mood.split(' '));
    };

    const showStatus = () => {
      p = player();
      if (!p) return;
      if (activity.check) {
        // A check-up: no stars or stepping stones, just how far through it is.
        const [done, total] = activity.check.progress();
        // How far through: a bar that fills up, with her avatar and her pet riding along to the flag.
        const bar = $('check-bar');
        const pct = Math.round((100 * done) / Math.max(1, total));
        bar.hidden = false;
        bar.querySelector('i').style.width = `${pct}%`;
        const rider = bar.querySelector('.check-rider');
        const pet = FUN && FUN.petNow(p);
        rider.innerHTML = `<span class="rider-me">${Avatar.of(p, { cls: 'avatar-svg', withPet: false })}</span>${pet ? `<img src="img/items/${pet}.png" alt="">` : ''}`;
        rider.style.left = `${pct}%`;
        bar.querySelector('.check-count').textContent = `${Math.min(done + 1, total)} of ${total}`;
        bar.setAttribute('aria-label', `Part ${Math.min(done + 1, total)} of ${total}`);
        $('path').hidden = true;
        $('slots').hidden = true;
        $('help').hidden = true;
        $('dunno').hidden = false;
        fillBar();
        return;
      }
      $('slots').innerHTML = activity.noStars ? '' : starSlots(p.activityStars[id] || 0);
      $('practice').hidden = activity.noStars || (!Rules.isDone(p, id) && allowed);
      if (!allowed) $('practice').textContent = '🎯 Practice mode: this game is for a different age.';
      // Stepping stones: one per question, with the pet (or a paw) hopping along.
      const pet = p.wearing.pet ? `<img src="img/items/${p.wearing.pet}.png" alt="">` : '🐾';
      $('path').innerHTML = [...Array(QUESTIONS_PER_STAR)].map((_, i) => {
        const state = i < results.length ? (results[i] ? (trickyRight[i] ? 'good tricky' : 'good') : 'ok') : '';
        const mark = state === 'good tricky' ? '🌳' : state === 'good' ? '✓' : state === 'ok' ? '•' : '';
        const here = i === Math.min(results.length, QUESTIONS_PER_STAR - 1) ? `<span class="walker">${pet}</span>` : '';
        return `<li class="${state}"><span class="stone">${mark}</span>${here}</li>`;
      }).join('');
      fillBar();
    };
    window.addEventListener('learn:update', showStatus);
    $('buddy').innerHTML = Avatar.of(p, { cls: 'avatar-svg buddy-size' });

    // A star flies from the star slots to the star jar in the corner.
    const flyStar = () => {
      const from = $('slots').getBoundingClientRect();
      const jar = document.querySelector('[data-wallet]').getBoundingClientRect();
      const star = document.createElement('img');
      star.src = 'img/ui/star.png';
      star.alt = '';
      star.className = 'flying-star';
      star.style.left = `${from.left + from.width / 2 - 40}px`;
      star.style.top = `${from.top}px`;
      document.body.append(star);
      requestAnimationFrame(() => {
        star.style.transform = `translate(${jar.left - from.left - from.width / 2 + 50}px, ${jar.top - from.top}px) scale(.35) rotate(360deg)`;
        star.style.opacity = '.2';
      });
      setTimeout(() => star.remove(), 1300);
    };

    // What the voice reads: the question, plus the answers when they are words.
    const speechOf = (question) => {
      const q = question.say || question.prompt;
      return question.words ? `${q} ${question.choices.map((c) => c.label).join(', or, ')}?` : q;
    };
    const speech = () => speechOf(current);

    // The question after this one is made early, so the AI voice can get its words ready
    // while the child is still working on this one.
    // An easier step can take one wrong answer away before the question starts.
    // Drag questions (q.build) are for a child on Easy: struggling, or very young. Elsewhere, and in a
    // check-up, the game asks again for a tap question.
    const dragOk = () => !activity.check && steps.length > 1 && step === 0;
    const makeOne = () => {
      let q = activity.makeQuestion(level());
      for (let i = 0; i < 50 && q && q.build && !dragOk(); i++) q = activity.makeQuestion(level());
      if (!steps[stepNow()].fewer || !q || q.order || !q.choices || q.choices.length < 3) return q;
      const wrong = q.choices.filter((c) => ![].concat(q.answer).map(String).includes(String(c.key)));
      if (!wrong.length) return q;
      // Numbers: take away the answer furthest from the right one, so the one left is still worth
      // thinking about (7 or 8 for 15 − 8, not 7 or 23).
      const right = Number([].concat(q.answer)[0]);
      const far = (c) => Math.abs(Number(c.key) - right);
      const numbers = Number.isFinite(right) && wrong.every((c) => Number.isFinite(Number(c.key)));
      const gone = numbers ? wrong.reduce((a, c) => (far(c) > far(a) ? c : a)) : pick(wrong);
      return { ...q, choices: q.choices.filter((c) => c !== gone), flash: q.flash && Math.round(q.flash * 1.5) };
    };
    let upcoming = activity.check ? null : makeOne(); // a check-up makes each question after the last answer
    const getReady = (question) => { if (typeof Voice !== 'undefined') Voice.prefetch([speechOf(question)], { soon: true }); };
    if (upcoming) getReady(upcoming);

    let flashTimer = null;
    const hideAfter = (ms) => {
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => {
        $('show').innerHTML = '<div class="peek">🙈</div><button class="pill small peek-again" id="peek">👀 Look again</button>';
        $('peek').addEventListener('click', () => { $('show').innerHTML = current.show; hideAfter(ms); });
      }, ms);
    };

    const next = () => {
      busy = false;
      missed = false;
      helped = false;
      helpStep = 0;
      takeAwayTile = null;
      $('hint').hidden = true;
      $('help').disabled = false;
      clearTimeout(flashTimer);
      buddy(null);
      if (activity.check) current = makeOne();
      else {
        current = upcoming && upcoming.build && !dragOk() ? makeOne() : upcoming; // she may have moved up off Easy
        upcoming = makeOne();
        getReady(upcoming);
      }
      if (activity.onShow) activity.onShow(current); // e.g. playing together: whose turn it is
      $('prompt').textContent = current.prompt;
      $('show').innerHTML = current.show || '';
      // Optional extras a question can ask for:
      //   layout: 'column'  answers stacked (good for comparing lengths)
      //   words: true       answers are words: smaller text, read aloud
      //   flash: ms         hide the picture after a quick look (with a "look again" button)
      //   lead: html        a picture placed before the answers
      if (current.order) buildOrder();
      else if (current.build) buildIt();
      else {
        $('choices').className = `choices ${current.layout || ''}`;
        const buttons = current.choices.map((choice, i) => {
          const button = document.createElement('button');
          button.className = `choice ${current.words ? 'words' : ''}`;
          button.style.animationDelay = `${i * 60}ms`;
          button.innerHTML = choice.html;
          button.setAttribute('aria-label', choice.label);
          button.addEventListener('click', () => answer(button, choice));
          button.choice = choice;
          return button;
        });
        if (current.lead) {
          const lead = document.createElement('span');
          lead.className = 'lead';
          lead.innerHTML = current.lead;
          buttons.unshift(lead);
        }
        $('choices').replaceChildren(...buttons);
      }
      if (current.flash) hideAfter(current.flash);
      showStatus();
      fit();
      say(moved < 0 ? `Let's warm up. ${speech()}` : speech());
      moved = 0;
    };

    // Small screens: fit the question on the screen, so there's no scrolling to find the answers.
    // The picture and the answers shrink together just enough, but never below 60% (to stay easy to tap).
    const fit = () => {
      const els = [$('show'), $('choices')];
      els.forEach((el) => { el.style.zoom = ''; });
      els.forEach((el) => el.querySelectorAll('img').forEach((img) => { if (!img.complete) img.addEventListener('load', fit, { once: true }); }));
      const over = document.scrollingElement.scrollHeight - window.innerHeight;
      if (over <= 0) return;
      const tall = els.reduce((n, el) => n + el.offsetHeight, 0);
      if (!tall) return;
      const k = Math.max(0.6, (tall - over - 6) / tall);
      els.forEach((el) => { el.style.zoom = k; });
    };
    let fitTimer = null;
    window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fit, 150); });

    const endRound = () => {
      const rightFirstTime = results.filter(Boolean).length;
      const tricky = trickyRight.filter(Boolean).length;
      const trickyNote = tricky ? ` ${tricky === 1 ? 'One was a Tricky one' : `${tricky} were Tricky ones`} 🌳!` : '';
      results = [];
      trickyRight = [];
      p = player();
      fixedSticker = false;
      if (activity.onEnd) { showStatus(); activity.onEnd({ rightFirstTime, next, buddy }); return; }
      const C = typeof Checkup !== 'undefined' ? Checkup : null;
      const won = rightFirstTime >= needed(p.level);
      if (C && allowed) {
        // For the grown-ups' weekly summary, the daily quest and the sticker book.
        const firstTry = !C.tried(p)[id] && !(p.activityStars[id] > 0);
        const learning = C.braveGame(p, id);
        act({ t: 'log', day: C.today(), skill: id, result: won ? (Rules.isDone(p, id) ? 'practice' : 'won') : 'close' });
        if (FUN) {
          FUN.questMark(p, ['round', ...(learning ? ['learn-game'] : []), ...(firstTry ? ['new-game'] : []), ...(tricky ? ['tricky'] : []),
            ...(won && !Rules.isDone(p, id) ? ['won'] : [])]);
          if (tricky) setTimeout(() => FUN.giveSticker('tricky'), 1200);
        }
      }
      if (!won) {
        if (C) C.markTried(p, id, 'close');
        // A brave try on a hard game (an idea to work on, or today's Double Stars) fills a heart.
        const brave = C && allowed && !Rules.isDone(p, id) && C.braveGame(p, id) ? act({ t: 'brave', skill: id, day: C.today() }) : null;
        showStatus();
        if (brave && brave.ok && brave.event !== 'full') {
          const star = brave.event === 'bonus-star';
          if (FUN) setTimeout(() => FUN.giveSticker('brave'), 1500);
          buddy(star ? 'dance' : 'cheer');
          Sound.play(star ? 'star' : 'pop');
          confetti(star ? ['💖', '❤️', '⭐', '✨'] : ['❤️', '💖'], star ? 40 : 12);
          if (star) setTimeout(flyStar, 600);
          say(star ? 'Three brave tries! You get a bonus star for being brave!' : "That was a brave try! Brave tries fill your hearts. Let's try again.");
          panel({ big: star, icon: C.heartsArt(brave.hearts, true), title: star ? 'Brave star! ⭐' : 'Brave try! ❤️',
            text: star ? `You kept trying when it was tricky. That's how brains grow! Here's a bonus star.${trickyNote}`
              : `You got ${rightFirstTime} right first time.${trickyNote} Get ${needed(p.level)} to fill a star. ${Rules.BRAVE_HEARTS - brave.hearts} more brave ${Rules.BRAVE_HEARTS - brave.hearts === 1 ? 'try' : 'tries'} for a bonus star!`,
            buttons: [{ label: 'Try again', onClick: next }, { label: 'Pick another game', plain: true, href: activity.back }] });
          return;
        }
        buddy('oops');
        say("So close! Let's try again.");
        panel({ icon: icon('star', ''), title: 'So close!',
          text: `You got ${rightFirstTime} right first time.${trickyNote} Get ${needed(p.level)} to fill a star.`,
          buttons: [{ label: 'Try again', onClick: next }] });
        return;
      }
      if (C) { C.markTried(p, id, 'won'); C.markPractised(p, id); }
      const double = C && allowed && C.doubleToday(p) === id;
      const r = act(double ? { t: 'star', skill: id, double: true, day: C.today() } : { t: 'star', skill: id, ...(C ? { day: C.today() } : {}) });
      const doubled = r.ok && r.gain === 2;
      if (doubled) setTimeout(flyStar, 350);
      if (r.ok && r.petGrew) setTimeout(() => petPop('I grew! Thank you for learning with me!', 'dance'), 2200);
      const twoNote = doubled ? ' ⭐⭐ Double stars: that filled 2!' : '';
      showStatus();
      if (!r.ok) {
        if (C) C.markPractised(p, id);
        buddy('cheer');
        Sound.play('right');
        say('Great practice!');
        panel({ icon: '🎯', title: 'Great practice!', text: `You got ${rightFirstTime} out of ${QUESTIONS_PER_STAR}.${trickyNote}`,
          buttons: [{ label: 'Keep going', onClick: next }, { label: 'Pick another game', plain: true, href: activity.back }] });
        return;
      }
      flyStar();
      if (r.event === 'trophy') {
        buddy('dance trophy-dance', 4);
        Sound.play('trophy');
        confetti(['🏆', '⭐', '🎉', '✨', '🌈'], 50);
        const trophyArt = `<div class="trophy-show">${icon('trophy', '')}<span class="trophy-me">${Avatar.of(player(), { cls: 'avatar-svg' })}</span></div>`;
        if (r.freeItem) {
          // Every 3rd trophy: a free item from the Star Shop as well.
          confetti(['🎁', '🛍️', '🏆', '✨'], 40);
          say(`You won ${Rules.TROPHIES_FOR_FREE_ITEM} trophies! You get a free present from the Star Shop!`);
          panel({ big: true, icon: trophyArt, title: '🎁 A free present!',
            text: `That's ${Rules.TROPHIES_FOR_FREE_ITEM} more trophies! Pick anything you like from the Star Shop for free.`,
            buttons: [{ label: '🛍️ Pick my free present', href: 'shop.html' },
                      { label: '🎁 Unlock a trophy reward', plain: true, href: 'me.html#rewards' },
                      { label: 'Pick another game', plain: true, href: activity.back }] });
          return;
        }
        const toGo = Rules.TROPHIES_FOR_FREE_ITEM - (player().trophies % Rules.TROPHIES_FOR_FREE_ITEM);
        say('You won a trophy! You can unlock a special reward!');
        panel({ big: true, icon: trophyArt,
          title: 'You won a trophy!', text: `${twoNote ? `${twoNote.trim()} ` : ''}Pick a special reward to unlock. ${toGo === 1 ? 'One more trophy' : `${toGo} more trophies`} and you get a free present from the shop!`,
          buttons: [{ label: '🎁 Unlock a reward', href: 'me.html#rewards' },
                    { label: 'Pick another game', plain: true, href: activity.back }] });
        return;
      }
      const filled = player().activityStars[id] || 0;
      buddy('dance', filled);
      Sound.play('star');
      confetti(['⭐', '✨', '🌟']);
      if (doubled) confetti(['⭐', '🌟', '⭐', '✨'], 40);
      say(doubled ? 'Double stars! You earned two stars!' : tricky ? 'You earned a star, with tricky ones too!' : 'You earned a star!');
      panel({ icon: doubled ? `<span class="two-stars">${icon('star', '')}${icon('star', '')}</span>` : icon('star', ''), title: doubled ? 'Double stars!' : 'You earned a star!',
        text: `${trickyNote.trim() ? `${trickyNote.trim()} ` : ''}${Rules.STARS_PER_ACTIVITY - filled} more for a trophy!`,
        buttons: [{ label: 'Keep going', onClick: next }] });
    };

    // Tap-in-order questions: { order: { tiles: [{ key, value, html, label }], answer: [values], kind } }.
    // Each right tap drops the tile into the next slot; a wrong tap wobbles and can be tried later.
    // kind 'letters' (spell a word), 'cards' (put pictures or events in order, slots numbered).
    const buildOrder = () => {
      const o = current.order;
      const numbered = /cards/.test(o.kind || '');
      let pos = 0;
      const slots = document.createElement('div');
      slots.className = `order-slots ${o.kind || ''}`;
      slots.setAttribute('aria-label', 'Your answer so far');
      slots.innerHTML = o.answer.map((_, i) => `<span class="order-slot">${numbered ? `<b class="order-num">${i + 1}</b>` : ''}</span>`).join('');
      $('show').append(slots);
      $('choices').className = `choices order-tiles ${o.kind || ''}`;
      const tiles = o.tiles.map((t, i) => {
        const button = document.createElement('button');
        button.className = `choice tile ${o.kind || ''}`;
        button.style.animationDelay = `${i * 60}ms`;
        button.innerHTML = t.html;
        button.setAttribute('aria-label', t.label);
        button.addEventListener('click', () => {
          if (busy || button.disabled) return;
          if (t.value !== o.answer[pos]) {
            missed = true;
            button.classList.remove('wobble');
            void button.offsetWidth;
            button.classList.add('wobble');
            oops();
            return;
          }
          const slot = slots.children[pos];
          slot.innerHTML = `${numbered ? `<b class="order-num">${pos + 1}</b>` : ''}${t.html}`;
          slot.classList.add('filled');
          button.disabled = true;
          button.classList.add('used');
          pos++;
          if (pos === o.answer.length) { slots.classList.add('done'); gotIt(null); }
          else Sound.play('pop');
        });
        return button;
      });
      $('choices').replaceChildren(...tiles);
      // Help: take away one tile that isn't needed (only when there are spare tiles).
      takeAwayTile = () => {
        const need = {};
        o.answer.slice(pos).forEach((v) => { need[v] = (need[v] || 0) + 1; });
        const free = {};
        tiles.forEach((b, i) => { if (!b.disabled) free[o.tiles[i].value] = (free[o.tiles[i].value] || 0) + 1; });
        const spare = tiles.filter((b, i) => !b.disabled && free[o.tiles[i].value] > (need[o.tiles[i].value] || 0));
        if (!spare.length) return null;
        return pick(spare);
      };
    };

    // ---------- Drag questions: { build: { kind, ... }, answer } ----------
    // Hands-on maths: she drags things (or taps, for little fingers) and then taps Done.
    //   kind 'frame': counters into a ten frame   { target, given (already there), max: 10 or 20, emoji }
    //   kind 'line':  her avatar hops along a number line   { min, max, start, target }
    //   kind 'place': tens sticks and ones cubes onto a mat   { target }
    // Nothing shows the count for her: she counts, then checks with Done.
    const draggable = (el, { ghost, onDrop, onTap }) => {
      el.style.touchAction = 'none';
      el.addEventListener('pointerdown', (e) => {
        if (busy) return;
        e.preventDefault();
        const x0 = e.clientX; const y0 = e.clientY;
        let g = null;
        const move = (m) => {
          if (!g && Math.hypot(m.clientX - x0, m.clientY - y0) > 8) {
            g = document.createElement('div');
            g.className = 'drag-ghost';
            g.innerHTML = ghost();
            document.body.append(g);
            el.classList.add('dragging');
          }
          if (g) { g.style.left = `${m.clientX}px`; g.style.top = `${m.clientY}px`; }
        };
        const up = (u) => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
          el.classList.remove('dragging');
          if (g) { g.remove(); if (u.type === 'pointerup') onDrop(document.elementFromPoint(u.clientX, u.clientY), u); }
          else if (u.type === 'pointerup' && onTap) onTap();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      });
    };

    const buildIt = () => {
      const b = current.build;
      const area = document.createElement('div');
      area.className = `build build-${b.kind}`;
      $('show').append(area);
      $('choices').className = 'choices build-tray';
      const tray = [];
      let value = 0; // what she has made so far
      let draw = () => {};

      if (b.kind === 'frame') {
        const max = b.max || 10;
        const given = b.given || 0;
        let placed = 0;
        draw = () => {
          value = given + placed;
          area.innerHTML = [...Array(max / 10)].map((_, f) => `<div class="frame">${[...Array(10)].map((__, i) => {
            const n = f * 10 + i;
            return `<span class="cell ${n < given ? 'given' : n < value ? 'put' : ''}" data-n="${n}">${n < value ? `<span class="counter">${b.emoji || '🟡'}</span>` : ''}</span>`;
          }).join('')}</div>`).join('');
          area.querySelectorAll('.cell.put').forEach((c) => draggable(c, {
            ghost: () => `<span class="counter">${b.emoji || '🟡'}</span>`,
            onDrop: (at) => { if (!at || !at.closest('.build-frame')) take(); },
            onTap: take,
          }));
        };
        const add = () => { if (given + placed >= max) { Sound.play('wrong'); return; } placed += 1; Sound.play('pop'); draw(); };
        const take = () => { if (placed > 0) { placed -= 1; Sound.play('tap'); draw(); } };
        const pile = document.createElement('button');
        pile.className = 'choice pile';
        pile.innerHTML = `<span class="counter">${b.emoji || '🟡'}</span><span class="counter">${b.emoji || '🟡'}</span><span class="counter">${b.emoji || '🟡'}</span>`;
        pile.setAttribute('aria-label', 'Add a counter');
        draggable(pile, { ghost: () => `<span class="counter">${b.emoji || '🟡'}</span>`, onDrop: (at) => { if (at && at.closest('.build-frame')) add(); }, onTap: add });
        tray.push(pile);
      }

      if (b.kind === 'line') {
        const { min, max } = b;
        value = b.start;
        area.innerHTML = `<div class="line-track"><div class="line-hops"></div>${[...Array(max - min + 1)].map((_, i) => `<button class="tick" data-v="${min + i}" aria-label="${min + i}"><i></i><b>${min + i}</b></button>`).join('')}<span class="frog me-hop" aria-hidden="true">${Avatar.of(p, { cls: 'avatar-svg', withPet: false })}</span></div>`;
        const track = area.querySelector('.line-track');
        const frog = area.querySelector('.frog');
        const ticks = [...area.querySelectorAll('.tick')];
        const pos = (v) => `${((v - min + 0.5) / (max - min + 1)) * 100}%`;
        draw = () => {
          frog.style.left = pos(value);
          // Little hop arcs from where she started to where she is now, to count along.
          const from = Math.min(b.start, value); const to = Math.max(b.start, value);
          area.querySelector('.line-hops').innerHTML = [...Array(to - from)].map((_, i) => `<span class="hop" style="left:${pos(from + i)};width:${100 / (max - min + 1)}%"></span>`).join('');
        };
        const go = (v) => { if (v !== value) { value = v; Sound.play('step'); frog.classList.remove('jump'); void frog.offsetWidth; frog.classList.add('jump'); draw(); } };
        ticks.forEach((t) => t.addEventListener('click', () => { if (!busy) go(Number(t.dataset.v)); }));
        const nearest = (x) => ticks.reduce((a, t) => { const r = t.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - x); return d < a.d ? { d, v: Number(t.dataset.v) } : a; }, { d: Infinity, v: value }).v;
        draggable(frog, { ghost: () => `<span class="me-hop">${Avatar.of(p, { cls: 'avatar-svg', withPet: false })}</span>`, onDrop: (at, u) => { if (at && track.contains(at)) go(nearest(u.clientX)); } });
        frog.style.pointerEvents = 'auto';
      }

      if (b.kind === 'place') {
        let tens = 0; let ones = 0;
        draw = () => {
          value = tens * 10 + ones;
          area.innerHTML = `<div class="mat"><div class="mat-col tens"><b>Tens</b><div class="mat-items">${'<span class="stick"></span>'.repeat(tens)}</div></div>
            <div class="mat-col ones"><b>Ones</b><div class="mat-items">${'<span class="cube"></span>'.repeat(ones)}</div></div></div>`;
          area.querySelectorAll('.stick').forEach((s) => draggable(s, { ghost: () => '<span class="stick"></span>', onDrop: (at) => { if (!at || !at.closest('.mat')) change(-1, 0); }, onTap: () => change(-1, 0) }));
          area.querySelectorAll('.cube').forEach((s) => draggable(s, { ghost: () => '<span class="cube"></span>', onDrop: (at) => { if (!at || !at.closest('.mat')) change(0, -1); }, onTap: () => change(0, -1) }));
        };
        const change = (t, o) => {
          if (tens + t > 9 || ones + o > 9 || tens + t < 0 || ones + o < 0) { Sound.play('wrong'); return; }
          tens += t; ones += o; Sound.play(t + o > 0 ? 'pop' : 'tap'); draw();
        };
        [['stick', 'Add a ten', 1, 0], ['cube', 'Add a one', 0, 1]].forEach(([cls, label, t, o]) => {
          const btn = document.createElement('button');
          btn.className = `choice source ${cls}s`;
          btn.innerHTML = `<span class="${cls}"></span><small>${cls === 'stick' ? '10' : '1'}</small>`;
          btn.setAttribute('aria-label', label);
          draggable(btn, { ghost: () => `<span class="${cls}"></span>`, onDrop: (at) => { if (at && at.closest('.mat')) change(t, o); }, onTap: () => change(t, o) });
          tray.push(btn);
        });
      }

      draw();
      const done = document.createElement('button');
      done.className = 'choice done-btn';
      done.innerHTML = '✅ <b>Done</b>';
      done.setAttribute('aria-label', 'Done');
      done.addEventListener('click', () => {
        if (busy) return;
        const right = value === current.answer;
        if (activity.check) {
          busy = true; hush(); Sound.play('pop'); buddy('cheer');
          say(pick(['Thank you!', 'Okay!', 'Got it!', 'Thanks!']));
          setTimeout(() => { if (activity.check.answered(right)) next(); }, 1000);
          return;
        }
        if (!right) {
          area.classList.remove('wobble'); void area.offsetWidth; area.classList.add('wobble');
          oops();
          return;
        }
        area.classList.add('done');
        gotIt(done);
      });
      tray.push(done);
      $('choices').replaceChildren(...tray);
    };

    // A wrong answer. The first one in a question, her pet cheers her on.
    const oops = () => {
      const first = !missed;
      missed = true;
      buddy('oops');
      Sound.play('wrong');
      const line = pick(['Tricky ones grow your brain!', 'Mistakes help us learn!', "You can do it, I know you can!", 'Have another go, you are brave!']);
      say(first && petPop(line) ? `${line} Try again!` : 'Try again!');
    };

    const gotIt = (button) => {
      busy = true;
      hush(); // the right answer is in: stop reading the question
      clearTimeout(flashTimer);
      if (button) button.classList.add('right');
      const firstTime = !missed && !helped;
      results.push(firstTime);
      trickyRight.push(firstTime && stepNow() === TRICKY);
      $('help').disabled = true;
      if (warm > 0) {
        warm -= 1;
        if (!warm) upcoming = makeOne(); // warmed up: back to her own step
      }
      // Fixed a mistake: her pet does a happy dance, and there's a sticker for it (once a round).
      if (missed && !activity.check) {
        petPop(pick(['You fixed it!', 'Yay, you worked it out!', 'You kept going!']), 'dance');
        if (FUN && !fixedSticker && allowed) { fixedSticker = true; FUN.giveSticker('fixed'); }
      }
      rightRun = firstTime ? rightRun + 1 : 0;
      missRun = firstTime ? 0 : missRun + 1;
      if (rightRun >= UP_AFTER && step < steps.length - 1) moveStep(1);
      else if (missRun >= DOWN_AFTER && step > 0) moveStep(-1);
      const note = activity.noTricky ? '' : trickyNote(current._skill || id, current, missed || helped);
      if (activity.onNote) activity.onNote(note);
      buddy('cheer');
      Sound.play('right');
      showStatus();
      const praise = missed ? 'You got it!' : pick(['Great job!', 'Well done!', 'Brilliant!', 'Super!', 'Yes!']);
      say(moved > 0 ? `${praise} Ooh, getting trickier!` : praise);
      if (moved > 0) moved = 0;
      setTimeout(results.length === QUESTIONS_PER_STAR ? endRound : next, 1300);
    };

    // A check-up: "I don't know" is a fine answer (better than a guess). It counts as not known yet.
    $('dunno').addEventListener('click', () => {
      if (busy || !activity.check) return;
      busy = true;
      hush();
      clearTimeout(flashTimer);
      Sound.play('tap');
      buddy('think');
      say(pick(["That's okay!", 'Thanks for telling me!', "That's fine!"]));
      setTimeout(() => { if (activity.check.answered(false)) next(); }, 900);
    });

    const answer = (button, choice) => {
      if (busy || button.disabled) return;
      if (activity.check) {
        // A check-up: the first tap is the answer. Every answer gets the same cheerful "thanks",
        // so it never feels like getting it wrong.
        busy = true;
        hush();
        clearTimeout(flashTimer);
        button.classList.add('picked');
        Sound.play('pop');
        buddy('cheer');
        say(pick(['Thank you!', 'Okay!', 'Got it!', 'Thanks!']));
        setTimeout(() => { if (activity.check.answered(String(choice.key) === String(current.answer))) next(); }, 1000);
        return;
      }
      if (choice.key !== current.answer) {
        button.classList.add('wrong');
        button.disabled = true;
        oops();
        return;
      }
      gotIt(button);
    };

    $('again').addEventListener('click', () => { if (current) { Sound.play('tap'); say(speech(), { asked: true }); } });

    // ---------- Help (💡) ----------
    // Scaffolding that never gives the answer away.
    //   1st tap: a tip on how to think about it (from js/hints.js), read aloud and shown in a bubble.
    //   2nd tap: one wrong answer floats away, but only while at least 3 answers are left, so there
    //            are always 2 or more to choose from. That answer then counts as helped (not right
    //            first time) and goes into their tricky ones to practise later.
    //   After that: the tip again.
    const tipFor = () => {
      const fallback = typeof HINT_DEFAULT !== 'undefined' ? HINT_DEFAULT : 'Listen to the question again. Look at each answer slowly, then choose.';
      const h = typeof HINTS !== 'undefined' && HINTS[current._skill || id];
      if (!h) return fallback;
      if (typeof h === 'string') return h;
      const words = `${current.prompt} ${current.say || ''}`;
      const match = h.find((t) => Array.isArray(t) && new RegExp(t[0], 'i').test(words));
      return match ? match[1] : h.find((t) => typeof t === 'string') || fallback;
    };
    const showTip = (words) => {
      const el = $('hint');
      el.textContent = `💡 ${words}`;
      el.hidden = false;
      fit();
      el.classList.remove('pop-in');
      void el.offsetWidth;
      el.classList.add('pop-in');
    };
    const wrongToTakeAway = () => {
      if (current.order) return takeAwayTile ? takeAwayTile() : null;
      const left = [...$('choices').querySelectorAll('button.choice')].filter((b) => !b.disabled);
      if (left.length < 3) return null;
      const wrong = left.filter((b) => b.choice && b.choice.key !== current.answer);
      return wrong.length ? pick(wrong) : null;
    };
    $('help').addEventListener('click', () => {
      if (!current || busy) return;
      Sound.play('tap');
      helpStep += 1;
      const tip = tipFor();
      const gone = helpStep >= 2 && !helped ? wrongToTakeAway() : null;
      if (gone) {
        helped = true;
        gone.disabled = true;
        gone.classList.add('taken-away');
        buddy('cheer');
        showTip(current.order ? "Let's take one away that you don't need. Now you try!" : "Let's take one away. Now you choose!");
        say(current.order ? "Let's take one away that you don't need. Now you try!" : "Let's take one away. Now you choose!");
        return;
      }
      showTip(tip);
      say(tip, { asked: true });
    });
    showStatus();
    showMeter();
    // Browsers only allow speech and sound after a tap, so the first question waits for "Play!".
    panel({ icon: `<span class="panel-avatar">${Avatar.of(p)}</span>`, title: `Hi ${p.name}!`,
      text: activity.intro || (Rules.isDone(p, id) ? 'You already won the trophy here. Play for practice!'
        : typeof Checkup !== 'undefined' && allowed && Checkup.doubleToday(p) === id ? '⭐⭐ Double stars today! Your next star here counts as two.'
        : `Fill the ${Rules.STARS_PER_ACTIVITY} stars to win a trophy!`) + (warm ? ` We'll warm up with ${warm} easy ones first.` : ''),
      buttons: [{ label: '▶ Play!', onClick: next }] });
  };

  // "Practice my tricky ones": the questions this child missed, oldest and most-missed first.
  // A short list is topped up with new questions from the same games.
  const startTricky = () => {
    const p = requirePlayer();
    if (!p) return;
    const list = trickyList();
    if (!list.length) {
      document.body.insertAdjacentHTML('afterbegin', bar('🎯 Tricky ones'));
      fillBar();
      panel({ icon: '🌟', title: 'No tricky ones!', text: 'You have nothing tricky to practise. Keep playing games!',
        buttons: [{ label: 'Back to the map', href: 'index.html' }] });
      return;
    }
    const byNeed = (all) => [...all].sort((a, b) => b.misses - a.misses || a.at - b.at);
    let n = 0;
    let fixed = 0;
    let round = [];
    const makeQuestion = (level) => {
      // Each round starts with the saved ones (most missed first), then adds new questions
      // from the same games.
      const slot = n % QUESTIONS_PER_STAR;
      n += 1;
      if (slot === 0) round = byNeed(trickyList());
      const t = round[slot];
      if (t) return { ...t.q, _skill: t.skill };
      const skills = [...new Set((round.length ? round : list).map((x) => x.skill))];
      const skill = skills[Math.floor(Math.random() * skills.length)];
      return { ...Topics.SKILLS[skill].make(level), _skill: skill };
    };
    start({
      id: 'tricky', title: 'Tricky ones', emoji: '🎯', theme: '#c9f2d8', back: 'index.html', noStars: true, makeQuestion,
      intro: `Let's practise the ${list.length === 1 ? 'one' : list.length} you found tricky. Get each one right two times to fix it!`,
      onNote: (note) => { if (note === 'fixed') fixed += 1; },
      onEnd: ({ rightFirstTime, next: more, buddy: mood }) => {
        const left = trickyCount();
        mood('dance');
        Sound.play(fixed ? 'trophy' : 'star');
        confetti(fixed ? ['🎯', '🌟', '💪', '✨'] : ['⭐', '✨']);
        const done = fixed ? `You fixed ${fixed} tricky one${fixed === 1 ? '' : 's'}!` : `You got ${rightFirstTime} right first time!`;
        say(left ? `${done} Keep practising!` : `${done} No tricky ones left!`);
        panel({ big: Boolean(fixed), icon: fixed ? '💪' : '🎯', title: done,
          text: left ? `${left} tricky one${left === 1 ? '' : 's'} left. Get each one right two times to fix it.` : 'You fixed them all. Amazing!',
          buttons: left ? [{ label: 'Keep practising', onClick: () => { fixed = 0; more(); } }, { label: 'Back to the map', plain: true, href: 'index.html' }]
            : [{ label: 'Back to the map', href: 'index.html' }] });
      },
    });
  };

  return {
    player, act, signUp, signIn, signOut, switchTo, savedAccounts, refresh, flush, requirePlayer, api,
    esc, rand, pick, shuffle, withDistractors, numbersNear,
    applyBackground, starSlots, face, icon, sayThenGo, tripGo, doorAt, soundReady, morphBack, fullButton, trickyList, trickyCount, startTricky, say, hush, confetti, panel, bar, fillBar, start,
  };
})();

// Keep a copy of the site on this device so it opens without the internet (sw.js).
// Only on the real website: not when the files are opened straight from a folder.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* fine: it works online */ }));
}
