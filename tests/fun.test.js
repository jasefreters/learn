// Stickers, the daily quest, pet care, real-world challenges and the day-by-day log.
const test = require('node:test');
const assert = require('node:assert');
const Rules = require('../js/rules.js');

const day = new Date().toISOString().slice(0, 10);
const withPet = () => { const s = Rules.newState(); s.owned.push('pet-dog'); s.wearing.pet = 'pet-dog'; return s; };

test('stickers remember why and when, and stick on her avatar or pet', () => {
  const s = Rules.newState();
  const day = new Date().toISOString().slice(0, 10);
  Rules.apply(s, { t: 'sticker', why: 'tricky', day }, 5);
  Rules.apply(s, { t: 'sticker', why: 'trace', day }, 5);
  assert.deepStrictEqual(s.stickers.got, [['tricky', day], ['trace', day]]);
  const [a, b] = [Rules.stickerAt(0), Rules.stickerAt(1)];
  assert.strictEqual(Rules.apply(s, { t: 'stick', sticker: Rules.stickerAt(5), on: 'me' }, 5).ok, false); // not found yet
  assert.strictEqual(Rules.apply(s, { t: 'stick', sticker: a, on: 'hat' }, 5).ok, false);
  assert.ok(Rules.apply(s, { t: 'stick', sticker: a, on: 'me' }, 5).ok);
  assert.ok(Rules.apply(s, { t: 'stick', sticker: a, on: 'pet' }, 5).ok); // moves, not copied
  assert.deepStrictEqual(s.stuck, { me: [], pet: [a] });
  Rules.apply(s, { t: 'stick', sticker: b, on: 'pet' }, 5);
  Rules.apply(s, { t: 'stick', sticker: a, on: null }, 5);
  assert.deepStrictEqual(s.stuck, { me: [], pet: [b] });
});

test('stickers: every sticker once before repeats, and only a few a day', () => {
  assert.strictEqual(new Set([...Array(Rules.STICKERS.length)].map((_, i) => Rules.stickerAt(i))).size, Rules.STICKERS.length);
  const s = Rules.newState();
  for (let i = 0; i < Rules.STICKERS_A_DAY; i++) assert.strictEqual(Rules.apply(s, { t: 'sticker', why: 'brave', day }, 5).event, 'sticker');
  assert.strictEqual(Rules.apply(s, { t: 'sticker', why: 'brave', day }, 5).event, 'enough');
  assert.strictEqual(s.stickers.n, Rules.STICKERS_A_DAY);
  assert.strictEqual(Rules.apply(s, { t: 'sticker', why: 'cheat', day }, 5).ok, false);
  assert.strictEqual(Rules.apply(s, { t: 'sticker', why: 'brave', day: '2000-01-01' }, 5).ok, false);
});

test('the daily quest prize is 2 stars, once a day', () => {
  const s = Rules.newState();
  assert.deepStrictEqual(Rules.apply(s, { t: 'quest', day }, 5), { ok: true, event: 'prize', stars: 2 });
  assert.strictEqual(Rules.apply(s, { t: 'quest', day }, 5).ok, false);
  assert.strictEqual(s.wallet, 2);
});

test('pet care: xp when the pet needs it, a treat costs a star, and stars help it grow', () => {
  const s = withPet();
  const now = Date.now();
  assert.strictEqual(Rules.apply(s, { t: 'care', pet: 'pet-dog', act: 'feed', at: now }, 5).event, 'xp');
  assert.strictEqual(Rules.apply(s, { t: 'care', pet: 'pet-dog', act: 'feed', at: now + 1000 }, 5).event, 'happy');
  assert.strictEqual(Rules.apply(s, { t: 'care', pet: 'pet-dog', act: 'treat', at: now }, 5).reason, 'not-enough-stars');
  assert.strictEqual(Rules.apply(s, { t: 'care', pet: 'pet-cat', act: 'feed', at: now }, 5).ok, false); // not hers
  assert.strictEqual(Rules.apply(s, { t: 'care', pet: 'pet-dog', act: 'feed', at: now - 10 * 86400000 }, 5).ok, false);
  Rules.apply(s, { t: 'star', skill: Rules.ES1_SKILLS[0], day }, 5);
  assert.strictEqual(s.pets['pet-dog'].xp, 2);
  assert.strictEqual(Rules.apply(s, { t: 'care', pet: 'pet-dog', act: 'treat', at: now }, 5).ok, true);
  assert.strictEqual(s.wallet, 0);
  assert.strictEqual(Rules.petLevel(0), 1);
  assert.strictEqual(Rules.petLevel(50), 5);
});

test('real-world challenges: a star each, each once a day, a few a day', () => {
  const s = Rules.newState();
  ['a1', 'a2', 'a3'].forEach((id) => assert.strictEqual(Rules.apply(s, { t: 'real', id, day }, 5).ok, true));
  assert.strictEqual(Rules.apply(s, { t: 'real', id: 'a1', day }, 5).reason, 'already-done');
  assert.strictEqual(Rules.apply(s, { t: 'real', id: 'a4', day }, 5).reason, 'enough-today');
  assert.strictEqual(s.wallet, 3);
});

test('the day-by-day log counts rounds and stars, and keeps only recent days', () => {
  const s = Rules.newState();
  Rules.apply(s, { t: 'log', day, skill: 'patterns', result: 'won' }, 5);
  Rules.apply(s, { t: 'log', day, skill: 'patterns', result: 'close' }, 5);
  Rules.apply(s, { t: 'star', skill: Rules.ES1_SKILLS[0], day }, 5);
  assert.deepStrictEqual(s.days[day], { r: 2, w: 1, c: 1, st: 1, s: ['patterns'] });
  assert.strictEqual(Rules.apply(s, { t: 'log', day, result: 'huh' }, 5).ok, false);
  for (let i = 0; i < 60; i++) s.days[`2026-01-${String(i).padStart(2, '0')}`] = { r: 1, w: 0, c: 0, st: 0, s: [] };
  Rules.apply(s, { t: 'log', day, result: 'team' }, 5);
  assert.ok(Object.keys(s.days).length <= Rules.DAYS_KEPT);
});

test('a won star says when it made her pet grow a level', () => {
  const s = withPet();
  s.pets = { 'pet-dog': { xp: 4 } };
  assert.strictEqual(Rules.apply(s, { t: 'star', skill: Rules.ES1_SKILLS[0], day }, 5).petGrew, true);
  assert.strictEqual(Rules.apply(s, { t: 'star', skill: Rules.ES1_SKILLS[1], day }, 5).petGrew, false);
});
