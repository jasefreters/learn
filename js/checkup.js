// The Check-up, Double Stars and brave tries: worked out from the player's saved progress
// (the server's copy) plus a few notes kept on this device.
//
// On this device, per player:
//   learn-tried    games played, and whether a round ended "So close!" ('close') or with a star ('won')
//   learn-double   today's Double Stars game, and the games already offered (so it goes round them all)
//   learn-practised  big ideas practised since the last check-up (a round won in one of its games)
//   learn-check-run  a check-up that was started but not finished, so it can carry on later

const Checkup = (() => {
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const who = (p) => (p ? p.id || p.name : 'x');
  const read = (name, p, fallback) => { try { return JSON.parse(localStorage.getItem(`${name}-${who(p)}`)) || fallback; } catch (e) { return fallback; } };
  const write = (name, p, value) => { try { localStorage.setItem(`${name}-${who(p)}`, JSON.stringify(value)); } catch (e) { /* full */ } };

  // ---------- Check-ups ----------
  const latest = (p) => [...(p.checks || [])].reverse().find((c) => c.stage === p.stage) || null;
  const earlier = (p) => (p.checks || []).filter((c) => c.stage === p.stage);
  const ideas = (p) => Rules.ideasFor(p.stage);
  const learntSince = (p, id, check) => Boolean(check && p.learnt && p.learnt[id] >= check.at);
  // The ideas still to work on: below the known score in the latest check-up, and not learnt since.
  const gaps = (p) => {
    const c = latest(p);
    if (!c) return [];
    return ideas(p).filter((x) => c.scores[x.id] < Rules.knownScore(p.stage) && !learntSince(p, x.id, c));
  };
  const learnt = (p) => {
    const c = latest(p);
    if (!c) return [];
    return ideas(p).filter((x) => c.scores[x.id] < Rules.knownScore(p.stage) && learntSince(p, x.id, c));
  };
  const known = (p) => {
    const c = latest(p);
    return c ? ideas(p).filter((x) => c.scores[x.id] >= Rules.knownScore(p.stage)) : [];
  };
  const isGapSkill = (p, skill) => gaps(p).some((x) => x.skills.includes(skill));
  const ideaOfSkill = (p, skill) => gaps(p).find((x) => x.skills.includes(skill)) || null;
  // The learning age now: the latest check-up, with every idea learnt since counted as known.
  const ageNow = (p) => {
    const c = latest(p);
    if (!c) return null;
    const scores = { ...c.scores };
    learnt(p).forEach((x) => { scores[x.id] = Math.max(scores[x.id], Rules.knownScore(p.stage)); });
    return Rules.learningAge(p.stage, scores);
  };
  const ageWords = (age) => (age == null ? '' : `${Math.floor(age)}${age % 1 ? '½' : ''}`);

  const practisedList = (p) => {
    const c = latest(p);
    const all = read('learn-practised', p, {});
    return Object.keys(all).filter((id) => c && all[id] >= c.at);
  };
  const practised = (p, id) => practisedList(p).includes(id);
  // A round won (or played for practice) in a game: the ideas it belongs to count as practised.
  const markPractised = (p, skill) => {
    const all = read('learn-practised', p, {});
    gaps(p).filter((x) => x.skills.includes(skill)).forEach((x) => { all[x.id] = Date.now(); });
    write('learn-practised', p, all);
  };
  // Ready for a whole new check-up: every idea to work on has been practised (or learnt).
  const readyForRecheck = (p) => Boolean(latest(p)) && gaps(p).every((x) => practised(p, x.id));

  const savedRun = (p) => { const r = read('learn-check-run', p, null); return r && r.stage === p.stage ? r : null; };
  const saveRun = (p, run) => write('learn-check-run', p, run);
  const clearRun = (p) => { try { localStorage.removeItem(`learn-check-run-${who(p)}`); } catch (e) { /* */ } };

  // ---------- Double Stars ----------
  const tried = (p) => read('learn-tried', p, {});
  const markTried = (p, skill, how) => {
    const all = tried(p);
    if (all[skill] !== 'won') all[skill] = how;
    write('learn-tried', p, all);
  };
  // Games that can have Double Stars: the ones played on the game page (not the read-aloud books).
  const doubleGames = (p) => Rules.skillsForAge(p.age).filter((id) => typeof Topics === 'undefined' || (Topics.SKILLS[id] && !Topics.SKILLS[id].page));
  // Which game gets Double Stars today. In order: a game for an idea to work on, a game never tried,
  // then a game that ended "So close!" and isn't finished. It goes round them all before repeating.
  const doubleToday = (p) => {
    if (!p) return null;
    const day = today();
    if (p.doubleDay === day) return null; // used today
    const saved = read('learn-double', p, { day: '', skill: null, seen: [] });
    const open = (id) => !Rules.isDone(p, id) && doubleGames(p).includes(id);
    if (saved.day === day) return saved.skill && open(saved.skill) ? saved.skill : null;
    const t = tried(p);
    const games = doubleGames(p).filter(open);
    const gapGames = [...new Set(gaps(p).flatMap((x) => x.skills))].filter((id) => games.includes(id));
    const fresh = games.filter((id) => !(p.activityStars[id] > 0) && !t[id]);
    const close = games.filter((id) => t[id] === 'close');
    const groups = [gapGames, fresh, close];
    const everyone = [...new Set(groups.flat())];
    let seen = (saved.seen || []).filter((id) => everyone.includes(id));
    if (everyone.length && everyone.every((id) => seen.includes(id))) seen = [];
    const group = groups.find((g) => g.some((id) => !seen.includes(id)));
    const choices = group ? group.filter((id) => !seen.includes(id)) : [];
    const skill = choices.length ? choices[Math.floor(Math.random() * choices.length)] : null;
    write('learn-double', p, { day, skill, seen: skill ? [...seen, skill] : seen });
    return skill;
  };

  // ---------- Brave tries ----------
  // A brave try is a round that ended "So close!" in a game for an idea to work on, or today's Double Stars game.
  const braveGame = (p, skill) => isGapSkill(p, skill) || doubleToday(p) === skill;
  const hearts = (p) => (p.brave && p.brave.day === today() ? p.brave.hearts : 0);
  // Three hearts in a row, the newest one beating.
  const heartsArt = (n, fresh) => `<span class="brave-hearts" role="img" aria-label="${n} of ${Rules.BRAVE_HEARTS} brave hearts">${
    [...Array(Rules.BRAVE_HEARTS)].map((_, i) => `<i class="${i < n ? 'on' : ''} ${fresh && i === n - 1 ? 'beat' : ''}">${i < n ? '❤️' : '🤍'}</i>`).join('')}</span>`;

  return {
    today, latest, earlier, gaps, learnt, known, isGapSkill, ideaOfSkill, ageNow, ageWords, practised, practisedList, markPractised,
    readyForRecheck, savedRun, saveRun, clearRun, tried, markTried, doubleToday, braveGame, hearts, heartsArt,
  };
})();
