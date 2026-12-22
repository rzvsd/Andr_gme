# T-207 code review, round 1

Result: **fail** (0 blockers, 1 major, 4 minors). The code inside the owned files has no major bug. The major is about what the
game does when this change is committed alone.

Read: the diff of the five owned files against a66a783, DDC 7.4 to 7.7, 8.2 to 8.4, and the scenes that call the code.
Ran: `npx vitest run` (23 files, 310 tests pass) and two small scripts outside the repo. I looked at
`sheet-plain-vs-handoff.png`. I did not run the browser.

## Findings

### 1. Major: committed alone, the change makes every fighter Pudd
- Where: `src/config/progress.js:198` and `:69` (saves and the Daily Duel now give creature ids), against
  `src/scenes/versus/versusHeroLayer.js:27` and `src/scenes/LockerScene.js:14` (they know old ids only). Renders:
  `plain-1-home.png`, `plain-2-locker.png`, `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- What: `getHeroDef("bonkle" | "lug" | "fizz" | "taper")` returns `pudd` (I ran it). A player who wears Chonk, Ninja or
  Vector sees and plays Pudd. Every Daily Duel bot is Pudd. The Locker shows no item as ON, and the free heroes stay NEW.
  The next hero on the road is named PUDD. This works today, so it is a regression. T-208 (wave 6) and T-209 (wave 7) are
  the planned owners, so the branch stays broken for some waves and other browser checks run on it.
- Fix: the orchestrator applies the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` in the same
  commit, or lets this WP own those lines. Run `run.mjs` without the plugin after it. No fix exists inside the owned files.

### 2. Minor: the bot pick and the `met` list are not connected, and no later task names them
- Where: `src/hero/roster.js:52`, `src/config/progress.js:312`, `src/scenes/TowerScene.js:96` and `:318`.
- What: the scene still calls `pickRandomPlayerCharacterKey` and does not pass `botHero`. So rank does not change the bot
  pick and `met` stays empty in the game. The later tasks that own `TowerScene.js` do not list this work.
- Fix: apply the three `TowerScene.js` edits of the handoff with finding 1, or add them to a named task.

### 3. Minor: a locked hero that is not on the road has no price, and Dottle is shown as PUDD
- Where: `src/config/progress.js:230` (`roadStep`), `:36` (Dottle step), `src/scenes/LockerScene.js:121`, `:152`,
  `src/ui/itemNames.js:9`.
- What: `roadStep` gives null for Fizz (first win). Before the first win, the Locker says "UNLOCKS AT ? STARS", with the
  handoff too. From 65 to 79 stars the road says "NEXT: HERO PUDD", and at 80 nothing is given, because Dottle has no def
  until T-210. The builder note says only that Dottle is never shown as new.
- Fix: hand off to T-208 (name from `ROSTER`) and T-209 (text from the earn rule). Do not release before T-210.

### 4. Minor: any key in `heroWins` counts for Glint
- Where: `src/hero/roster.js:38`.
- What: `heroWins: { a: 1, b: 1, c: 1 }` kindles Glint. A damaged save gives a creature that was not earned.
- Fix: count only ids that are in `ROSTER`, for example `ROSTER.filter((c) => s.heroWins[c.id] > 0).length >= n`.

### 5. Minor: the changed line ranges of the shared file are not in the evidence
- Where: `try-1-builder-notes.md`.
- What: the Phase C-1 rule asks for the changed line ranges of each shared file. `progress.js` has none.
- Fix: add the ranges to the notes.

## Checked, no finding
- Owned files only: the T-207 edits are in its five files. The other changed files belong to other WPs.
- Migration: ids map on every load, a second load gives the same save, a v2 save with old ids loads clean.
- Backup: written before the first v2 write, and only once. Not written for a new player.
- The road keeps all items. Owned items stay owned. The road heroes are at 40 and 80.
- `DAILY_HEROES` keeps its order, so past Daily Duels keep their bot index.
- Counters follow DDC 8.4. `bestRank` is an index from 0 to 5; T-212 must read it that way.
- New parameters have defaults (`random`, `roster`). The repo has no linter.
- New cases are in the two owned test files and test behaviour. No new test file.
- Older than this WP: a save with `goals.ids: null` or an unknown goal id still throws in `recordMatch`.
