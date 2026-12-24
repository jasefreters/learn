// Help tips for the 💡 button in every game. Each tip is a way to think about the question, the kind
// of prompt a teacher gives: it never says or points to the right answer.
// A game's tip is either one tip, or a list of [question pattern, tip] pairs ending in a tip for any
// other question. The pattern is checked against the question's words.
// The game reads the tip aloud and shows it in a speech bubble. A game not listed here gets HINT_DEFAULT.

const HINT_DEFAULT = 'Listen to the question again. Look at each answer slowly, then choose.';

const COUNT_TIP = 'Touch each one as you count. Say one number for each one, and don\'t count any twice.';
const MOST_TIP = 'Count each one carefully, then compare. The biggest number is the most, the smallest is the fewest.';
const CLOCK_TIP = 'Look at the short hand first: it shows the hour. Then look at where the long hand points.';

const HINTS = {
  // How Many?
  'count-match': [['Which has', 'Count each group. Touch each one as you count, and find the group that matches the number.'], COUNT_TIP],
  'quick-look': 'Do you see a pattern, like on a dice? Try to see little groups, like two and two.',
  'counting-on': [
    ['before|back', 'Say the numbers backwards, counting down. What number do you say just before?'],
    ['missing', 'Say the numbers along the track out loud. Which number did you skip?'],
    'Say the numbers out loud. Start at the number you know and keep counting.'],
  'number-pictures': [
    ['most|fewest', MOST_TIP],
    'Look for the pattern. Can you see groups of two or three inside it? Count them together.'],
  // Put Together & Take Apart
  'hiding': [
    ['NOT', 'Check each pair. Put the two numbers together. One pair makes a different number: that is the odd one out.'],
    ['Which two', 'Put the two numbers together, like counting on your fingers. Do they make the number you need?'],
    'How many altogether? How many can you see? Count up from the ones you can see.'],
  'more-or-less': [
    ['take away', 'Show the first number on your fingers. Fold down the ones taken away. Count what is left.'],
    ['How many more', 'Match them up, one from each row. Count the ones that have no partner.'],
    ['fewer .* than', 'Match them up, one from each row. Count the ones in the longer row that have no partner.'],
    ['in the bag', 'Keep the number in the bag in your head. Then count on, one for each one you can see.'],
    'Count each group, or match them up one to one. Which group has some left over?'],
  // Patterns & Sharing
  'patterns': [
    ['Which one is a pattern', 'A pattern repeats the same way again and again. Say each one out loud, like a song.'],
    ['missing', 'Find the part that repeats. Say it out loud from the start, and listen for the gap.'],
    'Say the pattern out loud, like a song. What keeps coming back again?'],
  'fair-share': [
    ['left over', 'Give one to each plate, then one each again. Stop when you can\'t give every plate one more. Count what is left.'],
    'Fair means everyone gets the same. Give one each, then one each again, until they are all gone.'],
  'equal-groups': [
    ['altogether', 'Count the first group, then keep counting on through the next group, and the next.'],
    ['How many groups', 'Point to each group as you count it. Count groups, not the things inside.'],
    ['NOT equal', 'Count every group in each row. In equal groups, every group has the same number.'],
    'Equal groups have the same number in each group. Count each group carefully.'],
  // Long, Short & Where
  'longer': 'Look at where they start: they might not start in the same place. Imagine sliding them so the ends line up, then see which one goes further.',
  'halfway': [
    ['Where is', 'Look at both ends of the stick. Is the ladybug nearer one end, or the same distance from both?'],
    'Find the middle. It is the same distance from both ends.'],
  'where': [
    ['in front of', 'The front of the line is next to the shop. Find the animal, then look at the one just nearer the shop.'],
    ['behind', 'The front of the line is next to the shop. Find the animal, then look at the one just after it, further from the shop.'],
    ['last', 'The front of the line is next to the shop. Who is at the other end?'],
    ['in the line', 'Start at the front of the line and count: first, second, third, fourth.'],
    'Put your finger on each one. Is it at the top, bottom, middle, left or right? Hold up the hand you write with.'],
  // Flat Shapes
  'name-shape': [
    ['How many sides', 'Trace around the shape with your finger. Count each straight side as you go.'],
    ['NOT', 'Shapes can be turned around and still be the same shape. Count the sides of each one, and check they are straight.'],
    'Count the sides and the corners. Are the sides straight or curved? A shape is still the same shape when it is turned.'],
  'shape-spotting': 'Trace the outline with your finger. Is it curved or straight? How many sides does it have?',
  'bigger-space': [
    ['How many squares', COUNT_TIP],
    'Which one covers more of the page? Imagine putting one on top of the other.'],
  // Solid Shapes
  'solids': [
    ['AND stack', 'To roll it needs a curved side. To stack it needs flat ends. Which one has both?'],
    ['roll', 'Things with a curved side can roll. Things with only flat faces slide or stack.'],
    'Think about the real thing. Is it round like a ball, flat-sided like a box, or round with flat ends?'],
  'build-it': [['How many', COUNT_TIP], 'Count the blocks in each one. More blocks means it takes up more space.'],
  'fill-it': 'Think about pouring water in. Look at how full each one is, and how big it is.',
  // Heavy, Light & Time
  'heavy-light': [
    ['both scales', 'On each scale, the side that goes down is heavier. Find the one that wins on its scale and is never lighter.'],
    ['scale', 'The side that goes down is heavier. The side that goes up is lighter.'],
    'Imagine holding it in your hands. Would it be easy to lift, or hard?'],
  'takes-longer': 'Imagine doing it. Is it over in a moment, or does it take a long time?',
  'days': [
    ['weekend', 'The weekend is the days when there is no school.'],
    ['after tomorrow|before yesterday', 'Say the days in order, starting from today. Count two days along.'],
    'Say the days of the week in order. You can count them on your fingers.'],
  'oclock': [
    ['1 hour', 'Look at the short hand. One hour later it moves on one number. One hour ago it was one number back.'],
    CLOCK_TIP],
  // Graphs & Guessing
  'picture-graphs': [
    ['How many more|How many fewer', 'Count both rows. Then count on from the smaller number to the bigger one.'],
    [' or ', 'Count the first row. Then keep counting on with the second row.'],
    ['most|fewest', MOST_TIP],
    'Find the right row. Point to each picture as you count.'],
  'lucky-dip': [
    ['NOT', 'Look carefully at every colour in the bag. Which one is not there at all?'],
    'Look at what is in the bag. Is there lots of that colour, a little, or none at all?'],

  // Stage 1 numbers
  'big-numbers': [
    ['tens', 'Count by tens out loud: ten, twenty, thirty. Listen for which number comes next.'],
    ['before|back', 'Count backwards out loud. What number do you say just before?'],
    'Say the numbers out loud. Look at the tens first, then the ones.'],
  'tens-ones': [
    ['highest', 'The first place is the hundreds, so put your biggest number there. Then the next biggest.'],
    ['closest', 'Find the hundreds on each side of the number. Which one is it nearer to?'],
    'Count the tens first: ten, twenty, thirty. Then count on the ones.'],
  'number-line': 'Find a number you know on the line. Count the jumps from there.',
  'skip-counting': [
    ['odd or even', 'Put them into pairs. If every one has a partner it is even. If one is left over it is odd.'],
    ['how many each time', 'Look at two numbers side by side. Count up from one to the next.'],
    'Find the jump: how much does it go up each time? Keep jumping by that much.'],
  // Quick number facts
  'doubles': [
    ['Double what', 'Try each answer: add it to itself. Which one makes the number?'],
    'Double means the same number two times. Add the number to itself. For a big number, double the tens, then double the ones.'],
  'friends-20': [
    ['100', 'Count on in tens from the number you have, until you reach 100. Count the jumps.'],
    ['−', 'Count back from 20 on your fingers, or think: what goes with this number to make 20?'],
    'Make 10 first, then add one more ten. Count on from the number you have to 20.'],
  'ten-more-less': 'Only the tens change. Ten more: the tens go up by one. Ten less: the tens go down by one. The ones stay the same.',
  'halving': [
    ['Half of what', 'Half is one of two equal parts. Double the half to find the whole.'],
    'Share it into two equal groups, one at a time. For a big number, halve the tens, then halve the ones.'],
  'add-nine': [
    ['the same as', 'Nine is one less than ten. Adding nine is like adding ten, then taking one away.'],
    'Nine is one less than ten. Add ten, then take one away.'],
  'near-doubles': 'The two numbers are next-door neighbours. Double the smaller one, then add one more.',
  'double-double': [
    ['start with', 'Go backwards: halve the number, then halve it again.'],
    'Double it once and remember that number. Then double that number again.'],
  'square-numbers': [
    ['perfect square', 'Can you make rows that are the same as the number of rows? Try 3 rows of 3, then 4 rows of 4.'],
    'Count one row. Then count that many rows. You can skip count by the row each time.'],
  'number-bonds': [
    ['___', 'Work out the sum first. Then compare it with the other number: bigger, smaller, or the same?'],
    ['20', 'Make 10 first, then add one more ten. Count on from the number you have to 20.'],
    'Use your fingers. Show the number you have, then count how many more fingers to reach the number you need.'],
  'add-subtract': [
    ['symbol', 'Think about what each sign does. Does it join groups, take some away, or show both sides are the same?'],
    ['fact family', 'A fact family uses the same three numbers. Check which one uses a different number.'],
    ['−', 'Start with the bigger number in your head and count back.'],
    'Start with the bigger number in your head and count on. Use your fingers to keep track.'],
  'tens-jumps': 'Only the tens change. Jump ten at a time, and the ones stay the same.',
  'equality': 'Equals means the same on both sides, like a balance. Work out one side first, then make the other side match.',
  'multiply-groups': [
    ['How many groups', 'Point to each group as you count it. Count groups, not the things inside.'],
    ['each group', 'Look inside one group and count. Every group has the same.'],
    'How many groups? How many in each group? Count by that number for each group.'],
  'share-divide': 'Share them out one at a time, like dealing cards, until they are all gone. Check every share is the same.',
  'double-half': [
    ['Double', 'Double means two lots of the same. Count the number, then count it again.'],
    ['Half', 'Half means two equal parts. Share it out between two people.'],
    'Count the equal parts. Is one of them coloured? Halves are two equal parts, quarters are four and eighths are eight.'],
  'data-s1': [
    ['sort', 'Look at what is the same about some of them: colour, shape or kind.'],
    ['question', 'Read the labels on the graph. What were people asked to choose between?'],
    ['How many more', 'Count both. Then count on from the smaller number to the bigger one.'],
    'Count the tally marks in fives: each bundle is five. Then count on the rest.'],
  'chance-s1': 'Think about real life, or look at how many of each there are. Will it happen for sure, maybe happen, or never happen?',
  // Stage 1 measuring and shapes
  'measure-units': 'Count the blocks from one end to the other. They must touch with no gaps.',
  'order-lengths': [
    ['How many blocks longer', 'Count the blocks in each one. Then count on from the shorter to the longer.'],
    'Line them up at the start. Look at where each one ends.'],
  'ruler': [
    ['centimetres or metres', 'Could you hold it in your hand? Small things use centimetres. Big things use metres.'],
    ['start at zero', 'Find the number where it starts and the number where it ends. Count the jumps between them.'],
    'Start at the zero on the ruler. See which number the end lines up with.'],
  'halves-quarters': [
    ['three quarters', 'Quarters are four equal parts. Three quarters means three of the four parts are coloured.'],
    'Count the parts. Are they all the same size? Halves are two equal parts, quarters are four.'],
  'eighths': 'Each fold in half makes twice as many pieces. Count the equal parts.',
  'find-the-way': 'Put your finger on the first picture. Move one square at a time: up, down, left or right.',
  'shape-sorter': [
    ['How many sides|How many corners|sides\\?', 'Trace around the shape with your finger. Count each side or corner as you go.'],
    'Count the sides and the corners. Are they all the same length?'],
  'shape-puzzles': 'Imagine sliding the pieces together, or cutting along the line. What shape do you see?',
  'turns': 'A three-quarter turn is three quarter turns. A quarter turn is like the long hand of a clock moving from 12 to 3. Clockwise goes the way clock hands go.',
  'slide-flip': 'A slide moves it without turning. A flip makes it face the other way, like in a mirror. A turn spins it around.',
  'tile-it': [['How many', COUNT_TIP], 'Count the tiles in each one. The tiles cover it with no gaps.'],
  'rows-columns': [
    ['How many rows', 'Rows go across, like seats in a cinema. Count down the side.'],
    'Count how many in one row. Then count how many rows.'],
  'solid-names': 'Look at the faces. Are they flat or curved? Would it roll or stack? Is there a point?',
  'solid-features': [
    ['How many', 'Touch each face or corner as you count, so you don\'t count one twice. Remember the ones at the back.'],
    'Look at each one. Is it flat, curved, or does it have a point?'],
  'cube-builder': 'Count the cubes one layer at a time. Don\'t forget the ones you can\'t see at the back.',
  'fill-pour': [
    ['best to fill', 'Think about how big the thing is. A big thing needs a big container to fill it quickly.'],
    ['How many cups', COUNT_TIP],
    'More cups means it holds more. Look at how many cups each one takes.'],
  'pack-box': [
    ['2 layers', 'Count the cubes in one layer first. Then add another layer the same.'],
    'Count how many fit in one row. Then count how many rows fill the box.'],
  'balance': [
    ['How many cubes', 'Look at the side with the cubes. Count them when the balance is level.'],
    'The side that goes down is heavier. If it is level, they weigh the same.'],
  'time-units': 'Think about how long it really takes. Seconds are very quick, minutes are a bit longer, hours and days are long.',
  'months': [
    ['summer', 'Summer is the hottest time of year. Which months are hot here?'],
    ['How many', 'Say the months in order and count them on your fingers.'],
    ['2 months', 'Say the months in order from the one you know. Count two months along.'],
    'Say the months of the year in order, like a song.'],
  'half-past': CLOCK_TIP,
  'quarter-past': 'Long hand on the 3 means quarter past. Long hand on the 6 means half past. Long hand on the 9 means quarter to.',

  // Reading and words
  'letters': [
    ['same letter', 'Look closely at the shape of the letter. Is it tall or short? Does it have a line, a curve or a dot?'],
    ['end with', 'Say the word slowly. Listen to the very last sound.'],
    'Say the word slowly. Listen to the very first sound.'],
  'rhyme': [
    ['NOT rhyme', 'Say each word out loud. Three end with the same sound. Which one sounds different at the end?'],
    'Say each word out loud. Rhyming words sound the same at the end. Listen to the ending.'],
  'picture-match': 'Read each word, pointing as you go from left to right. Then look at the pictures.',
  'big-little': [['pair', 'Say the name of the big letter, then the little letter. Are they the same name? Watch out for letters like b and d.'], 'Say the letter\'s name. Big and little letters can look different but have the same name.'],
  'build-word': 'Say the word slowly and stretch it out. What sound do you hear first? Then the middle? Then the end?',
  'story-time': 'Think back to the story. Listen to the question again. Some answers are in the story but answer a different question.',
  'story-order': 'What happened first? What happened at the end? Find the beginning first.',
  'fix-sentence': 'A sentence starts with a capital letter and ends with a full stop. The other words start with little letters, unless it is a name or I.',
  'noun-verb': 'A thing is something you can touch or see. A doing word is something you can do with your body.',
  'describe': [
    ['opposite', 'The opposite is as different as can be. Picture it, then think of the word for the other way round.'],
    'Think about what each one is like: its colour, size, shape, taste or speed.'],
  'story-time-s1': 'Think back to the story. What did the characters say and do? How did they feel?',
  'story-order-s1': [
    ['belong', 'Read every card. One is about something else, so leave it out. Then find the beginning.'],
    'Find the beginning first. Look for words like first, then, next and at the end.'],
  'build-word-s1': 'Say the word slowly. Some sounds are made with two letters together.',
  'fix-sentence-s1': 'Does it ask something? Is it said in an excited way? Think about how the sentence should end.',
  'detective-s1': 'Read the sentence out loud. Ask about each word: a thing, a doing word, a describing word, or a word standing in for a name?',
  'same-s1': 'Put each word into the sentence instead. Which one still means nearly the same?',
  'rhyme-s1': 'Say them out loud. Listen to the end sound, not the spelling.',
  'builder-s1': [
    ['two words make', 'Say the big word slowly. Can you hear two smaller words inside it?'],
    'Find the base word first. Then think about which ending fits.'],
  'badge-s1': 'Say the word slowly and listen to the sound. Think of another word with the same sound.',
  'beats-s1': 'Clap as you say the word. Count each clap.',
  'better-s1': [
    ['doesn.t belong', 'Think about what the story is about. Which sentence talks about something else?'],
    ['title', 'A good title tells us what the whole story is about.'],
    ['joining word', 'Try each word in the gap, then read the whole sentence out loud. Which one sounds right?'],
    'Which one gives us the most detail, like who, what, where or when?'],
};
