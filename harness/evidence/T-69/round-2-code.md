# T-69 round 2, code review (2026-12-19)

Result: fail. 0 blockers, 1 major, 3 minors.
The code inside the owned files is sound. The one major needs a one-line change in a file that T-69 does not own.

## Findings

### 1. MAJOR (open from round 1): level shots no longer start the DEPOT firework crate
- Where: `src/tower/towerWorld.js:298` (shot height 1.15) against `src/tower/mapEvents.js:27` (trigger box top 1.1).
- What: T-69 caused this, and the code is the same as in round 1. Only the BUG-043 text changed.
  `harness/DESIGN-DIRECTION-MAPS.md:121-122` says a bullet that hits the crate starts it. Now the bullet stops there and nothing happens.
- Proof: I fired at the crate from 7 distances, standing and at 25 moments of a jump (182 shots for each weapon and hero; PUDD, NINJA, CHONK, VECTOR).

| Weapon | Before T-69, standing | Now, standing | Now, all 182 | With the fix, standing |
|---|---|---|---|---|
| BLASTER, WHISPER, PUNCH | 7 of 7 | 0 of 7 | 0 | 7 of 7 |
| FLARE | 2 or 3 of 7 | 0 of 7 | 0 | 0 of 7 |
| BOOMER | 7 of 7 | 6 of 7 | 23 | 7 of 7 |

- Fix: the orchestrator allows `src/tower/mapEvents.js` for T-69 (no other WP of this wave owns it). Add 0.09 to the top of the firework box.
  Change the 1.1 check in `tests/towerMaps.test.js` ("trigger boxes sit where the direction doc puts them") to 1.19.
  Add a case: a standing base shot at the crate starts the surprise. Then close BUG-043.
  A builder cannot close this inside the present `owns` list. Another round without that change will give the same result.
- FLARE stays at 0 with this fix, because its arc goes over the box. Say so in BUG-043.

### 2. minor: BUG-044 says the bot side is fixed, but one DEPOT place still fails
- Where: `src/tower/towerWorld.js:454-462`; `project overview/BUGS.md`, BUG-044.
- What: the bot starts on the crate at x -3 (or 3), level 2, and a still rival stands behind the other crate, 7 to 9.5 units away.
  The bot steps off, stops at x -1.7 and shoots into the other crate for the full 20 s. Before T-69 it hit from the crate top.
  In 1,236 DEPOT starts, 38 had no hit in 20 s (5 before). TOWER and SPIRE did not change (3 and 1).
- The cause is older: a bot that starts on the floor there also shoots into the crate without end, before and after T-69.
- Fix: log it in BUG-044, or let the bot treat a crate between the two fighters as "not aimed".

### 3. minor: the point-blank walk does not turn at the arena wall
- Where: `src/tower/towerWorld.js:458-461`.
- What: the bot turns only on `f.blocked`, and the arena wall does not set it. With a still rival in the corner (x 39.4) and the bot
  less than 0.6 from it, the bot pushes into the wall and never fires (20 s). Before T-69 it also never hit there, so this is not a regression.
  In 135 free-play matches the longest push was 1.5 s.
- Fix: also turn when the bot is at the wall limit (`TOWER.half - 0.6`).

### 4. minor: `POINT_BLANK` fits the BLASTER only
- Where: `src/tower/towerWorld.js:34-35`.
- What: WHISPER is faster (36) and misses up to 0.8 units. At 0.65 to 0.8 the bot wastes its WHISPER shots and hits after 6.0 s, not 2.7 s.
- Fix: calculate the limit from the weapon speed: `MUZZLE.x + speed / 60 - BODY_HALF`.

## Round 1 findings
| Finding | State |
|---|---|
| 1 firework crate | open, see above |
| 2 BOOMER over a single crate | logged as BUG-045 |
| 3 BUG-043 text too narrow | corrected |
| 4 user name in `try-0-baseline.log` | still there, but `.gitignore` line 19 keeps the file out of the commit. No finding |
| Bot stuck on a crate (behaviour review) | fixed, except finding 2 above |

## Checked and fine
- One constant (`RULES.muzzle`) feeds the bullet, the flash, the `ARMS[...].fire` start and `colDx`. All `spawnBullet` callers pass x and y.
- Point blank is now equal for all heroes: the BLASTER hits from 0.6 units. Before, the limit was 0.6 to 1.0, by hero.
- On open floor the new bot code hits a still rival from every start distance from 0 to 2. Before, it never hit from 0.65 or less with the BLASTER.
- Beside every crate (464 starts on 3 maps) the overlapping bot now frees itself and hits. Before: 0 of 464.
- Free play, 15 seeds for each map and for ranks 0, 3 and 5: the bot won 63 matches (54 before). No collapse of the bot.
- `aside` is cleared in `resetRound`. `shotCrates` is used for shots only. The knocked-out replay row keeps its tilt.
- T-69 edits stay in its owned files. `origin/main_2` is an ancestor of HEAD. `git diff --check` is clean. The repo has no linter.
- `npx vitest run tests/towerMaps.test.js`: 99 pass. `npm test`: 23 files, 328 tests pass.
- Not done here: I did not rerun the build (the verifier did, pass) and I did not look at renders.

The probes ran on copies outside the repo.
