# T-211 builder notes, try 1

Baseline: red (`try-0-baseline.log`, 8 parts fail). After the build: `try-1-checks.log` (check 0 failed, 708 tests pass,
build passes) and `try-1-browser.log` (0 failed).

## What changed
| File | Change |
|---|---|
| `src/hero/lantern/glowups.js` (new) | The rules of DDC 7.9. `glowUpOpen` uses the rule of the glow-up card (`moment.glowup.<id>`, 10 wins with that creature), so the card and the switch never disagree. `wearsGlowUp`, `glowUpCard`, `glowUpOfCard` (the card hook), `wearGlowUp` (puts the look on a hero layer actor, except while a trim runs). |
| `src/config/progress.js` | `switchGlowUp(prev, id, on)` next to `equip`. Before 10 wins it returns the same state. |
| `src/hero/lantern/motion.js` | `motion.trim(on)` and `motion.trimming`. The trim is 36 ticks (0.6 s): a small bow, the eyes squint, the face light dips to 0.55 (0.70 with reduceFlashing), the look swaps at the low point (tick 15), then the light comes back to 1. No white frame, the light never goes over 1, no shape morph. Readout `out.moment` is "trim". A win or a knockout ends it. It blocks the idle quirk. |
| `src/scenes/LockerScene.js` | GLOW-UP switch at x 532, y 335, 143 x 48 (the free row; 8 px from the pager and from DONE). Locked: lock and "7 / 10"; a tap shows the glow-up look dimmed, the title "BONKLE GLOW-UP", the rule and the count, and saves nothing (no dead button). Open: OFF or ON; a tap saves and plays the trim. Hidden while another creature is previewed. NOT SAVED ON THIS PHONE (Result screen line and colour) after a refused switch or pick (handoff from T-214). |
| `tests/progress.test.js` | 23 cases in "glow-up (DDC 7.9)": opens at 10 wins and not at 9 for each creature, with its card; the 10th match win; touch rules of the switch; locked tap; on and off; hidden on preview; NOT SAVED; the trim of each creature with reduceFlashing off and on; zone sizes and match result unchanged with it on. |

Glow-up data (tint and extra light part for all 8) was already in `creatures.js` from T-206 and T-210. Not changed.

## Gameplay numbers
No file under `src/tower/`, nor `rules.js`, `creatures.js` or `rigState.js`, changed (check part). The body zone of every
creature is the same with the glow-up on (test). A match records the same summary with the glow-up on (test).
IoU of the 40 px silhouettes, base vs glow-up: 0.992 to 1.000 (`iou.json`).

## Evidence
- `glowup-40px.png`: base and glow-up at 40 px and large, with the IoU of each creature.
- `trim-strip.png`, `trim-strip-reduce.png`: the trim of all 8 by tick, with the light factor of each frame.
- `locker-891-locked.png`: a locked switch after a tap (the glow-up look and its rule).
- `locker-844-on.png`, `locker-844-trim.png`: the switch ON, and the frame at the low light of a trim back to OFF.
- Scripts: `check.mjs` (no browser), `browser.mjs` with `sheet.html` and `vite.mjs` (port 5187, no watcher).
  `browser.mjs` uses `../T-210/cdp.mjs`. reduceFlashing is set on the scene: the settings drop the flag on this branch.

## Handoffs (files this WP does not own)
1. `src/scenes/versus/versusHeroLayer.js`: take `glowUp` and `trim` on an actor entry. In `#updateActor`: call
   `actor.motion.trim(entry.trim)` when `entry.trim` is a boolean that is new, and `wearGlowUp(actor, Boolean(entry.glowUp))`
   before `applyPose`. `uiKit.renderHeroes` passes the two fields. Then `LockerScene.dressHero` can go: today it calls the
   public `heroLayer.getActor` before the frame.
2. Glow-up outside the Locker: Home, Result, the match and card stills still draw the plain look. Home and Result: pass
   `glowUp: wearsGlowUp(progress, hero)` on their P1 actor (after handoff 1). Match (`src/tower/fighterView.js`): after
   the P1 rig is built, `rig.setGlowUp(wearsGlowUp(loadProgress(), id))`; the bot stays plain. The motion of the match
   never trims, so the swap code in `apply` does nothing there.
3. Card hook: `heroLayer.snapshot` and `src/ui/lanternCard.js`. For a card where `glowUpOfCard(card.id)` is a creature,
   draw that creature with `rig.setGlowUp(true)` in the still (today the still is the equipped creature, plain).
4. `src/scenes/LockerScene.js` is also owned by T-215 (book button). The switch uses x 532 to 675, y 335 to 383.
5. `.gitignore` line 19 ignores `harness/evidence/*/*`: the evidence files need `git add -f`.

## Deferred
- Star Road step 240 (`hat:none`, NO CAP, looks like BARE): a new visible reward needs a new cap in
  `src/hero/cosmetics.js` (and its shape in `buildLantern.js` `capGeometry`) and the road end card items in
  `src/hero/lantern/cards.js` (`roadsEnd`). None is owned here. Proposed edit: add a cap id (for example `wickcap`) to
  `HATS`; in `ROAD` change the 240 step to it; in `ROAD_CARDS.roadsEnd.items` use `hat:wickcap`; keep `none` in `HATS`
  so old saves that hold `hat:none` still load and wear it; in `LockerScene.itemsOf("hat")` show `none` only when the
  save has it, because `roadStep` would be null for it.
- Lug's glow-up detail (a lit door frame line, 0.36 x 0.03 u) is hard to see at 40 px in `glowup-40px.png`. The data is
  in `creatures.js` (not owned). A thicker frame or a lit door window would read better.
