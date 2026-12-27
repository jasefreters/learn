// Stage 1 (Years 1–2) challenges, added to the same kid-friendly groups as ES1.
// They're harder, so they mostly ignore the Little/Big level, except where an easier
// version makes sense.

(() => {
  const { rand, pick, shuffle, withDistractors, numbersNear } = Learn;
  const C = Draw.COLOURS;
  const COLOUR_NAMES = Object.keys(C);
  const INK = '#2d2a4a';

  // True while a Tricky question is being made: four answers to choose from, and harder numbers or pictures.
  let T = false;
  const choicesCount = () => (T ? 4 : 3);
  const opt = (key, html, label = String(key)) => ({ key, html, label });
  const numOpts = (n, min, max, count = choicesCount()) => numbersNear(n, min, max, count).map((x) => opt(x, String(x)));
  const wordOpts = (correct, others) => shuffle([correct, ...others]).map((w) => opt(w, w));
  const distinct = (count, min, max) => shuffle([...Array(max - min + 1)].map((_, i) => min + i)).slice(0, count);
  const pictureOpt = (key, emoji, caption) => opt(key, `<span class="emo">${emoji}</span><small class="cap">${caption}</small>`, caption);
  const svg = (w, h, body, cls = 'pic') => `<svg viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true">${body}</svg>`;

  // ---------- Pictures only these activities use ----------

  const UNIT = 22;
  // A ribbon n units long with the measuring units underneath.
  const measured = (n, colour, unit) => {
    let units = '';
    for (let i = 0; i < n; i++) {
      const x = 4 + i * UNIT;
      units += unit === 'clip'
        ? `<rect x="${x + 2}" y="38" width="${UNIT - 4}" height="11" rx="5.5" fill="none" stroke="#7a8799" stroke-width="3"/>`
        : `<rect x="${x}" y="34" width="${UNIT}" height="${UNIT - 4}" fill="#fb8500" stroke="${INK}" stroke-width="2"/>`;
    }
    return svg(8 + 10 * UNIT, 58, `<rect x="4" y="6" width="${n * UNIT}" height="20" rx="9" fill="${colour}" stroke="${INK}" stroke-width="2"/>${units}`, 'pic measure');
  };
  // Just a ribbon n units long (all drawn on the same scale so they can be compared).
  const ribbon = (n, colour) => svg(8 + 10 * UNIT, 30, `<rect x="4" y="5" width="${n * UNIT}" height="20" rx="9" fill="${colour}" stroke="${INK}" stroke-width="2"/>`, 'pic measure');
  const unitRow = (n) => svg(8 + 10 * UNIT, 26, [...Array(n)].map((_, i) =>
    `<rect x="${4 + i * UNIT}" y="4" width="${UNIT}" height="${UNIT - 4}" fill="#fb8500" stroke="${INK}" stroke-width="2"/>`).join(''), 'pic measure');

  // A ruler in centimetres with an object from 0 to cm.
  const ruler = (cm, colour, from = 0) => {
    const step = 20;
    let ticks = '';
    for (let i = 0; i <= 12; i++) {
      const x = 10 + i * step;
      ticks += `<line x1="${x}" y1="40" x2="${x}" y2="52" stroke="${INK}" stroke-width="2"/><text x="${x}" y="68" font-size="12" text-anchor="middle" fill="${INK}">${i}</text>`;
    }
    return svg(270, 76,
      `<rect x="${10 + from * step}" y="8" width="${cm * step}" height="22" rx="6" fill="${colour}" stroke="${INK}" stroke-width="2"/>
       <rect x="2" y="38" width="266" height="36" rx="4" fill="#ffe8a3" stroke="${INK}" stroke-width="2"/>${ticks}`, 'pic measure');
  };

  // A stick split into `parts` equal pieces with `shaded` of them coloured in.
  const pieces = (parts, shaded, colour = C.blue) => {
    const w = 210 / parts;
    let body = '';
    for (let i = 0; i < parts; i++) {
      body += `<rect x="${4 + i * w}" y="4" width="${w}" height="26" fill="${i < shaded ? colour : '#fff'}" stroke="${INK}" stroke-width="2"/>`;
    }
    return svg(218, 34, body, 'pic measure');
  };

  const SHAPES = {
    circle: '<circle cx="50" cy="50" r="40"/>',
    square: '<rect x="14" y="14" width="72" height="72"/>',
    rectangle: '<rect x="6" y="26" width="88" height="48"/>',
    triangle: '<polygon points="50,10 92,88 8,88"/>',
    pentagon: '<polygon points="50,6 94,38 77,92 23,92 6,38"/>',
    hexagon: '<polygon points="50,6 90,28 90,72 50,94 10,72 10,28"/>',
    octagon: '<polygon points="33,6 67,6 94,33 94,67 67,94 33,94 6,67 6,33"/>',
    diamond: '<polygon points="50,6 86,50 50,94 14,50"/>',
    oval: '<ellipse cx="50" cy="50" rx="44" ry="28"/>',
    semicircle: '<path d="M8 70 A42 42 0 0 1 92 70 Z"/>',
    rightTriangle: '<polygon points="12,88 88,88 12,12"/>',
    halfSquare: '<rect x="30" y="10" width="40" height="80"/>',
    arrow: '<polygon points="50,6 84,44 62,44 62,94 38,94 38,44 16,44"/>',
    boot: '<polygon points="22,8 48,8 48,64 86,64 86,92 22,92"/>',
  };
  const shape = (name, colour, { rotate = 0, flip = false, scale = 1 } = {}) => svg(100, 100,
    `<g transform="translate(50 50) rotate(${rotate}) scale(${flip ? -scale : scale} ${scale}) translate(-50 -50)"
       fill="${colour}" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${SHAPES[name]}</g>`);

  // Simple drawings of solid shapes.
  const SOLID_ART = {
    cube: (c) => `<polygon points="18,40 60,40 60,86 18,86" fill="${c}"/><polygon points="18,40 38,20 80,20 60,40" fill="${c}"/><polygon points="18,40 38,20 80,20 60,40" fill="#fff" opacity=".4"/><polygon points="60,40 80,20 80,66 60,86" fill="${c}"/><polygon points="60,40 80,20 80,66 60,86" fill="#000" opacity=".18"/>`,
    prism: (c) => `<polygon points="6,48 70,48 70,86 6,86" fill="${c}"/><polygon points="6,48 26,30 92,30 70,48" fill="${c}"/><polygon points="6,48 26,30 92,30 70,48" fill="#fff" opacity=".4"/><polygon points="70,48 92,30 92,68 70,86" fill="${c}"/><polygon points="70,48 92,30 92,68 70,86" fill="#000" opacity=".18"/>`,
    cylinder: (c) => `<rect x="24" y="24" width="52" height="58" fill="${c}"/><ellipse cx="50" cy="82" rx="26" ry="9" fill="${c}"/><ellipse cx="50" cy="24" rx="26" ry="9" fill="${c}"/><ellipse cx="50" cy="24" rx="26" ry="9" fill="#fff" opacity=".4"/>`,
    cone: (c) => `<ellipse cx="50" cy="80" rx="30" ry="10" fill="${c}"/><polygon points="50,8 80,80 20,80" fill="${c}"/><ellipse cx="50" cy="80" rx="30" ry="10" fill="#000" opacity=".12"/>`,
    sphere: (c) => `<circle cx="50" cy="50" r="38" fill="${c}"/><circle cx="36" cy="36" r="11" fill="#fff" opacity=".45"/>`,
    pyramid: (c) => `<polygon points="50,10 12,74 56,88" fill="${c}"/><polygon points="50,10 56,88 90,70" fill="${c}"/><polygon points="50,10 56,88 90,70" fill="#000" opacity=".2"/>`,
  };
  const solid = (name, colour) => svg(100, 100, `<g stroke="${INK}" stroke-width="2.5" stroke-linejoin="round">${SOLID_ART[name](colour)}</g>`);

  // A rectangle of r rows and c columns of squares.
  const grid = (r, c, colour) => {
    let body = '';
    const size = Math.max(100, 12 + Math.max(r, c) * 16);
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
      body += `<rect x="${6 + j * 16}" y="${6 + i * 16}" width="16" height="16" fill="${colour}" stroke="${INK}" stroke-width="1.5"/>`;
    }
    return svg(size, size, body);
  };
  // A box seen from the top, with the first row and column packed with cubes.
  const box = (r, c) => {
    let body = `<rect x="4" y="4" width="${c * 18 + 8}" height="${r * 18 + 8}" rx="4" fill="#e9c891" stroke="${INK}" stroke-width="3"/>`;
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
      const packed = i === 0 || j === 0;
      body += `<rect x="${8 + j * 18}" y="${8 + i * 18}" width="18" height="18" fill="${packed ? C.orange : 'none'}" stroke="${INK}" stroke-width="${packed ? 1.5 : 0.6}" ${packed ? '' : 'stroke-dasharray="2 2"'}/>`;
    }
    return svg(c * 18 + 12, r * 18 + 12, body, 'pic boxpic');
  };
  // Balance with a thing on the left and n cubes on the right, level.
  const balance = (thing, n) => {
    const cubes = [...Array(n)].map((_, i) =>
      `<rect x="${146 + (i % 3) * 14 - 21}" y="${26 - Math.floor(i / 3) * 14}" width="13" height="13" fill="${C.orange}" stroke="${INK}" stroke-width="1.5"/>`).join('');
    return svg(200, 120,
      `<polygon points="100,46 84,112 116,112" fill="#c9a26b" stroke="${INK}" stroke-width="3"/>
       <line x1="30" y1="46" x2="170" y2="46" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
       <path d="M24 46 Q54 66 84 46 Z" fill="#9aa7b8" stroke="${INK}" stroke-width="2"/>
       <path d="M116 46 Q146 66 176 46 Z" fill="#9aa7b8" stroke="${INK}" stroke-width="2"/>
       <text x="54" y="42" font-size="30" text-anchor="middle">${thing}</text>${cubes}`, 'pic scale');
  };

  // =====================================================================
  // Long, Short & Where — Stage 1
  // =====================================================================

  const RIBBON_COLOURS = [C.red, C.blue, C.green, C.purple, C.pink];

  const measureUnits = () => {
    const n = T ? rand(6, 10) : rand(2, 10);
    const unit = pick(['block', 'clip']);
    const name = unit === 'clip' ? 'paper clips' : 'blocks';
    if (Math.random() < 0.6) {
      return { prompt: `How many ${name} long is the ribbon?`, show: measured(n, pick(RIBBON_COLOURS), unit), answer: n, choices: numOpts(n, 1, 10) };
    }
    const base = rand(3, 8);
    const lens = T ? shuffle([base, base + 1, base + 2]) : distinct(3, 2, 10);
    const target = lens[0];
    return {
      prompt: `Which ribbon is ${target} blocks long?`, show: `<div class="ref">${unitRow(target)}</div>`, layout: 'column', answer: target,
      choices: shuffle(lens).map((l, i) => opt(l, ribbon(l, RIBBON_COLOURS[i]), `ribbon ${i + 1}`)),
    };
  };

  const orderLengths = () => {
    const names = shuffle([['🐍', 'snake'], ['🐛', 'caterpillar'], ['🪱', 'worm'], ['🦎', 'lizard']]).slice(0, 3);
    const start = rand(2, 7);
    const lens = T ? shuffle([start, start + 1, start + 3]) : distinct(3, 2, 10);
    const kind = pick(T ? ['longest', 'shortest', 'difference', 'difference'] : ['longest', 'shortest', 'difference']);
    const table = `<div class="compare-rows">${names.map(([e], i) => `<div>${e} = ${lens[i]} 🟧</div>`).join('')}</div>`;
    const say = names.map(([, nm], i) => `The ${nm} is ${lens[i]} blocks long.`).join(' ');
    if (kind === 'difference') {
      const [a, b] = [0, 1].sort((x, y) => lens[y] - lens[x]);
      return {
        prompt: `How many blocks longer is the ${names[a][1]} than the ${names[b][1]}?`, say: `${say} How many blocks longer is the ${names[a][1]} than the ${names[b][1]}?`,
        show: table, answer: lens[a] - lens[b], choices: numOpts(lens[a] - lens[b], 1, 8),
      };
    }
    const target = kind === 'longest' ? Math.max(...lens) : Math.min(...lens);
    return {
      prompt: `Which one is the ${kind}?`, say: `${say} Which one is the ${kind}?`, show: table, answer: target,
      choices: names.map(([e, nm], i) => pictureOpt(lens[i], e, nm)),
    };
  };

  const SMALL = [['✏️', 'a pencil'], ['🥄', 'a spoon'], ['🔑', 'a key'], ['🐜', 'an ant'], ['🖍️', 'a crayon'], ['📱', 'a phone']];
  const BIG = [['🏊', 'a swimming pool'], ['🏠', 'a house'], ['🚌', 'a bus'], ['🛝', 'a playground'], ['🏫', 'a classroom']];

  const rulerSkill = () => {
    if (T && Math.random() < 0.7) {
      const from = rand(1, 4);
      const cm = rand(2, 12 - from);
      return { prompt: 'How many centimetres long?', say: 'It does not start at zero! How many centimetres long is it?', show: ruler(cm, pick(RIBBON_COLOURS), from), answer: cm,
        choices: nums(threeOf(cm, [cm + from, from + cm - 1])) };
    }
    if (Math.random() < 0.6) {
      const cm = rand(2, 12);
      return { prompt: 'How many centimetres long?', show: ruler(cm, pick(RIBBON_COLOURS)), answer: cm, choices: numOpts(cm, 1, 12) };
    }
    const small = Math.random() < 0.5;
    const [e, name] = pick(small ? SMALL : BIG);
    return {
      prompt: `Would you measure ${name} in centimetres or metres?`, show: `<div class="emo-big">${e}</div>`, words: true,
      answer: small ? 'centimetres' : 'metres', choices: [opt('centimetres', 'centimetres'), opt('metres', 'metres')],
    };
  };

  const halvesQuarters = () => {
    const kind = pick(['which', 'which', 'howmany']);
    if (kind === 'howmany') {
      const q = pick([['halves', 2], ['quarters', 4]]);
      return { prompt: `How many ${q[0]} make a whole?`, show: pieces(q[1], q[1]), answer: q[1], choices: numOpts(q[1], 2, 6) };
    }
    if (T && Math.random() < 0.5) {
      const options = shuffle([['three', pieces(4, 3)], ['quarter', pieces(4, 1)], ['twothirds', pieces(3, 2)], ['half', pieces(2, 1)]]);
      return { prompt: 'Which shows three quarters coloured?', layout: 'column', answer: 'three', choices: options.map(([k, html], i) => opt(k, html, `stick ${i + 1}`)) };
    }
    const want = pick(['one half', 'one quarter']);
    const options = shuffle([['half', pieces(2, 1)], ['quarter', pieces(4, 1)], ['third', pieces(3, 1)], ...(T ? [['eighth', pieces(8, 1)]] : [])]);
    return {
      prompt: `Which shows ${want} coloured?`, layout: 'column', answer: want === 'one half' ? 'half' : 'quarter',
      choices: options.map(([k, html], i) => opt(k, html, `stick ${i + 1}`)),
    };
  };

  const eighths = () => {
    const kind = pick(['folds', 'which', 'half', 'quarter']);
    if (kind === 'folds') {
      const folds = rand(1, 3);
      const answer = 2 ** folds;
      const times = ['once', 'twice', 'three times'][folds - 1];
      return {
        prompt: `Fold a ribbon in half ${times}. How many equal pieces?`,
        say: `Fold a ribbon in half, ${times}. How many equal pieces do you get?`,
        show: pieces(answer, 0, C.pink), answer, choices: [2, 4, 6, 8].map((x) => opt(x, String(x))),
      };
    }
    if (kind === 'which') {
      const options = shuffle([[8, pieces(8, 1)], [6, pieces(6, 1)], [4, pieces(4, 1)], ...(T ? [[3, pieces(3, 1)]] : [])]);
      return {
        prompt: 'Which shows one eighth coloured?', layout: 'column', answer: 8,
        choices: options.map(([k, html], i) => opt(k, html, `stick ${i + 1}`)),
      };
    }
    if (kind === 'half') return { prompt: 'How many eighths make one half?', show: pieces(8, 4), answer: 4, choices: numOpts(4, 2, 8) };
    return { prompt: 'How many eighths make one quarter?', show: pieces(8, 2), answer: 2, choices: numOpts(2, 1, 6) };
  };

  const WEATHER = [['☀️', 'sun'], ['☁️', 'cloud'], ['🌈', 'rainbow'], ['⚡', 'lightning'], ['💧', 'raindrop'], ['❄️', 'snowflake'], ['🌙', 'moon'], ['⭐', 'star']];

  const findTheWay = () => {
    const rows = T ? 3 : 2;
    const cells = shuffle(T ? [...WEATHER, ['🌊', 'wave']] : WEATHER).slice(0, rows * 3); // 2 (or 3) rows × 3 columns
    const at = (r, c) => cells[r * 3 + c];
    const r = rand(0, rows - 1);
    const c = rand(0, 2);
    const vertical = r < rows - 1 && (r === 0 || Math.random() < 0.5) ? ['above', at(r + 1, c)] : ['below', at(r - 1, c)];
    const horizontal = c > 0 ? ['right of', at(r, c - 1)] : ['left of', at(r, c + 1)];
    const target = at(r, c);
    const others = shuffle(cells.filter((x) => x !== target)).slice(0, 3);
    return {
      prompt: `What is ${vertical[0]} the ${vertical[1][0]} and ${horizontal[0]} the ${horizontal[1][0]}?`,
      say: `What is ${vertical[0]} the ${vertical[1][1]}, and ${horizontal[0]} the ${horizontal[1][1]}?`,
      show: `<div class="pos-grid">${cells.map(([e]) => `<span>${e}</span>`).join('')}</div>`,
      answer: target[1], choices: shuffle([target, ...others]).map(([e, name]) => opt(name, e, name)),
    };
  };

  // =====================================================================
  // Flat Shapes — Stage 1
  // =====================================================================

  const SIDES = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6, octagon: 8 };

  const shapeSorter = () => {
    const colours = shuffle(COLOUR_NAMES);
    const kind = pick(['name', 'sides', 'corners', 'howmany']);
    const names = Object.keys(SIDES);
    if (kind === 'name') {
      const target = pick(['pentagon', 'hexagon', 'octagon', 'triangle', 'rectangle']);
      return {
        prompt: `Tap the ${target}!`, answer: target,
        choices: withDistractors(target, names, 4).map((s, i) => opt(s, shape(s, C[colours[i]], { rotate: T ? rand(10, 80) : 0 }), s)),
      };
    }
    if (kind === 'sides') {
      const target = pick(['pentagon', 'hexagon', 'octagon', 'triangle']);
      return {
        prompt: `Which shape has ${SIDES[target]} sides?`, answer: target,
        choices: shuffle(withDistractors(target, names.filter((n) => SIDES[n] !== SIDES[target]), T ? 4 : 3)).map((s, i) => opt(s, shape(s, C[colours[i]], { rotate: T ? rand(10, 80) : 0 }), s)),
      };
    }
    const s = pick(names);
    return {
      prompt: kind === 'corners' ? 'How many corners?' : 'How many sides?', show: shape(s, C[colours[0]], { rotate: T ? rand(20, 70) : pick([0, 0, 15, -20]) }),
      answer: SIDES[s], choices: numOpts(SIDES[s], 3, 8),
    };
  };

  const PUZZLES = [
    { pieces: [['rightTriangle', 0], ['rightTriangle', 180]], makes: 'square', say: 'two triangles' },
    { pieces: [['square', 0], ['square', 0]], makes: 'rectangle', say: 'two squares' },
    { pieces: [['semicircle', 0], ['semicircle', 180]], makes: 'circle', say: 'two half circles' },
    { pieces: [['halfSquare', 0], ['halfSquare', 0]], makes: 'square', say: 'two thin rectangles' },
    { pieces: [['triangle', 0], ['triangle', 180]], makes: 'diamond', say: 'two triangles' },
  ];

  const shapePuzzles = () => {
    const colour = C[pick(COLOUR_NAMES)];
    if (Math.random() < 0.7) {
      const p = pick(PUZZLES);
      const wholes = ['square', 'rectangle', 'circle', 'diamond'];
      return {
        prompt: 'Put them together. What shape do they make?', say: `Put ${p.say} together. What shape do they make?`,
        show: `<div class="pieces">${p.pieces.map(([s, r]) => shape(s, colour, { rotate: r })).join('<span class="plus">+</span>')}</div>`,
        answer: p.makes, choices: withDistractors(p.makes, wholes, choicesCount()).map((s) => opt(s, shape(s, colour), s)),
      };
    }
    const cut = pick([['square', 'triangles', 'rightTriangle'], ['circle', 'half circles', 'semicircle'], ['rectangle', 'squares', 'square']]);
    const options = shuffle(['rightTriangle', 'semicircle', 'square']);
    return {
      prompt: `Cut the ${cut[0]} in half. What shapes do you get?`, show: shape(cut[0], colour),
      answer: cut[2], choices: options.map((s) => opt(s, shape(s, colour, { scale: 0.7 }), s)),
    };
  };

  const TURNS = { 90: 'a quarter turn', 180: 'a half turn', 270: 'a three-quarter turn', 360: 'a full turn' };

  const turns = () => {
    const colour = C[pick(COLOUR_NAMES)];
    if (Math.random() < 0.5) {
      const degs = T ? [90, 180, 270, 360] : [90, 180, 360];
      const deg = pick(degs);
      return {
        prompt: 'How far did the arrow turn?', words: true,
        show: `<div class="pieces">${shape('arrow', colour)}<span class="plus">➡️</span>${shape('arrow', colour, { rotate: deg === 360 ? 0 : deg })}</div>`,
        answer: deg, choices: degs.map((d) => opt(d, TURNS[d])),
      };
    }
    const dir = pick(['clockwise', 'anti-clockwise']);
    const start = T ? pick([90, 180, 270]) : 0;
    const want = (start + (dir === 'clockwise' ? 90 : 270)) % 360;
    return {
      prompt: `Turn the arrow a quarter turn ${dir}. Which shows it?`, show: shape('arrow', colour, { rotate: start }),
      answer: want, choices: shuffle([0, 90, 180, 270].filter((d) => T || d !== 0).filter((d) => !T || d !== start)).map((d) => opt(d, shape('arrow', colour, { rotate: d }), 'an arrow')),
    };
  };

  const slideFlip = () => {
    const colour = C[pick(COLOUR_NAMES)];
    const s = pick(['boot', 'rightTriangle']);
    // A turned triangle can look the same as a flipped one, so questions with a turn use the boot.
    if (T && Math.random() < 0.5) {
      const s = 'boot';
      const move = pick(['slide', 'flip', 'turn']);
      const after = move === 'flip' ? { flip: true } : move === 'turn' ? { rotate: 90 } : {};
      return {
        prompt: 'Was it a slide, a flip or a turn?', words: true,
        show: `<div class="pieces">${shape(s, colour)}<span class="plus">➡️</span>${shape(s, colour, after)}</div>`,
        answer: move, choices: [opt('slide', 'slide'), opt('flip', 'flip'), opt('turn', 'turn')],
      };
    }
    if (Math.random() < 0.5) {
      const flipped = Math.random() < 0.5;
      return {
        prompt: 'Was it a slide or a flip?', words: true,
        show: `<div class="pieces">${shape(s, colour)}<span class="plus">➡️</span>${shape(s, colour, { flip: flipped })}</div>`,
        answer: flipped ? 'flip' : 'slide', choices: [opt('slide', 'slide'), opt('flip', 'flip')],
      };
    }
    return {
      prompt: 'Which one shows it flipped?', show: shape('boot', colour),
      answer: 'flip', choices: shuffle([
        opt('flip', shape('boot', colour, { flip: true }), 'a shape'),
        opt('slide', shape('boot', colour), 'a shape'),
        opt('turn', shape('boot', colour, { rotate: 90 }), 'a shape'),
      ]),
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

  const tileIt = () => {
    if (Math.random() < 0.5) {
      const k = T ? rand(9, 14) : rand(4, 12);
      return { prompt: 'How many tiles cover this shape?', show: Draw.squares(blob(k), C[pick(COLOUR_NAMES)]), answer: k, choices: numOpts(k, 3, 14) };
    }
    const b0 = rand(6, 11);
    const sizes = T ? shuffle([b0, b0 + 1, b0 + 2]) : distinct(3, 4, 12);
    const most = Math.random() < 0.5;
    return {
      prompt: most ? 'Which covers the most tiles?' : 'Which covers the fewest tiles?', answer: (most ? Math.max : Math.min)(...sizes),
      choices: sizes.map((k) => opt(k, Draw.squares(blob(k), C[pick(COLOUR_NAMES)]), `${k} tiles`)),
    };
  };

  const rowsColumns = () => {
    const kind = pick(['count', 'count', 'rows', 'bigger']);
    const r = T ? rand(3, 6) : rand(2, 5);
    const c = T ? rand(3, 6) : rand(2, 5);
    if (kind === 'count') return { prompt: 'How many squares?', say: `${r} rows of ${c}. How many squares?`, show: grid(r, c, C[pick(COLOUR_NAMES)]), answer: r * c, choices: numOpts(r * c, 4, 36) };
    if (kind === 'rows') return { prompt: 'How many rows?', show: grid(r, c, C[pick(COLOUR_NAMES)]), answer: r, choices: numOpts(r, 1, 6) };
    const shapes = [];
    while (shapes.length < 3) {
      const g = [rand(2, 5), rand(2, 5)];
      if (!shapes.some(([a, b]) => a * b === g[0] * g[1])) shapes.push(g);
      // Tricky: areas that are close, so you have to count.
      if (T && shapes.length === 3 && Math.max(...shapes.map(([a, b]) => a * b)) - Math.min(...shapes.map(([a, b]) => a * b)) > 5) shapes.length = 0;
    }
    const biggest = Math.max(...shapes.map(([a, b]) => a * b));
    return {
      prompt: 'Which rectangle has the biggest area?', answer: biggest,
      choices: shapes.map(([a, b]) => opt(a * b, grid(a, b, C[pick(COLOUR_NAMES)]), `${a * b} squares`)),
    };
  };

  // =====================================================================
  // Solid Shapes — Stage 1
  // =====================================================================

  const SOLID_INFO = {
    cube: { faces: 6, corners: 8, flat: 6, rolls: false, point: false, real: ['🎲', '🧊'] },
    prism: { faces: 6, corners: 8, flat: 6, rolls: false, point: false, real: ['📦', '🧱'], name: 'rectangular prism' },
    cylinder: { faces: 3, corners: 0, flat: 2, rolls: true, point: false, real: ['🥫', '🥁', '🔋'] },
    cone: { faces: 2, corners: 1, flat: 1, rolls: true, point: true, real: ['🍦'] },
    sphere: { faces: 1, corners: 0, flat: 0, rolls: true, point: false, real: ['⚽', '🏀', '🌍'] },
    pyramid: { faces: 5, corners: 5, flat: 5, rolls: false, point: true, real: ['🔺'] },
  };
  const nameOf = (s) => SOLID_INFO[s].name || s;
  const solidOpts = (list) => list.map((s) => opt(s, solid(s, C[pick(COLOUR_NAMES)]), nameOf(s)));

  const solidNames = () => {
    const all = Object.keys(SOLID_INFO);
    if (Math.random() < 0.6) {
      const target = pick(all);
      return { prompt: `Tap the ${nameOf(target)}!`, answer: target, choices: solidOpts(withDistractors(target, all, 4)) };
    }
    const target = pick(['cube', 'prism', 'cylinder', 'sphere', 'cone']);
    const thing = pick(SOLID_INFO[target].real);
    return {
      prompt: 'What solid shape is this like?', show: `<div class="emo-big">${thing}</div>`, words: true,
      answer: target, choices: withDistractors(target, all, choicesCount()).map((s) => opt(s, nameOf(s))),
    };
  };

  const solidFeatures = () => {
    const kind = pick(['flat', 'corners', 'nofaces', 'point', 'stackroll']);
    if (kind === 'flat') {
      const s = pick(['cube', 'cylinder', 'cone', 'pyramid', 'prism']);
      return { prompt: 'How many flat faces?', say: `How many flat faces does a ${nameOf(s)} have?`, show: solid(s, C[pick(COLOUR_NAMES)]), answer: SOLID_INFO[s].flat, choices: numOpts(SOLID_INFO[s].flat, 0, 7) };
    }
    if (kind === 'corners') {
      const s = pick(['cube', 'pyramid', 'prism']);
      return { prompt: 'How many corners?', say: `How many corners does a ${nameOf(s)} have?`, show: solid(s, C[pick(COLOUR_NAMES)]), answer: SOLID_INFO[s].corners, choices: numOpts(SOLID_INFO[s].corners, 3, 9) };
    }
    if (kind === 'nofaces') {
      return { prompt: 'Which one has no flat faces?', answer: 'sphere', choices: solidOpts(shuffle(['sphere', ...shuffle(['cube', 'cylinder', 'cone', 'pyramid']).slice(0, choicesCount() - 1)])) };
    }
    if (kind === 'point') {
      const target = pick(['cone', 'pyramid']);
      return { prompt: 'Which one has a point at the top?', answer: target, choices: solidOpts(shuffle([target, ...shuffle(['cube', 'cylinder', 'sphere', 'prism']).slice(0, choicesCount() - 1)])) };
    }
    return { prompt: 'Which one can stack AND roll?', answer: 'cylinder', choices: solidOpts(shuffle(['cylinder', 'sphere', 'cube', ...(T ? ['cone'] : [])])) };
  };

  const cubeBuilder = () => {
    const build = () => [...Array(T ? rand(3, 4) : rand(2, 4))].map(() => rand(1, 4));
    const total = (b) => b.reduce((s, h) => s + h, 0);
    const kind = pick(['count', 'which', 'most']);
    if (kind === 'count') {
      const b = build();
      return { prompt: 'How many cubes?', show: Draw.blocks(b, C[pick(COLOUR_NAMES)]), answer: total(b), choices: numOpts(total(b), 2, 16) };
    }
    const builds = [];
    while (builds.length < 3) {
      const b = build();
      if (!builds.some((x) => total(x) === total(b))) builds.push(b);
      if (T && builds.length === 3 && Math.max(...builds.map(total)) - Math.min(...builds.map(total)) > 3) builds.length = 0;
    }
    if (kind === 'which') {
      const t = total(builds[0]);
      return {
        prompt: `Which one is made with ${t} cubes?`, answer: t,
        choices: shuffle(builds).map((b) => opt(total(b), Draw.blocks(b, C[pick(COLOUR_NAMES)]), `${total(b)} cubes`)),
      };
    }
    return {
      prompt: 'Which one has the biggest volume?', answer: Math.max(...builds.map(total)),
      choices: builds.map((b) => opt(total(b), Draw.blocks(b, C[pick(COLOUR_NAMES)]), `${total(b)} cubes`)),
    };
  };

  const POURERS = [['🫖', 'teapot'], ['🪣', 'bucket'], ['🫙', 'jar'], ['🥣', 'bowl'], ['🏺', 'vase']];

  const fillPour = () => {
    const kind = pick(['count', 'more', 'unit']);
    if (kind === 'count') {
      const [e, name] = pick(POURERS);
      const n = T ? rand(7, 12) : rand(2, 9);
      return {
        prompt: `How many cups fill the ${name}?`, show: `<div class="compare-rows"><div>${e} = ${'☕'.repeat(n)}</div></div>`,
        answer: n, choices: numOpts(n, 1, 13),
      };
    }
    if (kind === 'more') {
      const [[e1, n1], [e2, n2], [e3, n3]] = shuffle(POURERS).slice(0, 3);
      const c0 = rand(3, 7);
      const cups = T ? shuffle([c0, c0 + 1, c0 + 2]) : distinct(3, 2, 9);
      const most = Math.random() < 0.5;
      return {
        prompt: most ? 'Which holds the most?' : 'Which holds the least?',
        show: `<div class="compare-rows">${[[e1, cups[0]], [e2, cups[1]], [e3, cups[2]]].map(([e, c]) => `<div>${e} = ${'☕'.repeat(c)}</div>`).join('')}</div>`,
        answer: (most ? Math.max : Math.min)(...cups),
        choices: [[e1, n1], [e2, n2], [e3, n3]].map(([e, name], i) => pictureOpt(cups[i], e, name)),
      };
    }
    const job = pick([['🛁', 'fill a bath', 'bucket'], ['☕', 'fill a mug', 'spoon'], ['🏊', 'fill a pool', 'bucket'], ['🍶', 'fill a small bottle', 'spoon']]);
    return {
      prompt: `What is best to ${job[1]}?`, show: `<div class="emo-big">${job[0]}</div>`, answer: job[2],
      choices: [pictureOpt('spoon', '🥄', 'spoon'), pictureOpt('bucket', '🪣', 'bucket')],
    };
  };

  const packBox = () => {
    const r = rand(2, 4);
    const c = rand(2, 5);
    if (T && Math.random() < 0.5) {
      return { prompt: 'The box holds 2 layers. How many cubes fill the whole box?', say: 'This box holds two layers of cubes. How many cubes fill the whole box?',
        show: box(r, c), answer: r * c * 2, choices: nums(threeOf(r * c * 2, [r * c, r * c + 2, (r + c) * 2])) };
    }
    if (Math.random() < 0.6) {
      return { prompt: 'How many cubes fill one layer of the box?', show: box(r, c), answer: r * c, choices: numOpts(r * c, 4, 20) };
    }
    return { prompt: 'How many rows of cubes fit in the box?', show: box(r, c), answer: r, choices: numOpts(r, 1, 5) };
  };

  // =====================================================================
  // Heavy, Light & Time — Stage 1
  // =====================================================================

  const THINGS = [['🍎', 'apple'], ['🍌', 'banana'], ['🧸', 'teddy'], ['🍐', 'pear'], ['⚽', 'ball'], ['🥕', 'carrot'], ['🍋', 'lemon']];

  const balanceSkill = () => {
    const kind = pick(T ? ['cubes', 'order', 'order', 'compare'] : ['cubes', 'cubes', 'order', 'compare']);
    if (kind === 'cubes') {
      const [e, name] = pick(THINGS);
      const n = rand(2, 9);
      return {
        prompt: `How many cubes balance the ${name}?`, show: balance(e, n), answer: n, choices: numOpts(n, 1, 10),
      };
    }
    const [a, b, c] = shuffle(THINGS).slice(0, 3);
    if (kind === 'compare') {
      const na = rand(3, 8);
      const nb = T ? na + pick([-1, 1]) : pick([...Array(8)].map((_, i) => i + 2).filter((x) => x !== na));
      return {
        prompt: 'Which is heavier?', say: `The ${a[1]} balances ${na} cubes. The ${b[1]} balances ${nb} cubes. Which is heavier?`,
        show: `<div class="compare-rows"><div>${a[0]} = ${'🟧'.repeat(na)}</div><div>${b[0]} = ${'🟧'.repeat(nb)}</div></div>`,
        answer: na > nb ? a[1] : b[1], choices: [pictureOpt(a[1], a[0], a[1]), pictureOpt(b[1], b[0], b[1])],
      };
    }
    // a is heaviest, then b, then c. Two scales show it.
    const heavy = Math.random() < 0.5;
    return {
      prompt: heavy ? 'Which is the heaviest?' : 'Which is the lightest?',
      say: `The ${a[1]} is heavier than the ${b[1]}. The ${b[1]} is heavier than the ${c[1]}. Which is the ${heavy ? 'heaviest' : 'lightest'}?`,
      show: `<div class="pieces">${Draw.scale(a[0], b[0], 'left')}${Draw.scale(b[0], c[0], 'left')}</div>`,
      answer: heavy ? a[1] : c[1], choices: shuffle([a, b, c]).map(([e, name]) => pictureOpt(name, e, name)),
    };
  };

  const DURATIONS = [
    ['👏', 'clap your hands', '1 second'], ['🤧', 'sneeze', '1 second'], ['🪥', 'brush your teeth', '2 minutes'],
    ['🥪', 'eat a sandwich', '5 minutes'], ['🎬', 'watch a movie', '2 hours'], ['😴', 'sleep at night', '10 hours'],
    ['🌱', 'grow a tree', '10 years'], ['🏕️', 'go on a holiday', '1 week'], ['🍎', 'eat an apple', '3 minutes'],
  ];
  const UNIT_ORDER = ['seconds', 'minutes', 'hours', 'days', 'weeks', 'months', 'years'];

  const timeUnits = () => {
    if (Math.random() < 0.65) {
      const [e, task, right] = pick(DURATIONS);
      const [n, unit] = right.split(' ');
      const units = ['second', 'minute', 'hour', 'day', 'week', 'year'].map((u) => u + (n === '1' ? '' : 's'));
      const base = unit.replace(/s$/, '');
      const others = shuffle(units.filter((u) => u.replace(/s$/, '') !== base)).slice(0, choicesCount() - 1).map((u) => `${n} ${u}`);
      return { prompt: `How long does it take to ${task}?`, show: `<div class="emo-big">${e}</div>`, words: true, answer: right, choices: wordOpts(right, others) };
    }
    const [a, b] = distinct(2, 0, 6).sort((x, y) => x - y);
    const longer = Math.random() < 0.5;
    const ua = `1 ${UNIT_ORDER[a].replace(/s$/, '')}`;
    const ub = `1 ${UNIT_ORDER[b].replace(/s$/, '')}`;
    return { prompt: longer ? 'Which is longer?' : 'Which is shorter?', words: true, answer: longer ? ub : ua, choices: wordOpts(longer ? ub : ua, [longer ? ua : ub]) };
  };

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const months = () => {
    const kind = pick(T ? ['after2', 'before2', 'after', 'before', 'summer'] : ['after', 'before', 'first', 'count', 'summer']);
    const i = rand(0, 11);
    // Tricky: the wrong months are next to the right one.
    const others = (right) => (T
      ? shuffle([MONTHS[(MONTHS.indexOf(right) + 1) % 12], MONTHS[(MONTHS.indexOf(right) + 11) % 12], MONTHS[i]].filter((m, k, all) => m !== right && all.indexOf(m) === k)).slice(0, 3)
      : shuffle(MONTHS.filter((m) => m !== right)).slice(0, 2));
    if (kind === 'after2' || kind === 'before2') {
      const right = MONTHS[(i + (kind === 'after2' ? 2 : 10)) % 12];
      return { prompt: `Which month is 2 months ${kind === 'after2' ? 'after' : 'before'} ${MONTHS[i]}?`, words: true, answer: right, choices: wordOpts(right, others(right)) };
    }
    if (kind === 'count') return { prompt: 'How many months are in a year?', answer: 12, choices: [7, 10, 12].map((n) => opt(n, String(n))) };
    if (kind === 'first') return { prompt: 'Which month is first in the year?', words: true, answer: 'January', choices: wordOpts('January', others('January')) };
    if (kind === 'summer') {
      const right = pick(['December', 'January', 'February']);
      return { prompt: 'Which month is in summer here?', say: 'In Australia, which month is in summer?', show: '<div class="emo-big">🏖️</div>', words: true, answer: right,
        choices: wordOpts(right, shuffle(['May', 'June', 'July', 'August']).slice(0, choicesCount() - 1)) };
    }
    const right = kind === 'after' ? MONTHS[(i + 1) % 12] : MONTHS[(i + 11) % 12];
    return { prompt: `Which month comes ${kind} ${MONTHS[i]}?`, words: true, answer: right, choices: wordOpts(right, others(right)) };
  };

  const timeName = (h, m) => {
    if (m === 0) return `${h} o'clock`;
    if (m === 30) return `half past ${h}`;
    if (m === 15) return `quarter past ${h}`;
    return `quarter to ${(h % 12) + 1}`;
  };
  const clockQuestion = (minutesPool) => {
    const h = rand(1, 12);
    const m = pick(minutesPool);
    const times = [[h, m]];
    while (times.length < choicesCount()) {
      const t = [pick([h, h, (h % 12) + 1, rand(1, 12)]), pick([0, 15, 30, 45].filter((x) => minutesPool.includes(x) || x === 0))];
      if (!times.some(([a, b]) => timeName(a, b) === timeName(...t))) times.push(t);
    }
    const right = timeName(h, m);
    const kind = pick(['read', 'find', 'digital']);
    if (kind === 'read') {
      return { prompt: 'What time is it?', show: Draw.clock(h, m), words: true, answer: right, choices: shuffle(times).map(([a, b]) => opt(timeName(a, b), timeName(a, b))) };
    }
    if (kind === 'find') {
      return { prompt: `Find ${right}!`, answer: right, choices: shuffle(times).map(([a, b]) => opt(timeName(a, b), Draw.clock(a, b), 'a clock')) };
    }
    return { prompt: 'Which clock shows this time?', show: `<div class="digital-show">${Draw.digital(h, m)}</div>`, answer: right,
      choices: shuffle(times).map(([a, b]) => opt(timeName(a, b), Draw.clock(a, b), 'a clock')) };
  };

  // =====================================================================
  // Stage 1 number, data and chance games. Each game mixes the question types used
  // in the matching Stage 1 worksheets (listed on each game in S1 below).
  // =====================================================================

  // The answer plus two different wrong ones: the tricky mistakes first, then near misses.
  const threeOf = (answer, tricky = [], extra = []) => {
    const fill = typeof answer === 'number' ? [answer + 1, answer - 1, answer + 2, answer + 10, answer + 3] : [];
    const out = [answer];
    [...tricky, ...extra, ...fill].forEach((x) => {
      if (out.length < choicesCount() && x !== undefined && !out.includes(x) && !(typeof x === 'number' && x < 0)) out.push(x);
    });
    return shuffle(out);
  };
  const nums = (list) => list.map((x) => opt(x, String(x)));
  const words = (list) => list.map((w) => opt(w, w));
  const blanks = (seq) => seq.map((v) => (v === '?' ? 'blank' : v)).join(', ');
  const big = (html) => `<div class="emo-big">${html}</div>`;

  // A number line from min to max. Ticks every `step`, labels every `label`.
  // arrow: value to point at. hide: value whose label becomes "?".
  const numberLineSvg = ({ min, max, step, label, arrow = null, hide = null }) => {
    const x = (v) => 14 + ((v - min) / (max - min)) * 292;
    let body = `<line x1="10" y1="34" x2="310" y2="34" stroke="${INK}" stroke-width="3"/>`;
    for (let v = min; v <= max; v += step) {
      const labelled = (v - min) % label === 0 || v === hide;
      body += `<line x1="${x(v)}" y1="28" x2="${x(v)}" y2="${labelled ? 44 : 39}" stroke="${INK}" stroke-width="2"/>`;
      if (v === hide) body += `<rect x="${x(v) - 13}" y="47" width="26" height="19" rx="5" fill="#ffd23f" stroke="${INK}" stroke-width="1.5"/><text x="${x(v)}" y="61" font-size="13" font-weight="bold" text-anchor="middle">?</text>`;
      else if (labelled && v !== arrow) body += `<text x="${x(v)}" y="60" font-size="11" text-anchor="middle" fill="${INK}">${v}</text>`;
    }
    if (arrow !== null) body += `<text x="${x(arrow)}" y="22" font-size="22" text-anchor="middle">⬇️</text>`;
    return svg(320, 70, body, 'pic measure');
  };

  // Tens sticks + ones cubes (and hundreds flats).
  const tensSticks = (tens, ones, hundreds = 0) => `<div class="mab">${'<span class="flat"></span>'.repeat(hundreds)}${'<span class="long"></span>'.repeat(tens)}<span class="ones">${'<span class="one"></span>'.repeat(ones)}</span></div>`;
  // Bundles of ten things in boxes, plus loose ones.
  // Each thing is its own element so the grid lays out 5 across, 2 rows (10) per box.
  const items = (e, n) => `<span>${e}</span>`.repeat(n);
  const bundles = (e, tens, ones) => `<div class="bundles">${`<span class="bundle">${items(e, 10)}</span>`.repeat(tens)}<span class="loose">${items(e, ones)}</span></div>`;
  // Dots in pairs: an odd number leaves one without a partner.
  const pairsArray = (n, colour) => {
    let body = '';
    for (let i = 0; i < n; i++) body += `<circle cx="${20 + (i % 2) * 26}" cy="${16 + Math.floor(i / 2) * 24}" r="9" fill="${colour}" stroke="${INK}" stroke-width="2"/>`;
    return svg(66, 16 + Math.ceil(n / 2) * 24, body, 'pic pairs');
  };
  const array = (r, c, e) => `<div class="array" style="grid-template-columns:repeat(${c}, 1fr)">${`<span>${e}</span>`.repeat(r * c)}</div>`;
  const groupsHtml = (k, m, e) => `<span class="groups">${`<span class="grp">${e.repeat(m)}</span>`.repeat(k)}</span>`;

  // ---------- How Many? ----------

  const bigNumbers = () => {
    const kind = pick(['after', 'before', 'forwards', 'backwards', 'order', 'tens3', 'nextTen', 'flag']);
    if (kind === 'after') {
      const n = T ? rand(190, 998) : rand(19, 119);
      return { prompt: `What comes after ${n}?`, show: Draw.track([n - 1, n, '?']), answer: n + 1, choices: nums(threeOf(n + 1, [n - 1, n + 10])) };
    }
    if (kind === 'before') {
      const n = T ? rand(201, 999) : rand(21, 120);
      return { prompt: `What comes before ${n}?`, show: Draw.track(['?', n, n + 1]), answer: n - 1, choices: nums(threeOf(n - 1, [n + 1, n - 10])) };
    }
    if (kind === 'forwards' || kind === 'backwards') {
      const up = kind === 'forwards';
      const start = T ? (up ? pick([rand(195, 198), rand(295, 298), rand(496, 498)]) : pick([rand(302, 305), rand(501, 504), rand(702, 704)])) : up ? rand(15, 112) : rand(24, 120);
      const seq = [0, 1, 2, 3, 4].map((i) => (up ? start + i : start - i));
      const gap = rand(1, 3);
      const answer = seq[gap];
      seq[gap] = '?';
      return { prompt: up ? 'Which number is missing?' : 'Counting back. Which number is missing?',
        say: `${up ? '' : 'Counting back. '}${blanks(seq)}. Which number is missing?`,
        show: Draw.track(seq), answer, choices: nums(threeOf(answer, [up ? answer + 1 : answer - 1, answer + 10])) };
    }
    if (kind === 'order') {
      // Tricky: the same three digits in a different order.
      const dg = distinct(3, 1, 9);
      const ns = T ? [[0, 1, 2], [0, 2, 1], [1, 0, 2], [2, 1, 0]].map(([a, b, c]) => dg[a] * 100 + dg[b] * 10 + dg[c]) : distinct(4, 12, 99);
      const low = Math.random() < 0.5;
      return { prompt: low ? 'Which is the lowest number?' : 'Which is the highest number?', answer: low ? Math.min(...ns) : Math.max(...ns), choices: nums(ns) };
    }
    if (kind === 'tens3') {
      const up = Math.random() < 0.5;
      const start = rand(120, 460);
      const seq = [0, 1, 2].map((i) => (up ? start + i * 10 : start - i * 10));
      const answer = up ? start + 30 : start - 30;
      return { prompt: up ? 'Count on by tens. What comes next?' : 'Count back by tens. What comes next?',
        show: Draw.track([...seq, '?']), answer, choices: nums(threeOf(answer, [up ? answer - 9 : answer + 9, up ? answer + 100 : answer - 100])) };
    }
    if (kind === 'nextTen') {
      let n = rand(11, 199);
      if (n % 10 === 0) n += rand(1, 9);
      const answer = Math.ceil(n / 10) * 10 - n;
      return { prompt: `From ${n}, how many to the next ten?`, show: Draw.track([n, '…', Math.ceil(n / 10) * 10]), answer, choices: numOpts(answer, 1, 9) };
    }
    const n = rand(110, 899);
    const right = `${n - 1} and ${n + 1}`;
    return { prompt: `What comes before and after ${n}?`, words: true, show: Draw.track(['?', n, '?']), answer: right,
      choices: words(threeOf(right, [`${n - 10} and ${n + 10}`, `${n + 1} and ${n - 1}`])) };
  };

  const tensOnes = () => {
    const kind = pick(['read', 'read3', 'build', 'split', 'bundles', 'digits', 'round', 'hundreds', 'make', 'make']);
    if (kind === 'make') {
      // Build the number with tens sticks and ones cubes.
      const n = rand(1, 9) * 10 + rand(0, 9);
      return { prompt: `Make ${n}.`, say: `Make ${n} with tens and ones, then tap Done.`, build: { kind: 'place' }, answer: n };
    }
    const t = rand(1, 9);
    const o = rand(0, 9);
    const n = t * 10 + o;
    if (kind === 'read') {
      return { prompt: 'What number is this?', say: 'Each stick is ten. Each little cube is one. What number is this?', show: tensSticks(t, o), answer: n,
        choices: nums(threeOf(n, [o * 10 + t, n + 1], [n + 10])) };
    }
    if (kind === 'read3') {
      const h = rand(1, 3);
      const m = h * 100 + n;
      return { prompt: 'What number is this?', say: 'Each flat is one hundred. Each stick is ten. Each cube is one. What number is this?', show: tensSticks(t, o, h), answer: m,
        choices: nums(threeOf(m, [h * 100 + o * 10 + t, m + 100], [m + 10])) };
    }
    if (kind === 'build') {
      return { prompt: `What number is ${t} tens and ${o} ones?`, answer: n, choices: nums(threeOf(n, [o * 10 + t, t + o], [n + 10])) };
    }
    if (kind === 'split') {
      const say = (a, b) => `${a} tens and ${b} ones`;
      return { prompt: `How many tens and ones in ${n}?`, words: true, answer: say(t, o),
        choices: words(threeOf(say(t, o), [say(o, t), say(t, o + 1)], [say(t + 1, o)])) };
    }
    if (kind === 'bundles') {
      const [e, name] = pick([['🛞', 'wheels'], ['🎀', 'bows'], ['✏️', 'pencils'], ['⭐', 'stars']]);
      const bt = rand(2, 5);
      const bo = rand(1, 9);
      const total = bt * 10 + bo;
      return { prompt: `How many ${name}?`, say: `Each box has ten ${name}. How many ${name} are there?`, show: bundles(e, bt, bo), answer: total,
        choices: nums(threeOf(total, [bt + bo, bo * 10 + bt], [total + 10])) };
    }
    if (kind === 'digits') {
      const d = distinct(3, 1, 9);
      const sorted = [...d].sort((a, b) => a - b);
      const low = Math.random() < 0.5;
      const make = (arr) => Number(arr.join(''));
      const answer = low ? make(sorted) : make([...sorted].reverse());
      return { prompt: `Make the ${low ? 'lowest' : 'highest'} number with ${d.join(', ')}.`, show: `<div class="digit-tiles">${d.map((x) => `<span>${x}</span>`).join('')}</div>`,
        answer, choices: nums(threeOf(answer, [make(d), make([sorted[1], sorted[0], sorted[2]]), make([sorted[2], sorted[0], sorted[1]])])) };
    }
    if (kind === 'round') {
      const h = rand(1, 8);
      let m = h * 100 + rand(10, 90);
      if (m % 100 === 50) m += 3;
      const answer = Math.round(m / 100) * 100;
      return { prompt: `Which hundred is ${m} closest to?`, answer, choices: nums([h * 100, (h + 1) * 100, h * 100 + 50].sort((a, b) => a - b)) };
    }
    const h = rand(1, 9);
    const m = h * 100 + n;
    const say = (a, b, c) => `${a} hundreds, ${b} tens, ${c} ones`;
    return { prompt: `${m} is…`, say: `${m} is how many hundreds, tens and ones?`, words: true, layout: 'column', answer: say(h, t, o),
      choices: words(threeOf(say(h, t, o), [say(t, h, o), say(h, o, t)], [say(h, t + 1, o)])) };
  };

  const numberLine = () => {
    const kind = pick(['arrow1', 'arrow10', 'arrow5', 'missing', 'hop', 'hop']);
    if (kind === 'hop') {
      // Drag the frog: hop on (or back) along a number line to 20.
      const back = T && Math.random() < 0.5;
      const jump = rand(2, T ? 9 : 6);
      const start = back ? rand(jump + 1, 20) : rand(0, 20 - jump);
      return { prompt: `Start at ${start}. Hop ${back ? 'back' : 'on'} ${jump}.`, say: `The frog is on ${start}. Make it hop ${back ? 'back' : 'on'} ${jump}, then tap Done.`,
        build: { kind: 'line', min: 0, max: 20, start }, answer: back ? start - jump : start + jump };
    }
    if (kind === 'arrow1') {
      const target = rand(1, 19);
      return { prompt: 'What number is the arrow pointing to?', show: numberLineSvg({ min: 0, max: 20, step: 1, label: T ? 10 : 5, arrow: target }), answer: target, choices: nums(threeOf(target, [target + 1, target - 1])) };
    }
    if (kind === 'arrow10') {
      const target = rand(1, 9) * 10;
      return { prompt: 'What number is the arrow pointing to?', show: numberLineSvg({ min: 0, max: 100, step: 10, label: T ? 50 : 20, arrow: target }), answer: target, choices: nums(threeOf(target, [target + 10, target - 10])) };
    }
    if (kind === 'arrow5') {
      const target = rand(1, 9) * 5;
      return { prompt: 'What number is the arrow pointing to?', show: numberLineSvg({ min: 0, max: 50, step: 5, label: T ? 25 : 10, arrow: target }), answer: target, choices: nums(threeOf(target, [target + 5, target - 5, target + 1])) };
    }
    const min = rand(2, 9) * 10;
    const hide = min + rand(1, 9);
    return { prompt: 'Which number goes in the box?', show: numberLineSvg({ min, max: min + 10, step: 1, label: 1, hide }), answer: hide, choices: nums(threeOf(hide, [hide + 1, hide - 1])) };
  };

  // ---------- Skip counting ----------

  const OBJECTS = [['🚗', 'car', 4, 'wheels'], ['✋', 'hand', 5, 'fingers'], ['🚲', 'bike', 2, 'wheels'], ['🐞', 'ladybug', 6, 'legs'], ['🍀', 'clover', 3, 'leaves'], ['🐙', 'octopus', 8, 'arms']];

  const skipCounting = () => {
    const kind = pick(['missing', 'missing', 'twoAfter', 'oddEven', 'difference', 'objects', 'socks', 'beforeAfter']);
    if (kind === 'missing') {
      const by = pick(T ? [3, 4, 5, 10] : [2, 3, 5, 10]);
      const up = Math.random() < 0.65;
      const start = T && up ? rand(11, 60) : up ? pick([0, by, rand(1, 30)]) : by * rand(6, 12) + pick([0, 0, rand(1, by - 1 || 1)]);
      const seq = [0, 1, 2, 3, 4].map((i) => (up ? start + i * by : start - i * by));
      const gap = rand(1, 3);
      const answer = seq[gap];
      seq[gap] = '?';
      return { prompt: `Counting ${up ? 'on' : 'back'} by ${by}s. Which number is missing?`, say: `Counting ${up ? 'on' : 'back'} by ${by}s. ${blanks(seq)}. Which number is missing?`,
        show: Draw.track(seq), answer, choices: nums(threeOf(answer, [answer + 1, answer - 1, answer + by])) };
    }
    if (kind === 'twoAfter') {
      const after = Math.random() < 0.5;
      const n = rand(12, 98);
      const answer = after ? n + 2 : n - 2;
      return { prompt: `Which number is 2 ${after ? 'after' : 'before'} ${n}?`, answer, choices: nums(threeOf(answer, [after ? n + 1 : n - 1, after ? n + 3 : n - 3])) };
    }
    if (kind === 'oddEven') {
      const n = rand(3, 12);
      return { prompt: 'Is this odd or even?', say: 'Look at the pairs. Is this number of dots odd or even?', show: pairsArray(n, C[pick(COLOUR_NAMES)]), words: true,
        answer: n % 2 ? 'odd' : 'even', choices: words(['odd', 'even']) };
    }
    if (kind === 'difference') {
      const by = pick([2, 3, 5, 10]);
      const up = Math.random() < 0.6;
      const start = up ? rand(1, 40) : rand(30, 90);
      const seq = [0, 1, 2, 3, 4].map((i) => (up ? start + i * by : start - i * by));
      return { prompt: `This pattern goes ${up ? 'up' : 'down'} by how many each time?`, show: Draw.track(seq), answer: by, choices: nums([2, 3, 5, 10]) };
    }
    if (kind === 'objects') {
      const [e, thing, each, part] = pick(OBJECTS);
      const n = rand(2, 6);
      return { prompt: `A ${thing} has ${each} ${part}. How many ${part} on ${n} ${thing}s?`, show: big(e.repeat(n)), answer: each * n,
        choices: nums(threeOf(each * n, [each + n, each * (n - 1), each * (n + 1)])) };
    }
    if (kind === 'socks') {
      const pairs = rand(2, 7);
      return { prompt: 'Count the socks by twos. How many socks?', show: `<div class="things">${'<span>🧦🧦</span>'.repeat(pairs)}</div>`, answer: pairs * 2, choices: nums(threeOf(pairs * 2, [pairs, pairs * 2 + 1])) };
    }
    const by = pick([2, 3, 5, 10]);
    const mid = by * rand(3, 10);
    const right = `${mid - by} and ${mid + by}`;
    return { prompt: `Counting by ${by}s: what comes before and after ${mid}?`, words: true, show: Draw.track(['?', mid, '?']), answer: right,
      choices: words(threeOf(right, [`${mid - 1} and ${mid + 1}`, `${mid - by} and ${mid + by * 2}`])) };
  };

  // ---------- Put Together & Take Apart ----------

  const numberBonds = () => {
    const kind = pick(['missing', 'missing', 'pair', 'tenframe', 'compare', 'fill']);
    if (kind === 'fill') {
      // Fill the ten frame: drag in counters until it makes 10 (or 20 when tricky).
      const max = T ? 20 : 10;
      const given = rand(T ? 11 : 1, max - 2);
      return { prompt: `There are ${given}. Fill it up to make ${max}.`, build: { kind: 'frame', given, max, emoji: '🟡' }, answer: max };
    }
    if (kind === 'tenframe') {
      const n = rand(1, 9);
      return { prompt: 'How many more to make 10?', show: Draw.tenFrame(n), answer: 10 - n, choices: numOpts(10 - n, 0, 10) };
    }
    if (kind === 'pair' && T) {
      const a = rand(3, 17);
      const right = `${a} + ${20 - a}`;
      return { prompt: 'Which two numbers make 20?', words: true, answer: right, choices: words(threeOf(right, [`${a} + ${19 - a}`, `${a} + ${21 - a}`, `${a} + ${10 - (a % 10)}`])) };
    }
    if (kind === 'pair') {
      const a = rand(1, 9);
      const right = `${a} + ${10 - a}`;
      return { prompt: 'Which two numbers make 10?', words: true, answer: right, choices: words(threeOf(right, [`${a} + ${9 - a}`, `${a} + ${11 - a}`])) };
    }
    if (kind === 'compare') {
      const a = rand(1, 6);
      const b = rand(1, 4);
      const c = a + b + pick([-2, -1, 0, 0, 1, 2]);
      const answer = a + b > c ? 'more than' : a + b < c ? 'less than' : 'equal to';
      return { prompt: `${a} + ${b} is ___ ${c}`, say: `${a} plus ${b} is more than, less than, or equal to ${c}?`, words: true, answer,
        choices: words(['more than', 'less than', 'equal to']) };
    }
    if (T) {
      const total = rand(12, 20);
      const a = rand(2, total - 2);
      return { prompt: `${a} + ? = ${total}`, say: `${a} plus what makes ${total}?`, answer: total - a, choices: numOpts(total - a, 0, 18) };
    }
    const total = rand(5, 10);
    const a = rand(1, total - 1);
    return { prompt: `${a} + ? = ${total}`, say: `${a} plus what makes ${total}?`, show: `<div class="things">${'<span>🔴</span>'.repeat(a)}${'<span class="gap-dot">⚪</span>'.repeat(total - a)}</div>`,
      answer: total - a, choices: numOpts(total - a, 0, 10) };
  };

  const STORY = [['🍎', 'apples'], ['🐟', 'fish'], ['🎈', 'balloons'], ['🍪', 'cookies'], ['🚗', 'cars']];

  const addSubtract = () => {
    const kind = pick(['add', 'sub', 'story', 'symbol', 'addOrTake', 'model', 'nearDouble', 'related', 'partition', 'missing']);
    if (kind === 'add') {
      const a = T ? rand(21, 59) : rand(11, 25); const b = T ? rand(12, 29) : rand(2, 9);
      return { prompt: `${a} + ${b} = ?`, say: `${a} plus ${b}`, answer: a + b, choices: nums(threeOf(a + b, [a + b - 1, a + b + 10])) };
    }
    if (kind === 'sub') {
      const a = T ? rand(41, 89) : rand(12, 29); const b = T ? rand(12, 29) : rand(2, 9);
      return { prompt: `${a} − ${b} = ?`, say: `${a} take away ${b}`, answer: a - b, choices: nums(threeOf(a - b, [a - b + 1, a + b])) };
    }
    if (kind === 'story') {
      const [e, name] = pick(STORY);
      const a = T ? rand(15, 35) : rand(6, 14); const b = T ? rand(6, 14) : rand(2, 6);
      if (Math.random() < 0.5) return { prompt: `Sam has ${a} ${name}. Mia gives Sam ${b} more. How many now?`, show: big(e), answer: a + b, choices: nums(threeOf(a + b, [a - b, a + b + 1])) };
      return { prompt: `There are ${a} ${name}. ${b} go away. How many are left?`, show: big(e), answer: a - b, choices: nums(threeOf(a - b, [a + b, a - b + 1])) };
    }
    if (kind === 'symbol') {
      const [wordSaid, right] = pick([['plus', '+'], ['take away', '−'], ['equals', '='], ['add', '+'], ['minus', '−']]);
      return { prompt: `Which symbol means "${wordSaid}"?`, answer: right, choices: words(['+', '−', '=']) };
    }
    if (kind === 'addOrTake') {
      const [e, name] = pick(STORY);
      const a = rand(4, 9); const b = rand(1, 3);
      const add = Math.random() < 0.5;
      const story = add ? `Chen has ${a} ${name}. Sam has ${b}. How many altogether?` : `Tom has ${a} ${name}. ${b} roll away. How many are left?`;
      return { prompt: `${story} Do you add or take away?`, show: big(e), words: true, answer: add ? 'add' : 'take away', choices: words(['add', 'take away']) };
    }
    if (kind === 'model') {
      const [e] = pick(STORY);
      const a = rand(3, 7); const b = rand(2, 5);
      const right = `${a} + ${b} = ${a + b}`;
      return { prompt: 'Which number sentence matches the picture?', show: `<div class="things">${e.repeat(a)}<span class="plus">+</span>${e.repeat(b)}</div>`, words: true, answer: right,
        choices: words(threeOf(right, [`${a} − ${b} = ${a - b}`, `${a + b} − ${b} = ${a}`])) };
    }
    if (kind === 'nearDouble') {
      const a = rand(3, 9);
      return { prompt: `${a} + ${a + 1} is the same as ${a} + ${a} + ?`, say: `${a} plus ${a + 1} is the same as double ${a} plus what?`, answer: 1, choices: nums([0, 1, 2]) };
    }
    if (kind === 'related') {
      const a = rand(11, 19); const b = rand(11, 19);
      const s = a + b;
      const odd = `${b} − ${a} = ${Math.abs(b - a)}`;
      return { prompt: `Which one is NOT in the same fact family as ${a} + ${b} = ${s}?`, words: true, layout: 'column', answer: odd,
        choices: words(shuffle([odd, `${s} − ${a} = ${b}`, `${b} + ${a} = ${s}`])) };
    }
    if (kind === 'partition') {
      const t1 = rand(1, 5); const o1 = rand(1, 4); const t2 = rand(1, 3); const o2 = rand(1, 4);
      return { prompt: `${t1 * 10 + o1} + ${t2 * 10 + o2} = ${t1 * 10} + ${t2 * 10} + ${o1} + ?`, answer: o2, choices: nums(threeOf(o2, [t2, o2 + 1])) };
    }
    const a = rand(11, 25); const b = rand(3, 9);
    return { prompt: `${a} + ? = ${a + b}`, say: `${a} plus what makes ${a + b}?`, answer: b, choices: nums(threeOf(b, [b + 1, b - 1])) };
  };

  const tensJumps = () => {
    const kind = pick(['plus10', 'minus10', 'plusTens', 'nextTen', 'buildTo20', 'partition', 'jump']);
    const n = T && /^(plus10|minus10|plusTens|nextTen)$/.test(kind) ? rand(101, 879) : rand(11, 79);
    if (kind === 'plus10') return { prompt: `${n} + 10 = ?`, say: `${n} plus 10`, answer: n + 10, choices: nums(threeOf(n + 10, [n + 1, n + 11])) };
    if (kind === 'minus10') return { prompt: `${n + 10} − 10 = ?`, say: `${n + 10} take away 10`, answer: n, choices: nums(threeOf(n, [n + 9, n - 10])) };
    if (kind === 'plusTens') { const t = rand(2, 3) * 10; return { prompt: `${n} + ${t} = ?`, say: `${n} plus ${t}`, answer: n + t, choices: nums(threeOf(n + t, [n + t / 10, n + t + 10])) }; }
    if (kind === 'nextTen') { const up = Math.ceil((n + 1) / 10) * 10; return { prompt: `${n} + ? = ${up}`, say: `${n} plus what makes ${up}?`, answer: up - n, choices: numOpts(up - n, 1, 10) }; }
    if (kind === 'buildTo20') {
      const a = rand(11, 17); const b = rand(4, 9);
      const first = 20 - a;
      return { prompt: `${a} + ${b}: build to 20 first. ${a} + ? = 20`, say: `To add ${a} and ${b}, build to 20 first. ${a} plus what makes 20?`, answer: first, choices: nums(threeOf(first, [b, first + 1])) };
    }
    if (kind === 'partition') {
      const t1 = rand(2, 6); const o1 = rand(1, 4); const t2 = rand(1, 3); const o2 = rand(1, 5);
      const right = `${t1 * 10} + ${t2 * 10} + ${o1} + ${o2}`;
      return { prompt: `Which is the same as ${t1 * 10 + o1} + ${t2 * 10 + o2}?`, words: true, layout: 'column', answer: right,
        choices: words(threeOf(right, [`${t1 * 10} + ${o2 * 10} + ${o1} + ${t2}`, `${t1 * 10} + ${t2 * 10} + ${o1} + ${o2 + 1}`])) };
    }
    const a = rand(25, 59); const b = rand(11, 19);
    const answer = a - b;
    return { prompt: `${a} − ${b}: jump back 10, then back ${b - 10}. Where do you land?`, show: numberLineSvg({ min: Math.floor((answer - 2) / 5) * 5, max: Math.ceil((a + 1) / 5) * 5, step: 1, label: 5 }), answer,
      choices: nums(threeOf(answer, [a - 10, answer + 1])) };
  };

  const equality = () => {
    const kind = pick(['missing', 'which', 'truefalse', 'subtract', 'turnaround', 'bond20']);
    const a = T ? rand(6, 15) : rand(2, 9);
    const b = T ? rand(6, 15) : rand(2, 9);
    const total = a + b;
    if (kind === 'missing') {
      const c = rand(1, total - 1);
      return { prompt: `${a} + ${b} = ${c} + ?`, say: `${a} plus ${b} is the same as ${c} plus what?`, answer: total - c, choices: numOpts(total - c, 0, 30) };
    }
    if (kind === 'which') {
      const c = rand(1, total - 1);
      const right = `${c} + ${total - c}`;
      return { prompt: `Which is the same as ${a} + ${b}?`, words: true, answer: right, choices: words(threeOf(right, [`${c} + ${total - c + 1}`, `${c + 1} + ${total - c + 1}`])) };
    }
    if (kind === 'truefalse') {
      const fair = Math.random() < 0.5;
      const c = rand(1, total - 1);
      const d = fair ? total - c : total - c + pick([1, -1, 2]);
      return { prompt: `Is this true? ${a} + ${b} = ${c} + ${d}`, say: `Is this true? ${a} plus ${b} equals ${c} plus ${d}`, words: true,
        answer: fair ? 'true' : 'false', choices: words(['true', 'false']) };
    }
    if (kind === 'subtract') {
      const big1 = rand(6, 12); const s = rand(1, big1 - 2);
      const diff = big1 - s;
      const big2 = big1 + rand(1, 4);
      return { prompt: `${big1} − ${s} = ${big2} − ?`, say: `${big1} take away ${s} is the same as ${big2} take away what?`, answer: big2 - diff, choices: numOpts(big2 - diff, 0, 15) };
    }
    if (kind === 'turnaround') return { prompt: `${a} + ${b} = ${b} + ?`, say: `${a} plus ${b} is the same as ${b} plus what?`, answer: a, choices: nums(threeOf(a, [b, a + 1])) };
    const x = rand(11, 18);
    return { prompt: `${x} + ? = 20`, say: `${x} plus what makes 20?`, answer: 20 - x, choices: numOpts(20 - x, 1, 10) };
  };

  // ---------- Patterns & Sharing ----------

  const GROUPABLE = ['🍎', '⭐', '🐞', '🍓', '🧁', '🌸', '✈️', '🎈'];

  const multiplyGroups = () => {
    const e = pick(GROUPABLE);
    const k = T ? rand(3, 6) : rand(2, 5);
    const m = T ? rand(3, 6) : rand(2, 5);
    const kind = pick(['total', 'whichModel', 'howManyGroups', 'howManyEach', 'repeated', 'arrayRows', 'sentence']);
    if (kind === 'total') return { prompt: `${k} groups of ${m}. How many altogether?`, show: groupsHtml(k, m, e), answer: k * m, choices: nums(threeOf(k * m, [k + m, k * m + m])) };
    if (kind === 'whichModel') {
      const options = [[k, m], [m === k ? k + 1 : m, m === k ? m : k], [k, m + 1]];
      return { prompt: `Which shows ${k} groups of ${m}?`, layout: 'column', answer: `${k}x${m}`,
        choices: shuffle(options).map(([a, b]) => opt(`${a}x${b}`, groupsHtml(a, b, e), `${a} groups of ${b}`)) };
    }
    if (kind === 'howManyGroups') return { prompt: 'How many groups are there?', show: groupsHtml(k, m, e), answer: k, choices: nums(threeOf(k, [m, k * m])) };
    if (kind === 'howManyEach') return { prompt: 'How many are in each group?', show: groupsHtml(k, m, e), answer: m, choices: nums(threeOf(m, [k, k * m])) };
    if (kind === 'repeated') {
      const right = `${k} groups of ${m}`;
      return { prompt: `${Array(k).fill(m).join(' + ')} is the same as…`, words: true, answer: right,
        choices: words(threeOf(right, [`${k} groups of ${k}`, `${m} groups of ${m}`, `${k + 1} groups of ${m}`])) };
    }
    if (kind === 'arrayRows') {
      const r = rand(2, 4); const c = r + rand(1, 3); // never square, so "3 rows of 5" and "5 rows of 3" differ
      const options = [[r, c], [c, r], [r, c + 1]];
      return { prompt: `Which array shows ${r} rows of ${c}?`, answer: `${r}x${c}`,
        choices: shuffle(options).map(([a, b]) => opt(`${a}x${b}`, array(a, b, e), `${a} rows of ${b}`)) };
    }
    const right = `${k} × ${m}`;
    return { prompt: `Which matches ${k} groups of ${m}?`, words: true, answer: right, choices: words(threeOf(right, [`${k} + ${m}`, `${m} − ${k}`])) };
  };

  const shareDivide = () => {
    const e = pick(['🍪', '🍬', '🍓', '⚽', '🦴', '🥕']);
    const groups = T ? rand(3, 5) : rand(2, 4);
    const each = T ? rand(3, 6) : rand(2, 5);
    const total = groups * each;
    const kind = pick(['share', 'groupsOf', 'canShare', 'leftover', 'half']);
    if (kind === 'share') return { prompt: `Share ${total} between ${groups}. How many each?`, say: `Share ${total} equally between ${groups} friends. How many does each friend get?`, show: Draw.row(e, total), answer: each, choices: nums(threeOf(each, [groups, each + 1])) };
    if (kind === 'groupsOf') return { prompt: `${total} in groups of ${each}. How many groups?`, say: `Put ${total} into groups of ${each}. How many groups?`, show: Draw.row(e, total), answer: groups, choices: nums(threeOf(groups, [each, groups + 1])) };
    if (kind === 'canShare') {
      const even = rand(2, 6) * 2;
      const odds = shuffle([3, 5, 7, 9, 11]).slice(0, 2);
      return { prompt: 'Which can be shared equally between 2?', answer: even,
        choices: shuffle([even, ...odds]).map((n) => opt(n, Draw.cluster(e, n), `${n} things`)) };
    }
    if (kind === 'leftover') {
      const people = rand(2, 5);
      const share = rand(2, 4);
      const left = rand(1, people - 1);
      const cards = people * share + left;
      const right = `${share} each, ${left} left over`;
      return { prompt: `${cards} cards shared between ${people} people. How many each, and how many left over?`, words: true, layout: 'column', show: big('🃏'), answer: right,
        choices: words(threeOf(right, [`${share + 1} each, ${Math.max(0, cards - people * (share + 1))} left over`, `${share} each, ${left + 1} left over`, `${share - 1} each, ${left + people} left over`])) };
    }
    const n = rand(2, 8) * 2;
    return { prompt: 'What is half of this group?', show: Draw.row(e, n), answer: n / 2, choices: nums(threeOf(n / 2, [n / 2 + 1, n])) };
  };

  const doubleHalf = () => {
    const kind = pick(['double', 'half', 'fractionOf', 'fractionOf', 'wholeHalf', 'whichPicture', 'doubleDice']);
    if (kind === 'double') { const n = T ? rand(11, 49) : rand(2, 10); return { prompt: `Double ${n} = ?`, say: `What is double ${n}?`, answer: n * 2, choices: nums(threeOf(n * 2, [n + 2, n * 2 + 1])) }; }
    if (kind === 'half') { const n = T ? rand(11, 50) * 2 : rand(1, 10) * 2; return { prompt: `Half of ${n} = ?`, say: `What is half of ${n}?`, answer: n / 2, choices: nums(threeOf(n / 2, [n - 2, n / 2 + 1])) }; }
    if (kind === 'doubleDice') { const n = rand(1, 6); return { prompt: 'Double the dice! How many dots?', show: `<div class="pieces">${Draw.dice(n)}${Draw.dice(n)}</div>`, answer: n * 2, choices: nums(threeOf(n * 2, [n, n * 2 + 1])) }; }
    if (kind === 'fractionOf') {
      const [name, parts] = pick([['a half', 2], ['a quarter', 4], ['an eighth', 8]]);
      const n = parts * rand(1, parts === 8 ? 2 : 3);
      const e = pick(['🍓', '🍪', '⭐', '🐟']);
      return { prompt: `How many is ${name} of this group?`, show: Draw.row(e, n), answer: n / parts, choices: nums(threeOf(n / parts, [n / 2, parts, n / parts + 1])) };
    }
    if (kind === 'wholeHalf') {
      if (Math.random() < 0.5) { const w = rand(2, 10) * 2; return { prompt: `If ${w} is the whole, what is the half?`, answer: w / 2, choices: nums(threeOf(w / 2, [w * 2, w - 2])) }; }
      const h = rand(2, 10);
      return { prompt: `If ${h} is the half, what is the whole?`, answer: h * 2, choices: nums(threeOf(h * 2, [h / 2 === Math.floor(h / 2) ? h / 2 : h + 2, h + 2])) };
    }
    const want = pick([['one half', 2], ['one quarter', 4], ['one eighth', 8]]);
    const options = shuffle([2, 4, 8]);
    return { prompt: `Which shows ${want[0]} coloured?`, layout: 'column', answer: want[1],
      choices: options.map((p, i) => opt(p, pieces(p, 1, C.green), `bar ${i + 1}`)) };
  };

  // ---------- Graphs & Guessing ----------

  const tally = (n) => `<span class="tally">${'<span class="five">||||</span>'.repeat(Math.floor(n / 5))}${n % 5 ? `<span>${'|'.repeat(n % 5)}</span>` : ''}</span>`;
  const DATA_SETS = [
    ['What is your favourite fruit?', [['🍎', 'apples'], ['🍌', 'bananas'], ['🍇', 'grapes'], ['🍊', 'oranges']]],
    ['How do you get to school?', [['🚶', 'walk'], ['🚗', 'car'], ['🚌', 'bus'], ['🚲', 'bike']]],
    ['What is your favourite pet?', [['🐶', 'dogs'], ['🐱', 'cats'], ['🐟', 'fish'], ['🐰', 'rabbits']]],
    ['Which instrument do you play?', [['🥁', 'drums'], ['🎸', 'guitar'], ['🎹', 'piano'], ['🎺', 'trumpet']]],
  ];
  const SORTS = [
    [['🐦', '🦉', '🐝', '🐞'], 'birds and insects', ['fruit and vegetables', 'hot and cold']],
    [['🍎', '🥕', '🍌', '🥦'], 'fruit and vegetables', ['birds and insects', 'big and fast']],
    [['⚽', '🏀', '🎸', '🥁'], 'sports and music', ['fruit and vegetables', 'pets and farm animals']],
    [['🐶', '🐱', '🐄', '🐑'], 'pets and farm animals', ['sports and music', 'sea and sky']],
  ];

  const dataS1 = () => {
    const [question, all] = pick(DATA_SETS);
    const cats = shuffle(all).slice(0, 3);
    const counts = distinct(3, 2, 12);
    const graph = (title = question) => `<div class="graph">${title ? `<div class="graph-title">${title}</div>` : ''}${cats.map(([e], i) => `<div class="graph-row"><span class="graph-label">${e}</span><span class="graph-bar">${tally(counts[i])} <b>${counts[i]}</b></span></div>`).join('')}</div>`;
    const kind = pick(T ? ['tally', 'difference', 'total', 'either', 'statement'] : ['tally', 'most', 'difference', 'total', 'either', 'statement', 'matchQuestion', 'sort']);
    if (kind === 'tally') { const n = rand(3, 13); return { prompt: 'How many tally marks?', show: `<div class="tally-show">${tally(n)}</div>`, answer: n, choices: nums(threeOf(n, [n + 5, n - 1])) }; }
    if (kind === 'most') {
      const most = Math.random() < 0.5;
      const target = (most ? Math.max : Math.min)(...counts);
      return { prompt: most ? 'Which got the most votes?' : 'Which got the fewest votes?', show: graph(), answer: target, choices: cats.map(([e, name], i) => opt(counts[i], e, name)) };
    }
    if (kind === 'difference') {
      const hi = counts.indexOf(Math.max(...counts));
      const lo = counts.indexOf(Math.min(...counts));
      return { prompt: `How many more votes for ${cats[hi][0]} than ${cats[lo][0]}?`, say: `How many more votes for ${cats[hi][1]} than ${cats[lo][1]}?`, show: graph(), answer: counts[hi] - counts[lo], choices: nums(threeOf(counts[hi] - counts[lo], [counts[hi], counts[lo]])) };
    }
    if (kind === 'total') { const t = counts.reduce((s, n) => s + n, 0); return { prompt: 'How many votes altogether?', show: graph(), answer: t, choices: nums(threeOf(t, [t - 1, t + 10])) }; }
    if (kind === 'either') {
      const s = counts[0] + counts[1];
      return { prompt: `How many voted for ${cats[0][0]} or ${cats[1][0]}?`, say: `How many voted for ${cats[0][1]} or ${cats[1][1]} altogether?`, show: graph(), answer: s, choices: nums(threeOf(s, [counts[0], s + counts[2]])) };
    }
    if (kind === 'statement') {
      const [i, j] = shuffle([0, 1, 2]).slice(0, 2);
      const more = Math.random() < 0.5;
      const isTrue = more ? counts[i] > counts[j] : counts[i] < counts[j];
      return { prompt: `${more ? 'More' : 'Fewer'} chose ${cats[i][0]} than ${cats[j][0]}. Is that true?`, say: `${more ? 'More' : 'Fewer'} children chose ${cats[i][1]} than ${cats[j][1]}. Is that true?`,
        show: graph(), words: true, answer: isTrue ? 'yes' : 'no', choices: words(['yes', 'no']) };
    }
    if (kind === 'matchQuestion') {
      const others = shuffle(DATA_SETS.filter(([q]) => q !== question)).slice(0, 2).map(([q]) => q);
      return { prompt: 'Which question matches this graph?', show: graph(''), words: true, layout: 'column', answer: question, choices: words(shuffle([question, ...others])) };
    }
    const [items, right, wrong] = pick(SORTS);
    return { prompt: 'What is the best way to sort these?', show: big(items.join(' ')), words: true, layout: 'column', answer: right, choices: words(shuffle([right, ...wrong])) };
  };

  const CHANCE = [
    ['The sun will rise tomorrow.', 'will happen'], ["It will be someone's birthday this year.", 'will happen'], ['You will go to sleep tonight.', 'will happen'],
    ['A dog will drive a car.', "won't happen"], ['You will grow wings tonight.', "won't happen"], ['A pig will fly.', "won't happen"],
    ['It will rain tomorrow.', 'might happen'], ['You will have pasta for dinner.', 'might happen'], ['You will see a bird today.', 'might happen'],
  ];
  const PLACES = [
    ['in a library', ['📚', 'books'], [['🐘', 'an elephant'], ['🚒', 'a fire truck']]],
    ['at a beach', ['🏖️', 'sand'], [['⛄', 'a snowman'], ['🚜', 'a tractor']]],
    ['in a restaurant', ['🍝', 'food'], [['🐄', 'a cow'], ['🛏️', 'a bed']]],
    ['at a birthday party', ['🎂', 'a cake'], [['🦖', 'a dinosaur'], ['🦄', 'a unicorn']]],
    ['at a car wash', ['🫧', 'bubbles'], [['🐧', 'a penguin'], ['🎄', 'a Christmas tree']]],
  ];

  const chanceS1 = () => {
    const kind = pick(['words', 'words', 'likely', 'whichBag', 'place', 'certain', 'coin', 'dice']);
    if (kind === 'words') {
      const [event, right] = pick(CHANCE);
      return { prompt: event, say: `${event} Will it happen, might it happen, or won't it happen?`, words: true, layout: 'column', answer: right, choices: words(['will happen', 'might happen', "won't happen"]) };
    }
    if (kind === 'likely') {
      const [a, b] = shuffle(['red', 'blue', 'yellow', 'green', 'purple']).slice(0, 2);
      const counts = { [a]: rand(6, 9), [b]: rand(1, 2) };
      const ask = Math.random() < 0.5 ? a : b;
      return { prompt: `Pick one without looking. Is it likely or unlikely to be ${ask}?`, show: Draw.bag(counts), words: true, answer: ask === a ? 'likely' : 'unlikely', choices: words(['likely', 'unlikely']) };
    }
    if (kind === 'whichBag') {
      const amounts = shuffle([1, 3, 6]);
      const most = Math.random() < 0.5;
      const target = most ? 6 : 1;
      return { prompt: `From which group are you ${most ? 'most' : 'least'} likely to pick a ⭐?`, say: `From which group are you ${most ? 'most' : 'least'} likely to pick a star?`, answer: target,
        choices: amounts.map((s) => opt(s, Draw.cluster('⭐', s).replace('</span></span>', '</span>' + '<span>⚪</span>'.repeat(7 - s) + '</span>'), `${s} stars`)) };
    }
    if (kind === 'place') {
      const [where, [e, name], wrong] = pick(PLACES);
      return { prompt: `Which are you most likely to see ${where}?`, answer: name,
        choices: shuffle([[e, name], ...wrong]).map(([em, nm]) => pictureOpt(nm, em, nm.replace(/^an? /, ''))) };
    }
    if (kind === 'certain') {
      const [event, right] = pick([['I will see a pig fly.', 'impossible'], ['I will go to sleep tonight.', 'certain'], ['A fish will climb a tree.', 'impossible'], ['Tomorrow will come after today.', 'certain']]);
      return { prompt: `${event} Is that certain or impossible?`, words: true, answer: right, choices: words(['certain', 'impossible']) };
    }
    if (kind === 'coin') return { prompt: 'Flip a coin. How many different ways can it land?', show: big('🪙'), answer: 2, choices: nums([1, 2, 3]) };
    const n = pick([0, 7, 8, 3, 5]);
    return { prompt: `Roll a dice. Could you roll a ${n}?`, show: Draw.dice(rand(1, 6)), words: true, answer: n >= 1 && n <= 6 ? 'yes' : 'no', choices: words(['yes', 'no']) };
  };

  // ---------- Quick number facts ----------
  // Each has its own three steps for the how-tricky meter: 'little' (Easy), 'big' (Just right) and
  // 'tricky' (Tricky). The wrong answers are the usual slips: adding one instead of doubling,
  // doubling only once, or doubling instead of squaring.

  const doubles = (level) => {
    if (level === 'little') {
      const n = rand(1, 5);
      return { prompt: 'Double the dots! How many?', say: `Double ${n}. How many dots?`, show: `<div class="pieces">${Draw.dice(n)}${Draw.dice(n)}</div>`, answer: n * 2, choices: nums(threeOf(n * 2, [n + 1, n * 2 + 1])) };
    }
    const n = level === 'tricky' ? rand(11, 20) : rand(2, 10);
    if (Math.random() < 0.3) {
      // Which number was doubled?
      return { prompt: `Double what makes ${n * 2}?`, say: `What number, doubled, makes ${n * 2}?`, answer: n, choices: nums(threeOf(n, [n * 2 - n + 1, n - 1, n * 4])) };
    }
    return { prompt: `Double ${n} = ?`, say: `What is double ${n}?`, answer: n * 2, choices: nums(threeOf(n * 2, [n * 2 + 2, n * 2 - 2, n + 2])) };
  };

  const doubleDouble = (level) => {
    const n = level === 'little' ? rand(1, 3) : level === 'big' ? rand(2, 5) : rand(6, 10);
    if (level === 'little') {
      return { prompt: `Double ${n} is ${n * 2}. Now double ${n * 2}!`, say: `Double ${n} is ${n * 2}. What is double ${n * 2}?`, show: `<div class="pieces two-by-two">${Draw.dice(n)}${Draw.dice(n)}${Draw.dice(n)}${Draw.dice(n)}</div>`, answer: n * 4, choices: nums(threeOf(n * 4, [n * 2, n * 4 + 1])) };
    }
    if (level === 'tricky' && Math.random() < 0.35) {
      return { prompt: `Double, then double again, makes ${n * 4}. What did we start with?`, answer: n, choices: nums(threeOf(n, [n * 2, n + 1, n - 1])) };
    }
    return { prompt: `Double ${n}, then double again = ?`, say: `Double ${n}, then double it again. What do you get?`, answer: n * 4, choices: nums(threeOf(n * 4, [n * 2, n * 4 + 2, n * 3])) };
  };

  const SQUARE_DOTS = ['🟣', '🟠', '🔵', '🟢', '🟡'];
  const squareNumbers = (level) => {
    if (level === 'little') {
      const n = rand(2, 3);
      return { prompt: 'This is a square of dots. How many dots?', say: `${n} rows of ${n}. How many dots altogether?`, show: big(array(n, n, pick(SQUARE_DOTS))), answer: n * n, choices: nums(threeOf(n * n, [n * 2, n * n + 1])) };
    }
    if (level === 'big') {
      const n = rand(2, 5);
      return { prompt: `${n} rows of ${n} = ?`, say: `${n} rows of ${n}. How many altogether?`, show: big(array(n, n, pick(SQUARE_DOTS))), answer: n * n, choices: nums(threeOf(n * n, [n * 2, n * n + n, n * n - 1])) };
    }
    if (Math.random() < 0.35) {
      // Which one can make a square? The others are one more or one less than a square.
      const n = rand(3, 9);
      const others = shuffle([n * n + 1, n * n - 1, n * n + 2, (n + 1) * (n + 1) - 2]).slice(0, 2);
      return { prompt: 'Which number of dots can make a perfect square?', answer: n * n, choices: nums(shuffle([n * n, ...others])) };
    }
    const n = rand(4, 10);
    return { prompt: `${n} rows of ${n} = ?`, say: `${n} rows of ${n}. How many altogether?`, answer: n * n, choices: nums(threeOf(n * n, [n * 2, n * n + n, n * n - n])) };
  };

  const nearDoubles = (level) => {
    const n = level === 'little' ? rand(1, 4) : level === 'big' ? rand(3, 9) : rand(8, 15);
    const other = level === 'tricky' && Math.random() < 0.4 ? n - 1 : n + 1;
    const [a, b] = Math.random() < 0.5 ? [n, other] : [other, n];
    const answer = a + b;
    const show = level === 'little' ? `<div class="pieces">${Draw.dice(a)}${Draw.dice(b)}</div>` : '';
    return { prompt: `${a} + ${b} = ?`, say: `What is ${a} plus ${b}?`, show, answer, choices: nums(threeOf(answer, [n * 2, answer + 2, answer - 2])) };
  };

  // Friends of 20: two numbers that make 20 (Easy: friends of 10; Tricky: tens that make 100).
  const twentyFrame = (n) => `<div class="pieces">${Draw.tenFrame(Math.min(n, 10))}${Draw.tenFrame(Math.max(n - 10, 0), C.blue)}</div>`;
  const friends20 = (level) => {
    if (level === 'little') {
      const n = rand(1, 9);
      return { prompt: 'How many more to make 10?', say: `There are ${n}. How many more make 10?`, show: Draw.tenFrame(n), answer: 10 - n, choices: nums(threeOf(10 - n, [10 - n + 1, n])) };
    }
    if (level === 'tricky') {
      if (Math.random() < 0.5) {
        const t = rand(1, 9) * 10;
        return { prompt: `${t} + ? = 100`, say: `${t} plus what makes 100?`, answer: 100 - t, choices: nums(threeOf(100 - t, [100 - t + 10, 10 - t / 10, 100 - t - 10])) };
      }
      const a = rand(2, 18);
      return { prompt: `20 − ${a} = ?`, say: `20 take away ${a}`, answer: 20 - a, choices: nums(threeOf(20 - a, [20 - a + 1, 10 - (a % 10), 20 - a - 1])) };
    }
    const a = rand(1, 19);
    if (Math.random() < 0.35) {
      const right = `${a} + ${20 - a}`;
      return { prompt: 'Which two numbers make 20?', words: true, answer: right, choices: words(threeOf(right, [`${a} + ${19 - a}`, `${a} + ${21 - a}`, `${a} + ${Math.abs(10 - a)}`])) };
    }
    return { prompt: `${a} + ? = 20`, say: `${a} plus what makes 20?`, show: Math.random() < 0.5 ? twentyFrame(a) : '', answer: 20 - a,
      choices: nums(threeOf(20 - a, [20 - a + 1, 20 - a - 1, 10 - (a % 10)])) };
  };

  // Ten more, ten less: only the tens change.
  const tenMoreLess = (level) => {
    const more = Math.random() < 0.5;
    const n = level === 'little' ? (more ? rand(1, 9) : rand(11, 19)) : level === 'big' ? rand(11, 89) : rand(101, 989);
    if (level === 'tricky' && Math.random() < 0.35) {
      // A hundred more or less.
      const m = more ? n : n + 100;
      const answer = more ? m + 100 : m - 100;
      return { prompt: `What is 100 ${more ? 'more' : 'less'} than ${m}?`, answer, choices: nums(threeOf(answer, [more ? m + 10 : m - 10, more ? m + 1 : m - 1])) };
    }
    const answer = more ? n + 10 : n - 10;
    const show = level === 'little' ? tensSticks(Math.floor(n / 10), n % 10) : '';
    return { prompt: `What is 10 ${more ? 'more' : 'less'} than ${n}?`, say: `What is ten ${more ? 'more' : 'less'} than ${n}?`, show, answer,
      choices: nums(threeOf(answer, [more ? n + 1 : n - 1, more ? n : n + 10, more ? answer + 1 : answer - 1])) };
  };

  // Halves: share into two equal parts.
  const HALF_THINGS = ['🍓', '🍪', '🧁', '⭐', '🐟', '🎈'];
  const halving = (level) => {
    if (level === 'little') {
      const n = rand(1, 5) * 2;
      return { prompt: 'Share between 2. How many each?', say: `Share ${n} between two. How many does each one get?`, show: Draw.row(pick(HALF_THINGS), n), answer: n / 2, choices: nums(threeOf(n / 2, [n, n / 2 + 1])) };
    }
    if (level === 'tricky') {
      // Half of a tens number, or a two-digit number with even tens and ones.
      const n = Math.random() < 0.5 ? rand(1, 10) * 10 * 2 : rand(1, 4) * 20 + rand(1, 4) * 2;
      const answer = n / 2;
      return { prompt: `Half of ${n} = ?`, say: `What is half of ${n}?`, answer, choices: nums(threeOf(answer, [answer + 10, answer + 1, n - 2])) };
    }
    const n = rand(2, 10) * 2;
    if (Math.random() < 0.3) return { prompt: `Half of what is ${n / 2}?`, say: `${n / 2} is half of what number?`, answer: n, choices: nums(threeOf(n, [n / 2 + 1, n + 2, n - 2])) };
    return { prompt: `Half of ${n} = ?`, say: `What is half of ${n}?`, answer: n / 2, choices: nums(threeOf(n / 2, [n / 2 + 1, n / 2 - 1, n - 2])) };
  };

  // The add 9 trick: add 10, then take 1 away.
  const addNine = (level) => {
    if (level === 'little') {
      const n = rand(1, 9);
      return { prompt: `9 + ${n} = ?`, say: `9 plus ${n}. Fill the ten first!`, show: `<div class="pieces">${Draw.tenFrame(9)}${Draw.tenFrame(n, C.blue)}</div>`, answer: 9 + n,
        choices: nums(threeOf(9 + n, [10 + n, 8 + n])) };
    }
    if (level === 'big' && Math.random() < 0.3) {
      const n = rand(2, 9);
      return { prompt: `${n} + 9 is the same as ${n} + 10 − ?`, say: `${n} plus 9 is the same as ${n} plus 10, take away what?`, answer: 1, choices: nums([0, 1, 2]) };
    }
    const nine = level === 'tricky' ? pick([9, 19, 29]) : 9;
    const n = level === 'tricky' ? rand(12, 59) : rand(2, 9);
    const [a, b] = Math.random() < 0.5 ? [nine, n] : [n, nine];
    const answer = a + b;
    return { prompt: `${a} + ${b} = ?`, say: `What is ${a} plus ${b}?`, answer, choices: nums(threeOf(answer, [answer + 1, answer - 1, answer + 10])) };
  };

  // =====================================================================
  // Add them to the groups
  // =====================================================================

  const S1 = {
    'big-numbers':     { title: 'Big Numbers',         emoji: '💯', make: bigNumbers,   goal: 'Use counting sequences of ones with two-digit numbers and beyond · Use counting sequences of ones and tens flexibly' },
    'tens-ones':       { title: 'Tens & Ones',         emoji: '🧮', make: tensOnes,     goal: 'Represent the structure of groups of ten in whole numbers · Form, regroup and rename three-digit numbers' },
    'number-line':     { title: 'Number Line',         emoji: '📍', make: numberLine,   goal: 'Represent numbers on a line' },
    'skip-counting':   { title: 'Skip Counting',       emoji: '🦘', make: skipCounting, goal: 'Use skip counting patterns · Count in multiples using rhythmic and skip counting · Continue and create number patterns' },
    'number-bonds':    { title: 'Make Ten',            emoji: '🔟', make: numberBonds,  goal: 'Recognise and recall number bonds up to ten' },
    'add-subtract':    { title: 'Add & Take Away',     emoji: '➕', make: addSubtract,  goal: 'Use advanced count-by-one strategies · Use flexible strategies to solve addition and subtraction · Represent and reason about additive relations' },
    'tens-jumps':      { title: 'Jump by Tens',        emoji: '🐸', make: tensJumps,    goal: 'Form multiples of ten when adding and subtracting two-digit numbers' },
    'equality':        { title: 'Same Both Sides',     emoji: '⚖️', make: equality,     goal: 'Represent equality · Use knowledge of equality to solve related problems' },
    'multiply-groups': { title: 'Groups Of',           emoji: '✖️', make: multiplyGroups, goal: 'Model and use equal groups to represent multiplication · Represent and explain multiplication as combining equal groups' },
    'share-divide':    { title: 'Share It Out',        emoji: '➗', make: shareDivide,  goal: 'Recognise and represent division · Represent multiplication and division problems' },
    'double-half':     { title: 'Double & Half',       emoji: '🪞', make: doubleHalf,   goal: 'Model doubling and halving with fractions' },
    'doubles':         { title: 'Doubles',             emoji: '👯', make: doubles,      levels: ['little', 'big', 'tricky'], goal: 'Recall doubles to 20 and beyond as quick number facts' },
    'near-doubles':    { title: 'Nearly Doubles',      emoji: '🤝', make: nearDoubles,  levels: ['little', 'big', 'tricky'], goal: 'Use doubles to add numbers that are one apart' },
    'double-double':   { title: 'Double Double',       emoji: '🔁', make: doubleDouble, levels: ['little', 'big', 'tricky'], goal: 'Double a doubled number (the same as times 4)' },
    'square-numbers':  { title: 'Make a Square',       emoji: '🟪', make: squareNumbers, levels: ['little', 'big', 'tricky'], goal: 'Find square numbers using square arrays (a challenge beyond Stage 1)' },
    'friends-20':      { title: 'Friends of 20',       emoji: '🤗', make: friends20,    levels: ['little', 'big', 'tricky'], goal: 'Recall number bonds to 20 (and tens that make 100)' },
    'ten-more-less':   { title: 'Ten More, Ten Less',  emoji: '🪜', make: tenMoreLess,  levels: ['little', 'big', 'tricky'], goal: 'Find ten more and ten less than a number' },
    'halving':         { title: 'Halves',              emoji: '✂️', make: halving,      levels: ['little', 'big', 'tricky'], goal: 'Halve numbers to 20 and beyond as quick number facts' },
    'add-nine':        { title: 'The Add 9 Trick',     emoji: '9️⃣', make: addNine,      levels: ['little', 'big', 'tricky'], goal: 'Add 9 by adding 10 and taking 1 away' },
    'data-s1':         { title: 'Tally & Graph',       emoji: '📊', make: dataS1,       goal: 'Ask questions and gather data · Create displays of data and interpret them · Represent data with objects and drawings' },
    'chance-s1':       { title: 'Will It Happen?',     emoji: '🎲', make: chanceS1,     goal: 'Identify and describe activities that involve chance · Identify and describe possible outcomes' },
    'measure-units':   { title: 'Measure with Blocks', emoji: '🟧', make: measureUnits, goal: 'Measure the lengths of objects using uniform informal units · Compare lengths using uniform informal units' },
    'order-lengths':   { title: 'Longest to Shortest', emoji: '🐍', make: orderLengths, goal: 'Compare and order lengths using appropriate uniform informal units' },
    'ruler':           { title: 'Ruler Time',          emoji: '📏', make: rulerSkill,   goal: 'Recognise and use formal units to measure the lengths of objects' },
    'halves-quarters': { title: 'Halves & Quarters',   emoji: '🥖', make: halvesQuarters, goal: 'Subdivide lengths to find halves and quarters' },
    'eighths':         { title: 'Fold It Up',          emoji: '🎀', make: eighths,      goal: 'Repeatedly halve lengths to form eighths' },
    'find-the-way':    { title: 'Find the Way',        emoji: '🧭', make: findTheWay,   goal: 'Follow directions to familiar locations' },
    'shape-sorter':    { title: 'Shape Detective',     emoji: '🔷', make: shapeSorter,  goal: 'Recognise and classify shapes using obvious features' },
    'shape-puzzles':   { title: 'Shape Puzzles',       emoji: '🧩', make: shapePuzzles, goal: 'Represent, combine and separate two-dimensional shapes' },
    'turns':           { title: 'Turn Around',         emoji: '🔄', make: turns,        goal: 'Identify and describe the orientation of shapes using quarter turns' },
    'slide-flip':      { title: 'Slide or Flip',       emoji: '🪞', make: slideFlip,    goal: 'Transform shapes with slides and reflections' },
    'tile-it':         { title: 'Tile It',             emoji: '🟩', make: tileIt,       goal: 'Measure areas using uniform informal units · Indirectly compare area' },
    'rows-columns':    { title: 'Rows & Columns',      emoji: '🔲', make: rowsColumns,  goal: 'Compare rectangular areas using uniform square units in rows and columns' },
    'solid-names':     { title: 'Name the Solid',      emoji: '🧊', make: solidNames,   goal: 'Recognise familiar three-dimensional objects' },
    'solid-features':  { title: 'Faces & Corners',     emoji: '🎲', make: solidFeatures, goal: 'Describe the features of three-dimensional objects · Sort and describe three-dimensional objects' },
    'cube-builder':    { title: 'Cube Builder',        emoji: '🧱', make: cubeBuilder,  goal: 'Construct volumes using cubes · Compare volumes using uniform informal units' },
    'fill-pour':       { title: 'Fill & Pour',         emoji: '🫖', make: fillPour,     goal: 'Measure and compare the capacities of containers by filling · Compare containers by filling and packing' },
    'pack-box':        { title: 'Pack the Box',        emoji: '📦', make: packBox,      goal: 'Measure the internal volume (capacity) of containers by packing' },
    'balance':         { title: 'Balance It',          emoji: '⚖️', make: balanceSkill, goal: 'Investigate mass using an equal-arm balance · Compare the masses of objects using an equal-arm balance' },
    'time-units':      { title: 'How Long?',           emoji: '⏱️', make: timeUnits,    goal: 'Describe duration using units of time' },
    'months':          { title: 'Months of the Year',  emoji: '🗓️', make: months,       goal: 'Name and order the cycle of months' },
    'half-past':       { title: 'Half Past',           emoji: '🕧', make: () => clockQuestion([0, 30, 30]), goal: 'Tell time to the half-hour' },
    'quarter-past':    { title: 'Quarter Past & To',   emoji: '🕒', make: () => clockQuestion([15, 45, 15, 45, 30]), goal: 'Tell time to the quarter-hour using the language of past and to' },
  };
  Object.entries(S1).forEach(([id, skill]) => {
    Topics.SKILLS[id] = { ...skill, stage: 'S1', make: (level) => { T = level === 'tricky'; try { return skill.make(level); } finally { T = false; } } };
  });

  Topics.area('how-many').s1 = ['big-numbers', 'tens-ones', 'number-line', 'skip-counting'];
  Topics.area('put-together').s1 = ['number-bonds', 'add-subtract', 'tens-jumps', 'equality', 'doubles', 'near-doubles', 'double-double', 'square-numbers', 'friends-20', 'ten-more-less', 'halving', 'add-nine'];
  Topics.area('patterns-sharing').s1 = ['multiply-groups', 'share-divide', 'double-half'];
  Topics.area('graphs-guessing').s1 = ['data-s1', 'chance-s1'];
  Topics.area('long-short').s1 =['measure-units', 'order-lengths', 'ruler', 'halves-quarters', 'eighths', 'find-the-way'];
  Topics.area('flat-shapes').s1 = ['shape-sorter', 'shape-puzzles', 'turns', 'slide-flip', 'tile-it', 'rows-columns'];
  Topics.area('solid-shapes').s1 = ['solid-names', 'solid-features', 'cube-builder', 'fill-pour', 'pack-box'];
  Topics.area('heavy-time').s1 = ['balance', 'time-units', 'months', 'half-past', 'quarter-past'];
})();
