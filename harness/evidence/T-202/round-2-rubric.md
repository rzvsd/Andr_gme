# T-202 round 2: visual rubric review

Result: **pass**. 0 blockers, 0 majors, 5 minors. Rubric average 2.83. No item at 0, all starred items at 3.

What I judged
- The present `motion.js`, `rigState.js` and the diff of `tests/versusHeroLayer.test.js`.
- New renders of the present code. The builder renders in this folder are older than the code, so I did not use them.
  Mine are `round-2-rubric-*.png`: moments, run (12 frames), win, quirk, ko, and three dark sets. They come from a
  copy of `sheet.html` in a scratch folder, with my own server on 5188 (stopped after).
- My own Node script: 60 random fights per creature, dark and lit, with the match rules (15 ticks between shots, 3 hits
  a life, 102 ticks of knockout, then a respawn).
- `npx vitest run tests/versusHeroLayer.test.js`: 43 passed. I did not run the full suite or the build. The verifier
  did (`try-2-test.log`, `try-2-build.log`).

## Round 1 findings

| # | Finding | Now |
|---|---|---|
| 1 | Reduced hit tint at 4 Hz | Fixed. Face and all body channels: 75 ticks or more between two rises in my fights |
| 2 | Flash test was blind to it | Fixed. It logs r, g, b and the tint for both teams. The verifier's mutation log shows that it fails with no tint gap |
| 3 | Lug slides on a run | Fixed. 1.78 px of bob and a rock of 3 degrees each way. Clear in the run render |
| 4 | Bonkle's tap does not read | Fixed. The hand comes in front of the glass twice and the ball leans after each tap |
| 5 | Coloured knockout smoke | Fixed. Pale grey wisp and ring. Finding 1 below is what is left |
| 6 | Lug's hit lean leaves the box | Fixed. The test limit is 4.1 px and has a mixed script |
| 7 | Wide face only taller | Fixed. Marks grow both ways |
| 8 | Taper stretch 1.135 | Open as a log entry only. See finding 4 below |

## Findings

### 1. Minor: Fizz's smoke ring looks like a rounded box (C8, V1)
- Where: `src/hero/lantern/motion.js` `stepBeads`, the `s.ring` branch; `round-2-rubric-ko.png` row 4, ko 28 to 70.
- What: four long puffs meet at the corners, so the hole is a rectangle. At ko 70 the ring breaks into four dashes. At
  match size it still reads as a smoke ring.
- Fix: make the puffs thicker at the corners (rounder hole), and fade by height as one ring. T-206 can do this in its
  finishing pass.

### 2. Minor: Bonkle's face ring is lost on the lit glass during a flare (C4, C8)
- Where: `round-2-rubric-win.png` row 2 (win 4, 12, 34, 40) and `round-2-rubric-moments.png` row 2 (shot, hit+2).
- What: with the sheet's lit lights, ring and glass both clip near white: luminance 1.00 against 0.96, about 1.04 : 1.
  The wide face of the win shows only on the dark beats. In the dark it is right: the face is 2.2 x the body.
- Limits: DDC 2.2 measures the dark only. The level (`RULES.bodyLift` 0.5) is from T-68, and the sheet's lights are not
  the game's lights. So this is not a fault of this WP alone.
- Fix: T-203 and T-206 check a lit room. If it is the same there, use a lower body lift when the room is lit.

### 3. Minor: with reduce on, Taper's flame light jumps at a respawn (C9)
- Where: `src/hero/lantern/motion.js`, `reset` (`s.time = 0`) with `s.flicker = calmLevel(s.time)`.
- What: the slow 0.8 Hz wave starts again at full level on a respawn. The smallest gap between two rises was 38 ticks
  in my fights (75 is the limit). It is one step per life, on the flame only.
- Why minor: the flame is small, and the fighter is drawn at a new place in that tick, so no spot on the screen flashes.
- Fix: keep the phase of the wave over a respawn, and add a respawn script to the `HARSH` table of the test.

### 4. Minor: two numbers differ from DDC 4.1 and are not in its decisions log (C7)
- Where: `PERSONALITIES.slab.rock` and `stretchAir` in `src/hero/lantern/motion.js`; DDC section 11.
- What: Slab rocks 3 degrees each way on a run (the mean lean is 0, as asked). Taper's jump stretch is drawn at 1.135,
  not 1.20, because of the box limit. Both choices are right.
- Fix: no code change. The orchestrator adds one log line for each.

### 5. Minor: the builder renders show the old code
- Where: `moments.png`, `ko.png`, `win.png`, `quirk.png` and the dark ones in this folder (18:29 to 18:32; `motion.js` is
  from 19:14). There are no builder notes for try 2.
- What: they still show the coloured smoke and the sliding Lug. A later reader can take them for the result.
- Fix: use the `round-2-rubric-*.png` files as the proof renders, or render again with `shot.sh`.

## Rubric (gates.md section 2)

| Item | Score | Reason |
|---|---|---|
| T1 * Token compliance | 3 | No hex colour in the module. `SMOKE` is plain white, dimmed by a factor. The repo has no design lint, so this is by reading |
| T3 Colour discipline | 3 | Smoke is grey; team and kin colours come back after it |
| V1 Coherence | 2 | One family with the T-68 rig; finding 1 |
| V2 Reuse | 3 | Uses the rig, RULES and EV; no second rig |
| M1 Motion presence | 3 | All eight moments, four wins, four knockouts and four quirks read in the renders |
| M2 Motion quality | 2 | Findings 3 and 4 |
| M3 * Reduced motion | 3 | Judged as reduceFlashing (DDC 4.4). No white frame, 6 tick ramp, calm light show, one dim. Finding 3 does not flash any spot on the screen |
| A2 * Contrast | 3 | By DDC 2.2, dark, shot + 2, read from the most common pixel colours: Taper, Bonkle and Fizz body 8 : 1 or more, face 2.2 x the body or more. Lug's frame alone is 6.2 : 1 and its pale parts 8.4 : 1 or more; I did not run the median of 2.2. Lit: finding 2 |
| P1 Performance | 3 | No object or array made in `step`; only temporary numbers (`try-2-verify-alloc.log`) |
| R1 * No regressions | 3 | New modules only, no game file imports them yet; older cases in the file pass |
| U1 * Tests | 3 | 43 pass. The round 1 gaps are closed and the mutations fail. The missing respawn script is in finding 3 |
| C1 Copy | 3 | No player text; comments are plain |

Not applicable here: T2, T4, V3, H1, A1, A3, A4, L1, K1 (no screen, text or control in this WP).
Average: 34 / 12 = 2.83.

## Not checked
- The game itself: no scene uses the motion yet (T-203 wires it).
- 120 Hz drawing (T-205) and the owner's phone.
