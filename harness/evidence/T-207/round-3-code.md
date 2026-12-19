# T-207 code review, round 3

Result: **fail** (0 blockers, 1 major, 3 minors). The five owned files are correct and tested, and the two code minors of
round 2 are fixed. The one major is the same as in rounds 1 and 2. Its fix is in files that this WP does not own. Another
builder round cannot close it: the orchestrator must act.

Read: the diff of the five owned files against a66a783, DDC 7.4 to 7.6 and 8.4, and the scenes that call the code.
Ran: `npx vitest run` (23 files, 363 tests pass) and a Node probe outside the repo. Looked at `sheet-plain-vs-handoff.png`
(made in try 1). I did not run the build or the browser. The verifier reports the build as passed (`report.md`, try 3).

## Findings

### 1. Major: committed alone, the change draws every equipped hero as Pudd (open from round 1)
- Where: `src/config/progress.js:183`, `:198` and `:69` give creature ids. `src/scenes/versus/versusHeroLayer.js:27` and
  `src/scenes/LockerScene.js:14` know only the old ids. No file in `src/scenes/` or `src/ui/` has changed. Renders:
  `plain-1-home.png`, `plain-2-locker.png`, `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- What: my probe gives `getHeroDef(id).id === "pudd"` for bonkle, lug, fizz and taper. A player who wears Chonk, Ninja or
  Vector sees and plays Pudd. Each Daily Duel bot is Pudd. (The bot of a normal match is right: the old pick still gives
  old ids.) No Locker tile shows ON, and the free heroes show NEW. The road says "NEXT: HERO PUDD" for Taper. All of this
  works at HEAD, so it is a regression. The planned owners, T-208 and T-209, come in waves 6 and 7.
- Fix: the orchestrator applies the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` in the same
  commit, or widens `owns` for these lines. Then run `run.mjs` again with `PLAIN=1`. If the orchestrator accepts the broken
  state until wave 7, it must write that decision in the task entry.

### 2. Minor: the bot pick by rank and the `met` list are not connected (open from round 1)
- Where: `src/scenes/TowerScene.js:96` and the `recordMatch` call after it, `src/hero/roster.js:52`.
- What: nothing in `src/` calls `pickBotCreature`, and the scene does not pass `botHero`. So `met` stays empty in the game.
  The task entries that own `TowerScene.js` do not name this work.
- Fix: the `TowerScene.js` edits of the handoff with finding 1, or a line in a named task.

### 3. Minor: T-209 needs two facts that no task entry gives
- Where: `src/hero/roster.js:43` (`kindled`), `src/config/progress.js:235` (`roadStep`), `src/scenes/LockerScene.js:121`.
- What: (a) Fizz comes with the first win, so `roadStep` gives null and the Locker says "UNLOCKS AT ? STARS".
  (b) `kindled` and `isUnlocked` also accept creatures that have no def. At 82 stars, `equip(state, "hero", "dottle")` works
  in my probe. The present Locker cannot do this, but T-209 lists `ROSTER` before T-210 adds the four defs.
- Fix: a handoff line for T-209: write the locked text from `earn`, and show only entries with `ready: true`.

### 4. Minor: no builder notes for tries 2 and 3, and no line ranges for the shared file (open from round 1)
- Where: `harness/evidence/T-207/` (only `try-1-builder-notes.md` is there).
- What: the changed line ranges of `progress.js` are not written. No reason is given for the minors that stay open.
- Fix: one short `try-3-builder-notes.md` with the ranges and the deferred items.

## Round 2 findings
| Round 2 | Now |
|---|---|
| 1. Every fighter is Pudd (major) | open, finding 1 |
| 2. Bot pick and `met` not connected | open, finding 2 |
| 3. A failed backup write is ignored | fixed: `progress.js:221` returns before the main write; a test covers the retry |
| 4. `roadStep` does not take old ids | fixed: `progress.js:236`, with a test. The text for Fizz is in finding 3 |
| 5. No notes, no line ranges | open, finding 4 |

## Checked, no finding
- Owned files only. The other changed source and test files belong to T-69 and T-202.
- The failed backup rule has a cost: while the backup cannot be written, no progress is saved. The old save stays whole,
  and the next save tries again. I accept this.
- Ids map on every load, a second load gives the same save, and a v2 save with old ids loads clean.
- The old VERSUS code and the sprite sheets take creature ids, because each lookup goes through `getPlayerCharacterByKey`.
- `DAILY_HEROES` keeps its order. Counters follow DDC 8.4.
- `roster.js` does not pull three.js into `progress.js`.
- New parameters have defaults. The repo has no linter. New cases are in the two owned test files and test behaviour.
- Older than this WP: junk inside `goals` can still throw in `recordMatch`.
