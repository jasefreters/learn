// New Knowledge lessons: one for each big idea in the Check-up (Rules.IDEAS), shown by lesson.html.
// Each lesson is a few scenes. A scene is { say, art, go?, secs? }:
//   say   the words the teacher reads (and shows in the speech bubble). Short and plain.
//   art   an SVG picture in a 320 x 200 box. Things appear with CSS classes and a delay (--d, in seconds):
//         p pop in, f fade in, dn drop in, sl slide in, g glow, w wiggle, o fade out, dr draw a line.
//   go    optional: moves things once the picture is on screen (hops along a number line, clock hands...).
//   secs  optional: how long the scene runs, if longer than the words take to say.
// Lessons teach the idea only: they never show the answer to a question in the games.

const LESSONS = (() => {
  const INK = '#2d2a4a';
  const d = (t) => `style="--d:${t}s"`;
  const at = (id) => (id ? ` id="${id}"` : '');
  // An emoji or a word at (x, y).
  const E = (x, y, e, { s = 30, c = 'p', t = 0, id = '' } = {}) => `<text x="${x}" y="${y}" font-size="${s}" class="${c}" ${d(t)}${at(id)}>${e}</text>`;
  const T = (x, y, text, { s = 20, c = 'p', t = 0, fill = INK, id = '' } = {}) => `<text x="${x}" y="${y}" font-size="${s}" fill="${fill}" class="${c}" ${d(t)}${at(id)}>${text}</text>`;
  const spread = (n, cx, gap) => [...Array(n)].map((_, i) => cx + (i - (n - 1) / 2) * gap);
  const row = (e, n, y, { gap = 42, cx = 160, s = 32, t = 0, step = 0.15, c = 'p' } = {}) => spread(n, cx, gap).map((x, i) => E(x, y, e, { s, c, t: t + i * step })).join('');
  // A row of things, then a number pops up over each one in turn (one number for each thing).
  const counted = (e, n, y, { gap = 46, cx = 160, s = 34, t = 0, each = 0.8, glowLast = false } = {}) => spread(n, cx, gap).map((x, i) =>
    E(x, y, e, { s, c: 'f', t: 0 }) + T(x, y - 34, i + 1, { s: 22, t: t + i * each, fill: '#7b2cbf' })
    + (glowLast && i === n - 1 ? `<circle cx="${x}" cy="${y - 34}" r="16" fill="none" stroke="#ffb703" stroke-width="4" class="p" ${d(t + n * each)}/>` : '')).join('');
  const tick = (x, y, t = 0, s = 30) => E(x, y, '✅', { s, t });
  const cross = (x, y, t = 0, s = 30) => E(x, y, '❌', { s, t });
  const box = (x, y, w, h, { fill = '#fff', stroke = INK, c = 'f', t = 0, r = 10, id = '', sw = 3 } = {}) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" class="${c}" ${d(t)}${at(id)}/>`;
  const tile = (x, y, text, { w = 44, fill = '#fff6c2', t = 0, c = 'p', id = '', s = 26, colour = INK } = {}) =>
    `<g class="${c}" ${d(t)}${at(id)}>${box(x - w / 2, y - 24, w, 48, { fill, c: '', r: 10 })}${T(x, y + 1, text, { s, c: '', fill: colour })}</g>`;

  // A number line from a to b. Returns the picture and where each number is.
  const line = (a, b, { y = 150, x0 = 26, x1 = 294, t = 0, every = 1, s = 14, ticks = 1 } = {}) => {
    const xOf = (n) => x0 + ((n - a) / (b - a)) * (x1 - x0);
    let svg = `<line x1="${x0 - 10}" y1="${y}" x2="${x1 + 10}" y2="${y}" stroke="${INK}" stroke-width="3" stroke-linecap="round" class="f" ${d(t)}/>`;
    for (let n = a; n <= b; n++) {
      if ((n - a) % ticks) continue;
      svg += `<line x1="${xOf(n)}" y1="${y - 6}" x2="${xOf(n)}" y2="${y + 6}" stroke="${INK}" stroke-width="2" class="f" ${d(t)}/>`;
      if ((n - a) % every === 0) svg += T(xOf(n), y + 20, n, { s, c: 'f', t });
    }
    return { svg, x: xOf };
  };
  // Hop something along: jumps through each x in turn, starting after t seconds.
  const hop = (el, xs, { t = 1, each = 0.8, up = 24 } = {}) => {
    if (!el || xs.length < 2) return;
    const n = xs.length - 1;
    const frames = [];
    xs.forEach((x, i) => {
      frames.push({ transform: `translate(${x - xs[0]}px, 0px)`, offset: i / n });
      if (i < n) frames.push({ transform: `translate(${(x + xs[i + 1]) / 2 - xs[0]}px, ${-up}px)`, offset: (i + 0.5) / n });
    });
    el.animate(frames, { duration: n * each * 1000, delay: t * 1000, fill: 'both' });
  };
  const move = (el, dx, dy, { t = 0, dur = 0.8 } = {}) => el && el.animate([{ transform: 'translate(0px, 0px)' }, { transform: `translate(${dx}px, ${dy}px)` }],
    { duration: dur * 1000, delay: t * 1000, fill: 'both', easing: 'ease-in-out' });
  const turn = (el, from, to, { t = 0, dur = 1.4 } = {}) => el && el.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }],
    { duration: dur * 1000, delay: t * 1000, fill: 'both', easing: 'ease-in-out' });
  const $ = (svg, id) => svg.querySelector(`#${id}`);

  // A clock face. Hands have ids <id>-h (short, red) and <id>-m (long, blue), turned with turn().
  const clock = (cx, cy, r, { id = 'c', t = 0, marks = [] } = {}) => {
    let svg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="4" class="f" ${d(t)}/>`;
    marks.forEach(([from, to, colour, mt]) => {
      // a coloured slice of the face, from one number to another (for "half way round")
      const p = (h) => [cx + Math.sin((h / 12) * 2 * Math.PI) * (r - 3), cy - Math.cos((h / 12) * 2 * Math.PI) * (r - 3)];
      const [ax, ay] = p(from); const [bx, by] = p(to);
      svg += `<path d="M${cx} ${cy} L${ax} ${ay} A${r - 3} ${r - 3} 0 ${to - from > 6 ? 1 : 0} 1 ${bx} ${by} Z" fill="${colour}" class="f" ${d(mt)}/>`;
    });
    for (let h = 1; h <= 12; h++) {
      const a = (h / 12) * 2 * Math.PI;
      svg += T(cx + Math.sin(a) * r * 0.78, cy - Math.cos(a) * r * 0.78, h, { s: r * 0.2, c: 'f', t });
    }
    svg += `<line id="${id}-h" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r * 0.48}" stroke="#e63946" stroke-width="8" stroke-linecap="round" style="transform-origin:${cx}px ${cy}px"/>`;
    svg += `<line id="${id}-m" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r * 0.76}" stroke="#3a86ff" stroke-width="5" stroke-linecap="round" style="transform-origin:${cx}px ${cy}px"/>`;
    return `${svg}<circle cx="${cx}" cy="${cy}" r="5" fill="${INK}"/>`;
  };
  const setClock = (svg, h, m, { from = [12, 0], t = 0.6, dur = 1.6, id = 'c' } = {}) => {
    const ha = (hh, mm) => ((hh % 12) + mm / 60) * 30;
    const ma = (hh, mm) => hh * 360 + mm * 6; // the long hand goes round once for every hour
    turn($(svg, `${id}-h`), ha(...from), ha(h, m) + (ha(h, m) < ha(...from) ? 360 : 0), { t, dur });
    turn($(svg, `${id}-m`), ma(...from) % 360, ma(...from) % 360 + (ma(h, m) - ma(...from)), { t, dur });
  };

  // A ten frame (2 rows of 5) at x, y. fills: a colour for each counter, in order (the rest stay empty).
  const frame = (x, y, cell, fills, { t = 0, step = 0.25, glowEmpty = null } = {}) => {
    let svg = '';
    for (let i = 0; i < 10; i++) {
      const cx = x + (i % 5) * cell; const cy = y + Math.floor(i / 5) * cell;
      svg += `<rect x="${cx}" y="${cy}" width="${cell}" height="${cell}" fill="#fff" stroke="${INK}" stroke-width="2.5" class="f" ${d(t)}/>`;
      if (fills[i]) svg += `<circle cx="${cx + cell / 2}" cy="${cy + cell / 2}" r="${cell * 0.36}" fill="${fills[i]}" stroke="${INK}" stroke-width="2" class="p" ${d(t + 0.3 + i * step)}/>`;
      else if (glowEmpty != null) svg += `<rect x="${cx + 3}" y="${cy + 3}" width="${cell - 6}" height="${cell - 6}" rx="4" fill="#ffe066" class="p" ${d(glowEmpty + (i - fills.filter(Boolean).length) * 0.4)}/>`;
    }
    return svg;
  };

  // A shape whose sides draw one at a time, numbered, then its corners pop.
  const sides = (pts, { t = 0, step = 0.7, colour = '#3a86ff', corners = true, fill = '#dff3ff' } = {}) => {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length; const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    let svg = `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${fill}" class="f" ${d(t)}/>`;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const mx = (p[0] + q[0]) / 2; const my = (p[1] + q[1]) / 2;
      const k = 16 / Math.max(1, Math.hypot(mx - cx, my - cy));
      svg += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${colour}" stroke-width="6" stroke-linecap="round" class="dr" ${d(t + i * step)}/>`;
      svg += T(mx + (mx - cx) * k, my + (my - cy) * k, i + 1, { s: 15, t: t + i * step + 0.4, fill: colour });
    });
    if (corners) pts.forEach((p, i) => { svg += `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="#ff006e" stroke="#fff" stroke-width="2" class="p" ${d(t + pts.length * step + 0.3 + i * 0.35)}/>`; });
    return svg;
  };
  const poly = (n, cx, cy, r, turnBy = 0) => [...Array(n)].map((_, i) => {
    const a = turnBy + (i / n) * 2 * Math.PI;
    return [Math.round(cx + Math.sin(a) * r), Math.round(cy - Math.cos(a) * r)];
  });

  // A round pizza cut into parts: cuts are angles (degrees from the top) for straight cuts through the middle,
  // or { x } for a cut straight down at that x (not through the middle, so not equal).
  const pizza = (cx, cy, r, { t = 0, cuts = [], colours = [], step = 0.6 } = {}) => {
    let svg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffd27a" stroke="#c97b1a" stroke-width="5" class="p" ${d(t)}/>`;
    svg += [[-0.4, -0.3], [0.35, -0.45], [-0.5, 0.35], [0.4, 0.4], [0, 0.05]].map(([a, b], i) =>
      `<circle cx="${cx + a * r}" cy="${cy + b * r}" r="${r * 0.11}" fill="#e63946" class="p" ${d(t + 0.2 + i * 0.05)}/>`).join('');
    colours.forEach(([from, to, colour, ct]) => {
      const p = (deg) => [cx + Math.sin((deg * Math.PI) / 180) * r, cy - Math.cos((deg * Math.PI) / 180) * r];
      const [ax, ay] = p(from); const [bx, by] = p(to);
      svg += `<path d="M${cx} ${cy} L${ax} ${ay} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${bx} ${by} Z" fill="${colour}" opacity=".55" class="f" ${d(ct)}/>`;
    });
    cuts.forEach((c, i) => {
      if (typeof c === 'object') {
        const h = Math.sqrt(r * r - (c.x - cx) ** 2);
        svg += `<line x1="${c.x}" y1="${cy - h}" x2="${c.x}" y2="${cy + h}" stroke="${INK}" stroke-width="4" class="dr" ${d(t + 0.8 + i * step)}/>`;
      } else {
        const a = (c * Math.PI) / 180;
        svg += `<line x1="${cx - Math.sin(a) * r}" y1="${cy + Math.cos(a) * r}" x2="${cx + Math.sin(a) * r}" y2="${cy - Math.cos(a) * r}" stroke="${INK}" stroke-width="4" class="dr" ${d(t + 0.8 + i * step)}/>`;
      }
    });
    return svg;
  };

  // A balance: the beam (id beam) can tip with turn(). Pans hang from its ends.
  const balance = (cx, y, left, right, { t = 0 } = {}) => `
    <polygon points="${cx},${y} ${cx - 22},${y + 70} ${cx + 22},${y + 70}" fill="#bde0fe" stroke="${INK}" stroke-width="3" class="f" ${d(t)}/>
    <g id="beam" style="transform-origin:${cx}px ${y}px">
      <line x1="${cx - 110}" y1="${y}" x2="${cx + 110}" y2="${y}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
      <path d="M${cx - 150} ${y + 10} h80 l-12 22 h-56 Z" fill="#ffd6a5" stroke="${INK}" stroke-width="3"/>
      <path d="M${cx + 70} ${y + 10} h80 l-12 22 h-56 Z" fill="#ffd6a5" stroke="${INK}" stroke-width="3"/>
      <line x1="${cx - 110}" y1="${y}" x2="${cx - 110}" y2="${y + 10}" stroke="${INK}" stroke-width="3"/>
      <line x1="${cx + 110}" y1="${y}" x2="${cx + 110}" y2="${y + 10}" stroke="${INK}" stroke-width="3"/>
      ${T(cx - 110, y - 14, left, { s: 22, t: t + 0.4 })}${T(cx + 110, y - 14, right, { s: 22, t: t + 0.8 })}
    </g>`;

  // Sticks for tens and ones: single sticks, and bundles of ten with a band round them.
  const stick = (x, y, { t = 0, h = 60, colour = '#f4a261' } = {}) => `<rect x="${x - 3}" y="${y}" width="6" height="${h}" rx="3" fill="${colour}" stroke="${INK}" stroke-width="1.5" class="p" ${d(t)}/>`;
  const bundle = (x, y, { t = 0, h = 60, w = 33 } = {}) => `<g class="p" ${d(t)}>${[...Array(10)].map((_, i) => `<rect x="${x - w / 2 + i * ((w - 6) / 9)}" y="${y}" width="6" height="${h}" rx="3" fill="#f4a261" stroke="${INK}" stroke-width="1.2"/>`).join('')}
    <rect x="${x - w / 2 - 3}" y="${y + h / 2 - 5}" width="${w + 6}" height="10" rx="4" fill="#e63946" stroke="${INK}" stroke-width="1.5"/></g>`;

  // Word chips for sentences. colour: the chip colour.
  const chipSizes = (words, { gap = 8, s = 20, cx = 160 } = {}) => {
    const widths = words.map((w) => w.length * s * 0.58 + 18);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
    let x = cx - total / 2;
    return widths.map((w) => { const one = { left: x, mid: x + w / 2, right: x + w, w }; x += w + gap; return one; });
  };
  const chips = (words, y, { t = 0, step = 0.35, gap = 8, s = 20, colours = [], c = 'p', cx = 160 } = {}) => {
    const widths = words.map((w) => w.length * s * 0.58 + 18);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
    let x = cx - total / 2;
    return words.map((w, i) => {
      const cx = x + widths[i] / 2;
      x += widths[i] + gap;
      return `<g class="${c}" ${d(t + i * step)}>${box(cx - widths[i] / 2, y - 18, widths[i], 36, { fill: colours[i] || '#fff', c: '', r: 9, sw: 2 })}${T(cx, y + 1, w, { s, c: '' })}</g>`;
    }).join('');
  };

  const BG = (fill = '#f3fbff') => `<rect width="320" height="200" fill="${fill}"/>`;

  return {
    // ================= Early Stage 1 =================
    count: { scenes: [
      { say: "Let's count! When we count, we touch each thing once, and say one number.", art: BG() + row('🍎', 5, 110, { gap: 50, s: 40, step: 0.3 }) + E(40, 50, '👆', { s: 34, t: 2 }) },
      { say: 'Watch. One. Two. Three. Four. Five.', secs: 6, art: BG() + counted('🍎', 5, 120, { gap: 52, s: 40, t: 0.8, each: 0.9 }) },
      { say: 'The last number we say tells us how many. Five! There are five apples.', art: BG() + counted('🍎', 5, 130, { gap: 52, s: 36, t: 0, each: 0.05, glowLast: true }) + T(160, 40, '5 apples', { s: 30, t: 1.6, fill: '#7b2cbf' }) },
      { say: 'If things are mixed up, move each one as you count it, so you only count it once.', secs: 8,
        art: BG() + [[60, 60], [250, 50], [150, 70], [90, 150], [230, 140]].map(([x, y], i) => E(x, y, '⭐', { s: 34, c: 'f', id: `s${i}` })).join('')
          + [0, 1, 2, 3, 4].map((i) => T(60 + i * 50, 186, i + 1, { s: 18, t: 1.3 + i * 1, fill: '#7b2cbf' })).join(''),
        go: (svg) => [[60, 60], [250, 50], [150, 70], [90, 150], [230, 140]].forEach(([x, y], i) => move($(svg, `s${i}`), 60 + i * 50 - x, 160 - y, { t: 0.6 + i * 1, dur: 0.7 })) },
    ] },
    'count-on': { scenes: [
      { say: 'Numbers go in order, like steps. Each step is one more.', art: BG() + [...Array(10)].map((_, i) => tile(25 + i * 30, 120 - i * 7, i + 1, { w: 28, s: 16, t: i * 0.25 })).join('') },
      { say: 'What comes after 6? Start on 6, and hop one more. 7!', secs: 5, art: (() => { const L = line(1, 10); return BG() + L.svg + E(L.x(6), 124, '🐸', { s: 30, c: 'f', id: 'frog' }) + `<circle cx="${L.x(7)}" cy="170" r="13" fill="none" stroke="#ffb703" stroke-width="4" class="p" ${d(2.6)}/>`; })(),
        go: (svg) => { const L = line(1, 10); hop($(svg, 'frog'), [L.x(6), L.x(7)], { t: 1.6, each: 0.8 }); } },
      { say: 'What comes before 4? Hop one back. 3!', secs: 5, art: (() => { const L = line(1, 10); return BG() + L.svg + E(L.x(4), 124, '🐸', { s: 30, c: 'f', id: 'frog' }) + `<circle cx="${L.x(3)}" cy="170" r="13" fill="none" stroke="#ffb703" stroke-width="4" class="p" ${d(2.6)}/>`; })(),
        go: (svg) => { const L = line(1, 10); hop($(svg, 'frog'), [L.x(4), L.x(3)], { t: 1.6, each: 0.8 }); } },
      { say: "To count on, start at the number you know. Five. Then keep going. Six, seven, eight!", secs: 7, art: (() => { const L = line(1, 10); return BG() + L.svg + E(L.x(5), 124, '🐸', { s: 30, c: 'f', id: 'frog' }) + [6, 7, 8].map((n, i) => T(L.x(n), 90, n, { s: 22, t: 3 + i * 0.8, fill: '#7b2cbf' })).join(''); })(),
        go: (svg) => { const L = line(1, 10); hop($(svg, 'frog'), [L.x(5), L.x(6), L.x(7), L.x(8)], { t: 2.6, each: 0.8 }); } },
    ] },
    parts: { scenes: [
      { say: 'Here are 5 ladybugs.', art: BG() + row('🐞', 5, 120, { gap: 50, s: 40, step: 0.3 }) },
      { say: 'Some go under the box to hide. Now we can only see 2.', secs: 6, art: BG() + row('🐞', 5, 120, { gap: 50, s: 40, step: 0, c: 'f' })
        + `<g class="dn" ${d(1.4)}>${box(42, 84, 156, 74, { fill: '#c98b4a', c: '', r: 8 })}${E(120, 121, '📦', { s: 30, c: '' })}</g>` },
      { say: 'Lift the box! 3 were hiding. 3 and 2 make 5.', secs: 6, art: BG() + row('🐞', 5, 140, { gap: 50, s: 40, step: 0, c: 'f' })
        + `<g id="lid"><g class="gone" ${d(1.6)}>${box(42, 104, 156, 74, { fill: '#c98b4a', c: '', r: 8 })}${E(120, 141, '📦', { s: 30, c: '' })}</g></g>`
        + T(110, 40, '3', { s: 34, t: 2.2, fill: '#e63946' }) + T(160, 40, 'and', { s: 22, t: 2.6 }) + T(210, 40, '2', { s: 34, t: 3, fill: '#3a86ff' }) + T(160, 82, 'make 5', { s: 26, t: 3.6, fill: '#7b2cbf' }),
        go: (svg) => move($(svg, 'lid'), 0, -60, { t: 1, dur: 1 }) },
      { say: "So if you know how many there are altogether, count the ones you can see. Then think: how many more make the whole?", secs: 9,
        art: BG() + frame(85, 70, 30, ['#3a86ff', '#3a86ff', null, null, null], { glowEmpty: 3 }) + T(160, 40, '5 altogether', { s: 22, t: 2 }) },
    ] },
    'more-less': { scenes: [
      { say: 'Which has more? It can be hard to tell when they are mixed up.', art: BG()
        + [[50, 60], [110, 40], [80, 120], [140, 100]].map(([x, y], i) => E(x, y, '🔴', { s: 26, t: i * 0.2 })).join('')
        + [[190, 50], [250, 40], [220, 100], [280, 90], [200, 150], [270, 150]].map(([x, y], i) => E(x, y, '🔵', { s: 26, t: 1 + i * 0.2 })).join('') },
      { say: 'Line them up and match them, one to one. The blue row has some left over. So blue has more!', secs: 8,
        art: BG() + row('🔴', 4, 70, { gap: 44, cx: 50 + 1.5 * 44, s: 28, step: 0.3 }) + row('🔵', 6, 130, { gap: 44, cx: 50 + 2.5 * 44, s: 28, step: 0.3 })
          + [0, 1, 2, 3].map((i) => `<line x1="${50 + i * 44}" y1="86" x2="${50 + i * 44}" y2="114" stroke="${INK}" stroke-width="2" stroke-dasharray="4 4" class="f" ${d(2 + i * 0.4)}/>`).join('')
          + `<rect x="${50 + 4 * 44 - 22}" y="108" width="88" height="44" rx="14" fill="none" stroke="#ffb703" stroke-width="4" class="p" ${d(4)}/>` },
      { say: 'One more means add one. 3 stars. One more makes 4.', secs: 6, art: BG() + row('⭐', 3, 100, { gap: 50, cx: 135, s: 38, step: 0.3 }) + E(235, 100, '⭐', { s: 38, c: 'dn', t: 2 }) + T(160, 170, '3 → 4', { s: 28, t: 2.6, fill: '#2b8a3e' }) },
      { say: 'One less means take one away. 4 stars. One less makes 3.', secs: 6, art: BG() + row('⭐', 3, 100, { gap: 50, cx: 135, s: 38, step: 0 }) + E(235, 100, '⭐', { s: 38, c: 'o', t: 1.8 }) + T(160, 170, '4 → 3', { s: 28, t: 2.6, fill: '#e63946' }) },
    ] },
    patterns: { scenes: [
      { say: 'A pattern is something that repeats, again and again.', art: BG() + ['🍎', '🍌', '🍎', '🍌', '🍎', '🍌'].map((e, i) => E(35 + i * 50, 100, e, { s: 36, t: i * 0.35 })).join('') },
      { say: 'Find the part that repeats. Apple, banana. Apple, banana. Apple, banana.', secs: 7, art: BG() + ['🍎', '🍌', '🍎', '🍌', '🍎', '🍌'].map((e, i) => E(35 + i * 50, 100, e, { s: 36, c: 'f' })).join('')
        + [0, 1, 2].map((i) => `<rect x="${12 + i * 100}" y="70" width="96" height="60" rx="16" fill="none" stroke="#7b2cbf" stroke-width="4" class="p" ${d(1.2 + i * 1.3)}/>`).join('') },
      { say: 'What comes next? Say it out loud. Apple, banana, apple, banana, apple, and then... banana!', secs: 8, art: BG() + ['🍎', '🍌', '🍎', '🍌', '🍎'].map((e, i) => E(35 + i * 50, 100, e, { s: 36, c: 'f' })).join('')
        + E(285, 100, '❓', { s: 36, c: 'o', t: 5 }) + E(285, 100, '🍌', { s: 40, t: 5.4 }) },
      { say: 'Patterns can be longer, like red, red, blue. Red, red, blue.', secs: 6, art: BG() + ['🔴', '🔴', '🔵', '🔴', '🔴', '🔵'].map((e, i) => E(35 + i * 50, 100, e, { s: 32, t: i * 0.4 })).join('')
        + [0, 1].map((i) => `<rect x="${12 + i * 150}" y="72" width="146" height="56" rx="16" fill="none" stroke="#7b2cbf" stroke-width="4" class="p" ${d(3 + i)}/>`).join('') },
    ] },
    sharing: { scenes: [
      { say: 'Sharing fairly means everyone gets the same.', art: BG() + E(80, 60, '🐻', { s: 44 }) + E(240, 60, '🐰', { s: 44, t: 0.3 })
        + `<ellipse cx="80" cy="150" rx="55" ry="18" fill="#fff" stroke="${INK}" stroke-width="3" class="f"/><ellipse cx="240" cy="150" rx="55" ry="18" fill="#fff" stroke="${INK}" stroke-width="3" class="f"/>`
        + row('🍪', 6, 105, { gap: 26, s: 22, step: 0.15, t: 0.8 }) },
      { say: "Give one each, again and again, until they're all gone. One for you, one for you.", secs: 8,
        art: BG() + E(80, 60, '🐻', { s: 44, c: 'f' }) + E(240, 60, '🐰', { s: 44, c: 'f' })
          + `<ellipse cx="80" cy="150" rx="55" ry="18" fill="#fff" stroke="${INK}" stroke-width="3"/><ellipse cx="240" cy="150" rx="55" ry="18" fill="#fff" stroke="${INK}" stroke-width="3"/>`
          + spread(6, 160, 26).map((x, i) => E(x, 105, '🍪', { s: 22, c: 'f', id: `k${i}` })).join(''),
        go: (svg) => spread(6, 160, 26).forEach((x, i) => { const toX = (i % 2 ? 240 : 80) + (Math.floor(i / 2) - 1) * 28; move($(svg, `k${i}`), toX - x, 42, { t: 0.8 + i * 0.9, dur: 0.7 }); }) },
      { say: 'Each friend has 3. Fair! Equal groups have the same number in each group.', art: BG() + E(80, 60, '🐻', { s: 44, c: 'f' }) + E(240, 60, '🐰', { s: 44, c: 'f' })
        + `<ellipse cx="80" cy="150" rx="55" ry="18" fill="#fff" stroke="${INK}" stroke-width="3"/><ellipse cx="240" cy="150" rx="55" ry="18" fill="#fff" stroke="${INK}" stroke-width="3"/>`
        + row('🍪', 3, 147, { gap: 28, cx: 80, s: 22, c: 'f' }) + row('🍪', 3, 147, { gap: 28, cx: 240, s: 22, c: 'f' })
        + T(80, 190, '3', { s: 20, t: 1 }) + T(240, 190, '3', { s: 20, t: 1.3 }) + E(160, 100, '✅', { s: 34, t: 2 }) },
    ] },
    length: { scenes: [
      { say: 'Which pencil is longer? It is hard to tell when they start in different places.', art: BG()
        + `<g class="sl"><rect x="90" y="60" width="150" height="20" rx="4" fill="#ffd23f" stroke="${INK}" stroke-width="2"/><polygon points="240,60 262,70 240,80" fill="#f5cba7" stroke="${INK}" stroke-width="2"/></g>`
        + `<g class="sl" ${d(0.4)}><rect x="30" y="120" width="170" height="20" rx="4" fill="#3a86ff" stroke="${INK}" stroke-width="2"/><polygon points="200,120 222,130 200,140" fill="#f5cba7" stroke="${INK}" stroke-width="2"/></g>` },
      { say: 'Line up the ends first. Start them at the same place.', secs: 5, art: BG() + `<line x1="40" y1="30" x2="40" y2="170" stroke="#e63946" stroke-width="3" stroke-dasharray="6 6" class="f"/>`
        + `<g id="a"><rect x="90" y="60" width="150" height="20" rx="4" fill="#ffd23f" stroke="${INK}" stroke-width="2"/><polygon points="240,60 262,70 240,80" fill="#f5cba7" stroke="${INK}" stroke-width="2"/></g>`
        + `<g id="b"><rect x="30" y="120" width="170" height="20" rx="4" fill="#3a86ff" stroke="${INK}" stroke-width="2"/><polygon points="200,120 222,130 200,140" fill="#f5cba7" stroke="${INK}" stroke-width="2"/></g>`,
        go: (svg) => { move($(svg, 'a'), -50, 0, { t: 1.2 }); move($(svg, 'b'), 10, 0, { t: 1.2 }); } },
      { say: 'Now look at the other end. The one that sticks out further is longer. The other one is shorter.', art: BG() + `<line x1="40" y1="30" x2="40" y2="170" stroke="#e63946" stroke-width="3" stroke-dasharray="6 6"/>`
        + `<rect x="40" y="60" width="150" height="20" rx="4" fill="#ffd23f" stroke="${INK}" stroke-width="2"/><polygon points="190,60 212,70 190,80" fill="#f5cba7" stroke="${INK}" stroke-width="2"/>`
        + `<rect x="40" y="120" width="170" height="20" rx="4" fill="#3a86ff" stroke="${INK}" stroke-width="2"/><polygon points="210,120 232,130 210,140" fill="#f5cba7" stroke="${INK}" stroke-width="2"/>`
        + T(272, 130, 'longer', { s: 18, t: 1.5, fill: '#3a86ff' }) + T(255, 70, 'shorter', { s: 18, t: 3, fill: '#b8860b' }) },
    ] },
    shapes: { scenes: [
      { say: 'Shapes have sides and corners. Count the sides of the triangle. 1, 2, 3. And 3 corners.', secs: 8, art: BG() + sides([[160, 30], [250, 170], [70, 170]]) },
      { say: 'A square has 4 sides, all the same length, and 4 corners.', secs: 7, art: BG() + sides([[100, 40], [220, 40], [220, 160], [100, 160]], { colour: '#2b8a3e', fill: '#e3f8e6' }) },
      { say: 'A rectangle has 4 sides too. 2 long sides and 2 short sides.', secs: 7, art: BG() + sides([[50, 60], [270, 60], [270, 150], [50, 150]], { colour: '#e65100', fill: '#ffe8d6', corners: false })
        + T(100, 40, 'long', { s: 16, t: 3.4, fill: '#e65100' }) + T(294, 135, 'short', { s: 14, t: 3.8, fill: '#e65100' }) },
      { say: 'A circle is round. It has no sides and no corners!', art: BG() + `<circle cx="160" cy="100" r="70" fill="#ffe0f0" stroke="#ff006e" stroke-width="6" class="dr" style="--d:0.3s;stroke-dasharray:440"/>` + T(160, 100, '0 corners', { s: 20, t: 1.8, fill: '#ff006e' }) },
    ] },
    clock: { scenes: [
      { say: 'A clock has two hands. The short red hand tells the hour. The long blue hand tells the minutes.', secs: 7, art: BG() + clock(160, 100, 85) + E(40, 50, '👉', { s: 28, t: 1.4 }), go: (svg) => setClock(svg, 4, 0, { from: [4, 0], t: 0, dur: 0.05 }) },
      { say: "When the long hand points straight up to 12, it is something o'clock.", secs: 6, art: BG() + clock(160, 100, 85), go: (svg) => setClock(svg, 2, 0, { from: [1, 45], t: 1, dur: 1.4 }) },
      { say: "Then look at the short hand. It points to 3. So it's 3 o'clock!", secs: 6, art: BG() + clock(110, 100, 85) + T(260, 100, "3 o'clock", { s: 24, t: 2.4, fill: '#7b2cbf' }),
        go: (svg) => setClock(svg, 3, 0, { from: [12, 0], t: 0.8, dur: 1.4 }) },
      { say: "Long hand on 12, short hand on 7. 7 o'clock!", secs: 5, art: BG() + clock(110, 100, 85) + T(260, 100, "7 o'clock", { s: 24, t: 2.4, fill: '#7b2cbf' }),
        go: (svg) => setClock(svg, 7, 0, { from: [3, 0], t: 0.6, dur: 1.6 }) },
    ] },
    sounds: { scenes: [
      { say: 'Every letter makes a sound. S says sss, like a snake.', art: BG() + tile(110, 100, 's', { w: 70, s: 46 }) + E(220, 100, '🐍', { s: 60, t: 0.8 }) },
      { say: 'A says a, like apple. T says t, like tap.', secs: 6, art: BG() + tile(70, 70, 'a', { w: 60, s: 40 }) + E(160, 70, '🍎', { s: 44, t: 0.6 }) + tile(70, 150, 't', { w: 60, s: 40, t: 1.8 }) + E(160, 150, '🚰', { s: 44, t: 2.4 }) },
      { say: 'Say the sounds, then push them together. Sss, a, t. Sat!', secs: 7, art: BG() + tile(70, 80, 's', { w: 60, s: 40, c: 'f', id: 'l0' }) + tile(160, 80, 'a', { w: 60, s: 40, c: 'f', id: 'l1' }) + tile(250, 80, 't', { w: 60, s: 40, c: 'f', id: 'l2' })
        + T(160, 165, 'sat', { s: 40, t: 4.4, fill: '#7b2cbf' }),
        go: (svg) => { move($(svg, 'l0'), 30, 0, { t: 3, dur: 0.7 }); move($(svg, 'l2'), -30, 0, { t: 3, dur: 0.7 }); } },
    ] },
    rhyme: { scenes: [
      { say: 'Rhyming words sound the same at the end. Cat. Hat.', art: BG() + E(90, 80, '🐱', { s: 56 }) + E(230, 80, '🎩', { s: 56, t: 0.6 }) + T(90, 160, 'c<tspan fill="#ff006e">at</tspan>', { s: 34, t: 1 }) + T(230, 160, 'h<tspan fill="#ff006e">at</tspan>', { s: 34, t: 1.4 }) },
      { say: 'Listen to the end. Cat, hat. At, at. Mat rhymes too!', secs: 6, art: BG() + [['cat', 60], ['hat', 160], ['mat', 260]].map(([w, x], i) => T(x, 100, `${w[0]}<tspan fill="#ff006e">${w.slice(1)}</tspan>`, { s: 38, t: i * 0.8 })).join('') + tick(260, 160, 3) },
      { say: "Does dog rhyme with cat? No. Dog ends with og. Cat ends with at.", secs: 6, art: BG() + E(90, 80, '🐱', { s: 50 }) + E(230, 80, '🐶', { s: 50, t: 0.5 }) + T(90, 155, 'c<tspan fill="#ff006e">at</tspan>', { s: 32 }) + T(230, 155, 'd<tspan fill="#3a86ff">og</tspan>', { s: 32, t: 1 }) + cross(160, 110, 2) },
    ] },
    sentence: { scenes: (() => {
      const w = ['the', 'cat', 'sat']; const c = chipSizes(w, { s: 26 });
      const c2 = chipSizes(['The', 'cat', 'sat.'], { s: 26, gap: 18, cx: 150 });
      return [
        { say: 'A sentence starts with a capital letter. A big letter.', secs: 5, art: BG() + chips(w, 100, { s: 26 })
          + `<g class="p" ${d(1.8)}>${box(c[0].left, 82, c[0].w, 36, { fill: '#ffe0e0', c: '', r: 9, sw: 2 })}${T(c[0].mid, 101, '<tspan fill="#e63946" font-size="32">T</tspan>he', { s: 26, c: '' })}</g>` },
        { say: 'It ends with a full stop. A little dot that says stop.', art: BG() + chips(['The', 'cat', 'sat'], 100, { s: 26, c: 'f' }) + `<circle cx="${c[2].right + 9}" cy="110" r="6" fill="#e63946" class="p" style="--d:1.2s"/>` + E(c[2].right + 30, 60, '🛑', { s: 30, t: 1.6 }) },
        { say: 'And we leave a space between words, so we can read each word.', secs: 6, art: BG() + T(150, 70, 'Thecatsat.', { s: 30, c: 'f' }) + cross(275, 70, 1) + chips(['The', 'cat', 'sat.'], 145, { s: 26, t: 2, gap: 18, cx: 150 }) + tick(c2[2].right + 24, 145, 3.4) },
      ];
    })() },

    // ================= Stage 1 =================
    'tens-ones': { scenes: [
      { say: 'Bundles help us count big numbers. Ten sticks make one bundle of ten.', secs: 7, art: BG() + [...Array(10)].map((_, i) => stick(115 + i * 10, 50, { t: i * 0.25 })).join('') + `<rect x="106" y="75" width="108" height="10" rx="4" fill="#e63946" class="p" style="--d:3s"/>` + T(160, 150, '10 = 1 ten', { s: 26, t: 3.4, fill: '#7b2cbf' }) },
      { say: '34 is 3 tens and 4 ones. Thirty, and four more.', secs: 7, art: BG() + [0, 1, 2].map((i) => bundle(50 + i * 50, 40, { t: i * 0.5 })).join('') + [0, 1, 2, 3].map((i) => stick(210 + i * 16, 40, { t: 2 + i * 0.3 })).join('')
        + T(100, 135, '3 tens', { s: 22, t: 1.6, fill: '#e65100' }) + T(234, 135, '4 ones', { s: 22, t: 3.2, fill: '#3a86ff' }) + T(160, 175, '30 + 4 = 34', { s: 24, t: 4 }) },
      { say: 'In 34, the first digit tells the tens. The second digit tells the ones.', art: BG() + T(130, 90, '3', { s: 80, fill: '#e65100' }) + T(190, 90, '4', { s: 80, t: 0.5, fill: '#3a86ff' }) + T(130, 165, 'tens', { s: 22, t: 1.6, fill: '#e65100' }) + T(190, 165, 'ones', { s: 22, t: 2.6, fill: '#3a86ff' }) },
      { say: 'Careful! 43 is different. 4 tens and 3 ones. The order matters.', art: BG() + T(90, 70, '34', { s: 46 }) + T(230, 70, '43', { s: 46, t: 0.6 })
        + [0, 1, 2].map((i) => bundle(26 + i * 30, 110, { t: 1.2, h: 44, w: 22 })).join('') + [0, 1, 2, 3].map((i) => stick(110 + i * 9, 110, { t: 1.4, h: 44 })).join('')
        + [0, 1, 2, 3].map((i) => bundle(172 + i * 30, 110, { t: 2.2, h: 44, w: 22 })).join('') + [0, 1, 2].map((i) => stick(286 + i * 9, 110, { t: 2.4, h: 44 })).join('') },
    ] },
    skip: { scenes: [
      { say: 'Skip counting means jumping by the same amount every time.', art: (() => { const L = line(0, 20, { every: 2, s: 12 }); return BG() + L.svg + E(L.x(0), 124, '🦘', { s: 30 }); })() },
      { say: 'Count by twos. 2, 4, 6, 8, 10.', secs: 6, art: (() => { const L = line(0, 20, { every: 2, s: 12 }); return BG() + L.svg + E(L.x(0), 124, '🦘', { s: 30, c: 'f', id: 'roo' }) + [2, 4, 6, 8, 10].map((n, i) => T(L.x(n), 80, n, { s: 20, t: 1.6 + i * 0.8, fill: '#7b2cbf' })).join(''); })(),
        go: (svg) => { const L = line(0, 20); hop($(svg, 'roo'), [0, 2, 4, 6, 8, 10].map(L.x), { t: 0.8, each: 0.8, up: 34 }); } },
      { say: 'Count by fives. 5, 10, 15, 20.', secs: 6, art: (() => { const L = line(0, 20, { every: 5, s: 14 }); return BG() + L.svg + E(L.x(0), 124, '🦘', { s: 30, c: 'f', id: 'roo' }) + [5, 10, 15, 20].map((n, i) => T(L.x(n), 80, n, { s: 22, t: 1.8 + i * 1, fill: '#7b2cbf' })).join(''); })(),
        go: (svg) => { const L = line(0, 20); hop($(svg, 'roo'), [0, 5, 10, 15, 20].map(L.x), { t: 0.8, each: 1, up: 46 }); } },
      { say: 'Count by tens. 10, 20, 30, 40, 50. Each jump is ten more.', secs: 7, art: (() => { const L = line(0, 50, { every: 10, s: 14, ticks: 5 }); return BG() + L.svg + E(L.x(0), 124, '🦘', { s: 30, c: 'f', id: 'roo' }) + [10, 20, 30, 40, 50].map((n, i) => T(L.x(n), 80, n, { s: 22, t: 1.6 + i * 0.8, fill: '#7b2cbf' })).join(''); })(),
        go: (svg) => { const L = line(0, 50); hop($(svg, 'roo'), [0, 10, 20, 30, 40, 50].map(L.x), { t: 0.8, each: 0.8, up: 40 }); } },
    ] },
    bonds: { scenes: [
      { say: 'A ten frame has ten spaces. Two rows of five.', art: BG() + frame(85, 60, 30, []) },
      { say: 'Here are 7 counters. How many more fill it up? Count the empty spaces. 1, 2, 3.', secs: 9, art: BG() + frame(85, 60, 30, Array(7).fill('#3a86ff'), { step: 0.2, glowEmpty: 3.6 }) },
      { say: '7 and 3 make 10. They are friends of ten!', art: BG() + frame(85, 40, 30, [...Array(7).fill('#3a86ff'), ...Array(3).fill('#ff006e')], { step: 0.05 }) + T(160, 150, '<tspan fill="#3a86ff">7</tspan> + <tspan fill="#ff006e">3</tspan> = 10', { s: 34, t: 1 }) },
      { say: 'Here are more friends of ten. Learn them by heart, and adding gets quick!', art: BG() + [[1, 9], [2, 8], [3, 7], [4, 6], [5, 5]].map(([a, b], i) => T(60 + (i % 3) * 100, 60 + Math.floor(i / 3) * 70, `${a} + ${b}`, { s: 28, t: i * 0.5, fill: '#7b2cbf' })).join('') },
    ] },
    'add-sub': { scenes: [
      { say: 'To add, start with the bigger number and count on. 8 add 3. Start on 8. 9, 10, 11!', secs: 8, art: (() => { const L = line(5, 15); return BG() + L.svg + T(160, 40, '8 + 3', { s: 30 }) + E(L.x(8), 124, '🐸', { s: 28, c: 'f', id: 'frog' }) + [9, 10, 11].map((n, i) => T(L.x(n), 90, n, { s: 18, t: 4 + i * 0.8, fill: '#7b2cbf' })).join(''); })(),
        go: (svg) => { const L = line(5, 15); hop($(svg, 'frog'), [8, 9, 10, 11].map(L.x), { t: 3.4, each: 0.8 }); } },
      { say: 'To take away, count back. 12 take away 3. Start on 12. 11, 10, 9!', secs: 8, art: (() => { const L = line(5, 15); return BG() + L.svg + T(160, 40, '12 − 3', { s: 30 }) + E(L.x(12), 124, '🐸', { s: 28, c: 'f', id: 'frog' }) + [11, 10, 9].map((n, i) => T(L.x(n), 90, n, { s: 18, t: 4 + i * 0.8, fill: '#e63946' })).join(''); })(),
        go: (svg) => { const L = line(5, 15); hop($(svg, 'frog'), [12, 11, 10, 9].map(L.x), { t: 3.4, each: 0.8 }); } },
      { say: 'Ten more is a jump of ten. 23, then 33. Only the tens digit changes!', secs: 7, art: BG() + T(90, 90, '2<tspan fill="#3a86ff">3</tspan>', { s: 50 }) + T(160, 90, '→', { s: 40, t: 1 }) + T(230, 90, '<tspan fill="#e65100">3</tspan><tspan fill="#3a86ff">3</tspan>', { s: 50, t: 1.6 }) + T(160, 160, '+ 10', { s: 30, t: 2.2, fill: '#e65100' }) },
    ] },
    doubles: { scenes: [
      { say: 'A double is the same number, twice. Like the wings of a butterfly. 3 and 3 make 6.', secs: 7, art: BG() + E(160, 100, '🦋', { s: 150 }) + `<g class="p" ${d(1.4)}><circle cx="112" cy="92" r="17" fill="#fff" stroke="${INK}" stroke-width="2"/>${T(112, 93, '3', { s: 24, c: '' })}</g><g class="p" ${d(1.8)}><circle cx="208" cy="92" r="17" fill="#fff" stroke="${INK}" stroke-width="2"/>${T(208, 93, '3', { s: 24, c: '' })}</g>` + T(160, 185, '3 + 3 = 6', { s: 22, t: 2.6 }) },
      { say: 'Double 4 is 8. Double 5 is 10. Your two hands show double 5!', secs: 7, art: BG() + T(90, 60, 'double 4 = 8', { s: 22 }) + T(90, 100, 'double 5 = 10', { s: 22, t: 1.4 }) + E(230, 90, '🖐️', { s: 54, t: 2.6 }) + E(280, 90, '🖐️', { s: 54, t: 2.9 }) },
      { say: 'Nearly doubles are one apart. 6 add 7 is double 6, and one more. 12, and one more is 13.', secs: 9, art: BG() + T(160, 50, '6 + 7', { s: 34 }) + T(160, 105, 'double 6 = 12', { s: 26, t: 2.6, fill: '#7b2cbf' }) + T(160, 155, '12 + 1 = 13', { s: 26, t: 5, fill: '#2b8a3e' }) },
      { say: 'Halving is the opposite of doubling. Half of 8 is 4. Split it into two equal parts.', secs: 7, art: BG() + spread(8, 160, 34).map((x, i) => E(x, 80, '🍓', { s: 28, c: 'f', id: `b${i}` })).join('') + T(80, 160, '4', { s: 30, t: 2.2 }) + T(240, 160, '4', { s: 30, t: 2.2 }),
        go: (svg) => spread(8, 160, 34).forEach((x, i) => move($(svg, `b${i}`), i < 4 ? -20 : 20, 0, { t: 1.2 })) },
    ] },
    equals: { scenes: [
      { say: 'The equals sign means the same as. Both sides must be worth the same, like a balance.', secs: 7, art: BG() + balance(160, 70, '3 + 2', '5') + T(160, 170, '3 + 2 = 5', { s: 26, t: 1.8 }) },
      { say: '3 add 2 equals 4 add 1. Both sides make 5, so they balance!', secs: 6, art: BG() + balance(160, 70, '3 + 2', '4 + 1') + T(160, 170, '3 + 2 = 4 + 1', { s: 26, t: 2 }) + tick(275, 170, 3) },
      { say: 'If one side is worth more, it is heavier, and they are not equal.', art: BG() + balance(160, 70, '5', '3'), go: (svg) => turn($(svg, 'beam'), 0, -12, { t: 1.2, dur: 1 }) },
      { say: 'To find a missing number, make both sides the same. 4 add what makes 6? Count on from 4. 5, 6. 2!', secs: 9, art: BG() + T(160, 80, '4 + <tspan fill="#ff006e">?</tspan> = 6', { s: 40 }) + T(140, 150, '5, 6', { s: 28, t: 4.4, fill: '#7b2cbf' }) + T(240, 150, '? = 2', { s: 28, t: 6.4, fill: '#2b8a3e' }) },
    ] },
    groups: { scenes: [
      { say: 'Equal groups have the same number in each group.', art: BG() + [60, 160, 260].map((x, g) => `<ellipse cx="${x}" cy="120" rx="44" ry="30" fill="#ffe8d6" stroke="${INK}" stroke-width="3" class="p" ${d(g * 0.4)}/>`
        + [[-14, -8], [14, -8], [-14, 12], [14, 12]].map(([a, b], i) => E(x + a, 120 + b, '🍎', { s: 18, t: 1 + g * 0.4 + i * 0.1 })).join('')).join('') + T(160, 40, '3 groups of 4', { s: 26, t: 2.4, fill: '#7b2cbf' }) },
      { say: '3 groups of 4. Count by fours. 4, 8, 12. That is 12 apples.', secs: 7, art: BG() + [60, 160, 260].map((x, g) => `<ellipse cx="${x}" cy="120" rx="44" ry="30" fill="#ffe8d6" stroke="${INK}" stroke-width="3"/>`
        + [[-14, -8], [14, -8], [-14, 12], [14, 12]].map(([a, b]) => E(x + a, 120 + b, '🍎', { s: 18, c: 'f' })).join('') + T(x, 172, (g + 1) * 4, { s: 24, t: 2 + g, fill: '#7b2cbf' })).join('') },
      { say: 'An array shows equal groups in rows. 3 rows of 4. Count the rows, then count in each row.', art: BG() + [...Array(12)].map((_, i) => `<circle cx="${100 + (i % 4) * 40}" cy="${55 + Math.floor(i / 4) * 45}" r="14" fill="#3a86ff" class="p" ${d(Math.floor(i / 4) * 0.8 + (i % 4) * 0.1)}/>`).join('')
        + [0, 1, 2].map((r) => `<rect x="76" y="${36 + r * 45}" width="168" height="38" rx="19" fill="none" stroke="#ffb703" stroke-width="3" class="p" ${d(3 + r * 0.6)}/>`).join('') },
      { say: 'Sharing is the other way. 12 shared into 3 equal groups is 4 in each group.', secs: 6, art: BG() + T(160, 45, '12 ÷ 3 = 4', { s: 30 }) + [60, 160, 260].map((x, g) => `<ellipse cx="${x}" cy="130" rx="44" ry="30" fill="#ffe8d6" stroke="${INK}" stroke-width="3" class="f"/>`
        + [[-14, -8], [14, -8], [-14, 12], [14, 12]].map(([a, b], i) => E(x + a, 130 + b, '🍪', { s: 18, c: 'dn', t: 1 + i * 0.6 + g * 0.2 })).join('')).join('') },
    ] },
    fractions: { scenes: [
      { say: 'A half is one of 2 equal parts. Cut the pizza right through the middle.', art: BG() + pizza(160, 100, 75, { cuts: [0], colours: [[0, 180, '#3a86ff', 2]] }) + T(275, 100, '½', { s: 40, t: 2.4, fill: '#3a86ff' }) },
      { say: "Equal is the important word! These two parts are not the same size, so they are not halves.", art: BG() + pizza(160, 100, 75, { cuts: [{ x: 120 }] }) + cross(280, 100, 1.6) },
      { say: 'Quarters are 4 equal parts. Cut in half, then cut in half again.', secs: 6, art: BG() + pizza(160, 100, 75, { cuts: [0, 90], step: 1.2, colours: [[0, 90, '#ff006e', 2.6]] }) + T(275, 100, '¼', { s: 40, t: 3, fill: '#ff006e' }) },
      { say: 'Half of a group means 2 equal groups. Half of 8 strawberries is 4.', secs: 6, art: BG() + spread(8, 160, 34).map((x, i) => E(x, 90, '🍓', { s: 28, c: 'f', id: `b${i}` })).join('') + `<line x1="160" y1="50" x2="160" y2="130" stroke="${INK}" stroke-width="3" stroke-dasharray="6 6" class="p" style="--d:1.4s"/>` + T(160, 170, 'half of 8 = 4', { s: 26, t: 2.4 }),
        go: (svg) => spread(8, 160, 34).forEach((x, i) => move($(svg, `b${i}`), i < 4 ? -16 : 16, 0, { t: 1 })) },
    ] },
    measure: { scenes: [
      { say: 'When we measure with blocks, there are no gaps and no overlaps.', art: BG()
        + `<rect x="40" y="50" width="200" height="22" rx="5" fill="#ffd23f" stroke="${INK}" stroke-width="2"/>` + [0, 1, 2, 3].map((i) => box(40 + i * 56, 84, 40, 26, { fill: '#bde0fe', c: 'p', t: 0.4 + i * 0.3, r: 4 })).join('') + cross(285, 97, 1.8)
        + `<rect x="40" y="130" width="200" height="22" rx="5" fill="#ffd23f" stroke="${INK}" stroke-width="2" class="f" style="--d:2.4s"/>` + [0, 1, 2, 3, 4].map((i) => box(40 + i * 40, 164, 40, 26, { fill: '#bde0fe', c: 'p', t: 2.8 + i * 0.3, r: 4 })).join('') + tick(285, 177, 4.4) },
      { say: 'A ruler starts at zero. Line up the end of the thing you measure with the zero.', secs: 6, art: BG()
        + `<rect x="30" y="110" width="270" height="44" rx="4" fill="#fff6c2" stroke="${INK}" stroke-width="2"/>` + [...Array(11)].map((_, i) => `<line x1="${40 + i * 25}" y1="110" x2="${40 + i * 25}" y2="128" stroke="${INK}" stroke-width="2"/><text x="${40 + i * 25}" y="140" font-size="12" fill="${INK}">${i}</text>`).join('')
        + `<g id="pen"><rect x="120" y="70" width="155" height="22" rx="4" fill="#3a86ff" stroke="${INK}" stroke-width="2"/><polygon points="275,70 295,81 275,92" fill="#f5cba7" stroke="${INK}" stroke-width="2"/></g>`
        + `<circle cx="40" cy="120" r="12" fill="none" stroke="#e63946" stroke-width="4" class="p" style="--d:0.6s"/>`,
        go: (svg) => move($(svg, 'pen'), -80, 0, { t: 1.6, dur: 1.2 }) },
      { say: 'Then read the number at the other end. This pencil is 7 centimetres long.', art: BG()
        + `<rect x="30" y="110" width="270" height="44" rx="4" fill="#fff6c2" stroke="${INK}" stroke-width="2"/>` + [...Array(11)].map((_, i) => `<line x1="${40 + i * 25}" y1="110" x2="${40 + i * 25}" y2="128" stroke="${INK}" stroke-width="2"/><text x="${40 + i * 25}" y="140" font-size="12" fill="${INK}">${i}</text>`).join('')
        + `<rect x="40" y="70" width="155" height="22" rx="4" fill="#3a86ff" stroke="${INK}" stroke-width="2"/><polygon points="195,70 215,81 195,92" fill="#f5cba7" stroke="${INK}" stroke-width="2"/>`
        + `<circle cx="215" cy="136" r="13" fill="none" stroke="#2b8a3e" stroke-width="4" class="p" style="--d:1.4s"/>` + T(215, 40, '7 cm', { s: 26, t: 2, fill: '#2b8a3e' }) },
    ] },
    'shapes-s1': { scenes: [
      { say: 'Count the sides to name a shape. A pentagon has 5 sides and 5 corners.', secs: 8, art: BG() + sides(poly(5, 160, 105, 75), { step: 0.6 }) },
      { say: 'A hexagon has 6 sides and 6 corners. Like a honeycomb.', secs: 8, art: BG() + sides(poly(6, 140, 100, 72), { step: 0.55, colour: '#e65100', fill: '#fff1d6' }) + E(270, 100, '🐝', { s: 40, t: 4 }) },
      { say: "Turning a shape doesn't change it. This is still a square, even when it looks like a diamond.", secs: 7, art: BG()
        + `<rect id="sq" x="110" y="50" width="100" height="100" fill="#e3f8e6" stroke="#2b8a3e" stroke-width="6" style="transform-origin:160px 100px"/>` + T(160, 185, 'still a square!', { s: 22, t: 2.8, fill: '#2b8a3e' }),
        go: (svg) => turn($(svg, 'sq'), 0, 45, { t: 1, dur: 1.4 }) },
    ] },
    'half-past': { scenes: [
      { say: 'When the long hand points down to 6, it is half past.', secs: 6, art: BG() + clock(160, 100, 85), go: (svg) => setClock(svg, 2, 30, { from: [2, 0], t: 1, dur: 1.6 }) },
      { say: 'The long hand has gone half way round the clock. Half an hour.', art: BG() + clock(160, 100, 85, { marks: [[0, 6, '#bde0fe', 0.6]] }), go: (svg) => setClock(svg, 2, 30, { from: [2, 30], t: 0, dur: 0.1 }) },
      { say: 'The short hand is half way between two numbers. Half way between 3 and 4. So it is half past 3!', secs: 8, art: BG() + clock(110, 100, 85) + T(255, 100, 'half past 3', { s: 22, t: 3, fill: '#7b2cbf' }), go: (svg) => setClock(svg, 3, 30, { from: [3, 0], t: 0.8, dur: 1.6 }) },
      { say: 'Quarter past: the long hand points to 3. Quarter to: the long hand points to 9.', secs: 8, art: BG() + clock(85, 100, 68, { id: 'a', marks: [[0, 3, '#ffe066', 0.5]] }) + clock(235, 100, 68, { id: 'b', marks: [[9, 12, '#ffe066', 2.8]] })
        + T(85, 186, 'quarter past', { s: 16, t: 1 }) + T(235, 186, 'quarter to', { s: 16, t: 3.2 }),
        go: (svg) => { setClock(svg, 4, 15, { from: [4, 0], t: 0.6, dur: 1, id: 'a' }); setClock(svg, 4, 45, { from: [4, 0], t: 2.8, dur: 1.4, id: 'b' }); } },
    ] },
    'word-types': { scenes: [
      { say: 'Nouns are naming words. People, places and things. Dog. Park. Ball.', secs: 6, art: BG() + [['🐶', 'dog'], ['🏞️', 'park'], ['⚽', 'ball']].map(([e, w], i) => E(60 + i * 100, 80, e, { s: 46, t: i * 0.8 }) + T(60 + i * 100, 145, w, { s: 24, t: i * 0.8 + 0.3, fill: '#3a86ff' })).join('') },
      { say: 'Verbs are doing words. Run. Jump. Eat.', art: BG() + [['🏃', 'run'], ['🦘', 'jump'], ['😋', 'eat']].map(([e, w], i) => E(60 + i * 100, 80, e, { s: 46, t: i * 0.8, c: i === 1 ? 'w' : 'p' }) + T(60 + i * 100, 145, w, { s: 24, t: i * 0.8 + 0.3, fill: '#e63946' })).join('') },
      { say: 'Adjectives are describing words. Big. Red. Fluffy.', art: BG() + [['🐘', 'big'], ['🍎', 'red'], ['🐑', 'fluffy']].map(([e, w], i) => E(60 + i * 100, 80, e, { s: 46, t: i * 0.8 }) + T(60 + i * 100, 145, w, { s: 24, t: i * 0.8 + 0.3, fill: '#2b8a3e' })).join('') },
      { say: 'The big dog runs. Big describes the dog. Dog is the thing. Runs is what it does.', secs: 9, art: BG() + chips(['The', 'big', 'dog', 'runs.'], 80, { s: 24, colours: ['#fff', '#d8f5dc', '#dbeafe', '#ffe0e0'], step: 1.2 })
        + T(118, 135, 'describing', { s: 14, t: 2.4, fill: '#2b8a3e' }) + T(185, 160, 'thing', { s: 14, t: 3.6, fill: '#3a86ff' }) + T(250, 135, 'doing', { s: 14, t: 4.8, fill: '#e63946' }) },
    ] },
    punctuation: { scenes: (() => {
      const q = ['Where', 'is', 'my', 'hat']; const cq = chipSizes(q, { s: 22, cx: 150 });
      const e = ['Wow,', 'a', 'rainbow']; const ce = chipSizes(e, { s: 22, cx: 150 });
      const f = ['I', 'like', 'cats']; const cf = chipSizes(f, { s: 22, cx: 150 });
      return [
        { say: 'A question asks something. It ends with a question mark.', art: BG() + chips(q, 90, { s: 22, cx: 150 }) + T(cq[3].right + 14, 90, '?', { s: 44, t: 1.8, fill: '#e63946', c: 'w' }) + E(150, 155, '🤔', { s: 40, t: 2.2 }) },
        { say: 'An exclamation mark shows a big feeling. Wow! Ouch! Hooray!', art: BG() + chips(e, 90, { s: 22, cx: 150 }) + T(ce[2].right + 12, 90, '!', { s: 44, t: 1.6, fill: '#e63946', c: 'w' }) + E(150, 155, '🌈', { s: 44, t: 2 }) },
        { say: 'A telling sentence just tells you something. It ends with a full stop.', art: BG() + chips(f, 90, { s: 22, cx: 150 }) + `<circle cx="${cf[2].right + 9}" cy="100" r="6" fill="#e63946" class="p" style="--d:1.6s"/>` + E(150, 155, '🐈', { s: 40, t: 2 }) },
        { say: 'And every sentence starts with a capital letter.', art: BG() + T(160, 100, '<tspan fill="#e63946" font-size="48">W</tspan>here is my hat?', { s: 30 }) + `<circle cx="72" cy="96" r="30" fill="none" stroke="#ffb703" stroke-width="4" class="p" style="--d:1s"/>` },
      ];
    })() },
  };
})();
