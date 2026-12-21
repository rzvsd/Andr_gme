# T-211 round 1: visual rubric review

Reviewer: visual rubric (gates.md section 2). I did not build this WP. I changed no project file.

## Verdict
FAIL. One major: a text overlap in the Locker (A4, a starred item, scores 1). The rubric fails its pass rule, so
that counts as a major too. Rubric average 2.73.

## What I checked
- Diff of the 4 owned files and the new `src/hero/lantern/glowups.js`. No other source file changed.
- Renders: `glowup-40px.png`, `trim-strip.png`, `trim-strip-reduce.png`, `locker-891-locked.png`,
  `locker-844-on.png`, `locker-844-trim.png`.
- `npm test` (vitest run): 23 files, 708 tests pass.
- `vite build` into a scratch outDir: pass.
- Two scratch scripts (outside the repo), with the same fake canvas as the WP tests:
  1. Locker, 9 wins with Bonkle, CAPS tab, tap the locked cap BEANIE, then tap GLOW-UP.
  2. Motion of Bonkle: `trim(true)`, then `trim(false)` 6 ticks later (a fast second tap).
- Evidence privacy scan: no paths, user names or addresses in the T-211 files.

## Rubric
| # | Item | Score | Note |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | Only `COLORS` tokens. Sizes 16 and 11 and the rect numbers follow the file's own pattern. |
| T2 | Typography | 3 | Display face for the look name, sans for the rule and the count. |
| T3 | Colour discipline | 2 | A locked switch gets the accent border while it peeks (finding 4). |
| T4 | Layout and rhythm | 3 | Switch at x 532, y 335, 143 x 48, 8 px from the pager and DONE (tested). |
| V1 | Coherence | 3 | Same button and lock line as the rest of the Locker. |
| V2 | Component reuse | 3 | `this.button`, `lockLine`, `label`. No private control. |
| V3 | Density and restraint | 2 | On peek "7 / 10" shows twice (finding 5). One filled control (DONE). |
| M1 | Motion presence | 3 | 0.6 s trim on each switch; press feedback through `withPress`. |
| M2 | Motion quality | 2 | Constants, timing from dt. A second tap inside 0.25 s swaps the look at full light (finding 3). |
| M3 ★ | Reduced motion | 3 | The game's reduce setting is reduceFlashing (DDC 4.4). With it the dip is 30 % and moves 0.05 a tick at most; one shot, no loop, nothing lost. The game has no reduce-motion setting, so the bow stays. |
| H1 | Haptics | 3 | None added (n/a). |
| A1 ★ | Touch targets | 3 | 48 px high, 8 px gaps, inside the insets (tested). |
| A2 ★ | Contrast | 3 | Existing token pairs only. |
| A3 ★ | Screen reader | 3 | n/a: canvas game, no semantics layer on any screen. |
| A4 ★ | Font scale and width, no overlap | 1 | Two rule lines draw on the same spot (finding 1). |
| L1 | Light theme | 3 | n/a: dark only by design. |
| P1 | Performance | 3 | `getActor` is a map hit per frame; `wearGlowUp` changes the rig only on a change. |
| R1 ★ | No behaviour regressions | 3 | Pick, tabs, pager, DONE work; the T-214 NOT SAVED handoff is done. |
| U1 ★ | Tests | 3 | 708 pass, 23 new cases. |
| C1 | Copy | 3 | "BONKLE GLOW-UP", "LIGHT IT UP: ...", "NOT SAVED ON THIS PHONE". No banned words. |
| K1 | Linking | 3 | n/a. |
| G1 | Glow-up reads at 40 px (product item, DDC 7.9) | 2 | Bonkle, Lumbit, Poff, Fizz read. Lug, Glint and Taper hardly change at 40 px (finding 7, data not owned). |

Sum 60 over 22 items: average 2.73. Pass rule: A4 ★ is 1, so the rubric fails.

## Findings

### 1. major (A4 ★, R1): peek and a cap or colour preview draw two rule lines on top of each other
- where: `src/scenes/LockerScene.js:131-135` (pressGlow), `:172-182` (render). Seen with scratch script 1.
- what: on the CAPS or COLOURS tab the switch stays shown while a locked item is previewed (`glowShown` hides it
  only on the HEROES tab). A tap on the locked switch sets `peek` and keeps `preview`. The frame then draws, at the
  same point (176, 340): "LIGHT IT UP: WIN 10 DUELS WITH BONKLE" and "UNLOCKS AT 4 STARS · YOU HAVE 0". The name line
  says BEANIE while the fighter shows the glow-up look.
