# T-213 round 2, visual rubric

Result: PASS. 0 blockers, 0 majors, 4 minors (2 are handoffs). Rubric average 2.8 of 3, no item at 0, every starred item at 3.

How it was checked: the code of `src/ui/lanternCard.js`, the diff of `tests/menuLayout.test.js`, and two own runs in
headless Chrome at 891x411 and 844x390, 2 px per css px, on an own server. The pictures are in the scratchpad.
One run is the `browser.mjs` of this folder (0 failed). The other draws the prop cards beside every creature.
Suite: 621 of 621, and 41 of 41 in the owned file (verifier logs of try 2). Creature colours were not judged.

## Round 1 findings
| Round 1 | Now |
|---|---|
| 1, major: Taper's flame over the frame of prop cards | Fixed. 320 stills (4 creatures, each prop and creature, 48, 88, 225 and 264 px): 0 pixels past the inside of the gold edge |
| Code review 1, major: the live win leaves the card | Fixed. 4 creatures, 225 and 264 px, 50 samples over 150 frames, both views: 0 rig pixels past the inside of the gold edge |
| 2: GLOW light in stripes | Fixed. 11 strokes, about 7 colour levels a step (15 before); it reads as soft light. Most change 0.126 of alpha; 0 with reduceFlashing |
| 3: LIGHT IT UP in grey | Fixed. Both lines use the text colour |
| 4: crate hard to read | Fixed. Two bands and one brace, readable at 88 px, also unlit |
| 5: MET light too strong | Better, see finding 3 |
| 6 and 8: handoffs | Still open, findings 4 and the note under it |
| 7: the rig does not know the turn | The comment on `cardRig` now says when to draw it. Enough for T-215 |

## Findings
1. **minor, T4.** `src/ui/lanternCard.js:311` (`cardBox`). The base plate is 1 css px higher on a card with a title of two
   lines. Measured on one shelf of 88 px cards: 193 device px for BIG HONK and CUCKOO, 191 for NIGHT MUG and TIRED CLOCK.
   `twoRows` counts a title row (15) and a small row (14), but two title rows are 30. The comment says one height.
   Fix: for a grid card use `rows[0].h * 2`.
2. **minor, T4.** `src/ui/lanternCard.js:313`. An unlit card with a count draws its creature smaller and higher than the
   card beside it. Unlit Taper is 49 css px tall on BIG HONK and 39 on DEPOT, and his feet are about 15 px higher. On a
   shelf that mixes both, the floor line and the size jump. Nothing overlaps and the count is clear.
   Fix: give every unlit grid card the same 19 px, or put the count on the plate in place of the family row.
3. **minor, A2.** `src/ui/lanternCard.js:354`. On an opened MET card the rim of the dark Taper has 2.7 : 1 to the amber
   light behind it; on plain glass it is 3.1 : 1. It is a shape, not text, and the MET word carries the fact.
   Fix: 0.08 in place of 0.12.
4. **minor, handoff, T1.** `src/ui/lanternCard.js:13`. Two raw colours outside `src/theme/tokens.js`, which T-213 does not
   own. Exact edit for the owner of that file: add
   `export const CARD = Object.freeze({ frame: "#d8c9a3", edge: "#e8cf7a" });` to `tokens.js` and import it here.
   Note for the doc owner: DDC 7.7 says the gold edge has a chroma under 40, but the hex it names measures 45.

## Banned card parts (DDC 7.7)
None seen: no energy or element icon, cost circle, attack or HP number, stat box, level star, rarity symbol, set number,
holo rainbow or 5 : 7 shape. "0 / 52" is the progress count that DDC asks for. One brass frame on every card.

## Rubric
| Item | Score | Why |
|---|---|---|
| T1 * tokens | 3 | All else from tokens; finding 4 is a handoff, not scored here |
| T2 type | 3 | Three sizes, 11 px or more, one colour for the rule |
| T3 colour | 3 | One frame colour; tint only on MET; no accent used |
| T4 layout | 2 | Findings 1 and 2 |
| V1 coherence | 2 | Soft light and clean props; at 88 px the grey outline is still thick on the cup and the bucket |
| V2 reuse | 3 | `bar`, `label` and `rect` from the kit |
| V3 restraint | 3 | Three type sizes, no icons |
| M1 motion present | 3 | Turn, live win, GLOW light |
| M2 motion quality | 3 | 4 s period, change under 0.15, grid still |
| M3 * reduced motion | 3 | Light at rest, nothing lost |
| A2 * contrast | 3 | All text 6.1 : 1 or more on the plate; finding 3 is a shape |
| A4 * size and overlap | 3 | 1264 texts in both views stay in the card; art stays inside the gold edge |
| P1 performance | 2 | 23.84 MB and 22 stills at most; the time of a still is not measured on a phone |
| R1 * no regressions | 3 | No scene uses the file yet |
| U1 * tests | 3 | New cases step the real win of each creature and check the points against the arch |
| C1 copy | 3 | Rule, count and hints read well |

Total 45 / 16 = 2.8. Not scored, because this WP has no such part: H1, A1, A3, L1, K1.
