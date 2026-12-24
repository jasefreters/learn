// strokes.js: how each letter and number is formed, in the NSW Foundation style, and how a
// child's finger writing is marked. Used by the Writing page (trace.html) and the tests.
//
// Letters live on four writing lines, measured in "units" going down the page:
//   0 = top line (tall letters), 1 = middle line (top of small letters),
//   2 = base line (letters sit here), 3 = bottom line (tails of g, j, p, q, y).
// x goes right from 0; most small letters are about 0.9 wide. Foundation letters lean a little
// to the right, which SLANT adds when a letter is drawn.
// Each letter is a list of strokes (finger down, move, finger up), in order. Each stroke is a
// list of points it passes through, in the direction it is written. A stroke of one point is a dot.
(function (root) {
  const SLANT = 0.12; // how far the top line leans right, per unit of height

  // Pieces to build strokes from.
  const line = (...pts) => pts; // straight lines through these points: [x, y], [x, y], ...
  // An oval arc around (cx, cy). Angles in degrees: 0 is right, 90 is down, -90 is up.
  // Going from a bigger angle to a smaller one is anticlockwise (like c and o).
  const arc = (cx, cy, rx, ry, from, to) => {
    const n = Math.max(6, Math.round(Math.abs(to - from) / 12));
    return [...Array(n + 1)].map((_, i) => {
      const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
      return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    });
  };
  const join = (...parts) => parts.flat(); // one stroke made of several pieces
  const dot = (x, y) => [[x, y]];

  // The round "c" movement that a, d, g, o and q start with.
  const round = (to = -360) => arc(0.45, 1.5, 0.4, 0.5, -40, to);

  // Letters, with the words the buddy says while showing how.
  const L = {
    // Round letters: start at the top right and go back around.
    c: { s: [arc(0.45, 1.5, 0.4, 0.5, -40, -320)], say: 'Start at the dot. Go up and back around, and stop.' },
    o: { s: [arc(0.45, 1.5, 0.4, 0.5, -60, -420)], say: 'Start at the dot. Go up and back around, all the way to the start.' },
    a: { s: [round(), line([0.85, 1], [0.85, 2])], say: 'Go back around like a c, then up, and straight down.' },
    d: { s: [round(), line([0.85, 0], [0.85, 2])], say: 'Go back around like a c, then up high, and straight down.' },
    g: { s: [round(), join(line([0.85, 1], [0.85, 2.55]), arc(0.5, 2.55, 0.35, 0.4, 0, 150))], say: 'Go back around like a c, then down below the line and curl.' },
    q: { s: [round(), join(line([0.85, 1], [0.85, 3]), line([0.85, 3], [1.05, 2.85]))], say: 'Go back around like a c, then straight down below the line, and flick.' },
    e: { s: [join(line([0.1, 1.5], [0.85, 1.5]), arc(0.47, 1.5, 0.38, 0.5, 0, -320))], say: 'Go across the middle, then up and back around.' },
    s: { s: [join(arc(0.45, 1.25, 0.32, 0.25, -30, -270), arc(0.45, 1.75, 0.34, 0.25, -90, 150))], say: 'Start at the dot. Go back around, then forward around, like a snake.' },
    // Tall sticks.
    l: { s: [line([0.3, 0], [0.3, 2])], say: 'Start at the top line, and go straight down.' },
    t: { s: [line([0.35, 0.4], [0.35, 2]), line([0.05, 1], [0.7, 1])], say: 'Go straight down. Lift, and go across.' },
    i: { s: [line([0.3, 1], [0.3, 2]), dot(0.3, 0.55)], say: 'Go straight down. Lift, and put a dot on top.' },
    j: { s: [join(line([0.55, 1], [0.55, 2.6]), arc(0.25, 2.6, 0.3, 0.35, 0, 150)), dot(0.55, 0.55)], say: 'Go down below the line and curl. Lift, and put a dot on top.' },
    f: { s: [join(arc(0.55, 0.35, 0.28, 0.32, -20, -180), line([0.27, 0.35], [0.27, 2])), line([0, 1], [0.65, 1])], say: 'Start at the dot. Go back around and straight down. Lift, and go across.' },
    // Bridge letters: down, back up, and over.
    r: { s: [join(line([0.15, 1], [0.15, 2], [0.15, 1.4]), arc(0.47, 1.4, 0.32, 0.35, 180, 300))], say: 'Go straight down, back up, and over.' },
    n: { s: [join(line([0.15, 1], [0.15, 2], [0.15, 1.45]), arc(0.475, 1.45, 0.325, 0.42, 180, 360), line([0.8, 1.45], [0.8, 2]))], say: 'Go down, back up, over the bridge and down.' },
    m: { s: [join(line([0.1, 1], [0.1, 2], [0.1, 1.45]), arc(0.38, 1.45, 0.28, 0.42, 180, 360), line([0.66, 1.45], [0.66, 2], [0.66, 1.45]), arc(0.94, 1.45, 0.28, 0.42, 180, 360), line([1.22, 1.45], [1.22, 2]))], say: 'Go down, back up, over and down, back up, over and down.' },
    h: { s: [join(line([0.15, 0], [0.15, 2], [0.15, 1.45]), arc(0.475, 1.45, 0.325, 0.42, 180, 360), line([0.8, 1.45], [0.8, 2]))], say: 'Start at the top line. Go down, back up, over and down.' },
    b: { s: [join(line([0.15, 0], [0.15, 2], [0.15, 1.35]), arc(0.5, 1.5, 0.36, 0.5, 200, 520))], say: 'Start at the top line. Go down, back up, and around.' },
    p: { s: [join(line([0.15, 1], [0.15, 3], [0.15, 1.35]), arc(0.5, 1.5, 0.36, 0.5, 200, 520))], say: 'Go down below the line, back up, and around.' },
    k: { s: [line([0.15, 0], [0.15, 2]), line([0.75, 1], [0.17, 1.6], [0.8, 2])], say: 'Start at the top line, and go down. Lift. Go in, and out.' },
    // Cup letters.
    u: { s: [join(line([0.15, 1], [0.15, 1.55]), arc(0.475, 1.55, 0.325, 0.45, 180, 0), line([0.8, 1.55], [0.8, 1], [0.8, 2]))], say: 'Go down, around, up, and back down.' },
    y: { s: [join(line([0.15, 1], [0.15, 1.5]), arc(0.475, 1.5, 0.325, 0.45, 180, 0), line([0.8, 1.5], [0.8, 1], [0.8, 2.6]), arc(0.5, 2.6, 0.3, 0.35, 0, 150))], say: 'Go down, around, up, then down below the line and curl.' },
    // Pointy letters.
    v: { s: [line([0.05, 1], [0.45, 2], [0.85, 1])], say: 'Slide down, and back up.' },
    w: { s: [line([0, 1], [0.3, 2], [0.6, 1.1], [0.9, 2], [1.2, 1])], say: 'Down, up, down, up.' },
    x: { s: [line([0.1, 1], [0.8, 2]), line([0.8, 1], [0.1, 2])], say: 'Slide down this way. Lift, and slide down the other way.' },
    z: { s: [line([0.1, 1], [0.8, 1], [0.1, 2], [0.85, 2])], say: 'Go across, slide down, and go across.' },
    // Numbers.
    0: { s: [arc(0.45, 1, 0.4, 1, -80, -440)], say: 'Start at the top. Go back around, all the way to the top.' },
    1: { s: [line([0.4, 0], [0.4, 2])], say: 'Start at the top line, and go straight down.' },
    2: { s: [join(arc(0.45, 0.5, 0.38, 0.45, 200, 375), line([0.82, 0.62], [0.08, 2], [0.88, 2]))], say: 'Go up and around, slide down, and go across.' },
    3: { s: [join(arc(0.42, 0.5, 0.36, 0.45, 210, 450), arc(0.42, 1.48, 0.42, 0.52, -90, 150))], say: 'Go around, back to the middle, and around again.' },
    4: { s: [line([0.5, 0], [0.08, 1.4], [0.92, 1.4]), line([0.65, 0.55], [0.65, 2])], say: 'Slide down, and go across. Lift, and go straight down.' },
    5: { s: [join(line([0.18, 0], [0.15, 0.9]), arc(0.45, 1.4, 0.4, 0.6, 235, 495)), line([0.18, 0], [0.82, 0])], say: 'Go down, and around. Lift, and put a hat on top.' },
    6: { s: [join(arc(0.6, 1.2, 0.47, 1.2, -75, -180), arc(0.47, 1.45, 0.34, 0.55, 180, -180))], say: 'Start at the top. Curve down, and go around in a loop.' },
    7: { s: [line([0.08, 0], [0.88, 0], [0.35, 2])], say: 'Go across the top, and slide down.' },
    8: { s: [join(arc(0.45, 0.5, 0.33, 0.45, -30, -270), arc(0.45, 1.48, 0.42, 0.52, -90, 270), line([0.45, 0.96], [0.73, 0.28]))], say: 'Start like an s, then go up to the top.' },
    9: { s: [join(arc(0.45, 0.5, 0.38, 0.48, -20, -360)), line([0.83, 0.5], [0.8, 2])], say: 'Go back around, and then straight down.' },
    // Capitals: tall letters, from the top line to the base line.
    A: { s: [line([0.5, 0], [0.05, 2]), line([0.5, 0], [0.95, 2]), line([0.25, 1.35], [0.75, 1.35])] },
    B: { s: [line([0.1, 0], [0.1, 2]), join(line([0.1, 0], [0.5, 0]), arc(0.5, 0.5, 0.36, 0.5, -90, 90), line([0.5, 1], [0.15, 1], [0.55, 1]), arc(0.55, 1.5, 0.4, 0.5, -90, 90), line([0.55, 2], [0.1, 2]))] },
    C: { s: [arc(0.55, 1, 0.48, 1, -40, -320)] },
    D: { s: [line([0.1, 0], [0.1, 2]), join(line([0.1, 0], [0.4, 0]), arc(0.4, 1, 0.52, 1, -90, 90), line([0.4, 2], [0.1, 2]))] },
    E: { s: [line([0.1, 0], [0.1, 2]), line([0.1, 0], [0.85, 0]), line([0.1, 1], [0.7, 1]), line([0.1, 2], [0.85, 2])] },
    F: { s: [line([0.1, 0], [0.1, 2]), line([0.1, 0], [0.85, 0]), line([0.1, 1], [0.7, 1])] },
    G: { s: [join(arc(0.55, 1, 0.48, 1, -40, -360), line([1.03, 1], [1.03, 2]))] },
    H: { s: [line([0.1, 0], [0.1, 2]), line([0.9, 0], [0.9, 2]), line([0.1, 1], [0.9, 1])] },
    I: { s: [line([0.3, 0], [0.3, 2])] },
    J: { s: [join(line([0.75, 0], [0.75, 1.5]), arc(0.42, 1.5, 0.33, 0.5, 0, 180))] },
    K: { s: [line([0.1, 0], [0.1, 2]), line([0.85, 0], [0.12, 1.15], [0.9, 2])] },
    L: { s: [line([0.1, 0], [0.1, 2], [0.8, 2])] },
    M: { s: [line([0.1, 0], [0.1, 2]), line([0.1, 0], [0.6, 1.4], [1.1, 0], [1.1, 2])] },
    N: { s: [line([0.1, 0], [0.1, 2]), line([0.1, 0], [0.9, 2], [0.9, 0])] },
    O: { s: [arc(0.55, 1, 0.5, 1, -80, -440)] },
    P: { s: [line([0.1, 0], [0.1, 2]), join(line([0.1, 0], [0.5, 0]), arc(0.5, 0.5, 0.38, 0.5, -90, 90), line([0.5, 1], [0.1, 1]))] },
    Q: { s: [arc(0.55, 1, 0.5, 1, -80, -440), line([0.65, 1.5], [1.05, 2.1])] },
    R: { s: [line([0.1, 0], [0.1, 2]), join(line([0.1, 0], [0.5, 0]), arc(0.5, 0.5, 0.38, 0.5, -90, 90), line([0.5, 1], [0.1, 1], [0.45, 1], [0.9, 2]))] },
    S: { s: [join(arc(0.5, 0.5, 0.4, 0.5, -30, -270), arc(0.5, 1.5, 0.42, 0.5, -90, 150))] },
    T: { s: [line([0.5, 0], [0.5, 2]), line([0.05, 0], [0.95, 0])] },
    U: { s: [join(line([0.1, 0], [0.1, 1.5]), arc(0.5, 1.5, 0.4, 0.5, 180, 0), line([0.9, 1.5], [0.9, 0]))] },
    V: { s: [line([0.05, 0], [0.5, 2], [0.95, 0])] },
    W: { s: [line([0, 0], [0.3, 2], [0.6, 0.4], [0.9, 2], [1.2, 0])] },
    X: { s: [line([0.1, 0], [0.9, 2]), line([0.9, 0], [0.1, 2])] },
    Y: { s: [line([0.1, 0], [0.5, 1]), line([0.9, 0], [0.5, 1], [0.5, 2])] },
    Z: { s: [line([0.1, 0], [0.9, 0], [0.1, 2], [0.9, 2])] },
  };

  // Letters in the families children learn them in.
  const FAMILIES = [
    { id: 'round', name: 'Round letters', emoji: '🌕', chars: 'coadgqes' },
    { id: 'tall', name: 'Tall sticks', emoji: '🌲', chars: 'ltijf' },
    { id: 'bridge', name: 'Bridges', emoji: '🌉', chars: 'rnmhbpk' },
    { id: 'cup', name: 'Cups', emoji: '☕', chars: 'uy' },
    { id: 'pointy', name: 'Zig-zags', emoji: '⛰️', chars: 'vwxz' },
    { id: 'numbers', name: 'Numbers', emoji: '🔢', chars: '0123456789' },
    { id: 'capitals', name: 'Capitals', emoji: '👑', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  ];

  const letter = (ch) => L[ch] || null;
  const strokesOf = (ch) => (L[ch] ? L[ch].s : []);
  // The box a letter fills, in units (before the lean).
  const boxOf = (ch) => {
    const pts = strokesOf(ch).flat();
    const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  };
  // Where a point in units goes on the screen: u pixels a unit, the top line at y0, and lean.
  const place = (p, u, x0, y0) => [x0 + (p[0] + (2 - p[1]) * SLANT) * u, y0 + p[1] * u];

  // ---------- Marking ----------
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const length = (pts) => pts.slice(1).reduce((n, p, i) => n + dist(p, pts[i]), 0);
  // The same path as n points spaced evenly along it.
  const resample = (pts, n = 32) => {
    if (pts.length < 2 || length(pts) === 0) return [...Array(n)].map(() => pts[0]);
    const step = length(pts) / (n - 1);
    const out = [pts[0]];
    let carry = 0;
    for (let i = 1; i < pts.length && out.length < n; i++) {
      let a = pts[i - 1]; const b = pts[i];
      let d = dist(a, b);
      while (carry + d >= step && out.length < n) {
        const t = (step - carry) / d;
        a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        out.push(a);
        d = dist(a, b);
        carry = 0;
      }
      carry += d;
    }
    while (out.length < n) out.push(pts[pts.length - 1]);
    return out;
  };
  // How far apart two paths are on average, point by point, in the order they were drawn.
  const apart = (a, b) => a.reduce((n, p, i) => n + dist(p, b[i]), 0) / a.length;
  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  // A finger path with its wobbles taken out (each point moved towards its neighbours).
  const smooth = (pts) => {
    let out = pts;
    for (let pass = 0; pass < 2; pass++) {
      out = out.map((p, i) => (i === 0 || i === out.length - 1 ? p
        : [(out[i - 1][0] + 2 * p[0] + out[i + 1][0]) / 4, (out[i - 1][1] + 2 * p[1] + out[i + 1][1]) / 4]));
    }
    return out;
  };

  // Mark one traced stroke against the stroke she was meant to make. Both are in pixels; u is
  // the pixels in one unit. Returns ok (good enough to keep), a score from 0 to 100, and why not.
  const markStroke = (drawn, want, u) => {
    if (!drawn.length) return { ok: false, why: 'none', score: 0 };
    if (want.length === 1) { // a dot: a tap near it
      const mid = drawn.reduce((m, p) => [m[0] + p[0] / drawn.length, m[1] + p[1] / drawn.length], [0, 0]);
      const off = dist(mid, want[0]) / u;
      return off < 0.45 && length(drawn) / u < 0.8 ? { ok: true, score: Math.round(100 * clamp01(1 - off / 0.6)) } : { ok: false, why: 'dot', score: 0 };
    }
    const a = resample(smooth(drawn)); const b = resample(want);
    const forward = apart(a, b) / u;
    const backward = apart(a, [...b].reverse()) / u;
    const start = dist(a[0], b[0]) / u;
    const score = Math.round(100 * clamp01(1 - forward / 0.5));
    if (backward < forward * 0.7 || (backward < forward && start > 0.35)) return { ok: false, why: 'backwards', score };
    if (start > 0.5) return { ok: false, why: 'start', score };
    if (length(drawn) < length(want) * 0.6) return { ok: false, why: 'short', score };
    if (forward > 0.38) return { ok: false, why: 'shape', score };
    return { ok: true, score };
  };

  // Mark a letter written on her own, in a box with the writing lines (top line at y0, u pixels a
  // unit). strokes: what she drew, in pixels and in order. Returns 0 to 100 for shape (the right
  // movements in the right order), size and sitting on the lines, and the measurements needed to
  // mark a row for being the same each time.
  const markLetter = (ch, strokes, u, y0) => {
    const want = strokesOf(ch);
    const drawn = strokes.filter((s) => s.length);
    if (!drawn.length) return null;
    const pts = drawn.flat();
    const ys = pts.map((p) => p[1]); const xs = pts.map((p) => p[0]);
    const top = Math.min(...ys); const bottom = Math.max(...ys);
    const box = boxOf(ch);
    // Shape: each stroke against the one it should be, in order (so going the wrong way or in the
    // wrong order counts), with both letters scaled to the same size. A wobbly finger is smoothed first.
    const frame = (list) => {
      const flat = list.flat();
      const fx = flat.map((p) => p[0]); const fy = flat.map((p) => p[1]);
      const cx = (Math.min(...fx) + Math.max(...fx)) / 2; const cy = (Math.min(...fy) + Math.max(...fy)) / 2;
      const k = Math.max(Math.max(...fy) - Math.min(...fy), (Math.max(...fx) - Math.min(...fx)) * 0.8, 1e-6);
      return list.map((st) => resample(st.map((p) => [(p[0] - cx) / k, (p[1] - cy) / k]), 24));
    };
    const wantPx = want.map((st) => st.map((p) => place(p, u, 0, y0)));
    const mine = frame(drawn.map(smooth)); const goal = frame(wantPx);
    const pairs = Math.min(mine.length, goal.length);
    const shapeOff = [...Array(pairs)].reduce((n, _, i) => n + apart(mine[i], goal[i]), 0) / pairs;
    const shape = clamp01(1 - shapeOff / 0.3) * 0.88 ** Math.abs(drawn.length - want.length);
    // Size: as tall as it should be.
    const tall = (bottom - top) / u; const should = box.bottom - box.top;
    const size = clamp01(1 - Math.abs(Math.log(Math.max(tall, 0.05) / should)) / Math.log(1.8));
    // Lines: the top and bottom where they belong (the base line, the middle line...).
    const off = (Math.abs(top - (y0 + box.top * u)) + Math.abs(bottom - (y0 + box.bottom * u))) / 2 / u;
    const lines = clamp01(1 - off / 0.5);
    return { shape: Math.round(shape * 100), size: Math.round(size * 100), lines: Math.round(lines * 100),
      tall, width: (Math.max(...xs) - Math.min(...xs)) / u, bottom: bottom / u };
  };

  // Mark a row of the same letter for being the same each time: height, width and where they sit.
  const markRow = (marks) => {
    const got = marks.filter(Boolean);
    if (got.length < 2) return 100;
    const spread = (k) => {
      const v = got.map((m) => m[k]);
      const mean = v.reduce((a, b) => a + b, 0) / v.length;
      return Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
    };
    const off = spread('tall') + spread('width') * 0.7 + spread('bottom');
    return Math.round(100 * clamp01(1 - off / 0.6));
  };

  // A score out of 100 as stars and words.
  const rate = (score) => (score >= 85 ? { stars: 3, words: 'Amazing!', emoji: '🤩' } : score >= 65 ? { stars: 2, words: 'Great writing!', emoji: '😄' } : { stars: 1, words: 'Good try!', emoji: '🙂' });

  const api = { SLANT, FAMILIES, letter, strokesOf, boxOf, place, resample, markStroke, markLetter, markRow, rate, length };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Strokes = api;
})(typeof window === 'undefined' ? globalThis : window);