- fix: in `pressGlow`, in the locked branch, clear the preview when the peek opens:
  `this.preview = null; this.peek = !this.peek;`. Add a case to `tests/progress.test.js` "glow-up (DDC 7.9)":
  tab:hat, tap a locked cap, tap glow; the frame has no text "UNLOCKS AT" and has the glow-up rule once.

### 2. major (rubric pass rule): the rubric fails
- where: rubric table above.
- what: A4 ★ scores 1. A starred item must be 3.
- fix: fix finding 1. Then A4 is 3 and the average is 2.82.

### 3. minor (M2): a second tap in the first 0.25 s of a trim swaps the look at full light
- where: `src/hero/lantern/motion.js:1327` (`trim`), and the swap line in `apply`.
- what: scratch script 2: tap ON, then OFF 6 ticks later. The rig goes plain to glow-up at light 1.00 (tick 6), stays
  glow-up for 15 ticks, then goes back to plain at the low point. The saved state is OFF all that time. The light also
  jumps from 0.86 to 1.00 in one tick (reduceFlashing off). DDC 7.9 wants the swap only at the low point.
- fix: in `trim(on)`, when a trim runs, has not reached `TRIM_SWAP` and `!!on !== s.trimTo`, end it (`s.trimT = -1`)
  and return: the look never changed, and `wearGlowUp` then keeps the saved look. Keep the restart for the other cases.

### 4. minor (T3): a locked switch lights its accent border while it peeks
- where: `src/scenes/LockerScene.js:247`.
- what: `ctl.highlight = on || this.peek`. In `locker-891-locked.png` the switch has the mint border next to the lock
  and "7 / 10", so it reads like ON. Mint is for selection and the primary action.
- fix: `ctl.highlight = on;`. The dimmed spotlight and the title "BONKLE GLOW-UP" already show the peek.

### 5. minor (V3): the wins count shows twice on peek
- where: `src/scenes/LockerScene.js:174`; render `locker-891-locked.png`.
- what: "7 / 10" is under the fighter and in the switch, 1 cm apart.
- fix: drop the count line under the fighter on peek (line 174). The switch keeps it.

### 6. minor (handoff, files not owned): the glow-up shows only in the Locker
- where: `src/scenes/versus/versusHeroLayer.js`, `src/ui/uiKit.js` `renderHeroes`, `src/tower/fighterView.js`,
  Home and Result scenes, `src/ui/lanternCard.js`.
- what: Home, Result, the match and the card stills draw the plain look. The card hook `glowUpOfCard` is not called.
- fix: the builder's handoffs 1 to 3 in `try-1-builder-notes.md` are exact; take them as written.

### 7. minor (handoff, G1): three glow-ups hardly read at 40 px
- where: `src/hero/lantern/creatures.js` glowUp data; render `glowup-40px.png`.
- what: Lug (lit door frame line 0.03 u), Glint and Taper show almost no change at 40 px.
- fix: in `creatures.js`, make Lug's frame part 0.06 u or a lit door window; give Glint and Taper a stronger tint
  on the face and glass. Keep IoU 0.90 or more.

### 8. minor (handoff): Star Road 240 still gives NO CAP
- where: `src/hero/cosmetics.js`, `src/hero/lantern/buildLantern.js`, `src/hero/lantern/cards.js`, `ROAD` in
  `src/config/progress.js`.
- what: the TASKS handoff is deferred because the new cap needs files this WP does not own.
- fix: the builder's proposed edit in `try-1-builder-notes.md` (Deferred) is complete; apply it in one WP that owns
  all four files.

### 9. minor (evidence): the two 40 px columns are not drawn the same way
- where: `harness/evidence/T-211/sheet.html`; render `glowup-40px.png`.
- what: each base 40 px cell has a lighter square behind it; the glow-up 40 px cells have none. A side by side pair
  should differ only in the look.
- fix: give both 40 px columns the same background in `sheet.html` and render again.
