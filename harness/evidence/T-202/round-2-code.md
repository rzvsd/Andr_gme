# T-202 round 2: code review

Result: **pass**. 0 blockers, 0 majors, 4 minors.

What I checked
- All of `motion.js` and `rigState.js`, the diff of `tests/versusHeroLayer.test.js`, DDC 4 and 5, `buildLantern.js`, and the
  hit and move code in `towerWorld.js`.
- `npx vitest run tests/versusHeroLayer.test.js`: 43 passed. `npm test`: 23 files, 328 passed. I did not run the build. The
  verifier did (`try-2-build.log`).
- Seven wrong versions of `motion.js`, changed in memory only: old lean threshold, no dt guard, no position jump rule,
  no slow light rule, wide marks only taller, coloured smoke, no Lug bob. Each one fails one test.
- My own Node scripts on the real rig and motion (scratch folder). No project file changed.

## Round 1 findings

| # | Finding | Now |
|---|---|---|
| 1 | Reduced tint at 4 Hz | Fixed. `TINT_GAP` is 75 ticks. Hits at ticks 5, 20 and 35 give one tint |
| 2 | Flash test was blind to it | Fixed. It logs r, g, b and the tint, for both teams. The verifier's mutation fails it |
| 3 | Lean toward the shooter while braking | Fixed. 28 mixes of own speed change, shot side and facing: 0 wrong, for each creature |
| 4 | Box limit in the test too loose | Fixed. 4 px + 0.1 px, with a mixed script of 400 ticks |
| 5 | Bonkle light jump at the end of the win | Fixed. Largest step is limited and tested, match and menu |
| 6 | dt 0 gives NaN | Fixed. `step` returns at once, and a test covers it |
| 7 | Trail pinned after a position jump | Fixed. The trail moves with the body, and a test covers it |
| 8 | Temporary numbers in `step` | Open, accepted. No object or array is made |

## Findings

### 1. Minor: the body height jumps when the menu quirk starts or ends
- Where: `src/hero/lantern/motion.js`, `step`, `const breath = idle && s.quirkT < 0 ? ...`.
- What: the breathing factor goes to 0 in the first quirk tick and comes back at full size after the last one. With seed 7
  the height goes from 1.000 to 1.020 (Taper) and from 1.000 to 0.975 (Lug) in one tick. At match size this is 1 px. On a
  large menu or book creature it is 2 % of the height, so it can be seen as a small pop.
- Fix: ease the breathing out and in over about 10 ticks, or start its phase at 0 after a quirk and start a quirk only
  when the breathing crosses 0.

### 2. Minor: Fizz's hand misses the muzzle when it shoots during its win
- Where: `src/hero/lantern/motion.js`, the hands block ("at the shared muzzle in the shot tick").
- What: the code places the hand with `handAt` but ignores the turn that `highFive` gives the hands group. The hand is up
  to 3.8 px off in the shot tick. The other three creatures are at 0.0 px.
- Reach: only a shot by the winner in the 1.6 s of the win.
- Fix: set the rotation and scale of the hands group to rest in the shot tick.

### 3. Minor: with reduce on, a second hit inside 75 ticks shows no tint
- Where: `src/hero/lantern/motion.js`, `if (s.sinceTint >= TINT_GAP)`.
- What: DDC 4.4 asks for a tint on a hit and also for no light change faster than 0.8 Hz. The code follows the second
  rule, which is right for safety. Hits 2 and 3 of a fast burst then show the lean and the held flare only.
- Fix: no code change. The orchestrator adds one line to the decisions log.

### 4. Minor: with reduce on, the flame level starts again at a respawn
- Where: `src/hero/lantern/motion.js`, `reset` (`s.time = 0`) and the `s.flicker` line.
- What: the same as finding 3 of `round-2-rubric.md`. The test has no respawn script in `HARSH`.
- Fix: keep the phase over a respawn and add the script.

## WP rules (swarm.md section 5)

| Rule | Result |
|---|---|
| Owned files only | Pass. T-202 work is in its three files and its evidence folder. The other changed files belong to T-69, T-207 or the orchestrator |
| Hot spots untouched | Pass |
| New parameters have defaults | Pass. `options = {}`, `alpha = 1`, and a missing `ev` gives 0 |
| Lint zero | The repo has no lint script. By reading: no unused import and no raw colour |
| Tests added | Pass. 695 lines added, 0 removed, in the file the WP owns. No new test file |

## Not checked
- The game itself: no scene uses the motion yet (T-203).
- Renders: see `round-2-rubric.md`.
