# T-211 round 1, behaviour review

Reviewer: behaviour (did not build). Branch claude/festive-wiles-c20464, HEAD a2f5934 plus the working tree diff.
Score: 4.0 / 5. Pass: no (1 major).

## What I ran
| Check | Result |
|---|---|
| `npx vitest run` (full suite) | 23 files, 708 tests pass |
| `npx vite build` into a scratch outDir | pass (chunk size warning only) |
| Scratch probe of the Locker in node (same fake canvas as the T-211 tests, text with x and y) | finding 1 below |
| Scratch probe of saves: old v1 save, `glowUps` not an array, duplicate ids, unknown creature id | all load; `switchGlowUp` returns the same state for an unknown or missing id; duplicates are removed |

`harness/research/` does not exist in this worktree, so there is no audit list to replay. I checked the Locker actions
that were there before: BACK, DONE, the three tabs, pick, locked preview, pager, the seen list on exit. The existing
Locker and menu layout tests pass, and the new tests cover tab change, preview, and pick with the switch present.

Failure paths checked:
- Failed save (storage throws): the switch and a pick show NOT SAVED ON THIS PHONE; a later good save clears it. The
  trim still plays and the Locker shows ON until you leave; on return it shows the saved state. Same rule as a pick.
- Data not loaded on entry: `onEnter` loads the save and resets `notSaved`, `peek` and the preview. An equipped creature
  without glow-up data hides the switch (it is disabled, so it takes no tap).
- Back stack: BACK and DONE go to the menu. `exitBase` clears the hero layer, so a running trim ends with the scene.
- Hero layer not available or lost: `dressHero` returns early; the switch still saves.

## Findings

### 1. major: a locked GLOW-UP tap while a cap or colour is previewed draws two rule lines on top of each other
- where: `src/scenes/LockerScene.js:131-137` (`pressGlow`) and `:168-184` (`render`); render: Locker, CAPS tab.
- what: on the CAPS or COLOURS tab, tap a locked cap (preview on), then tap the locked GLOW-UP switch. `peek` turns on
  and `preview` stays. The render then draws `LIGHT IT UP: WIN 10 DUELS WITH BONKLE` and
  `UNLOCKS AT 156 STARS · YOU HAVE 0` both at (176, 340), so the line is unreadable. The title says the cap name
  (BUCKET HAT) while the fighter shows the dimmed glow-up look and the count `9 / 10` sits under it. Probe output:
  `['BUCKET HAT',176,316] ['LIGHT IT UP: WIN 10 DUELS WITH BONKLE',176,340] ['9 / 10',176,360] ['UNLOCKS AT 156 STARS · YOU HAVE 0',176,340]`.
  Two normal taps reach it.
- fix: in `pressGlow`, locked branch, clear the other preview before the peek toggles:
  `this.preview = null; this.peek = !this.peek;`. (Or, in `render`, draw the preview rule only when `!peekCard`, and
  give `lookName` the peek title first.) Add one case to the "shows the lock and the wins" test: CAPS tab, tap a locked
  cap, tap `glow`, expect one line at y 340.

### 2. minor (handoff): the glow-up look shows only in the Locker
- where: `src/scenes/versus/versusHeroLayer.js` (`#updateActor`), `src/ui/uiKit.js` (`renderHeroes`),
  `src/tower/fighterView.js`, `src/ui/lanternCard.js`. None is owned by T-211.
- what: after the player turns GLOW-UP ON, Home, Result, the match and the card stills still draw the plain look.
  `glowUpOfCard` (the card hook) has no caller yet. To the player the switch looks like it only changes the Locker.
- fix: the builder's handoffs 1 to 3 in `try-1-builder-notes.md` are right. In short: the hero layer takes `glowUp` and
  `trim` on an actor entry and calls `wearGlowUp(actor, Boolean(entry.glowUp))` before `applyPose`; Home and Result pass
  `glowUp: wearsGlowUp(progress, hero)` for P1; the match calls `rig.setGlowUp(wearsGlowUp(loadProgress(), id))` on the
  P1 rig only; the card still uses `rig.setGlowUp(true)` when `glowUpOfCard(card.id)` is a creature. Then
  `LockerScene.dressHero` can go.

### 3. minor (handoff): Star Road step 240 still gives NO CAP, which looks like the free BARE cap
- where: `src/hero/cosmetics.js` (`HATS`), `src/hero/lantern/buildLantern.js` (`capGeometry`),
  `src/hero/lantern/cards.js` (`roadsEnd`). Not owned.
- what: the WP handoff line asks for another visible reward there. Not done, because the cap needs files T-211 does not own.
- fix: as in the builder notes: add a new cap id to `HATS` with its shape, point the 240 step in `ROAD` and
  `roadsEnd.items` at it, keep `none` valid so old saves that wear it still load.

### 4. minor: `dressHero` builds the actor outside the hero layer's error guard
- where: `src/scenes/LockerScene.js:254-262`.
- what: `heroLayer.getActor` (it builds a rig on a new look id) now runs before `renderHeroes`, outside the try/catch
  of `safeRender`. If the rig build throws, the error goes into the game loop instead of turning the layer off. Low
  chance, but the other screens never reach the layer outside `safeRender`.
- fix: wrap the body after `isAvailable()` in `try { ... } catch { /* the layer's own render reports it */ }`, or do
  handoff 2 above so the layer applies the look inside `#updateActor`.

### 5. minor: a second tap in the first 0.25 s of a trim pops the other look for a moment
- where: `src/hero/lantern/motion.js:1268` and `trim(on)` at `:1327`.
- what: tap OFF to ON, then ON to OFF within 0.25 s. The second `trim(false)` restarts at 0, and before the swap point
  the motion wants the look `!trimTo` (ON), so the rig jumps to ON at once although it never showed ON, then back to OFF
  at 0.25 s. Not a white flash and not over the rest light, so DDC 4.4 holds; it is only an odd pop.
- fix: keep the look the rig shows when the trim starts: in `trim(on)` set `s.trimFrom = <current look>` (pass it in,
  or read it in `apply` on the first trim frame), and in `apply` use `s.trimT >= TRIM_SWAP ? s.trimTo : s.trimFrom`.

## Gameplay numbers
No file under `src/tower/`, nor `rules.js`, `creatures.js` or `rigState.js`, is in the diff. The test "changes no
gameplay number" checks the body zone of all 8 with the look on and the same match summary. I agree it holds.
