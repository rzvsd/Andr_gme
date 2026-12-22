# T-207 code review, round 2

Result: **fail** (0 blockers, 1 major, 4 minors). The five owned files are correct and tested. The major is the same as in
round 1. It needs edits in files that this WP does not own, so the orchestrator must act. Another builder round cannot fix it.

Read: the diff of the five owned files against a66a783, DDC 7.3 to 7.6 and 8.4, and the scenes that call the code.
Ran: `npx vitest run` (23 files, 328 tests pass) and a Node probe outside the repo. I did not run the build or the browser.
The verifier reports the build as passed (`report.md`, try 2).

## Findings

### 1. Major: committed alone, the change makes every fighter Pudd (open from round 1)
- Where: `src/config/progress.js:183`, `:198` and `:69` give creature ids. `src/scenes/versus/versusHeroLayer.js:27` and
  `src/scenes/LockerScene.js:14` know old ids only. Renders: `plain-1-home.png`, `plain-2-locker.png`,
  `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- What: my probe gives `getHeroDef(id).id === "pudd"` for bonkle, lug, fizz and taper, and `itemName("hero", id)` gives
  "PUDD" for all four. A player who wears Chonk, Ninja or Vector sees and plays Pudd, and so is each Daily Duel bot. No
  Locker tile shows ON. This works at HEAD, so it is a regression. T-208 and T-209 come in waves 6 and 7.
- Fix: the orchestrator applies the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` in the same
  commit, or widens `owns`. Then run `run.mjs` again without the plugin.

### 2. Minor: the bot pick by rank and the `met` list are not connected (open from round 1)
- Where: `src/scenes/TowerScene.js:96` and the `recordMatch` call at `:318`, `src/hero/roster.js:52`.
- What: nothing in `src/` calls `pickBotCreature`, and the scene does not pass `botHero`. So `met` stays empty in the game.
- Fix: the `TowerScene.js` edits of the handoff, or a line in a named task.

### 3. Minor: a failed backup write is ignored
- Where: `src/config/progress.js:219`.
- What: `save` returns false when storage is full. The next line still replaces the version 1 save. In my probe the backup
  write failed once, storage then worked again, and a second save made no backup. No progress is lost. The safety net is.
- Fix: if the backup write returns false, return before the main write, so the next save tries again. Add one test case.

### 4. Minor: `roadStep` does not take old hero ids
- Where: `src/config/progress.js:234`, seen at `src/scenes/LockerScene.js:120` and `:150`.
- What: `:225` says that old ids are accepted until T-209, but `roadStep({ kind: "hero", id: "vector" })` gives null. The
  Locker then has no star number for VECTOR. The handoff edit of `LockerScene.js` hides this. Fizz has no road step at all
  (first win), so its locked text is "UNLOCKS AT ? STARS" also after the handoff.
- Fix: compare with `itemKey` in `roadStep`. Hand off the text for Fizz to T-209.

### 5. Minor: no builder notes for try 2, and no line ranges for the shared file (open from round 1)
- Where: `harness/evidence/T-207/`.
- What: there is no `try-2-*` file from the builder. The changed line ranges of `progress.js` are not written, and no
  reason is given for the minors that stay open.
- Fix: add a short `try-2-builder-notes.md` with the ranges and the deferred items.

## Round 1 findings
| Round 1 | Now |
|---|---|
| 1. Every fighter is Pudd (major) | open, finding 1 |
| 2. Bot pick and `met` not connected | open, finding 2 |
| 3. Price of a hero that is not on the road; Dottle named PUDD | Dottle is fixed (`SHOWN_ROAD`); Fizz is open, finding 4 |
| 4. Any key in `heroWins` counts for Glint | fixed, with a test |
| 5. Line ranges not in the evidence | open, finding 5 |

## Checked, no finding
- Owned files only. The other changed source and test files belong to T-69 and T-202.
- The new `applyUnlocks` on a version 1 load is safe: it only adds items, and a second load gives the same save.
- The road bar stays between 0 and 1 when Dottle is skipped (checked at 39, 64, 65, 79, 80, 95 and 96 stars; a test
  covers 0 to 240).
- Ids map on every load. The backup is written once, before the first version 2 write, when storage works.
- `DAILY_HEROES` keeps its order, so past Daily Duels keep their bot index.
- New parameters have defaults. The repo has no linter. New cases are in the two owned test files and test behaviour.
- Older than this WP: junk inside `goals` can still throw in `recordMatch`.
