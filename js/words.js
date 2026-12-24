// Word games: rhymes, word types, describing words, spelling, syllables and editing.
// The skills follow the NSW English worksheets; every word list and sentence here is our own.
// ES1 games get level 'little' (age 4, picture answers) or 'big' (age 5). Every question is read aloud.

(() => {
  const { rand, pick, shuffle } = Learn;
  const isBig = (level) => level !== 'little';
  const isTricky = (level) => level === 'tricky';
  const opt = (key, html, label = String(key)) => ({ key, html, label });
  const wordOpts = (words) => shuffle(words).map((w) => opt(w, w));
  const pictureOpt = ([word, emoji]) => opt(word, `<span class="emo">${emoji}</span><small class="cap">${word}</small>`, word);
  const picture = (emoji, caption = '') => `<div class="spell-pic"><span class="emo">${emoji}</span>${caption ? `<p class="say-line">${caption}</p>` : ''}</div>`;
  const line = (text) => `<p class="say-line match-sentence">${text}</p>`;
  // Deals every card in a list before any comes up again, so a round doesn't repeat itself.
  const deck = (list) => { let left = []; return () => { if (!left.length) left = shuffle(list); return left.pop(); }; };

  // =====================================================================
  // Rhyme Time (ES1): pictures only. Each row is one rhyming family.
  // =====================================================================

  const RHYMES = [
    [['cat', '🐱'], ['hat', '🎩'], ['bat', '🦇']], [['bee', '🐝'], ['tree', '🌳'], ['key', '🔑']],
    [['goat', '🐐'], ['boat', '⛵'], ['coat', '🧥']], [['mouse', '🐭'], ['house', '🏠']],
    [['moon', '🌙'], ['spoon', '🥄'], ['balloon', '🎈']], [['star', '⭐'], ['car', '🚗'], ['guitar', '🎸']],
    [['sock', '🧦'], ['clock', '⏰'], ['lock', '🔒']], [['dog', '🐶'], ['frog', '🐸']], [['fox', '🦊'], ['box', '📦']],
    [['cake', '🎂'], ['snake', '🐍']], [['ring', '💍'], ['king', '🤴']], [['bed', '🛏️'], ['bread', '🍞']],
    [['pen', '🖊️'], ['hen', '🐔'], ['ten', '🔟']], [['van', '🚐'], ['pan', '🍳']], [['bug', '🐛'], ['mug', '☕']],
    [['crown', '👑'], ['clown', '🤡']], [['bell', '🔔'], ['shell', '🐚']], [['snail', '🐌'], ['whale', '🐋']],
    [['train', '🚂'], ['rain', '🌧️'], ['plane', '✈️']], [['bear', '🐻'], ['chair', '🪑'], ['pear', '🍐']],
    [['shoe', '👟'], ['two', '2️⃣']], [['sheep', '🐑'], ['jeep', '🚙']], [['nose', '👃'], ['rose', '🌹']],
    [['kite', '🪁'], ['light', '💡']], [['fish', '🐟'], ['dish', '🍽️']], [['pie', '🥧'], ['eye', '👁️']],
  ];
  const nextRhyme = deck(RHYMES);
  const rhyme = (level) => {
    if (isTricky(level) && Math.random() < 0.5) {
      // Three that rhyme and one that doesn't.
      const family = pick(RHYMES.filter((f) => f.length === 3));
      const odd = pick(pick(RHYMES.filter((f) => f !== family)));
      return {
        prompt: 'Which one does NOT rhyme?', say: 'Three of these rhyme. Which one does NOT rhyme?', words: true,
        answer: odd[0], choices: shuffle([...family, odd]).map(pictureOpt),
      };
    }
    const family = nextRhyme();
    const [target, right] = shuffle(family);
    const wrong = shuffle(RHYMES.filter((f) => f !== family)).slice(0, isTricky(level) ? 3 : isBig(level) ? 2 : 1).map(pick);
    return {
      prompt: `What rhymes with ${target[0]}?`, words: true,
      show: picture(target[1]), answer: right[0], choices: shuffle([right, ...wrong]).map(pictureOpt),
    };
  };

  // =====================================================================
  // Thing or Doing? (ES1): nouns and verbs
  // =====================================================================

  const THINGS = [['apple', '🍎'], ['chair', '🪑'], ['hat', '🎩'], ['ball', '⚽'], ['car', '🚗'], ['tree', '🌳'], ['book', '📘'],
    ['key', '🔑'], ['bed', '🛏️'], ['sock', '🧦'], ['kite', '🪁'], ['drum', '🥁'], ['spoon', '🥄'], ['shoe', '👟'], ['clock', '⏰'], ['house', '🏠']];
  const DOINGS = [['running', '🏃'], ['swimming', '🏊'], ['sleeping', '😴'], ['climbing', '🧗'], ['dancing', '💃'], ['riding', '🚴'],
    ['throwing', '🤾'], ['walking', '🚶'], ['writing', '✍️'], ['clapping', '👏'], ['waving', '👋'], ['laughing', '😂'], ['crying', '😭'], ['yawning', '🥱']];
  // [picture, sentence, word that fits, two that don't]
  const FINISH = [
    ['🐸', 'The frog can ___.', 'jump', 'pond', 'green'], ['🍽️', 'I eat an ___.', 'egg', 'sing', 'happy'],
    ['🐟', 'The fish can ___.', 'swim', 'water', 'wet'], ['🎩', 'I put on my ___.', 'hat', 'run', 'big'],
    ['🐦', 'The bird can ___.', 'fly', 'egg', 'little'], ['🛏️', 'I sleep in my ___.', 'bed', 'jump', 'soft'],
    ['📘', 'I read a ___.', 'book', 'hop', 'loud'], ['🐶', 'The dog can ___.', 'dig', 'bone', 'brown'],
    ['⚽', 'I kick the ___.', 'ball', 'eat', 'fast'], ['👶', 'The baby can ___.', 'cry', 'cot', 'small'],
    ['🚌', 'We go on the ___.', 'bus', 'sit', 'red'], ['🐴', 'The horse can ___.', 'run', 'grass', 'tall'],
  ];
  const nextThing = deck(THINGS);
  const nextDoing = deck(DOINGS);
  const nextFinish = deck(FINISH);
  const nounVerb = (level) => {
    const doing = Math.random() < 0.5;
    const thing = nextThing();
    const action = nextDoing();
    if (!isBig(level)) {
      return {
        prompt: doing ? 'Which one is something you do?' : 'Which one is a thing?', words: true,
        answer: (doing ? action : thing)[0], choices: shuffle([thing, action]).map(pictureOpt),
      };
    }
    if (isTricky(level) && Math.random() < 0.5) {
      // Words only, no pictures: one doing word and two things (or the other way).
      const pool = doing ? THINGS : DOINGS;
      const right = (doing ? action : thing)[0];
      const wrong = shuffle(pool.filter((x) => x[0] !== right)).slice(0, 2).map((x) => x[0]);
      const all = shuffle([right, ...wrong]);
      return {
        prompt: doing ? 'Which word is something you do?' : 'Which word is a thing?',
        say: `${all.join(', ')}. Which one is ${doing ? 'something you do' : 'a thing'}?`, words: true,
        answer: right, choices: all.map((w) => opt(w, w)),
      };
    }
    if (Math.random() < (isTricky(level) ? 0.7 : 0.4)) {
      const [emoji, sentence, right, ...wrong] = nextFinish();
      return {
        prompt: 'Which word fits?', say: `${sentence} Which word fits?`, words: true,
        show: picture(emoji, sentence), answer: right, choices: wordOpts([right, ...wrong]),
      };
    }
    const [word, emoji] = doing ? action : thing;
    return {
      prompt: 'Is it a thing or something you do?', say: `${word}. Is it a thing, or something you do?`,
      show: picture(emoji, word), answer: doing ? 'verb' : 'noun', layout: 'column',
      choices: [opt('noun', '<span class="sentence">A thing (noun)</span>', 'a thing, a noun'),
        opt('verb', '<span class="sentence">Something you do (verb)</span>', 'something you do, a verb')],
    };
  };

  // =====================================================================
  // Describe It (ES1): adjectives
  // =====================================================================

  // [describing word, the picture it fits, one it doesn't]
  const WHICH_IS = [
    ['cold', ['ice', '🧊'], ['fire', '🔥']], ['hot', ['sun', '☀️'], ['ice cream', '🍦']], ['big', ['elephant', '🐘'], ['ant', '🐜']],
    ['small', ['ladybird', '🐞'], ['whale', '🐋']], ['spiky', ['cactus', '🌵'], ['balloon', '🎈']], ['fast', ['rocket', '🚀'], ['snail', '🐌']],
    ['slow', ['turtle', '🐢'], ['racing car', '🏎️']], ['wet', ['rain', '🌧️'], ['cactus', '🌵']], ['fluffy', ['sheep', '🐑'], ['rock', '🪨']],
    ['round', ['ball', '⚽'], ['box', '📦']], ['yellow', ['banana', '🍌'], ['strawberry', '🍓']], ['green', ['frog', '🐸'], ['pig', '🐷']],
    ['loud', ['drum', '🥁'], ['feather', '🪶']], ['sweet', ['lolly', '🍭'], ['lemon', '🍋']], ['tall', ['giraffe', '🦒'], ['mouse', '🐭']],
    ['sour', ['lemon', '🍋'], ['lolly', '🍭']],
  ];
  // [the thing, picture, word that fits, two that don't]
  const DESCRIBE = [
    ['ice', '🧊', 'cold', 'noisy', 'furry'], ['cactus', '🌵', 'spiky', 'soft', 'fast'], ['elephant', '🐘', 'big', 'tiny', 'square'],
    ['lemon', '🍋', 'sour', 'loud', 'hairy'], ['fire', '🔥', 'hot', 'wet', 'furry'], ['snail', '🐌', 'slow', 'fast', 'loud'],
    ['drum', '🥁', 'loud', 'sleepy', 'juicy'], ['sheep', '🐑', 'woolly', 'shiny', 'spiky'], ['lolly', '🍭', 'sweet', 'angry', 'furry'],
    ['ant', '🐜', 'tiny', 'huge', 'fluffy'], ['ball', '⚽', 'round', 'square', 'hungry'], ['giraffe', '🦒', 'tall', 'short', 'round'],
    ['watermelon', '🍉', 'juicy', 'noisy', 'hairy'], ['diamond', '💎', 'shiny', 'soft', 'sleepy'], ['rocket', '🚀', 'fast', 'slow', 'furry'],
    ['rock', '🪨', 'hard', 'fluffy', 'hungry'], ['feather', '🪶', 'light', 'heavy', 'loud'], ['rainbow', '🌈', 'colourful', 'grumpy', 'hard'],
  ];
  const nextWhichIs = deck(WHICH_IS);
  const nextDescribe = deck(DESCRIBE);
  // Describing words and their opposites.
  const OPPOSITES = [['big', 'small'], ['hot', 'cold'], ['fast', 'slow'], ['wet', 'dry'], ['happy', 'sad'], ['loud', 'quiet'],
    ['tall', 'short'], ['hard', 'soft'], ['full', 'empty'], ['heavy', 'light'], ['old', 'new'], ['clean', 'dirty']];
  const describe = (level) => {
    if (isTricky(level) && Math.random() < 0.5) {
      const pair = shuffle(pick(OPPOSITES));
      const wrong = shuffle(OPPOSITES.filter((x) => !x.includes(pair[0]))).slice(0, 2).map(pick);
      return {
        prompt: `What is the opposite of ${pair[0]}?`, words: true,
        answer: pair[1], choices: wordOpts([pair[1], ...wrong]),
      };
    }
    if (!isBig(level)) {
      const [word, right, wrong] = nextWhichIs();
      return { prompt: `Which one is ${word}?`, words: true, answer: right[0], choices: shuffle([right, wrong]).map(pictureOpt) };
    }
    const [thing, emoji, right, ...wrong] = nextDescribe();
    return {
      prompt: `Which word describes the ${thing}?`, words: true,
      show: picture(emoji), answer: right, choices: wordOpts([right, ...wrong]),
    };
  };

  // =====================================================================
  // Word Detective (Stage 1): find the noun, verb, adjective or pronoun
  // =====================================================================

  const KINDS = { noun: 'naming', verb: 'doing', adjective: 'describing', pronoun: 'stand-in' };
  // A kind is listed only when the sentence has exactly one of them.
  const CLUES = [
    ['The frog hops into the pond.', { verb: 'hops' }],
    ['The muddy dog sat down.', { adjective: 'muddy', noun: 'dog', verb: 'sat' }],
    ['We swam in the pool.', { noun: 'pool', verb: 'swam', pronoun: 'We' }],
    ['She kicked the red ball.', { noun: 'ball', verb: 'kicked', adjective: 'red', pronoun: 'She' }],
    ['They ate a huge cake.', { noun: 'cake', verb: 'ate', adjective: 'huge', pronoun: 'They' }],
    ['He found an old coin.', { noun: 'coin', verb: 'found', adjective: 'old', pronoun: 'He' }],
    ['I climbed the tall tree.', { noun: 'tree', verb: 'climbed', adjective: 'tall', pronoun: 'I' }],
    ['The little bird sang loudly.', { adjective: 'little', noun: 'bird', verb: 'sang' }],
    ['We baked fresh bread.', { noun: 'bread', verb: 'baked', adjective: 'fresh', pronoun: 'We' }],
    ['The sleepy cat yawned.', { adjective: 'sleepy', noun: 'cat', verb: 'yawned' }],
    ['It ran under the wooden bridge.', { noun: 'bridge', verb: 'ran', adjective: 'wooden', pronoun: 'It' }],
    ['The baby laughed at him.', { noun: 'baby', verb: 'laughed', pronoun: 'him' }],
    ['You dropped the wet towel.', { noun: 'towel', verb: 'dropped', adjective: 'wet', pronoun: 'You' }],
    ['The angry bull chased them.', { noun: 'bull', verb: 'chased', adjective: 'angry', pronoun: 'them' }],
    ['They planted a tiny seed.', { noun: 'seed', verb: 'planted', adjective: 'tiny', pronoun: 'They' }],
    ['The bus stopped at the corner.', { verb: 'stopped' }],
    ['A spider crawled across the window.', { verb: 'crawled' }],
    ['I wore a stripy jumper.', { noun: 'jumper', verb: 'wore', adjective: 'stripy', pronoun: 'I' }],
    ['The kite flew over the trees.', { verb: 'flew' }],
    ['He painted the blue fence.', { noun: 'fence', verb: 'painted', adjective: 'blue', pronoun: 'He' }],
    ['The shiny beetle hid quickly.', { noun: 'beetle', verb: 'hid', adjective: 'shiny' }],
    ['She hugged the fluffy puppy.', { noun: 'puppy', verb: 'hugged', adjective: 'fluffy', pronoun: 'She' }],
  ];
  const PRONOUNS = [
    ['The kite broke. ___ was stuck in a tree.', 'It', 'They', 'We'], ['Sam and I built a fort. ___ slept in it.', 'We', 'It', 'She'],
    ['The ducks were hungry. ___ were quacking.', 'They', 'It', 'He'], ['My sister is five. ___ is in Kindy.', 'She', 'We', 'They'],
    ['Grandpa is tired. ___ is having a nap.', 'He', 'They', 'We'], ['The cup fell. ___ was cracked.', 'It', 'We', 'They'],
    ['Mia and Leo are twins. ___ are seven.', 'They', 'He', 'It'], ['My friend and I are happy. ___ are going to the beach.', 'We', 'It', 'She'],
    ['The queen is kind. ___ is waving to us.', 'She', 'They', 'We'], ['The king is grumpy. ___ is stomping about.', 'He', 'We', 'They'],
  ];
  const nextClue = deck(CLUES.flatMap(([s, kinds]) => Object.entries(kinds).map(([kind, word]) => [s, kind, word])));
  const nextPronoun = deck(PRONOUNS);
  const detective = (level) => {
    if (isTricky(level) && Math.random() < 0.75) {
      // Tricky: find the describing word or the stand-in word.
      const [sentence, found] = pick(CLUES.filter(([, k]) => k.adjective || k.pronoun));
      const kind = pick(['adjective', 'pronoun'].filter((k) => found[k]));
      const ws = sentence.split(' ');
      const bare = ws.map((w) => w.replace(/[.,!?]/g, ''));
      const prompt = `Tap the ${kind}. It’s the ${KINDS[kind]} word.`;
      return { prompt, say: `${sentence} ${prompt}`, layout: 'in-line', answer: bare.indexOf(found[kind]), choices: ws.map((w, i) => opt(i, `<span class="sentence">${w}</span>`, bare[i])) };
    }
    if (Math.random() < 0.25) {
      const [sentence, right, ...wrong] = nextPronoun();
      return {
        prompt: 'Which word fits?', say: `${sentence} Which word fits?`, words: true,
        show: line(sentence), answer: right, choices: wordOpts([right, ...wrong]),
      };
    }
    const [sentence, kind, word] = nextClue();
    const words = sentence.split(' ');
    const bare = words.map((w) => w.replace(/[.,!?]/g, ''));
    const prompt = `Tap the ${kind}. It’s the ${KINDS[kind]} word.`;
    return {
      prompt, say: `${sentence} ${prompt}`, layout: 'in-line', answer: bare.indexOf(word),
      choices: words.map((w, i) => opt(i, `<span class="sentence">${w}</span>`, bare[i])),
    };
  };

  // =====================================================================
  // Same Meaning (Stage 1): synonyms
  // =====================================================================

  const SAME = [
    ['shout', 'yell', 'whisper', 'sit'], ['tiny', 'small', 'huge', 'loud'], ['begin', 'start', 'stop', 'drop'], ['happy', 'glad', 'cross', 'tall'],
    ['big', 'large', 'thin', 'little'], ['quick', 'fast', 'slow', 'quiet'], ['sad', 'unhappy', 'jolly', 'sandy'], ['cold', 'chilly', 'hot', 'gold'],
    ['jump', 'leap', 'crawl', 'bump'], ['smart', 'clever', 'silly', 'start'], ['present', 'gift', 'party', 'parent'], ['rock', 'stone', 'water', 'sock'],
    ['finish', 'end', 'begin', 'fish'], ['scared', 'afraid', 'brave', 'scarf'], ['sleepy', 'tired', 'awake', 'slippery'], ['pretty', 'beautiful', 'ugly', 'party'],
    ['noisy', 'loud', 'quiet', 'nosy'], ['wet', 'damp', 'dry', 'went'], ['road', 'street', 'river', 'read'], ['mend', 'fix', 'break', 'men'],
    ['choose', 'pick', 'lose', 'chew'], ['giggle', 'laugh', 'cry', 'wiggle'], ['throw', 'toss', 'catch', 'through'], ['yummy', 'tasty', 'yucky', 'tummy'],
    ['speak', 'talk', 'listen', 'speed'], ['bunny', 'rabbit', 'kitten', 'sunny'],
  ];
  const SWAPS = [
    ['mad', 'Dad was mad about the mess.', 'angry', 'sleepy', 'proud'], ['nice', 'The soup was nice.', 'delicious', 'loud', 'square'],
    ['big', 'The big dinosaur stomped past.', 'enormous', 'tiny', 'quiet'], ['good', 'It was a good party.', 'wonderful', 'boring', 'purple'],
    ['ran', 'The dog ran after the ball.', 'raced', 'slept', 'sang'], ['scared', 'I was scared of the storm.', 'frightened', 'hungry', 'cheerful'],
    ['cute', 'The kitten is so cute.', 'adorable', 'angry', 'heavy'], ['cold', 'The water was cold.', 'freezing', 'boiling', 'dusty'],
    ['walked', 'She walked quietly past the baby.', 'tiptoed', 'stomped', 'shouted'], ['looked', 'He looked at the ghost.', 'stared', 'chewed', 'jumped'],
  ];
  const nextSame = deck(SAME);
  const nextSwap = deck(SWAPS);
  const same = (level) => {
    if (Math.random() < (isTricky(level) ? 0.7 : 0.3)) {
      const [word, sentence, right, ...wrong] = nextSwap();
      const prompt = `Which word could replace ${word}?`;
      return { prompt, say: `${sentence} ${prompt}`, words: true, show: line(sentence), answer: right, choices: wordOpts([right, ...wrong]) };
    }
    const [word, right, ...wrong] = nextSame();
    return { prompt: `Which word means nearly the same as ${word}?`, words: true, answer: right, choices: wordOpts([right, ...wrong]) };
  };

  // =====================================================================
  // Rhyme Time 2 (Stage 1): rhymes with different spellings, and poems
  // =====================================================================

  // rhymes: any two rhyme. near: look or start alike but don't.
  const RHYMES_S1 = [
    { rhymes: ['light', 'kite', 'white', 'bite'], near: ['late', 'lid', 'lift'] }, { rhymes: ['chair', 'bear', 'hair', 'square'], near: ['cheer', 'chain', 'chin'] },
    { rhymes: ['blue', 'shoe', 'two', 'chew'], near: ['show', 'bee', 'blow'] }, { rhymes: ['bed', 'bread', 'head', 'said'], near: ['bead', 'bad', 'bird'] },
    { rhymes: ['cake', 'break', 'snake', 'steak'], near: ['cook', 'cage', 'kick'] }, { rhymes: ['rain', 'plane', 'train', 'cane'], near: ['ran', 'rail', 'run'] },
    { rhymes: ['sky', 'pie', 'high', 'buy'], near: ['ski', 'skip', 'key'] }, { rhymes: ['sheep', 'leap', 'jeep', 'sleep'], near: ['ship', 'shop', 'sheet'] },
    { rhymes: ['bone', 'phone', 'grown', 'stone'], near: ['bun', 'bean', 'fan'] }, { rhymes: ['moon', 'June', 'spoon', 'tune'], near: ['moan', 'mood', 'man'] },
    { rhymes: ['four', 'more', 'floor', 'roar'], near: ['flour', 'fair', 'fur'] }, { rhymes: ['nose', 'rose', 'toes', 'grows'], near: ['noise', 'nice', 'nurse'] },
    { rhymes: ['bird', 'stirred', 'heard', 'third'], near: ['beard', 'bored', 'bad'] }, { rhymes: ['ball', 'crawl', 'small', 'wall'], near: ['bell', 'bull', 'bowl'] },
    { rhymes: ['star', 'car', 'jar', 'guitar'], near: ['stir', 'stay', 'store'] }, { rhymes: ['trees', 'cheese', 'knees', 'please'], near: ['chess', 'tries', 'trays'] },
  ];
  // [first line, last line with a gap, rhyming word, two that make sense but don't rhyme]
  const POEMS = [
    ['I saw a little green frog,', 'sitting still upon a ___.', 'log', 'leaf', 'pond'],
    ['The sun went down, the sky was red,', 'so Mum said it was time for ___.', 'bed', 'dinner', 'sleep'],
    ['A tiny mouse with a tiny tail', 'went for a ride upon a ___.', 'snail', 'boat', 'horse'],
    ['The rain fell softly on the town,', 'it tapped and dripped and tumbled ___.', 'down', 'fast', 'over'],
    ['A bear sat in my favourite chair', 'and asked if I would brush his ___.', 'hair', 'teeth', 'fur'],
    ['I lost my hat, I lost my shoe,', 'I lost my lunchbox at the ___.', 'zoo', 'park', 'pool'],
    ['The stars are out, the moon is bright,', 'so close your eyes and say good ___.', 'night', 'dreams', 'evening'],
    ['My dog can dig, my dog can run,', 'my dog thinks every day is ___.', 'fun', 'great', 'long'],
    ['I built a castle by the sea,', 'the tallest one you’ll ever ___.', 'see', 'find', 'build'],
  ];
  const nextRhymeS1 = deck(RHYMES_S1);
  const nextPoem = deck(POEMS);
  const rhymeS1 = (level) => {
    if (Math.random() < 0.35) {
      const [first, last, right, ...wrong] = nextPoem();
      return {
        prompt: 'Which word finishes the poem?', say: `${first} ${last} Which word finishes the poem?`, words: true,
        show: `<p class="say-line match-sentence">${first}<br>${last}</p>`, answer: right, choices: wordOpts([right, ...wrong]),
      };
    }
    const { rhymes, near } = nextRhymeS1();
    const [word, right] = shuffle(rhymes);
    return { prompt: `Which word rhymes with ${word}?`, words: true, answer: right, choices: wordOpts([right, ...shuffle(near).slice(0, isTricky(level) ? 3 : 2)]) };
  };

  // =====================================================================
  // Word Builder (Stage 1): endings and compound words
  // =====================================================================

  // The wrong spellings can sound like the right one, so the voice says the word but doesn't read the choices.
  const SPELL_ENDINGS = [
    ['One dish, two ___.', 'dishes', 'dishs', 'dishies'], ['One box, two ___.', 'boxes', 'boxs', 'boxies'], ['One bus, two ___.', 'buses', 'buss', 'busies'],
    ['One fox, two ___.', 'foxes', 'foxs', 'foxies'], ['One peach, two ___.', 'peaches', 'peachs', 'peachies'], ['One frog, two ___.', 'frogs', 'froges', 'frogies'],
    ['One brush, two ___.', 'brushes', 'brushs', 'brushies'], ['One cup, two ___.', 'cups', 'cupes', 'cupies'], ['I am ___ a cake.', 'making', 'makeing', 'makking'],
    ['She is ___ very fast.', 'running', 'runing', 'runeing'], ['We are ___ in the pool.', 'swimming', 'swiming', 'swimeing'], ['He is ___ his bike.', 'riding', 'rideing', 'rydding'],
    ['They are ___ over the puddles.', 'jumping', 'jumpping', 'jumpeing'], ['The bus ___ at the corner.', 'stopped', 'stoped', 'stopt'],
    ['I ___ my teddy.', 'hugged', 'huged', 'hugd'], ['She ___ at the camera.', 'smiled', 'smilled', 'smild'],
  ];
  // Here every choice is a real word, so the voice reads them all.
  const CHOOSE_ENDINGS = [
    ['Yesterday we ___ to the park.', 'walked', 'walk', 'walking'], ['Last night I ___ a game.', 'played', 'play', 'playing'],
    ['He is ___ the car right now.', 'washing', 'wash', 'washed'], ['She is ___ her lunch now.', 'eating', 'eat', 'eats'],
    ['Yesterday Dad ___ a cake.', 'baked', 'bake', 'baking'], ['I can see three ___.', 'birds', 'bird', 'birding'],
    ['The dog is ___ at the cat.', 'barking', 'bark', 'barks'], ['Last week she ___ her nan.', 'helped', 'help', 'helping'],
  ];
  const COMPOUNDS = [
    ['rain', 'bow', '🌈'], ['sun', 'flower', '🌻'], ['butter', 'fly', '🦋'], ['pan', 'cake', '🥞'], ['snow', 'man', '⛄'], ['tooth', 'brush', '🪥'],
    ['lady', 'bird', '🐞'], ['basket', 'ball', '🏀'], ['tea', 'pot', '🫖'], ['skate', 'board', '🛹'], ['sea', 'shell', '🐚'], ['letter', 'box', '📫'],
    ['note', 'book', '📓'], ['pop', 'corn', '🍿'], ['suit', 'case', '🧳'], ['wheel', 'chair', '🦽'],
  ];
  const nextSpellEnding = deck(SPELL_ENDINGS);
  const nextChooseEnding = deck(CHOOSE_ENDINGS);
  const nextCompound = deck(COMPOUNDS);
  const builder = (level) => {
    const kind = isTricky(level) ? pick([1, 1, 3]) : rand(1, 3);
    if (kind === 1) {
      const [sentence, right, ...wrong] = nextSpellEnding();
      return {
        prompt: 'Which word is spelt the right way?', say: `${sentence.replace('___', right)} Which one is spelt the right way? ${right}.`,
        show: line(sentence), answer: right, choices: shuffle([right, ...wrong]).map((w) => opt(w, `<span class="sentence">${w}</span>`)),
      };
    }
    if (kind === 2) {
      const [sentence, right, ...wrong] = nextChooseEnding();
      return {
        prompt: 'Which word fits?', say: `${sentence} Which word fits?`, words: true,
        show: line(sentence), answer: right, choices: wordOpts([right, ...wrong]),
      };
    }
    const [a, b, emoji] = nextCompound();
    const [other1, other2] = shuffle(COMPOUNDS.filter(([x]) => x !== a));
    const join = (x, y) => opt(x + y, `<span class="sentence">${x} + ${y}</span>`, `${x} and ${y}`);
    return {
      prompt: `Which two words make ${a}${b}?`, words: true, layout: 'column',
      show: picture(emoji), answer: a + b,
      choices: shuffle([join(a, b), join(other1[0], b), join(a, other2[1]), ...(isTricky(level) && other1[0] + other2[1] !== a + b ? [join(other1[0], other2[1])] : [])]),
    };
  };

  // =====================================================================
  // Catch the Badge (Stage 1): -tch, -dge, igh, air and ear
  // =====================================================================

  // Each sentence has its spelling in square brackets. The voice says the whole sentence.
  const BADGE = [
    'I looked at my wa[tch].', 'The wi[tch] rode a broom.', 'We won the football ma[tch].', 'I can ca[tch] the ball.', 'The eggs will ha[tch] soon.',
    'We cook in the ki[tch]en.', 'My cat might scra[tch] me.', 'The dog will fe[tch] the stick.', 'I stre[tch] when I wake up.',
    'We drove over the bri[dge].', 'I got a gold ba[dge].', 'The milk is in the fri[dge].', 'A bird hid in the he[dge].', 'The ju[dge] gave me a ribbon.',
    'Don’t stand near the e[dge].', 'We made chocolate fu[dge].', 'I had a do[dge]m car ride.',
    'The stars come out at n[igh]t.', 'Turn on the l[igh]t.', 'The kite is up h[igh].', 'The sun is very br[igh]t.', 'My shoes are too t[igh]t.', 'Turn r[igh]t at the corner.',
    'Sit on the ch[air].', 'I brush my h[air].', 'We ran up the st[air]s.', 'The f[air]y has wings.', 'The plane is at the [air]port.', 'Dad can rep[air] my bike.',
    'My house is n[ear] the shop.', 'I can h[ear] a bird.', 'I turn seven this y[ear].', 'Grandpa has a long b[ear]d.', 'The snow will disapp[ear].',
  ];
  const BADGE_WRONG = { tch: ['ch', 'dge', 'sh'], dge: ['ge', 'tch', 'ch'], igh: ['ie', 'air', 'ear'], air: ['ear', 'igh', 'ar'], ear: ['air', 'igh', 'ar'] };
  const nextBadge = deck(BADGE);
  const spelling = (level) => {
    const sentence = nextBadge();
    const right = sentence.match(/\[(\w+)\]/)[1];
    const word = sentence.match(/\w*\[\w+\]\w*/)[0].replace(/[[\]]/g, '');
    return {
      prompt: 'Which letters are missing?', say: `${sentence.replace(/[[\]]/g, '')} Which letters are missing from ${word}?`,
      show: line(sentence.replace(/\[\w+\]/, '<b class="gap">?</b>')), answer: right,
      choices: shuffle([right, ...shuffle(BADGE_WRONG[right]).slice(0, isTricky(level) ? 3 : 2)]).map((l) => opt(l, `<span class="letter">${l}</span>`, l.split('').join(' '))),
    };
  };

  // =====================================================================
  // Clap the Beats (Stage 1): syllables
  // =====================================================================

  const BEATS = [
    [], [['cake', '🎂'], ['sun', '☀️'], ['fish', '🐟'], ['tree', '🌳'], ['shoe', '👟'], ['cloud', '☁️'], ['train', '🚂']],
    [['tiger', '🐯'], ['apple', '🍎'], ['rabbit', '🐰'], ['robot', '🤖'], ['pencil', '✏️'], ['monkey', '🐵'], ['pizza', '🍕'], ['rocket', '🚀']],
    [['butterfly', '🦋'], ['banana', '🍌'], ['elephant', '🐘'], ['dinosaur', '🦕'], ['kangaroo', '🦘'], ['potato', '🥔'], ['umbrella', '☂️'], ['octopus', '🐙'], ['computer', '💻'], ['crocodile', '🐊']],
    [['helicopter', '🚁'], ['caterpillar', '🐛'], ['watermelon', '🍉'], ['avocado', '🥑'], ['television', '📺'], ['motorcycle', '🏍️']],
    [['hippopotamus', '🦛']],
  ];
  const nextBeat = deck(BEATS.flatMap((list, n) => list.map(([word, emoji]) => [word, emoji, n])));
  const beats = (level) => {
    const [word, emoji, n] = isTricky(level) && Math.random() < 0.7 ? pick(BEATS.flatMap((list, k) => (k >= 3 ? list.map(([w, e]) => [w, e, k]) : []))) : nextBeat();
    const count = isTricky(level) ? 4 : 3;
    const from = Math.max(1, n - rand(0, count - 1));
    return {
      prompt: 'Clap the word. How many beats?', say: `Clap the word ${word}. How many beats can you hear in ${word}?`,
      show: picture(emoji, word), answer: n, choices: [...Array(count)].map((_, k) => from + k).map((x) => opt(x, x)),
    };
  };

  // =====================================================================
  // Make It Better (Stage 1): be the editor
  // =====================================================================

  const DETAIL = [
    ['The muddy dog raced along the beach.', 'The dog ran.', 'A dog ran away.'], ['The tiny kitten curled up on my warm lap.', 'The kitten sat.', 'It was a kitten.'],
    ['We ate cheesy pizza under the big tree.', 'We ate lunch.', 'I had pizza.'], ['The old green bus rattled up the steep hill.', 'The bus went.', 'I saw a bus.'],
    ['A bright red balloon floated over the rooftops.', 'I saw a balloon.', 'It went up.'], ['My noisy brother banged his new drum all day.', 'He has a drum.', 'It was loud.'],
    ['The hungry shark swam silently through the dark sea.', 'The shark swam.', 'It is a shark.'], ['Nan told us a funny story about her cheeky goat.', 'Nan told a story.', 'She has a goat.'],
  ];
  const JOINS = [
    ['I took my umbrella ___ it was raining.', 'because', 'but', 'or'], ['I wanted to swim ___ the pool was closed.', 'but', 'because', 'or'],
    ['It was hot, ___ we had an iceblock.', 'so', 'because', 'or'], ['Would you like an apple ___ a banana?', 'or', 'but', 'so'],
    ['I put on my shoes ___ my hat.', 'and', 'because', 'but'], ['My bike had a flat tyre, ___ I walked.', 'so', 'or', 'because'],
    ['The puppy is small ___ very strong.', 'but', 'or', 'because'], ['She looked for her book ___ she could not find it.', 'but', 'or', 'because'],
    ['Is your dog big ___ small?', 'or', 'because', 'so'], ['The plant was dry, ___ I gave it water.', 'so', 'or', 'because'],
    ['The baby cried ___ she was hungry.', 'because', 'or', 'but'], ['I like peas ___ carrots.', 'and', 'so', 'because'],
  ];
  const ODD = [
    ['🏖️', 'the beach', 'Penguins live where it is cold.', 'We built a sandcastle.', 'I jumped over the waves.'],
    ['🎂', 'a birthday party', 'The bus leaves at nine.', 'We played pass the parcel.', 'Everyone sang and I blew out the candles.'],
    ['🚜', 'a farm', 'The astronaut put on a helmet.', 'The cows were eating grass.', 'We fed the chickens.'],
    ['🏕️', 'camping', 'My tooth fell out at school.', 'We put up the tent.', 'We toasted marshmallows on the fire.'],
    ['🦁', 'the zoo', 'I like jam on my toast.', 'The lion had a loud roar.', 'We watched the monkeys swing.'],
    ['🌧️', 'a rainy day', 'My cousin has a red car.', 'I splashed in the puddles.', 'We came inside to get dry.'],
    ['🏊', 'learning to swim', 'The library has lots of books.', 'I kicked my legs in the water.', 'I put my goggles on.'],
    ['🐶', 'a new puppy', 'Trains run on tracks.', 'He chewed my slipper.', 'We gave him a soft bed.'],
  ];
  const TITLES = [
    ['Mix the flour and milk. Cook until golden. Add honey.', 'How to make pancakes', 'My pet rabbit', 'A day at the zoo'],
    ['Whales are huge. They live in the sea and come up to breathe.', 'All about whales', 'How to ride a bike', 'The lost teddy'],
    ['Teddy was not in the bed. He was not in the box. Where could he be?', 'The lost teddy', 'All about bears', 'How to make a bed'],
    ['First, dig a hole. Next, drop in the seed. Then water it.', 'How to plant a seed', 'My trip to the moon', 'All about birds'],
    ['We packed our bags and drove to the coast. We swam every day!', 'Our beach holiday', 'How to wash a car', 'All about snow'],
    ['Bees visit flowers. They make honey and live in a hive.', 'All about bees', 'The race', 'My birthday'],
    ['Ready, set, go! Tara ran as fast as she could. She was nearly there!', 'The big race', 'How to bake bread', 'All about spiders'],
    ['Zog’s spaceship landed in our garden. He waved three green arms.', 'The alien next door', 'How to grow carrots', 'My day at school'],
  ];
  const sentenceOpts = (list) => shuffle(list).map((s) => opt(s, `<span class="sentence">${s}</span>`));
  const nextDetail = deck(DETAIL);
  const nextJoin = deck(JOINS);
  const nextOdd = deck(ODD);
  const nextTitle = deck(TITLES);
  const nextJob = deck(['detail', 'join', 'odd', 'title']);
  const better = (level) => {
    const job = isTricky(level) ? pick(['detail', 'title', 'join', 'odd']) : nextJob();
    if (job === 'detail') {
      const list = nextDetail();
      // Tricky: one more short sentence, about something else.
      const extra = isTricky(level) ? [pick(DETAIL.filter((x) => x !== list))[1]] : [];
      return { prompt: 'Which sentence tells us the most?', words: true, layout: 'column', answer: list[0], choices: sentenceOpts([...list, ...extra]) };
    }
    if (job === 'join') {
      const [sentence, right, ...wrong] = nextJoin();
      return {
        prompt: 'Which joining word fits?', say: `${sentence} Which joining word fits?`, words: true,
        show: line(sentence), answer: right, choices: wordOpts([right, ...wrong]),
      };
    }
    if (job === 'odd') {
      const [emoji, topic, ...list] = nextOdd();
      return {
        prompt: `Which sentence doesn’t belong in a story about ${topic}?`, words: true, layout: 'column',
        show: `<span class="emo">${emoji}</span>`, answer: list[0], choices: sentenceOpts(list),
      };
    }
    const [text, ...list] = nextTitle();
    // Tricky: one more title, from a different text.
    const extra = isTricky(level) ? [pick(TITLES.filter((x) => x[0] !== text).map((x) => x[1]).filter((t) => !list.includes(t)))] : [];
    return {
      prompt: 'Which is the best title?', say: `${text} Which is the best title?`, words: true, layout: 'column',
      show: line(text), answer: list[0], choices: sentenceOpts([...list, ...extra]),
    };
  };

  // =====================================================================
  // Register the games
  // =====================================================================

  const ES1 = {
    'rhyme':        { title: 'Rhyme Time',      emoji: '🎵', make: rhyme, levels: ['little', 'big', 'tricky'],     goal: 'Phonological awareness · Hear words that rhyme' },
    'noun-verb':    { title: 'Thing or Doing?', emoji: '🏃', make: nounVerb, levels: ['little', 'big', 'tricky'],  goal: 'Word-level language · Nouns and verbs' },
    'describe':     { title: 'Describe It',     emoji: '🎨', make: describe, levels: ['little', 'big', 'tricky'],  goal: 'Word-level language · Describing words (adjectives)' },
  };
  const S1 = {
    'detective-s1': { title: 'Word Detective',  emoji: '🔎', make: detective, goal: 'Sentence-level grammar · Nouns, verbs, adjectives and pronouns' },
    'same-s1':      { title: 'Same Meaning',    emoji: '🤝', make: same,      goal: 'Vocabulary · Words with similar meanings (synonyms)' },
    'rhyme-s1':     { title: 'Rhyme Time 2',    emoji: '🎵', make: rhymeS1,   goal: 'Vocabulary · Rhyming words with different spellings' },
    'builder-s1':   { title: 'Word Builder',    emoji: '🧱', make: builder,   goal: 'Morphological component · -s, -es, -ed, -ing and compound words' },
    'badge-s1':     { title: 'Catch the Badge', emoji: '🏅', make: spelling,  goal: 'Orthographic component · -tch, -dge, igh, air and ear' },
    'beats-s1':     { title: 'Clap the Beats',  emoji: '👏', make: beats,     goal: 'Phonological component · Syllables' },
    'better-s1':    { title: 'Make It Better',  emoji: '✨', make: better,    goal: 'Planning and revising · Detail, joining words, titles and staying on topic' },
  };
  Object.entries(ES1).forEach(([id, skill]) => { Topics.SKILLS[id] = skill; });
  Object.entries(S1).forEach(([id, skill]) => { Topics.SKILLS[id] = { ...skill, stage: 'S1' }; });
})();
