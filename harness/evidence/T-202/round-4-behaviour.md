# T-202 round 4: behaviour review

Result: **pass** (0 blockers, 0 majors, 3 minors). Score: **4.8 / 5**.

## Findings

### 1. Minor: the new `hitDir` field is not in the contract that T-203 and T-204 read
- Where: `src/hero/lantern/rigState.js:26`, `src/hero/lantern/motion.js` (`s.hitDir = state.hitDir || ...`); DDC 8.1 items 3 and 5.
- What: the motion now takes the side of a shot from `f.hitDir`. This is right and it fixes the wrong lean of round 3. But no world
  code sets the field yet, and DDC 8.1 does not name it. Two things can go wrong later. A trap calls `hit(g, 0)`: if the
  world keeps the old value, the body leans by the last shot. If the replay row has no `hitDir`, the replay uses the old guess, so
  a lean can differ from the live one.
- Fix: no code change here. Add `hitDir` to the DDC decisions log: `hit(g, dir)` always writes it, also 0, and the replay row has it.

### 2. Minor: Taper still dips into the floor for a tick near the ground
- Where: `src/hero/lantern/motion.js`, `step`, `if (airborne) shiftY -= Math.max(0, over)`.
- What: this is round 3 finding 3, still open. When a win starts in the tick of a jump, the holder ring is 2.5 px under the
  floor for one tick. A hit just before a landing gives up to 4.0 px with the fall gravity of 42 that T-200 brings. The other
  three creatures have 0 px. The real world runs had 0 px on the ground.
- Fix: limit the move down to the height of the feet over the last floor, or accept it in the log.

### 3. Minor: the long light with reduceFlashing still has no log line
- Where: `FLARE_HOLD_REDUCED` in `src/hero/lantern/motion.js`; DDC 4.3, 4.4 and section 11.
- What: this is round 3 finding 1. One base shot keeps the shooter lit for about 1.35 s with the setting on, and 0.4 s with it
  off. The 0.8 Hz rule causes it. The code choice is safe, but T-203 can read it as a bug, and it changes how long a rival shows.
- Fix: the orchestrator adds one line to the decisions log. No code change.

## Round 3 findings
| Round 3 | Now |
|---|---|
| 1. Long light with reduce on | Open, see finding 3 |
| 2. Second quirk at the same time for small seeds | Fixed. Seeds 0 to 8 give a second quirk from 15.2 to 20.9 s |
| 3. Taper dips into the floor | Open, see finding 2 |
| Code 1. Wrong lean in a full stop | Fixed. 90 hits per creature and setting in the real world, 0 wrong leans |
| Code 2. Bonkle drops at the end of its light show | Fixed. Largest drop is 0.010 u in a tick |

## Checked and good
- `npm test`: 23 files, 380 passed. The T-202 test file alone: 50 passed. A Vite build to a scratch folder passed.
- Real world with a stub renderer: 3 maps, 3 seeds, 60 s each, reduce off and on, all four creatures, frozen states. I worked out
  the event bits from the world state, because no code sets `ev` yet. Results: no NaN, all eight moments, widest pose 4.00 px
  and tallest 4.04 px over the hit box, 0 px under the floor on the ground, on a ladder and in a knockout, knockout travel 4.51 px
  at most. The face light rises 3 times in a second at most, and once with reduce on.
- `reset()` gives the rest pose back from eight event mixes at 1, 5, 20 and 60 ticks. Only the flicker of Taper's flame differs,
  by design. The same steps after `reset()` give the same pose, with no difference.
- The 0.001 s step that `resetRound` makes works: with the respawn bit the creature stands at the new place, with no streak.
- Failure paths: missing fields in the fighter, a bad seed (NaN, text, negative, very large), and an unknown personality or joke
  id (clear error text).
- Turning reduceFlashing on in the middle of a win gives no light jump.
- Match win 1.6 s, menu win 2.4 s (both plus one tick).
- No regression in the game: no file in `src/` outside the lantern folder imports the new modules.

## Notes for later WPs, no action here
- T-203: the winner needs the respawn bit at a new round. Without it the win pose goes on.
- T-208: keep the fixed 60 Hz clock. Fizz gives NaN at steps of 0.1 s, Taper at 0.25 s. Steps up to 0.066 s are fine.
- `vite.log` in this folder still has 4 network address lines ([REDACTED]). Git ignores it. Do not add it by force.

## Not checked
- `harness/research/` does not exist in this checkout, so there was no audit list to walk.
- Save, network, data loading and back stack do not apply: the module has none of them.
- No browser run: no game screen uses the module yet (T-203 wires it).
