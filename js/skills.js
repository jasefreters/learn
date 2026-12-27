// Every activity on the site, grouped the way the NSW syllabus groups them
// (with kid-friendly names). Each skill has make(level) which returns one question
// in the shape described at the top of js/game.js. 'little' = age 4, 'big' = ES1.

const Topics = (() => {
  const { rand, pick, shuffle, withDistractors, numbersNear } = Learn;
  const C = Draw.COLOURS;
  const COLOUR_NAMES = Object.keys(C);

  const opt = (key, html, label = String(key)) => ({ key, html, label });
  const numOpts = (n, min, max, count = 3) => numbersNear(n, min, max, count).map((x) => opt(x, String(x)));
  const wordOpts = (correct, others) => shuffle([correct, ...others]).map((w) => opt(w, w));
  // Levels: 'little' (Easy), 'big' (Just right) and, in some games, 'tricky' (Tricky), which is also big.
  const isBig = (level) => level !== 'little';
  const isTricky = (level) => level === 'tricky';
  const distinct = (count, min, max) => shuffle([...Array(max - min + 1)].map((_, i) => min + i)).slice(0, count);
  const pictureOpt = (key, emoji, caption) => opt(key, `<span class="emo">${emoji}</span><small class="cap">${caption}</small>`, caption);

  const THINGS = [
    ['🍎', 'apples'], ['⭐', 'stars'], ['🐟', 'fish'], ['🌸', 'flowers'], ['🚗', 'cars'], ['🐞', 'ladybugs'],
    ['🍓', 'strawberries'], ['🎈', 'balloons'], ['🦆', 'ducks'], ['🧁', 'cupcakes'], ['🐝', 'bees'], ['🍪', 'cookies'],
  ];

  // =====================================================================
  // How Many?  (Representing whole numbers)
  // =====================================================================

  // Dots in no pattern at all (harder than a dice): a jumbled grid, so none overlap.
  const messy = (n, colour = Draw.COLOURS.blue) => {
    const spots = shuffle([...Array(20)].map((_, i) => i)).slice(0, n)
      .map((i) => [14 + (i % 5) * 23 + rand(-3, 3), 14 + Math.floor(i / 5) * 24 + rand(-3, 3)]);
    return `<svg viewBox="0 0 120 100" class="pic" aria-hidden="true">${spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${colour}" stroke="#2d2a4a" stroke-width="2"/>`).join('')}</svg>`;
  };

  const countMatch = (level) => {
    // Sometimes she makes the number herself: drag things into a ten frame.
    if (Math.random() < 0.3) {
      const [e, name] = pick(THINGS);
      if (isTricky(level)) {
        const given = rand(2, 6); const more = rand(2, 4);
        return { prompt: `There are ${given} ${name}. Put in ${more} more.`, build: { kind: 'frame', given, max: 10, emoji: e }, answer: given + more };
      }
      const n = rand(1, isBig(level) ? 10 : 5);
      return { prompt: `Put ${n} ${n === 1 ? name.replace(/s$/, '') : name} in the frame.`, build: { kind: 'frame', given: 0, max: 10, emoji: e }, answer: n };
    }
    if (isTricky(level)) {
      // Bigger numbers, and groups that are only one or two apart.
      const [e, name] = pick(THINGS);
      if (Math.random() < 0.5) {
        const n = rand(9, 20);
        return { prompt: `How many ${name}?`, show: Draw.row(e, n), answer: n, choices: numOpts(n, 1, 20) };
      }
      const n = rand(6, 10);
      return {
        prompt: `Which has ${n}?`, say: `Which group has ${n} ${name}?`, show: `<div class="numeral">${n}</div>`, answer: n,
        choices: shuffle([n, n + 1, n - 1]).map((x) => opt(x, Draw.cluster(e, x), `${x} ${name}`)),
      };
    }
    const max = isBig(level) ? 10 : 5;
    const [e, name] = pick(THINGS);
    const n = rand(1, max);
    if (Math.random() < 0.5) {
      return { prompt: `How many ${name}?`, show: Draw.row(e, n), answer: n, choices: numOpts(n, 1, max) };
    }
    return {
      prompt: `Which has ${n}?`, say: `Which group has ${n} ${name}?`,
      show: `<div class="numeral">${n}</div>`, answer: n,
      choices: numbersNear(n, 1, max, 3).map((x) => opt(x, Draw.cluster(e, x), `${x} ${name}`)),
    };
  };

  const quickLook = (level) => {
    if (isTricky(level)) {
      // No dice pattern to lean on, two groups to put together, or a full ten and some more.
      const kind = pick(['messy', 'messy', 'two-dice', 'ten-and']);
      if (kind === 'messy') {
        const n = rand(4, 8);
        return { prompt: 'Quick look! How many dots?', show: messy(n), flash: 1500, answer: n, choices: numOpts(n, 1, 10) };
      }
      if (kind === 'two-dice') {
        const a = rand(1, 5); const b = rand(1, 5);
        return { prompt: 'Quick look! How many dots altogether?', show: `<div class="pieces">${Draw.dice(a)}${Draw.dice(b)}</div>`, flash: 2000, answer: a + b, choices: numOpts(a + b, 2, 10) };
      }
      const n = rand(11, 20);
      return { prompt: 'Quick look! How many dots?', show: `<div class="pieces">${Draw.tenFrame(10)}${Draw.tenFrame(n - 10)}</div>`, flash: 2500, answer: n, choices: numOpts(n, 10, 20) };
    }
    if (isBig(level) && Math.random() < 0.5) {
      const n = rand(1, 10);
      return { prompt: 'Quick look! How many dots?', show: Draw.tenFrame(n), flash: 2500, answer: n, choices: numOpts(n, 1, 10) };
    }
    const n = rand(1, isBig(level) ? 6 : 5);
    return { prompt: 'Quick look! How many dots?', show: Draw.dice(n), flash: isBig(level) ? 1500 : 2500, answer: n, choices: numOpts(n, 1, 6) };
  };

  const countingOn = (level) => {
    if (isTricky(level)) {
      // Up to 30, across the tens (19, 20, 21), and counting back from the teens.
      const kind = pick(['across', 'before', 'missing', 'back']);
      if (kind === 'across') {
        const n = pick([9, 19, 29, 18, 28]);
        return { prompt: `What comes after ${n}?`, show: Draw.track([n - 1, n, '?']), answer: n + 1, choices: numOpts(n + 1, 1, 30) };
      }
      if (kind === 'before') {
        const n = pick([11, 20, 21, 30, rand(12, 29)]);
        return { prompt: `What comes before ${n}?`, show: Draw.track(['?', n, n + 1]), answer: n - 1, choices: numOpts(n - 1, 1, 31) };
      }
      if (kind === 'missing') {
        const a = rand(10, 26);
        const seq = [a, a + 1, a + 2, a + 3];
        const gap = rand(1, 2);
        const answer = seq[gap];
        seq[gap] = '?';
        return { prompt: 'Which number is missing?', say: `Which number is missing? ${seq.map((x) => (x === '?' ? 'blank' : x)).join(', ')}`, show: Draw.track(seq), answer, choices: numOpts(answer, 1, 30) };
      }
      const a = rand(12, 20);
      return { prompt: 'Counting back! What comes next?', say: `Counting back. ${a}, ${a - 1}, ${a - 2}. What comes next?`, show: Draw.track([a, a - 1, a - 2, '?']), answer: a - 3, choices: numOpts(a - 3, 0, 20) };
    }
    if (!isBig(level)) {
      const n = rand(1, 9);
      return { prompt: `What comes after ${n}?`, show: Draw.track([n, '?']), answer: n + 1, choices: numOpts(n + 1, 1, 10) };
    }
    const kind = pick(['after', 'before', 'missing', 'back']);
    if (kind === 'after') {
      const n = rand(5, 19);
      return { prompt: `What comes after ${n}?`, show: Draw.track([n - 1, n, '?']), answer: n + 1, choices: numOpts(n + 1, 1, 20) };
    }
    if (kind === 'before') {
      const n = rand(2, 20);
      return { prompt: `What comes before ${n}?`, show: Draw.track(['?', n, n + 1]), answer: n - 1, choices: numOpts(n - 1, 1, 20) };
    }
    if (kind === 'missing') {
      const a = rand(1, 16);
      const seq = [a, a + 1, a + 2, a + 3];
      const gap = rand(1, 2);
      const answer = seq[gap];
      seq[gap] = '?';
      return {
        prompt: 'Which number is missing?',
        say: `Which number is missing? ${seq.map((x) => (x === '?' ? 'blank' : x)).join(', ')}`,
        show: Draw.track(seq), answer, choices: numOpts(answer, 1, 20),
      };
    }
    const a = rand(4, 10);
    return {
      prompt: 'Counting back! What comes next?', say: `Counting back. ${a}, ${a - 1}, ${a - 2}. What comes next?`,
      show: Draw.track([a, a - 1, a - 2, '?']), answer: a - 3, choices: numOpts(a - 3, 0, 10),
    };
  };

  const numberPictures = (level) => {
    if (isTricky(level)) {
      // Two hands, adding up a domino, and comparing groups that are only one apart.
      const kind = pick(['fingers', 'domino-total', 'close', 'close']);
      if (kind === 'fingers') {
        const n = rand(6, 10);
        return { prompt: 'How many fingers?', show: `<div class="hands-show">${Draw.fingers(n)}</div>`, answer: n, choices: numOpts(n, 1, 10) };
      }
      if (kind === 'domino-total') {
        const a = rand(1, 6); const b = rand(1, Math.min(6, 10 - a));
        return { prompt: 'How many dots on the domino altogether?', show: Draw.domino(a, b), answer: a + b, choices: numOpts(a + b, 2, 10) };
      }
      const start = rand(3, 7);
      const values = shuffle([start, start + 1, start + 2]);
      const most = Math.random() < 0.5;
      return {
        prompt: most ? 'Which shows the most dots?' : 'Which shows the fewest dots?',
        answer: most ? start + 2 : start, choices: values.map((v) => opt(v, Draw.scatter(v), `${v} dots`)),
      };
    }
    const kind = pick(isBig(level) ? ['dice', 'domino', 'fingers', 'most', 'fewest'] : ['dice', 'fingers', 'most']);
    if (kind === 'dice') {
      const n = rand(1, isBig(level) ? 6 : 5);
      return { prompt: 'What number is on the dice?', show: Draw.dice(n), answer: n, choices: numOpts(n, 1, 6) };
    }
    if (kind === 'fingers') {
      const n = rand(1, isBig(level) ? 10 : 5);
      return { prompt: 'How many fingers?', show: `<div class="hands-show">${Draw.fingers(n)}</div>`, answer: n, choices: numOpts(n, 1, 10) };
    }
    if (kind === 'domino') {
      const pairs = [];
      while (pairs.length < 3) {
        const p = [rand(1, 6), rand(1, 6)];
        if (!pairs.some(([a, b]) => a === p[0] && b === p[1])) pairs.push(p);
      }
      const [a, b] = pairs[0];
      return {
        prompt: 'Which numbers are on the domino?', show: Draw.domino(a, b), answer: `${a}-${b}`,
        choices: shuffle(pairs).map(([x, y]) => opt(`${x}-${y}`, `<span class="pair">${x}<i></i>${y}</span>`, `${x} and ${y}`)),
      };
    }
    const values = distinct(3, 1, 6);
    const answer = kind === 'most' ? Math.max(...values) : Math.min(...values);
    const draw = kind === 'fewest' ? Draw.scatter : Draw.dice;
    return {
      prompt: kind === 'most' ? 'Which shows the most dots?' : 'Which shows the fewest dots?',
      answer, choices: values.map((v) => opt(v, draw(v), `${v} dots`)),
    };
  };

  // =====================================================================
  // Put Together & Take Apart  (Combining and separating quantities)
  // =====================================================================

  const hiding = (level) => {
    const [e, name] = pick(THINGS);
    if (isTricky(level)) {
      // Numbers only (no things to count), and a "which doesn't" question.
      const total = rand(5, 10);
      if (Math.random() < 0.4) {
        const pairs = distinct(2, 0, Math.floor(total / 2)).map((a) => (Math.random() < 0.5 ? [a, total - a] : [total - a, a]));
        let bad;
        do { const x = rand(1, 9); bad = [x, total - x + pick([1, -1])]; } while (bad[1] < 0 || pairs.some(([a, b]) => a === bad[0] && b === bad[1]));
        return {
          prompt: `Which two numbers do NOT make ${total}?`, say: `Which two numbers do not make ${total}?`, answer: `${bad[0]}+${bad[1]}`, words: true,
          choices: shuffle([bad, ...pairs]).map(([x, y]) => opt(`${x}+${y}`, `${x} + ${y}`, `${x} and ${y}`)),
        };
      }
      const out = rand(1, total - 1);
      return {
        prompt: `${total} altogether. ${out} ${out === 1 ? 'is' : 'are'} out. How many are hiding?`,
        say: `There are ${total} ${name} altogether. ${out} ${out === 1 ? 'is' : 'are'} out. How many are hiding in the box?`,
        show: `<div class="things"><span class="out-count">${out} ${e}</span><span class="box">📦</span></div>`,
        answer: total - out, choices: numOpts(total - out, 1, total),
      };
    }
    const total = isBig(level) ? rand(4, 10) : rand(2, 5);
    if (isBig(level) && Math.random() < 0.4) {
      const a = rand(0, total);
      const wrong = [];
      while (wrong.length < 2) {
        const x = rand(0, 9);
        const y = rand(0, 9);
        if (x + y !== total && Math.abs(x + y - total) <= 2 && !wrong.some((w) => w[0] === x && w[1] === y)) wrong.push([x, y]);
      }
      return {
        prompt: `Which two numbers make ${total}?`, answer: `${a}+${total - a}`, words: true,
        choices: shuffle([[a, total - a], ...wrong]).map(([x, y]) => opt(`${x}+${y}`, `${x} + ${y}`, `${x} and ${y}`)),
      };
    }
    const out = rand(1, total - 1);
    return {
      prompt: `${total} altogether. How many are hiding?`,
      say: `There are ${total} ${name} altogether. ${out} are out. How many are hiding in the box?`,
      show: `<div class="numeral small">${total} altogether</div><div class="things">${'<span>' + e + '</span>'}${`<span>${e}</span>`.repeat(out - 1)}<span class="box">📦</span></div>`,
      answer: total - out, choices: numOpts(total - out, 1, total),
    };
  };

  const moreOrLess = (level) => {
    const [e, name] = pick(THINGS);
    if (isTricky(level)) {
      // Close groups, counting on from a number, numbers with no picture, and "fewer than".
      const kind = pick(['close', 'count-on', 'numbers', 'fewer']);
      if (kind === 'close') {
        const start = rand(5, 8);
        const counts = shuffle([start, start + 1, start + 2]);
        const more = Math.random() < 0.5;
        return { prompt: more ? 'Which has more?' : 'Which has fewer?', answer: more ? start + 2 : start, choices: counts.map((c) => opt(c, Draw.cluster(e, c), `${c} ${name}`)) };
      }
      if (kind === 'count-on') {
        const a = rand(4, 7); const b = rand(1, 10 - a);
        return {
          prompt: `${a} in the bag and ${b} more. How many altogether?`, say: `There are ${a} ${name} in the bag, and ${b} more. How many altogether?`,
          show: `<div class="things"><span class="bag">👜<b>${a}</b></span><span class="plus">+</span>${`<span>${e}</span>`.repeat(b)}</div>`,
          answer: a + b, choices: numOpts(a + b, 2, 10),
        };
      }
      if (kind === 'numbers') {
        const n = rand(5, 10); const x = rand(1, n - 1);
        return { prompt: `${n} take away ${x} = ?`, say: `What is ${n} take away ${x}?`, answer: n - x, choices: numOpts(n - x, 0, 10) };
      }
      const [[e1, n1], [e2, n2]] = shuffle(THINGS).slice(0, 2);
      const b = rand(4, 9); const a = b - rand(1, 3);
      return {
        prompt: `How many fewer ${n1} than ${n2}?`,
        show: `<div class="compare-rows"><div>${e1.repeat(a)}</div><div>${e2.repeat(b)}</div></div>`,
        answer: b - a, choices: numOpts(b - a, 1, 7),
      };
    }
    const kind = isBig(level) ? pick(['compare', 'altogether', 'takeaway', 'howmanymore']) : 'compare';
    if (kind === 'compare') {
      const counts = distinct(isBig(level) ? 3 : 2, 1, isBig(level) ? 9 : 6);
      const more = Math.random() < 0.5;
      return {
        prompt: more ? 'Which has more?' : 'Which has fewer?',
        answer: more ? Math.max(...counts) : Math.min(...counts),
        choices: counts.map((c) => opt(c, Draw.cluster(e, c), `${c} ${name}`)),
      };
    }
    if (kind === 'altogether') {
      const a = rand(1, 5);
      const b = rand(1, 5);
      return {
        prompt: `${a} and ${b} more. How many altogether?`,
        show: `<div class="things">${`<span>${e}</span>`.repeat(a)}<span class="plus">+</span>${`<span>${e}</span>`.repeat(b)}</div>`,
        answer: a + b, choices: numOpts(a + b, 2, 10),
      };
    }
    if (kind === 'takeaway') {
      const n = rand(3, 10);
      const x = rand(1, n - 1);
      return {
        prompt: `${n} take away ${x}. How many are left?`,
        show: `<div class="things">${`<span>${e}</span>`.repeat(n - x)}${Draw.gone(e, x)}</div>`,
        answer: n - x, choices: numOpts(n - x, 0, 10),
      };
    }
    const [[e1, n1], [e2, n2]] = shuffle(THINGS).slice(0, 2);
    const [a, b] = distinct(2, 1, 7).sort((p, q) => q - p);
    return {
      prompt: `How many more ${n1} than ${n2}?`,
      show: `<div class="compare-rows"><div>${e1.repeat(a)}</div><div>${e2.repeat(b)}</div></div>`,
      answer: a - b, choices: numOpts(a - b, 1, 7),
    };
  };

  // =====================================================================
  // Patterns & Sharing  (Forming groups)
  // =====================================================================

  const PATTERN_ITEMS = ['🔴', '🔵', '🟡', '🟢', '⭐', '❤️', '🐶', '🐱', '🍎', '🍌', '🌸', '🚗'];
  const UNITS = { AB: [0, 1], AAB: [0, 0, 1], ABB: [0, 1, 1], ABC: [0, 1, 2], AABB: [0, 0, 1, 1] };
  const repeats = (row) => [2, 3, 4].some((p) => row.length > p && row.every((x, i) => i < p || x === row[i - p]));

  // Longer repeating parts for Tricky.
  const TRICKY_UNITS = { ABC: [0, 1, 2], AABB: [0, 0, 1, 1], ABCC: [0, 1, 2, 2], ABBC: [0, 1, 1, 2], AABC: [0, 0, 1, 2] };

  const patterns = (level) => {
    const items = shuffle(PATTERN_ITEMS).slice(0, 3);
    if (isTricky(level)) {
      // Longer repeating parts, a gap in the middle, and patterns that are only one swap wrong.
      const type = pick(Object.keys(TRICKY_UNITS));
      const unit = TRICKY_UNITS[type].map((i) => items[i]);
      const kind = pick(['middle', 'middle', 'next', 'which']);
      const length = unit.length * 2 + rand(1, unit.length);
      const seq = [...Array(length)].map((_, i) => unit[i % unit.length]);
      const options = [...new Set(unit)];
      if (options.length < 3) options.push(items[2]);
      if (kind === 'which') {
        const good = seq.slice(0, unit.length * 2);
        // Every row made by swapping two things in the pattern that stops it repeating; pick two.
        const tries = [];
        for (let i = 1; i < good.length - 1; i++) for (const d of [1, 2]) {
          if (i + d >= good.length) continue;
          const row = [...good];
          [row[i], row[i + d]] = [row[i + d], row[i]];
          if (row.join() !== good.join() && !repeats(row) && !tries.some((b) => b.join() === row.join())) tries.push(row);
        }
        const bad = shuffle(tries).slice(0, 2);
        return {
          prompt: 'Which one is a pattern?', answer: 'good', layout: 'column',
          choices: shuffle([['good', good], ['bad1', bad[0]], ['bad2', bad[1]]])
            .map(([key, row]) => opt(key, `<span class="pattern-row">${row.join('')}</span>`, 'a row')),
        };
      }
      const gap = kind === 'next' ? length : rand(unit.length + 1, length - 2);
      const answer = unit[gap % unit.length];
      const shown = kind === 'next' ? seq : seq.map((x, i) => (i === gap ? null : x));
      return {
        prompt: kind === 'next' ? 'What comes next?' : 'What is missing from the pattern?',
        show: `<div class="pattern">${shown.map((x) => (x ? `<span>${x}</span>` : '<span class="gap">?</span>')).join('')}${kind === 'next' ? '<span class="gap">?</span>' : ''}</div>`,
        answer, choices: shuffle(options).map((x) => opt(x, x, 'this one')),
      };
    }
    const type = pick(isBig(level) ? Object.keys(UNITS) : ['AB', 'AB', 'AAB']);
    const unit = UNITS[type].map((i) => items[i]);

    if (isBig(level) && Math.random() < 0.35) {
      const good = [...Array(6)].map((_, i) => unit[i % unit.length]);
      const bad = [];
      while (bad.length < 2) {
        const row = [...Array(6)].map(() => pick(items.slice(0, 2)));
        if (!repeats(row) && new Set(row).size > 1 && !bad.some((b) => b.join() === row.join())) bad.push(row);
      }
      return {
        prompt: 'Which one is a pattern?', answer: 'good', layout: 'column',
        choices: shuffle([['good', good], ['bad1', bad[0]], ['bad2', bad[1]]])
          .map(([key, row]) => opt(key, `<span class="pattern-row">${row.join('')}</span>`, 'a row')),
      };
    }

    const length = rand(unit.length * 2, unit.length * 3 - 1);
    const seq = [...Array(length)].map((_, i) => unit[i % unit.length]);
    const next = unit[length % unit.length];
    const options = [...new Set(unit)];
    const extra = PATTERN_ITEMS.find((x) => !options.includes(x) && !items.includes(x));
    if (options.length < 3) options.push(extra);
    return {
      prompt: 'What comes next?',
      show: `<div class="pattern">${seq.map((x) => `<span>${x}</span>`).join('')}<span class="gap">?</span></div>`,
      answer: next, choices: shuffle(options).map((x) => opt(x, x, 'this one')),
    };
  };

  const SHAREABLE = [['🍪', 'cookies'], ['🍓', 'strawberries'], ['🍬', 'lollies'], ['🧁', 'cupcakes']];
  const plates = (counts, e) => `<span class="plates">${counts.map((c) => `<span class="plate">${e.repeat(c) || '&nbsp;'}</span>`).join('')}</span>`;

  const fairShare = (level) => {
    const [e, name] = pick(SHAREABLE);
    if (isTricky(level)) {
      // More to share, left-overs, and plates that are only one out.
      const kind = pick(['howmany', 'leftover', 'close']);
      const groups = rand(2, 4);
      const each = rand(2, 3);
      if (kind === 'howmany') {
        const total = groups * each;
        return {
          prompt: `Share ${total} ${name} on ${groups} plates. How many on each?`, say: `Share ${total} ${name} fairly on ${groups} plates. How many go on each plate?`,
          show: `${Draw.row(e, total)}<div class="plate-row">${'🍽️'.repeat(groups)}</div>`, answer: each, choices: numOpts(each, 1, 6),
        };
      }
      if (kind === 'leftover') {
        const g = rand(2, 3);
        const left = rand(1, g - 1);
        const total = g * each + left;
        return {
          prompt: `Share ${total} ${name} fairly on ${g} plates. How many are left over?`, say: `Share ${total} ${name} fairly on ${g} plates. How many are left over?`,
          show: `${Draw.row(e, total)}<div class="plate-row">${'🍽️'.repeat(g)}</div>`, answer: left, choices: numOpts(left, 0, 4),
        };
      }
      const fair = Array(groups).fill(each);
      const oneOut = () => { const c = [...fair]; const a = rand(0, groups - 1); const b = (a + rand(1, groups - 1)) % groups; c[a] -= 1; c[b] += 1; return c; };
      const u1 = oneOut();
      let u2 = oneOut();
      while (u2.join() === u1.join()) u2 = oneOut();
      return {
        prompt: 'Which plates are shared fairly?', answer: 'fair', layout: 'column',
        choices: shuffle([['fair', fair], ['u1', u1], ['u2', u2]]).map(([k, c]) => opt(k, plates(c, e), c.join(' and '))),
      };
    }
    const kind = isBig(level) ? pick(['howmany', 'howmany', 'fair']) : 'howmany';
    const groups = isBig(level) ? rand(2, 3) : 2;
    const each = isBig(level) ? rand(1, 4) : rand(1, 3);
    const total = groups * each;
    if (kind === 'howmany') {
      return {
        prompt: `Share ${total} ${name} on ${groups} plates. How many on each?`,
        say: `Share ${total} ${name} fairly on ${groups} plates. How many go on each plate?`,
        show: `${Draw.row(e, total)}<div class="plate-row">${'🍽️'.repeat(groups)}</div>`,
        answer: each, choices: numOpts(each, 1, 6),
      };
    }
    const fair = Array(groups).fill(each);
    const unfair = () => {
      const c = [...fair];
      const from = rand(0, groups - 1);
      const to = (from + 1) % groups;
      const move = rand(1, Math.max(1, c[from]));
      c[from] -= move;
      c[to] += move;
      return c;
    };
    const u1 = unfair();
    let u2 = unfair();
    while (u2.join() === u1.join()) u2 = unfair();
    return {
      prompt: 'Which plates are shared fairly?', answer: 'fair', layout: 'column',
      choices: shuffle([['fair', fair], ['u1', u1], ['u2', u2]]).map(([k, c]) => opt(k, plates(c, e), c.join(' and '))),
    };
  };

  const groupsHtml = (k, m, e) => `<span class="groups">${[...Array(k)].map(() => `<span class="grp">${e.repeat(m)}</span>`).join('')}</span>`;

  const equalGroups = (level) => {
    const [e] = pick(THINGS);
    if (isTricky(level)) {
      // More and bigger groups, and spotting groups that are NOT equal (one is only one out).
      const k = rand(3, 5);
      const m = rand(2, 5);
      const kind = pick(['total', 'total', 'not-equal', 'groups']);
      if (kind === 'groups') return { prompt: 'How many groups?', show: groupsHtml(k, m, e), answer: k, choices: numOpts(k, 1, 6) };
      if (kind === 'total') return { prompt: `${k} groups of ${m}. How many altogether?`, show: groupsHtml(k, m, e), answer: k * m, choices: numOpts(k * m, 2, 25) };
      const uneven = (n) => {
        const sizes = Array(3).fill(m);
        sizes[n] = m + pick([1, -1]);
        return `<span class="groups">${sizes.map((x) => `<span class="grp">${e.repeat(x)}</span>`).join('')}</span>`;
      };
      return {
        prompt: 'Which groups are NOT equal?', say: 'Which groups are not equal?', answer: 'uneven', layout: 'column',
        choices: shuffle([['uneven', uneven(rand(0, 2))], ['even1', groupsHtml(3, m, e)], ['even2', groupsHtml(3, m === 5 ? 4 : m + 1, e)]])
          .map(([key, html]) => opt(key, html, key === 'uneven' ? 'these groups' : 'those groups')),
      };
    }
    if (!isBig(level)) {
      const k = rand(2, 3);
      const m = rand(1, 3);
      return { prompt: 'How many in each group?', show: groupsHtml(k, m, e), answer: m, choices: numOpts(m, 1, 5) };
    }
    const k = rand(2, 4);
    const m = rand(2, 4);
    const kind = pick(['each', 'groups', 'total', 'which']);
    if (kind === 'each') return { prompt: 'How many in each group?', show: groupsHtml(k, m, e), answer: m, choices: numOpts(m, 1, 6) };
    if (kind === 'groups') return { prompt: 'How many groups?', show: groupsHtml(k, m, e), answer: k, choices: numOpts(k, 1, 6) };
    if (kind === 'total') return { prompt: `${k} groups of ${m}. How many altogether?`, show: groupsHtml(k, m, e), answer: k * m, choices: numOpts(k * m, 2, 16) };
    const options = [[k, m], [k, m + 1], [k + 1, m]];
    if (k !== m) options[2] = [m, k];
    return {
      prompt: `Which shows ${k} groups of ${m}?`, answer: `${k}x${m}`, layout: 'column',
      choices: shuffle(options).map(([a, b]) => opt(`${a}x${b}`, groupsHtml(a, b, e), `${a} groups of ${b}`)),
    };
  };

  // =====================================================================
  // Long, Short & Where  (Geometric measure)
  // =====================================================================

  const LENGTHS = [35, 50, 65, 80, 100];

  // A pencil that starts `from` along (out of 110), so the ends don't line up.
  const pencilAt = (from, len, colour) => `<svg viewBox="0 0 110 22" class="pic bar" aria-hidden="true">
    <rect x="${from + 2}" y="4" width="${len - 12}" height="14" rx="3" fill="${colour}" stroke="#2d2a4a" stroke-width="2"/>
    <polygon points="${from + len - 10},4 ${from + len},11 ${from + len - 10},18" fill="#f4d19b" stroke="#2d2a4a" stroke-width="2" stroke-linejoin="round"/></svg>`;

  const longer = (level) => {
    const colours = shuffle(COLOUR_NAMES);
    if (isTricky(level)) {
      // The pencils start in different places and are close in length: line up the ends to tell.
      const base = rand(48, 62);
      const lens = shuffle([base - 12, base, base + 12, base + 24].slice(0, rand(3, 4)));
      const longest = Math.random() < 0.5;
      const answer = longest ? Math.max(...lens) : Math.min(...lens);
      // Put the longest pencil furthest left and the shortest furthest right, so where they end can fool you.
      const from = (l) => Math.round((Math.max(...lens) - l) * 0.9 + rand(0, 4));
      return {
        prompt: longest ? 'Tap the longest pencil!' : 'Tap the shortest pencil!', layout: 'column', answer,
        choices: lens.map((l, i) => opt(l, pencilAt(Math.min(from(l), 108 - l), l, C[colours[i]]), `pencil ${i + 1}`)),
      };
    }
    if (isBig(level) && Math.random() < 0.35) {
      const [same, ...others] = shuffle(LENGTHS).slice(0, 3);
      return {
        prompt: 'Which pencil is the same length?', say: 'Which pencil is the same length as this one?',
        show: `<div class="ref">${Draw.pencil(same, C.purple)}</div>`, layout: 'column', answer: same,
        choices: shuffle([same, ...others]).map((l, i) => opt(l, Draw.pencil(l, C[colours[i]]), `pencil ${i + 1}`)),
      };
    }
    const lens = shuffle(LENGTHS).slice(0, isBig(level) ? 4 : 3);
    const longest = Math.random() < 0.5;
    return {
      prompt: longest ? 'Tap the longest pencil!' : 'Tap the shortest pencil!',
      layout: 'column', answer: longest ? Math.max(...lens) : Math.min(...lens),
      choices: lens.map((l, i) => opt(l, Draw.pencil(l, C[colours[i]]), `pencil ${i + 1}`)),
    };
  };

  // A branch with no marks on it, and the ladybug at `at` (0 to 1).
  const plainTrack = (at) => `<svg viewBox="0 0 110 44" class="pic bar tall" aria-hidden="true">
    <rect x="4" y="28" width="102" height="12" rx="4" fill="#f9b24e" stroke="#2d2a4a" stroke-width="2"/>
    <text x="${4 + 102 * at}" y="27" font-size="20" text-anchor="middle">🐞</text></svg>`;

  const halfway = (level) => {
    if (isTricky(level)) {
      // Close to half, and no marks on the branch to help.
      const kind = pick(['half', 'yesno', 'where']);
      if (kind === 'half') {
        const near = pick([[0.4, 0.6], [0.35, 0.6], [0.4, 0.65]]);
        return {
          prompt: 'Which stick is half coloured?', layout: 'column', answer: 0.5,
          choices: shuffle([0.5, ...near]).map((p, i) => opt(p, Draw.shadedStick(p), `stick ${i + 1}`)),
        };
      }
      if (kind === 'yesno') {
        const at = pick([0.5, 0.5, 0.38, 0.62]);
        return {
          prompt: 'Is the ladybug at the halfway point?', show: plainTrack(at), words: true,
          answer: at === 0.5 ? 'yes' : 'no', choices: [opt('yes', 'yes'), opt('no', 'no')],
        };
      }
      const at = pick([0.35, 0.5, 0.65]);
      const names = { 0.35: 'less than halfway', 0.5: 'halfway', 0.65: 'more than halfway' };
      return {
        prompt: 'Where is the ladybug?', show: plainTrack(at), words: true, layout: 'column',
        answer: names[at], choices: [0.35, 0.5, 0.65].map((p) => opt(names[p], names[p])),
      };
    }
    const kind = pick(isBig(level) ? ['half', 'yesno', 'where'] : ['half', 'yesno']);
    if (kind === 'half') {
      const parts = isBig(level) ? [0.5, 0.25, 0.75] : [0.5, pick([0.2, 0.8])];
      return {
        prompt: 'Which stick is half coloured?', layout: 'column', answer: 0.5,
        choices: shuffle(parts).map((p, i) => opt(p, Draw.shadedStick(p), `stick ${i + 1}`)),
      };
    }
    if (kind === 'yesno') {
      const at = pick([0.5, 0.5, 0.25, 0.75]);
      return {
        prompt: 'Is the ladybug at the halfway point?', show: Draw.ladybugTrack(at), words: true,
        answer: at === 0.5 ? 'yes' : 'no', choices: [opt('yes', 'yes'), opt('no', 'no')],
      };
    }
    const at = pick([0.25, 0.5, 0.75]);
    const names = { 0.25: 'less than halfway', 0.5: 'halfway', 0.75: 'more than halfway' };
    return {
      prompt: 'Where is the ladybug?', show: Draw.ladybugTrack(at), words: true, layout: 'column',
      answer: names[at], choices: [0.25, 0.5, 0.75].map((p) => opt(names[p], names[p])),
    };
  };

  const ROW_ITEMS = ['🍎', '🍆', '🥕', '🐻', '🦁', '🐼', '🐘', '🚌', '🚗', '🚚', '🧸', '⚽', '🎈', '🐸', '🦒'];
  const ORDINALS = ['1st', '2nd', '3rd', '4th'];
  const ORDINAL_WORDS = ['first', 'second', 'third', 'fourth'];

  const where = (level) => {
    if (isTricky(level)) {
      // A longer line: up to 6th, last, and who is just in front of or behind someone.
      const animals = shuffle(['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🐸', '🐵']).slice(0, 5);
      const NAMES = { '🐶': 'dog', '🐱': 'cat', '🐰': 'bunny', '🐻': 'bear', '🐼': 'panda', '🦊': 'fox', '🐸': 'frog', '🐵': 'monkey' };
      const kind = pick(['nth', 'last', 'front', 'behind']);
      const choices = animals.map((x, i) => opt(i, x, NAMES[x]));
      if (kind === 'nth') {
        const n = rand(2, 4);
        const words = ['first', 'second', 'third', 'fourth', 'fifth'];
        return { prompt: `Who is ${['1st', '2nd', '3rd', '4th', '5th'][n]} in the line?`, say: `Who is ${words[n]} in the line to the shop?`, lead: '🏪', layout: 'one-row', answer: n, choices };
      }
      if (kind === 'last') return { prompt: 'Who is last in the line?', say: 'Who is last in the line to the shop?', lead: '🏪', layout: 'one-row', answer: 4, choices };
      const n = rand(1, 3);
      const name = NAMES[animals[n]];
      if (kind === 'front') {
        return { prompt: `Who is just in front of the ${name}?`, say: `In the line to the shop, who is just in front of the ${name}?`, lead: '🏪', layout: 'one-row', answer: n - 1, choices };
      }
      return { prompt: `Who is just behind the ${name}?`, say: `In the line to the shop, who is just behind the ${name}?`, lead: '🏪', layout: 'one-row', answer: n + 1, choices };
    }
    const kind = pick(isBig(level) ? ['stack', 'side', 'line', 'line'] : ['stack']);
    const items = shuffle(ROW_ITEMS);
    if (kind === 'stack') {
      const spot = pick(['top', 'middle', 'bottom']);
      return {
        prompt: `Tap the one at the ${spot}!`, layout: 'column tight', answer: { top: 0, middle: 1, bottom: 2 }[spot],
        choices: items.slice(0, 3).map((x, i) => opt(i, x, x)),
      };
    }
    if (kind === 'side') {
      const side = pick(['left', 'right']);
      return {
        prompt: `Tap the one on the ${side}!`, answer: side === 'left' ? 0 : 2,
        choices: items.slice(0, 3).map((x, i) => opt(i, x, x)),
      };
    }
    const n = rand(0, 3);
    const animals = shuffle(['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🐸', '🐵']).slice(0, 4);
    return {
      prompt: `Who is ${ORDINALS[n]} in the line?`, say: `Who is ${ORDINAL_WORDS[n]} in the line to the shop?`,
      lead: '🏪', answer: n, choices: animals.map((x, i) => opt(i, x, x)),
    };
  };

  // =====================================================================
  // Flat Shapes  (2D spatial structure)
  // =====================================================================

  const BASIC = { circle: 'circle', square: 'square', triangle: 'triangle', rectangle: 'rectangle' };

  const nameShape = (level) => {
    const colours = shuffle(COLOUR_NAMES);
    if (isTricky(level)) {
      // Every shape is turned, and the triangles come in different kinds.
      const turn = () => rand(15, 165);
      const kind = pick(['find', 'find', 'sides', 'not']);
      if (kind === 'find') {
        const target = pick(['triangle', 'square', 'rectangle']);
        const look = target === 'triangle' ? pick(['triangle', 'rightTriangle', 'thinTriangle']) : target === 'rectangle' ? pick(['rectangle', 'tallRectangle']) : 'square';
        const others = shuffle(['circle', 'pentagon', 'oval', ...['triangle', 'square', 'rectangle'].filter((x) => x !== target)]).slice(0, 3);
        const opts = shuffle([[target, look], ...others.map((o) => [o, o])]);
        return { prompt: `Tap the ${target}!`, say: `Tap the ${target}. It might be turned around!`, answer: target,
          choices: opts.map(([key, s], i) => opt(key, Draw.shape(s, C[colours[i]], turn()), 'a shape')) };
      }
      if (kind === 'sides') {
        const [s, sides] = pick([['thinTriangle', 3], ['rightTriangle', 3], ['tallRectangle', 4], ['diamond', 4], ['pentagon', 5], ['square', 4]]);
        return { prompt: 'How many sides?', say: 'How many sides does this shape have? Count them carefully.', show: Draw.shape(s, C[colours[0]], turn()), answer: sides, choices: numOpts(sides, 2, 6, 4) };
      }
      const target = pick(['triangle', 'rectangle']);
      const fam = target === 'triangle' ? ['triangle', 'rightTriangle', 'thinTriangle'] : ['rectangle', 'tallRectangle', 'square'];
      const odd = target === 'triangle' ? pick(['curvyTriangle', 'arrow', 'diamond']) : pick(['diamond', 'pentagon', 'oval']);
      return {
        prompt: `Which one is NOT a ${target}?`, answer: 'odd',
        choices: shuffle([...fam.map((f) => [f, f]), ['odd', odd]]).map(([key, sh], i) => opt(key, Draw.shape(sh, C[colours[i]], turn()), 'a shape')),
      };
    }
    const kind = isBig(level) ? pick(['name', 'name', 'sides', 'not']) : 'name';
    if (kind === 'name') {
      const pool = isBig(level) ? Object.keys(BASIC) : ['circle', 'square', 'triangle'];
      const target = pick(pool);
      return {
        prompt: `Tap the ${target}!`, answer: target,
        choices: withDistractors(target, pool, isBig(level) ? 4 : 3).map((s, i) => opt(s, Draw.shape(BASIC[s], C[colours[i]], 0), s)),
      };
    }
    if (kind === 'sides') {
      const [s, sides] = pick([['triangle', 3], ['square', 4], ['rectangle', 4], ['pentagon', 5], ['rightTriangle', 3]]);
      return { prompt: 'How many sides?', show: Draw.shape(s, C[colours[0]]), answer: sides, choices: numOpts(sides, 2, 6) };
    }
    const triangles = shuffle(['triangle', 'rightTriangle', 'thinTriangle']).slice(0, 3);
    const odd = pick(['curvyTriangle', 'diamond', 'arrow']);
    return {
      prompt: 'Which one is NOT a triangle?', answer: odd,
      choices: shuffle([...triangles, odd]).map((s, i) => opt(s, Draw.shape(s, C[colours[i]], rand(-30, 30)), 'a shape')),
    };
  };

  const OBJECTS = {
    circle: [['🍪', 'cookie'], ['🍩', 'donut'], ['🪙', 'coin'], ['🕒', 'clock']],
    triangle: [['🍕', 'pizza slice'], ['🧀', 'cheese'], ['⛺', 'tent'], ['📐', 'ruler']],
    rectangle: [['🚪', 'door'], ['📱', 'phone'], ['📺', 'TV'], ['📘', 'book']],
  };
  const CURVED = ['circle', 'oval', 'semicircle', 'heart'];
  const STRAIGHT = ['square', 'triangle', 'star', 'pentagon', 'diamond'];

  const shapeSpotting = (level) => {
    if (isTricky(level)) {
      // Four to choose from, and the shapes are turned.
      const kind = pick(['curved', 'straight', 'turned']);
      if (kind === 'turned') {
        const target = pick(['triangle', 'square']);
        const look = target === 'triangle' ? pick(['triangle', 'rightTriangle', 'thinTriangle']) : 'square';
        const others = shuffle(['circle', 'pentagon', 'oval', 'semicircle', target === 'triangle' ? 'square' : 'triangle']).slice(0, 3);
        return { prompt: `Find the ${target}!`, say: `Find the ${target}. It might be turned around!`, answer: target,
          choices: shuffle([[target, look], ...others.map((o) => [o, o])]).map(([key, sh]) => opt(key, Draw.shape(sh, C[pick(COLOUR_NAMES)], rand(15, 165)), 'a shape')) };
      }
      const curved = kind === 'curved';
      const right = pick(curved ? CURVED : STRAIGHT);
      const wrong = shuffle(curved ? STRAIGHT : CURVED).slice(0, 3);
      return {
        prompt: curved ? 'Which one has curved sides?' : 'Which one has only straight sides?', answer: right,
        choices: shuffle([right, ...wrong]).map((sh) => opt(sh, Draw.shape(sh, C[pick(COLOUR_NAMES)], rand(0, 90)), 'a shape')),
      };
    }
    const kind = pick(isBig(level) ? ['object', 'curved', 'straight', 'turned'] : ['object', 'turned']);
    if (kind === 'object') {
      const target = pick(Object.keys(OBJECTS));
      const others = Object.keys(OBJECTS).filter((s) => s !== target);
      const options = shuffle([[target, pick(OBJECTS[target])], ...others.map((s) => [s, pick(OBJECTS[s])])]);
      return {
        prompt: `Which is shaped like a ${target}?`, answer: target,
        choices: options.map(([s, [e, name]]) => pictureOpt(s, e, name)),
      };
    }
    if (kind === 'turned') {
      const target = pick(['triangle', 'square']);
      const others = target === 'triangle' ? ['square', 'circle'] : ['triangle', 'circle'];
      return {
        prompt: `Find the ${target}!`, say: `Find the ${target}. It might be turned around!`, answer: target,
        choices: shuffle([target, ...others]).map((s) => opt(s, Draw.shape(s, C[pick(COLOUR_NAMES)], s === target ? rand(20, 160) : 0), 'a shape')),
      };
    }
    const curved = kind === 'curved';
    const right = pick(curved ? CURVED : STRAIGHT);
    const wrong = shuffle(curved ? STRAIGHT : CURVED).slice(0, 2);
    return {
      prompt: curved ? 'Which one has curved sides?' : 'Which one has only straight sides?', answer: right,
      choices: shuffle([right, ...wrong]).map((s) => opt(s, Draw.shape(s, C[pick(COLOUR_NAMES)]), 'a shape')),
    };
  };

  // A random blob of k squares on a 4×4 grid.
  const blob = (k) => {
    const cells = [[rand(0, 1), rand(0, 1)]];
    while (cells.length < k) {
      const [c, r] = pick(cells);
      const [dc, dr] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      const next = [c + dc, r + dr];
      if (next[0] >= 0 && next[0] < 4 && next[1] >= 0 && next[1] < 4 && !cells.some(([x, y]) => x === next[0] && y === next[1])) cells.push(next);
    }
    return cells;
  };

  const biggerSpace = (level) => {
    if (isTricky(level)) {
      // More squares, and shapes that are close in size.
      if (Math.random() < 0.5) {
        const k = rand(7, 12);
        return { prompt: 'How many squares cover this shape?', show: Draw.squares(blob(k), C.green), answer: k, choices: numOpts(k, 4, 14, 4) };
      }
      const base = rand(4, 9);
      const sizes = shuffle([base, base + 1, base + 2]);
      const most = Math.random() < 0.5;
      return {
        prompt: most ? 'Which covers the most squares?' : 'Which covers the fewest squares?', answer: most ? base + 2 : base,
        choices: sizes.map((k) => opt(k, Draw.squares(blob(k), C[pick(COLOUR_NAMES)]), `${k} squares`)),
      };
    }
    if (isBig(level) && Math.random() < 0.6) {
      if (Math.random() < 0.5) {
        const k = rand(3, 8);
        return { prompt: 'How many squares cover this shape?', show: Draw.squares(blob(k), C.green), answer: k, choices: numOpts(k, 2, 10) };
      }
      const sizes = distinct(3, 3, 8);
      return {
        prompt: 'Which covers the most squares?', answer: Math.max(...sizes),
        choices: sizes.map((k) => opt(k, Draw.squares(blob(k), C[pick(COLOUR_NAMES)]), `${k} squares`)),
      };
    }
    const s = pick(['circle', 'square', 'rectangle', 'heart']);
    const scales = shuffle([0.45, 0.72, 1]);
    const most = Math.random() < 0.5;
    return {
      prompt: most ? 'Which covers the most space?' : 'Which covers the least space?', answer: most ? 1 : 0.45,
      choices: scales.map((sc) => opt(sc, Draw.shape(s, C[pick(COLOUR_NAMES)], 0, sc), 'a shape')),
    };
  };

  // =====================================================================
  // Solid Shapes  (3D spatial structure)
  // =====================================================================

  const SOLIDS = {
    sphere: { kid: 'ball', items: ['⚽', '🏀', '🌍', '🎾'], rolls: true },
    cube: { kid: 'dice', items: ['🎲', '🧊'], rolls: false },
    cylinder: { kid: 'can', items: ['🥫', '🥁', '🔋'], rolls: true },
    cone: { kid: 'ice-cream cone', items: ['🍦'], rolls: true },
    box: { kid: 'box', items: ['📦', '🧱', '🎁'], rolls: false },
  };

  const solids = (level) => {
    if (isTricky(level)) {
      const kind = pick(['name', 'name', 'roll', 'both']);
      if (kind === 'name') {
        const pool = ['sphere', 'cube', 'cylinder', 'cone'];
        const target = pick(pool);
        return { prompt: `Which is shaped like a ${target}?`, answer: target, choices: shuffle(pool).map((sh) => opt(sh, pick(SOLIDS[sh].items), 'this one')) };
      }
      if (kind === 'both') {
        // Only a cylinder can roll and also stack.
        const wrong = [pick(['sphere', 'cone']), pick(['cube', 'box'])];
        return { prompt: 'Which one can roll AND stack?', say: 'Which one can roll, and can also be stacked in a tower?', answer: 'cylinder',
          choices: shuffle(['cylinder', ...wrong]).map((sh) => opt(sh, pick(SOLIDS[sh].items), 'this one')) };
      }
      const canRoll = Math.random() < 0.5;
      const yes = Object.keys(SOLIDS).filter((x) => SOLIDS[x].rolls === canRoll);
      const no = Object.keys(SOLIDS).filter((x) => SOLIDS[x].rolls !== canRoll);
      const target = pick(yes);
      return {
        prompt: canRoll ? 'Which one can roll?' : 'Which one can NOT roll?', answer: target,
        choices: shuffle([target, ...shuffle(no).slice(0, 3)]).map((sh) => opt(sh, pick(SOLIDS[sh].items), 'this one')),
      };
    }
    const kind = pick(isBig(level) ? ['name', 'name', 'roll'] : ['name']);
    if (kind === 'name') {
      const pool = isBig(level) ? ['sphere', 'cube', 'cylinder', 'cone'] : ['sphere', 'box', 'cylinder', 'cone'];
      const target = pick(pool);
      const name = isBig(level) ? target : SOLIDS[target].kid;
      return {
        prompt: `Which is shaped like a ${name}?`, answer: target,
        choices: withDistractors(target, pool, 3).map((s) => opt(s, pick(SOLIDS[s].items), 'this one')),
      };
    }
    const canRoll = Math.random() < 0.5;
    const yes = Object.keys(SOLIDS).filter((s) => SOLIDS[s].rolls === canRoll);
    const no = Object.keys(SOLIDS).filter((s) => SOLIDS[s].rolls !== canRoll);
    const target = pick(yes);
    return {
      prompt: canRoll ? 'Which one can roll?' : 'Which one can NOT roll?', answer: target,
      choices: shuffle([target, ...shuffle(no).slice(0, 2)]).map((s) => opt(s, pick(SOLIDS[s].items), 'this one')),
    };
  };

  const buildIt = (level) => {
    const colours = shuffle(COLOUR_NAMES);
    if (isTricky(level)) {
      // Bigger builds, and builds that are close.
      const build = () => [...Array(rand(3, 4))].map(() => rand(1, 4));
      const total = (b) => b.reduce((t, h) => t + h, 0);
      if (Math.random() < 0.5) {
        const b = build();
        return { prompt: 'How many blocks?', show: Draw.blocks(b, C[colours[0]]), answer: total(b), choices: numOpts(total(b), 3, 16, 4) };
      }
      let builds;
      do {
        builds = [];
        while (builds.length < 3) {
          const b = build();
          if (!builds.some((x) => total(x) === total(b))) builds.push(b);
        }
      } while (Math.max(...builds.map(total)) - Math.min(...builds.map(total)) > 4);
      const most = Math.random() < 0.5;
      const answer = (most ? Math.max : Math.min)(...builds.map(total));
      return {
        prompt: most ? 'Which one used the most blocks?' : 'Which one used the fewest blocks?', answer,
        choices: builds.map((b, i) => opt(total(b), Draw.blocks(b, C[colours[i]]), `${total(b)} blocks`)),
      };
    }
    if (!isBig(level)) {
      const hs = distinct(3, 1, 5);
      return {
        prompt: 'Which tower has the most blocks?', answer: Math.max(...hs),
        choices: hs.map((h, i) => opt(h, Draw.blocks([h], C[colours[i]]), `${h} blocks`)),
      };
    }
    const build = () => [...Array(rand(2, 3))].map(() => rand(1, 4));
    const total = (b) => b.reduce((s, h) => s + h, 0);
    if (Math.random() < 0.5) {
      const b = build();
      return { prompt: 'How many blocks?', show: Draw.blocks(b, C[colours[0]]), answer: total(b), choices: numOpts(total(b), 2, 12) };
    }
    const builds = [];
    while (builds.length < 3) {
      const b = build();
      if (!builds.some((x) => total(x) === total(b))) builds.push(b);
    }
    const most = Math.random() < 0.5;
    const answer = (most ? Math.max : Math.min)(...builds.map(total));
    return {
      prompt: most ? 'Which one used the most blocks?' : 'Which one used the fewest blocks?', answer,
      choices: builds.map((b, i) => opt(total(b), Draw.blocks(b, C[colours[i]]), `${total(b)} blocks`)),
    };
  };

  const CONTAINERS = [['🥄', 'spoon', 1], ['☕', 'cup', 2], ['🫖', 'teapot', 3], ['🪣', 'bucket', 4], ['🛁', 'bath', 5], ['🏊', 'pool', 6]];

  const fillIt = (level) => {
    if (isTricky(level)) {
      // Jars that are close, and cups that are only one apart.
      if (Math.random() < 0.5) {
        const levels = shuffle([0.3, 0.45, 0.6, 0.75]);
        const most = Math.random() < 0.5;
        return { prompt: most ? 'Which jar has the most water?' : 'Which jar has the least water?', answer: most ? 0.75 : 0.3,
          choices: levels.map((l) => opt(l, Draw.jar(l), 'a jar')) };
      }
      const a = rand(3, 7);
      const b = a + pick([-1, 1]);
      const more = Math.random() < 0.5;
      return {
        prompt: more ? 'Which one holds more?' : 'Which one holds less?',
        say: `It takes ${a} cups of water to fill the bowl, and ${b} cups to fill the jar. Which one holds ${more ? 'more' : 'less'}?`,
        show: `<div class="compare-rows"><div>🥣 = ${'☕'.repeat(a)}</div><div>🫙 = ${'☕'.repeat(b)}</div></div>`,
        answer: (a > b) === more ? 'bowl' : 'jar', choices: [pictureOpt('bowl', '🥣', 'bowl'), pictureOpt('jar', '🫙', 'jar')],
      };
    }
    const kind = pick(isBig(level) ? ['containers', 'jars', 'cups'] : ['containers', 'jars']);
    if (kind === 'containers') {
      const set = shuffle(CONTAINERS).slice(0, 3);
      const most = Math.random() < 0.5;
      const answer = (most ? Math.max : Math.min)(...set.map((c) => c[2]));
      return {
        prompt: most ? 'Which holds the most water?' : 'Which holds the least water?', answer,
        choices: set.map(([e, name, size]) => pictureOpt(size, e, name)),
      };
    }
    if (kind === 'jars') {
      const levels = shuffle([0.25, 0.55, 0.9]);
      const most = Math.random() < 0.5;
      return {
        prompt: most ? 'Which jar has the most water?' : 'Which jar has the least water?', answer: most ? 0.9 : 0.25,
        choices: levels.map((l) => opt(l, Draw.jar(l), 'a jar')),
      };
    }
    const [a, b] = distinct(2, 2, 7);
    return {
      prompt: 'Which one holds more?',
      say: `It takes ${a} cups of water to fill the bowl, and ${b} cups to fill the jar. Which one holds more?`,
      show: `<div class="compare-rows"><div>🥣 = ${'☕'.repeat(a)}</div><div>🫙 = ${'☕'.repeat(b)}</div></div>`,
      answer: a > b ? 'bowl' : 'jar', choices: [pictureOpt('bowl', '🥣', 'bowl'), pictureOpt('jar', '🫙', 'jar')],
    };
  };

  // =====================================================================
  // Heavy, Light & Time  (Non-spatial measure)
  // =====================================================================

  const WEIGHTS = [
    ['🪶', 'feather', 1], ['🎈', 'balloon', 1], ['🍓', 'strawberry', 2], ['🐭', 'mouse', 2], ['🍎', 'apple', 3],
    ['🧸', 'teddy', 4], ['📚', 'books', 6], ['🍉', 'watermelon', 7], ['🐶', 'dog', 9], ['🚲', 'bike', 10],
    ['🐄', 'cow', 14], ['🐘', 'elephant', 16], ['🚗', 'car', 18],
  ];
  const TOYS = ['🧸', '🚂', '⚽', '🎁', '🧩', '🪀', '🪁', '🦖'];

  const heavyLight = (level) => {
    if (isTricky(level)) {
      const kind = pick(['two', 'two', 'four']);
      if (kind === 'two') {
        // Two scales: work out which is heaviest (or lightest) of all three.
        const [a, b, c] = shuffle(TOYS).slice(0, 3); // a is heavier than b, b is heavier than c
        const heavy = Math.random() < 0.5;
        const first = Math.random() < 0.5 ? Draw.scale(a, b, 'left') : Draw.scale(b, a, 'right');
        const second = Math.random() < 0.5 ? Draw.scale(b, c, 'left') : Draw.scale(c, b, 'right');
        return {
          prompt: heavy ? 'Look at both scales. Which is the heaviest?' : 'Look at both scales. Which is the lightest?',
          show: `<div class="two-scales">${first}${second}</div>`, answer: heavy ? a : c,
          choices: shuffle([a, b, c]).map((x) => opt(x, x, 'this one')),
        };
      }
      let set;
      do { set = shuffle(WEIGHTS).slice(0, 4); } while (
        set.some((x, i) => set.some((y, j) => i !== j && Math.abs(x[2] - y[2]) < 2)));
      const heavy = Math.random() < 0.5;
      return { prompt: `Which is ${heavy ? 'heaviest' : 'lightest'}?`, answer: (heavy ? Math.max : Math.min)(...set.map((w) => w[2])),
        choices: set.map(([e, name, w]) => pictureOpt(w, e, name)) };
    }
    const kind = pick(isBig(level) ? ['pair', 'scale', 'scale', 'three'] : ['pair', 'pair', 'scale']);
    if (kind === 'scale') {
      const [left, right] = shuffle(TOYS).slice(0, 2);
      const down = pick(['left', 'right']);
      const heavy = Math.random() < 0.5;
      const answer = heavy ? (down === 'left' ? left : right) : (down === 'left' ? right : left);
      return {
        prompt: heavy ? 'Look at the scale. Which is heavier?' : 'Look at the scale. Which is lighter?',
        show: Draw.scale(left, right, down), answer, choices: [opt(left, left, 'this one'), opt(right, right, 'that one')],
      };
    }
    const count = kind === 'three' ? 3 : 2;
    let set;
    do { set = shuffle(WEIGHTS).slice(0, count); } while (
      set.some((a, i) => set.some((b, j) => i !== j && Math.abs(a[2] - b[2]) < 4)));
    const heavy = Math.random() < 0.5;
    const answer = (heavy ? Math.max : Math.min)(...set.map((w) => w[2]));
    const word = count === 3 ? (heavy ? 'heaviest' : 'lightest') : (heavy ? 'heavier' : 'lighter');
    return {
      prompt: `Which is ${word}?`, answer,
      choices: set.map(([e, name, w]) => pictureOpt(w, e, name)),
    };
  };

  const EVENTS = [
    ['👏', 'clap your hands', 1], ['🤧', 'sneeze', 1], ['👟', 'put on shoes', 2], ['🪥', 'brush your teeth', 3],
    ['🛁', 'have a bath', 4], ['🍽️', 'eat dinner', 5], ['🎬', 'watch a movie', 6], ['🏖️', 'a day at the beach', 7],
    ['😴', 'sleep all night', 8],
  ];

  const takesLonger = (level) => {
    if (isTricky(level)) {
      let set;
      do { set = shuffle(EVENTS).slice(0, 4); } while (
        set.some((a, i) => set.some((b, j) => i !== j && Math.abs(a[2] - b[2]) < 2)));
      const longer = Math.random() < 0.5;
      return {
        prompt: longer ? 'Which takes the longest time?' : 'Which takes the shortest time?', words: true, layout: 'column',
        answer: (longer ? Math.max : Math.min)(...set.map((ev) => ev[2])),
        choices: set.map(([e, text, t]) => opt(t, `<span class="emo-inline">${e}</span> ${text}`, text)),
      };
    }
    const count = isBig(level) ? 3 : 2;
    const gap = isBig(level) ? 2 : 3;
    let set;
    do { set = shuffle(EVENTS).slice(0, count); } while (
      set.some((a, i) => set.some((b, j) => i !== j && Math.abs(a[2] - b[2]) < gap)));
    const longer = Math.random() < 0.5;
    const answer = (longer ? Math.max : Math.min)(...set.map((ev) => ev[2]));
    const prompt = count === 3
      ? (longer ? 'Which takes the longest time?' : 'Which takes the shortest time?')
      : (longer ? 'Which takes longer?' : 'Which is quicker?');
    return {
      prompt, words: true, layout: 'column', answer,
      choices: set.map(([e, text, t]) => opt(t, `<span class="emo-inline">${e}</span> ${text}`, text)),
    };
  };

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const days = (level) => {
    if (isTricky(level)) {
      // Two days away: the day after tomorrow and the day before yesterday.
      const i = rand(0, 6);
      const kind = pick(['after2', 'before2', 'after', 'before']);
      const q = {
        after2: [`Today is ${DAYS[i]}. What day is the day after tomorrow?`, DAYS[(i + 2) % 7]],
        before2: [`Today is ${DAYS[i]}. What day was the day before yesterday?`, DAYS[(i + 5) % 7]],
        after: [`Today is ${DAYS[i]}. What day is tomorrow?`, DAYS[(i + 1) % 7]],
        before: [`Today is ${DAYS[i]}. What day was yesterday?`, DAYS[(i + 6) % 7]],
      }[kind];
      // The wrong answers are the days next to the right one, so you have to think.
      const r = DAYS.indexOf(q[1]);
      const wrong = shuffle([DAYS[(r + 1) % 7], DAYS[(r + 6) % 7], DAYS[i]].filter((d, k, all) => d !== q[1] && all.indexOf(d) === k)).slice(0, 2);
      return { prompt: q[0], words: true, layout: 'column', answer: q[1], choices: wordOpts(q[1], wrong) };
    }
    const kind = pick(isBig(level) ? ['after', 'before', 'tomorrow', 'yesterday', 'week', 'weekend'] : ['weekend', 'after']);
    const i = rand(0, 6);
    const otherDays = (right) => shuffle(DAYS.filter((d) => d !== right)).slice(0, 2);
    if (kind === 'weekend') {
      const right = pick(['Saturday', 'Sunday']);
      return { prompt: 'Which day is on the weekend?', words: true, answer: right, choices: wordOpts(right, shuffle(DAYS.slice(0, 5)).slice(0, 2)) };
    }
    if (kind === 'week') {
      return { prompt: 'How many days are in a week?', answer: 7, choices: [5, 7, 10].map((n) => opt(n, String(n))) };
    }
    const after = DAYS[(i + 1) % 7];
    const before = DAYS[(i + 6) % 7];
    const q = {
      after: [`What day comes after ${DAYS[i]}?`, after],
      before: [`What day comes before ${DAYS[i]}?`, before],
      tomorrow: [`Today is ${DAYS[i]}. What day is tomorrow?`, after],
      yesterday: [`Today is ${DAYS[i]}. What day was yesterday?`, before],
    }[kind];
    return { prompt: q[0], words: true, answer: q[1], choices: wordOpts(q[1], otherDays(q[1])) };
  };

  const oclock = (level) => {
    if (isTricky(level)) {
      // One hour later or earlier.
      const h = rand(1, 12);
      const later = Math.random() < 0.5;
      const answer = later ? (h % 12) + 1 : ((h + 10) % 12) + 1;
      const wrong = shuffle([h, later ? ((h + 10) % 12) + 1 : (h % 12) + 1, ((answer + 1) % 12) + 1].filter((x, k, all) => x !== answer && all.indexOf(x) === k)).slice(0, 2);
      return {
        prompt: later ? 'What time will it be in 1 hour?' : 'What time was it 1 hour ago?',
        say: later ? `It is ${h} o'clock. What time will it be in one hour?` : `It is ${h} o'clock. What time was it one hour ago?`,
        show: Draw.clock(h), words: true, answer, choices: shuffle([answer, ...wrong]).map((x) => opt(x, `${x} o'clock`)),
      };
    }
    const hours = distinct(3, 1, 12);
    const h = hours[0];
    const kind = pick(isBig(level) ? ['read', 'find', 'digital', 'toClock'] : ['read', 'find']);
    if (kind === 'read') {
      return { prompt: 'What time is it?', show: Draw.clock(h), words: true, answer: h,
        choices: shuffle(hours).map((x) => opt(x, `${x} o'clock`)) };
    }
    if (kind === 'find') {
      return { prompt: `Find ${h} o'clock!`, answer: h, choices: shuffle(hours).map((x) => opt(x, Draw.clock(x), `clock`)) };
    }
    if (kind === 'digital') {
      return { prompt: 'Which clock says the same time?', show: Draw.clock(h), answer: h,
        choices: shuffle(hours).map((x) => opt(x, Draw.digital(x), `${x} o'clock`)) };
    }
    return { prompt: 'Which clock shows this time?', show: `<div class="digital-show">${Draw.digital(h)}</div>`, answer: h,
      choices: shuffle(hours).map((x) => opt(x, Draw.clock(x), 'clock')) };
  };

  // =====================================================================
  // Graphs & Guessing  (Data)
  // =====================================================================

  const GRAPHS = [
    ['Favourite fruit', [['🍎', 'apples'], ['🍌', 'bananas'], ['🍇', 'grapes'], ['🍓', 'strawberries']]],
    ['Favourite pet', [['🐶', 'dogs'], ['🐱', 'cats'], ['🐟', 'fish'], ['🐰', 'rabbits']]],
    ['Favourite sport', [['⚽', 'soccer'], ['🏀', 'basketball'], ['🏏', 'cricket'], ['🎾', 'tennis']]],
    ['Favourite treat', [['🍦', 'ice cream'], ['🍪', 'cookies'], ['🧁', 'cupcakes'], ['🍩', 'donuts']]],
  ];

  const pictureGraphs = (level) => {
    if (isTricky(level)) {
      // Four rows, and questions that need two rows.
      const [title, all] = pick(GRAPHS);
      const cats = shuffle(all);
      const counts = distinct(4, 1, 8);
      const show = Draw.graph(title, cats.map(([e], i) => [e, counts[i]]));
      const [i, j] = distinct(2, 0, 3);
      const kind = pick(['both', 'more', 'fewer']);
      if (kind === 'both') {
        const t = counts[i] + counts[j];
        return { prompt: `How many chose ${cats[i][0]} or ${cats[j][0]}?`, say: `How many children chose ${cats[i][1]} or ${cats[j][1]} altogether?`,
          show, answer: t, choices: numOpts(t, 2, 16, 4) };
      }
      const [hi, lo] = counts[i] > counts[j] ? [i, j] : [j, i];
      const d = counts[hi] - counts[lo];
      if (kind === 'more') {
        return { prompt: `How many more chose ${cats[hi][0]} than ${cats[lo][0]}?`, say: `How many more children chose ${cats[hi][1]} than ${cats[lo][1]}?`,
          show, answer: d, choices: numOpts(d, 1, 8, 4) };
      }
      return { prompt: `How many fewer chose ${cats[lo][0]} than ${cats[hi][0]}?`, say: `How many fewer children chose ${cats[lo][1]} than ${cats[hi][1]}?`,
        show, answer: d, choices: numOpts(d, 1, 8, 4) };
    }
    const [title, all] = pick(GRAPHS);
    const cats = shuffle(all).slice(0, 3);
    const counts = distinct(3, 1, isBig(level) ? 7 : 5);
    const rows = cats.map(([e], i) => [e, counts[i]]);
    const show = Draw.graph(title, rows);
    const kind = pick(isBig(level) ? ['most', 'fewest', 'count', 'more'] : ['most', 'fewest']);
    if (kind === 'most' || kind === 'fewest') {
      const target = (kind === 'most' ? Math.max : Math.min)(...counts);
      return {
        prompt: kind === 'most' ? 'Which one did most children choose?' : 'Which one did the fewest children choose?',
        show, answer: target, choices: cats.map(([e, name], i) => opt(counts[i], e, name)),
      };
    }
    if (kind === 'count') {
      const i = rand(0, 2);
      return { prompt: `How many chose ${cats[i][0]}?`, say: `How many children chose ${cats[i][1]}?`, show, answer: counts[i], choices: numOpts(counts[i], 1, 8) };
    }
    const order = [0, 1, 2].sort((a, b) => counts[b] - counts[a]);
    const [hi, lo] = [order[0], order[2]];
    return {
      prompt: `How many more chose ${cats[hi][0]} than ${cats[lo][0]}?`,
      say: `How many more children chose ${cats[hi][1]} than ${cats[lo][1]}?`,
      show, answer: counts[hi] - counts[lo], choices: numOpts(counts[hi] - counts[lo], 1, 7),
    };
  };

  const luckyDip = (level) => {
    const colours = shuffle(['red', 'blue', 'yellow', 'green', 'purple', 'orange']);
    if (isTricky(level)) {
      // Three colours in the bag.
      const [a, b, c, out] = colours;
      const kind = pick(['likely', 'least', 'cannot']);
      if (kind === 'cannot') {
        const counts = { [a]: rand(2, 4), [b]: rand(2, 4), [c]: rand(1, 3) };
        return { prompt: 'Which colour can you NOT pull out?', say: 'Which colour can you NOT pull out of the bag?', show: Draw.bag(counts), answer: out,
          choices: shuffle([out, a, b]).map((x) => opt(x, Draw.marble(x), x)) };
      }
      const counts = { [a]: rand(6, 8), [b]: rand(3, 4), [c]: 1 };
      const most = kind === 'likely';
      return {
        prompt: most ? 'Which colour will you most likely pull out?' : 'Which colour are you least likely to pull out?',
        say: most ? 'If you reach in without looking, which colour will you most likely pull out?' : 'If you reach in without looking, which colour are you least likely to pull out?',
        show: Draw.bag(counts), answer: most ? a : c, choices: shuffle([a, b, c]).map((x) => opt(x, Draw.marble(x), x)),
      };
    }
    const kind = pick(isBig(level) ? ['could', 'likely', 'yesno'] : ['could']);
    if (kind === 'likely') {
      const [a, b] = colours;
      const counts = { [a]: rand(6, 8), [b]: rand(1, 2) };
      return {
        prompt: 'Which colour will you most likely pull out?', say: 'If you reach in without looking, which colour will you most likely pull out?',
        show: Draw.bag(counts), answer: a, choices: shuffle([a, b]).map((c) => opt(c, Draw.marble(c), c)),
      };
    }
    const inBag = colours.slice(0, isBig(level) ? 2 : rand(1, 2));
    const counts = Object.fromEntries(inBag.map((c) => [c, rand(2, 4)]));
    if (kind === 'yesno') {
      const ask = Math.random() < 0.5 ? pick(inBag) : colours[3];
      return {
        prompt: `Could you pull out a ${ask} one?`, show: Draw.bag(counts), words: true,
        answer: inBag.includes(ask) ? 'yes' : 'no', choices: [opt('yes', 'yes'), opt('no', 'no')],
      };
    }
    const right = pick(inBag);
    return {
      prompt: 'Which colour could you pull out?', say: 'Which colour could you pull out of the bag?',
      show: Draw.bag(counts), answer: right,
      choices: shuffle([right, ...colours.slice(3, 5)]).map((c) => opt(c, Draw.marble(c), c)),
    };
  };

  // =====================================================================
  // Letters & Sounds (the first reading game)
  // =====================================================================

  const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const WORDS = [
    ['🍎', 'apple'], ['🐝', 'bee'], ['🍌', 'banana'], ['🐱', 'cat'], ['🐶', 'dog'], ['🦆', 'duck'],
    ['🥚', 'egg'], ['🐟', 'fish'], ['🐸', 'frog'], ['🍇', 'grapes'], ['🎩', 'hat'], ['🧃', 'juice'],
    ['🪁', 'kite'], ['🦁', 'lion'], ['🌙', 'moon'], ['🐵', 'monkey'], ['👃', 'nose'], ['🐙', 'octopus'],
    ['🐷', 'pig'], ['🐰', 'rabbit'], ['☀️', 'sun'], ['🐯', 'tiger'], ['☂️', 'umbrella'], ['🚐', 'van'],
    ['🍉', 'watermelon'], ['🦓', 'zebra'],
  ];
  const SOUNDS_LIKE = { c: ['k', 's'], k: ['c'], s: ['c'] };

  // Words whose last sound is one clear letter.
  const END_WORDS = [['🐱', 'cat'], ['🐶', 'dog'], ['🐸', 'frog'], ['🎩', 'hat'], ['🦁', 'lion'], ['🌙', 'moon'], ['🐷', 'pig'], ['☀️', 'sun'], ['🚐', 'van'], ['🚌', 'bus'], ['🛏️', 'bed'], ['🐛', 'bug']];
  const letters = (level) => {
    if (isTricky(level)) {
      // The last sound, or the first sound with four letters to choose from.
      if (Math.random() < 0.5) {
        const [emoji, word] = pick(END_WORDS);
        const last = word[word.length - 1];
        return {
          prompt: `What does ${word} end with?`, say: `What sound does ${word} end with?`,
          show: `<div class="word">${emoji}<span>${word.slice(0, -1)}_</span></div>`, answer: last,
          choices: withDistractors(last, ALPHABET.filter((l) => !(SOUNDS_LIKE[last] || []).includes(l)), 4).map((l) => opt(l, l)),
        };
      }
      const [emoji, word] = pick(WORDS);
      const first = word[0];
      return {
        prompt: `What does ${word} start with?`,
        show: `<div class="word">${emoji}<span>_${word.slice(1)}</span></div>`, answer: first,
        choices: withDistractors(first, ALPHABET.filter((l) => !(SOUNDS_LIKE[first] || []).includes(l)), 4).map((l) => opt(l, l)),
      };
    }
    if (!isBig(level)) {
      const letter = pick(ALPHABET).toUpperCase();
      return {
        prompt: 'Find the same letter!', say: `Find the letter ${letter}.`, show: letter, answer: letter,
        choices: withDistractors(letter, ALPHABET.map((l) => l.toUpperCase()), 3).map((l) => opt(l, l)),
      };
    }
    const [emoji, word] = pick(WORDS);
    const first = word[0];
    const avoid = SOUNDS_LIKE[first] || [];
    return {
      prompt: `What does ${word} start with?`,
      show: `<div class="word">${emoji}<span>_${word.slice(1)}</span></div>`, answer: first,
      choices: withDistractors(first, ALPHABET.filter((l) => !avoid.includes(l)), 3).map((l) => opt(l, l)),
    };
  };

  // =====================================================================
  // The list the pages are built from
  // =====================================================================

  const SKILLS = {
    'count-match':     { title: 'Count & Match',      emoji: '🍎', make: countMatch, levels: ['little', 'big', 'tricky'],     goal: 'Connect counting and numerals to quantities' },
    'quick-look':      { title: 'Quick Look',         emoji: '👀', make: quickLook, levels: ['little', 'big', 'tricky'],      goal: 'Instantly name the number of objects within small collections' },
    'counting-on':     { title: 'What Comes Next?',   emoji: '🔢', make: countingOn, levels: ['little', 'big', 'tricky'],     goal: 'Use the counting sequence of ones flexibly' },
    'number-pictures': { title: 'Dice & Fingers',     emoji: '🎲', make: numberPictures, levels: ['little', 'big', 'tricky'], goal: 'Recognise number patterns' },
    'hiding':          { title: 'Hide & Seek',        emoji: '📦', make: hiding, levels: ['little', 'big', 'tricky'],         goal: 'Identify part-whole relationships in numbers up to 10' },
    'more-or-less':    { title: 'More or Less',       emoji: '⚖️', make: moreOrLess, levels: ['little', 'big', 'tricky'],     goal: 'Model additive relations and compare quantities' },
    'patterns':        { title: 'Pattern Train',      emoji: '🚂', make: patterns, levels: ['little', 'big', 'tricky'],       goal: 'Copy, continue and create patterns' },
    'fair-share':      { title: 'Fair Shares',        emoji: '🍪', make: fairShare, levels: ['little', 'big', 'tricky'],      goal: 'Investigate and form equal groups by sharing' },
    'equal-groups':    { title: 'Equal Groups',       emoji: '🧺', make: equalGroups, levels: ['little', 'big', 'tricky'],    goal: 'Record grouping and sharing' },
    'longer':          { title: 'Long & Short',       emoji: '✏️', make: longer, levels: ['little', 'big', 'tricky'],         goal: 'Use direct and indirect comparisons to decide which is longer' },
    'halfway':         { title: 'Halfway',            emoji: '🐞', make: halfway, levels: ['little', 'big', 'tricky'],        goal: 'Create half a length' },
    'where':           { title: 'Where Is It?',       emoji: '📍', make: where, levels: ['little', 'big', 'tricky'],          goal: 'Describe position and movement of oneself' },
    'name-shape':      { title: 'Name the Shape',     emoji: '🔺', make: nameShape, levels: ['little', 'big', 'tricky'],      goal: 'Sort, describe and name familiar shapes' },
    'shape-spotting':  { title: 'Shape Spotting',     emoji: '🔍', make: shapeSpotting, levels: ['little', 'big', 'tricky'],  goal: 'Represent shapes' },
    'bigger-space':    { title: 'Big Space, Small Space', emoji: '🟩', make: biggerSpace, levels: ['little', 'big', 'tricky'], goal: 'Identify and compare area' },
    'solids':          { title: 'Solid Shapes',       emoji: '⚽', make: solids, levels: ['little', 'big', 'tricky'],         goal: 'Explore familiar three-dimensional objects' },
    'build-it':        { title: 'Block Builder',      emoji: '🧱', make: buildIt, levels: ['little', 'big', 'tricky'],        goal: 'Compare volume by building' },
    'fill-it':         { title: 'Fill It Up',         emoji: '🪣', make: fillIt, levels: ['little', 'big', 'tricky'],         goal: 'Compare internal volume by filling and packing' },
    'heavy-light':     { title: 'Heavy or Light',     emoji: '🐘', make: heavyLight, levels: ['little', 'big', 'tricky'],     goal: 'Identify and compare mass using weight' },
    'takes-longer':    { title: 'Quick or Slow',      emoji: '⏳', make: takesLonger, levels: ['little', 'big', 'tricky'],    goal: 'Compare and order the duration of events using the language of time' },
    'days':            { title: 'Days of the Week',   emoji: '📅', make: days, levels: ['little', 'big', 'tricky'],           goal: 'Connect days of the week to familiar events and actions' },
    'oclock':          { title: "O'Clock",            emoji: '🕒', make: oclock, levels: ['little', 'big', 'tricky'],         goal: 'Tell time on the hour on analog and digital clocks' },
    'picture-graphs':  { title: 'Picture Graphs',     emoji: '📊', make: pictureGraphs, levels: ['little', 'big', 'tricky'],  goal: 'Organise objects into simple data displays and interpret the displays' },
    'lucky-dip':       { title: 'Lucky Dip',          emoji: '🎒', make: luckyDip, levels: ['little', 'big', 'tricky'],       goal: 'Respond to questions, collect information and discuss possible outcomes of activities' },
    'letters':         { title: 'Letters & Sounds',   emoji: '🔤', make: letters, levels: ['little', 'big', 'tricky'],        goal: 'Phonic knowledge' },
    // Read-aloud levels: played on read.html (they listen to the child reading).
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((n) => [`read-${n}`, {
      title: typeof READINGS !== 'undefined' ? READINGS[n].title : `Read Aloud ${n}`, emoji: typeof READINGS !== 'undefined' ? READINGS[n].emoji : '📖', page: 'read.html', level: n,
      goal: `Reading fluency and accuracy · ${typeof READINGS !== 'undefined' ? READINGS[n].focus : ''}`,
    }])),
  };

  const STRANDS = [
    { title: 'Numbers', emoji: '🔢', colour: '#ffe8cc', areas: [
      { id: 'how-many', title: 'How Many?', emoji: '🍎', syllabus: 'Representing whole numbers', colour: '#ffd6a5',
        skills: ['count-match', 'quick-look', 'counting-on', 'number-pictures'] },
      { id: 'put-together', title: 'Put Together & Take Apart', emoji: '➕', syllabus: 'Combining and separating quantities', colour: '#ffc8dd',
        skills: ['hiding', 'more-or-less'] },
      { id: 'patterns-sharing', title: 'Patterns & Sharing', emoji: '🔁', syllabus: 'Forming groups', colour: '#e0c3fc',
        skills: ['patterns', 'fair-share', 'equal-groups'] },
    ] },
    { title: 'Measuring & Shapes', emoji: '📏', colour: '#dff3ff', areas: [
      { id: 'long-short', title: 'Long, Short & Where', emoji: '📏', syllabus: 'Geometric measure', colour: '#bde0fe',
        skills: ['longer', 'halfway', 'where'] },
      { id: 'flat-shapes', title: 'Flat Shapes', emoji: '🔺', syllabus: 'Two-dimensional spatial structure', colour: '#caffbf',
        skills: ['name-shape', 'shape-spotting', 'bigger-space'] },
      { id: 'solid-shapes', title: 'Solid Shapes', emoji: '📦', syllabus: 'Three-dimensional spatial structure', colour: '#fdffb6',
        skills: ['solids', 'build-it', 'fill-it'] },
      { id: 'heavy-time', title: 'Heavy, Light & Time', emoji: '⏰', syllabus: 'Non-spatial measure', colour: '#ffd6e0',
        skills: ['heavy-light', 'takes-longer', 'days', 'oclock'] },
    ] },
    { title: 'Graphs & Chance', emoji: '📊', colour: '#e8f7e4', areas: [
      { id: 'graphs-guessing', title: 'Graphs & Guessing', emoji: '📊', syllabus: 'Data', colour: '#b9fbc0',
        skills: ['picture-graphs', 'lucky-dip'] },
    ] },
    { title: 'Reading', emoji: '📖', colour: '#f3e8ff', areas: [
      { id: 'letters-sounds', title: 'Letters & Reading', emoji: '🔤', syllabus: 'Phonic knowledge · Reading fluency', colour: '#e4c1f9',
        skills: ['letters', 'rhyme', 'read-0', 'read-1', 'read-2', 'read-3'],
        s1: ['read-4', 'read-5', 'read-6', 'read-7', 'rhyme-s1', 'beats-s1', 'badge-s1', 'builder-s1'] },
      { id: 'story-library', title: 'Story Library', emoji: '📚', syllabus: 'Reading comprehension · Print conventions · Spelling · Punctuation', colour: '#ffcfd2',
        skills: ['picture-match', 'big-little', 'build-word', 'story-time', 'story-order', 'fix-sentence', 'noun-verb', 'describe'],
        s1: ['story-time-s1', 'story-order-s1', 'build-word-s1', 'fix-sentence-s1', 'detective-s1', 'same-s1', 'better-s1'] },
    ] },
  ];

  const areas = STRANDS.flatMap((s) => s.areas);
  const area = (id) => areas.find((a) => a.id === id);
  const areaOf = (skillId) => areas.find((a) => a.skills.includes(skillId) || (a.s1 || []).includes(skillId));

  return { SKILLS, STRANDS, area, areaOf };
})();
