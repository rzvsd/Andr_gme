# T-207 round 2, behaviour review (2026-12-19)

Result: **fail**. 0 blockers, 1 major, 4 minors. Behaviour score: **3.8 / 5** (pass is 4.5).
The save, the rules and the five owned files are sound. The major is the same as in round 1: the handoff edits are still
not in the checkout, so every chosen hero becomes PUDD. The builder cannot fix this inside `owns`. The orchestrator must act.

## What I checked
| Check | Result |
|---|---|
| Full `npx vitest run`, run by me | 23 files, 328 tests pass; the two owned files: 60 pass |
| `npm run build` | not run by me, so as not to write `dist/`; the verifier reports exit 0 (`report.md`, try 2) |
| Browser at 844x390, port 5189, code as it is (`PLAIN=1`), v1 save with Chonk | 0 page errors; the save is right, the picture is wrong (finding 1) |
| The same browser run with the handoff edits in memory | 0 page errors; heroes, ON mark, bot and `met` are right |
| My own Node probe: failed writes, failed reads, no storage, old ids, road, counters | no crash, except that a failed backup is ignored (finding 2) |
| Audits in `harness/research/` | the folder does not exist; I used Home, Locker, match, Daily Duel and Result |

My screenshots are in the session scratch folder. They show the same faults as `plain-1-home.png` and `plain-3-locker-fizz-on.png`.

## Round 1 findings
| Round 1 | Now |
|---|---|
| 1. Every hero is PUDD (major) | open, finding 1 |
| 2. Bot pick and `met` not connected | open, finding 3 |
| 3. Earned creature stays NEW, TOP HAT locked at 45 stars | fixed: a v1 save gets its items on load, and nothing is new after a Locker visit |
| 4. The road names Dottle as PUDD | fixed for Dottle: the road skips a creature with no def |
| 5. A failed backup write is ignored | open, finding 2 |
| 6. Unknown ids count for Glint | fixed |

## Findings

### 1. MAJOR: every equipped hero is drawn and named PUDD
- Where: `src/scenes/versus/versusHeroLayer.js:27` (`getHeroDef`) and `src/scenes/LockerScene.js:14` (`HEROES`), against the
  creature ids that `src/config/progress.js` now saves. Renders: `plain-1-home.png`, `plain-2-locker.png`,
  `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- Wrong, seen in my run:
  - A player with Chonk sees PUDD on Home. A tap on NINJA saves `fizz`, but the Locker stage shows PUDD and no tile shows ON.
  - The free heroes PUDD and CHONK show NEW.
  - The Star Road says "NEXT: HERO PUDD" (37 stars; it is Taper).
  - `getHeroDef` returns `pudd` for all four starters, so the player's fighter and each Daily Duel bot are Pudd.
- All of this works at HEAD, so it is a regression in the running game. T-208 and T-209 come in waves 6 and 7.
- Fix: the orchestrator applies the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` in the same
  commit. I ran them in memory on the present code: they fix the hero, the ON mark and the bot. Then run `run.mjs` again
  without the plugin. Tell T-202, T-208 and T-209 about it.

### 2. MINOR: a failed backup write is still ignored
- Where: `src/config/progress.js`, `saveProgress`.
- Wrong: when the backup write fails and the main write works, the version 2 save replaces the version 1 save. The backup is
  never tried again, because the stored save is then version 2. The migration loses nothing, so only the safety net is gone.
- Fix: if `save(PROGRESS_BACKUP_KEY, old)` returns false, return before the main write, so the next save tries again. Or
  write one line in the builder notes that says why this is accepted. There are no notes for try 2.

### 3. MINOR: the bot pick by rank and the `met` list are not connected to the match
- Where: `src/scenes/TowerScene.js:96` and the `recordMatch` call at `:318`.
- Wrong: the scene calls the old random pick and does not pass `botHero`. After a real match `met` is `[]`. No task in
  `TASKS.md` names this work.
- Fix: the `TowerScene.js` edits of `handoff.vite.mjs` (with them `met` is right), or a handoff line in a named task.

### 4. MINOR: `roadStep` does not take old hero ids, so VECTOR lost its price
- Where: `src/config/progress.js`, `roadStep`; seen through `src/scenes/LockerScene.js:121` and `:152`. Render: `plain-2-locker.png`.
- Wrong: `isUnlocked` and `itemKey` accept old ids, but `roadStep({ kind: "hero", id: "vector" })` gives null. The VECTOR tile
  has a lock and no number, and a tap says "UNLOCKS AT ? STARS". At HEAD it says 65. The handoff edits also hide this.
- Fix: compare with `creatureId(item.id)` for a hero, one line in an owned file.

### 5. MINOR: locked Fizz has no unlock text
- Where: `src/scenes/LockerScene.js:121` and `:152`, with `roadStep` in `src/config/progress.js`.
- Wrong: Fizz comes with the first win, so it is not on the road. Until that win a new player reads "UNLOCKS AT ? STARS",
  also with the handoff edits. At HEAD the Locker said 22 stars.
- Fix: T-209 writes the text from the earn rule ("WIN ONE DUEL"). Add a handoff line to T-209.

## Checked, no finding
- All writes fail: the version 1 save stays as it was, and the game runs on the state in memory. Reads that throw, and no
  storage at all: a new save, no crash.
- The backup equals the version 1 save in the browser, and it is written once.
- An item is shown as new once. With alternating wins and losses Fizz comes at the first win and Taper at 41 stars.
- The bar fraction stays between 0 and 1 on the whole road. At 80 stars nothing is promised and nothing is given.
- The Daily Duel keeps its bot index. A late Daily Duel does not use the new day's try.
- Older than this WP: junk inside `goals` can still throw (the verifier shows the same at HEAD).
