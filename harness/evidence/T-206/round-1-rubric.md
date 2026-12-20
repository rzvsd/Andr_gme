# T-206 round 1: visual rubric

Result: **pass**. 0 blockers, 0 majors, 5 minors (3 of them are handoffs). Rubric average 2.79.

What I judged: the diff, all 8 moment sheets, both dark match pictures, both dev page pictures. I also drew the four
creatures again at hero size (170 px per unit, lit and dark), all ten knockout steps of Fizz, Lug as player 2, the four
tell marks alone on black, and the COMPARE and CRITTERS tabs of the dev page. Those pictures are not saved here.
I ran `audioMusic.test.js` and `versusHeroLayer.test.js` (73 pass) and `check.mjs` (0 failed). The full suite (613 pass)
and the build come from the verifier's logs. I did not run them again, and I did not listen to the sounds.

## What is right
- The team rim is clean now. The loose red lines on Lug's door, knob and posts and the arc at Bonkle's shine are gone
  (compare `harness/evidence/T-208/round-1-rubric-zoom.png`).
- Bonkle's face ring is a full ring at hero size, with no notch.
- The own face reads in the dark at 40 px. Match pictures: face over body 2.25 (Taper) and 2.18 (Lug), by the builder's
  measure. The rule is 1.5.
- Body colours: the nearest paint is 6.15 or more away for all four. Lug is 24.8 from the player 2 blue (rule 20).
- Dev page: no red readout. Highest IoU 0.65 idle and 0.55 run. The old directions still draw and measure.
- With reduceFlashing the hit is a tint, with no white frame, in the dark and in the light.

## Findings

1. **minor** (R1, DDC 6.1) `src/hero/lantern/voices.js:36` (`spark`), `match-dark-taper-fizz.png`
   - What: DDC 6.1 asks for the same mark area within 10 %. The lines of the spark mark overlap near the middle when the
     mark is small. Drawn area against the plain ring: 0.75 at the first frame of a step, 0.87 after 0.1 s, 0.93 after
     0.2 s, and 0.89 at the first frame of a landing. Ember and soot stay at 0.93 or more. The mark is brightest in
     these frames, so the fresh steps of Fizz show a little less than those of others. The test adds up line
     lengths, so it cannot see the overlap.
   - Fix: use lines that do not cross at r = 4 with a 1.2 px line. Example: 7 short ticks next to each other, each
     0.64 r high and 0.32 r apart (4.48 r of line, inside the same ripple). Then test the drawn area at r = 4 and
     r = 10, not only the length.

2. **minor** (DDC 1 rule 2) `src/audio/synthAudio.js:414`
   - What: the envelope peaks are equal, as the check asks, but the loudness is not. Loudest 50 ms
     (`try-1-verify-browser.log`): -22.4 dB (`puff`) to -17.7 dB (`creak`). The shots differ by 3.0 dB: Taper `puff` -22.4,
     Bonkle `tink` -19.4. A shot is a tell, so the shots matter most.
   - Fix: raise the `boost` of `puff` from 2.8 to about 3.6, so the four shots lie inside about 1.5 dB. Measure again.

3. **minor, handoff** (M2) `src/hero/lantern/motion.js:635` (not owned), `moments-large-lit.png` knockout cell
   - What: Fizz's smoke ring still looks like a square frame with thin corners. At knockout tick 72 it breaks into four
     thin dashes, because each puff shrinks in its own place. The builder notes say "the edit is in the handoff", but no
     file in this folder holds that edit.
   - Fix: give `motion.js` to a later WP. In the `s.ring` branch: `const out = 1 - smooth(u, 0.8, 1)`, multiply `r` and
     `thick` by `out`, raise the 1.08 in `long` to about 1.25 and the 0.05 in `thick` to about 0.07, and use
     `fade = 1` for a ring. Then the whole ring closes as one. I did not test these numbers.

4. **minor, handoff** (V1, DDC 9 C5) `src/hero/lantern/buildLantern.js:155` (`hullGeometry`, not owned)
   - What: at hero size and in the 3x match picture, the sides of Lug's lid and foot have no team rim. The T-208 picture
     shows the same at the lid, so this WP did not cause it. At 40 px the outline reads as closed. Likely cause:
     `computeVertexNormals` weighs by face area, so on a flat box the hull grows up and down and hardly to the side.
   - Fix: build the hull normals with one equal weight per face direction, not by area. T-210 or a later rig WP.

5. **minor, handoff** (docs) `harness/DESIGN-DIRECTION-CHARACTERS.md` section 2.1, starters table
   - What: the table still holds the old colours.
   - Fix: body: Bonkle `#eff7dc`, Lug `#dee9fb`, Fizz `#f4e7cc`. Lug trim `#c9d3e6`. Fizz head `#f1e0a4`. Contrast row:
     9.4, 9.7, 8.8, 8.8. Face over body row: 2.29, 2.22, 2.48, 2.48. Log it as a decision in section 11.

## Rubric (gates.md section 2)

| Item | Score | Note |
|---|---|---|
| T1 * tokens | 3 | Colours are only in the creature data. The mark uses the token colours of the ripple |
| T3 colour discipline | 2 | All rules hold. Lug is now a cool blue grey, so a blue player 2 rim stands out less than a red one |
| V1 coherence | 2 | Findings 3 and 4 |
| V2 reuse | 3 | The dev page draws the game's data, rig, motion and light. The copied data is gone |
| V3 restraint | 3 | No inner outlines left |
| M1 motion presence | 3 | Eight moments for all four |
| M2 motion quality | 2 | Finding 3 |
| M3 * reduced motion | 3 | Four reduce sheets: no white frame, the faces stay clear |
| A2 * contrast | 3 | Glow 8.75 : 1 or more on each body, Lug trim 7.21 : 1 |
| L1 light parity | 3 | Lit and dark sheets both read |
| P1 performance | 3 | 8 to 10 draw calls, 4,096 triangles at most, one uniform more per rig |
| R1 * no regressions | 3 | Other fighters keep their sounds and the plain ripple (tests) |
| U1 * tests | 3 | 613 pass, 9 new cases. Finding 1 names one weak measure |
| C1 copy | 3 | No new player text |

Average 39 / 14 = 2.79. No item at 0, every starred item at 3.
Not in this WP, so not scored: T2, T4, H1, A1, A3, A4, K1 (no new screen text, layout, control or link).
