// Little SVG and emoji pictures used by the activities. Each function returns an HTML string.

const Draw = (() => {
  const INK = '#2d2a4a';
  const COLOURS = {
    red: '#e63946', blue: '#3a86ff', yellow: '#ffd60a', green: '#2bb673',
    purple: '#8338ec', orange: '#fb8500', pink: '#ff70a6',
  };
  const svg = (w, h, body, cls = 'pic') =>
    `<svg viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true">${body}</svg>`;

  // ---------- Groups of things ----------

  // A neat wrapping cluster of emoji (used inside answer buttons).
  const cluster = (emoji, n) => `<span class="cluster">${[...Array(n)].map(() => `<span>${emoji}</span>`).join('')}</span>`;
  // A big row of emoji for the question picture.
  const row = (emoji, n) => `<div class="things">${[...Array(n)].map(() => `<span>${emoji}</span>`).join('')}</div>`;
  // Crossed-out emoji for "take away".
  const gone = (emoji, n) => [...Array(n)].map(() => `<span class="gone">${emoji}</span>`).join('');

  // ---------- Dots: dice, dominoes, ten-frames ----------

  const PIPS = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[26, 26], [50, 50], [74, 74]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
    6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
  };
  const pips = (n, dx = 0, colour = INK) =>
    (PIPS[n] || []).map(([x, y]) => `<circle cx="${x + dx}" cy="${y}" r="9" fill="${colour}"/>`).join('');
  const dice = (n) => svg(100, 100,
    `<rect x="4" y="4" width="92" height="92" rx="16" fill="#fff" stroke="${INK}" stroke-width="5"/>${pips(n)}`);
  const domino = (a, b) => svg(200, 100,
    `<rect x="4" y="4" width="192" height="92" rx="14" fill="#fff" stroke="${INK}" stroke-width="5"/>
     <line x1="100" y1="12" x2="100" y2="88" stroke="${INK}" stroke-width="4"/>${pips(a)}${pips(b, 100)}`, 'pic wide');
  const tenFrame = (n, colour = COLOURS.red) => {
    let cells = '';
    for (let i = 0; i < 10; i++) {
      const x = 4 + (i % 5) * 38;
      const y = 4 + Math.floor(i / 5) * 38;
      cells += `<rect x="${x}" y="${y}" width="38" height="38" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
      if (i < n) cells += `<circle cx="${x + 19}" cy="${y + 19}" r="13" fill="${colour}"/>`;
    }
    return svg(198, 84, cells, 'pic wide');
  };
  // A loose scatter of dots (for "which shows the fewest").
  const scatter = (n, colour = COLOURS.green) => {
    const spots = [[25, 25], [75, 75], [75, 25], [25, 75], [50, 50], [50, 18], [50, 82], [18, 50], [82, 50]];
    return svg(100, 100, spots.slice(0, n).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${colour}"/>`).join(''));
  };
  // Fingers: hands for 1–10.
  const FINGERS = { 1: '☝️', 2: '✌️', 5: '🖐️' };
  const fingers = (n) => {
    const parts = [];
    let left = n;
    while (left >= 5) { parts.push('🖐️'); left -= 5; }
    if (left === 3) parts.push('✌️', '☝️');
    else if (left === 4) parts.push('✌️', '✌️');
    else if (left) parts.push(FINGERS[left]);
    return `<span class="hands">${parts.join('')}</span>`;
  };

  // ---------- Number track ----------

  const track = (items) =>
    `<div class="track">${items.map((x) => (x === '?' ? '<span class="gap">?</span>' : `<span>${x}</span>`)).join('')}</div>`;

  // ---------- Lengths ----------

  // A pencil `len` long (out of 100).
  const pencil = (len, colour = COLOURS.yellow) => svg(110, 22,
    `<rect x="2" y="4" width="${Math.max(len - 12, 4)}" height="14" rx="3" fill="${colour}" stroke="${INK}" stroke-width="2"/>
     <polygon points="${len - 10},4 ${len},11 ${len - 10},18" fill="#f4d19b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    'pic bar');
  // A stick with the first `part` (0–1) coloured in.
  const shadedStick = (part, colour = COLOURS.blue) => svg(110, 22,
    `<rect x="2" y="3" width="104" height="16" rx="8" fill="#f2deb0" stroke="${INK}" stroke-width="2"/>
     <rect x="2" y="3" width="${104 * part}" height="16" rx="8" fill="${colour}"/>
     <rect x="2" y="3" width="104" height="16" rx="8" fill="none" stroke="${INK}" stroke-width="2"/>`, 'pic bar');
  // A branch in 4 pieces with a ladybug at `at` (0–1).
  const ladybugTrack = (at) => {
    const ticks = [1, 2, 3].map((i) => `<line x1="${4 + i * 25.5}" y1="28" x2="${4 + i * 25.5}" y2="40" stroke="${INK}" stroke-width="2"/>`).join('');
    return svg(110, 44,
      `<rect x="4" y="28" width="102" height="12" rx="4" fill="#f9b24e" stroke="${INK}" stroke-width="2"/>${ticks}
       <text x="${4 + 102 * at}" y="27" font-size="20" text-anchor="middle">🐞</text>`, 'pic bar tall');
  };

  // ---------- Flat shapes ----------

  const SHAPE_PATHS = {
    circle: '<circle cx="50" cy="50" r="40"/>',
    square: '<rect x="14" y="14" width="72" height="72"/>',
    rectangle: '<rect x="6" y="26" width="88" height="48"/>',
    tallRectangle: '<rect x="28" y="6" width="44" height="88"/>',
    triangle: '<polygon points="50,10 92,88 8,88"/>',
    rightTriangle: '<polygon points="12,88 88,88 12,14"/>',
    thinTriangle: '<polygon points="50,6 72,92 28,92"/>',
    oval: '<ellipse cx="50" cy="50" rx="44" ry="28"/>',
    semicircle: '<path d="M8 72 A42 42 0 0 1 92 72 Z"/>',
    heart: '<path d="M50 90 L12 52 A22 22 0 0 1 50 22 A22 22 0 0 1 88 52 Z"/>',
    star: '<polygon points="50,5 61,38 96,38 68,59 78,93 50,72 22,93 32,59 4,38 39,38"/>',
    pentagon: '<polygon points="50,6 94,38 77,92 23,92 6,38"/>',
    diamond: '<polygon points="50,6 90,50 50,94 10,50"/>',
    curvyTriangle: '<path d="M50 8 Q42 60 8 90 Q50 74 92 90 Q58 60 50 8 Z"/>',
    arrow: '<polygon points="50,8 90,90 50,66 10,90"/>',
  };
  const shape = (name, colour = COLOURS.blue, rotate = 0, scale = 1) => svg(100, 100,
    `<g transform="translate(50 50) rotate(${rotate}) scale(${scale}) translate(-50 -50)" fill="${colour}"
       stroke="${INK}" stroke-width="${3 / scale}" stroke-linejoin="round">${SHAPE_PATHS[name]}</g>`);

  // A shape made of unit squares on a grid. cells: [[col,row], ...]
  const squares = (cells, colour = COLOURS.green) => svg(100, 100,
    cells.map(([c, r]) => `<rect x="${6 + c * 22}" y="${6 + r * 22}" width="22" height="22" fill="${colour}" stroke="${INK}" stroke-width="2"/>`).join(''));

  // ---------- Solids ----------

  // Blocks stacked in columns: heights e.g. [3, 1, 2]
  const blocks = (heights, colour = COLOURS.orange) => {
    const size = 20;
    let body = '';
    heights.forEach((h, col) => {
      for (let i = 0; i < h; i++) {
        const x = 6 + col * size;
        const y = 94 - (i + 1) * size;
        body += `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${colour}" stroke="${INK}" stroke-width="2"/>
                 <rect x="${x + 3}" y="${y + 3}" width="${size - 10}" height="4" fill="#ffffff66"/>`;
      }
    });
    return svg(100, 100, body);
  };
  // A glass jar filled to `level` (0–1).
  const jar = (level) => svg(100, 100,
    `<rect x="22" y="${12 + 80 * (1 - level)}" width="56" height="${80 * level}" fill="#7cc6f2"/>
     <path d="M22 10 V88 Q22 94 28 94 H72 Q78 94 78 88 V10" fill="none" stroke="${INK}" stroke-width="4"/>
     <rect x="18" y="6" width="64" height="8" rx="3" fill="#ddd" stroke="${INK}" stroke-width="3"/>`);

  // ---------- Balance scale: heavier side goes down ----------

  const scale = (left, right, heavier) => {
    const tilt = heavier === 'left' ? -12 : heavier === 'right' ? 12 : 0;
    const rad = (tilt * Math.PI) / 180;
    const lx = 100 - 70 * Math.cos(rad);
    const ly = 40 - 70 * Math.sin(rad);
    const rx = 100 + 70 * Math.cos(rad);
    const ry = 40 + 70 * Math.sin(rad);
    return svg(200, 120,
      `<polygon points="100,40 84,112 116,112" fill="#c9a26b" stroke="${INK}" stroke-width="3"/>
       <line x1="${lx}" y1="${ly}" x2="${rx}" y2="${ry}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
       <path d="M${lx - 26} ${ly + 14} Q${lx} ${ly + 30} ${lx + 26} ${ly + 14} Z" fill="#9aa7b8" stroke="${INK}" stroke-width="2"/>
       <path d="M${rx - 26} ${ry + 14} Q${rx} ${ry + 30} ${rx + 26} ${ry + 14} Z" fill="#9aa7b8" stroke="${INK}" stroke-width="2"/>
       <text x="${lx}" y="${ly + 12}" font-size="30" text-anchor="middle">${left}</text>
       <text x="${rx}" y="${ry + 12}" font-size="30" text-anchor="middle">${right}</text>`, 'pic scale');
  };

  // ---------- Clocks ----------

  // Long blue minute hand, short red hour hand.
  const clock = (hour, minute = 0) => {
    const nums = [...Array(12)].map((_, i) => {
      const n = i + 1;
      const a = (n * 30 * Math.PI) / 180;
      return `<text x="${50 + 34 * Math.sin(a)}" y="${50 - 34 * Math.cos(a) + 5}" font-size="13" font-weight="bold" text-anchor="middle" fill="${INK}">${n}</text>`;
    }).join('');
    const h = (((hour % 12) + minute / 60) * 30 * Math.PI) / 180;
    const m = (minute * 6 * Math.PI) / 180;
    return svg(100, 100,
      `<circle cx="50" cy="50" r="46" fill="#fff" stroke="${INK}" stroke-width="5"/>${nums}
       <line x1="50" y1="50" x2="${50 + 36 * Math.sin(m)}" y2="${50 - 36 * Math.cos(m)}" stroke="${COLOURS.blue}" stroke-width="4" stroke-linecap="round"/>
       <line x1="50" y1="50" x2="${50 + 22 * Math.sin(h)}" y2="${50 - 22 * Math.cos(h)}" stroke="${COLOURS.red}" stroke-width="6" stroke-linecap="round"/>
       <circle cx="50" cy="50" r="4" fill="${INK}"/>`);
  };
  const digital = (hour, minute = 0) => `<span class="digital">${hour}:${String(minute).padStart(2, '0')}</span>`;

  // ---------- Picture graph ----------

  const graph = (title, rows) => `<div class="graph"><div class="graph-title">${title}</div>${
    rows.map(([emoji, n]) => `<div class="graph-row"><span class="graph-label">${emoji}</span><span class="graph-bar">${emoji.repeat(n)}</span></div>`).join('')}</div>`;

  // ---------- Lucky-dip bag of marbles ----------

  const marble = (colour) => svg(100, 100,
    `<circle cx="50" cy="50" r="38" fill="${COLOURS[colour]}" stroke="${INK}" stroke-width="4"/><circle cx="36" cy="36" r="9" fill="#ffffff88"/>`);
  const bag = (counts) => {
    const balls = Learn.shuffle(Object.entries(counts).flatMap(([c, n]) => Array(n).fill(c)));
    const body = balls.map((c, i) =>
      `<circle cx="${42 + (i % 5) * 29}" cy="${70 + Math.floor(i / 5) * 28}" r="12" fill="${COLOURS[c]}" stroke="${INK}" stroke-width="2"/>`).join('');
    return svg(200, 150,
      `<path d="M20 40 Q10 140 100 144 Q190 140 180 40 Z" fill="#e9c891" stroke="${INK}" stroke-width="4"/>
       <path d="M20 40 Q100 22 180 40" fill="none" stroke="${INK}" stroke-width="4"/>${body}`, 'pic bag');
  };

  return {
    COLOURS, cluster, row, gone, dice, domino, tenFrame, scatter, fingers, track,
    pencil, shadedStick, ladybugTrack, shape, squares, blocks, jar, scale, clock, digital, graph, marble, bag,
  };
})();
