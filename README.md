# Let's Learn! 🌈

A little learning website for the girls (ages 4 and 6). Plain HTML, CSS and JavaScript —
no build step, no installs. Hosted on GitHub Pages at https://jasefreters.github.io/learn/

## What's in it

- **Home page** (`index.html`) — pick a level, then an activity.
  - 🐣 **Little** (age 4): counting to 5, matching letters, one colour *or* one shape.
  - 🦊 **Big** (age 6): counting to 10 and adding, first-letter sounds, colour *and* shape together.
- **Activities**: `counting.html`, `letters.html`, `shapes.html`.
- Every question is read aloud (tap 🔊 to hear it again), so no reading is needed.
- Wrong answers just wiggle — no penalties. Every 5 stars there's confetti.

## Stars, trophies and the Star Shop

- **Players:** pick Little or Big on the home page. Each has their own name, avatar, stars and trophies,
  saved in that browser (so progress stays on the device they play on).
- **Stars:** each round is 5 questions. Get 3 (Little) or 4 (Big) right first time and one of the
  activity's 3 stars fills in, and a star goes in the wallet.
- **Trophies:** fill all 3 stars in an activity to win a trophy. Each trophy unlocks one new animal or
  background on **My Avatar** (`me.html`). The activity's stars then start again.
- **Star Shop** (`shop.html`): spend wallet stars on hats for your avatar and stickers for your sticker book.
- To change rewards or prices, edit `AVATARS`, `BACKGROUNDS` and `SHOP` at the top of `js/game.js`.

## Try it on your computer

Double-click `index.html` to open it in a browser.

## Adding a new activity

1. Copy `counting.html` to a new file, e.g. `animals.html`.
2. Change the `Learn.start({ ... })` part. `makeQuestion(level)` gets `'little'` or `'big'` and returns
   a question — see the comment at the top of `js/game.js` for the exact shape.
3. Add a card for it on `index.html`.

## Publishing

GitHub Pages is set to deploy from the `main` branch, root folder. Anything pushed to `main`
goes live in a minute or two.
