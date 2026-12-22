# T-216 round 1: visual rubric review

Reviewer: visual rubric (gates.md section 2), round 1. I did not build this WP. I edited no project file.

## What I judged

- The working tree diff against 990f5ca (23 files).
- The builder's renders: `book-891-creatures.png`, `book-844-creatures.png`, `locker-891.png`,
  `dev-page-8-lanes.png`, `match-glint-glowup-near.png`.
- My own browser look at 891 x 411 (not saved, to keep the evidence small): Locker CAPS tab with an old save that wears
  `none` (BARE shows ON), Lantern Book CREATURES scrolled to the end (rows 3 and 4), the open Lug card (OIL FAMILY
  kept), MOMENTS tab (still one shelf a row, 7 cards, unchanged).
- `npx vitest run` on the tree: 23 files, 780 tests pass.
- Builder notes `try-1-builder-notes.md`, `try-1-check.log`, `try-1-browser.log`, `phone-run.md`.

Not applicable to this game (canvas game, dark only, no haptics, no semantics layer): H1, L1, A3. They are not scored.
The phone items (C19, C20 of DDC 9, A-65, Q-2, BUG-044, BUG-045) are pending owner work, not defects.

## Rubric (gates.md section 2)

| # | Item | Score | Why |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | No new colour, font or radius literal in game UI. The book uses `TYPE`, `COLORS`, `KIN`, `withAlpha`. Layout numbers are design-box px, as in the rest of the repo. The 10 px readout font in `src/hero/options/page.js:397` is the dev page, outside the game build. |
| T2 | Typography | 3 | Shelf labels keep `TYPE.t2` and `TYPE.min`. Card faces drop one row (FAMILY), no new size. |
| T3 | Colour discipline | 3 | No new accent use. The shelf edge keeps the kin tint at 0.3. |
| T4 | Layout and rhythm | 2 | Two label column widths now: 104 px on CREATURES (`LanternBookScene.js:28`), 120 px on MOMENTS (`:19-20`), so the card edge moves from x 144 to x 160 when the tab changes. The gutter between the halves is 14 px (left view ends at 432, right label at 446) and the left half's right chevron sits at x 439, 3 px from the right half's label text. |
| V1 | Coherence | 2 | CREATURES (one card in a 3-card half, about 60% of each row empty) and MOMENTS (7 cards a row, full) read as two different layouts in one book. |
| V2 | Component reuse | 3 | Reuses `drawCard`, `chevron`, `label`, `withPress`. `stillKey` puts one cache key in `lanternCard.js` for card and book. |
| V3 | Density and restraint | 2 | 8 creatures need 4 rows and a scroll at 891 x 411 (only 2.5 rows show) while most of each row is empty. One grid of 4 or 5 columns would show all 8 cards in one screen. |
| M1 | Motion presence | 3 | Press feedback kept on shelf cards and on the moved LANTERN BOOK button. The Locker trim moment now goes through the hero layer entry. |
| M2 | Motion quality | 3 | The skip guard counts `this.t` from dt (`GameOverScene.js:181,228`), no timers by delay. |
| M3 ★ | Reduced motion | 3 | `reduceFlashing` now survives a load (`settings.js:12,87`); book turn and Result moment honour it. No new motion. |
| A1 ★ | Touch targets | 3 | LANTERN BOOK 160 x 48, 8 px from BACK (`LockerScene.js:51`). Book cards take a tap only on a 48 x 48 px or larger visible part. |
| A2 ★ | Contrast | 3 | No new colour pair. Shelf labels and card faces keep their tokens. |
| A4 ★ | Font scale and width | 3 | 891 x 411 and 844 x 390 renders: no text touches; book text 11 px or more (browser log). The design box scales as one, so font scale is not a setting here. |
| P1 | Performance | 2 | Good: the save is read once in `TowerScene.js:139`, no `loadProgress()` in a tick; the glow-up is on the rig from the first frame. Open: the probe shows one 5 s frame at frame 47 on TOWER and DEPOT (both builder and verifier runs), with no probe of 990f5ca to show it was there before. |
| R1 ★ | No behaviour regressions | 3 | Legacy view gone and every match def is a creature (`getHeroDef` falls back to bonkle). hero-lab.html, hero-gallery.html, character-options.html build and load. BARE shows ON for an old `none` save. A fast double tap no longer opens the book. |
| U1 ★ | Tests | 3 | 780 pass (769 at 990f5ca); existing files extended, no new test file. |
| C1 | Copy | 3 | Copy lint clean over `src/` and the docs this WP writes. No em dash in the changed docs or evidence. |
| K1 | Linking | 3 | Book opens from the Locker and the Result cards; the open card keeps its FAMILY line and USE. |

Scored items: 18. Sum 50. **Average 2.78.** No item at 0. Every starred item at 3. **Pass rule met.**

## Findings

No blocker. No major.

1. **minor** (V3, V1), `src/scenes/LanternBookScene.js:26-29`, render `book-891-creatures.png`. Two families a row
   still leaves about 60% of each row empty while each family has one creature, and 8 cards need a scroll. The
   handoff allowed this ("or two kins a row"), and the builder deferred it. Fix: one grid of all creatures (4 or 5
   columns, the kin sign and name on a small strip above each card), or keep pairs and log a re-check when the
   roster grows past 1 creature a family.
2. **minor** (T4), `src/scenes/LanternBookScene.js:28,47-49,364`. Label column 104 px on CREATURES against 120 px on
   MOMENTS shifts the card edge between tabs; the left half's right chevron (`s.view.x + s.view.width + 7` = 439)
   lands 3 px from the right half's label text at 446 once a family has more than 3 creatures. Fix: one label width on
   both tabs, and a gutter of 24 px or more between halves (for example PAIR_W 416 with a 278 px view), or keep the
   chevron inside the half.
3. **minor** (docs), `harness/DESIGN-DIRECTION-CHARACTERS.md` 7.10. The direction doc still says "one shelf per
   kin", a "120 px label column" and "a button next to the hero row". The build now has two kins a row, 104 px, and
   the button next to BACK. C16 checks "book layout of 7.10". Fix: the orchestrator logs the change in the DDC
   decisions log (the file is not in this WP's owns).
4. **minor** (P1), `harness/evidence/T-216/probe.json`. The 5 s frame at frame 47 on TOWER and DEPOT (not SPIRE)
   repeats in two runs and has no cause and no baseline. Fix: log which event or first draw happens at frame 47 (for
   example the first shot flash or a theme effect that compiles a shader) and warm it up before play, or show the same
   frame on 990f5ca. The phone run (step 4.7) is the real gate.
5. **minor** (M3 follow-up), `src/config/settings.js:87`. The value now survives a load, but no screen on this branch
   can turn it on; the Home and Settings branch adds the switch. `phone-run.md` already says so. Fix: keep the
   handoff "check reduceFlashing after the Home and Settings merge" open in the orchestrator's list; it is not listed
   under "Handoffs for the orchestrator" in the builder notes.

## Seen and fine
- `stillKey` and `picture: false` replace `{ ...card, ready: false }`; the open card's key in `draw` and in `drawOne`
  both use `family: true`.
- Shelf faces leave the FAMILY word out; the open card keeps OIL FAMILY (my look at 891 x 411).
- LANTERN BOOK no longer reads as a fourth tab: 60 px clear of HEROES, paired with BACK.
- The dev page readouts at 10 px in 8 lanes do not touch (`dev-page-8-lanes.png`).
- Evidence logs use `[TEMP]` for scratch paths; no home folder, user name or local IP found.
