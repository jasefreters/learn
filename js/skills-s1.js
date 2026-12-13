// Stage 1 (Years 1–2) challenges, added to the same kid-friendly groups as ES1.
// They're harder, so they mostly ignore the Little/Big level, except where an easier
// version makes sense.

(() => {
  const { rand, pick, shuffle, withDistractors, numbersNear } = Learn;
  const C = Draw.COLOURS;
  const COLOUR_NAMES = Object.keys(C);
  const INK = '#2d2a4a';

  const opt = (key, html, label = String(key)) => ({ key, html, label });
  const numOpts = (n, min, max, count = 3) => numbersNear(n, min, max, count).map((x) => opt(x, String(x)));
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
  const ruler = (cm, colour) => {
    const step = 20;
    let ticks = '';
    for (let i = 0; i <= 12; i++) {
      const x = 10 + i * step;
      ticks += `<line x1="${x}" y1="40" x2="${x}" y2="52" stroke="${INK}" stroke-width="2"/><text x="${x}" y="68" font-size="12" text-anchor="middle" fill="${INK}">${i}</text>`;
    }
    return svg(270, 76,
      `<rect x="10" y="8" width="${cm * step}" height="22" rx="6" fill="${colour}" stroke="${INK}" stroke-width="2"/>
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
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
      body += `<rect x="${6 + j * 16}" y="${6 + i * 16}" width="16" height="16" fill="${colour}" stroke="${INK}" stroke-width="1.5"/>`;
    }
    return svg(100, 100, body);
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
    const n = rand(2, 10);
    const unit = pick(['block', 'clip']);
    const name = unit === 'clip' ? 'paper clips' : 'blocks';
    if (Math.random() < 0.6) {
      return { prompt: `How many ${name} long is the ribbon?`, show: measured(n, pick(RIBBON_COLOURS), unit), answer: n, choices: numOpts(n, 1, 10) };
    }
    const lens = distinct(3, 2, 10);
    const target = lens[0];
    return {
      prompt: `Which ribbon is ${target} blocks long?`, show: `<div class="ref">${unitRow(target)}</div>`, layout: 'column', answer: target,
      choices: shuffle(lens).map((l, i) => opt(l, ribbon(l, RIBBON_COLOURS[i]), `ribbon ${i + 1}`)),
    };
  };

  const orderLengths = () => {
    const names = shuffle([['🐍', 'snake'], ['🐛', 'caterpillar'], ['🪱', 'worm'], ['🦎', 'lizard']]).slice(0, 3);
    const lens = distinct(3, 2, 10);
    const kind = pick(['longest', 'shortest', 'difference']);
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
    const want = pick(['one half', 'one quarter']);
    const options = shuffle([['half', pieces(2, 1)], ['quarter', pieces(4, 1)], ['third', pieces(3, 1)]]);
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
      const options = shuffle([[8, pieces(8, 1)], [6, pieces(6, 1)], [4, pieces(4, 1)]]);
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
    const cells = shuffle(WEATHER).slice(0, 6); // 2 rows × 3 columns
    const at = (r, c) => cells[r * 3 + c];
    const r = rand(0, 1);
    const c = rand(0, 2);
    const vertical = r === 0 ? ['above', at(1, c)] : ['below', at(0, c)];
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
        choices: withDistractors(target, names, 4).map((s, i) => opt(s, shape(s, C[colours[i]]), s)),
      };
    }
    if (kind === 'sides') {
      const target = pick(['pentagon', 'hexagon', 'octagon', 'triangle']);
      return {
        prompt: `Which shape has ${SIDES[target]} sides?`, answer: target,
        choices: shuffle(withDistractors(target, names.filter((n) => SIDES[n] !== SIDES[target]), 3)).map((s, i) => opt(s, shape(s, C[colours[i]]), s)),
      };
    }
    const s = pick(names);
    return {
      prompt: kind === 'corners' ? 'How many corners?' : 'How many sides?', show: shape(s, C[colours[0]], { rotate: pick([0, 0, 15, -20]) }),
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
        answer: p.makes, choices: withDistractors(p.makes, wholes, 3).map((s) => opt(s, shape(s, colour), s)),
      };
    }
    const cut = pick([['square', 'triangles', 'rightTriangle'], ['circle', 'half circles', 'semicircle'], ['rectangle', 'squares', 'square']]);
    const options = shuffle(['rightTriangle', 'semicircle', 'square']);
    return {
      prompt: `Cut the ${cut[0]} in half. What shapes do you get?`, show: shape(cut[0], colour),
      answer: cut[2], choices: options.map((s) => opt(s, shape(s, colour, { scale: 0.7 }), s)),
    };
  };

  const TURNS = { 90: 'a quarter turn', 180: 'a half turn', 360: 'a full turn' };

  const turns = () => {
    const colour = C[pick(COLOUR_NAMES)];
    if (Math.random() < 0.5) {
      const deg = pick([90, 180, 360]);
      return {
        prompt: 'How far did the arrow turn?', words: true,
        show: `<div class="pieces">${shape('arrow', colour)}<span class="plus">➡️</span>${shape('arrow', colour, { rotate: deg === 360 ? 0 : deg })}</div>`,
        answer: deg, choices: [90, 180, 360].map((d) => opt(d, TURNS[d])),
      };
    }
    const dir = pick(['clockwise', 'anti-clockwise']);
    const want = dir === 'clockwise' ? 90 : 270;
    return {
      prompt: `Turn the arrow a quarter turn ${dir}. Which shows it?`, show: shape('arrow', colour),
      answer: want, choices: shuffle([90, 180, 270]).map((d) => opt(d, shape('arrow', colour, { rotate: d }), 'an arrow')),
    };
  };

  const slideFlip = () => {
    const colour = C[pick(COLOUR_NAMES)];
    const s = pick(['boot', 'rightTriangle']);
    if (Math.random() < 0.5) {
      const flipped = Math.random() < 0.5;
      return {
        prompt: 'Was it a slide or a flip?', words: true,
        show: `<div class="pieces">${shape(s, colour)}<span class="plus">➡️</span>${shape(s, colour, { flip: flipped })}</div>`,
        answer: flipped ? 'flip' : 'slide', choices: [opt('slide', 'slide'), opt('flip', 'flip')],
      };
    }
    return {
      prompt: 'Which one shows it flipped?', show: shape(s, colour),
      answer: 'flip', choices: shuffle([
        opt('flip', shape(s, colour, { flip: true }), 'a shape'),
        opt('slide', shape(s, colour), 'a shape'),
        opt('turn', shape(s, colour, { rotate: 90 }), 'a shape'),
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
      const k = rand(4, 12);
      return { prompt: 'How many tiles cover this shape?', show: Draw.squares(blob(k), C[pick(COLOUR_NAMES)]), answer: k, choices: numOpts(k, 3, 14) };
    }
    const sizes = distinct(3, 4, 12);
    const most = Math.random() < 0.5;
    return {
      prompt: most ? 'Which covers the most tiles?' : 'Which covers the fewest tiles?', answer: (most ? Math.max : Math.min)(...sizes),
      choices: sizes.map((k) => opt(k, Draw.squares(blob(k), C[pick(COLOUR_NAMES)]), `${k} tiles`)),
    };
  };

  const rowsColumns = () => {
    const kind = pick(['count', 'count', 'rows', 'bigger']);
    const r = rand(2, 5);
    const c = rand(2, 5);
    if (kind === 'count') return { prompt: 'How many squares?', say: `${r} rows of ${c}. How many squares?`, show: grid(r, c, C[pick(COLOUR_NAMES)]), answer: r * c, choices: numOpts(r * c, 4, 25) };
    if (kind === 'rows') return { prompt: 'How many rows?', show: grid(r, c, C[pick(COLOUR_NAMES)]), answer: r, choices: numOpts(r, 1, 6) };
    const shapes = [];
    while (shapes.length < 3) {
      const g = [rand(2, 5), rand(2, 5)];
      if (!shapes.some(([a, b]) => a * b === g[0] * g[1])) shapes.push(g);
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
      answer: target, choices: withDistractors(target, all, 3).map((s) => opt(s, nameOf(s))),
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
      return { prompt: 'Which one has no flat faces?', answer: 'sphere', choices: solidOpts(shuffle(['sphere', ...shuffle(['cube', 'cylinder', 'cone', 'pyramid']).slice(0, 2)])) };
    }
    if (kind === 'point') {
      const target = pick(['cone', 'pyramid']);
      return { prompt: 'Which one has a point at the top?', answer: target, choices: solidOpts(shuffle([target, ...shuffle(['cube', 'cylinder', 'sphere', 'prism']).slice(0, 2)])) };
    }
    return { prompt: 'Which one can stack AND roll?', answer: 'cylinder', choices: solidOpts(shuffle(['cylinder', 'sphere', 'cube'])) };
  };

  const cubeBuilder = () => {
    const build = () => [...Array(rand(2, 4))].map(() => rand(1, 4));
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
      const n = rand(2, 9);
      return {
        prompt: `How many cups fill the ${name}?`, show: `<div class="compare-rows"><div>${e} = ${'☕'.repeat(n)}</div></div>`,
        answer: n, choices: numOpts(n, 1, 10),
      };
    }
    if (kind === 'more') {
      const [[e1, n1], [e2, n2], [e3, n3]] = shuffle(POURERS).slice(0, 3);
      const cups = distinct(3, 2, 9);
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
    const kind = pick(['cubes', 'cubes', 'order', 'compare']);
    if (kind === 'cubes') {
      const [e, name] = pick(THINGS);
      const n = rand(2, 9);
      return {
        prompt: `How many cubes balance the ${name}?`, show: balance(e, n), answer: n, choices: numOpts(n, 1, 10),
      };
    }
    const [a, b, c] = shuffle(THINGS).slice(0, 3);
    if (kind === 'compare') {
      const [na, nb] = distinct(2, 2, 9);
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
      const others = shuffle(units.filter((u) => u.replace(/s$/, '') !== base)).slice(0, 2).map((u) => `${n} ${u}`);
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
    const kind = pick(['after', 'before', 'first', 'count', 'summer']);
    const i = rand(0, 11);
    const others = (right) => shuffle(MONTHS.filter((m) => m !== right)).slice(0, 2);
    if (kind === 'count') return { prompt: 'How many months are in a year?', answer: 12, choices: [7, 10, 12].map((n) => opt(n, String(n))) };
    if (kind === 'first') return { prompt: 'Which month is first in the year?', words: true, answer: 'January', choices: wordOpts('January', others('January')) };
    if (kind === 'summer') {
      const right = pick(['December', 'January', 'February']);
      return { prompt: 'Which month is in summer here?', say: 'In Australia, which month is in summer?', show: '<div class="emo-big">🏖️</div>', words: true, answer: right,
        choices: wordOpts(right, shuffle(['May', 'June', 'July', 'August']).slice(0, 2)) };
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
    while (times.length < 3) {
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
  // How Many? — Stage 1 (Representing whole numbers)
  // =====================================================================

  const bigNumbers = () => {
    const kind = pick(['after', 'before', 'tens', 'between', 'biggest']);
    if (kind === 'after') { const n = rand(19, 119); return { prompt: `What comes after ${n}?`, show: Draw.track([n - 1, n, '?']), answer: n + 1, choices: numOpts(n + 1, 10, 130) }; }
    if (kind === 'before') { const n = rand(21, 120); return { prompt: `What comes before ${n}?`, show: Draw.track(['?', n, n + 1]), answer: n - 1, choices: numOpts(n - 1, 10, 130) }; }
    if (kind === 'tens') {
      const start = rand(1, 50);
      const up = Math.random() < 0.6;
      const seq = up ? [start, start + 10, start + 20] : [start + 40, start + 30, start + 20];
      const answer = up ? start + 30 : start + 10;
      return { prompt: up ? 'Count by tens. What comes next?' : 'Count back by tens. What comes next?', show: Draw.track([...seq, '?']), answer,
        choices: shuffle([answer, answer + 1, up ? answer + 10 : answer - 1]).map((x) => opt(x, String(x))) };
    }
    if (kind === 'between') { const n = rand(20, 98); return { prompt: `What number is between ${n - 1} and ${n + 1}?`, answer: n, choices: numOpts(n, 10, 120) }; }
    const nums = distinct(3, 20, 99);
    return { prompt: 'Which is the biggest number?', answer: Math.max(...nums), choices: nums.map((x) => opt(x, String(x))) };
  };

  const tensSticks = (tens, ones, hundreds = 0) => `<div class="mab">${'<span class="flat"></span>'.repeat(hundreds)}${'<span class="long"></span>'.repeat(tens)}<span class="ones">${'<span class="one"></span>'.repeat(ones)}</span></div>`;

  // The answer plus two different wrong ones (tries the tricky mistakes first, then fills in).
  const threeOf = (answer, tricky, extra) => {
    const out = [answer];
    [...tricky, ...extra].forEach((x) => { if (out.length < 3 && !out.includes(x)) out.push(x); });
    return shuffle(out);
  };

  const tensOnes = () => {
    const kind = pick(['read', 'read', 'howmanytens', 'regroup', 'hundreds']);
    const t = rand(1, 9);
    const o = rand(0, 9);
    if (kind === 'read') {
      const n = t * 10 + o;
      return { prompt: 'What number is this?', say: 'Each stick is ten. Each little cube is one. What number is this?', show: tensSticks(t, o), answer: n,
        choices: threeOf(n, [o * 10 + t, n + 1], [n + 10, n - 1, n + 2]).map((x) => opt(x, String(x))) };
    }
    if (kind === 'howmanytens') return { prompt: `How many tens are in ${t * 10 + o}?`, answer: t, choices: numOpts(t, 1, 9) };
    if (kind === 'regroup') {
      const ones = rand(11, 29);
      const tens = Math.floor(ones / 10);
      const left = ones % 10;
      const words = (a, b) => `${a} tens and ${b} ones`;
      return { prompt: `${ones} ones is the same as…`, say: `${ones} ones is the same as how many tens and ones?`, words: true,
        answer: words(tens, left), choices: threeOf(words(tens, left), [words(left, tens), words(tens + 1, left)], [words(tens, left + 1), words(tens - 1, left)]).map((w) => opt(w, w)) };
    }
    const h = rand(1, 3);
    const n = h * 100 + t * 10 + o;
    return { prompt: 'What number is this?', say: 'Each flat is one hundred. Each stick is ten. Each cube is one. What number is this?', show: tensSticks(t, o, h), answer: n,
      choices: threeOf(n, [h * 100 + o * 10 + t, n + 100], [n + 10, n + 1]).map((x) => opt(x, String(x))) };
  };

  const numberLine = () => {
    const by = pick([1, 10]);
    const max = by === 1 ? 20 : 100;
    const step = by === 1 ? 2 : 10;
    const target = by === 1 ? rand(1, 19) : rand(1, 9) * 10;
    const ticks = [];
    for (let v = 0; v <= max; v += by === 1 ? 1 : 10) ticks.push(v);
    const x = (v) => 10 + (v / max) * 280;
    const body = ticks.map((v) => `<line x1="${x(v)}" y1="30" x2="${x(v)}" y2="${v % step === 0 ? 44 : 38}" stroke="${INK}" stroke-width="2"/>${v % step === 0 && v !== target ? `<text x="${x(v)}" y="60" font-size="11" text-anchor="middle" fill="${INK}">${v}</text>` : ''}`).join('');
    return {
      prompt: 'What number is the arrow pointing to?',
      show: svg(300, 66, `<line x1="10" y1="34" x2="290" y2="34" stroke="${INK}" stroke-width="3"/>${body}<text x="${x(target)}" y="24" font-size="22" text-anchor="middle">⬇️</text>`, 'pic measure'),
      answer: target, choices: shuffle([target, target + by, target - by].filter((v) => v >= 0 && v <= max).concat(target + 2 * by).slice(0, 3)).map((v) => opt(v, String(v))),
    };
  };

  const skipCounting = () => {
    const by = pick([2, 5, 10, 3]);
    if (Math.random() < 0.3) {
      const pairs = rand(2, 6);
      return { prompt: 'Count the socks by twos. How many socks?', show: `<div class="things">${'<span>🧦🧦</span>'.repeat(pairs)}</div>`, answer: pairs * 2, choices: numOpts(pairs * 2, 2, 14) };
    }
    const start = by === 3 ? 0 : pick([0, by, by * 2, 1]);
    const seq = [0, 1, 2, 3].map((i) => start + i * by);
    const gap = rand(1, 3);
    const answer = seq[gap];
    seq[gap] = '?';
    return { prompt: `Counting by ${by}s. Which number is missing?`, say: `Counting by ${by}s. ${seq.map((v) => (v === '?' ? 'blank' : v)).join(', ')}. Which number is missing?`,
      show: Draw.track(seq), answer, choices: shuffle([answer, answer + 1, answer - 1 >= 0 ? answer - 1 : answer + 2]).map((v) => opt(v, String(v))) };
  };

  // =====================================================================
  // Put Together & Take Apart — Stage 1
  // =====================================================================

  const numberBonds = () => {
    const kind = pick(['missing', 'missing', 'pair', 'tenframe']);
    if (kind === 'tenframe') { const n = rand(1, 9); return { prompt: 'How many more to make 10?', show: Draw.tenFrame(n), answer: 10 - n, choices: numOpts(10 - n, 0, 10) }; }
    if (kind === 'pair') {
      const a = rand(1, 9);
      const wrong = [[a, 9 - a], [a + 1 > 9 ? a - 1 : a + 1, 10 - a]].map(([x, y]) => `${x} + ${y}`);
      return { prompt: 'Which pair makes 10?', words: true, answer: `${a} + ${10 - a}`, choices: wordOpts(`${a} + ${10 - a}`, wrong) };
    }
    const total = rand(6, 10);
    const a = rand(1, total - 1);
    return { prompt: `${a} + ? = ${total}`, say: `${a} plus what makes ${total}?`, answer: total - a, choices: numOpts(total - a, 0, 10) };
  };

  const STORY = [['🍎', 'apples'], ['🐟', 'fish'], ['🎈', 'balloons'], ['🍪', 'cookies'], ['🚗', 'cars']];

  const addSubtract = () => {
    const kind = pick(['add', 'sub', 'storyAdd', 'storySub', 'countOn']);
    if (kind === 'add') { const a = rand(5, 15); const b = rand(2, 9); return { prompt: `${a} + ${b} = ?`, say: `${a} plus ${b}`, answer: a + b, choices: numOpts(a + b, 5, 25) }; }
    if (kind === 'sub') { const a = rand(10, 20); const b = rand(2, 9); return { prompt: `${a} − ${b} = ?`, say: `${a} take away ${b}`, answer: a - b, choices: numOpts(a - b, 0, 20) }; }
    if (kind === 'countOn') { const a = rand(8, 18); const b = rand(2, 4); return { prompt: `Start at ${a} and count on ${b}.`, show: Draw.track([a, '…', '?']), answer: a + b, choices: numOpts(a + b, 5, 25) }; }
    const [e, name] = pick(STORY);
    const a = rand(6, 14);
    const b = rand(2, 6);
    if (kind === 'storyAdd') return { prompt: `Sam has ${a} ${name}. Mia gives Sam ${b} more. How many now?`, show: `<div class="emo-big">${e}</div>`, answer: a + b, choices: numOpts(a + b, 5, 25) };
    return { prompt: `There are ${a} ${name}. ${b} go away. How many are left?`, show: `<div class="emo-big">${e}</div>`, answer: a - b, choices: numOpts(a - b, 0, 20) };
  };

  const tensJumps = () => {
    const kind = pick(['plus10', 'minus10', 'plustens', 'nextten']);
    const n = rand(11, 79);
    if (kind === 'plus10') return { prompt: `${n} + 10 = ?`, say: `${n} plus 10`, answer: n + 10, choices: shuffle([n + 10, n + 1, n + 11]).map((v) => opt(v, String(v))) };
    if (kind === 'minus10') return { prompt: `${n + 10} − 10 = ?`, say: `${n + 10} take away 10`, answer: n, choices: shuffle([n, n + 9, n - 10 > 0 ? n - 10 : n + 20]).map((v) => opt(v, String(v))) };
    if (kind === 'plustens') { const t = rand(2, 3) * 10; return { prompt: `${n} + ${t} = ?`, say: `${n} plus ${t}`, answer: n + t, choices: shuffle([n + t, n + t / 10, n + t + 10]).map((v) => opt(v, String(v))) }; }
    const up = Math.ceil((n + 1) / 10) * 10;
    return { prompt: `${n} + ? = ${up}`, say: `${n} plus what makes ${up}?`, answer: up - n, choices: numOpts(up - n, 1, 10) };
  };

  const equality = () => {
    const kind = pick(['missing', 'which', 'truefalse']);
    const a = rand(2, 9);
    const b = rand(2, 9);
    const total = a + b;
    if (kind === 'missing') {
      const c = rand(1, total - 1);
      return { prompt: `${a} + ${b} = ${c} + ?`, say: `${a} plus ${b} is the same as ${c} plus what?`, answer: total - c, choices: numOpts(total - c, 0, 18) };
    }
    if (kind === 'which') {
      const c = rand(1, total - 1);
      const right = `${c} + ${total - c}`;
      return { prompt: `Which is the same as ${a} + ${b}?`, words: true, answer: right, choices: wordOpts(right, [`${c} + ${total - c + 1}`, `${c + 1} + ${total - c + 1}`]) };
    }
    const fair = Math.random() < 0.5;
    const c = rand(1, total - 1);
    const d = fair ? total - c : total - c + pick([1, -1, 2]);
    return { prompt: `Is this true? ${a} + ${b} = ${c} + ${d}`, say: `Is this true? ${a} plus ${b} equals ${c} plus ${d}`, words: true,
      answer: fair ? 'true' : 'false', choices: [opt('true', 'true'), opt('false', 'false')] };
  };

  // =====================================================================
  // Patterns & Sharing — Stage 1 (multiplication, division, halves)
  // =====================================================================

  const array = (r, c, e) => `<div class="array" style="grid-template-columns:repeat(${c}, 1fr)">${`<span>${e}</span>`.repeat(r * c)}</div>`;
  const GROUPABLE = ['🍎', '⭐', '🐞', '🍓', '🧁', '🌸'];

  const multiplyGroups = () => {
    const e = pick(GROUPABLE);
    const k = rand(2, 5);
    const m = pick([2, 3, 5, 10].filter((x) => x * k <= 30));
    const kind = pick(['groups', 'array', 'sentence']);
    if (kind === 'groups') return { prompt: `${k} groups of ${m}. How many altogether?`, show: `<span class="groups">${`<span class="grp">${e.repeat(m)}</span>`.repeat(k)}</span>`, answer: k * m, choices: numOpts(k * m, 2, 50) };
    if (kind === 'array') {
      const cols = rand(2, 6);
      return { prompt: `${k} rows of ${cols}. How many?`, show: array(k, cols, e), answer: k * cols, choices: numOpts(k * cols, 2, 40) };
    }
    const right = `${k} × ${m}`;
    return { prompt: `Which matches ${k} groups of ${m}?`, words: true, answer: right, choices: wordOpts(right, [`${k} + ${m}`, `${m} − ${k}`]) };
  };

  const shareDivide = () => {
    const e = pick(['🍪', '🍬', '🍓', '⚽']);
    const groups = rand(2, 5);
    const each = rand(2, 5);
    const total = groups * each;
    if (Math.random() < 0.5) {
      return { prompt: `Share ${total} between ${groups} friends. How many each?`, show: Draw.row(e, total), answer: each, choices: numOpts(each, 1, 10) };
    }
    return { prompt: `${total} ${e} in groups of ${each}. How many groups?`, say: `Put ${total} in groups of ${each}. How many groups?`, show: Draw.row(e, total), answer: groups, choices: numOpts(groups, 1, 10) };
  };

  const doubleHalf = () => {
    const kind = pick(['double', 'half', 'halfShape', 'doubleDice']);
    if (kind === 'double') { const n = rand(2, 10); return { prompt: `Double ${n} = ?`, say: `What is double ${n}?`, answer: n * 2, choices: numOpts(n * 2, 2, 22) }; }
    if (kind === 'half') { const n = rand(1, 10) * 2; return { prompt: `Half of ${n} = ?`, say: `What is half of ${n}?`, answer: n / 2, choices: numOpts(n / 2, 1, 12) }; }
    if (kind === 'doubleDice') { const n = rand(1, 6); return { prompt: 'Double the dice! How many dots?', show: `<div class="pieces">${Draw.dice(n)}${Draw.dice(n)}</div>`, answer: n * 2, choices: numOpts(n * 2, 2, 12) }; }
    const options = shuffle([['half', pieces(2, 1, C.green)], ['notHalf', pieces(3, 1, C.green)], ['notHalf2', pieces(4, 3, C.green)]]);
    return { prompt: 'Which shows one half?', layout: 'column', answer: 'half', choices: options.map(([k, html], i) => opt(k, html, `bar ${i + 1}`)) };
  };

  // =====================================================================
  // Graphs & Guessing — Stage 1 (data and chance)
  // =====================================================================

  // Tally marks: bundles of five (four lines with a line across) then the leftovers.
  const tally = (n) => `<span class="tally">${'<span class="five">||||</span>'.repeat(Math.floor(n / 5))}${n % 5 ? `<span>${'|'.repeat(n % 5)}</span>` : ''}</span>`;
  const DATA_SETS = [
    ['Favourite fruit', [['🍎', 'apples'], ['🍌', 'bananas'], ['🍇', 'grapes'], ['🍊', 'oranges']]],
    ['How we get to school', [['🚶', 'walk'], ['🚗', 'car'], ['🚌', 'bus'], ['🚲', 'bike']]],
    ['Favourite colour', [['🟥', 'red'], ['🟦', 'blue'], ['🟩', 'green'], ['🟨', 'yellow']]],
  ];

  const dataS1 = () => {
    const [title, all] = pick(DATA_SETS);
    const cats = shuffle(all).slice(0, 3);
    const counts = distinct(3, 2, 12);
    const kind = pick(['tally', 'most', 'difference', 'total', 'question']);
    if (kind === 'question') {
      const right = 'What is your favourite pet?';
      return { prompt: 'Which question would help you make a graph?', words: true, layout: 'column', answer: right, choices: wordOpts(right, ['Do you like dogs?', 'What is my name?']) };
    }
    if (kind === 'tally') {
      const n = rand(3, 13);
      return { prompt: 'How many tally marks?', show: `<div class="tally-show">${tally(n)}</div>`, answer: n, choices: numOpts(n, 1, 15) };
    }
    const show = `<div class="graph"><div class="graph-title">${title}</div>${cats.map(([e], i) => `<div class="graph-row"><span class="graph-label">${e}</span><span class="graph-bar">${tally(counts[i])} <b>${counts[i]}</b></span></div>`).join('')}</div>`;
    if (kind === 'most') {
      const most = Math.random() < 0.5;
      const target = (most ? Math.max : Math.min)(...counts);
      return { prompt: most ? 'Which got the most votes?' : 'Which got the fewest votes?', show, answer: target, choices: cats.map(([e, name], i) => opt(counts[i], e, name)) };
    }
    if (kind === 'difference') {
      const [hi, lo] = [counts.indexOf(Math.max(...counts)), counts.indexOf(Math.min(...counts))];
      return { prompt: `How many more votes for ${cats[hi][0]} than ${cats[lo][0]}?`, say: `How many more votes for ${cats[hi][1]} than ${cats[lo][1]}?`, show, answer: counts[hi] - counts[lo], choices: numOpts(counts[hi] - counts[lo], 1, 12) };
    }
    const total = counts.reduce((s, n) => s + n, 0);
    return { prompt: 'How many votes altogether?', show, answer: total, choices: numOpts(total, 6, 40) };
  };

  const CHANCE = [
    ['The sun will rise tomorrow.', 'will happen'], ['It will be someone’s birthday this year.', 'will happen'],
    ['A dog will drive a car.', "won't happen"], ['You will grow wings tonight.', "won't happen"], ['It will snow at the beach in summer.', "won't happen"],
    ['It will rain tomorrow.', 'might happen'], ['You will have pasta for dinner.', 'might happen'], ['You will see a bird today.', 'might happen'],
  ];

  const chanceS1 = () => {
    const kind = pick(['words', 'words', 'coin', 'dice', 'spinner']);
    if (kind === 'words') {
      const [event, right] = pick(CHANCE);
      return { prompt: event, say: `${event} Will it happen, might it happen, or won't it happen?`, words: true, layout: 'column',
        answer: right, choices: ['will happen', 'might happen', "won't happen"].map((w) => opt(w, w)) };
    }
    if (kind === 'coin') return { prompt: 'Flip a coin. How many different ways can it land?', show: '<div class="emo-big">🪙</div>', answer: 2, choices: [1, 2, 3].map((n) => opt(n, String(n))) };
    if (kind === 'dice') {
      const n = pick([0, 7, 8, 3, 5]);
      const can = n >= 1 && n <= 6;
      return { prompt: `Roll a dice. Could you roll a ${n}?`, show: Draw.dice(rand(1, 6)), words: true, answer: can ? 'yes' : 'no', choices: [opt('yes', 'yes'), opt('no', 'no')] };
    }
    const big = pick(COLOUR_NAMES.slice(0, 4));
    const small = pick(COLOUR_NAMES.filter((c) => c !== big).slice(0, 4));
    const spinner = svg(100, 100, `<path d="M50 50 L50 6 A44 44 0 1 1 11.9 72 Z" fill="${C[big]}" stroke="${INK}" stroke-width="2"/><path d="M50 50 L11.9 72 A44 44 0 0 1 50 6 Z" fill="${C[small]}" stroke="${INK}" stroke-width="2"/><line x1="50" y1="50" x2="74" y2="30" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="50" r="4"/>`);
    return { prompt: 'Which colour is the spinner most likely to land on?', show: spinner, answer: big,
      choices: shuffle([big, small]).map((c) => opt(c, Draw.marble(c), c)) };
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
  Object.entries(S1).forEach(([id, skill]) => { Topics.SKILLS[id] = { ...skill, stage: 'S1' }; });

  Topics.area('how-many').s1 = ['big-numbers', 'tens-ones', 'number-line', 'skip-counting'];
  Topics.area('put-together').s1 = ['number-bonds', 'add-subtract', 'tens-jumps', 'equality'];
  Topics.area('patterns-sharing').s1 = ['multiply-groups', 'share-divide', 'double-half'];
  Topics.area('graphs-guessing').s1 = ['data-s1', 'chance-s1'];
  Topics.area('long-short').s1 =['measure-units', 'order-lengths', 'ruler', 'halves-quarters', 'eighths', 'find-the-way'];
  Topics.area('flat-shapes').s1 = ['shape-sorter', 'shape-puzzles', 'turns', 'slide-flip', 'tile-it', 'rows-columns'];
  Topics.area('solid-shapes').s1 = ['solid-names', 'solid-features', 'cube-builder', 'fill-pour', 'pack-box'];
  Topics.area('heavy-time').s1 = ['balance', 'time-units', 'months', 'half-past', 'quarter-past'];
})();
