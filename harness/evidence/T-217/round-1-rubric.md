# T-217 round 1, visual rubric review

Reviewer: visual rubric (gates.md section 2). Scope: the T-217 diff in the files the WP owns
(`versusHeroLayer.js`, `uiKit.js` `renderHeroes`, `fighterView.js`, `MenuScene.js` P1 actor, `GameOverScene.js`,
`lanternCard.js`, `creatures.js` glowUp data, `cosmetics.js`, `buildLantern.js` `capGeometry`, `cards.js` roadsEnd,
`progress.js` ROAD), the three owned test files, and the renders in this folder. I did not build it. I did not edit
project files.

Result: **pass**. 0 blockers, 0 majors, 6 minors. Rubric average 2.79 over 19 scored items. Every starred item is
at 3.

## Checks I ran
- `npx vitest run`: 23 files, 767 tests pass (T-215 cases included; they share the checkout).
- Owned files, verbose: the new blocks "glow-up everywhere and the Result card fixes (T-217)", "the last Star Road step
  (T-217)" and "glow-up in the match" pass.
- Read `try-1-verify-build.log` (exit 0), `try-1-verify-browser.log` (0 failed), `iou.json` (0.992 to 1.000).
- Renders judged: `home-891-glow.png`, `result-891-glow.png`, `card-glowup.png`, `match-891-glow.png`,
  `match-891-glow-near.png`, `glowup-40px.png`. I enlarged the crown on Home and the Lug and Glint rows of the sheet
  (scratchpad, not saved here).
- Code read: `trimFromRig` against `motion.trim` (`motion.js:1332-1346`). Case "no trim, rig shows `on`":
  `trim(!on)` sets from = on, to = !on; `trim(on)` then hits the "before the swap" branch and sets to = on. From and
  to are both `on`, so no wrong look shows. Correct.
- Privacy grep over this folder: no user name, home or temp path, drive path or IP address.

## Findings

### Minor 1 (R1, C1): a save already past 240 stars shows the crown as locked until its next match
- where: `src/config/progress.js:219` (`applyUnlocks` runs for version 1 saves only); the Locker line at
  `src/scenes/LockerScene.js:184`.
- what: every player who finished the road before this change has 240 stars or more but no `hat:crown`. In the CAPS
  tab the crown shows a lock with "240", and a tap shows "UNLOCKS AT 240 STARS · YOU HAVE 250". That line contradicts
  itself, and Home says ROAD COMPLETE at the same time. The crown comes with the next match. The builder notes say this.
- fix: a catch-up on load for later ROAD changes, after line 219:
  `else for (const s of ROAD) if (s.kind !== "hero" && state.stars >= s.stars && !state.unlocked.includes(itemKey(s.kind, s.id))) state.unlocked.push(itemKey(s.kind, s.id)); // a step changed after the save (T-217 crown)`.
  The WP owns `progress.js` for ROAD only, so this is a handoff (T-216), unless the orchestrator lets this WP take it.
  Add one case in `tests/progress.test.js`: a version 2 save at 250 stars without the crown loads with `hat:crown`.

### Minor 2 (V1): Lug's glow-up is a lit sill, not the lit door frame of DDC 7.9, and it is small in the match
- where: `src/hero/lantern/creatures.js:150` (`doorLit` 0.36 x 0.06 at y 0.70); renders `match-891-glow-near.png`,
  `glowup-40px.png`.
- what: the handoff allowed "a lit frame 0.06 u thick", so the data meets the task. But the part is one bar under the
  window. DDC 7.9 says "Lug a lit door frame". At match size the bar is 1 to 2 px. The red Lug and the blue Lug in the
  near render look almost the same. Glint's change (tint plus `line2`) is also faint at 40 px.
- fix: optional. Make `doorLit` a frame round the window: four thin face boxes in group `door`, about 0.03 u, with
  IoU still 0.90 or more. Or let the T-216 phone run judge it and record the result.

### Minor 3 (V1): the player's rig is plain in the first frame of a match
- where: `src/tower/fighterView.js:161-166` (the look is set at the first `endStep`).
- what: the builder notes say this (Deferred). The first frame can draw the player's creature without the glow-up,
  and then it changes. The intro hides most of it. It is one frame at most.
- fix: handoff to T-216 (`towerWorld.js`): pass the team to `createLanternView` and set the look at creation.

