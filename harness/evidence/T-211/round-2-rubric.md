# T-211 round 2: visual rubric review

Reviewer: visual rubric (gates.md section 2). I did not build this WP. I changed no project file.

## Verdict
PASS. No blocker, no major. Rubric average 2.95. Every starred item scores 3. The round 1 major (two rule lines
on one spot) is fixed, and so are the round 1 minors on colour, density and the fast second tap.

## What I checked
- Diff of the owned files: `src/hero/lantern/glowups.js` (new), `src/hero/lantern/motion.js`,
  `src/scenes/LockerScene.js`, `src/config/progress.js`, `tests/progress.test.js`. No other source file changed.
- Renders: `try-2-locker-cap-then-glow.png` (new), `locker-844-on.png`, `locker-891-locked.png`, `glowup-40px.png`,
  `trim-strip.png`, `trim-strip-reduce.png`.
- `try-2-browser-fix.log`: CAPS and COLOURS tab, a locked item then the locked switch, one rule line; a double tap
  never shows ON and the light moves smoothly.
- `npx vitest run`: 23 files, 714 tests pass (round 1: 708).
- `vite build` into a scratch outDir: pass (chunk size warning only).
- Privacy scan of the T-211 evidence: no paths, user names or addresses.

## Round 1 findings, now
| Round 1 | Now |
|---|---|
| 1 major (A4): peek and cap preview drew two rule lines | Fixed. `pressGlow` clears `preview` first (LockerScene.js:133). The render shows the peek title and one rule line (`try-2-locker-cap-then-glow.png`). Tests cover CAPS and COLOURS. |
| 2 major: rubric pass rule | Fixed with 1. |
| 3 minor (M2): second tap in the first 0.25 s swapped at full light | Fixed. Before the swap the trim only changes its target; after it a new trim starts at the same light (motion.js:1332-1345). Log: the light moves at most 0.06 a tick, the look stays OFF. |
| 4 minor (T3): locked switch lit its accent border | Fixed. `ctl.highlight = on` (LockerScene.js:247). Render: no mint border on the locked switch. |
| 5 minor (V3): "7 / 10" twice on peek | Fixed. The count line under the fighter is drawn only in the preview branch, and a peek clears the preview. |
| 6, 7, 8 minor (handoffs) | Still open, files not owned. Repeated below. |
| 9 minor (evidence background) | Still open. Repeated below. |

## Rubric
| # | Item | Score | Note |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | Only `COLORS` tokens; sizes 16 and 11 follow the file's pattern. |
| T2 | Typography | 3 | Display face for the look name, sans for the rule and the count. |
| T3 | Colour discipline | 3 | Mint border only when ON. Mint sub text only for ON. |
| T4 | Layout and rhythm | 3 | Switch 143 x 48 at x 532, y 335, 8 px from the pager and DONE. |
| V1 | Coherence | 3 | Same button and lock line as the rest of the Locker. |
| V2 | Component reuse | 3 | `this.button`, `lockLine`, `label`, `withPress`. |
| V3 | Density and restraint | 3 | One rule line, one count (in the switch), one filled control (DONE). |
| M1 | Motion presence | 3 | 0.6 s trim on each switch; press feedback through `withPress`. |
| M2 | Motion quality | 3 | Constants, timing from dt, swap only at the low point, light continuous on a retap. |
| M3 ★ | Reduced motion | 3 | reduceFlashing (the game's reduce setting, DDC 4.4): dip 30 % and capped per tick (`trim-strip-reduce.png`, light 0.70 at the low point). One shot, no loop, nothing lost. |
| H1 | Haptics | 3 | None added (n/a). |
| A1 ★ | Touch targets | 3 | 48 px high, inside the insets (tested). |
| A2 ★ | Contrast | 3 | Existing token pairs only. |
| A3 ★ | Screen reader | 3 | n/a: canvas game, no semantics layer on any screen. |
| A4 ★ | Font scale and width, no overlap | 3 | The overlap is gone. The longest rule line fits the fighter column. |
| L1 | Light theme | 3 | n/a: dark only by design. |
| P1 | Performance | 3 | `getActor` is a map hit; `wearGlowUp` changes the rig only on a change. |
| R1 ★ | No behaviour regressions | 3 | Pick, tabs, pager, DONE, BACK work; NOT SAVED handoff done; 714 tests pass. |
| U1 ★ | Tests | 3 | 714 pass, 29 glow-up cases. |
| C1 | Copy | 3 | "BONKLE GLOW-UP", "LIGHT IT UP: ...", "NOT SAVED ON THIS PHONE". No banned words. |
| K1 | Linking | 3 | n/a. |
| G1 | Glow-up reads at 40 px (product item, DDC 7.9) | 2 | Bonkle, Lumbit, Poff, Fizz read. Lug, Glint and Taper hardly change (finding 2, data not owned). |

Sum 65 over 22 items: average 2.95. No item at 0, every starred item at 3. The rubric passes.

## Findings

### 1. minor (handoff, files not owned): the glow-up shows only in the Locker
- where: `src/scenes/versus/versusHeroLayer.js`, `src/ui/uiKit.js` `renderHeroes`, `src/tower/fighterView.js`,
  Home and Result scenes, `src/ui/lanternCard.js`.
- what: Home, Result, the match and the card stills draw the plain look. `glowUpOfCard` has no caller yet.
- fix: builder handoffs 1 to 3 in `try-1-builder-notes.md`, as written. Then `LockerScene.dressHero` can go.

### 2. minor (handoff, G1): three glow-ups hardly read at 40 px
- where: `src/hero/lantern/creatures.js` glowUp data; render `glowup-40px.png`.
- what: Lug (lit frame line 0.03 u), Glint and Taper show almost no change at 40 px.
- fix: make Lug's lit frame 0.06 u or add a lit door window; a stronger face and glass tint for Glint and Taper.
  Keep the 40 px IoU at 0.90 or more.

### 3. minor (handoff): Star Road 240 still gives NO CAP
- where: `src/hero/cosmetics.js`, `src/hero/lantern/buildLantern.js`, `src/hero/lantern/cards.js`, `ROAD` in
  `src/config/progress.js`.
- what: the TASKS handoff needs files this WP does not own.
- fix: the builder's proposed edit (Deferred in `try-1-builder-notes.md`) in one WP that owns all four files.

### 4. minor (evidence): the two 40 px columns are not drawn the same way
- where: `harness/evidence/T-211/sheet.html`; render `glowup-40px.png`.
- what: each base 40 px cell has a lighter square behind it; the glow-up cells have none.
- fix: give both 40 px columns the same background and render the sheet again.

### 5. minor (evidence): no render of the HEROES-tab peek after the fix
- where: `locker-891-locked.png`.
- what: this picture is from try 1. It still shows the old state: the mint border on the locked switch and "7 / 10"
  twice. The code and the tests show the fix, and `try-2-locker-cap-then-glow.png` shows it on the CAPS tab, but a
  reader of the HEROES picture sees the old bug.
- fix: render the HEROES-tab peek again (9 or fewer wins, tap the locked switch) as a new try-3 file, or note in the
  report that `locker-891-locked.png` is from try 1.
