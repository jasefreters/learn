// Shared code for every page: players, rewards, voice and the activity game loop.
//
// An activity page calls Learn.start({ title, emoji, makeQuestion(level) }).
// makeQuestion gets 'little' or 'big' and returns:
//   { prompt: 'Text shown on screen',
//     say:    'What the voice reads out (defaults to prompt)',
//     show:   'Optional HTML shown big above the answers',
//     answer: key of the right choice,
//     choices: [{ key, html, label }] }
//
// How rewards work:
//   - Each round is 5 questions. Get enough right first time (3 for Little, 4 for Big)
//     and the next of the activity's 3 stars fills in. Each star also goes in the
//     star wallet, to spend in the Star Shop.
//   - Fill all 3 stars in an activity to win a trophy. Each trophy unlocks one new
//     animal or background on the My Avatar page. Then the activity's stars start again.

const Learn = (() => {
  const QUESTIONS_PER_STAR = 5;
  const STARS_PER_TROPHY = 3;
  const needed = (level) => (level === 'big' ? 4 : 3);

  // ---------- Rewards catalogue ----------

  const AVATARS = {
    free: ['🐱', '🐶', '🐰', '🐻'],
    trophy: ['🦄', '🐼', '🦊', '🐯', '🐨', '🦁', '🐸', '🐧', '🦉', '🐙', '🐢', '🐳'],
  };

  const BACKGROUNDS = {
    sunny:   { name: 'Sunny',   free: true, css: 'linear-gradient(#fff7e8, #ffe6bf)' },
    mint:    { name: 'Mint',    free: true, css: 'linear-gradient(#f0fff5, #c9f2d8)' },
    rainbow: { name: 'Rainbow', css: 'linear-gradient(135deg, #ffd6e0, #ffe8b3, #d9f7c7, #c9e7ff, #e3d4ff)' },
    ocean:   { name: 'Ocean',   css: 'linear-gradient(#e0f5ff, #9ad8f5)' },
    starry:  { name: 'Starry',  css: 'radial-gradient(#fff 1.5px, transparent 2.5px) 0 0 / 44px 44px, linear-gradient(#d9ceff, #b3a6f5)' },
    garden:  { name: 'Garden',  css: 'linear-gradient(#e9f9ff 0 62%, #bfe9a8 62%)' },
    candy:   { name: 'Candy',   css: 'repeating-linear-gradient(45deg, #ffe3ef 0 28px, #fff6fa 28px 56px)' },
    sunset:  { name: 'Sunset',  css: 'linear-gradient(#ffe0b8, #ffb3b8)' },
  };

  const SHOP = [
    { id: 'bow',     emoji: '🎀', name: 'Bow',         type: 'hat', price: 3 },
    { id: 'flower',  emoji: '🌸', name: 'Flower',      type: 'hat', price: 4 },
    { id: 'cap',     emoji: '🧢', name: 'Cap',         type: 'hat', price: 4 },
    { id: 'tophat',  emoji: '🎩', name: 'Top hat',     type: 'hat', price: 6 },
    { id: 'grad',    emoji: '🎓', name: 'Smart hat',   type: 'hat', price: 8 },
    { id: 'crown',   emoji: '👑', name: 'Crown',       type: 'hat', price: 10 },
    { id: 'bfly',    emoji: '🦋', name: 'Butterfly',   type: 'sticker', price: 2 },
    { id: 'icecream',emoji: '🍦', name: 'Ice cream',   type: 'sticker', price: 2 },
    { id: 'donut',   emoji: '🍩', name: 'Donut',       type: 'sticker', price: 2 },
    { id: 'sunflower',emoji: '🌻', name: 'Sunflower',  type: 'sticker', price: 2 },
    { id: 'rainbow', emoji: '🌈', name: 'Rainbow',     type: 'sticker', price: 3 },
    { id: 'rocket',  emoji: '🚀', name: 'Rocket',      type: 'sticker', price: 3 },
    { id: 'cake',    emoji: '🎂', name: 'Cake',        type: 'sticker', price: 3 },
    { id: 'dino',    emoji: '🦖', name: 'Dinosaur',    type: 'sticker', price: 4 },
    { id: 'fairy',   emoji: '🧚', name: 'Fairy',       type: 'sticker', price: 5 },
    { id: 'castle',  emoji: '🏰', name: 'Castle',      type: 'sticker', price: 5 },
    { id: 'dragon',  emoji: '🐉', name: 'Dragon',      type: 'sticker', price: 6 },
    { id: 'mermaid', emoji: '🧜‍♀️', name: 'Mermaid',  type: 'sticker', price: 6 },
  ];
  const shopItem = (id) => SHOP.find((item) => item.id === id);

  // ---------- Players (saved in this browser) ----------

  const PLAYERS_KEY = 'learn-players';
  const CURRENT_KEY = 'learn-current';
  const AGES = { little: 4, big: 6 };

  const newPlayer = (id) => ({
    id,
    level: id,
    name: id === 'big' ? 'Big' : 'Little',
    avatar: id === 'big' ? '🐶' : '🐱',
    hat: null,
    background: 'sunny',
    wallet: 0,          // stars to spend in the shop
    totalStars: 0,      // every star ever earned
    trophies: 0,
    rewardsToPick: 0,   // trophies not yet turned into an unlock
    unlocked: [],       // animals and backgrounds unlocked with trophies
    owned: [],          // shop items bought with stars
    activityStars: {},  // e.g. { counting: 2 }
  });

  const loadAll = () => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(PLAYERS_KEY)) || {}; } catch { /* start fresh */ }
    return {
      little: { ...newPlayer('little'), ...saved.little },
      big: { ...newPlayer('big'), ...saved.big },
    };
  };
  const players = () => loadAll();
  const currentId = () => (localStorage.getItem(CURRENT_KEY) === 'big' ? 'big' : 'little');
  const player = () => loadAll()[currentId()];
  const choosePlayer = (id) => localStorage.setItem(CURRENT_KEY, id);
  const savePlayer = (p) => {
    const all = loadAll();
    all[p.id] = p;
    localStorage.setItem(PLAYERS_KEY, JSON.stringify(all));
  };

  const hasAvatar = (p, emoji) => AVATARS.free.includes(emoji) || p.unlocked.includes(emoji);
  const hasBackground = (p, id) => Boolean(BACKGROUNDS[id] && (BACKGROUNDS[id].free || p.unlocked.includes(id)));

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
  // The correct item plus (count - 1) different items from pool, shuffled.
  const withDistractors = (correct, pool, count) =>
    shuffle([correct, ...shuffle(pool.filter((x) => x !== correct)).slice(0, count - 1)]);
  // A few numbers close to n (so the wrong answers are believable).
  const numbersNear = (n, min, max, count) => {
    const pool = [];
    for (let i = Math.max(min, n - 3); i <= Math.min(max, n + 3); i++) pool.push(i);
    return withDistractors(n, pool, count);
  };

  const avatarHtml = (p) => {
    const hat = p.hat && p.owned.includes(p.hat) ? shopItem(p.hat) : null;
    return `<span class="avatar">${hat ? `<span class="hat">${hat.emoji}</span>` : ''}${p.avatar}</span>`;
  };
  const applyBackground = (p = player()) => {
    document.body.style.background = (BACKGROUNDS[p.background] || BACKGROUNDS.sunny).css;
    document.body.style.backgroundAttachment = 'fixed';
  };
  const starSlots = (filled) =>
    [...Array(STARS_PER_TROPHY)].map((_, i) => `<span class="${i < filled ? 'on' : ''}">★</span>`).join('');

  // ---------- Voice ----------

  let voice = null;
  const findVoice = () => {
    const voices = speechSynthesis.getVoices();
    voice = voices.find((v) => v.lang === 'en-AU')
      || voices.find((v) => v.lang === 'en-GB')
      || voices.find((v) => v.lang.startsWith('en'))
      || null;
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

  // ---------- Game loop ----------

  const start = (activity) => {
    const id = location.pathname.split('/').pop().replace('.html', '') || 'activity';
    let p = player();
    document.title = `${activity.title} · Let's Learn!`;
    applyBackground(p);
    document.body.innerHTML = `
      <header class="bar">
        <a class="round" href="index.html" aria-label="Home">🏠</a>
        <h1>${activity.emoji} ${activity.title}</h1>
        <div class="slots" id="slots" aria-label="Stars in this activity"></div>
        <div class="wallet" id="wallet" aria-live="polite"></div>
        <a class="round me" href="me.html" aria-label="My avatar" id="me"></a>
      </header>
      <main class="play">
        <div class="dots" id="dots" aria-hidden="true"></div>
        <div class="ask">
          <p class="prompt" id="prompt"></p>
          <button class="round" id="again" aria-label="Hear it again">🔊</button>
        </div>
        <div class="show" id="show"></div>
        <div class="choices" id="choices"></div>
      </main>`;

    const $ = (el) => document.getElementById(el);
    let current = null;
    let busy = false;
    let missed = false;   // got this question wrong at least once
    let results = [];     // this round: true = right first time

    const showStatus = () => {
      p = player();
      $('slots').innerHTML = starSlots(p.activityStars[id] || 0);
      $('wallet').textContent = `⭐ ${p.wallet}`;
      $('me').innerHTML = avatarHtml(p);
      $('dots').innerHTML = [...Array(QUESTIONS_PER_STAR)].map((_, i) =>
        `<span class="${i < results.length ? (results[i] ? 'good' : 'ok') : ''}"></span>`).join('');
    };

    const next = () => {
      busy = false;
      missed = false;
      current = activity.makeQuestion(p.level);
      $('prompt').textContent = current.prompt;
      $('show').innerHTML = current.show || '';
      $('choices').replaceChildren(...current.choices.map((choice) => {
        const button = document.createElement('button');
        button.className = 'choice';
        button.innerHTML = choice.html;
        button.setAttribute('aria-label', choice.label);
        button.addEventListener('click', () => answer(button, choice));
        return button;
      }));
      say(current.say || current.prompt);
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
      p.wallet += 1;
      p.totalStars += 1;
      const filled = (p.activityStars[id] || 0) + 1;
      if (filled < STARS_PER_TROPHY) {
        p.activityStars[id] = filled;
        savePlayer(p);
        showStatus();
        confetti(['⭐', '✨']);
        say('You earned a star!');
        panel({ icon: '⭐', title: 'You earned a star!',
          text: `${STARS_PER_TROPHY - filled} more for a trophy!`,
          buttons: [{ label: 'Keep going', onClick: next }] });
        return;
      }
      // All stars filled: trophy! The activity's stars start again.
      p.activityStars[id] = 0;
      p.trophies += 1;
      p.rewardsToPick += 1;
      savePlayer(p);
      $('slots').innerHTML = starSlots(STARS_PER_TROPHY);
      confetti(['🏆', '⭐', '🎉', '✨']);
      say('You won a trophy! You can unlock a new reward!');
      panel({ icon: '🏆', title: 'You won a trophy!', text: 'Pick a new animal or background to unlock.',
        buttons: [{ label: '🎁 Unlock a reward', href: 'me.html' },
                  { label: 'Keep playing', plain: true, onClick: () => { showStatus(); next(); } }] });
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

    $('again').addEventListener('click', () => say(current.say || current.prompt));
    showStatus();
    // Browsers only allow speech after a tap, so the first question waits for "Play!".
    panel({ icon: avatarHtml(p), title: `Hi ${p.name}!`,
      text: `Fill the ${STARS_PER_TROPHY} stars to win a trophy!`,
      buttons: [{ label: '▶ Play!', onClick: next }] });
  };

  return {
    AVATARS, BACKGROUNDS, SHOP, AGES, STARS_PER_TROPHY,
    players, player, choosePlayer, savePlayer, hasAvatar, hasBackground, shopItem,
    esc, rand, pick, shuffle, withDistractors, numbersNear,
    avatarHtml, applyBackground, starSlots, say, confetti, panel, start,
  };
})();
