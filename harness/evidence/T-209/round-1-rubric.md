# T-209 round 1: visual rubric

Verdict: **fail**. 0 blockers, 1 major, 5 minors (2 of them handoffs). Rubric average **2.71** (17 items scored).
No item at 0. One starred item (A2, contrast) is at 2, so the rubric does not pass. The fix is one word.

## What was judged
- The diff of the four owned files, the DDC (6.8, 8.3, 9), `DESIGN.md`, the builder notes and the verifier report.
- The builder's and the verifier's renders at 891x411 and 844x390. I made no new renders.
- Contrast read from the pixels of those renders (tile fill against the brightest pixel of the text).
- Own run: `npx vitest run tests/menuLayout.test.js tests/tokens.test.js tests/progress.test.js`, 137 passed. I did not
  run the full suite or the build. The verifier did (586 passed, build exit 0).

## Findings

### 1. Major: the name on a locked tile is too faint (A2, starred)
- Where: `src/scenes/LockerScene.js:160` (`name`, locked branch `COLORS.dim`); `try-1-browser-844-heroes.png`,
  `try-1-browser-844-hero-locked.png`, `try-1-browser-844-colour-locked.png`, `try-1-browser-891-30-page-2.png`.
- What: the name is 11 px text, so it needs 4.5 : 1. Measured: 3.06 and 3.07 : 1 on a normal locked tile, 2.85 : 1 on the
  locked tile the player has just tapped. A locked tile is not a disabled control: a tap shows the item.
- The colour choice is older than this WP. But the WP rewrote this line, and paging makes it matter more: in the render
  with 30 creatures, page 2 has 12 locked names and no bright one.
- Fix: `color: unlocked ? COLORS.text : COLORS.muted`. That gives 6.09 : 1, and 5.67 : 1 on the tapped tile. The lock, the
  faded dot and the count still show that the tile is locked. The lock glyph can stay `COLORS.dim`.

### 2. Minor: the lock line has uneven gaps (T4)
- Where: `src/scenes/LockerScene.js:202-213` (`creatureLock`, `starPrice`); `try-1-browser-891-30-page-2.png`,
  `try-1-verify-844-lug-beanie-coral.png`.
- What: the lock and the star sit at fixed offsets from a centred number. The lock almost touches `24 / 40` but stands far
  from `2 / 3`. The same happens with `9` and `180` stars. Side by side on one page the lines look unaligned.
- Fix: measure the text and centre lock, gap, text (and star) as one group with a fixed 6 px gap.

### 3. Minor: a preview stays on the stage after the page turns (T4, R1)
- Where: `src/scenes/LockerScene.js`, `turnPage`; `try-1-browser.log`, "page 3, then round to page 1 and back".
- What: after a tap on FAKE15 on page 2, page 3 still shows FAKE15, its rule and its count on the stage. No tile on that
  page is marked, so the stage and the grid do not match. A tab change does clear the preview.
- Fix: `this.preview = null;` in `turnPage`, as in `setTab`.

### 4. Minor: OWN COLOUR and MINT look the same (T3)
- Where: `src/scenes/LockerScene.js`, `paintSwatch`; `try-1-browser-844-colour-locked.png`, first two swatches.
- What: the swatch of OWN COLOUR is the creature's own body colour. The verifier measured delta E 2.95 to MINT on Lug and
  3.04 on Bonkle. DDC 6.8 asks for 6 between paints, but it measures only the shared `#f4f1e2`. MINT costs 9 stars, and a
  Bonkle or Lug player sees almost no change.
- The code follows the hexes of the DDC, so this is a decision for the direction doc, not a fault of the builder.
- Fix: the orchestrator picks one: a stronger MINT hex in DDC 6.8 and `PAINTS`, or new body colours for Bonkle and Lug in
  `creatures.js` (T-206). Measure both rules again after it.

### 5. Minor, HANDOFF: the CAPS tab still says HAT (C1)
- Where: `src/ui/itemNames.js:6` and `:11`, not owned; `try-1-browser-844-caps.png`.
- What: the first tile on the CAPS tab reads OWN HAT. Home and Result also say NEXT: HAT and NEW HAT.
- Fix: `hat: "CAP"` in `KIND_NAMES`, and `"OWN CAP"` in place of `"OWN HAT"`. BUCKET HAT and TOP HAT are names and can stay.

### 6. Minor, HANDOFF: two small glyph helpers live in the scene (V2)
- Where: `src/scenes/LockerScene.js`, `disc` and `chevron`.
- What: the other glyphs (lock, star, speaker) are in `src/ui/uiKit.js`. The Lantern Book (T-215) pages too and will need
  the same arrow.
- Fix: when a WP owns `uiKit.js`, move `chevron` there as `chevronGlyph`. No change now.

## Rubric (gates.md section 2)

| Item | Score | Reason |
|---|---|---|
| T1 * Token compliance | 3 | No raw colour or font in the diff. Type sizes are written as numbers like the rest of the kit, and all are on the scale (11, 12, 16). There is no design lint, so this is by reading |
| T2 Typography | 3 | Chakra Petch for the name and DONE only, Inter for the rest, nothing under 11 px |
| T3 Colour discipline | 2 | The accent marks only the selection, ON, NEW and DONE. Finding 4 |
| T4 Layout and rhythm | 2 | One grid, 8 px gaps, tabs and tiles share the left edge. Findings 2 and 3 |
| V1 Coherence | 3 | Reads as the same screen family as Home and the old Locker |
| V2 Component reuse | 2 | Uses `panel`, `button`, `roundIcon`, `label`. Finding 6 |
| V3 Density and restraint | 3 | One filled button. Two lines per tile. The arrows hide when one page is enough |
| M1 Motion presence | 3 | Press feedback on tiles, tabs and both arrows. The creature idles on the stage |
| M2 Motion quality | 3 | Only the press tokens of the kit. No new timer |
| M3 * Reduced motion | 3 | The WP adds no motion. The setting itself is a known handoff in T-216 |
| A1 * Touch targets | 3 | 48 px or more and 8 px gaps in the 891x411 design box, which is the rule of `DESIGN.md`. At 844x390 this is 45.5 css px, over the 44 pt limit |
| A2 * Contrast | 2 | Finding 1. The ring is good: 14 : 1 or more between the dark gap and every paint |
| P1 Performance | 3 | One live rig. No new per-frame work of note |
| R1 * No regressions | 3 | Caps and paints work on all four creatures, locked items preview, DONE goes home, 0 page errors. Finding 3 loses nothing |
| U1 * Tests | 3 | New cases for pages, taps, rules, paints and ring. 6 of 6 breaks are caught |
| C1 Copy | 2 | `LIGHT IT UP:` and the real rule replace `UNLOCKS AT ?`. Finding 5 |
| K1 Linking | 3 | BACK and DONE lead home. Every locked tile opens its rule |

Not applicable: H1 (no haptics), A3 and A4 (canvas game, no semantics tree and no system font scale), L1 (one theme).
Average: 46 / 17 = 2.71.

## Acceptance check of the WP
Layout with 30 entries, paint delta E and ring contrast are met. Only ROSTER entries with `ready: true` show, the locked
text comes from the `earn` rule, and the `palette` helper field is gone.
