# T-207 round 5, behaviour review (2026-12-19)

Result: **fail**. 0 blockers, 1 major, 3 minors. Behaviour score: **4.0 / 5** (pass is 4.5).
The five owned files pass: no lost unlock, no crash, no wrong rule found. The major is the one from rounds 1 to 4. Its fix
is in files that T-207 does not own, so another builder round cannot close it. This is the last round, so the orchestrator
must choose: apply the two handoff edits, or record that the gap is accepted.

## What I checked
| Check | Result |
|---|---|
| Full `npx vitest run`, run by me | 23 files, 380 tests pass |
| `npm run build` | not run by me, so as not to write `dist/`; the verifier reports exit 0 (`try-5-verifier-build.log`) |
| `run.mjs` at 844x390, port 5189, code as it is (`PLAIN=1`): v1 save with Chonk, Home, Locker, bots, match, Result | 0 page errors; the save is right, the picture is wrong (finding 1) |
| The same run with the handoff edits in memory | 0 page errors; bots are drawn as pudd, chonk and vector; `met` is `["lug"]` |
| My own Node probe: failed writes, no storage, odd versions, 120 matches, road bar | no crash; finding 2 |
| Audits in `harness/research/` | the folder does not exist; I used Home, Locker, match and Result |

My screenshots are in the session scratch folder. They show the same faults as the `plain-*.png` files here.

## Findings

### 1. MAJOR: every equipped hero is drawn and named PUDD (open from round 1)
- Where: `src/scenes/versus/versusHeroLayer.js` (`getHeroDef`) and `src/scenes/LockerScene.js` (`HEROES`), against the
  creature ids that `src/config/progress.js` now saves. Renders: `plain-1-home.png`, `plain-2-locker.png`,
  `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- Wrong, seen in my run on the checkout as it is:
  - A player with Chonk sees PUDD on Home.
  - A tap on NINJA saves `fizz`, but the stage still shows PUDD. No tile shows ON. PUDD, CHONK and NINJA show NEW.
  - The Result screen of a Ninja player shows Pudd.
  - The Star Road says "NEXT: HERO PUDD" where it means Taper.
- From the code and the probe: `itemName("hero", id)` is "PUDD" for all creature ids, so the unlock reveal also names PUDD.
  The Daily Duel bot is a creature id too, so it is always built as Pudd.
- All of this works at HEAD, so it is a regression in the running game. T-208 and T-209 fix it only in later waves.
- Fix: apply the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` in the same commit. They still match
  the present files and they work. Then run `run.mjs` again with `PLAIN=1`. If the gap is accepted until T-208 and T-209,
  write that in the T-207 entry and in `project overview/BUGS.md`. Neither has it now.

### 2. MINOR: while the backup cannot be written, progress is lost and the player is not told
- Where: `src/config/progress.js`, `saveProgress`.
- Wrong: in my probe only the backup write failed. After 5 wins the save still had the 10 stars it started with. At HEAD
  these wins are saved. It is rare, and the next save with free space repairs it. The code comment accepts this cost.
- Fix: none needed if the owner agrees.

### 3. MINOR: the bot pick by rank and the `met` list are not connected to the match
- Where: `src/scenes/TowerScene.js:96` and the `recordMatch` call at `:318`.
- Wrong: the scene calls the old random pick and does not pass `botHero`. After a match `met` is `[]`.
- Fix: the `TowerScene.js` edits of `handoff.vite.mjs`, or a handoff line in a task that owns `TowerScene.js`.

### 4. MINOR: locked Fizz has no unlock text
- Where: `src/scenes/LockerScene.js`, the two uses of `roadStep`.
- Wrong (read in the code): Fizz comes with the first win and has no road step. A new player sees a lock with no number and
  "UNLOCKS AT ? STARS". At HEAD the Locker said 22 stars.
- Fix: a handoff line for T-209: write the text from the earn rule, for example "WIN ONE DUEL".

## Checked, no finding
- New since round 4: `isUnlocked` refuses a creature that has no def, so it cannot be equipped. A test covers it.
- The backup equals the version 1 save in the browser. When all writes fail, the stored save stays as it was.
- No storage at all: a new save, no crash. Saves with a missing, text or higher version load.
- Over 120 matches each item is new once, at the right star count. Nothing is in `unlocked` twice.
- The road bar is right at 0, 22, 39, 40, 79, 80, 95, 96 and 240 stars. Dottle is never named as the next step.
- Older than this WP: junk inside `goals` can still throw (`try-5-verifier-nested.log`; the same at HEAD).
