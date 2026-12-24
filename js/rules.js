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
    ops: [],
  });
  const has = (state, id) => {
    const it = item(id);
    return Boolean(it && (it.free || state.owned.includes(id) || state.unlocked.includes(id)));
  };
  const hasBackground = (state, id) => Boolean(BACKGROUNDS[id] && (BACKGROUNDS[id].free || state.unlocked.includes(id)));
  const isDone = (state, skill) => (state.activityStars[skill] || 0) >= STARS_PER_ACTIVITY;

  // Apply one op to the state (changes it). Returns { ok, event?, reason? }.
  const apply = (state, op, age) => {
    switch (op.t) {
      case 'star': {
        if (!skillsForAge(age).includes(op.skill)) return { ok: false, reason: 'not-your-stage' };
        if (isDone(state, op.skill)) return { ok: false, reason: 'already-done' };
        const filled = (state.activityStars[op.skill] || 0) + 1;
        state.activityStars[op.skill] = filled;
        state.wallet += 1;
        state.totalStars += 1;
        if (filled >= STARS_PER_ACTIVITY) {
          state.trophies += 1;
          state.rewardsToPick += 1;
          // Every 3rd trophy also gives a free item from the shop.
          if (state.trophies % TROPHIES_FOR_FREE_ITEM === 0) {
            state.freeItems = (state.freeItems || 0) + 1;
            return { ok: true, event: 'trophy', freeItem: true };
          }
          return { ok: true, event: 'trophy' };
        }
        return { ok: true, event: 'star' };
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
    STARS_PER_ACTIVITY, TROPHIES_FOR_FREE_ITEM, ES1_SKILLS, S1_SKILLS, AGES, LOOKS, DEFAULT_LOOK, ITEMS, BACKGROUNDS, SLOTS,
    stageForAge, levelForAge, skillsForAge, item, pricesFor, priceFor, newState, has, hasBackground, isDone, apply,
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Rules;
