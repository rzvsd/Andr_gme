# T-207 code review, round 4

Result: **fail** (0 blockers, 1 major, 3 minors). The five owned files are correct and tested. The one major is the same as in
rounds 1 to 3. Its fix is in files that this WP does not own, so a builder round cannot close it. The orchestrator must act.

Read: the diff of the five owned files against a66a783, DDC 7.1 to 7.6 and 8.4, and the scenes that call the code.
Ran: `npx vitest run` (23 files, 365 tests pass) and two Node probes outside the repo. I did not run the build or the browser.
The verifier reports the build as passed (`report.md`, try 4).

## Findings

### 1. Major: committed alone, the change draws every equipped hero as Pudd (open from round 1)
- Where: `src/config/progress.js:140`, `:198` and `:69` give creature ids. `src/scenes/versus/versusHeroLayer.js:27` and
  `src/scenes/LockerScene.js:14` know only the old ids. `src/scenes/` and `src/ui/` have no change against HEAD.
  Renders (made in try 1): `plain-1-home.png`, `plain-2-locker.png`, `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- What: in my probe `getHeroDef(id).id` is `pudd` and `itemName("hero", id)` is "PUDD" for bonkle, lug, fizz and taper. The
  Daily Duel bot is Pudd on every day of December. The Locker compares `p.equipped.hero` ("bonkle") with "pudd", so no tile
  shows ON. A player who wears Chonk, Ninja or Vector sees and plays Pudd. All of this works at HEAD, so it is a regression
  in the running game (rubric R1). T-208 and T-209 are the planned owners, in waves 6 and 7.
- Fix: the orchestrator applies the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` in the same
  commit, or widens `owns` for these lines. The edits still match the present files (I ran the transform). Then run
  `run.mjs` with `PLAIN=1`. If the gap is accepted until wave 7, write that decision in the T-207 entry and add an entry to
  `project overview/BUGS.md`. Neither exists now.

### 2. Minor: the bot pick by rank and the `met` list are not connected (open from round 1)
- Where: `src/scenes/TowerScene.js:96` and the `recordMatch` call at `:318`, against `src/hero/roster.js:52` and
  `src/config/progress.js:322`.
- What: nothing in `src/` calls `pickBotCreature`, and the scene does not pass `botHero`. So `met` stays empty in the game.
- Fix: the `TowerScene.js` edits of the handoff, or a handoff line in a named task that owns `TowerScene.js`.

### 3. Minor: T-209 needs two facts that its task entry does not give (open from round 3)
- Where: `src/config/progress.js:236` (`roadStep`), `src/hero/roster.js:44` (`kindled`), `src/scenes/LockerScene.js:121`.
- What: (a) Fizz comes with the first win, so `roadStep` gives null and the Locker says "UNLOCKS AT ? STARS".
  (b) `kindled` also accepts creatures that have no def. In my probe Dottle, Poff and Glint could be equipped and win
  matches. The present Locker cannot do this, but T-209 lists `ROSTER` before T-210 adds the four defs.
- Fix: a handoff line for T-209: write the locked text from `earn`, and show only entries with `ready: true`.

### 4. Minor: no builder notes after try 1, and no line ranges for the shared file (open from round 1)
- Where: `harness/evidence/T-207/` (only `try-1-builder-notes.md` is there).
- What: the Phase C-1 rule asks for the changed line ranges of `progress.js`. They are not written. No reason is given for
  the minors that stay open.
- Fix: one short notes file with the ranges (from `git diff -U0`) and the deferred items.

## Round 3 findings
| Round 3 | Now |
|---|---|
| 1. Every equipped hero is Pudd (major) | open, finding 1 |
| 2. Bot pick and `met` not connected | open, finding 2 |
| 3. Two facts for T-209 | open, finding 3 |
| 4. No notes, no line ranges | open, finding 4 |
| Behaviour minor: no save while the backup fails | accepted, and the cost is now written at `progress.js:219` |

## Checked, no finding
- Owned files only. The other changed source and test files belong to T-69 and T-202.
- 3000 random matches with random equips: `recordMatch` never changed its input, each saved state loaded back the same, and
  `unlocked` had no duplicates.
- Ids map on every load. The backup is written before the first version 2 write, and only once.
- `normalizeProgress` gives a version 1 save what it has earned, and removes nothing that it owns.
- The old sheets and the old VERSUS code take creature ids, because each lookup goes through `getPlayerCharacterByKey`.
- `DAILY_HEROES` keeps its order. A test pins 40 past days to the index of the version 1 code.
- New parameters have defaults. The repo has no linter. New cases are in the two owned test files and test behaviour.
- Older than this WP: junk inside `goals` can still throw in `recordMatch`.
