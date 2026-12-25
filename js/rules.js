// Shared by the website AND the Cloudflare server (server/src/worker.js), so both
// follow exactly the same rules. The server's copy is the one that counts.
//
// Progress changes are sent as small "ops" (earn a star, buy a hat...). The server
// applies each op once, in order, so two devices signed in at the same time never
// overwrite each other's progress.

const Rules = (() => {
  const STARS_PER_ACTIVITY = 3;
  const TROPHIES_FOR_FREE_ITEM = 3; // every 3rd trophy also gives a free shop item

  // ---------- Which games each stage can earn stars in ----------

  const ES1_SKILLS = [
    'count-match', 'quick-look', 'counting-on', 'number-pictures', 'hiding', 'more-or-less',
    'patterns', 'fair-share', 'equal-groups', 'longer', 'halfway', 'where', 'name-shape',
    'shape-spotting', 'bigger-space', 'solids', 'build-it', 'fill-it', 'heavy-light',
    'takes-longer', 'days', 'oclock', 'picture-graphs', 'lucky-dip', 'letters',
    'read-0', 'read-1', 'read-2', 'read-3',
    'picture-match', 'big-little', 'build-word', 'story-time', 'story-order', 'fix-sentence',
    'rhyme', 'noun-verb', 'describe',
  ];
  const S1_SKILLS = [
    'big-numbers', 'tens-ones', 'number-line', 'skip-counting', 'number-bonds', 'add-subtract',
    'tens-jumps', 'equality', 'multiply-groups', 'share-divide', 'double-half',
    'doubles', 'near-doubles', 'double-double', 'square-numbers', 'friends-20', 'ten-more-less', 'halving', 'add-nine',
    'measure-units', 'order-lengths', 'ruler', 'halves-quarters', 'eighths', 'find-the-way',
    'shape-sorter', 'shape-puzzles', 'turns', 'slide-flip', 'tile-it', 'rows-columns',
    'solid-names', 'solid-features', 'cube-builder', 'fill-pour', 'pack-box',
    'balance', 'time-units', 'months', 'half-past', 'quarter-past', 'data-s1', 'chance-s1',
    'read-4', 'read-5', 'read-6', 'read-7',
    'story-time-s1', 'story-order-s1', 'build-word-s1', 'fix-sentence-s1',
    'detective-s1', 'same-s1', 'rhyme-s1', 'builder-s1', 'badge-s1', 'beats-s1', 'better-s1',
  ];
  const READINGS_KEPT = 300; // reading-rate records kept per child

  // ---------- The Check-up: the big ideas of each stage ----------
  // Each idea is checked with questions from one game (check), and practised in its games (skills).
  // In a check-up each idea scores 0, 1 or 2: one question at the easier level, then one at the
  // harder level (a wrong easier one gets a second go, in case it was a slip).
  //   Early Stage 1: easier = 'little', harder = 'big' (the end of Kindergarten). Known = 2.
  //   Stage 1:       easier = 'big' (Stage 1), harder = 'tricky' (the end of Stage 1). Known = 1 or 2.
  const IDEAS = [
    { id: 'count', stage: 'ES1', name: 'Counting', emoji: '🍎', check: 'count-match', skills: ['count-match', 'quick-look'] },
    { id: 'count-on', stage: 'ES1', name: 'What comes next', emoji: '🔢', check: 'counting-on', skills: ['counting-on', 'number-pictures'] },
    { id: 'parts', stage: 'ES1', name: 'Hiding numbers', emoji: '📦', check: 'hiding', skills: ['hiding'] },
    { id: 'more-less', stage: 'ES1', name: 'More and less', emoji: '⚖️', check: 'more-or-less', skills: ['more-or-less'] },
    { id: 'patterns', stage: 'ES1', name: 'Patterns', emoji: '🚂', check: 'patterns', skills: ['patterns'] },
    { id: 'sharing', stage: 'ES1', name: 'Fair shares', emoji: '🍪', check: 'fair-share', skills: ['fair-share', 'equal-groups'] },
    { id: 'length', stage: 'ES1', name: 'Long and short', emoji: '✏️', check: 'longer', skills: ['longer', 'halfway'] },
    { id: 'shapes', stage: 'ES1', name: 'Shapes', emoji: '🔺', check: 'name-shape', skills: ['name-shape', 'shape-spotting'] },
    { id: 'clock', stage: 'ES1', name: "O'clock", emoji: '🕐', check: 'oclock', skills: ['oclock', 'days'] },
    { id: 'sounds', stage: 'ES1', name: 'Letter sounds', emoji: '🔤', check: 'letters', skills: ['letters', 'build-word'] },
    { id: 'rhyme', stage: 'ES1', name: 'Rhyming words', emoji: '🎵', check: 'rhyme', skills: ['rhyme'] },
    { id: 'sentence', stage: 'ES1', name: 'Sentences', emoji: '✍️', check: 'fix-sentence', skills: ['fix-sentence', 'picture-match'] },
    { id: 'tens-ones', stage: 'S1', name: 'Tens and ones', emoji: '🧮', check: 'tens-ones', skills: ['tens-ones', 'big-numbers'] },
    { id: 'skip', stage: 'S1', name: 'Skip counting', emoji: '🦘', check: 'skip-counting', skills: ['skip-counting', 'number-line'] },
    { id: 'bonds', stage: 'S1', name: 'Make ten', emoji: '🔟', check: 'number-bonds', skills: ['number-bonds', 'friends-20'] },
    { id: 'add-sub', stage: 'S1', name: 'Add and take away', emoji: '➕', check: 'add-subtract', skills: ['add-subtract', 'ten-more-less', 'tens-jumps'] },
    { id: 'doubles', stage: 'S1', name: 'Doubles', emoji: '🦋', check: 'doubles', skills: ['doubles', 'near-doubles', 'halving'] },
    { id: 'equals', stage: 'S1', name: 'Same both sides', emoji: '🟰', check: 'equality', skills: ['equality'] },
    { id: 'groups', stage: 'S1', name: 'Equal groups', emoji: '🧺', check: 'multiply-groups', skills: ['multiply-groups', 'share-divide'] },
    { id: 'fractions', stage: 'S1', name: 'Halves and quarters', emoji: '🍕', check: 'halves-quarters', skills: ['halves-quarters', 'double-half'] },
    { id: 'measure', stage: 'S1', name: 'Measuring', emoji: '📏', check: 'ruler', skills: ['ruler', 'measure-units'] },
    { id: 'shapes-s1', stage: 'S1', name: 'Shape features', emoji: '🔷', check: 'shape-sorter', skills: ['shape-sorter', 'turns'] },
    { id: 'half-past', stage: 'S1', name: 'Half past', emoji: '🕧', check: 'half-past', skills: ['half-past', 'quarter-past'] },
    { id: 'word-types', stage: 'S1', name: 'Kinds of words', emoji: '🔎', check: 'detective-s1', skills: ['detective-s1', 'same-s1'] },
    { id: 'punctuation', stage: 'S1', name: 'Question marks', emoji: '❓', check: 'fix-sentence-s1', skills: ['fix-sentence-s1', 'better-s1'] },
  ];
  const CHECKS_KEPT = 12;
  const ideasFor = (stage) => IDEAS.filter((x) => x.stage === stage);
  const idea = (id) => IDEAS.find((x) => x.id === id);
  const checkLevels = (stage) => (stage === 'ES1' ? ['little', 'big'] : ['big', 'tricky']);
  const knownScore = (stage) => (stage === 'ES1' ? 2 : 1);
  // A learning age from a check-up: Early Stage 1 runs from 4 (starting) to 6 (all of Kindergarten),
  // Stage 1 from 6 to 8 (all of Stage 1). Rounded down to the half year, so the top age means everything is known.
  const learningAge = (stage, scores) => {
    const ideas = ideasFor(stage);
    const got = ideas.reduce((sum, x) => sum + (Number(scores[x.id]) || 0), 0);
    const exact = (stage === 'ES1' ? 4 : 6) + (2 * got) / (2 * ideas.length);
    return Math.floor(exact * 2 + 1e-9) / 2;
  };
  // Days are the device's own date, 'YYYY-MM-DD'. One that is more than two days from now is refused.
  const goodDay = (day) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day))) return false;
    const t = Date.parse(`${day}T12:00:00Z`);
    return Number.isFinite(t) && Math.abs(t - Date.now()) < 2.5 * 86400000;
  };
  const BRAVE_HEARTS = 3; // brave tries for a bonus star (one bonus star a day)
  // A time from the device (ms). One more than two and a half days away is refused.
  const goodTime = (at) => Number.isFinite(Number(at)) && Math.abs(Number(at) - Date.now()) < 2.5 * 86400000;

  // ---------- Stickers: for trying hard things, not for getting them right ----------
  // The sticker book. The nth sticker is STICKERS[(n * 7) % 60], so every sticker turns up once
  // (in a mixed-up order) before the book is full. After that, stickers are shiny repeats.
  const STICKERS = ['🦄', '🐬', '🌈', '🦋', '🐢', '🍩', '🚀', '🌻', '🐙', '🦁', '🍓', '🎈', '🐝', '🦖', '🌙', '🧁', '🐳', '🍉', '🦊', '⭐',
    '🐸', '🎨', '🐼', '🌸', '🍦', '🦜', '🐞', '🎀', '🐨', '🌵', '🦩', '🍭', '🐠', '🦕', '🌟', '🐧', '🍒', '🦔', '🎠', '🐰',
    '🌺', '🦀', '🍪', '🐯', '🪁', '🐌', '🍋', '🦉', '🌊', '🐿️', '🎂', '🦚', '🍄', '🐹', '🌷', '🦓', '🥝', '🐻', '🪐', '👑'];
  const STICKER_REASONS = ['brave', 'tricky', 'fixed', 'team', 'trace', 'real', 'quest'];
  const STICKERS_A_DAY = 12;
  const stickerAt = (n) => STICKERS[(n * 7) % STICKERS.length];
  // Stickers can be stuck on her avatar (3 places) and her pet (2 places).
  const STICK_SPOTS = { me: 3, pet: 2 };
  const stickerFound = (state, s) => {
    const n = Math.min((state.stickers && state.stickers.n) || 0, STICKERS.length);
    for (let i = 0; i < n; i++) if (stickerAt(i) === s) return true;
    return false;
  };

  // ---------- Pets: look after them and they grow, like a game pet ----------
  // Needs fill up over time; looking after one when it needs it gives the pet experience (xp).
  // Nothing bad ever happens to a pet that isn't looked after: it just looks hungry or sleepy.
  const CARE = {
    feed: { need: 4 * 3600000, xp: 1 },
    play: { need: 3 * 3600000, xp: 1 },
    sleep: { need: 6 * 3600000, xp: 1 },
    wash: { need: 8 * 3600000, xp: 1 },
    treat: { need: 0, xp: 2, price: 1 }, // costs a star, any time
  };
  const PET_LEVELS = [0, 5, 15, 30, 50]; // xp for levels 1 to 5
  const PET_LEVEL_NAMES = ['Baby', 'Little', 'Big', 'Super', 'Legend'];
  const petLevel = (xp) => PET_LEVELS.filter((n) => (xp || 0) >= n).length;
  const REAL_A_DAY = 3; // real-world challenges that give a star each day
  const DAYS_KEPT = 42; // days kept in the day-by-day log (for the weekly summary)
  const AGES = [4, 5, 6, 7];
  const stageForAge = (age) => (age <= 5 ? 'ES1' : 'S1');
  // Within ES1, 4-year-olds get the gentler version of each game.
  const levelForAge = (age) => (age <= 4 ? 'little' : 'big');
  const skillsForAge = (age) => (stageForAge(age) === 'ES1' ? ES1_SKILLS : S1_SKILLS);

  // ---------- The avatar: free looks, and things to buy ----------

  const LOOKS = {
    skin: ['#ffe0c4', '#f5c9a0', '#e0ac69', '#c68642', '#8d5524', '#5c3a21'],
    height: ['short', 'medium', 'tall'],
    hair: ['short', 'long', 'bunches', 'curly', 'bun', 'bob'],
    hairColour: ['#2b1b0e', '#6b3e1e', '#a0522d', '#e8c170', '#d94f2b', '#9aa0a6'],
    eyes: ['#3b2a1a', '#2e6fb7', '#3c8d4f', '#7a5a2a'],
  };
  const DEFAULT_LOOK = { skin: LOOKS.skin[1], height: 'medium', hair: 'long', hairColour: LOOKS.hairColour[1], eyes: LOOKS.eyes[0] };

  // slot: where it goes. price: stars. trophy: unlocked with a trophy instead. free: everyone has it.
  const ITEMS = [
    // Tops (a dress also covers the bottom half)
    { id: 'tee-white', slot: 'top', name: 'White T-shirt', free: true, colour: '#ffffff' },
    { id: 'tee-red', slot: 'top', name: 'Red T-shirt', price: 5, colour: '#e63946' },
    { id: 'tee-yellow', slot: 'top', name: 'Yellow T-shirt', price: 5, colour: '#ffd60a' },
    { id: 'tee-green', slot: 'top', name: 'Green T-shirt', price: 5, colour: '#2bb673' },
    { id: 'tee-purple', slot: 'top', name: 'Purple T-shirt', price: 5, colour: '#8338ec' },
    { id: 'stripes', slot: 'top', name: 'Stripy top', price: 10, colour: '#3a86ff', pattern: 'stripes' },
    { id: 'hoodie', slot: 'top', name: 'Hoodie', price: 12, colour: '#ff70a6', pattern: 'hoodie' },
    { id: 'dress-blue', slot: 'top', name: 'Blue dress', price: 15, colour: '#4ea8de', dress: true },
    { id: 'dress-party', slot: 'top', name: 'Party dress', price: 22, colour: '#ff5d8f', dress: true, pattern: 'dots' },
    { id: 'xmas-jumper', slot: 'top', name: 'Christmas jumper', price: 12, colour: '#d62839', pattern: 'xmas' },
    { id: 'hero-suit', slot: 'top', name: 'Superhero suit', price: 20, colour: '#e63946', pattern: 'hero' },
    { id: 'rainbow-top', slot: 'top', name: 'Rainbow top', trophy: true, colour: '#ffd60a', pattern: 'rainbow' },
    { id: 'tee-pink', slot: 'top', name: 'Pink T-shirt', price: 5, colour: '#ff70a6' },
    { id: 'tee-blue', slot: 'top', name: 'Blue T-shirt', price: 5, colour: '#3a86ff' },
    { id: 'tee-orange', slot: 'top', name: 'Orange T-shirt', price: 5, colour: '#fb8500' },
    { id: 'dress-green', slot: 'top', name: 'Green dress', price: 15, colour: '#2bb673', dress: true },
    { id: 'dress-purple', slot: 'top', name: 'Purple spotty dress', price: 22, colour: '#9d4edd', dress: true, pattern: 'dots' },
    { id: 'galaxy-top', slot: 'top', name: 'Galaxy top', trophy: true, colour: '#2b2d82', pattern: 'stars' },
    { id: 'gold-dress', slot: 'top', name: 'Golden dress', trophy: true, colour: '#f5b700', dress: true, pattern: 'sparkle' },
    // One-pieces: bare arms and legs (a skirt or tutu can still go over the top)
    { id: 'swimmers', slot: 'top', name: 'Swimmers', price: 12, colour: '#1f9bd6', band: '#16b3a6', swim: true },
    { id: 'leotard', slot: 'top', name: 'Ballet leotard', price: 12, colour: '#ff3d8b', band: '#c2185b', swim: true },
    // Bottoms
    { id: 'pants-blue', slot: 'bottom', name: 'Blue pants', free: true, colour: '#3d5a80', style: 'pants' },
    { id: 'shorts', slot: 'bottom', name: 'Shorts', price: 5, colour: '#2a9d8f', style: 'shorts' },
    { id: 'skirt', slot: 'bottom', name: 'Skirt', price: 8, colour: '#8338ec', style: 'skirt' },
    { id: 'jeans', slot: 'bottom', name: 'Jeans', price: 8, colour: '#457b9d', style: 'pants' },
    { id: 'tutu', slot: 'bottom', name: 'Tutu', price: 12, colour: '#ffafcc', style: 'tutu' },
    { id: 'shorts-pink', slot: 'bottom', name: 'Pink shorts', price: 5, colour: '#d63384', style: 'shorts' },
    { id: 'skirt-blue', slot: 'bottom', name: 'Blue skirt', price: 8, colour: '#3a86ff', style: 'skirt' },
    { id: 'leggings', slot: 'bottom', name: 'Spotty leggings', price: 10, colour: '#ff70a6', style: 'pants', pattern: 'dots' },
    // Shoes
    { id: 'shoes-basic', slot: 'shoes', name: 'Sneakers', free: true, colour: '#6c757d' },
    { id: 'shoes-red', slot: 'shoes', name: 'Red shoes', price: 5, colour: '#e63946' },
    { id: 'gumboots', slot: 'shoes', name: 'Gumboots', price: 8, colour: '#ffd60a', tall: true },
    { id: 'sparkle-shoes', slot: 'shoes', name: 'Sparkly shoes', price: 10, colour: '#c77dff', sparkle: true },
    { id: 'ballet-shoes', slot: 'shoes', name: 'Ballet shoes', price: 10, colour: '#f4b6a6', style: 'ballet' },
    { id: 'thongs', slot: 'shoes', name: 'Thongs', price: 6, colour: '#7fd6d0', style: 'thongs' },
    // Hats and hair things
    { id: 'bow', slot: 'hat', name: 'Bow', price: 5, emoji: '🎀' },
    { id: 'cap', slot: 'hat', name: 'Cap', price: 8, emoji: '🧢' },
    { id: 'flower-crown', slot: 'hat', name: 'Flowers', price: 10, emoji: '🌸' },
    { id: 'top-hat', slot: 'hat', name: 'Top hat', price: 15, emoji: '🎩' },
    { id: 'grad-hat', slot: 'hat', name: 'Smart hat', price: 18, emoji: '🎓' },
    { id: 'crown', slot: 'hat', name: 'Crown', price: 30, emoji: '👑' },
    { id: 'unicorn-horn', slot: 'hat', name: 'Unicorn horn', price: 12, emoji: '🦄' },
    { id: 'rainbow-flowers', slot: 'hat', name: 'Rainbow flower crown', price: 12, emoji: '🌈' },
    { id: 'santa-hat', slot: 'hat', name: 'Santa hat', price: 10, emoji: '🎅' },
    { id: 'antlers', slot: 'hat', name: 'Reindeer antlers', price: 10, emoji: '🦌' },
    { id: 'bunny-ears', slot: 'hat', name: 'Easter bunny ears', price: 10, emoji: '🐰' },
    { id: 'witch-hat', slot: 'hat', name: 'Witch hat', price: 12, emoji: '🧙' },
    { id: 'sun-hat', slot: 'hat', name: 'Sun hat', price: 10, emoji: '👒' },
    { id: 'headphones', slot: 'hat', name: 'Headphones', price: 12, emoji: '🎧' },
    { id: 'hibiscus', slot: 'hat', name: 'Flower clip', price: 5, emoji: '🌺' },
    // Glasses
    { id: 'glasses', slot: 'glasses', name: 'Glasses', price: 8, emoji: '👓' },
    { id: 'sunnies', slot: 'glasses', name: 'Sunglasses', price: 10, emoji: '🕶️' },
    { id: 'goggles', slot: 'glasses', name: 'Swim goggles', price: 8, emoji: '🥽' },
    // On the back
    { id: 'backpack', slot: 'back', name: 'Backpack', price: 10, colour: '#f4a261', style: 'backpack' },
    { id: 'cape', slot: 'back', name: 'Cape', price: 15, colour: '#e63946', style: 'cape' },
    { id: 'wings', slot: 'back', name: 'Fairy wings', price: 20, colour: '#bde0fe', style: 'wings' },
    { id: 'rainbow-wings', slot: 'back', name: 'Rainbow wings', trophy: true, colour: '#ffafcc', style: 'wings' },
    { id: 'butterfly-wings', slot: 'back', name: 'Butterfly wings', trophy: true, emoji: '🦋' },
    // Held in the hand
    { id: 'balloon', slot: 'hold', name: 'Balloon', price: 8, emoji: '🎈' },
    { id: 'teddy', slot: 'hold', name: 'Teddy', price: 10, emoji: '🧸' },
    { id: 'wand', slot: 'hold', name: 'Magic wand', price: 12, emoji: '🪄' },
    { id: 'ice-cream', slot: 'hold', name: 'Ice cream', price: 8, emoji: '🍦' },
    { id: 'unicorn-plush', slot: 'hold', name: 'Unicorn toy', price: 12, emoji: '🦄' },
    { id: 'rainbow-bouquet', slot: 'hold', name: 'Rainbow flowers', price: 8, emoji: '💐' },
    { id: 'candy-cane', slot: 'hold', name: 'Candy cane', price: 6, emoji: '🍬' },
    { id: 'present', slot: 'hold', name: 'Christmas present', price: 8, emoji: '🎁' },
    { id: 'snowman', slot: 'hold', name: 'Snowman toy', price: 10, emoji: '⛄' },
    { id: 'easter-basket', slot: 'hold', name: 'Easter egg basket', price: 10, emoji: '🧺' },
    { id: 'pumpkin-bucket', slot: 'hold', name: 'Pumpkin bucket', price: 8, emoji: '🎃' },
    // Swimming, dancing and chocolate
    { id: 'swim-ring', slot: 'hold', name: 'Swim ring', price: 8, emoji: '🛟' },
    { id: 'dolphin-toy', slot: 'hold', name: 'Dolphin toy', price: 10, emoji: '🐬' },
    { id: 'disco-ball', slot: 'hold', name: 'Disco ball', price: 12, emoji: '🪩' },
    { id: 'microphone', slot: 'hold', name: 'Microphone', price: 10, emoji: '🎤' },
    { id: 'dance-fan', slot: 'hold', name: 'Dance fan', price: 8, emoji: '🪭' },
    { id: 'choc-bar', slot: 'hold', name: 'Chocolate bar', price: 6, emoji: '🍫' },
    { id: 'choc-donut', slot: 'hold', name: 'Chocolate donut', price: 6, emoji: '🍩' },
    { id: 'hot-choc', slot: 'hold', name: 'Hot chocolate', price: 6, emoji: '☕' },
    { id: 'choc-cookie', slot: 'hold', name: 'Choc chip cookie', price: 5, emoji: '🍪' },
    { id: 'lollipop', slot: 'hold', name: 'Lollipop', price: 5, emoji: '🍭' },
    { id: 'cupcake', slot: 'hold', name: 'Cupcake', price: 6, emoji: '🧁' },
    { id: 'sunflower', slot: 'hold', name: 'Sunflower', price: 6, emoji: '🌻' },
    { id: 'guitar', slot: 'hold', name: 'Guitar', price: 15, emoji: '🎸' },
    { id: 'book', slot: 'hold', name: 'Books', price: 8, emoji: '📚' },
    { id: 'kite', slot: 'hold', name: 'Kite', price: 10, emoji: '🪁' },
    { id: 'yo-yo', slot: 'hold', name: 'Yo-yo', price: 6, emoji: '🪀' },
    { id: 'bubbles', slot: 'hold', name: 'Bubbles', price: 6, emoji: '🫧' },
    { id: 'trophy-cup', slot: 'hold', name: 'Gold trophy', trophy: true, emoji: '🏆' },
    // Press-on nails (drawn on the avatar's fingers)
    { id: 'nails-pink', slot: 'nails', name: 'Pink heart nails', price: 6, nails: ['#ff8fc7'] },
    { id: 'nails-rainbow', slot: 'nails', name: 'Rainbow nails', price: 8, nails: ['#e63946', '#ffd60a', '#2bb673', '#3a86ff', '#8338ec'] },
    { id: 'nails-glitter', slot: 'nails', name: 'Glitter nails', price: 8, nails: ['#b388ff'], glitter: true },
    { id: 'nails-blue', slot: 'nails', name: 'Blue nails', price: 6, nails: ['#3fb8f0'] },
    { id: 'nails-purple', slot: 'nails', name: 'Purple nails', price: 6, nails: ['#9d4edd'] },
    { id: 'nails-red', slot: 'nails', name: 'Red nails', price: 6, nails: ['#e63946'] },
    { id: 'nails-mint', slot: 'nails', name: 'Mint nails', price: 6, nails: ['#3fd6a0'] },
    { id: 'nails-choc', slot: 'nails', name: 'Chocolate nails', price: 6, nails: ['#7b4a2a'] },
    { id: 'nails-gold', slot: 'nails', name: 'Gold sparkle nails', price: 8, nails: ['#f5b700'], glitter: true },
    { id: 'nails-mermaid', slot: 'nails', name: 'Mermaid nails', price: 8, nails: ['#3fb8f0', '#3fd6a0', '#9d4edd'], glitter: true },
    // Big things to play with, standing behind the avatar
    { id: 'monkey-bars', slot: 'play', name: 'Monkey bars', price: 25, emoji: '🛝' },
    { id: 'xmas-tree', slot: 'play', name: 'Christmas tree', price: 20, emoji: '🎄' },
    { id: 'tent', slot: 'play', name: 'Tent', price: 20, emoji: '⛺' },
    { id: 'castle', slot: 'play', name: 'Castle', trophy: true, emoji: '🏰' },
    { id: 'carousel', slot: 'play', name: 'Merry-go-round horse', trophy: true, emoji: '🎠' },
    // Pets
    { id: 'pet-dog', slot: 'pet', name: 'Puppy', price: 20, emoji: '🐶' },
    { id: 'pet-cat', slot: 'pet', name: 'Kitten', price: 20, emoji: '🐱' },
    { id: 'pet-bunny', slot: 'pet', name: 'Bunny', price: 20, emoji: '🐰' },
    { id: 'pet-hamster', slot: 'pet', name: 'Hamster', price: 15, emoji: '🐹' },
    { id: 'pet-turtle', slot: 'pet', name: 'Turtle', price: 15, emoji: '🐢' },
    { id: 'pet-unicorn', slot: 'pet', name: 'Unicorn', trophy: true, emoji: '🦄' },
    { id: 'pet-dragon', slot: 'pet', name: 'Dragon', trophy: true, emoji: '🐉' },
    { id: 'pet-chick', slot: 'pet', name: 'Chick', price: 12, emoji: '🐥' },
    { id: 'pet-penguin', slot: 'pet', name: 'Penguin', price: 18, emoji: '🐧' },
    { id: 'pet-hedgehog', slot: 'pet', name: 'Hedgehog', price: 15, emoji: '🦔' },
    { id: 'pet-kangaroo', slot: 'pet', name: 'Kangaroo', price: 20, emoji: '🦘' },
    { id: 'pet-peacock', slot: 'pet', name: 'Peacock', trophy: true, emoji: '🦚' },
    { id: 'pet-dino', slot: 'pet', name: 'Dinosaur', trophy: true, emoji: '🦖' },
    { id: 'pet-owl', slot: 'pet', name: 'Owl', trophy: true, emoji: '🦉' },
    // Things for the pet to wear
    { id: 'pet-bow', slot: 'petWear', name: 'Pet bow', price: 5, emoji: '🎀' },
    { id: 'pet-hat', slot: 'petWear', name: 'Pet party hat', price: 8, emoji: '🥳' },
    { id: 'pet-crown', slot: 'petWear', name: 'Pet crown', price: 12, emoji: '👑' },
    { id: 'pet-flower', slot: 'petWear', name: 'Pet flower', price: 5, emoji: '🌼' },
    { id: 'pet-santa', slot: 'petWear', name: 'Pet Santa hat', price: 6, emoji: '🎅' },
  ];
  const BACKGROUNDS = {
    sunny: { name: 'Sunny', free: true, css: 'linear-gradient(#fff7e8, #ffe6bf)' },
    mint: { name: 'Mint', free: true, css: 'linear-gradient(#f0fff5, #c9f2d8)' },
    rainbow: { name: 'Rainbow', css: 'linear-gradient(135deg, #ffd6e0, #ffe8b3, #d9f7c7, #c9e7ff, #e3d4ff)' },
    ocean: { name: 'Ocean', css: 'linear-gradient(#e0f5ff, #9ad8f5)' },
    starry: { name: 'Starry', css: 'radial-gradient(#fff 1.5px, transparent 2.5px) 0 0 / 44px 44px, linear-gradient(#d9ceff, #b3a6f5)' },
    garden: { name: 'Garden', css: 'linear-gradient(#e9f9ff 0 62%, #bfe9a8 62%)' },
    candy: { name: 'Candy', css: 'repeating-linear-gradient(45deg, #ffe3ef 0 28px, #fff6fa 28px 56px)' },
    sunset: { name: 'Sunset', css: 'linear-gradient(#ffe0b8, #ffb3b8)' },
    space: { name: 'Outer space', css: 'radial-gradient(#fff 1.5px, transparent 2.5px) 0 0 / 36px 36px, radial-gradient(#ffe9a8 2px, transparent 3px) 18px 22px / 64px 64px, linear-gradient(#c3c8ff, #8f96e8)' },
    underwater: { name: 'Under the sea', css: 'radial-gradient(circle, transparent 5px, #ffffffaa 6px, transparent 7.5px) 0 0 / 60px 70px, linear-gradient(#c8f3ff, #5cc8e8)' },
    snowy: { name: 'Snowy', css: 'radial-gradient(#fff 2.5px, transparent 3.5px) 0 0 / 30px 30px, linear-gradient(#eef7ff, #c6e0ff)' },
    jungle: { name: 'Jungle', css: 'linear-gradient(#e8ffe0 0 58%, #8fd18a 58%)' },
    beach: { name: 'Beach', css: 'linear-gradient(#cdeeff 0 50%, #7fd3f0 50% 62%, #ffe3a3 62%)' },
  };
  const SLOTS = ['top', 'bottom', 'shoes', 'hat', 'glasses', 'nails', 'back', 'hold', 'play', 'pet', 'petWear'];
  const item = (id) => ITEMS.find((x) => x.id === id);

  // Shop prices depend on the child's stage: buying EVERYTHING in the shop costs exactly the
  // stars they can earn in their stage (3 per game). The `price` numbers on ITEMS above are
  // only relative weights (a crown costs about 6 times a T-shirt); real prices come from here.
  const PRICE_CACHE = {};
  const pricesFor = (stage) => {
    if (PRICE_CACHE[stage]) return PRICE_CACHE[stage];
    const forSale = ITEMS.filter((it) => it.price);
    const target = (stage === 'ES1' ? ES1_SKILLS : S1_SKILLS).length * STARS_PER_ACTIVITY;
    const weights = forSale.reduce((sum, it) => sum + it.price, 0);
    const rows = forSale.map((it, i) => {
      const raw = (it.price * target) / weights;
      return { id: it.id, i, raw, p: Math.max(1, Math.floor(raw)) };
    });
    // Share out the rounding so the total is exactly the target.
    let left = target - rows.reduce((sum, r) => sum + r.p, 0);
    const up = [...rows].sort((a, b) => (b.raw - Math.floor(b.raw)) - (a.raw - Math.floor(a.raw)) || a.i - b.i);
    for (let k = 0; left > 0; k = (k + 1) % up.length) { up[k].p += 1; left -= 1; }
    const down = [...rows].sort((a, b) => (a.raw - a.p) - (b.raw - b.p) || b.i - a.i);
    for (let k = 0; left < 0; k = (k + 1) % down.length) { if (down[k].p > 1) { down[k].p -= 1; left += 1; } }
    PRICE_CACHE[stage] = Object.fromEntries(rows.map((r) => [r.id, r.p]));
    return PRICE_CACHE[stage];
  };
  const priceFor = (id, age) => pricesFor(stageForAge(age))[id];

  // ---------- Player state ----------

  const newState = () => ({
    wallet: 0,
    totalStars: 0,
    trophies: 0,
    rewardsToPick: 0,
    freeItems: 0, // free shop items to pick: one for every TROPHIES_FOR_FREE_ITEM trophies
    activityStars: {},
    owned: [],
    unlocked: [],
    look: { ...DEFAULT_LOOK },
    wearing: { top: 'tee-white', bottom: 'pants-blue', shoes: 'shoes-basic' },
    background: 'sunny',
    readings: [],
    checks: [], // check-ups: { at, stage, scores: { idea: 0-2 } }, newest last
    learnt: {}, // idea -> when its quick check was passed
    lessons: {}, // idea -> { views, starred }
    doubleDay: '', // the day the Double Stars were used
    doubles: 0,
    brave: { day: '', hearts: 0, stars: 0 },
    stickers: { n: 0, day: '', today: 0 }, // stickers earned, and how many today
    quest: { day: '', count: 0 }, // the last day the daily quest was finished, and how many
    pets: {}, // pet -> { xp, feed, play, sleep, wash }: when each was last done
    real: { day: '', done: [], count: 0 }, // real-world challenges done today
    days: {}, // 'YYYY-MM-DD' -> { r: rounds, w: won, c: so close, st: stars, s: [games] }
    ops: [],
  });
  const has = (state, id) => {
    const it = item(id);
    return Boolean(it && (it.free || state.owned.includes(id) || state.unlocked.includes(id)));
  };
  const hasBackground = (state, id) => Boolean(BACKGROUNDS[id] && (BACKGROUNDS[id].free || state.unlocked.includes(id)));
  const isDone = (state, skill) => (state.activityStars[skill] || 0) >= STARS_PER_ACTIVITY;

  // Count something in the day-by-day log (only for a good day). Old days drop off.
  const tally = (state, day, key, n = 1) => {
    if (!goodDay(day)) return;
    const days = { ...(state.days || {}) };
    days[day] = { r: 0, w: 0, c: 0, st: 0, s: [], ...(days[day] || {}) };
    days[day][key] = (days[day][key] || 0) + n;
    Object.keys(days).sort().slice(0, -DAYS_KEPT).forEach((d) => { delete days[d]; });
    state.days = days;
  };
  // Give stars that aren't from a game (bonus stars).
  const bonus = (state, n, day) => { state.wallet += n; state.totalStars += n; tally(state, day, 'st', n); };
  // A pet she has: wearing or owning it.
  const petOf = (state, id) => { const it = item(id); return it && it.slot === 'pet' && has(state, id) ? it : null; };

  // Apply one op to the state (changes it). Returns { ok, event?, reason? }.
  const apply = (state, op, age) => {
    switch (op.t) {
      case 'star': {
        if (!skillsForAge(age).includes(op.skill)) return { ok: false, reason: 'not-your-stage' };
        if (isDone(state, op.skill)) return { ok: false, reason: 'already-done' };
        // Double Stars: once a day, a round fills two stars (never more than the game holds).
        const before = state.activityStars[op.skill] || 0;
        let gain = 1;
        // If the double can't be given (already used today, or sent days late), it's still a star.
        if (op.double && goodDay(op.day) && state.doubleDay !== op.day) {
          state.doubleDay = op.day;
          state.doubles = (state.doubles || 0) + 1;
          gain = Math.min(2, STARS_PER_ACTIVITY - before);
        }
        const filled = before + gain;
        state.activityStars[op.skill] = filled;
        state.wallet += gain;
        state.totalStars += gain;
        tally(state, op.day, 'st', gain);
        // The pet she has with her learns too.
        const pet = state.wearing && state.wearing.pet;
        let petGrew = false;
        if (pet && petOf(state, pet)) {
          const pets = { ...(state.pets || {}) };
          const was = (pets[pet] && pets[pet].xp) || 0;
          pets[pet] = { ...(pets[pet] || {}), xp: was + gain };
          state.pets = pets;
          petGrew = petLevel(was + gain) > petLevel(was);
        }
        if (filled >= STARS_PER_ACTIVITY) {
          state.trophies += 1;
          state.rewardsToPick += 1;
          // Every 3rd trophy also gives a free item from the shop.
          if (state.trophies % TROPHIES_FOR_FREE_ITEM === 0) {
            state.freeItems = (state.freeItems || 0) + 1;
            return { ok: true, event: 'trophy', freeItem: true, gain, petGrew };
          }
          return { ok: true, event: 'trophy', gain, petGrew };
        }
        return { ok: true, event: 'star', gain, petGrew };
      }
      case 'check': {
        // A whole check-up: a score of 0, 1 or 2 for every big idea of the child's stage.
        const stage = stageForAge(age);
        const scores = {};
        for (const x of ideasFor(stage)) {
          const n = Number(op.scores && op.scores[x.id]);
          if (![0, 1, 2].includes(n)) return { ok: false, reason: 'bad-check' };
          scores[x.id] = n;
        }
        state.checks = [...(state.checks || []), { at: Number(op.at) || 0, stage, scores }].slice(-CHECKS_KEPT);
        return { ok: true, age: learningAge(stage, scores) };
      }
      case 'learnt': {
        // A quick check of one idea was passed after practising it.
        if (!idea(op.idea) || idea(op.idea).stage !== stageForAge(age)) return { ok: false, reason: 'bad-idea' };
        state.learnt = { ...(state.learnt || {}), [op.idea]: Number(op.at) || 0 };
        return { ok: true };
      }
      case 'lesson': {
        // A New Knowledge lesson was watched. Watching one again gives a star, once per lesson.
        if (!idea(op.idea)) return { ok: false, reason: 'bad-idea' };
        const was = (state.lessons || {})[op.idea] || { views: 0, starred: false };
        const now = { views: was.views + 1, starred: was.starred };
        let star = false;
        if (now.views >= 2 && !now.starred) { now.starred = true; star = true; bonus(state, 1, op.day); }
        state.lessons = { ...(state.lessons || {}), [op.idea]: now };
        return { ok: true, event: star ? 'bonus-star' : 'watched' };
      }
      case 'brave': {
        // A brave try: a round of a hard game that didn't fill a star yet. 3 fill the brave meter
        // and give a bonus star, once a day.
        if (!skillsForAge(age).includes(op.skill)) return { ok: false, reason: 'not-your-stage' };
        if (!goodDay(op.day)) return { ok: false, reason: 'bad-day' };
        const b = state.brave && state.brave.day === op.day ? { ...state.brave } : { day: op.day, hearts: 0, stars: (state.brave && state.brave.stars) || 0 };
        if (b.hearts >= BRAVE_HEARTS) return { ok: true, event: 'full', hearts: b.hearts };
        b.hearts += 1;
        let star = false;
        if (b.hearts === BRAVE_HEARTS) { star = true; b.stars += 1; bonus(state, 1, op.day); }
        state.brave = b;
        return { ok: true, event: star ? 'bonus-star' : 'heart', hearts: b.hearts };
      }
      case 'sticker': {
        // A sticker for trying something hard. A few a day.
        if (!STICKER_REASONS.includes(op.why)) return { ok: false, reason: 'bad-sticker' };
        if (!goodDay(op.day)) return { ok: false, reason: 'bad-day' };
        const st = { n: 0, day: '', today: 0, ...(state.stickers || {}) };
        if (st.day !== op.day) { st.day = op.day; st.today = 0; }
        if (st.today >= STICKERS_A_DAY) return { ok: true, event: 'enough' };
        const sticker = stickerAt(st.n);
        const shiny = st.n >= STICKERS.length;
        // Why and when each sticker was first found, for the sticker book: [why, day], one per sticker.
        if (!shiny) st.got = [...(st.got || []), [op.why, op.day]];
        st.n += 1;
        st.today += 1;
        state.stickers = st;
        return { ok: true, event: 'sticker', sticker, shiny, n: st.n };
      }
      case 'stick': {
        // Stick a sticker she has found on her avatar ('me') or her pet, or take it off (on: null).
        // When there's no room, the one stuck longest ago comes off (it stays in the book).
        if (!stickerFound(state, op.sticker)) return { ok: false, reason: 'not-found' };
        if (op.on !== null && !STICK_SPOTS[op.on]) return { ok: false, reason: 'bad-place' };
        const stuck = { me: [], pet: [], ...(state.stuck || {}) };
        Object.keys(STICK_SPOTS).forEach((k) => { stuck[k] = stuck[k].filter((s) => s !== op.sticker); });
        if (op.on) stuck[op.on] = [...stuck[op.on], op.sticker].slice(-STICK_SPOTS[op.on]);
        state.stuck = stuck;
        return { ok: true };
      }
      case 'quest': {
        // The daily quest is done: a mystery prize of 2 stars, once a day.
        if (!goodDay(op.day)) return { ok: false, reason: 'bad-day' };
        const q = { day: '', count: 0, ...(state.quest || {}) };
        if (q.day === op.day) return { ok: false, reason: 'already-done' };
        state.quest = { day: op.day, count: q.count + 1 };
        bonus(state, 2, op.day);
        return { ok: true, event: 'prize', stars: 2 };
      }
      case 'care': {
        // Looking after a pet. Doing it when the pet needs it gives xp. A treat costs a star.
        const care = CARE[op.act];
        if (!care || !petOf(state, op.pet)) return { ok: false, reason: 'bad-care' };
        if (!goodTime(op.at)) return { ok: false, reason: 'bad-time' };
        const at = Number(op.at);
        const was = (state.pets || {})[op.pet] || { xp: 0 };
        const now = { ...was };
        if (care.price) {
          if (state.wallet < care.price) return { ok: false, reason: 'not-enough-stars' };
          state.wallet -= care.price;
        }
        const needed = care.price || !was[op.act] || at - was[op.act] >= care.need / 2;
        if (op.act !== 'treat') now[op.act] = at;
        if (needed) now.xp = (was.xp || 0) + care.xp;
        state.pets = { ...(state.pets || {}), [op.pet]: now };
        const grew = petLevel(now.xp) > petLevel(was.xp || 0);
        return { ok: true, event: grew ? 'level-up' : needed ? 'xp' : 'happy', level: petLevel(now.xp) };
      }
      case 'real': {
        // A real-world challenge, ticked off by a grown-up. A star each, a few a day.
        if (!/^[a-z0-9-]{2,30}$/.test(String(op.id))) return { ok: false, reason: 'bad-challenge' };
        if (!goodDay(op.day)) return { ok: false, reason: 'bad-day' };
        const r = { day: '', done: [], count: 0, ...(state.real || {}) };
        if (r.day !== op.day) { r.day = op.day; r.done = []; }
        if (r.done.includes(op.id)) return { ok: false, reason: 'already-done' };
        if (r.done.length >= REAL_A_DAY) return { ok: false, reason: 'enough-today' };
        r.done = [...r.done, op.id];
        r.count += 1;
        state.real = r;
        bonus(state, 1, op.day);
        return { ok: true, event: 'star' };
      }
      case 'log': {
        // A round was played (for the grown-ups' weekly summary).
        if (!goodDay(op.day) || !['won', 'close', 'practice', 'team'].includes(op.result)) return { ok: false, reason: 'bad-log' };
        if (op.skill && !/^[a-z0-9-]{1,30}$/.test(String(op.skill))) return { ok: false, reason: 'bad-log' };
        tally(state, op.day, 'r');
        if (op.result === 'won') tally(state, op.day, 'w');
        if (op.result === 'close') tally(state, op.day, 'c');
        const d = state.days[op.day];
        if (op.skill && !d.s.includes(op.skill) && d.s.length < 40) d.s = [...d.s, op.skill];
        return { ok: true };
      }
      case 'buy': {
        const it = item(op.item);
        if (!it || !it.price) return { ok: false, reason: 'not-for-sale' };
        if (state.owned.includes(it.id)) return { ok: false, reason: 'already-owned' };
        if (op.free) {
          // Paid for with a free-item voucher instead of stars.
          if (!(state.freeItems > 0)) return { ok: false, reason: 'no-free-item' };
          state.freeItems -= 1;
        } else {
          const price = priceFor(it.id, age);
          if (state.wallet < price) return { ok: false, reason: 'not-enough-stars' };
          state.wallet -= price;
        }
        state.owned.push(it.id);
        state.wearing[it.slot] = it.id; // put it on straight away
        return { ok: true };
      }
      case 'unlock': {
        const isItem = item(op.item) && item(op.item).trophy;
        const isBg = BACKGROUNDS[op.item] && !BACKGROUNDS[op.item].free;
        if (!isItem && !isBg) return { ok: false, reason: 'not-a-reward' };
        if (state.unlocked.includes(op.item)) return { ok: false, reason: 'already-unlocked' };
        if (state.rewardsToPick < 1) return { ok: false, reason: 'no-trophy' };
        state.rewardsToPick -= 1;
        state.unlocked.push(op.item);
        if (isItem) state.wearing[item(op.item).slot] = op.item;
        else state.background = op.item;
        return { ok: true };
      }
      case 'look': {
        if (!LOOKS[op.key] || !LOOKS[op.key].includes(op.value)) return { ok: false, reason: 'bad-look' };
        state.look[op.key] = op.value;
        return { ok: true };
      }
      case 'wear': {
        if (!SLOTS.includes(op.slot)) return { ok: false, reason: 'bad-slot' };
        if (op.item === null) {
          if (['top', 'bottom', 'shoes'].includes(op.slot)) return { ok: false, reason: 'need-clothes' };
          delete state.wearing[op.slot];
          return { ok: true };
        }
        const it = item(op.item);
        if (!it || it.slot !== op.slot || !has(state, op.item)) return { ok: false, reason: 'not-owned' };
        state.wearing[op.slot] = op.item;
        return { ok: true };
      }
      case 'reading': {
        // One read-aloud result, for the reading-rate chart. Numbers are checked, then kept.
        const level = Number(op.level);
        const total = Number(op.total);
        const correct = Number(op.correct);
        const seconds = Number(op.seconds);
        if (!(level >= 0 && level <= 7 && total >= 1 && total <= 200 && correct >= 0 && correct <= total && seconds > 0 && seconds <= 600)) {
          return { ok: false, reason: 'bad-reading' };
        }
        state.readings = [...(state.readings || []), {
          at: Number(op.at) || 0, level, text: Number(op.text) || 0, total, correct,
          seconds: Math.round(seconds * 10) / 10, wcpm: Math.round(correct / (seconds / 60)),
        }].slice(-READINGS_KEPT);
        return { ok: true };
      }
      case 'background': {
        if (!hasBackground(state, op.bg)) return { ok: false, reason: 'locked' };
        state.background = op.bg;
        return { ok: true };
      }
      default:
        return { ok: false, reason: 'unknown-op' };
    }
  };

  return {
    IDEAS, ideasFor, idea, checkLevels, knownScore, learningAge, goodDay, goodTime, BRAVE_HEARTS,
    STICKERS, STICKERS_A_DAY, stickerAt, STICK_SPOTS, CARE, PET_LEVELS, PET_LEVEL_NAMES, petLevel, REAL_A_DAY, DAYS_KEPT,
    STARS_PER_ACTIVITY, TROPHIES_FOR_FREE_ITEM, ES1_SKILLS, S1_SKILLS, AGES, LOOKS, DEFAULT_LOOK, ITEMS, BACKGROUNDS, SLOTS,
    stageForAge, levelForAge, skillsForAge, item, pricesFor, priceFor, newState, has, hasBackground, isDone, apply,
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Rules;