### Minor 4 (V2, R1): `none` is hidden with a non-enumerable property, and an old save that wears it has no ON chip
- where: `src/hero/cosmetics.js:44-56`; `src/scenes/LockerScene.js:28`.
- what: a hidden property works, but a reader of `HATS` cannot see that `none` is there, and a spread
  (`{ ...HATS }`) or `JSON` copy loses it without a warning. An old save with `hat:none` opens the CAPS tab with no
  chip marked ON, because `none` is in no list. BARE looks the same, so the player loses nothing.
- fix: optional and simpler: `export const RETIRED_HATS = { none: {...} }` and look up
  `HATS[id] ?? RETIRED_HATS[id]` in `buildLantern.js:306`, `itemNames.js:11` and `heroLab.js:25`. For the ON chip,
  handoff to the Locker owner: show BARE as ON when the save wears `none`.

### Minor 5 (process): six pictures in this folder are byte-identical copies
- where: `try-1-verify-card-glowup.png`, `try-1-verify-glowup-40px.png`, `try-1-verify-home-891-glow.png`,
  `try-1-verify-result-891-glow.png` (same bytes as the builder's), and the two `try-1-verify-match-*` (a few bytes
  apart).
- what: the run rule is "no second copies". The folder has 12 pictures where 6 prove the same thing.
- fix: the verifier or the orchestrator keeps one set and deletes the other before the commit.

### Minor 6 (T2, T3, T4): carried from T-214, project convention
- where: `src/scenes/GameOverScene.js:252-253`, `:332`, `:338`.
- what: type sizes are raw numbers (12, 16, 24), not scale names. "NEW" uses accent text. The text y values are hand
  numbers. This WP did not add any of them, and the head line fix made the line cleaner.
- fix: none in this WP. For T-216 if the kit gets type tokens.

## Notes (not findings)
- The crown reads as a crown at 891 x 411: pale band with points, on Lug's cap anchor (`[-0.4, 1.45, 15]`), so it sits
  to the left like every cap on Lug. Caps have no rim, same as before.
- On BACK from the book the small cards come one a frame. With 4 faces that is about 67 ms and reads as one appear,
  not as a stagger.
- Glint shows a thin red line across its body in both looks in `glowup-40px.png`. It is in the base look too, so it is
  not from this WP. T-216 can check it on the phone.

## Rubric

| # | Score | Notes |
|---|---|---|
| T1 star | 3 | No raw colour, size or font in UI code. The new hex tints are creature data, the same pattern as every creature. |
| T2 | 2 | No new text style. Raw size numbers carried (minor 6). |
| T3 | 2 | No new accent use. "NEW" in accent carried (minor 6). |
| T4 | 2 | Layout not changed. Head line has no leading separator now. Hand y values carried (minor 6). |
| V1 | 2 | Home, Result, card and match show the glow-up, and the bot stays plain. Lug's glow-up is small in the match (minor 2); first frame plain (minor 3). |
| V2 | 3 | `drawCard` `dim` replaces the private `drawImage` wrap (T-214 minor 2 closed). Kit `renderHeroes` passes the new fields. |
| V3 | 3 | One filled control, one hero band; nothing added to the screens. |
| M1 | 3 | The big card has press feedback in both roles (skip, then open book). The trim path runs once per given boolean. |
| M2 | 3 | No new timings; the trim uses the motion module. No overshoot on data. |
| M3 star | 3 | The trim cases pass with reduceFlashing true and false. No new motion. |
| H1 | 3 | No haptics added. |
| A1 star | 3 | No new targets. The big card is 225 x 300 and now always does something after the moment when the book exists. |
| A2 star | 3 | `dim` changes the picture alpha only; the card text keeps alpha 1. |
| A3 star | n/a | Canvas game with no semantics layer; not scored. |
| A4 star | 3 | "CROWN" is short; the head line got shorter. No new clipping in the renders. |
| L1 | n/a | Dark only by design; not scored. |
| P1 | 3 | The save is read once per rig in the match. `wearsGlowUp` per frame is a map lookup and a count. Stills come one a frame on BACK. The still key includes the look, so no wrong cached picture. |
| R1 star | 3 | Old `hat:none` saves load and wear it. Version 1 saves get the crown. The gameplay test gives the same rows with the glow-up on and off. The big card opens the book; disabled without one. Minor 1 is a late grant, not a break. |
| U1 star | 3 | 767 / 767 pass; the new cases are behaviour cases (look on the rig, cap geometry, save load). |
| C1 | 3 | "CROWN", no leading `·` with no map. |
| K1 | 3 | The big card now opens the Lantern Book at its card (T-214 minor 5 closed). |

Sum 53 / 19 = **2.79**. Pass rule: no 0 (met), every starred item at 3 (met), average 2.3 or more (met).
