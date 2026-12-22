# T-217 round 1: code review

Reviewer: code (correctness, WP rules of swarm.md section 5, tests). I did not build this WP. I changed no project file.

Result: **pass**. 0 blockers, 0 majors, 4 minors.

## What I checked
| Check | Result |
|---|---|
| Owned files only | Pass. The T-217 diff is in its `owns` list. `main.js`, `LockerScene.js`, `LanternBookScene.js` and `tests/menuLayout.test.js` are T-215 changes. `uiKit.js` changes `renderHeroes` only. `MenuScene.js` changes the P1 actor only. `fighterView.js` changes the P1 glow-up only. `creatures.js` changes glow-up data only (`doorLit` is Lug's glow-up extra). `cards.js` changes `roadsEnd` only. `progress.js` changes ROAD only. `buildLantern.js` changes `capGeometry` only. |
| Hot spots | Untouched. No edit to `main.js`, `Game.js`, `motion.js` or `towerWorld.js`. The `motion.trim(on, from)` handoff is done in the layer (`trimFromRig`) because `motion.js` is not owned. I traced it: no trim running and the rig already on `on` gives `trimFrom = on`, `trimTo = on`, so the look never flips. Otherwise `trimFrom` is the rig's look. Correct. |
| New parameters have defaults | Pass. `snapshot(..., { glowUp = false } = {})`, `drawCard({ dim = 1 })`, entry `glowUp` and `trim` are optional (left out keeps the rig's look). |
| Gameplay numbers | None changed. Glow-up parts are face parts. The test "plays the same match with the glow-up on and off" compares 300 ticks of fighter rows. |
| Old saves | `hat:none` stays in `HATS` (not enumerable), so `HATS.none`, `itemName` and `capGeometry` still work. `normalizeProgress` does not check the equipped hat, so an old save keeps it. Locker `indexOf` of `none` gives -1, then page 0: no throw. |
| Result fixes | `withDimPictures` removed; `drawCard` `dim` applies to the one `drawImage` only, the same 0.78. Head line joins with `filter(Boolean)`. Big card: skip during the moment, then `openBook`; disabled without a "book" scene (`this.game` is set by `enterBase`). `facesShown` gives one small card a frame after BACK from the book. |
| Match | `fighterView.endStep` dresses team 0 once with `wearsGlowUp(loadProgress(), def.id)`; `def.id` is a creature id (`getHeroDef` keeps the base id). The bot is never dressed. One save read per rig. |
| Tests | Owned files: 546 pass (3 files). Full suite: 767 pass (23 files). The 43 T-217 cases run in 1.8 s together, all under 1 s each. `it.each` over creatures is used. |
| Build | `vite build` into a scratch outDir: pass (only the chunk size warning). |
| Lint | The repo has no lint tool (no eslint or biome, no script). Nothing to run. |
| Privacy of evidence | No home path, user name, temp path or IP address in `harness/evidence/T-217/`. |

## Findings

### minor 1: a `trim` field that stays set loops the trim
- where: `src/scenes/versus/versusHeroLayer.js:261` (`if (typeof entry.trim === "boolean") trimFromRig(actor, entry.trim);`)
- what: the layer starts a trim in every frame that has a boolean `trim`. The handoff says "when a new boolean arrives". After the swap point, `motion.trim` restarts the trim at the dip point, so a caller that keeps `trim: true` on its entry (a natural way to write the Locker call in T-216) never ends the moment. The doc comment says "once, in the frame it is given", and the builder's Locker handoff clears `trimTo` after the call, so today nothing breaks.
- fix: keep the last value on the actor and start only on a change, for example `if (typeof entry.trim === "boolean" && entry.trim !== actor.trimArg) trimFromRig(actor, entry.trim); actor.trimArg = entry.trim;`. Or keep the one-shot contract and repeat it in the T-216 handoff line for `dressHero`.

### minor 2: a version 2 save already past 240 stars sees a locked crown until its next match
- where: `src/config/progress.js:219` (`applyUnlocks` runs for version 1 only); seen through `src/hero/lantern/cards.js:22`
- what: such a save holds the `road.roadsEnd` card, which now lists `hat:crown`, and Home says ROAD COMPLETE, but the Locker shows the crown locked until one more match is played. The builder notes say this. It is one match, not a lost item.
- fix: outside the "ROAD only" part of `progress.js`, so a handoff to T-216: in `normalizeProgress`, also run `applyUnlocks` (or a ROAD-only pass for `kind !== "hero"`) for version 2 saves, and add the new key to `seen` so no NEW mark shows for an old step. Or accept and list it as deferred.

### minor 3: the first match frame draws the player's rig plain
- where: `src/tower/fighterView.js:161-166`
- what: the look goes on at the first `endStep`, when the team is known. A frame drawn before the first step shows the plain look. The builder lists this as deferred (the fix needs `towerWorld.js`).
- fix: T-216 (owns `towerWorld.js`): pass the team to `createFighterView` and dress the rig at creation. Accept as deferred for this WP.

### minor 4: second copies of pictures in the evidence folder
- where: `harness/evidence/T-217/try-1-verify-*.png`
- what: 4 of the 6 verifier pictures are byte for byte the same size as the builder's (`card-glowup`, `glowup-40px`, `home-891-glow`, `result-891-glow`). The orchestrator note says "no second copies". 12 pictures in all, so the cap of about 15 holds.
- fix: before the commit, keep one set (the verifier's or the builder's) and delete the other.

## Notes (not findings)
- The renders I looked at (`home-891-glow.png`, `result-891-glow.png`) show the lit door bar on Lug, the crown on Home, and the glow-up card still in the glow-up look. The crown is small at 891 x 411. The visual reviewer should judge if it reads as a crown and not a plain cap.
- A glow-up card that is not earned yet draws its dark shape with the extra part (for example Taper's second flame). IoU at 40 px is 0.992 or more, so the shape barely changes.
