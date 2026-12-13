// Read-aloud texts, written for Let's Learn (original, free to use).
// Each level only uses sounds from that level and the ones before it, following the
// usual phonics order, so children can sound words out instead of guessing.
// Levels 0–3: Early Stage 1 (ages 4–5). Level 0 is predictable text (a repeated pattern
// with pictures). Levels 4–7: Stage 1 (ages 6–7).
// Level 7 adds a question to answer after reading.

const READINGS = {
  0: {
    title: 'Pattern Books', emoji: '🐶', focus: 'Predictable text: a repeated sentence pattern with picture support',
    texts: [
      { text: 'I see a cat. I see a dog. I see a fish.', pic: ['🐱', '🐶', '🐟'] },
      { text: 'I like apples. I like bananas. I like grapes.', pic: ['🍎', '🍌', '🍇'] },
      { text: 'Here is my mum. Here is my dad. Here is my dog.', pic: ['👩', '👨', '🐶'] },
      { text: 'I can run. I can jump. I can swim.', pic: ['🏃', '🤸', '🏊'] },
      { text: 'Look at the red car. Look at the blue car. Look at the yellow car.', pic: ['🚗', '🚙', '🚕'] },
      { text: 'The cat is little. The dog is big. The elephant is very big!', pic: ['🐱', '🐕', '🐘'] },
      { text: 'Mum has a hat. Dad has a hat. I have a hat too!', pic: ['👒', '🎩', '🧢'] },
      { text: 'I am going to the beach. I am going to the park. I am going home.', pic: ['🏖️', '🛝', '🏠'] },
      { text: 'Can you see the bird? Can you see the bee? Can you see the frog?', pic: ['🐦', '🐝', '🐸'] },
      { text: 'One star. Two stars. Three stars!', pic: ['⭐', '⭐⭐', '⭐⭐⭐'] },
    ],
  },
  1: {
    title: 'Short Sounds', emoji: '🐱', focus: 'Short vowel words (CVC)',
    texts: [
      'A cat sat on a mat.',
      'The dog can dig.',
      'Sam has a red hat.',
      'A pig is in the mud.',
      'The sun is hot.',
      'Pat the big dog.',
      'Tom can hop and run.',
      'A bug is on the rug.',
      'Mum has a pen.',
      'The fox got wet.',
    ],
  },
  2: {
    title: 'Little Words', emoji: '👀', focus: 'Short vowels with common sight words',
    texts: [
      'I can see a big red bus.',
      'We like to run and hop.',
      'My cat is on the bed.',
      'Look at the fat pig!',
      'He can go up the hill.',
      'She has a dog and a cat.',
      'Can you see the sun?',
      'I like my red cup.',
      'We go to the park.',
      'The bus is big and red.',
    ],
  },
  3: {
    title: 'Sh, Ch & Th', emoji: '🐟', focus: 'Digraphs: sh, ch, th, ck, ng',
    texts: [
      'The fish is in the dish.',
      'Chen has a black duck.',
      'This is a big ship.',
      'I can sing a song.',
      'The chick is on the rock.',
      'Shh! The dog is in the shed.',
      'Dad has a thick sock.',
      'We had chips for lunch.',
      'The king has a ring.',
      'Then the duck went back.',
    ],
  },
  4: {
    title: 'Blends', emoji: '🐸', focus: 'Consonant blends: st, fr, pl, sn, cr',
    texts: [
      'Fred has a frog. The frog can jump on the plant.',
      'The crab is on the sand. It went into the pond.',
      'Stop at the step! A snail is on it.',
      'Brad has a black and red truck. It went fast.',
      'The swim club is fun. We swim and splash.',
      'Gran has a plum tree. The plums drop on the grass.',
      'A frog sat on a log. It did a big jump.',
      'Pip the cat slept in the sun on the flat rock.',
    ],
  },
  5: {
    title: 'Long Vowels', emoji: '🐐', focus: 'Long vowels: ai, ee, oa, igh, a-e, i-e',
    texts: [
      'The goat ate the green leaf. Then it had a long sleep in the rain.',
      'Kate made a cake. She gave a slice to her mate.',
      'We sail the boat on the lake. The wind is strong.',
      'At night the moon is bright. I see the light from my bed.',
      'The bee sat on a tree. It flew home to the hive.',
      'Mike rode his bike to the shops. He got a kite.',
      'The snail went slow on the road. It was late.',
      'I keep my coat on a hook. It keeps me warm in the rain.',
    ],
  },
  6: {
    title: 'Story Time', emoji: '🐰', focus: 'Two-syllable words, speech marks and punctuation',
    texts: [
      'Mia found a rabbit in the garden. "Can I keep it?" she asked. Mum said, "Yes!"',
      'The kookaburra sat on the fence. It gave a loud laugh. Ha ha ha!',
      'Leo has a new basket. He puts his apples in it and takes it to the picnic.',
      'It was a hot summer day. We had ice blocks under the big gum tree.',
      'Ruby lost her teddy. She looked under her pillow, and there it was!',
      '"Look at me!" said Max. He jumped off the rock and into the water.',
      'Dad and I went fishing at the river. I caught a little silver fish.',
      'The puppy chewed my sandal. "Oh no," I said. "Bad puppy!"',
    ],
  },
  7: {
    title: 'Read & Think', emoji: '🤔', focus: 'Short stories with a question about the story',
    texts: [
      { text: 'Sam packed his bag for the beach. He put in a towel, a bucket and his hat. The sun was very hot.', q: 'Why did Sam take a hat?', choices: ['The sun was hot', 'It was raining', 'He was cold'], answer: 'The sun was hot' },
      { text: 'Ella planted a seed in a pot. She gave it water every day. Soon a little green shoot came up.', q: 'What did Ella do every day?', choices: ['Gave it water', 'Dug a hole', 'Picked flowers'], answer: 'Gave it water' },
      { text: 'The wind was strong at the park. Josh held his kite string tight. The kite flew high above the trees.', q: 'Where did the kite fly?', choices: ['Above the trees', 'Into the river', 'Under the slide'], answer: 'Above the trees' },
      { text: 'Nana made pancakes for breakfast. Ava put strawberries on top. Max liked his with honey.', q: 'Who liked honey on pancakes?', choices: ['Max', 'Ava', 'Nana'], answer: 'Max' },
      { text: 'It started to rain at the cricket game. Everyone ran under the shed. When the rain stopped, they played again.', q: 'What did they do when the rain stopped?', choices: ['Played again', 'Went home', 'Had lunch'], answer: 'Played again' },
      { text: 'Zoe could not find her shoe. She looked under the bed and in the cupboard. Then she saw the dog asleep on it!', q: 'Where was the shoe?', choices: ['Under the dog', 'In the cupboard', 'Under the bed'], answer: 'Under the dog' },
      { text: 'At the zoo, Liam saw a big grey elephant. It sprayed water with its trunk. Liam got wet and laughed.', q: 'Why did Liam get wet?', choices: ['The elephant sprayed water', 'It rained', 'He fell in a pond'], answer: 'The elephant sprayed water' },
      { text: 'Mum and Isla baked muffins for the school fair. They made twelve. Isla ate one, so they took eleven.', q: 'How many muffins did they take?', choices: ['Eleven', 'Twelve', 'Ten'], answer: 'Eleven' },
    ],
  },
};
