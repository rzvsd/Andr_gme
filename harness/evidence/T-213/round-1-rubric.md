# T-213 round 1, visual rubric

Result: FAIL. 0 blockers, 1 major, 7 minors. Rubric average 2.5 of 3, but one starred item (A4) is below 3.

How it was checked: all `try-1-*` pictures, the code of `src/ui/lanternCard.js`, the diff of `tests/menuLayout.test.js`,
and an own run in headless Chrome at 891x411 and 844x390 with every ready creature equipped. The builder and the
verifier only drew the props beside Bonkle. `tests/menuLayout.test.js`: 33 of 33 pass. Creature colours were not judged.

## Findings

1. **major, A4 and T4.** `src/ui/lanternCard.js:301` (`cardBox`), picture `round-1-rubric-taper.png`.
   When the player wears Taper, the flame runs into the frame on every lit prop card tested at 88 px and on the 225 px detail side (264 px is clear). On a GOLD card the gold edge
   cuts the flame and the red bead shows between the two edges. `cardBox` limits the picture by its width and height,
   but not by the arch, and the prop layout moves the creature 0.53 units to the left, under the curve.
   Measured: opaque still pixels over the 2 px brass frame, and over the gold edge zone (5 px), at 2 px per css px:

   | Card | Frame | Gold edge |
   |---|---|---|
   | Taper, lit prop card, 88 px | 8 to 9 | 45 |
   | Taper, lit prop card, 225 px, detail side | 59 | 152 |
   | Any creature with the cup, 48 px face, lit | 9 | 111 to 191 |
   | Bonkle, Lug, Fizz, lit prop card, 88, 225 and 264 px | 0 | 0 |
   | Own creature cards, all sizes | 0 | 0 |

   Fix: limit `unit` by the arch for prop cards (for example a height divisor near 3.1 for them), and take the width
   limit from inside the gold edge (`r.width - 10`, not `r.width - 4`). Draw Taper beside a prop in the evidence.
2. **minor, V1.** `src/ui/lanternCard.js:396` (`GLOW_LIGHT`), `try-1-browser-891-open-glow.png`.
   The GLOW light is five flat rings of 2 px each, with a step of about 15 colour levels. It reads as stripes, not as
   soft light. Fix: 10 or more strokes 1 px apart with a lower alpha each, and keep the total change at 0.15 or less.
3. **minor, C1 and T2.** `src/ui/lanternCard.js:271`. 13 ready cards put LIGHT IT UP: on its own line in muted grey.
   The others have it in white on the line of the rule. DDC 7.7 asks for one line. Two lines are fine at 11 px, but the
   colour must be the same. Fix: give the short line `COLORS.text` too.
4. **minor, V1.** `src/ui/lanternCard.js:74` (crate) and `:120` (cuckoo), `try-1-browser-891-props.png`.
   At 88 px the grey outline takes most of a detailed prop. The unlit crate is a scribble. At 264 px the crate posts have
   an outline on one side only. Fix: fewer inner parts in the crate (drop the inner posts or make them flush).
5. **minor, A2.** `src/ui/lanternCard.js:340`. On a MET card the dark shape has less contrast: rim to glass is 3.1 : 1 on
   plain glass and 1.9 : 1 at the middle of the amber light. All text passes (6.2 : 1 or more on the plate).
   Fix: lower the MET light from 0.22 to about 0.12; the tinted MET word already carries the tint.
6. **minor, handoff, T1.** `src/ui/lanternCard.js:13`. Two raw colours in a UI file; DESIGN.md allows colours only in
   `src/theme/tokens.js`, which T-213 does not own. Exact edit for the owner of that file: add
   `export const CARD = Object.freeze({ frame: "#d8c9a3", edge: "#e8cf7a" });` to `tokens.js` and import it here.
7. **minor, handoff, M1.** `src/ui/lanternCard.js:418` (`cardRig`). The rig does not know `turn`. If T-215 draws the live
   creature from turn 0.5, it stands at full width over a narrow card. Edit in T-215: pass `live: true` and draw the rig
   only when `turn` is 1.
8. **minor, handoff, doc.** DDC 7.7 says the gold edge has a chroma under 40, but `#e8cf7a` measures 45 in CIELAB.
   The code follows the hex. Correct the number in the doc.

## Banned card parts (DDC 7.7)
None seen: no energy or element icon, cost circle, attack or HP number, stat box, level star, rarity symbol, set number,
holo rainbow or 5 : 7 shape. The "24 / 52" on an unlit card is the progress count that DDC asks for, with its bar.
One brass frame on every card. GOLD and GLOW look the same in the grid, as DDC D-14 says.

## Rubric

| Item | Score | Why |
|---|---|---|
| T1 * tokens | 3 | All else from tokens. The two raw colours are a handoff (finding 6), not scored against this WP |
| T2 type | 2 | Three sizes, nothing under 11 px; finding 3 |
| T3 colour | 3 | One frame colour; tint only on MET; no accent used |
| T4 layout | 2 | Shelf floors line up; finding 1 |
| V1 coherence | 2 | Findings 2 and 4 |
| V2 reuse | 3 | `bar`, `label` and `rect` from the kit |
| V3 restraint | 3 | Three type sizes, no icons |
| M1 motion present | 2 | Turn, live win and GLOW light are there; finding 7 |
| M2 motion quality | 3 | 4 s period, 0.13 alpha change, grid still |
| M3 * reduced motion | 3 | Light at rest, nothing lost |
| A2 * contrast | 3 | All text pairs pass; finding 5 is a decorative shape |
| A4 * size and overlap | 1 | Text fits at every size and view; art crosses the frame (finding 1) |
| P1 performance | 2 | 23.9 MB at most, 0.26 s a still in software WebGL; not measured on a phone |
| R1 * no regressions | 3 | New file; no scene uses it yet |
| U1 * tests | 3 | New cases for shape, text, finish, light, cache and props; full suite 613 of 613 in the verifier log |
| C1 copy | 2 | Finding 3 |

Average 40 / 16 = 2.5. Not scored, because this WP has no such part: H1, A1, A3, L1, K1.
