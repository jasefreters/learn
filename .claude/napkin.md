# Napkin runbook

Rules that keep coming up here. Reprioritise on every read, keep at most 10 per category, and drop what no longer matters.

## Domain behaviour guardrails
1. **[2026-12-23] The site and server share `js/rules.js`**
   Do instead: deploy the server first, then the site.
2. **[2026-12-23] Old sign-ins must keep working**
   Do instead: read the old form as well as the new one. Children can't reset their own passcode.

## Execution & validation
1. **[2026-12-23] D1 is SQLite**
   Do instead: test server changes with `cd server && npm test`; count tries in one SQL step, not a read then a write.
2. **[2026-12-23] Browsers hold on to old files**
   Do instead: run `sh bump-version.sh` after changing `js/` or `css/`.
