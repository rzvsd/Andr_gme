# T-202 round 3: code review

Result: **pass**. 0 blockers, 0 majors, 5 minors.

What I checked
- All of `motion.js` (20:08) and `rigState.js`, the diff of `tests/versusHeroLayer.test.js`, DDC 3.1, 4 and 5,
  `buildLantern.js`, `creatures.js`, and the move, hit and respawn code in `towerWorld.js`.
- `npx vitest run tests/versusHeroLayer.test.js`: 45 passed. `npm test`: 23 files, 365 passed. I did not run the build. The
  verifier did (`try-3-build.log`).
- The motion on the real world with a stub renderer (own script, scratch folder): 3 maps, 3 seeds, 60 s each, reduce off
  and on, all four creatures. I worked out the event bits from the world state, because no code sets `ev` yet.
- 12 wrong versions of `motion.js`, changed in memory only. 9 fail a test. The 3 that do not are in finding 3.

Real world run
| Check | Result |
|---|---|
| NaN | none |
| Body over the side of the hit box | 4.00 px at most (limit 4) |
| Body over the top while it fights | 4.00 px at most. Bonkle had 4.60 in round 2 |
| Body under the floor | none |
| Light rises in one second | 3 at most, reduce off; 1 with reduce on |
| Cost of `step` and `apply` together | 16 to 20 microseconds per creature on this PC |

With reduce on, two rises of the body glow can be 69 ticks apart over a new round. My script has no replay and no intro
between rounds. The game has both, so I do not count this.

## Round 2 findings

| # | Finding | Now |
|---|---|---|
| 1 | Body height jumps when a quirk starts or ends | Fixed. The breathing fades over 10 ticks. A version without the fade fails a test |
| 2 | Fizz's hand misses the muzzle in its win | Fixed, and a test covers it |
| 3 | With reduce on, a second hit inside 75 ticks shows no tint | Open. It needs a decisions log line from the orchestrator, no code |
| 4 | With reduce on, the flame level starts again at a respawn | Fixed. The flicker has its own clock, and a test covers it |

## Findings

### 1. Minor: a hit in the tick of a full stop leans the body the wrong way
- Where: `src/hero/lantern/motion.js:732`, `const push = state.vx - s.vx`.
- What: the code reads the shot side from the change of speed. It allows for braking, but the world can also set `vx` to 0
  in one tick: at a crate side (`crateStop`) and on a ladder grab. If a shot from behind lands in that same tick, the speed
  goes from 7 to 3, the push reads as -4, and the body leans toward the shooter. I saw it on all four creatures (Taper
  +0.52 rad, it must be -0.52).
- Reach: one tick, and only the drawing. Rare.
- Fix: the world knows the shot side (`hit(g, dir)`). T-203 can pass it in the state, for example `hitDir` with a default
  of 0, and the motion uses it when it is not 0.

### 2. Minor: Bonkle drops in one tick at the end of its light show
- Where: `src/hero/lantern/motion.js:132`, `s.lift = 0.1 * Math.abs(Math.sin(t * TAU))`.
- What: the bounce lasts 0.5 s, but the show stops at 1.6 s, in the middle of a bounce. The body falls 0.059 u in one tick.
  That is 1.2 px at match size and 3 % of the height on the Result screen.
- Fix: no lift after t = 1.5.

### 3. Minor: four parts of the contract have no test
- Where: `tests/versusHeroLayer.test.js`, "lantern motion".
- What: these wrong versions pass all 26 motion cases:
  - `step` ignores the respawn bit. The respawn case also ends a knockout, so that path does the reset. The winner of a
    round has no knockout, so only the bit puts it back at rest.
  - no recoil dust (Slab, 7 puffs);
  - no landing dust;
  - squash limits of 0.2 and 2.0 (found by the verifier; its random fight shows that the limits hold).
- The code is right in all four. I read the first three, and the verifier measured the last.
- Fix: one case with a respawn during a win; check `out.dust` in the shot tick and the loud landing tick; one script that
  reaches the squash limits.

### 4. Minor: two numbers differ from the DDC without a log line
- Where: `src/hero/lantern/motion.js`, `stretchAir` and `PERSONALITIES.slab.rock`; DDC section 11.
- What: Taper's jump stretch is drawn at 1.135, not 1.20, because of the box limit. Lug rocks 3 degrees each way on a run.
  Both are good choices. The rubric review has the same finding.
- Fix: no code change. The orchestrator adds the lines, with the one for `TINT_GAP` (round 2, finding 3).

### 5. Minor for the code, but the safety blocker is still open: `vite.log`
- Where: `harness/evidence/T-202/vite.log`, 4 "Network" lines. Values: [REDACTED].
- What: `round-2-safety.md` rates this as a **blocker** for the push. The file did not change. Git ignores it, so a plain
  `git add` does not take it, but a forced add of the folder does. My pass does not close that blocker.
- Fix: delete `vite.log`. No other T-202 file needs it.

## WP rules (swarm.md section 5)

| Rule | Result |
|---|---|
| Owned files only | Pass. T-202 work is in its three files and its evidence folder. The other changed files belong to T-69, T-207 or the orchestrator |
| Hot spots untouched | Pass. No file in `src/` imports the new modules yet |
| New parameters have defaults | Pass. `options = {}`, `alpha = 1`, and a missing `ev` gives 0 |
| Lint zero | The repo has no lint script. By reading: no unused import and no hex colour |
| Tests added | Pass. 767 lines added, 0 removed, in the file the WP owns. No new test file |

## Notes for later WPs
- T-203: set the respawn bit for both fighters at a new round. `resetRound` runs outside `step()`, so a clear of `ev` at the
  top of `step()` would lose the bit, and the winner would keep its win pose.
- T-204: `motion.reset()` puts the pose at 0, 0. Step once before the next draw, or the creature shows there for one frame.
- `step` still makes temporary numbers, about 109 to 201 bytes per call (`try-3-verify-alloc.log`). It makes no object or
  array. Round 2 accepted this.

## Not checked
- The game itself: no scene uses the motion yet (T-203).
- Renders: see `round-3-rubric.md`.
- 120 Hz drawing (T-205) and the owner's phone.
