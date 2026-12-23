// The buildings on the map, brought to life. Places.art(id, cls) gives a building's picture with
// little moving parts laid over it: the spinner turns, the lighthouse shines, eyes blink, smoke puffs.
// Positions are percentages of the picture (left, top), so they fit at any size. How each part moves
// is in "Buildings come alive" in the CSS. Nothing here can be tapped: taps go to the building.
//
// Some parts are a copy of the picture cut down to one round piece (a wheel or a sweet) that turns on
// the spot, so it looks exactly like the drawing.

const Places = (() => {
  const at = (x, y) => `left:${x}%;top:${y}%`;
  // A round piece of the picture that spins on the spot. rx and ry make the same circle in pixels.
  const spinner = (id, x, y, rx, ry, cls = '') =>
    `<img class="bit spin ${cls}" src="img/places/${id}.png" alt="" style="--cx:${x}%;--cy:${y}%;clip-path:ellipse(${rx}% ${ry}% at ${x}% ${y}%)">`;
  // A bar of the graph that grows up from its bottom.
  const bar = (id, x0, x1, y0, y1, n) =>
    `<img class="bit grow" src="img/places/${id}.png" alt="" style="--n:${n};--base:${y1}%;clip-path:inset(${y0}% ${100 - x1}% ${100 - y1}% ${x0}%)">`;
  // An eye that blinks: an eyelid the colour of what's around it, with a closed-eye line.
  const eye = (x, y, w, h, lid, line, n) =>
    `<svg class="lid" viewBox="0 0 20 20" preserveAspectRatio="none" style="${at(x - w / 2, y - h / 2)};width:${w}%;height:${h}%;--n:${n}">
      <ellipse cx="10" cy="10" rx="10" ry="10" fill="${lid}"/><path d="M3 11 Q10 17 17 11" fill="none" stroke="${line}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  const smoke = (x, y) => `<i class="smoke" style="${at(x, y)}"></i><i class="smoke s2" style="${at(x, y)}"></i><i class="smoke s3" style="${at(x, y)}"></i>`;
  // A bead that slides along a rod of the abacus.
  const bead = (y, colour, n) => `<i class="bead" style="top:${y}%;--c:${colour};--n:${n}"></i>`;
  const flag = (x, y, colour, n) => `<i class="flag" style="${at(x, y)};--c:${colour};--n:${n}"></i>`;

  const LIFE = {
    'graphs-guessing': spinner('graphs-guessing', 51, 41, 20.5, 17)
      + [[19, 28, 66, 75], [31, 40, 64, 75], [44, 51, 60, 75], [57, 65, 56, 75], [69, 77, 52, 75]]
        .map(([a, b, c, d], i) => bar('graphs-guessing', a, b, c, d, i)).join(''),
    'heavy-time': eye(27.5, 42, 8.5, 6.6, '#fdf9ef', '#2c1714', 0) + eye(46.5, 42, 8.5, 6.6, '#fdf9ef', '#2c1714', 0),
    'how-many': smoke(85, 8)
      + [[51, '#ef3b36', 0], [56, '#ff9800', 1], [61, '#fdd835', 2], [66, '#43a047', 3], [71, '#1e88e5', 4], [76, '#8e24aa', 5]]
        .map(([y, c, n]) => bead(y, c, n)).join(''),
    'letters-sounds': smoke(21, 11)
      + ['a', 'b', 'c'].map((l, n) => `<i class="letter" style="--n:${n};left:${[18, 74, 44][n]}%">${l}</i>`).join(''),
    'long-short': '<i class="beam"></i><i class="beam back"></i><i class="lamp"></i>',
    'patterns-sharing': spinner('patterns-sharing', 12.5, 44.5, 5.2, 5.7) + spinner('patterns-sharing', 50, 41.5, 5.6, 6.1, 'other')
      + spinner('patterns-sharing', 87.5, 44.5, 5.2, 5.7),
    'put-together': [[49.7, 40.7, '#38a7ec', 0], [30.6, 61, '#fbc828', 1], [68.6, 61, '#fbc828', 1], [20.3, 84, '#8cdcbc', 2], [78.6, 84, '#8cdcbc', 2]]
      .map(([x, y, c, n]) => eye(x, y, 23, 12, c, '#13284f', n)).join(''),
    'solid-shapes': flag(23, 1, '#ff5d8f', 0) + flag(77, 1, '#7c4dff', 1) + flag(9, 14, '#ffd23f', 2) + flag(91, 14, '#2ec4b6', 3),
    'story-library': '<i class="glow-star"></i>'
      + [[38, 2], [62, 4], [55, -3]].map(([x, y], n) => `<i class="twinkle" style="${at(x, y)};--n:${n}">✦</i>`).join('')
      + `<i class="window-glow" style="${at(48, 42)}"></i><i class="window-glow w2" style="${at(49, 63)}"></i>`,
    'flat-shapes': '<i class="flutter f1">🦋</i><i class="flutter f2">🦋</i><i class="flutter bee">🐝</i>',
  };

  // The picture of a place with its moving parts. cls goes on the picture itself.
  const art = (id, cls) => `<span class="place-art place-${id}"><img class="${cls}" src="img/places/${id}.png" alt=""><span class="life" aria-hidden="true">${LIFE[id] || ''}</span></span>`;

  return { art };
})();
