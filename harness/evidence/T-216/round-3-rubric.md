# T-216 round 3: visual rubric review

Reviewer: visual rubric (gates.md section 2), round 3. I did not build this WP. I edited no project file.

## What I judged

- The working tree diff against 990f5ca (23 files). The files changed after round 2: `tests/towerMaps.test.js`
  (new case "the warm-up draws the hidden landing dust once before the match, then hides it again"),
  `tests/menuLayout.test.js` (comment now says 5 cards), `src/tower/towerWorld.js` (warm-up draw and its comment),
  `project overview/BUGS.md` (BUG-041 closed, BUG-044 and BUG-045 point to the phone run, BUG-047 logged).
- Renders: `try-2-verifier-book-891-creatures.png`, `try-2-verifier-book-844-creatures.png`,
  `try-2-verifier-locker-891.png`, `try-2-verifier-dev-page-8-lanes.png`, `try-2-verifier-match-glint-glowup-near.png`.
  No render-relevant code changed after round 2, so these renders show the current tree.
- `npx vitest run` on the tree: 23 files, 782 tests pass (781 in round 2, 769 at 990f5ca).
- `vite build` into a scratch outDir: pass. `dist/` untouched.
- Grep of the added lines in `src/`: no raw colour, no em dash, no exclamation mark in a user string. The only raw size
  is `READOUT_FONT` in `src/hero/options/page.js` (dev page, not the game build). No em dash added in DESIGN.md,
  docs/ARCHITECTURE.md or BUGS.md.
- Handoff spot checks: `dressHero`, `withDimPictures`, `ownMat`, `groupMats`, `shape: "ring"`, `flicker` are gone;
  one `stillKey` serves the card and the book; `picture: false` replaces the `ready: false` copy; `reduceFlashing`
  survives `normalizeSettings`; Result skip guard `SKIP_GUARD_SECONDS = 0.3`.

Not applicable to this game (canvas game, dark only, no haptics, no semantics layer): H1, L1, A3. Not scored.
The phone items (A-65 FPS, Q-2, BUG-044, BUG-045, bot strength, faint glow-ups, 120 Hz, the early hitch on a real GPU,
Result and book first frames) are pending owner work, not defects.

## Rubric (gates.md section 2)

| # | Item | Score | Why |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | No raw colour, font or radius added in game files. Book, Locker and Result use `TYPE`, `COLORS`, `KIN`, `withAlpha`, `HIT`. |
| T2 | Typography | 3 | Shelf labels keep `TYPE.t2` and `TYPE.min`; no new size. |
| T3 | Colour discipline | 3 | No new accent use. Kin tint on the shelf edge at 0.3. |
| T4 | Layout and rhythm | 3 | One 120 px label column on both tabs and both halves; card edge at x 160 on both tabs; 24 px gap held by a test. |
| V1 | Coherence | 2 | CREATURES (two halves, one card each) and MOMENTS (7 cards a row) still read as two layouts. |
| V2 | Component reuse | 3 | `drawCard`, `chevron`, `label`, `withPress`, one `stillKey`. |
| V3 | Density and restraint | 2 | 8 creatures need 4 rows and a scroll at 891 x 411; each half shows one card in a 268 px view. Deferred with a trigger. |
| M1 | Motion presence | 3 | Press feedback on shelf cards and the LANTERN BOOK button; Locker trim moment through the hero layer. |
| M2 | Motion quality | 3 | Existing `SNAP_RATE`; the skip guard counts dt. No timing by delay. |
| M3 ★ | Reduced motion | 3 | `reduceFlashing` kept on load (`settings.js:87`), test in `tests/settings.test.js`. No new motion. |
| A1 ★ | Touch targets | 3 | LANTERN BOOK 48 px high next to BACK (render). Book cards take a tap only on a visible part of 48 x 48 px or more. |
| A2 ★ | Contrast | 3 | No new colour pair. |
| A4 ★ | Font scale and width | 3 | 891 x 411 and 844 x 390 book renders: no text touches, labels clear of the cards. |
| P1 | Performance | 3 | Warm-up draw fixes the 5 s first-landing frame (`try-2-hitch.json`). Now held by a test: the stub renderer sees the landing dust in the first draw, and the dust is hidden after (`tests/towerMaps.test.js:1758`). |
| R1 ★ | No behaviour regressions | 3 | Legacy view out; TowerScene glow-up case proves save to scene to world; bot never wears it. BUG-047 (Locker NOT SAVED keeps old choice) is older than T-216 and logged. |
| U1 ★ | Tests | 3 | 782 pass; existing files extended, no new test file. |
| C1 | Copy | 3 | No banned word; short plain sentences in BUGS.md rows; no em dash. |
| K1 | Linking | 3 | Book opens from the Locker and from the Result cards (after the moment, guarded against a double tap). |

Scored items: 18. Sum 52. **Average 2.89.** No item at 0. Every starred item at 3. **Pass rule met.**

Trend: round 1 average 2.78 (0 blockers, 0 majors, 5 minors); round 2 average 2.89 (0 blockers, 0 majors, 3 minors);
round 3 average 2.89 (0 blockers, 0 majors, 2 minors).

## Findings

No blocker. No major.

1. **minor** (V3, V1), `src/scenes/LanternBookScene.js:27-32`, render `try-2-verifier-book-891-creatures.png`.
   Carried from rounds 1 and 2, deferred with a reason. Each half shows one card in a 268 px view, so 8 creatures need
   4 rows and a scroll. Fix: keep the re-check handoff ("when a family gets a second creature"); if the owner finds the
   screen empty before then, use one grid of all creatures with the kin sign and name on a small strip above each card.
2. **minor** (docs), `harness/DESIGN-DIRECTION-CHARACTERS.md:570` and `:577`. Still says "one shelf per kin" and "a
   button next to the hero row". Not in this WP's owns. Fix: the orchestrator logs the new layout (two kins a row,
   120 px label, 268 px view, 24 px gap, button next to BACK) in the DDC decisions log at commit time.

Closed since round 2: the `tests/menuLayout.test.js:887` comment now says 5 cards; the warm-up draw has a test.

## pass

pass: true. 0 blockers, 0 majors, 2 minors. Rubric average 2.89.
