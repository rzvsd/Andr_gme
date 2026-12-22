# T-207 round 4, behaviour review (2026-12-19)

Result: **fail**. 0 blockers, 1 major, 3 minors. Behaviour score: **4.0 / 5** (pass is 4.5).
The five owned files pass: no lost unlock, no crash, no wrong rule. The major is the one from rounds 1 to 3. Its fix is in
files that T-207 does not own, so another builder round cannot close it. The orchestrator must apply the handoff edits, or
the gap must be accepted in writing. Since round 3 I see no change in `src/scenes/` or `src/ui/`.

## What I checked
| Check | Result |
|---|---|
| Full `npx vitest run`, run by me | 23 files, 365 tests pass |
| `npm run build` | not run by me, so as not to write `dist/`; the verifier reports exit 0 (`try-4-verifier-build.log`) |
| Browser at 844x390, port 5189, code as it is (`PLAIN=1`): v1 save with Chonk, Locker, match, Result, Daily Duel, reload; then a new player and the first win | 0 page errors; the save is right, the picture is wrong (finding 1) |
| The same run with the handoff edits in memory | 0 page errors; heroes, ON mark, Daily Duel bot and `met` are right |
| My own Node probe: failed backup, all writes fail, no storage, 90 matches, road bar | no crash; finding 2 |
| Audits in `harness/research/` | the folder does not exist; I used Home, Locker, match, Daily Duel and Result |

My screenshots are in the session scratch folder. They show the same faults as the `plain-*.png` files here.

## Findings

### 1. MAJOR: every equipped hero is drawn and named PUDD
- Where: `src/scenes/versus/versusHeroLayer.js:27` (`getHeroDef`) and `src/scenes/LockerScene.js:14` (`HEROES`), against
  the creature ids that `src/config/progress.js` now saves. Renders: `plain-1-home.png`, `plain-2-locker.png`,
  `plain-3-locker-fizz-on.png`, `plain-5-result.png`.
- Wrong, seen in my run on the checkout as it is:
  - A player with Chonk sees PUDD on Home.
  - A tap on NINJA saves `fizz`, but the stage still shows PUDD and no tile shows ON. PUDD, CHONK and NINJA show NEW.
  - In the match the player (`fizz`) is built as `pudd`. Today's Daily Duel bot is also `fizz`, and it is built as `pudd`
    too. So both fighters are Pudd.
  - The Star Road says "NEXT: HERO PUDD" where it means Taper.
  - A new player sees no ON mark, and the free heroes show NEW.
- All of this works at HEAD, so it is a regression in the running game. T-208 and T-209 come in waves 6 and 7.
- Fix: the orchestrator applies the `versusHeroLayer.js` and `LockerScene.js` edits of `handoff.vite.mjs` (three small
  replacements) in the same commit. I ran them on the present code and they fix every point above. Then run `run.mjs` again
  with `PLAIN=1`. If the gap is accepted until T-208 and T-209, write that in the task entry and in
  `project overview/BUGS.md`. Neither has it now.

### 2. MINOR: while the backup cannot be written, progress is lost and the player is not told
- Where: `src/config/progress.js`, `saveProgress`.
- Wrong: in my probe the backup write failed and the main write worked. After 5 wins the save still had 29 stars and 7
  matches. The Result screen shows the new stars, and Home then shows the old number. At HEAD these wins are saved. It is
  rare, and the next save with free space repairs it. The code comment now accepts this cost, so it does not block.
- Fix: none needed if the owner agrees. Else let the main write go on after a failed retry in the same session.

### 3. MINOR: the bot pick by rank and the `met` list are not connected to the match
- Where: `src/scenes/TowerScene.js:96` and the `recordMatch` call at `:318`.
- Wrong: the scene calls the old random pick and does not pass `botHero`. After a real match `met` is `[]`. No task in
  `TASKS.md` names this work, so it can be lost.
- Fix: the `TowerScene.js` edits of `handoff.vite.mjs` (with them `met` is `["bonkle"]` in my run), or a handoff line in a
  task that owns `TowerScene.js`.

### 4. MINOR: locked Fizz has no unlock text
- Where: `src/scenes/LockerScene.js:121` and `:152`, which read `roadStep`.
- Wrong: Fizz comes with the first win and has no road step. A new player sees a lock with no number and reads "UNLOCKS AT ?
  STARS · YOU HAVE 0", also with the handoff edits. At HEAD the Locker said 22 stars.
- Fix: T-209 writes the text from the earn rule, for example "WIN ONE DUEL". Add a handoff line to T-209.

## Checked, no finding
- The backup equals the version 1 save in the browser and in the probe. All writes fail: the stored save stays as it was.
- No storage at all: a new save, no crash. A reload gives the same save.
- Over 90 matches each item is new once, at the right star count. Nothing is in `unlocked` twice.
- The road bar is right at 0, 39, 40, 52, 79, 80, 95, 239 and 240 stars. Dottle is never named as the next step.
- The Daily Duel counts once and is still marked as played after a reload.
- Older than this WP: junk inside `goals` can still throw (`try-4-verifier-nested.log`; the same at HEAD).
