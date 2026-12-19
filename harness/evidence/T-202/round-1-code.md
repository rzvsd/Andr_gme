# T-202 round 1: code review

Result: **fail**. 0 blockers, 2 majors, 6 minors.

What I checked
- All of `motion.js` and `rigState.js`, the diff of `tests/versusHeroLayer.test.js`, DDC 4, 5 and 8.1, `buildLantern.js`
  and the parts of `towerWorld.js` that will drive the motion.
- `npx vitest run tests/versusHeroLayer.test.js`: 36 passed. I did not run the full suite or the build. The verifier did
  (`try-1-verify-test.log`, `try-1-verify-build.log`).
- My own Node scripts on the real rig and motion (scratch folder, no project file changed): a 6000 tick random fight per
  creature, hits in a row with reduce on, hits while braking, position jumps, dt 0.
- Visual findings (Lug run, Bonkle quirk, smoke colour, wide face) are in `round-1-rubric.md`. I do not repeat them.

## Findings

### 1. Major: with reduce on, the hit tint flashes more than 3 times per second
- Where: `src/hero/lantern/motion.js:651` (`if (s.reduce) s.tintT = TINT_TICKS`), `:765`, `:958`.
- What: the white flash has a gap (`WHITE_GAP`), the tint has none. I ran hits at ticks 5, 20 and 35 with team 0. The red
  channel of the body light is 0.47, then 0.21, then 0.47, 0.21, 0.47. Team 1 does the same in blue. The verifier counts
  4 rises per second with hits every 15 or 18 ticks, and 6 with hits every 11 ticks. This fails the task check ("no light
  term changes over 50 % more than 3 times per second") and the 0.8 Hz row of DDC 4.4.
- Limit: 3 hits end a life, so the match gives at most 3 pulses, 15 ticks apart. This is still about 4 Hz.
- Fix: do not let the tint fall and rise again inside 75 ticks. For example, hold it up while the gap since its last
  rise is short, as `stepLight` does for the flare. One single hit must still show 30 % for 8 ticks.

### 2. Major: the flash test passes while finding 1 is there
- Where: `tests/versusHeroLayer.test.js:783` (`lightLog`) and the case "with reduce: no white frame, ...".
- What: the body log reads only `emissive.g`, and the fighter is always team 0 (red). `log.tint` is recorded but never
  counted. So the case named "no light faster than 0.8 Hz" is green on code that breaks the rule.
- Fix: log r, g and b, for both teams, and count the rises of each. The new case must fail on the code as it is now.

### 3. Minor: the hit lean goes toward the shooter when the fighter brakes or turns
- Where: `src/hero/lantern/motion.js:650` (`Math.abs(push) > 2`).
- What: the knock is 3 u/s (`towerWorld.js:323`). The code reads it from the speed change of the whole tick, so the
  fighter's own braking is in the number too. At today's 45 u/s² (0.75 per tick) the result is right. DDC 5 sets 90 u/s²
  for braking and 110 for a turn (1.5 and 1.83 per tick). Then a shot from behind leaves 1.5 or 1.17, which is under 2.
  The code falls back to `-facing` and the body leans into the shooter. Measured at 60, 90, 120 and 180 u/s²: lean +0.52
  rad where -0.52 is right.
- Reach: not in the game today. It starts when the DDC 5 numbers and this motion are both in.
- Fix: use a threshold under 3 - 1.83, for example 1 (a trap hit has no direction, so either side is fine), and add a case for a hit from behind while braking at 90 u/s².

### 4. Minor: the box limit in the test is looser than the rule
- Where: `tests/versusHeroLayer.test.js:690`, `src/hero/lantern/motion.js:809`.
- What: DDC 4.1 says hit box + 4 px. The test allows 5 px because Lug passes the limit. With moments mixed (run, jump,
  shot, hit) Lug reaches 5.46 px and Bonkle 4.61 px. The test runs no mix of a hit with a jump or a landing.
- Fix: squeeze the width while the body leans, set the test back to 4 px plus a small rounding value, and add a mixed
  script.

### 5. Minor: with reduce on, Bonkle's face light jumps when its match win ends
- Where: `src/hero/lantern/motion.js:113`, `lightShow` (`if (t >= 1.6) return`).
- What: the face light goes from 0.76 to 1.25 in one tick. That is about 70 % of its range. DDC 4.4 wants slow changes
  only with the setting on.
- Fix: ease `s.mul` back to 1 over the fade, or fade from the level the show ended on.

### 6. Minor: one step with dt 0 breaks the trail for good
- Where: `src/hero/lantern/motion.js:544` and `:545` (`(state.x - s.x) / dt`), also `climb` in `step`.
- What: 0 / 0 gives NaN. The trail beads stay NaN until a respawn, in all four creatures. The fixed 60 Hz loop does not
  send 0 today. The menu clock and the replay are not written yet.
- Fix: return `out` at once when `dt` is 0 or less.

### 7. Minor: the trail stays pinned after a position jump
- Where: `src/hero/lantern/motion.js`, `stepBeads`, the three `clamp` lines.
- What: the clamp stops the bead position but keeps its speed. After a jump of 0.85 u (a step into a locker) the last
  bead is over 1 px off for 81 ticks (Taper) and 104 ticks (Bonkle). The locker hides most of this.
- Fix: when a clamp cuts the position, set that bead speed to the speed of the body.

### 8. Minor: `step` still makes temporary numbers
- Where: `src/hero/lantern/motion.js`, `step` and `extent`; `try-1-verify-alloc.log`.
- What: about 50 to 160 bytes per step. The deliverable says no allocation in `step`. No object or array is made and the
  builder says this openly. Two fighters make under 20 KB per second.
- Fix: none needed now. List it as deferred, or keep the hot values in a `Float64Array`.

## WP rules (swarm.md section 5)

| Rule | Result |
|---|---|
| Owned files only | Pass. T-202 work is in `motion.js`, `rigState.js`, `tests/versusHeroLayer.test.js` and its evidence folder. Other changed files belong to T-69 and T-207 or to the orchestrator |
| Hot spots untouched | Pass |
| New parameters have defaults | Pass. `createMotion(def, options = {})`, `apply(rig, alpha = 1)`, `ev` missing on a fighter gives 0 |
| Lint zero | The repo has no lint script. I found no unused import and no dead branch |
| Tests added | Pass with findings 2 and 4. 483 lines added, 0 removed. No new test file |

## What works
- `step` only reads the state. A frozen state passes and the same object comes back each time.
- White frames keep 20 ticks between them. With reduce off no light passes 3 rises per second.
- Respawn puts the rig back at rest with no slide between two ticks.
- Wrong joke or personality ids throw an error with the creature name.
