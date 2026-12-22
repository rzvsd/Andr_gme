# T-69 round 2, behaviour review

Verdict: **not passed**. Score **4.3 / 5**. 0 blockers, 1 major, 2 minors.

The major is the one left from round 1. It is logged but not fixed, and the builder may not fix it: the file is outside the
T-69 `owns` list. The orchestrator must act. The other round 1 major (bot stuck on a crate) is fixed.

## How it was checked
- `npm test`: 23 files, 328 tests, all pass. `tests/towerMaps.test.js`: 99 pass. Production build, written outside the repo: passes.
- Headless comparison of the old code (`git archive HEAD`) and the code now: the real `createTowerWorld`, a stub renderer, a
  seed. Heroes PUDD, CHONK, NINJA, VECTOR. The scripts were outside the repo.
- Looked at `try-2-hero-sheet.png`: bullet at one height for all five heroes and PLUMB.
- Not done in this round: no own browser run, no phone run.

| Case | Before | Now |
|---|---|---|
| Standing shot starts the DEPOT firework crate, 5 distances, BLASTER, WHISPER, PUNCH, BOUNCER | 5 of 5 each, every hero | 0 of 5 each, every hero |
| The same with FLARE / BOOMER | 2 or 3 of 5 / 5 of 5 | 0 of 5 / 4 of 5 |
| Jump shots at that crate, BLASTER, 35 moments | 0 (CHONK 5) | 0 |
| Bot (PUDD, BLASTER) against a still rival, 3,809 start pairs, floors and crate tops: no hit in 12 s | 1,351 | 212. No pair got worse |
| The same with BOOMER, 1,391 pairs | 499 | 36. No pair got worse |
| Player shot at 0.6 to 8 units, 149 distances, BLASTER | 139 to 147 hit, by hero | 149 hit, every hero |
| Round with 3 hp against a moving player, 200 per map and style: bot wins | 1,098 of 1,200 | 1,110 of 1,200 |

## Findings

### 1. Major: the normal guns still cannot start the DEPOT surprise (open from round 1)
- Where: `src/tower/mapEvents.js:27` (trigger box top 1.1) against `src/tower/towerWorld.js:31-33, 151` (shot at 1.15).
- What: the bullet stops at the firework crate and nothing happens. It worked with every hero before T-69. BUG-043 now
  describes it correctly, but it is an open bug with no task in `harness/TASKS.md`, so no one is set to fix it.
- Fix: the orchestrator adds `src/tower/mapEvents.js` to the T-69 `owns` (no other WP of this wave owns it), or makes a named
  task for it before the wave is accepted. The change is 0.09 more height for the firework box. On a patched copy (PUDD) a standing
  BLASTER, WHISPER, PUNCH, BOUNCER and BOOMER shot starts it again, 5 of 5. FLARE stays at 0 of 5; say so in BUG-043.
  Change 1.1 to 1.19 at `tests/towerMaps.test.js:459`, and add a case: a standing base shot gives a `surprise` event.

### 2. Minor: at the arena wall the new step aside walks into the wall
- Where: `src/tower/towerWorld.js`, `botInput`, the branch `if (!aimed && level)`.
- What: `bot.aside` turns round only on `f.blocked`, and only crates set that. When the player stands within 0.5 of the end of
  the arena and the bot is closer than 0.6, the bot runs against the wall and does not shoot until the player moves. In the
  still test it was silent for the full 30 s in 22 of 49 start pairs, for both start facings.
- Why minor: before T-69 the bot also missed there, and in moving play the count is about the same (SPIRE, 200 rounds: 14 before,
  15 now). The longest such spell was 7.1 s.
- Also: the same step can take the bot off a floor end (28 of 84 starts next to an edge on TOWER). It then loses the rival.
- Fix: turn `bot.aside` round at the arena wall and at a floor end too, as the PLUMB branch does with `floorUnder`.
  Add a case with a player at the wall.

### 3. Minor: `POINT_BLANK` is right for the BLASTER only
- Where: `src/tower/towerWorld.js:34-35`.
- What: a WHISPER bullet moves 0.6 per tick, so it misses a rival closer than about 0.8. Between 0.6 and 0.8 the bot
  stands and spends its WHISPER shots on misses. The player has the same gap; it was larger before (up to 1.3, by hero).
- Fix: use the speed of the weapon: `MUZZLE.x + speed / 60 - BODY_HALF`.

## Round 1 findings
| Finding | Now |
|---|---|
| 1 DEPOT surprise (major) | open, finding 1 above. The BUG-043 text is corrected |
| 2 Bot stuck on a crate (major) | fixed: it steps off and hits, with tests on 3 maps and 3 ranks. Player side logged as BUG-044 for a decision |
| 3 BOOMER over single crates (minor) | logged as BUG-045 for a decision |
| 4 Missing test cases (minor) | crate top case added; the surprise case is still missing (finding 1) |

## Passed
- Muzzle for bullet, flash and `ARMS.plumb.fire`; `colDx` uses the constant.
- Replay tilt (BUG-040): covered by a test that reads the rig.
- `bot.aside` is cleared in `resetRound`. Save, network, empty data and back stack: T-69 does not touch them.
