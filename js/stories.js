// Story Library: English games (reading comprehension, print, phonics, punctuation).
// The kinds of questions follow the NSW English worksheets; every story, word list and
// sentence here is our own. ES1 games get level 'little' (age 4) or 'big' (age 5).

(() => {
  const { rand, pick, shuffle } = Learn;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const opt = (key, html, label = String(key)) => ({ key, html, label });
  const pictureOpt = (key, emoji, caption) => opt(key, `<span class="emo">${emoji}</span><small class="cap">${esc(caption)}</small>`, caption);
  const isBig = (level) => level !== 'little';
  const isTricky = (level) => level === 'tricky';
  // A line of text where each word can be tapped to hear it.
  const tapLine = (text, cls = '') => `<p class="say-line ${cls}">${text.split(/\s+/).map((w) => `<button class="say-word" data-say="${esc(w.replace(/[^\w'’-]/g, ''))}">${esc(w)}</button>`).join(' ')}</p>`;
  const hearButton = (text, label = '🔊 Read it to me') => `<button class="pill small hear-story" data-say="${esc(text)}">${label}</button>`;

  // =====================================================================
  // Story Time (ES1): a short story read aloud, picture answers.
  // Each question: [question, [emoji, caption] right answer, ...two wrong ones]
  // =====================================================================

  const LITTLE_STORIES = [
    { title: 'Pip the Pup', emoji: '🐶', text: 'Pip is a pup. Pip digs in the sand. Pip finds a red ball. Pip is so happy!', qs: [
      ['Who is Pip?', ['🐶', 'a pup'], ['🐱', 'a cat'], ['🐰', 'a rabbit']],
      ['Where does Pip dig?', ['🏖️', 'in the sand'], ['🌳', 'up a tree'], ['🛁', 'in the bath']],
      ['What does Pip find?', ['🔴', 'a ball'], ['🦴', 'a bone'], ['🎩', 'a hat']],
      ['How does Pip feel?', ['😀', 'happy'], ['😢', 'sad'], ['😠', 'cross']],
    ] },
    { title: 'Rainy Day', emoji: '🌧️', hero: 'Mia', text: 'It is raining. {me} puts on rain boots. {me} jumps in the puddles. Splash!', qs: [
      ['What is the weather like?', ['🌧️', 'rainy'], ['☀️', 'sunny'], ['❄️', 'snowy']],
      ['What does {me} put on?', ['👢', 'boots'], ['👒', 'a sun hat'], ['🧤', 'gloves']],
      ['What does {me} jump in?', ['💦', 'puddles'], ['🍂', 'leaves'], ['🛏️', 'the bed']],
    ] },
    { title: 'The Big Bus', emoji: '🚌', hero: 'Leo', text: 'Dad and {me} get on the bus. The bus goes to the zoo. {me} sees a big lion. The lion roars!', qs: [
      ['Who goes with {me}?', ['👨', 'Dad'], ['👵', 'Gran'], ['🐶', 'the dog']],
      ['How do they get to the zoo?', ['🚌', 'on a bus'], ['🚲', 'on a bike'], ['✈️', 'on a plane']],
      ['What does {me} see?', ['🦁', 'a lion'], ['🐘', 'an elephant'], ['🐒', 'a monkey']],
    ] },
    { title: 'Lunch Time', emoji: '🥪', hero: 'Ava', text: '{me} is hungry. {me} eats a sandwich. Then {me} eats an apple. Then {me} has a drink of water.', qs: [
      ['What does {me} eat first?', ['🥪', 'a sandwich'], ['🍕', 'pizza'], ['🍌', 'a banana']],
      ['What fruit does {me} eat?', ['🍎', 'an apple'], ['🍇', 'grapes'], ['🍉', 'watermelon']],
      ['What does {me} drink?', ['💧', 'water'], ['🥛', 'milk'], ['🧃', 'juice']],
    ] },
    { title: 'Kip the Koala', emoji: '🐨', text: 'Kip is a koala. Kip lives in a gum tree. Kip eats gum leaves. Kip sleeps all day.', qs: [
      ['What is Kip?', ['🐨', 'a koala'], ['🐻', 'a bear'], ['🦘', 'a kangaroo']],
      ['Where does Kip live?', ['🌳', 'in a tree'], ['🏠', 'in a house'], ['🌊', 'in the sea']],
      ['What does Kip eat?', ['🍃', 'leaves'], ['🥕', 'carrots'], ['🐟', 'fish']],
    ] },
    { title: "Sam's Birthday", emoji: '🎂', text: "It is Sam's birthday. Sam is six. Mum makes a big cake. Sam blows out the candles.", qs: [
      ['What special day is it?', ['🎂', 'a birthday'], ['🎄', 'Christmas'], ['🏫', 'a school day']],
      ['How old is Sam?', ['6️⃣', 'six'], ['4️⃣', 'four'], ['9️⃣', 'nine']],
      ['Who makes the cake?', ['👩', 'Mum'], ['👨', 'Dad'], ['👵', 'Gran']],
    ] },
    { title: 'At the Beach', emoji: '🏖️', text: 'We go to the beach. I make a sandcastle. A crab walks past. Then we swim in the sea.', qs: [
      ['What do I make?', ['🏰', 'a sandcastle'], ['⛄', 'a snowman'], ['🪁', 'a kite']],
      ['What walks past?', ['🦀', 'a crab'], ['🐕', 'a dog'], ['🐢', 'a turtle']],
      ['What do we do at the end?', ['🏊', 'swim'], ['🍦', 'eat ice cream'], ['😴', 'go to sleep']],
    ] },
    { title: 'The Lost Hat', emoji: '🧢', hero: 'Ben', text: '{me} lost a hat. It is not in the bag. It is not on the bed. It is on the dog!', qs: [
      ['What did {me} lose?', ['🧢', 'a hat'], ['👟', 'a shoe'], ['🎒', 'a bag']],
      ['Where was the hat?', ['🐕', 'on the dog'], ['🛏️', 'on the bed'], ['🎒', 'in the bag']],
      ['Is the end of the story funny or sad?', ['😂', 'funny'], ['😢', 'sad'], ['😨', 'scary']],
    ] },
    { title: 'The Garden', emoji: '🌻', text: 'Gran and I plant a seed. We water it every day. It grows and grows. Now it is a big sunflower!', qs: [
      ['What do they plant?', ['🌱', 'a seed'], ['🍎', 'an apple'], ['🪨', 'a rock']],
      ['What does it grow into?', ['🌻', 'a sunflower'], ['🌳', 'a tree'], ['🥕', 'a carrot']],
      ['Who plants it with me?', ['👵', 'Gran'], ['👮', 'a police officer'], ['🧑‍🚒', 'a firefighter']],
    ] },
    { title: 'Bull Ants', emoji: '🐜', text: 'Bull ants are big ants. They have six legs. They live in a nest under the ground. Do not touch a bull ant. It can sting!', qs: [
      ['How many legs does a bull ant have?', ['6️⃣', 'six'], ['8️⃣', 'eight'], ['4️⃣', 'four']],
      ['Where do bull ants live?', ['🕳️', 'under the ground'], ['🌳', 'up a tree'], ['🌊', 'in the sea']],
      ['Why should you not touch a bull ant?', ['⚠️', 'it can sting'], ['😴', 'it is asleep'], ['🧊', 'it is cold']],
    ] },
  ];

  // A story with a hero stars the child: her name goes in for {me}, and her face is on the card.
  // Not if her name is already another person in the story (then two answers could match).
  const starring = (story) => {
    if (!story.hero) return story;
    const p = typeof Learn.player === 'function' ? Learn.player() : null;
    const mine = p && String(p.name || '').trim();
    const everyWord = JSON.stringify([story.text, story.qs]).toLowerCase();
    const ok = mine && mine.length <= 20 && !new RegExp(`\\b${mine.replace(/[^\w]/g, '')}\\b`, 'i').test(everyWord.replace(/\{me\}/g, ''));
    const name = ok ? mine : story.hero;
    const fill = (x) => (typeof x === 'string' ? x.replace(/\{me\}/g, name) : Array.isArray(x) ? x.map(fill) : x);
    const face = ok && typeof Avatar !== 'undefined' ? `<span class="story-me">${Avatar.of(p, { cls: 'avatar-svg', withPet: false, faceOnly: true })}</span>` : '';
    return { ...story, title: fill(story.title), text: fill(story.text), qs: fill(story.qs), face };
  };

  const storyTime = (level) => {
    const story = starring(pick(LITTLE_STORIES));
    const [q, right, ...wrong] = pick(story.qs);
    if (isTricky(level)) {
      // A fourth answer that IS in the story, but doesn't answer this question: listen carefully.
      const fromStory = shuffle(story.qs.map((x) => x[1]).filter((r) => r[1] !== right[1] && !wrong.some((w) => w[1] === r[1])))[0];
      if (fromStory) wrong.push(fromStory);
    }
    return {
      prompt: q, say: `${story.text} ... ${q}`,
      show: `<div class="story-card"><div class="story-title">${story.face || ''}<span class="emo">${story.emoji}</span> ${esc(story.title)}</div>${tapLine(story.text, 'story-text')}</div>`,
      answer: right[1],
      choices: shuffle([right, ...wrong]).map(([e, c]) => pictureOpt(c, e, c)),
    };
  };

  // =====================================================================
  // Story Time (Stage 1): longer stories, facts, letters, recipes, a poem and
  // a persuasive text. The child reads; the voice reads the question and answers.
  // [question, right answer, ...wrong answers]
  // =====================================================================

  const BIG_STORIES = [
    { title: 'The Sleepover', kind: 'story', hero: 'Ruby', text: '{me} was staying at Nan’s house for the first time. When the lights went out, {me} heard a scratch, scratch, scratch at the window. {me} hid under the blanket. Nan opened the curtains. It was only a branch from the old tree, tapping in the wind. {me} laughed and soon fell asleep.', qs: [
      ['Where was {me} staying?', 'at Nan’s house', 'at school camp', 'at a hotel'],
      ['What made the scratching sound?', 'a branch', 'a cat', 'a mouse'],
      ['How did {me} feel when the sound came?', 'scared', 'bored', 'hungry'],
      ['How did {me} feel at the end?', 'calm and happy', 'angry', 'still scared'],
    ] },
    { title: 'Wombats', kind: 'facts', text: 'Wombats are Australian animals. They have short legs and strong claws for digging. Wombats dig long tunnels called burrows. They sleep in their burrows during the day and come out at night to eat grass and roots.', qs: [
      ['When do wombats sleep?', 'during the day', 'at night', 'only in winter'],
      ['What do wombats use their strong claws for?', 'digging', 'climbing trees', 'catching fish'],
      ['What is a burrow?', 'a tunnel in the ground', 'a nest in a tree', 'a cave by the sea'],
      ['Does this text tell a story or give facts?', 'it gives facts', 'it tells a made-up story', 'it is a poem'],
    ] },
    { title: 'How to Make Fairy Bread', kind: 'recipe', text: 'You will need: bread, butter and sprinkles. Step 1: Spread butter on the bread. Step 2: Shake sprinkles all over the butter. Step 3: Cut the bread into triangles. Step 4: Share it with your friends!', qs: [
      ['Why would someone read this text?', 'to learn how to make something', 'to read a funny story', 'to learn about animals'],
      ['What do you do first?', 'spread butter on the bread', 'cut the bread', 'shake on the sprinkles'],
      ['What shape do you cut the bread into?', 'triangles', 'circles', 'squares'],
      ['What goes on top of the butter?', 'sprinkles', 'jam', 'cheese'],
    ] },
    { title: 'A Letter to Grandpa', kind: 'letter', hero: 'Zara', text: 'Dear Grandpa, Thank you for the kite you sent me for my birthday. Dad and I flew it at the park on Sunday. It went higher than the trees! I love it. Love from {me}', qs: [
      ['Who wrote the letter?', '{me}', 'Grandpa', 'Dad'],
      ['Why did {me} write the letter?', 'to say thank you', 'to ask for a kite', 'to say sorry'],
      ['Where did they fly the kite?', 'at the park', 'at the beach', 'at school'],
      ['When did they fly the kite?', 'on Sunday', 'on Monday', 'at night'],
    ] },
    { title: 'The Missing Sock', kind: 'story', hero: 'Max', text: '{me} could only find one red sock. {me} looked under the bed. {me} looked in the washing basket. Then {me} saw Biscuit the puppy, wagging her tail. A red sock was hanging out of her mouth! “Biscuit!” laughed {me}.', qs: [
      ['What was the problem in the story?', '{me} lost a sock', '{me} lost the puppy', '{me} was late for school'],
      ['Who had the sock?', 'Biscuit the puppy', 'Mum', 'nobody'],
      ['Which clue tells you Biscuit was happy?', 'she was wagging her tail', 'she was hiding', 'she was asleep'],
      ['Where did {me} look first?', 'under the bed', 'in the washing basket', 'in the garden'],
    ] },
    { title: 'Sea Turtles', kind: 'facts', text: 'Sea turtles live in the ocean, but they lay their eggs on the beach. A mother turtle digs a hole in the sand and lays about one hundred eggs. When the baby turtles hatch, they race down to the sea.', qs: [
      ['Where do sea turtles lay their eggs?', 'on the beach', 'in the sea', 'in a tree'],
      ['About how many eggs does a mother turtle lay?', 'one hundred', 'ten', 'two'],
      ['What do baby turtles do after they hatch?', 'race to the sea', 'stay in the hole', 'climb the trees'],
    ] },
    { title: 'Sports Day', kind: 'story', hero: 'Lena', text: '{me} was the slowest runner in the class, but never gave up. On sports day, {me} tripped near the start of the race. {me} got up, brushed off both knees and kept running. {me} came last, but everyone clapped the loudest for {me}.', qs: [
      ['What kind of person is {me}?', 'never gives up', 'lazy', 'unkind'],
      ['What happened near the start of the race?', '{me} tripped', '{me} won', '{me} stopped running'],
      ['Why did everyone clap so loudly for {me}?', '{me} kept going', '{me} came first', '{me} told a joke'],
    ] },
    { title: 'Our Chooks', kind: 'poem', text: 'Our chooks say cluck, cluck, cluck. They scratch around the yard for luck. Each morning in the nesting box, we find brown eggs, all safe from fox!', qs: [
      ['What are chooks?', 'chickens', 'ducks', 'puppies'],
      ['Where are the eggs found?', 'in the nesting box', 'in the kitchen', 'under a tree'],
      ['What colour are the eggs?', 'brown', 'white', 'blue'],
      ['What kind of text is this?', 'a poem', 'a recipe', 'a letter'],
    ] },
    { title: 'Our Museum Trip', kind: 'recount', text: 'On Friday, Class 2B went to the museum. First, we saw a huge dinosaur skeleton. Next, we watched a show about space. After lunch, we made our own rocks in the science room. It was the best day ever!', qs: [
      ['What did the class see first?', 'a dinosaur skeleton', 'a space show', 'the science room'],
      ['When did they make rocks?', 'after lunch', 'before lunch', 'at home'],
      ['On what day did they go?', 'Friday', 'Monday', 'Saturday'],
      ['What kind of text is this?', 'a recount of a day', 'a recipe', 'a poem'],
    ] },
    { title: 'We Need a Vegie Garden!', kind: 'opinion', text: 'Our school should have a vegie garden. Kids could learn how plants grow. We could eat fresh carrots and beans at lunch. Gardening is also a great way to get outside and move. Please say yes to a vegie garden!', qs: [
      ['What does the writer want?', 'a vegie garden at school', 'a new playground', 'a longer lunch'],
      ['Which is one reason the writer gives?', 'kids could learn how plants grow', 'vegies taste yucky', 'it would be quiet'],
      ['Who is the writer most likely asking?', 'the principal', 'a baby', 'a puppy'],
    ] },
  ];

  const storyTimeS1 = (level) => {
    const story = starring(pick(BIG_STORIES));
    const [q, right, ...wrong] = pick(story.qs);
    if (isTricky(level)) {
      // A fourth answer that IS in the text, but answers a different question.
      const fromStory = shuffle(story.qs.map((x) => x[1]).filter((r) => r !== right && !wrong.includes(r)))[0];
      if (fromStory) wrong.push(fromStory);
    }
    return {
      prompt: q, words: true, layout: 'column',
      show: `<div class="story-card big"><div class="story-title">${story.face || ''}${esc(story.title)}</div><p class="story-text">${esc(story.text)}</p>${hearButton(story.text)}</div>`,
      answer: right,
      choices: shuffle([right, ...wrong]).map((c) => opt(c, esc(c), c)),
    };
  };

  // =====================================================================
  // What Happened Next? Tap the cards in order.
  // =====================================================================

  const LITTLE_ORDERS = [
    { about: 'a hen', steps: [['🥚', 'egg'], ['🐣', 'it hatches'], ['🐔', 'a hen']] },
    { about: 'a flower', steps: [['🌱', 'plant a seed'], ['💧', 'water it'], ['🌻', 'it grows']] },
    { about: 'a school morning', steps: [['🛏️', 'wake up'], ['🥣', 'eat breakfast'], ['🏫', 'go to school']] },
    { about: 'bed time', steps: [['🛁', 'have a bath'], ['📖', 'read a story'], ['😴', 'go to sleep']] },
    { about: 'a butterfly', steps: [['🥚', 'egg'], ['🐛', 'caterpillar'], ['🦋', 'butterfly']] },
    { about: 'baking cupcakes', steps: [['🥣', 'mix'], ['♨️', 'bake'], ['🧁', 'eat']] },
    { about: 'a present', steps: [['🎁', 'get a present'], ['📦', 'open it'], ['🧸', 'play with it']] },
    { about: 'a rainbow', steps: [['☁️', 'clouds'], ['🌧️', 'rain'], ['🌈', 'a rainbow']] },
    { about: 'cooking an egg', steps: [['🥚', 'crack the egg'], ['🍳', 'cook it'], ['😋', 'eat it']] },
    { about: 'brushing teeth', steps: [['🧴', 'add toothpaste'], ['🪥', 'brush'], ['😁', 'shiny teeth']] },
    { about: 'snow', steps: [['❄️', 'snow falls'], ['⛄', 'make a snowman'], ['☀️', 'the sun comes out']] },
    { about: 'growing up', steps: [['👶', 'baby'], ['🧒', 'child'], ['🧑', 'grown-up']] },
  ];

  // Tricky: four pictures to put in order.
  const LONG_ORDERS = [
    { about: 'a chick', steps: [['🥚', 'egg'], ['🐣', 'it hatches'], ['🐥', 'chick'], ['🐔', 'hen']] },
    { about: 'a sunflower', steps: [['🌰', 'seed'], ['🌱', 'shoot'], ['🌿', 'plant'], ['🌻', 'flower']] },
    { about: 'a sandwich', steps: [['🍞', 'bread'], ['🧈', 'butter'], ['🧀', 'cheese'], ['🥪', 'eat it']] },
    { about: 'a rainy day', steps: [['🌧️', 'it rains'], ['🧥', 'raincoat on'], ['👢', 'boots on'], ['💦', 'splash']] },
    { about: 'a birthday cake', steps: [['🎂', 'the cake'], ['🕯️', 'light the candles'], ['🌬️', 'blow them out'], ['🍰', 'eat a slice']] },
    { about: 'a snowman', steps: [['❄️', 'snow falls'], ['⛄', 'make a snowman'], ['☀️', 'the sun comes out'], ['💧', 'it melts']] },
    { about: 'an apple tree', steps: [['🌱', 'a little tree'], ['🌸', 'flowers'], ['🍏', 'green apple'], ['🍎', 'red apple']] },
    { about: 'a day', steps: [['🌅', 'morning'], ['☀️', 'midday'], ['🌇', 'evening'], ['🌙', 'night']] },
  ];

  const storyOrder = (level) => {
    const set = pick(isTricky(level) ? LONG_ORDERS : LITTLE_ORDERS);
    const tiles = set.steps.map(([e, c], i) => ({ key: i, value: i, label: c, html: `<span class="emo">${e}</span><small class="cap">${esc(c)}</small>` }));
    return {
      prompt: isBig(level) ? 'What happens first? Tap them in order.' : 'Tap them in order: first, next, last.',
      say: `Put the pictures about ${set.about} in order. What happens first?`,
      order: { kind: 'cards', tiles: shuffle(tiles), answer: tiles.map((t) => t.value) },
    };
  };

  const BIG_ORDERS = [
    ['Get two slices of bread.', 'Spread on some butter.', 'Add cheese and tomato.', 'Put the top slice on and eat!'],
    ['Dig a small hole.', 'Drop in the seed.', 'Cover it with soil.', 'Water it every day.'],
    ['Tess took Rocket to the park.', 'Rocket chased a duck and ran off.', 'Tess called and called.', 'Rocket came back, wet and muddy!'],
    ['The alarm rang.', 'Jay got dressed.', 'He ate his cereal.', 'He walked to school.'],
    ['A butterfly lays an egg.', 'A caterpillar hatches.', 'The caterpillar makes a cocoon.', 'A new butterfly comes out.'],
    ['Lily sent the invitations.', 'Her friends arrived.', 'Everyone sang Happy Birthday.', 'Lily blew out the candles.'],
    ['Fill a bucket with soapy water.', 'Scrub the car with a sponge.', 'Rinse it with the hose.', 'Dry it with a towel.'],
    ['We packed the car.', 'We drove to the beach.', 'We built a sandcastle.', 'The waves washed it away.'],
    ['Mix the flour, eggs and milk.', 'Pour it into a tin.', 'Bake it in the oven.', 'Let it cool, then eat.'],
    ['The kitten climbed up the tree.', 'It was too scared to climb down.', 'Dad got the ladder.', 'He carried the kitten down safely.'],
    ['Dark clouds filled the sky.', 'It began to rain.', 'The rain stopped.', 'A rainbow appeared.'],
    ['Omar found a lost wallet.', 'He looked inside for a name.', 'He took it to the police station.', 'The owner said thank you.'],
  ];

  const storyOrderS1 = (level) => {
    const steps = pick(BIG_ORDERS);
    const tiles = steps.map((s, i) => ({ key: i, value: i, label: s, html: esc(s) }));
    // Tricky: one sentence from a different story sneaks in. Leave it out.
    if (isTricky(level)) {
      const odd = pick(pick(BIG_ORDERS.filter((x) => x !== steps)));
      tiles.push({ key: 'odd', value: 'odd', label: odd, html: esc(odd) });
    }
    return {
      prompt: isTricky(level) ? 'Put the story in order. One sentence doesn’t belong!' : 'Put the story in order. Tap what happens first.',
      order: { kind: 'cards words', tiles: shuffle(tiles), answer: tiles.filter((t) => t.value !== 'odd').map((t) => t.value) },
    };
  };

  // =====================================================================
  // Build a Word: see the picture, tap the letters (or sound chunks) in order.
  // =====================================================================

  const CVC = [
    ['cat', '🐱'], ['dog', '🐶'], ['pig', '🐷'], ['sun', '☀️'], ['hat', '🎩'], ['bed', '🛏️'], ['bus', '🚌'],
    ['fox', '🦊'], ['cup', '☕'], ['map', '🗺️'], ['bat', '🦇'], ['net', '🥅'], ['pen', '🖊️'], ['web', '🕸️'],
    ['log', '🪵'], ['bug', '🐛'], ['van', '🚐'], ['hen', '🐔'], ['ant', '🐜'], ['box', '📦'], ['rat', '🐀'],
    ['leg', '🦵'], ['six', '6️⃣'], ['ten', '🔟'], ['jet', '✈️'],
  ];
  const LETTERS = 'abcdefghijklmnoprstuvwxyz'.split('');

  const buildWord = (level) => {
    const [word, emoji] = pick(CVC);
    // Tricky: the extra letters include other vowels, so you have to hear the middle sound.
    const extra = isTricky(level)
      ? [...shuffle('aeiou'.split('').filter((l) => !word.includes(l))).slice(0, 2), shuffle(LETTERS.filter((l) => !'aeiou'.includes(l) && !word.includes(l)))[0]]
      : shuffle(LETTERS.filter((l) => !word.includes(l))).slice(0, isBig(level) ? 2 : 1);
    const parts = word.split('');
    const tiles = [...parts.map((l, i) => ({ key: `w${i}`, value: l, label: l })), ...extra.map((l, i) => ({ key: `x${i}`, value: l, label: l }))]
      .map((t) => ({ ...t, html: `<span class="letter">${t.value}</span>` }));
    return {
      prompt: 'Spell the word you hear.', say: `Spell the word ${word}.`,
      show: `<div class="spell-pic"><span class="emo">${emoji}</span></div>`,
      order: { kind: 'letters', tiles: shuffle(tiles), answer: parts },
    };
  };

  // Stage 1: words with digraphs and vowel teams, built from sound chunks (sh-i-p, t-r-ai-n).
  const CHUNK_WORDS = [
    ['ship', '🚢', ['sh', 'i', 'p']], ['fish', '🐟', ['f', 'i', 'sh']], ['shell', '🐚', ['sh', 'e', 'll']],
    ['chick', '🐥', ['ch', 'i', 'ck']], ['duck', '🦆', ['d', 'u', 'ck']], ['sock', '🧦', ['s', 'o', 'ck']],
    ['frog', '🐸', ['f', 'r', 'o', 'g']], ['crab', '🦀', ['c', 'r', 'a', 'b']], ['drum', '🥁', ['d', 'r', 'u', 'm']],
    ['tree', '🌳', ['t', 'r', 'ee']], ['bee', '🐝', ['b', 'ee']], ['sheep', '🐑', ['sh', 'ee', 'p']],
    ['moon', '🌙', ['m', 'oo', 'n']], ['spoon', '🥄', ['s', 'p', 'oo', 'n']], ['train', '🚂', ['t', 'r', 'ai', 'n']],
    ['snail', '🐌', ['s', 'n', 'ai', 'l']], ['rain', '🌧️', ['r', 'ai', 'n']], ['star', '⭐', ['s', 't', 'ar']],
    ['shark', '🦈', ['sh', 'ar', 'k']], ['teeth', '🦷', ['t', 'ee', 'th']], ['boat', '⛵', ['b', 'oa', 't']],
    ['goat', '🐐', ['g', 'oa', 't']], ['crown', '👑', ['c', 'r', 'ow', 'n']], ['cow', '🐄', ['c', 'ow']],
    ['clock', '🕰️', ['c', 'l', 'o', 'ck']], ['bird', '🐦', ['b', 'ir', 'd']], ['corn', '🌽', ['c', 'or', 'n']],
    ['fork', '🍴', ['f', 'or', 'k']], ['thumb', '👍', ['th', 'u', 'mb']], ['cheese', '🧀', ['ch', 'ee', 'se']],
  ];
  // Spellings that sound the same or look alike, so the extra tiles make the child think.
  const LOOKALIKE = { ee: 'ea', ai: 'ay', oa: 'ow', ow: 'ou', oo: 'ew', ck: 'k', k: 'ck', ar: 'or', or: 'ar', sh: 'ch', ch: 'sh', th: 'f', ir: 'ur', ll: 'l', se: 's', mb: 'm', i: 'e', e: 'i', u: 'a', o: 'u' };

  const buildWordS1 = (level) => {
    const [word, emoji, parts] = pick(CHUNK_WORDS);
    const tricky = parts.map((p) => LOOKALIKE[p]).filter((x) => x && !parts.includes(x));
    const want = isTricky(level) ? 3 : 2;
    const extras = shuffle([...new Set(tricky)]).slice(0, want);
    while (extras.length < want) {
      const any = pick(['b', 'd', 'g', 'm', 'n', 's', 't', 'sh', 'ch', 'ee', 'ai', 'oo']);
      if (!parts.includes(any) && !extras.includes(any)) extras.push(any);
    }
    const tiles = [...parts.map((v, i) => ({ key: `w${i}`, value: v, label: v })), ...extras.map((v, i) => ({ key: `x${i}`, value: v, label: v }))]
      .map((t) => ({ ...t, html: `<span class="letter">${t.value}</span>` }));
    return {
      prompt: 'Spell the word you hear.', say: `Spell the word ${word}. Use the sound chunks.`,
      show: `<div class="spell-pic"><span class="emo">${emoji}</span></div>`,
      order: { kind: 'letters', tiles: shuffle(tiles), answer: parts },
    };
  };

  // =====================================================================
  // Picture Match (ES1): read a short sentence, tap the matching picture.
  // =====================================================================

  const COUNT_THINGS = [['🦆', 'duck', 'ducks'], ['🐱', 'cat', 'cats'], ['🍎', 'apple', 'apples'], ['🐟', 'fish', 'fish'], ['🎈', 'balloon', 'balloons'], ['🚗', 'car', 'cars'], ['🌸', 'flower', 'flowers'], ['⭐', 'star', 'stars']];
  const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five'];
  const COLOURED = [
    { thing: 'book', items: [['red', '📕'], ['blue', '📘'], ['green', '📗'], ['orange', '📙']] },
    { thing: 'heart', items: [['red', '❤️'], ['blue', '💙'], ['green', '💚'], ['yellow', '💛'], ['purple', '💜']] },
    { thing: 'apple', items: [['red', '🍎'], ['green', '🍏']] },
    { thing: 'circle', items: [['red', '🔴'], ['blue', '🔵'], ['green', '🟢'], ['yellow', '🟡'], ['purple', '🟣']] },
  ];
  const ANIMALS = [['🐶', 'dog'], ['🐱', 'cat'], ['🐘', 'elephant'], ['🐟', 'fish'], ['🐸', 'frog'], ['🐻', 'bear'], ['🐰', 'rabbit']];
  const many = (e, n) => `<span class="emo-row">${Array(n).fill(`<span>${e}</span>`).join('')}</span>`;

  const pictureMatch = (level) => {
    const kind = pick(isTricky(level) ? ['count', 'count', 'colour', 'size'] : ['count', 'colour', 'size']);
    let sentence; let right; let wrong;
    if (kind === 'count' && isTricky(level)) {
      // Number words, and the wrong pictures are one more and one less.
      const [e, one, plural] = pick(COUNT_THINGS);
      const n = rand(2, 4);
      sentence = `I see ${NUMBER_WORDS[n]} ${plural}.`;
      right = many(e, n);
      wrong = [many(e, n - 1), many(e, n + 1)];
      void one;
    } else if (kind === 'count') {
      const [[e, one, plural], [e2]] = shuffle(COUNT_THINGS);
      const n = rand(1, isBig(level) ? 5 : 3);
      const word = isBig(level) ? NUMBER_WORDS[n] : String(n);
      sentence = `I see ${word} ${n === 1 ? one : plural}.`;
      const other = n === 1 ? 2 : n === (isBig(level) ? 5 : 3) ? n - 1 : pick([n - 1, n + 1]);
      right = many(e, n);
      wrong = [many(e, other), many(e2, n)];
    } else if (kind === 'colour') {
      const set = pick(COLOURED.filter((c) => c.items.length >= 3 || !isBig(level)));
      const picks = shuffle(set.items).slice(0, Math.min(3, set.items.length));
      sentence = `I see a ${picks[0][0]} ${set.thing}.`;
      right = `<span class="emo big-emo">${picks[0][1]}</span>`;
      wrong = picks.slice(1).map(([, e]) => `<span class="emo big-emo">${e}</span>`);
      if (wrong.length < 2) wrong.push(`<span class="emo big-emo">${pick(['📘', '💙', '🔵'])}</span>`);
    } else {
      const [[e, name], [e2]] = shuffle(ANIMALS);
      const big = Math.random() < 0.5;
      sentence = `The ${name} is ${big ? 'big' : 'small'}.`;
      const sized = (emo, b) => `<span class="emo ${b ? 'size-big' : 'size-small'}">${emo}</span>`;
      right = sized(e, big);
      wrong = [sized(e, !big), sized(e2, big)];
    }
    const options = shuffle([['right', right], ['w1', wrong[0]], ['w2', wrong[1]]]);
    return {
      prompt: isBig(level) ? 'Read it. Tap the picture that matches.' : 'Tap the picture that matches.',
      say: isBig(level) ? 'Read the sentence. Then tap the picture that matches. Tap a word to hear it.' : `${sentence} Tap the picture that matches.`,
      show: tapLine(sentence, 'match-sentence'),
      answer: 'right',
      choices: options.map(([key, html], i) => opt(key, html, `picture ${i + 1}`)),
    };
  };

  // =====================================================================
  // Big Letter, Little Letter (ES1)
  // =====================================================================

  const LOOKS_LIKE = {
    a: 'oe', b: 'dph', c: 'eo', d: 'bpq', e: 'ac', f: 'tl', g: 'qy', h: 'nb', i: 'jt', j: 'ig', k: 'hx', l: 'tf',
    m: 'nw', n: 'mhu', o: 'ac', p: 'qbd', q: 'pg', r: 'nm', s: 'zc', t: 'fl', u: 'nv', v: 'wu', w: 'mv', x: 'kz', y: 'gv', z: 'sx',
  };

  const bigLittle = (level) => {
    const letter = pick(Object.keys(LOOKS_LIKE));
    const others = shuffle(LOOKS_LIKE[letter].split('')).slice(0, 2);
    while (others.length < 2) { const x = pick(Object.keys(LOOKS_LIKE)); if (x !== letter && !others.includes(x)) others.push(x); }
    const kind = isTricky(level) ? pick(['pair', 'pair', 'toLittle']) : isBig(level) ? pick(['toLittle', 'toBig', 'whichBig']) : pick(['toLittle', 'toBig']);
    const card = (t) => `<span class="letter big-letter">${t}</span>`;
    if (kind === 'pair') {
      // Which big and little letters go together? The wrong pairs use letters that look alike.
      const wrongPairs = others.map((o) => (Math.random() < 0.5 ? [letter.toUpperCase(), o] : [o.toUpperCase(), letter]));
      const pairs = shuffle([[letter.toUpperCase(), letter], ...wrongPairs]);
      return {
        prompt: 'Which pair matches?', say: 'Which pair is the same letter, big and little?', answer: `${letter.toUpperCase()}${letter}`,
        choices: pairs.map(([a, b]) => opt(`${a}${b}`, `<span class="letter big-letter">${a}${b}</span>`, `big ${a}, little ${b}`)),
      };
    }
    if (kind === 'toLittle') {
      return {
        prompt: `Find the little letter for ${letter.toUpperCase()}`, say: `Find the little letter that matches big ${letter.toUpperCase()}.`,
        show: `<div class="letter-show">${card(letter.toUpperCase())}</div>`, answer: letter,
        choices: shuffle([letter, ...others]).map((l) => opt(l, card(l), `little ${l}`)),
      };
    }
    if (kind === 'toBig') {
      return {
        prompt: `Find the big letter for ${letter}`, say: `Find the big letter that matches little ${letter}.`,
        show: `<div class="letter-show">${card(letter)}</div>`, answer: letter.toUpperCase(),
        choices: shuffle([letter, ...others]).map((l) => opt(l.toUpperCase(), card(l.toUpperCase()), `big ${l.toUpperCase()}`)),
      };
    }
    const lows = shuffle([letter, ...others]);
    const cap = lows[0].toUpperCase();
    return {
      prompt: 'Which one is a capital letter?', say: 'Which one is a capital letter? A capital is a big letter.',
      answer: cap,
      choices: shuffle([cap, lows[1], lows[2]]).map((l) => opt(l, card(l), l === cap ? `capital ${l}` : `little ${l}`)),
    };
  };

  // =====================================================================
  // Fix the Sentence: pick the one written the right way.
  // =====================================================================

  const LITTLE_SENTENCES = [
    'The cat sat on the mat.', 'I can see a big dog.', 'We like to play.', 'The sun is hot.', 'My hat is red.',
    'Dad has a van.', 'I can hop and jump.', 'The fish can swim.', 'Mum and I went to the shop.', 'It is a sunny day.',
    'The duck is in the pond.', 'I like my new bike.', 'The bus is big.', 'We go to the park.', 'A frog can jump.',
  ];
  const noCapital = (s) => s[0].toLowerCase() + s.slice(1);
  const noEnd = (s) => s.replace(/[.!?]$/, '');

  // A capital letter in the middle, where it shouldn't be.
  const midCapital = (s) => {
    const words = s.split(' ');
    const i = pick(words.map((w, k) => k).filter((k) => k > 0 && words[k] !== 'I' && /^[a-z]/.test(words[k])));
    words[i] = words[i][0].toUpperCase() + words[i].slice(1);
    return words.join(' ');
  };

  const fixSentence = (level) => {
    const s = pick(LITTLE_SENTENCES);
    const versions = isTricky(level) ? [s, noCapital(s), noEnd(s), midCapital(s)] : [s, noCapital(s), noEnd(s)];
    return {
      prompt: 'Which sentence is written the right way?',
      say: 'Which sentence has a capital letter at the start and a full stop at the end?',
      words: false, layout: 'column', answer: s,
      choices: shuffle(versions).map((v) => opt(v, `<span class="sentence">${esc(v)}</span>`, v)),
    };
  };

  // Stage 1: also names, the word I, question marks and exclamation marks.
  const BIG_SENTENCES = [
    { s: 'Where is my hat?', q: true }, { s: 'Can we go to the beach?', q: true }, { s: 'What time is it?', q: true },
    { s: 'Do you like apples?', q: true }, { s: 'Who ate my cake?', q: true }, { s: 'Is it raining outside?', q: true },
    { s: 'Look out for the ball!', ex: true }, { s: 'We won the game!', ex: true }, { s: 'Wow, that is huge!', ex: true },
    { s: 'Sam and I went to the zoo.', name: 'Sam' }, { s: 'My friend Ella has a pet rabbit.', name: 'Ella' },
    { s: 'We drove to Sydney on Sunday.', name: 'Sydney' }, { s: 'Today I played with Noah.', name: 'Noah' },
    { s: 'I like to read before bed.', i: true }, { s: 'Mum and I baked a cake.', i: true }, { s: 'On Monday we have sport.', name: 'Monday' },
  ];

  const fixSentenceS1 = (level) => {
    const item = pick(BIG_SENTENCES);
    const s = item.s;
    const wrongs = new Set([noCapital(s)]);
    if (item.q) wrongs.add(s.replace(/\?$/, '.'));
    if (item.ex) wrongs.add(s.replace(/!$/, '?'));
    if (item.name) wrongs.add(s.replace(item.name, item.name.toLowerCase()));
    if (item.i) wrongs.add(s.replace(/\bI\b/, 'i'));
    wrongs.add(noEnd(s));
    const pickWrong = shuffle([...wrongs].filter((w) => w !== s));
    // Keep the trickiest mistake (the rule this sentence is about) whenever there is one.
    const special = pickWrong.find((w) => w !== noCapital(s) && w !== noEnd(s));
    let two = special ? [special, pickWrong.find((w) => w !== special)] : pickWrong.slice(0, 2);
    // Tricky: a third wrong one, when there is one.
    if (isTricky(level)) two = [...two, ...pickWrong.filter((w) => !two.includes(w))].slice(0, 3);
    return {
      prompt: 'Which sentence is written the right way?',
      say: 'Which sentence is written the right way? Check the capital letters and the end mark.',
      layout: 'column', answer: s,
      choices: shuffle([s, ...two]).map((v) => opt(v, `<span class="sentence">${esc(v)}</span>`, v)),
    };
  };

  // =====================================================================
  // Register the games and their place on the map
  // =====================================================================

  const ES1 = {
    'picture-match':  { title: 'Picture Match',          emoji: '🖼️', make: pictureMatch, levels: ['little', 'big', 'tricky'], goal: 'Directionality of print · Read words and sentences from left to right' },
    'big-little':     { title: 'Big Letter, Little Letter', emoji: '🔠', make: bigLittle, levels: ['little', 'big', 'tricky'],  goal: 'Features of print · Upper- and lower-case letters' },
    'build-word':     { title: 'Build a Word',           emoji: '🧩', make: buildWord, levels: ['little', 'big', 'tricky'],    goal: 'Single-letter graphemes · Spell CVC words' },
    'story-time':     { title: 'Story Time',             emoji: '📖', make: storyTime, levels: ['little', 'big', 'tricky'],    goal: 'Recalling details · Narrative · Character · Context' },
    'story-order':    { title: 'What Happened Next?',    emoji: '🔢', make: storyOrder, levels: ['little', 'big', 'tricky'],   goal: 'Understanding and connecting sentences · Sequencing' },
    'fix-sentence':   { title: 'Fix the Sentence',       emoji: '✏️', make: fixSentence, levels: ['little', 'big', 'tricky'],  goal: 'Punctuation · Capital letters and full stops' },
  };
  const S1 = {
    'story-time-s1':  { title: 'Story Time',             emoji: '📚', make: storyTimeS1,  goal: 'Recalling details · Character · Context · Understanding whole text · Perspective' },
    'story-order-s1': { title: 'What Happened Next?',    emoji: '🔢', make: storyOrderS1, goal: 'Narrative · Sequence of events' },
    'build-word-s1':  { title: 'Build a Word',           emoji: '🧩', make: buildWordS1,  goal: 'Single-syllable words · Orthographic component (digraphs and vowel teams)' },
    'fix-sentence-s1': { title: 'Fix the Sentence',      emoji: '✏️', make: fixSentenceS1, goal: 'Punctuation · Capital letters, question and exclamation marks' },
  };
  Object.entries(ES1).forEach(([id, skill]) => { Topics.SKILLS[id] = skill; });
  Object.entries(S1).forEach(([id, skill]) => { Topics.SKILLS[id] = { ...skill, stage: 'S1' }; });
})();
