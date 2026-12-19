# T-69 round 1, code review (2026-12-19)

Result: fail. 0 blockers, 1 major, 3 minors.

## Findings

### 1. MAJOR: the DEPOT firework crate no longer starts with the normal guns
- Where: `src/tower/towerWorld.js:31-33, 296` (new shot height) against `src/tower/mapEvents.js:27` (trigger box ends at 1.1).
- What: every level shot now starts 1.15 above the feet, and the trigger box is 1.1 high. The lowest shot on that floor passes over it.
  Before T-69 a standing shot of all five tested weapons started it (`crate-shots-before.log`).
  I fired at the crate from 7 distances, standing and on every second tick of a jump, 217 shots per weapon:
  BLASTER 0, WHISPER 0, PUNCH 0, FLARE 0, BOOMER 36. So jumping does not help.
  The direction doc for the maps says "a bullet that hits it starts it". The bullet now stops at the crate and nothing happens.
- BUG-043 logs this, but it says "a standing shot". It is any shot except BOOMER. A log entry does not repair a map surprise that this WP broke, and no test covers it.
- Fix: the orchestrator adds `src/tower/mapEvents.js` (one number: the firework box 0.09 taller, the same as `shotCrates`) to the T-69 `owns`.
  No other WP of this wave owns that file. The builder already proved the number (`crate-shots-with-handoff.log`).
  Add a case to `tests/towerMaps.test.js`: a standing base shot at the crate gives a `surprise` event. Then close BUG-043.

### 2. minor: BOOMER now hits a rival behind a single crate, and BUGS.md does not say so
- Where: `src/tower/towerWorld.js:147-149`, `tests/towerMaps.test.js` (comment above "crate cover").
- What: the top pellet clears a single crate. `crate-shots-*.log`: 0 of 23 rivals hit before, 23 of 23 after, from 3 units.
  My run: a hit from 2 and 3 units, no hit from 1.3 or less. It is only in the builder notes, as "Open".
- Fix: log it in `project overview/BUGS.md` with a decision (accept, or tune the spread), so that it is not lost.

### 3. minor: the BUG-043 text is too narrow
- Where: `project overview/BUGS.md`, BUG-043.
- What: it says "a standing shot". Jump shots fail too (see finding 1).
- Fix: correct the text when finding 1 is fixed.

### 4. minor: the local user name is in an evidence file
- Where: `harness/evidence/T-69/try-0-baseline.log` (paths under the user folder).
- Fix: replace the user name with [REDACTED] before the commit.

## Checked and fine
- Bullet, flash and `ARMS[...].fire` start use one constant, `RULES.muzzle` (0.75, 1.15). All callers of `spawnBullet` pass x and y, so the removed defaults are safe.
- Bot: `colDx` uses the same constant. The turn on the spot and the step aside do not fight each other at the 0.4 limit. `aside` is cleared in `resetRound`.
- `shotCrates` is used only for shots. Walking, standing and `crateStop` keep the old box. The copies share `meshes`, so the PUNCH shake still works.
- Other trigger boxes at shot height (mug, chair, forklift, chicken, valve, rope, bell, lamps) contain 1.15.
- BUG-040 fix: a knocked-out replay row does the same as `driveKo`, and the test reads the rig.
- `muzzle()` removed from the view has no caller. `muzzleWorld` in `aliveLayer.js` is still used by the hero lab.
- T-69 edits are inside its owned files. `origin/main_2` is an ancestor of HEAD. Changed line ranges are listed.
- `npx vitest run tests/towerMaps.test.js`: 90 pass. `npm test`: 23 files, 310 tests pass. `git diff --check` is clean. The repo has no linter.
- I did not rerun the build (the verifier did) and I looked at one render sheet, `try-1-hero-sheet.png`: bullets sit at one height for all heroes.
