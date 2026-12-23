# Let's Learn!: guidance for changes

Learning games for ages 4 to 7 (NSW Early Stage 1 and Stage 1). The site is static on GitHub Pages (`main`, root). Progress syncs through a Cloudflare Worker with a D1 database (`server/`). `README.md` covers how it works, the files and adding a game.

- **Ask first.** Anything that changes how the site looks or works is shown to Jason as a plain before-and-after, and waits for a yes. Tests, notes and fixes nobody sees can go ahead.
- Australian spelling. Plain words, no Oxford comma.
- This repository and its website are public: no student information, passwords or private details.
- **Very young children use this.** Big touch targets, few words, spoken instructions, no dead ends and nothing that can be lost by a wrong tap.
- `js/rules.js` runs on the site and the server. Change it, and both must go out: deploy the server first, then the site.
- The server keeps the least it can: a first name or nickname, an age, a scrambled passcode and progress. Don't add fields.
- After changing `js/` or `css/`, run `sh bump-version.sh`.
- **The server goes live only when Jason runs `npm run deploy` in `server/`.** Say so clearly whenever a change needs it.

## Before publishing

- `node --test tests/*.test.js` makes 300 questions per game and level and checks each has one right answer.
- `cd server && npm test` runs the server against a real SQLite database.
