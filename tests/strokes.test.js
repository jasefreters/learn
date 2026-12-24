// Handwriting: every letter has strokes, and the marking tells good writing from wrong writing.
const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/strokes.js');

const u = 80; const y0 = 30;
const px = (ch) => S.strokesOf(ch).map((s) => s.map((p) => S.place(p, u, 100, y0)));
const all = S.FAMILIES.map((f) => f.chars).join('');
const wobble = (pts, n) => S.resample(pts, Math.max(20, Math.ceil((S.length(pts) / u) * 14))).map(([x, y], i) => [x + Math.sin(i * 2.1) * u * n, y + Math.cos(i * 1.7) * u * n]);

test('every lower case letter, capital and number is in a family, once, with strokes and words to say', () => {
  assert.strictEqual(all.length, 26 + 26 + 10);
  assert.strictEqual(new Set(all).size, all.length);
  for (const ch of all) {
    assert.ok(S.strokesOf(ch).length > 0, ch);
    S.strokesOf(ch).flat().forEach(([x, y]) => assert.ok(x >= -0.1 && x <= 1.4 && y >= 0 && y <= 3, `${ch} stays on the lines`));
    if (!/[A-Z]/.test(ch)) assert.ok(S.letter(ch).say, ch);
  }
});

test('a careful copy scores well; the wrong letter or going the wrong way does not', () => {
  for (const ch of all) {
    const m = S.markLetter(ch, px(ch).map((s) => (s.length > 1 ? wobble(s, 0.05) : s)), u, y0);
    assert.ok(m.shape >= 70 && m.size >= 80 && m.lines >= 80, `${ch}: ${JSON.stringify(m)}`);
  }
  assert.strictEqual(S.markLetter('l', px('o'), u, y0).shape, 0);
  assert.ok(S.markLetter('c', px('c').map((s) => [...s].reverse()), u, y0).shape < 30);
  assert.ok(S.markLetter('a', px('a').map((s) => s.map(([x, y]) => [x, y + u * 0.8])), u, y0).lines < 30, 'off the lines');
  assert.ok(S.markLetter('a', px('a').map((s) => s.map(([x, y]) => [x * 2, (y - y0) * 2 + y0])), u, y0).size < 20, 'far too big');
});

test('tracing a stroke: the right way is kept, and each mistake gets the right tip', () => {
  const [o] = px('o'); const [l] = px('l');
  assert.strictEqual(S.markStroke(wobble(o, 0.04), o, u).ok, true);
  assert.strictEqual(S.markStroke([...o].reverse(), o, u).why, 'backwards');
  assert.strictEqual(S.markStroke([...l].reverse(), l, u).why, 'backwards');
  assert.strictEqual(S.markStroke(l.map(([x, y]) => [x + u * 0.7, y]), l, u).why, 'start');
  assert.strictEqual(S.markStroke(S.resample(l, 20).slice(0, 8), l, u).why, 'short');
  const dot = px('i')[1];
  assert.strictEqual(S.markStroke([[dot[0][0] + 5, dot[0][1] - 4]], dot, u).ok, true);
  assert.strictEqual(S.markStroke([[dot[0][0] + u, dot[0][1]]], dot, u).why, 'dot');
});

test('a row of letters the same size scores higher than a row of mixed sizes', () => {
  const row = (ks) => ks.map((k) => S.markLetter('a', px('a').map((s) => s.map(([x, y]) => [x * k, (y - y0 - 2 * u) * k + y0 + 2 * u])), u, y0));
  assert.ok(S.markRow(row([1, 1, 1])) === 100);
  assert.ok(S.markRow(row([0.6, 1, 1.5])) < 60);
  assert.strictEqual(S.rate(90).stars, 3);
  assert.strictEqual(S.rate(70).stars, 2);
  assert.strictEqual(S.rate(10).stars, 1);
});
