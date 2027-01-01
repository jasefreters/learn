# Let's Learn! 🌈

A learning website for kids aged 4–7, based on the NSW syllabus (Early Stage 1 and Stage 1).
Live at https://jasefreters.github.io/learn/

## How it works

- **Players** sign up with a name, their age and a 4–8 digit passcode, then sign in on any device.
  Progress is saved online, so it follows them between devices.
  - Ages **4–5** get the **Early Stage 1** (Kindy) games; 4-year-olds get gentler versions.
  - Ages **6–7** get the **Stage 1** (Year 1 & 2) games.
- **Games** are grouped like the syllabus focus areas, with kid-friendly names
  (e.g. *Representing whole numbers* → **How Many?**). Hover a game card to see the syllabus outcome.
- **Stars:** each round is 5 questions. Enough right first time fills one of the game's 3 stars.
  Filling all 3 wins a **trophy**, which unlocks a special reward (rainbow wings, unicorn, backgrounds…).
  After that the game is practice only, so stars can't be farmed, until a grown-up resets it.
- **My Avatar** (`me.html`): skin, height, hair and eyes are free to change.
- **Star Shop** (`shop.html`): stars buy clothes, hats, glasses, wings, pets and things for the pet.
- **Grown-ups** (`admin.html`, linked at the bottom of the home page): see each student's progress,
  reset one game or all games so they can redo them, set a new passcode, or change their age.

## Files

| File | What it is |
|---|---|
| `index.html` | Sign in / home page |
| `area.html?id=…` | The games in one group |
| `play.html?skill=…` | Plays one game |
| `me.html`, `shop.html` | Avatar and Star Shop |
| `admin.html` | Grown-ups page |
| `js/rules.js` | Stars, trophies, shop items and prices. **Shared with the server.** |
| `js/skills.js` | Early Stage 1 games and the groups |
| `js/skills-s1.js` | Stage 1 games |
| `js/stories.js`, `js/words.js` | English games: stories and sentences, then rhymes, word types and spelling |
| `js/draw.js`, `js/avatar.js` | Pictures for questions, and the avatar |
| `js/game.js` | Sign-in, syncing and the game loop |
| `js/config.js` | Address of the sync server |
| `server/` | The Cloudflare Worker (sync server) and database tables |

## The sync server (Cloudflare)

The server is a Cloudflare Worker called `learn-api` with a D1 database called `learn`,
at https://learn-api.freters.workers.dev. Every change (earn a star, buy a hat) is sent as a small
"op" with an id. The server applies each op once, in order, with a version check, so two devices
playing at the same time never overwrite each other. If a device is offline, its changes wait and
are sent when it reconnects.

After changing `js/rules.js` or anything in `server/`, redeploy (needs Node). This runs the server's tests first and
stops if one fails:

```
cd server
npm run deploy
```

To change the admin password:

```
cd server
npx wrangler secret put ADMIN_PASSWORD
```

## Adding a game

1. Write a `make(level)` function in `js/skills.js` (Early Stage 1) or `js/skills-s1.js` (Stage 1)
   that returns one question (see the comment at the top of `js/game.js`).
2. Add it to the skills list and to a group's `skills` (ES1) or `s1` list.
3. Add its id to `ES1_SKILLS` or `S1_SKILLS` in `js/rules.js`, then redeploy the server.
4. Add a help tip for it in `js/hints.js`: a way to think about the question, never the answer.
   The tests check that no tip names a right answer.

## How tricky (the meter)

Every game shows a small meter beside the stars: 🌱 Easy, 🌿 Just right and 🌳 Tricky. Three right first time in a row moves up a step. Two in a row that needed another go, or 💡 taking an answer away, move down a step. Moving up sparkles and says "getting trickier"; moving down is quiet and says "Let's warm up". Stars can be won at any step.

On Tricky it is easy to see: the meter turns orange and says "Tricky!", the question card glows orange with a "🌳 Tricky!" ribbon, a Tricky question right first time leaves an orange 🌳 stone on the path, and the end of the round says how many were Tricky ones.

- Every game has all three steps. Age 4 starts on Easy, everyone else on Just right.
- The younger games have `levels: ['little', 'big', 'tricky']` in their skills list: their own easier, harder and trickiest questions.
- The Stage 1 games are made easier by taking one wrong answer away before the question starts (never leaving fewer than 2), and a longer quick look. Their Tricky step (level `tricky`) gives four answers to choose from where it can, and harder numbers or pictures (in `js/skills-s1.js`, `T` is true while a Tricky question is made).
- Each device remembers each child's step in each game (localStorage `learn-steps`). Nothing new goes to the server.
- `play.html` sets each game's steps; `js/game.js` does the rest (see its top comment).

## Help (💡)

Every game has a 💡 button. The first tap reads out a tip from `js/hints.js`. The second tap takes one
wrong answer away, but only while 3 or more are left, so there are always at least 2 to choose from.
An answer found after that counts as helped: it doesn't count as right first time, and it goes into
"Practise my tricky ones".

## Read aloud (reading rate)

`read.html?skill=read-1` … `read-7`: the child reads a text out loud and the device listens.
Texts are in `js/readings.js` (levels 1–3 for ages 4–5, 4–7 for ages 6–7; level 7 adds a question).
Listening uses OpenAI's Whisper tiny (English, word timings) running **in the browser** through
Transformers.js (`js/listen.js`); the ~40 MB model downloads once and audio never leaves the device.
Each reading saves words right, time and words-correct-per-minute; the grown-ups page charts it.
A round is 3 readings; read 2 well (70% of words for age 4, 80% otherwise) to fill a star.

