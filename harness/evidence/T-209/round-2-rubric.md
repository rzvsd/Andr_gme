# T-209 round 2: visual rubric

Verdict: **pass**. 0 blockers, 0 majors, 2 minors (1 of them a handoff). Rubric average **2.88** (17 items scored).
No item at 0. Every starred item is at 3.

## What was judged
- The diff of the owned files and of `src/ui/itemNames.js`, the DDC (6.8, 8.3, 9), `DESIGN.md`, the round 1 reviews and
  the verifier report.
- The try 2 renders at 891x411 and 844x390: all three tabs, locked previews, 30 creatures, a new player, all unlocked.
  The verifier made them. I made no new renders.
- Own run: `npx vitest run tests/menuLayout.test.js tests/tokens.test.js`, 30 passed. Own contrast maths from the tokens.
  I did not run the full suite or the build. The verifier did (589 passed, build exit 0).

## Round 1 findings

| Round 1 finding | State now |
|---|---|
| 1. Major: faint name on a locked tile | Fixed. `COLORS.muted` gives 5.59 : 1 or more by my maths. The verifier read 5.68 : 1 or more from the pixels. A test holds 4.5 : 1 on both tile fills |
| 2. Uneven gaps in the lock line | Fixed. `lockLine` centres one group. `try-2-verify-891-page-2.png` shows even gaps for `0 / 3` and `24 / 80` |
| 3. Preview stays after a page turn | Fixed. `try-2-verify-844-after-page-turn.png` shows the creature in use and no rule line |
| 4. OWN COLOUR looks like MINT | Decided, goes to T-206. Not counted here |
| 5. The CAPS tab says HAT | Fixed. The tile reads BARE and the kind is CAP |
| 6. Glyph helpers in the scene | Open as a handoff, finding 2 below |

## Findings

### 1. Minor: the two lines of a hero tile do not line up (T4)
- Where: `src/scenes/LockerScene.js`, `render`, the `kind === "hero"` branch (the name at `r.x + 32`, the second line at
  `cx`); `try-2-verify-builder-script-844-30-page-1.png`, `try-2-verify-builder-script-844-new-player.png`.
- What: the name starts at a fixed left edge, but the wins, NEW and the lock line are centred in the tile. With a short
  name the second line sits to the right: `LUG` over `0 WINS`, `FIZZ` over a lone lock. CAPS tiles centre both lines, so
  they look calm. The old Locker had the same layout, so this is not a regression.
- Fix: start the second line at `r.x + 32` too, with `align: "left"`, and give `lockLine` a left-aligned form. Check that
  `ON · 1234 WINS` still fits: it has 80 px from there to the tile edge, so a long count may need the dot's left edge.

### 2. Minor, HANDOFF: the page arrow lives in the scene (V2)
- Where: `src/scenes/LockerScene.js`, `chevron` (and `disc`). `src/ui/uiKit.js` is not owned by this WP.
- What: the lock, star and speaker glyphs are in the kit. The Lantern Book (T-215) pages too and needs the same arrow.
- Fix: the WP that owns `uiKit.js` moves `chevron(ctx, cx, cy, dir)` there as an exported `chevronGlyph`, and the Locker
  imports it. No change now.

## Rubric (gates.md section 2)

| Item | Score | Reason |
|---|---|---|
| T1 * Token compliance | 3 | No raw colour or font string in the scene. Type sizes are 11, 12 and 16, all on the scale. There is no design lint, so this is by reading |
| T2 Typography | 3 | Display face for the name and DONE only. Nothing under 11 px in the design box |
| T3 Colour discipline | 3 | Accent on the selection, ON, NEW and DONE only. The tapped tile uses the structure colour, so it does not look equipped |
| T4 Layout and rhythm | 2 | One grid, 8 px gaps, shared left edge for tabs, tiles and arrows. Finding 1 |
| V1 Coherence | 3 | Same family as Home: same panels, buttons, stage and type |
| V2 Component reuse | 2 | `panel`, `button`, `roundIcon`, `label`, `lockGlyph` and `star` come from the kit. Finding 2 |
| V3 Density and restraint | 3 | One filled button, two lines per tile, no arrows when one page is enough |
| M1 Motion presence | 3 | Press feedback on tabs, tiles and arrows, by code. The creature idles on the stage |
| M2 Motion quality | 3 | Only the press tokens of the kit, no new timer |
| M3 * Reduced motion | 3 | The WP adds no motion |
| A1 * Touch targets | 3 | 48 px or more with 8 px gaps in the design box, the rule of `DESIGN.md`. At 844x390 this is 45.5 css px, over 44 |
| A2 * Contrast | 3 | All text is 5.59 : 1 or more. The gap of the ring is 14 : 1 or more to every paint |
| P1 Performance | 3 | One live rig. Only small text and lock maths per frame |
| R1 * No regressions | 3 | Caps and paints work, locked items preview, DONE goes home, 0 page errors in the verifier run |
| U1 * Tests | 3 | New cases for each round 1 fix. 589 tests pass |
| C1 Copy | 3 | CAPS, BARE, `LIGHT IT UP:` with the real rule, `1 WIN` and `0 WINS` are right |
| K1 Linking | 3 | BACK and DONE lead home. Every locked tile opens its rule |

Not applicable: H1 (no haptics), A3 and A4 (canvas game, no semantics tree and no system font scale), L1 (one theme).
Average: 49 / 17 = 2.88.

Seen, no finding: the lock glyph (`COLORS.dim`) is about 2.8 : 1 on the tile the player has just tapped and 3.0 : 1 on the
others. It is not text, and the stage shows the rule in words at that moment.

## Acceptance check of the WP
The layout with 30 entries, the paint delta E and the ring contrast are met. Screenshots at both sizes are saved.
