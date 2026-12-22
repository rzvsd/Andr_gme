# T-216 round 2: visual rubric review

Reviewer: visual rubric (gates.md section 2), round 2. I did not build this WP. I edited no project file.

## What I judged

- The working tree diff against 990f5ca (23 files), with a close read of the try 2 changes:
  `src/scenes/LanternBookScene.js` (one 120 px label column, two halves a row, `PAIR_W` 423, view 268 px),
  `src/tower/towerWorld.js` `warmUp()` (one offscreen draw after `renderer.compile`), and the new and changed cases in
  `tests/menuLayout.test.js` and `tests/towerMaps.test.js`.
- Renders: `try-2-book-891-creatures.png` (try 2), and from round 1 `locker-891.png`, `dev-page-8-lanes.png`,
  `match-glint-glowup-near.png`, `book-844-creatures.png`.
- `try-2-hitch.json` (TOWER before and after the fix, DEPOT after) and `phone-run.md` step 4.7.
- `npx vitest run` on the tree: 23 files, 781 tests pass (769 at 990f5ca, 780 in try 1).
- Book geometry by hand from the constants: left half label 40, view 160 to 428 (2 whole cards and 68 px of a third),
  right chevron ends at 439; right half label 463 (gap 24 px), view 583 to 851, the same end as a MOMENTS shelf.
  Cards start at x 160 on both tabs. Four creature rows: max scroll 194 px.
- Privacy grep over the try 2 files and `phone-run.md`: no home folder, user name, temp path or local IP. No em dash
  added in the changed docs.

Not applicable to this game (canvas game, dark only, no haptics, no semantics layer): H1, L1, A3. Not scored.
The phone items (A-65 FPS, Q-2, BUG-044, BUG-045, bot strength, faint glow-ups, 120 Hz, the early hitch on a real GPU)
are pending owner work, not defects.

## Rubric (gates.md section 2)

| # | Item | Score | Why |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | No raw colour, font or radius added in `src/` (grep of the added lines). Book uses `TYPE`, `COLORS`, `KIN`, `withAlpha`, `HIT`. Layout numbers are design-box px, as in the rest of the repo. |
| T2 | Typography | 3 | Shelf labels keep `TYPE.t2` and `TYPE.min`. Faces on shelves drop the FAMILY row; no new size. |
| T3 | Colour discipline | 3 | No new accent use. Shelf edge keeps the kin tint at 0.3. |
| T4 | Layout and rhythm | 3 | Fixed from round 1: one `LABEL_W` of 120 px on both tabs and both halves (`LanternBookScene.js:19-21`), so the card edge stays at x 160 when the tab changes. The gap from the left chevron to the right half's label is 24 px, and a test holds it (`menuLayout.test.js`, "puts two families a row"). |
| V1 | Coherence | 2 | CREATURES (two halves, one card each today) and MOMENTS (7 cards a row) still read as two layouts. Better than round 1: the same card edge and the same right edge now tie them together. |
| V2 | Component reuse | 3 | `drawCard`, `chevron`, `label`, `withPress`, one `stillKey` for card and book. |
| V3 | Density and restraint | 2 | 8 creatures still need 4 rows and a scroll at 891 x 411, while each half shows one card in a 268 px view (about 180 px empty per half). Deferred with a stated trigger (a second creature in a family). |
| M1 | Motion presence | 3 | Press feedback kept on shelf cards and the LANTERN BOOK button; Locker trim moment through the hero layer. |
| M2 | Motion quality | 3 | Snap per card uses the existing `SNAP_RATE`; the Result skip guard counts dt. No timing by delay. |
| M3 ★ | Reduced motion | 3 | `reduceFlashing` survives a load (`settings.js`); the book and Result moment honour it. No new motion added. |
| A1 ★ | Touch targets | 3 | LANTERN BOOK 48 px high next to BACK. A book card takes a tap only on a 48 x 48 px or larger visible part; the layout test now also runs 5 cards a creature shelf at several scrolls. |
| A2 ★ | Contrast | 3 | No new colour pair. |
| A4 ★ | Font scale and width | 3 | `try-2-book-891-creatures.png`: no text touches, labels clear of the cards (test: label end 8 px or more before the view). 844 x 390 render from round 1 still holds (no width-dependent change in try 2; the design box scales as one). |
| P1 | Performance | 3 | Fixed from round 1: the 5 s frame has a named cause (first draw of the landing dust program) and a fix (one offscreen draw in `warmUp`, `towerWorld.js:940-942`). `try-2-hitch.json`: no frame over 250 ms and no first program use in 160 play frames on TOWER and DEPOT; match load not slower. The real GPU check stays in the phone run. |
| R1 ★ | No behaviour regressions | 3 | Legacy view out, every match def a creature. The new TowerScene case proves save to scene to world: the player's Lug wears the glow-up from the first frame with the switch ON, never with it OFF, and the bot never (mutation checked by the builder). Shelf hit test picks the half by x (`LanternBookScene.js:223`), with a test for a sideways drag per half. |
| U1 ★ | Tests | 3 | 781 pass; existing files extended, no new test file. |
| C1 | Copy | 3 | No banned word added; plain short sentences in the notes and `phone-run.md`. |
| K1 | Linking | 3 | Book opens from the Locker and from the Result cards; the open card keeps its FAMILY line and USE. |

Scored items: 18. Sum 52. **Average 2.89.** No item at 0. Every starred item at 3. **Pass rule met.**

Trend: round 1 average 2.78 (0 blockers, 0 majors, 5 minors); round 2 average 2.89 (0 blockers, 0 majors, 3 minors).

## Findings

No blocker. No major.

1. **minor** (V3, V1), `src/scenes/LanternBookScene.js:27-32`, render `try-2-book-891-creatures.png`. Carried from
   round 1 and deferred by the builder with a reason. Each half shows one card in a 268 px view, so the 8 creatures need
   4 rows and a scroll. Fix: keep the re-check handoff ("when a family gets a second creature") in the orchestrator's
   list; if the owner judges the screen empty before then, use one grid of all creatures with the kin sign and name on
   a small strip above each card.
2. **minor** (docs), `harness/DESIGN-DIRECTION-CHARACTERS.md` 7.10. Still says "one shelf per kin" and "a button next
   to the hero row". The file is not in this WP's owns, and the builder lists the handoff with exact values (two kins a
   row, 120 px label, 268 px view, 24 px gap, button next to BACK). Fix: the orchestrator logs it in the DDC decisions
   log at commit time.
3. **minor** (U1, comment), `tests/menuLayout.test.js:887`. The comment says "with 3 cards on each creature shelf"
   but the case uses 5 (`counts.map(() => 5)`). Fix: say 5 in the comment.

Round 1 finding 5 (no screen can turn `reduceFlashing` on here) is closed for this WP: the builder now lists it under
"Handoffs for the orchestrator" with the merge rule for the Home and Settings branch.

## Seen and fine

- The warm-up draw runs with every hidden part shown and before they are hidden again; the world canvas is offscreen,
  so the player never sees it. Match load in the probe went down, not up (software WebGL is noisy; the phone decides).
- `phone-run.md` step 4.7 names the cause, the fix and what to watch on the first landing of match 1.
- `showCard` snaps to whole cards with 2 a half (`Math.floor((shown - 1) / 2)`), and `maxScrollX` takes the half's
  shown count, so a 5-card shelf ends at 300 px with the last card whole (test).
- `probe.json` still holds the try 1 slow frame; `try-2-hitch.json` is the state after the fix, and the builder notes
  say so. Acceptable: re-running `browser.mjs` would overwrite try 1 evidence.
