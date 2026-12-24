// Every big idea in the Check-up has a New Knowledge lesson, and every scene builds.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const Rules = require('../js/rules.js');

const LESSONS = new Function(`${fs.readFileSync(path.join(__dirname, '../js/lessons.js'), 'utf8')}; return LESSONS;`)();

test('every big idea has a lesson, and no lesson is for an idea that does not exist', () => {
  for (const idea of Rules.IDEAS) assert.ok(LESSONS[idea.id], `no lesson for ${idea.id}`);
  for (const id of Object.keys(LESSONS)) assert.ok(Rules.idea(id), `lesson for unknown idea ${id}`);
});

test('every scene has words to say and a picture', () => {
  for (const [id, lesson] of Object.entries(LESSONS)) {
    assert.ok(lesson.scenes.length >= 3 && lesson.scenes.length <= 5, `${id} has ${lesson.scenes.length} scenes`);
    lesson.scenes.forEach((sc, i) => {
      assert.ok(typeof sc.say === 'string' && sc.say.length > 10, `${id} scene ${i} words`);
      assert.ok(typeof sc.art === 'string' && sc.art.includes('<'), `${id} scene ${i} picture`);
      assert.ok(!/undefined|NaN/.test(sc.art), `${id} scene ${i} picture has a broken value`);
      if (sc.go) assert.strictEqual(typeof sc.go, 'function');
    });
  }
});

test('learning age goes from 4 to 6 in Early Stage 1 and 6 to 8 in Stage 1', () => {
  const all = (stage, n) => Object.fromEntries(Rules.ideasFor(stage).map((x) => [x.id, n]));
  assert.strictEqual(Rules.learningAge('ES1', all('ES1', 0)), 4);
  assert.strictEqual(Rules.learningAge('ES1', all('ES1', 2)), 6);
  assert.strictEqual(Rules.learningAge('S1', all('S1', 1)), 7);
  assert.strictEqual(Rules.learningAge('S1', all('S1', 2)), 8);
});
