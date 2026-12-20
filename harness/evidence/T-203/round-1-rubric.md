# T-203 round 1: visual rubric

Verdict: **pass**. 0 blockers, 0 majors, 7 minors. Rubric average **2.75** (12 items scored), no item at 0, every scored starred item at 3.

## What was judged
- The builder's renders: `taper-bonkle-sheet.png`, `lug-fizz-sheet.png` and the three full screens.
- Own renders from the running game (fixed 60 Hz clock, 844 x 390, 2 x): lit, dark, 24 ticks after a shot, run, jump, and a round that the bot wins.
  `round-1-rubric-taper-bonkle.png`, `round-1-rubric-lug-fizz.png`, and with reduceFlashing `round-1-rubric-bonkle-taper-reduce.png`, `round-1-rubric-fizz-lug-reduce.png`.
- The source diff, `motion.js`, `buildLantern.js`, `rules.js`.
- Own run of `npm test`: 533 pass. Own production build into a temp folder: pass. 0 page errors in 4 browser runs.

## Rubric
| Item | Score | Why |
|---|---|---|
| T1 * Token compliance | 3 | Team and kin colours come from tokens and defs. One new inline colour (minor 4). Not deducted: `DESIGN.md` bans hex in scenes and UI, and the files in `src/tower` already hold their own art colours. No design lint exists, so this is by reading |
| T3 Colour discipline | 3 | Pale bodies, team colour only on the rim, the trailing band and bullets |
| V1 Coherence | 2 | One family in one light. Deduction: Lug's rim lines on the door (minor 3) |
| V2 Component reuse | 3 | Uses the shared rig, motion, rules, bead and weapon models. No second copy |
| M1 Motion presence | 3 | Run, jump, land, shoot, hit, knockout and win all show in the match |
| M2 Motion quality | 2 | Motion runs on the tick, with one win per round. Deduction: the bot can climb away during its win (minor 5) |
| M3 * Reduced motion | 3 | Judged as DDC 4.4: no white body frame, a team tint, a 6 tick flare. The rival is still easy to see. Forced on for the render (minor 6) |
| A2 * Contrast | 3 | Readout: Taper 9.40, Bonkle 9.70, Fizz 8.33, Lug 6.83 to 1. All are over the generic 3 : 1. Lug misses the DDC target (minor 1) |
| L1 Light and dark parity | 2 | Both rooms read well. Deduction: the own face is weak in the dark (minor 2) |
| P1 Performance | 3 | 180 draw calls at the start, the same as the old fighters. 5 point lights. Match programs 13 and 13, menu programs 5 and 5. The phone run is T-216 |
| R1 * No regressions | 3 | Same gameplay states for old and lantern on 3 maps. The old path still plays a whole match |
| U1 * Tests | 3 | 533 pass, 19 of them new |

Not applicable (no text, controls, screens, haptics or links in this WP): T2, T4, V3, H1, A1, A3, A4, C1, K1.

T-203 check for `taper,bonkle`: body 9.40 and 9.70 to 1 (7 needed), face 2.29 x and 2.21 x (1.5 needed), rim 2 px. Met.
Handoff check, Bonkle's face in a lit room: the ring reads well (luminance 0.79 on a body of 0.43).

## Findings
1. **minor, HANDOFF to T-206.** `src/hero/lantern/creatures.js:126`, `lug-fizz-browser.log`. Lug reads 6.83 : 1 two ticks after a shot. DDC 2.2 asks for 7 : 1.
   Fix: change Lug `trim` from `#b9c7b5` to `#ccd8c8`. By calculation the trim goes from 6.2 : 1 to 7.3 : 1 at the body lift of 0.5. Not rendered; measure it again and check the chroma rule.
2. **minor.** `src/tower/fighterView.js:26-40`, `b-dark` in all four sheets. The own creature's face is faint in the dark, the state a player sees most.
   Taper: face 0.59, body 0.44 luminance, so 1.3 x. The face is at the 0.6 x that DDC 4.3 asks for, but the body under `selfLight` is as bright as in a reveal.
   Fix: give `limitLight` a lower cap while `rig.state.dark` is true, for example 0.35 in place of 0.5. Not tried. It is no break of P4, which covers reveal frames only.
3. **minor, HANDOFF to T-206.** `src/hero/lantern/creatures.js` (Lug and Bonkle parts), `a-lit` in the sheets. Lug's team rim shows as thin broken lines on its door and frame. Bonkle has a team-colour arc beside its shine that competes with the ring.
   Fix: take the inner door, frame and shine parts out of the hull groups, so only the outline gets the rim.
4. **minor.** `src/tower/fighterView.js:47`. The dust colour `#e6ebf2` is written inline and is new in the repo.
   Fix: use `COLORS.text` (`#e8ecf4`) from `src/theme/tokens.js`, which is almost the same colour.
5. **minor, needs a decision.** `src/scenes/TowerScene.js` (world step in the `ko` phase), `w1` to `w3` in the sheets. When the bot wins, it goes on with its plan and climbs a ladder out of the picture while its win plays. The world did this before T-203, but now it hides the joke.
   Fix: give the winning bot empty input during the knockout. That changes gameplay states, so it must apply to old and lantern fighters alike. It can be its own small task.
6. **minor, HANDOFF, older than this WP.** `src/config/settings.js:72-86`. `normalizeSettings` drops `reduceFlashing`, so `TowerScene.js:139` always passes `false`. The lantern path is right, but no player can turn it on.
   Fix: add `reduceFlashing: false` to `DEFAULT_SETTINGS` and `reduceFlashing: coerceBoolean(source.reduceFlashing, fallback.reduceFlashing ?? DEFAULT_SETTINGS.reduceFlashing)` to `normalizeSettings`.
7. **minor, evidence only.** `browser.mjs:7`. The header says the script reads the light order on the pixels of the match canvas. It does not: `readout` uses `measureRig` in a separate scene without lights.
   My samples of the match pictures agree with the claim (Taper 2 ticks after its shot: face 1.00, body 0.44 luminance).
   Fix: remove the line, or add the pixel read.

## Seen, no finding
- The white hit spark covers the victim's face for about 5 ticks. The spark is older than this WP, and DDC P4 puts the hit flash first.
- The win reads 97 to 98 ticks from the knockout, about 1.62 s, against 1.6 s. It ends while the loser is still down.
