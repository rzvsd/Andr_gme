# T-207 round 3, behaviour review (2026-12-19)

Result: **fail**. 0 blockers, 1 major, 3 minors. Behaviour score: **4.0 / 5** (pass is 4.5).
The five owned files pass: I found no lost unlock, no crash and no wrong rule in them. The major is the one from rounds 1
and 2. It needs edits in files that T-207 does not own, so a fourth builder round inside `owns` cannot close it. The
orchestrator must apply the handoff edits, or record a decision that accepts the gap until T-208 and T-209.

## What I checked
| Check | Result |
|---|---|
| Full `npx vitest run`, run by me | 23 files, 363 tests pass |
| `npm run build` | not run by me, so as not to write `dist/`; the verifier reports exit 0 (`try-3-verifier-build.log`) |
| `git diff HEAD -- src/scenes src/ui` | empty: no handoff edit is in the checkout |
| Browser at 844x390, port 5189, code as it is (`PLAIN=1`), v1 save with Chonk | 0 page errors; the save is right, the picture is wrong (finding 1) |
| The same run with the handoff edits in memory | 0 page errors; Locker hero, ON mark, bot pick and `met` are right |
| My own Node probe: failed backup, failed writes, failed reads, no storage, old ids, road, 60 matches | no crash; one new minor (finding 2) |
| Audits in `harness/research/` | the folder does not exist; I used Home, Locker, match and Result |

My screenshots are in the session scratch folder. They show the same faults as the `plain-*.png` files here.

## Round 2 findings
| Round 2 | Now |
|---|---|
| 1. Every hero is PUDD (major) | open, finding 1 |
| 2. A failed backup write is ignored | fixed, with a test; the fix has a side effect, finding 2 |
| 3. Bot pick and `met` not connected | open, finding 3 |
| 4. `roadStep` does not take old ids | fixed: the VECTOR tile shows 40 again |
| 5. Locked Fizz has no unlock text | open, finding 4 |

## Findings

### 1. MAJOR: every equipped hero is drawn and named PUDD
- Where: `src/scenes/versus/versusHeroLayer.js:27` (`getHeroDef`) and `src/scenes/LockerScene.js:14` (`HEROES`), against
  the creature ids that `src/config/progress.js` now saves. Renders: `plain-1-home.png`, `plain-2-locker.png`,
  `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- Wrong, seen in my run today:
  - A player with Chonk sees PUDD on Home.
  - A tap on NINJA saves `fizz`, but the Locker stage shows PUDD and no tile shows ON. PUDD, CHONK and NINJA show NEW.
  - The Star Road says "NEXT: HERO PUDD", and the Result screen says "NEW HERO PUDD" at 41 stars. Both mean Taper.
  - The match builds the player's fighter and the Daily Duel bot with the same function, so they are Pudd too.
- All of this works at HEAD, so it is a regression in the running game. T-208 and T-209 come in waves 6 and 7.
- Fix: the orchestrator applies the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` in the same
  commit (three small replacements). I ran them on the present code and they work. Then run `run.mjs` again with `PLAIN=1`.
  If the gap is accepted instead, write that decision and an entry in `project overview/BUGS.md`; neither exists now.

### 2. MINOR: if the backup can never be written, no progress is saved, and the player is not told
- Where: `src/config/progress.js`, `saveProgress`, the line `if (needsBackup && !save(PROGRESS_BACKUP_KEY, old)) return state;`.
- Wrong: new in this round. Scenes read the save again from storage. In my probe the backup write always failed and the main
  write worked: after 5 wins the save still had 44 stars and 12 matches. The Result screen would show stars that are gone on
  Home. At HEAD these wins are saved. It needs storage that is full for a new key but not for the old one, so it is rare.
  When storage has space again, the backup and the save are both right.
- Fix: accept it and say so in the builder notes, or let the main write go on after a failed retry in the same session.

### 3. MINOR: the bot pick by rank and the `met` list are not connected to the match
- Where: `src/scenes/TowerScene.js:96` and the `recordMatch` call at `:318`.
- Wrong: the scene calls the old random pick and does not pass `botHero`. After a real match `met` is `[]`. No task in
  `TASKS.md` has a handoff line for this work.
- Fix: the `TowerScene.js` edits of `handoff.vite.mjs` (with them `met` is `["lug"]` in my run), or a handoff line in a
  named task that owns `TowerScene.js`.

### 4. MINOR: locked Fizz has no unlock text
- Where: `src/scenes/LockerScene.js`, the preview label and the tile label, which read `roadStep`.
- Wrong: Fizz comes with the first win, so it has no road step. Until that win a new player reads "UNLOCKS AT ? STARS", also
  with the handoff edits. At HEAD the Locker said 22 stars.
- Fix: T-209 writes the text from the earn rule, for example "WIN ONE DUEL". Add a handoff line to T-209.

## Checked, no finding
- All writes fail: the stored save stays as it was. Reads that throw, and no storage at all: a new save, no crash.
- The backup equals the version 1 save in the browser and in the probe.
- Over 60 matches each item is new once and nothing is in `unlocked` twice.
- The road bar is right at 0, 39, 40, 79, 80, 95 and 240 stars. Dottle, which has no def, is never named as the next step.
- Older than this WP: junk inside `goals` can still throw (`try-3-verifier-nested.log`; the same at HEAD).
