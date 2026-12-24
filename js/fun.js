// Stickers, the daily quest, pet care, island decorations and real-world challenges.
// Loaded after js/game.js and js/checkup.js. What the server keeps is in js/rules.js; the notes
// below are kept on this device, per player:
//   learn-quest  today's quest: its three steps and which are done
//   learn-deco   the decoration picked for each finished island

const Fun = (() => {
  const today = () => Checkup.today();
  const who = (p) => (p ? p.id || p.name : 'x');
  const read = (name, p, fallback) => { try { return JSON.parse(localStorage.getItem(`${name}-${who(p)}`)) || fallback; } catch (e) { return fallback; } };
  const write = (name, p, value) => { try { localStorage.setItem(`${name}-${who(p)}`, JSON.stringify(value)); } catch (e) { /* full */ } };

  // A small note that slides down from the top for a moment.
  const toast = (html, cls = '') => {
    const el = document.createElement('div');
    el.className = `fun-toast ${cls}`;
    el.innerHTML = html;
    document.body.append(el);
    setTimeout(() => el.remove(), 2800);
  };

  // ---------- Stickers ----------
  // why: brave, tricky, fixed, team, trace, real, quest. id: another player on this device.
  const giveSticker = (why, id) => {
    const r = Learn.act({ t: 'sticker', why, day: today() }, id);
    if (r.ok && r.event === 'sticker') {
      Sound.play('pop');
      toast(`<span class="toast-sticker ${r.shiny ? 'shiny' : ''}">${r.sticker}</span><b>New sticker!</b>`, 'sticker');
    }
    return r;
  };

  // ---------- The daily quest ----------
  // Three steps, picked at the start of the day: something to learn, a game to try, a game she loves.
  const questFor = (p) => {
    const gaps = Checkup.gaps(p);
    const first = gaps.length ? { on: 'lesson', emoji: '📺', text: 'Watch a lesson' }
      : !Checkup.latest(p) ? { on: 'check', emoji: '🧠', text: 'Do the Check-up' }
        : { on: 'tricky', emoji: '🌳', text: 'Get a tricky one right' };
    const tried = Checkup.tried(p);
    const fresh = Rules.skillsForAge(p.age).some((id) => !tried[id] && !(p.activityStars[id] > 0));
    const second = gaps.length ? { on: 'learn-game', emoji: '🌱', text: 'Play a Learn this game' }
      : fresh ? { on: 'new-game', emoji: '✨', text: 'Try a new game' } : { on: 'won', emoji: '⭐', text: 'Win a star' };
    return [first, second, { on: 'round', emoji: '❤️', text: 'Play a game you love' }];
  };
  const quest = (p) => {
    let q = read('learn-quest', p, null);
    if (!q || q.day !== today()) { q = { day: today(), steps: questFor(p), done: [] }; write('learn-quest', p, q); }
    return { ...q, claimed: Boolean(p.quest && p.quest.day === today()), ready: q.done.length >= q.steps.length };
  };
  // Something happened that may be a quest step (kinds: lesson, check, tricky, learn-game, new-game, won, round).
  const questMark = (p, kinds) => {
    if (!p) return;
    const q = quest(p);
    const list = [].concat(kinds);
    let fresh = 0;
    q.steps.forEach((st, i) => { if (list.includes(st.on) && !q.done.includes(i)) { q.done.push(i); fresh += 1; } });
    if (!fresh) return;
    write('learn-quest', p, { day: q.day, steps: q.steps, done: q.done });
    const all = q.done.length >= q.steps.length;
    setTimeout(() => toast(`<b>📜 Quest ${q.done.length} of ${q.steps.length}</b>${all ? ' 🎁 Open your prize on the map!' : ' ✅'}`, 'quest'), 1600);
  };

  // ---------- Pets ----------
  // Her pet pops up in the corner and says something (mood: cheer or dance). False with no pet.
  const petPop = (words, mood = 'cheer') => {
    const p = Learn.player();
    const pet = p && petNow(p);
    if (!pet) return false;
    let el = document.getElementById('pet-pop');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pet-pop';
      el.setAttribute('aria-hidden', 'true');
      document.body.append(el);
    }
    el.innerHTML = `<img src="img/items/${pet}.png" alt=""><span class="pet-words">${Learn.esc(words)}</span>`;
    el.className = `pet-pop show ${mood}`;
    clearTimeout(el.hideTimer);
    el.hideTimer = setTimeout(() => { el.className = 'pet-pop'; }, 2600);
    return true;
  };
  const petItems = (p) => Rules.ITEMS.filter((it) => it.slot === 'pet' && Rules.has(p, it.id));
  const petNow = (p) => (p.wearing && p.wearing.pet && Rules.has(p, p.wearing.pet) ? p.wearing.pet : (petItems(p)[0] || {}).id || null);
  const NEEDS = ['feed', 'play', 'sleep', 'wash'];
  // How full each need is, 0 to 1. Never looked after: half full.
  const meters = (p, pet, now = Date.now()) => {
    const c = (p.pets || {})[pet] || {};
    return Object.fromEntries(NEEDS.map((k) => [k, c[k] ? Math.max(0, Math.min(1, 1 - (now - c[k]) / Rules.CARE[k].need)) : 0.5]));
  };
  const petNeeds = (p) => {
    const pet = petNow(p);
    return Boolean(pet) && Object.values(meters(p, pet)).some((m) => m < 0.3);
  };
  const petXp = (p, pet) => ((p.pets || {})[pet] || {}).xp || 0;
  const petTitle = (p, pet) => `${Rules.PET_LEVEL_NAMES[Rules.petLevel(petXp(p, pet)) - 1]} ${Rules.item(pet).name}`;

  // ---------- Island decorations ----------
  const DECOS = ['⛲', '🌈', '🚩', '🎡', '🌴', '🏰', '🎠', '🌻'];
  const areaGames = (p, area) => (p.stage === 'S1' ? area.s1 || [] : area.skills);
  const areaFull = (p, area) => { const g = areaGames(p, area); return g.length > 0 && g.every((id) => Rules.isDone(p, id)); };
  const deco = (p, areaId) => read('learn-deco', p, {})[`${p.stage}-${areaId}`] || null;
  const setDeco = (p, areaId, d) => { const all = read('learn-deco', p, {}); all[`${p.stage}-${areaId}`] = d; write('learn-deco', p, all); };

  // ---------- Real-world challenges ----------
  // Things to do away from the screen. A grown-up holds the tick to say it's done.
  const REAL = {
    ES1: [
      { id: 'forks', emoji: '🍴', text: 'Count the forks in the kitchen drawer.' },
      { id: 'shoes', emoji: '👟', text: 'Line up 5 shoes from shortest to longest.' },
      { id: 'circles', emoji: '⭕', text: 'Find 3 things at home that are circles.' },
      { id: 'cylinder', emoji: '🥫', text: 'Find 3 things shaped like a cylinder, like a can.' },
      { id: 'sock-pairs', emoji: '🧦', text: 'Match up the socks into pairs.' },
      { id: 'steps', emoji: '👣', text: 'Count your steps from your bed to the door.' },
      { id: 'share-snack', emoji: '🍇', text: 'Share a snack fairly with someone.' },
      { id: 'pattern-blocks', emoji: '🧱', text: 'Make a pattern with toys: red, blue, red, blue.' },
      { id: 'heavy-light', emoji: '⚖️', text: 'Find something heavy and something light. Hold one in each hand.' },
      { id: 'letter-hunt', emoji: '🔎', text: 'Find 3 things that start with the sound of your name.' },
      { id: 'rhyme-walk', emoji: '🎵', text: 'Say a word that rhymes with cat, then one with bed.' },
      { id: 'clock-hunt', emoji: '🕐', text: 'Find a clock at home. Point to the short hand.' },
      { id: 'set-table', emoji: '🍽️', text: 'Help set the table: one plate for each person.' },
      { id: 'jumps', emoji: '🦘', text: 'Do 10 big jumps and count them out loud.' },
      { id: 'tallest', emoji: '📏', text: 'Who is the tallest person at home? Stand back to back.' },
      { id: 'squares', emoji: '🟦', text: 'Find 3 things at home that are squares or rectangles.' },
      { id: 'sort-toys', emoji: '🧸', text: 'Sort some toys into big ones and little ones.' },
      { id: 'story-tell', emoji: '📖', text: 'Tell a grown-up a story about your favourite toy.' },
      { id: 'more-less', emoji: '🍪', text: 'Make 2 piles of pegs or blocks. Which pile has more?' },
      { id: 'fill-cup', emoji: '🥛', text: 'In the bath, fill a cup. Which cup holds more water?' },
      { id: 'name-write', emoji: '✏️', text: 'Write your name with a crayon.' },
      { id: 'days', emoji: '📅', text: 'Say the days of the week with a grown-up.' },
      { id: 'leaves', emoji: '🍂', text: 'Collect 5 leaves outside. Which is the longest?' },
      { id: 'one-more', emoji: '🖐️', text: 'Hold up 4 fingers. Now show one more.' },
    ],
    S1: [
      { id: 's1-coins', emoji: '🪙', text: 'Sort some coins. Which coin is worth the most?' },
      { id: 's1-tens', emoji: '🧷', text: 'Count 30 pegs or pasta pieces by making groups of ten.' },
      { id: 's1-skip', emoji: '🦶', text: 'Skip count by 2s while you climb the stairs or jump.' },
      { id: 's1-half', emoji: '🍞', text: 'Help cut a sandwich into halves, then quarters.' },
      { id: 's1-time', emoji: '⏰', text: 'Tell a grown-up the time at half past something today.' },
      { id: 's1-measure', emoji: '📐', text: 'Use your hand spans to measure the table.' },
      { id: 's1-array', emoji: '🥚', text: 'Look at an egg carton. How many rows? How many in each row?' },
      { id: 's1-shapes', emoji: '🔷', text: 'Find a hexagon or a pentagon somewhere outside.' },
      { id: 's1-recipe', emoji: '🧁', text: 'Help measure ingredients in a recipe with cups and spoons.' },
      { id: 's1-shop', emoji: '🛒', text: 'At the shop, find something that costs less than 5 dollars.' },
      { id: 's1-bonds', emoji: '🔟', text: 'Throw 10 socks in a basket. How many went in, and how many missed?' },
      { id: 's1-double', emoji: '🦋', text: 'Make doubles with your fingers: double 3, double 4, double 5.' },
      { id: 's1-read-sign', emoji: '🪧', text: 'Read 3 signs or labels when you go out.' },
      { id: 's1-sentence', emoji: '✍️', text: 'Write a sentence about your day, with a capital letter and a full stop.' },
      { id: 's1-question', emoji: '❓', text: 'Ask a grown-up 3 questions. What do questions start with?' },
      { id: 's1-nouns', emoji: '🏷️', text: 'Name 5 nouns you can see in your room.' },
      { id: 's1-verbs', emoji: '🏃', text: 'Act out 3 doing words. Can a grown-up guess them?' },
      { id: 's1-graph', emoji: '📊', text: 'Ask your family their favourite fruit. Which one wins?' },
      { id: 's1-chance', emoji: '🎲', text: 'Roll a dice 10 times. Did you ever get a 6?' },
      { id: 's1-mass', emoji: '🍎', text: 'Which is heavier, an apple or an orange? Guess, then hold them.' },
      { id: 's1-calendar', emoji: '📆', text: 'Find today on a calendar. What month is it?' },
      { id: 's1-share', emoji: '🍬', text: 'Share 12 pieces of fruit between 3 people. How many each?' },
      { id: 's1-story', emoji: '📚', text: 'Read a book to someone, then tell them what happened first, next and last.' },
      { id: 's1-hundred', emoji: '💯', text: 'Count to 100 with a grown-up, by ones or by tens.' },
    ],
  };
  // Three challenges for today: the same ones all day, different ones tomorrow.
  const realToday = (p) => {
    const list = REAL[p.stage];
    const n = Math.floor(Date.parse(`${today()}T12:00:00Z`) / 86400000);
    return [0, 1, 2].map((k) => list[(n * 3 + k) % list.length]);
  };
  const realDone = (p) => (p.real && p.real.day === today() ? p.real.done : []);

  // ---------- The handwriting font (on this device only) ----------
  // The school font's licence doesn't allow it on the website, so a grown-up picks the font file
  // once on each device (on the grown-ups page). It is kept in this browser's storage, never sent anywhere.
  const FONT_NAME = 'School Writing';
  const fontDb = () => new Promise((resolve, reject) => {
    const req = indexedDB.open('learn-font', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('fonts');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const fontStore = async (mode, fn) => {
    const db = await fontDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('fonts', mode);
      const r = fn(tx.objectStore('fonts'));
      tx.oncomplete = () => resolve(r && r.result);
      tx.onerror = () => reject(tx.error);
    });
  };
  // Load the font: true when it's ready to use. Also works when the font is installed on the device.
  const loadWritingFont = async () => {
    for (const src of [() => fontStore('readonly', (st) => st.get('writing')), async () => "local('FoundationOutlineNum'), local('FoundationOutlineNum Regular')"]) {
      try {
        const data = await src();
        if (!data) continue;
        const face = new FontFace(FONT_NAME, data);
        await face.load();
        document.fonts.add(face);
        return true;
      } catch (e) { /* not here: try the next way */ }
    }
    return false;
  };
  const saveWritingFont = async (file) => {
    const data = await file.arrayBuffer();
    await new FontFace(FONT_NAME, data).load(); // check it really is a font first
    await fontStore('readwrite', (st) => st.put(data, 'writing'));
    return true;
  };
  const clearWritingFont = () => fontStore('readwrite', (st) => st.delete('writing'));

  return {
    FONT_NAME, loadWritingFont, saveWritingFont, clearWritingFont,
    toast, giveSticker, petPop, quest, questMark, petItems, petNow, meters, petNeeds, petXp, petTitle, NEEDS,
    DECOS, areaGames, areaFull, deco, setDeco, REAL, realToday, realDone,
  };
})();
