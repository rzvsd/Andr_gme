# T-207 code review, round 5

Result: **fail** (0 blockers, 1 major, 3 minors). The five owned files are correct and tested. I found no defect inside
them. The one major is the same as in rounds 1 to 4. Its fix is in files that this WP does not own, so a builder round
cannot close it. Round 5 is the cap: the orchestrator must act.

Read: the diff of the five owned files against a66a783, `src/hero/roster.js`, DDC 7.1 to 7.7 and 8.1 to 8.4, the entries
T-208 to T-210, and the scenes that call the code.
Ran: `npx vitest run` (23 files, 380 tests pass), `npx vite build` into a folder outside the repo (pass), and a Node probe
outside the repo. I did not run the browser. The renders named below are from try 1.

## Findings

### 1. Major: committed alone, the change draws and names every equipped hero as Pudd (open from round 1)
- Where: `src/config/progress.js` gives creature ids (`createProgress`, `normalizeProgress`, `DAILY_HEROES`).
  `getHeroDef` in `src/scenes/versus/versusHeroLayer.js` and `HEROES` in `src/scenes/LockerScene.js` know only the old ids.
  `src/scenes/` and `src/ui/` have no change against HEAD. Renders: `plain-1-home.png`, `plain-2-locker.png`,
  `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- What: in my probe `getHeroDef(id).id` is `pudd` and `itemName("hero", id)` is "PUDD" for bonkle, lug, fizz and taper.
  - A player who wears Chonk, Ninja or Vector sees and plays Pudd.
  - The Daily Duel bot is always Pudd.
  - The Locker compares "bonkle" with "pudd", so no hero tile shows ON. The free heroes can show NEW.
  - At 35 stars the next road step is Taper, and its name reads "PUDD".
  - All of this works at HEAD, so it is a regression in the running game.
- Plan: T-208 replaces `getHeroDef` (wave 6) and T-209 replaces the Locker list (wave 7). No task entry, decision or
  `BUGS.md` row says that the game is wrong until then.
- Fix: the orchestrator applies the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` in the same
  commit, or widens `owns` for these lines. I ran the transform: each edit still matches the present files. Then run
  `run.mjs` with `PLAIN=1`. If the gap is accepted until T-208 and T-209, write that decision in the T-207 entry and add a
  row to `project overview/BUGS.md`.

### 2. Minor: the bot pick by rank and the `met` list are not connected to the match (open from round 1)
- Where: `src/scenes/TowerScene.js:96` and its `recordMatch` call, against `pickBotCreature` in `src/hero/roster.js` and
  `result.botHero` in `recordMatch`.
- What: nothing in `src/` calls `pickBotCreature`, and the scene does not pass `botHero`. So `met` stays empty in the game.
  The entries T-208 to T-210 do not own `TowerScene.js`.
- Fix: the `TowerScene.js` edits of the handoff, or a handoff line in a named task that owns `TowerScene.js`.

### 3. Minor: locked Fizz has no unlock text
- Where: `src/scenes/LockerScene.js`, the two uses of `roadStep`.
- What: Fizz comes with the first win, so `roadStep` gives null. The tile shows a lock with no number, and the preview says
  "UNLOCKS AT ? STARS". The data is right; the Locker text does not know the earn rule.
- Fix: a handoff line for T-209: write the locked text from `earn`, for example "WIN ONE DUEL".

### 4. Minor: no builder notes after try 1, and no line ranges for the shared file (open from round 1)
- Where: `harness/evidence/T-207/` (only `try-1-builder-notes.md` is there).
- What: the Phase C-1 rule asks for the changed line ranges of `progress.js`. They are not written. The changes after try 1
  and the reasons for the open minors are not written either.
- Fix: one short notes file with the ranges (from `git diff -U0`) and the deferred items.

## Round 4 findings
| Round 4 | Now |
|---|---|
| 1. Every equipped hero is Pudd (major) | open, finding 1 |
| 2. Bot pick and `met` not connected | open, finding 2 |
| 3a. No unlock text for Fizz | open, finding 3 |
| 3b. A creature without a def could be equipped | fixed: `isUnlocked` needs `ready`, with a test |
| 4. No notes, no line ranges | open, finding 4 |

## Checked, no finding
- Owned files only. The other changed source and test files belong to T-69 and T-202.
- 3000 random matches with frozen input: `recordMatch` did not change its input, each state loaded back the same,
  `unlocked` had no duplicates, and the sum of `heroWins` was equal to `wins`. Only the four starters could be equipped.
- Old ids are mapped on every load, for the progress save and for the two saved picks.
- The backup is written before the first version 2 write, and only once. When the backup write fails, the version 1 save
  stays. While it fails, new progress is not kept. The code states this cost, and I accept it.
- `ROAD` has the creatures at 40 and 80 stars and keeps each other item. The road bar skips a creature without a def.
- The earn rules follow DDC 7.5. `rounds` and `rank` have no creature yet, so no rule is needed.
- `DAILY_HEROES` keeps its order. A test pins 40 days to the index of the version 1 code.
- New parameters have defaults. The repo has no linter. New cases are in the two owned test files and test behaviour.
- Older than this WP: junk inside `goals` can still throw in `recordMatch`.