## Check-up, lessons, Double Stars and brave hearts

- **Check-up** (`check.html`, `js/checkup.js`): two questions for each big idea of her stage (`Rules.IDEAS`), one easier and one harder, scored 0, 1 or 2. It gives a learning age: Early Stage 1 runs from 4 to 6 and Stage 1 from 6 to 8, in half years. The brain map shows each idea as known, to learn or learnt. Once every idea to learn has been practised, it offers the full Check-up again.
- **New Knowledge lessons** (`lesson.html`, `js/lessons.js`): a short spoken, animated lesson for each big idea, taught by her pet (or Ollie the Owl). Watching one again gives a bonus star, once.
- **Double Stars**: one game a day gives two stars for one round. It picks ideas to learn first, then games never tried, then games ended on "So close", and goes through them all before repeating.
- **Brave hearts**: a "So close" on a game she's learning fills a heart. Three hearts in a day give a bonus star.
- The grown-ups page shows all of this and can start the check-ups again.

## Stickers, quest, pet, at home, together and writing

The dock beside the map (under it on phones and upright iPads) holds most of these:

- **Stickers** (`stickers.html`): for trying hard things, not for getting them right: brave tries, Tricky ones and fixing a mistake. A few a day. 60 to find, then shiny repeats.
- **Quest** (on the map): three steps a day (something to learn, a game to try, a game she loves). All three open a mystery prize of 2 stars and a sticker.
- **My pet** (`pet.html`): feed, play, sleep, wash or a treat (1 star). Looking after it when it needs it, and winning stars while wearing it, help it grow through 5 levels. Nothing bad ever happens to a pet that isn't looked after.
- **At home** (`real.html`): three things to do away from the screen each day. A grown-up holds the tick; each gives a star and a sticker.
- **Together** (`team.html`): two players on one device take turns, each at their own level, with a team score. A team win gives each a sticker.
- **Writing House** (`trace.html`, a building on the map): handwriting lessons made for a finger, letter by letter in families (round letters, tall sticks, bridges, cups, zig-zags, numbers, capitals). Each lesson has four steps: 👀 watch her pet show the strokes, ✏️ trace (start at the green dot and follow the arrows, stroke by stroke), 🌫️ fade (only the dots and arrows), and 🌟 write it three times on her own on sky, grass and ground writing lines. Every step gets an accuracy score and stars; writing on her own is marked for shape (the right movements in the right order), size, sitting on the lines and making them all the same, with a tip for the weakest one. How each letter is formed, and the marking, is in `js/strokes.js` (tested in `tests/strokes.test.js`). Stars for each letter are kept on the device.
- In games, her pet cheers after a mistake and dances when she fixes it, and a game she's learning starts with 2 easy warm-up questions.
- A finished island gets a decoration on the map, picked on the island page.
- The grown-ups page has **This week**: days played, rounds, stars, games, what she avoided, and a summary to copy or email.

## The AI voice

Turned on for each device on the grown-ups page (`js/voice.js`). Until a line is ready, or if anything goes wrong, the device's own voice talks, so there is always a voice.

- **Computers** make it themselves: Kokoro, an open-source voice (`js/voice-worker.js`, a 90 MB download). It loads again on every page, so until it's ready, or when a line takes more than about a second, that line comes from the server's voice instead (below), so the device's own robot voice is rarely heard.
- **iPads, phones and slower devices** can't run that model (it runs out of memory, and on iPads it can make Safari reload the page). They ask the server (`POST /api/voice`), which makes the line with Cloudflare's Deepgram Aura voice (it keeps nothing) and keeps it in Cloudflare's cache, so each line is only made once. Only signed-in players can use it, up to 20,000 characters each a day. Cloudflare gives about 7,000 characters a day free; after that it costs US$0.015 for each 1,000 characters on the Workers Paid plan (on the free plan it stops for the day and the device voice talks).
- Every line is also kept on the device (Cache Storage, about the newest 2,500), so it plays at once next time, even offline.

## The writing font

- **Writing font**: the school Foundation font (outline letters with numbered arrows) can't go on the website, because its licence doesn't allow sharing the file. On each device, a grown-up chooses the font file under "Writing font on this device" on the grown-ups page. It is kept in that browser only (`Fun.saveWritingFont` in `js/fun.js`). Without it, the Writing page uses a plain font. To put it on the website instead, School Fonts would need to give a web licence.

## Tests

`node --test tests/*.test.js` checks that every game makes questions that can be answered (Node 22 and Playwright with
Chromium). `cd server && npm test` checks the sync server.

## After changing js/ or css/

Run `sh bump-version.sh` so browsers fetch the new files instead of old cached copies. It also updates `sw.js` with the new version and the list of files to keep on each device, so run it after adding a page or a picture too.

## Offline and the home screen

`sw.js` keeps a copy of the whole site (about 4 MB) on each device after its first visit online. Pages come from the internet when it answers within 4 seconds, otherwise from the saved copy; code, styles and pictures come from the saved copy. Progress made offline waits on the device and is sent when the internet is back. Signing in, the AI voice and the server still need the internet (the device voice talks instead). `manifest.webmanifest` and the Apple settings in each page let it open full screen from the home screen; the grown-ups page says how to add it. Safari can clear a website's saved copy after a few weeks without a visit, but not one added to the home screen.
