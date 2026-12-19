# T-202 round 1: behaviour review

Result: **fail** (0 blockers, 1 major, 4 minor). Score: **4.3 / 5**.

## Findings

### 1. Major: with reduceFlashing the hit tint can pulse at 4 Hz
- Where: `src/hero/lantern/motion.js:651` (the tint branch), `tests/versusHeroLayer.test.js` `lightLog`.
- Wrong: the white flash has a gap (`WHITE_GAP`, 20 ticks). The tint has no gap. Each hit starts it again.
- Reach in the game: the fire cool-down is 0.25 s (`f.cool = 0.25` in `towerWorld.js`), and a fighter has 3 hp. Three shots in a row can give hits at ticks 5, 20 and 35. My probe with those hits: the tint rises at 5, 20 and 35 (4 Hz). With the setting off the same hits give only 2 white flashes. So the safe setting pulses more often than the normal one.
- Rule: DDC 4.4 says no light change over 50 % faster than 0.8 Hz with the setting on.
- The check of the task also fails: with hits every 11, 15 or 18 ticks the tint rises 4 to 6 times in a second (`try-1-verify-tint.log`). The game cannot reach that count today, because of the 3 hp.
- The repo test misses it. `lightLog` reads only the green channel of the body. The tint is mostly red or blue. The tint is recorded, but its rises are not counted.
- Fix: give the tint its own gap (75 ticks or more between two starts). Count the rises of `tint` and of all three body channels in both flash tests.

### 2. Minor: Bonkle's win ends with a jump in light when reduceFlashing is on
- Where: `src/hero/lantern/motion.js:113` to `115` (`lightShow`) and the end of the win at `:634`.
- Wrong: the face light goes from 0.76 to 1.25 in one tick in the match, and from 0.76 to 1.30 in the menu (tick 102 in my probe). It happens on every Bonkle win. The shot flare has a 6 tick ramp for this reason.
- Fix: with the setting on, ease `mul` back to 1 over some ticks, or keep the calm level until the flare has faded.

### 3. Minor: `apply` before the first `step` draws nothing
- Where: `src/hero/lantern/motion.js:421` and `:901`.
- Wrong: both pose arrays start at 0. `apply` then sets the squash scale to 0, 0, 0, so the creature is invisible. A fixed 60 Hz clock on a 120 Hz phone can draw a frame before the first tick (menu layer, `snapshot()`).
- Fix: fill the arrays with the rest pose in `createMotion`, or write in the header that one `step` must come first.

### 4. Minor: one `step` with dt 0 breaks the trailing part until the next respawn
- Where: `src/hero/lantern/motion.js:544` and `:545`.
- Wrong: `0 / 0` gives NaN in the bead speed. The beads stay NaN on all later ticks. `reset` or a respawn repairs them. The world ticks at a fixed 1/60 s today, so no known caller does this.
- Fix: return `out` early when `dt` is 0 or less.

### 5. Minor: Taper's jump stretch is 1.135, not 1.20
- Where: `src/hero/lantern/motion.js:522` and `:778`.
- Wrong: the hit box limit cuts the number of DDC 4.1. The builder notes say so, but the direction doc does not.
- Fix: no code change needed. The orchestrator adds a line to the DDC decisions log.

## Checked and good
- No regression in the game: nothing in `src/` imports `motion.js` or `rigState.js` yet. The WP changed no game file.
- `npm test`: 23 files, 310 passed (my own run). I did not run the build again; the verifier log shows it passed.
- Hit lean goes with the push: from the front, from behind, standing and running, both facings.
- Knockout in the air: lands, no NaN, ends in the knockout pose.
- Respawn from a knockout: back to rest, no slide, no bead streak.
- `rigStateOf` accepts a fighter with no `ev` field, as the world is today.
- dt of 1/30, 1/20 and 1/10 s: no runaway springs; the lean stays at 12 degrees or less.
- Cost: about 4 to 7 microseconds per `step` on this PC.

## Not checked
- `harness/research/` does not exist in this checkout, so I had no audit list to walk.
- Save, network and back stack do not apply: the module has none of them.
- No browser run: no game screen uses the module yet (T-203 wires it).
