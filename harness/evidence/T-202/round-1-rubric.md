# T-202 round 1: visual rubric review

Result: **fail**. 0 blockers, 5 majors, 3 minors. Rubric average 2.42. Starred items M3 and U1 are under 3.

What I judged
- The 8 renders in this folder, the diff, `try-1-notes.md`.
- My own renders from a copy of `sheet.html` (scratch folder, own server on 5188, stopped after): 10 run frames for
  all four creatures (ticks 30 to 57), 11 frames of Bonkle's quirk, knockout frames without the guide boxes.
- My own numbers from Node on the real rig and motion (60 ticks per second).
- `npx vitest run tests/versusHeroLayer.test.js`: 36 passed. I did not run the full suite or the build.

## Findings

### 1. Major: the reduced hit tint can pulse at 4 Hz (C9, M3)
- Where: `src/hero/lantern/motion.js:651`, `:765`.
- What: each hit restarts the 8 tick tint. The white flash has a gap limit, the tint has none. The base gun can
  shoot every 15 ticks (`towerWorld.js:293`, cool 0.25 s). I ran hits at ticks 5, 20 and 35 with `reduce: true`.
  The body channel of the team colour (red for P1, blue for P2) goes 0.47, 0.21, 0.47, 0.21, 0.47. That is 55 % of
  its range, 3 times in half a second. DDC 4.4 says: none faster than 0.8 Hz with the setting on.
- Limits: luminance changes less than the channel. 3 hits end the life, so the burst is 3 pulses long.
- Fix: do not let the tint fall and rise again inside 75 ticks. For example keep it up between close hits, as
  `FLARE_HOLD_REDUCED` does for the flare.

### 2. Major: the flash test cannot see finding 1 (U1)
- Where: `tests/versusHeroLayer.test.js:789`.
- What: the body log reads only `emissive.g`, and the fighter is always team 0 (red). The red tint hardly moves
  green. The script with hits every 11 ticks passes while red pulses.
- Fix: log all three channels, for both teams. The case must fail on the present code.

### 3. Major: Lug slides when it runs (C7, C8, M1)
- Where: `src/hero/lantern/motion.js:61` (slab `stepBob: 0.01`); `moments.png` row 3, idle against run and run+.
- What: the run frames look the same as idle. Measured at full speed: lean 0, bob 0.40 px, and the feet come out of
  the body by 1.24 px at most. Bonkle has 2.39 px of bob and 6.12 px of foot. DDC 4.2 asks for feet or a step bob
  and no slide.
- Fix: give Slab a run that reads at 40 px inside motion.js. For example a heavy stomp bob of 1.5 to 2 px, or a side
  to side rock on each step. Keep the run lean at 0. Add a test for a minimum run movement per creature.

### 4. Major: Bonkle's quirk does not read as a tap on its glass (C8)
- Where: `src/hero/lantern/motion.js:219` (`tapGlass`); `quirk.png` row 2.
- What: the hands only move away from the body and back to rest. The front hand never reaches the glass. In the
  render a small dot moves beside the ball and nothing else changes. DDC 6.2 asks for a tap on its own glass.
- Fix: bring the front hand in front of the glass, let it touch the ball twice, and make the body answer each tap
  with a clear wobble.

### 5. Major: the knockout smoke is coloured balls, not pale smoke (C8, T3)
- Where: `src/hero/lantern/motion.js:559` and `:943`; `ko.png` and `ko-dark-reduce.png`, rows 1 and 4, ko 52 to 80.
- What: Fizz should puff a pale smoke ring (DDC 6.4). The render shows 4 balls, blue and grey, with no ring shape.
  Taper should give one smoke wisp (DDC 6.1). The render shows red and amber balls at the tip of the fallen candle,
  which can read as blood drops. The beads keep their team and kin colours.
- Fix: while `s.smoke > 0`, blend the bead instance colours to one pale grey, and put them back after. Make the ring
  flatter and wider, with puffs that touch, so it reads as a ring at 40 px.

### 6. Minor: Lug's hit lean leaves the allowed box (C2)
- Where: `src/hero/lantern/motion.js:809`; test limit at `tests/versusHeroLayer.test.js:690`.
- What: the body zone reaches 4.72 px past the hit box on each side. The rule is 4 px. The test allows 5 px. The
  builder notes say this openly. The other three stay at 3.99 px or less.
- Fix: squeeze the width a little during the lean, then set the test back to 4 px plus a small rounding value.

### 7. Minor: the wide face state only gets taller (C8)
- Where: `src/hero/lantern/motion.js:930`; `win.png` row 2.
- What: only `scale.y` changes. Bonkle's ring becomes a tall oval. DDC 4.2 says marks at 130 %.
- Fix: scale x as well for `wide`, about the centre of each mark. Keep squint as height only.

### 8. Minor: Taper shows a jump stretch of 1.135, not 1.20 (C7)
- Where: `src/hero/lantern/motion.js`, `stretchAir`; `try-1-notes.md`.
- What: the DDC stretch number and the DDC box limit cannot both hold for a body this tall. The code picks the box
  limit, which is the right order.
- Fix: no code change. The orchestrator can log the exception in the DDC decisions log.

## Rubric (gates.md section 2)

| Item | Score | Reason |
|---|---|---|
| T1 * Token compliance | 3 | No raw colour in the diff; motion numbers sit in named tables |
| T3 Colour discipline | 2 | Finding 5 |
| V1 Coherence | 2 | Reads as the T-68 family; findings 5 and 7 |
| V2 Reuse | 3 | Uses the rig, RULES and EV; no second rig |
| M1 Motion presence | 1 | Findings 3 and 4 |
| M2 Motion quality | 2 | DDC numbers hold except findings 6 and 8 |
| M3 * Reduced motion | 2 | Judged as reduceFlashing (DDC 4.4), the only such setting in `src`. White frame, ramp, disco and blink are right; finding 1 |
| A2 * Contrast | 3 | Reveal still drives the T-68 levels (face 1.7 x, body lift 0.5); dark renders keep the light order. I did not measure 2.2 again |
| P1 Performance | 3 | No object or array made in `step`; about 170 bytes of temporary numbers per step by the builder's own profile |
| R1 * No regressions | 3 | New modules only; the older cases in the file pass |
| U1 * Tests | 2 | All pass, but finding 2 and the loose limit in finding 6 |
| C1 Copy | 3 | No player text; comments are plain |

Not applicable here: T2, T4, V3, H1, A1, A3, A4, L1, K1 (no screen, text or control in this WP).
Average: 29 / 12 = 2.42. No item at 0. The pass rule fails on M3 and U1.

## What works
- Run, jump, land, shot and hit are clear in Taper, Bonkle and Fizz, also at match size.
- Taper's fall, Bonkle's spin and Lug's closing door read well as jokes.
- With the setting off, white frames keep their 20 tick gap and the flare stays at 3 rises per second or less in tests.
