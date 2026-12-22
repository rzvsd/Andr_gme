# T-217 round 1: behaviour review

Reviewer: behaviour. I did not build this WP. I did not edit project files.

## What I checked
- The diff of the T-217 owned files: versusHeroLayer.js, uiKit.js (`renderHeroes`), fighterView.js, MenuScene.js,
  GameOverScene.js, lanternCard.js, creatures.js (glow-up data), cosmetics.js, buildLantern.js (cap), cards.js
  (roadsEnd), progress.js (ROAD).
- `npm test` (full suite): 23 files, 767 tests pass. Scratch build (`vite build`, outDir outside the repo): passes, only
  the chunk size warning. Logs are in my scratchpad, not here.
- Builder notes, verifier report, `check.mjs` and `browser.mjs` coverage, the verify pictures of Home and Result.
- `harness/research/` does not exist in this checkout, so there is no audit action list to replay. I checked the flows
  of the changed screens by reading the code instead.

## Flows and failure paths
| Flow | Result |
|---|---|
| Home P1 wears the glow-up only when the switch is ON and the glow-up is open | OK (`wearsGlowUp` needs both) |
| Result P1 wears the glow-up; the guest stays plain | OK |
| Match: team 0 wears the glow-up, the bot never does, same creature too | OK. Gameplay rows are the same with it on and off (test) |
| Save not readable (garbage, no localStorage) at match start | OK. `load` catches, `normalizeProgress` gives a fresh save, so the rig stays plain |
| Old save with `hat:none` | OK. Loads, keeps it, wears no cap. Locker page index clamps at 0 (`Math.max(0, ...)`) |
| Locker and hero lab lists | OK. `none` is not enumerable, `crown` is listed and has a road step |
| Result big card: during the moment a tap skips, after it a tap opens the book | OK. Disabled when `game.scenes` has no "book"; `openBook` returns false safely when `switchScene` fails |
| BACK from the book (`seen`) | OK. Big card still in frame 1, one small card per frame after (`facesShown`) |
| Head line with no map | OK. No leading separator, daily and versus |
| `drawCard` `dim` | OK. Same 0.78 alpha on the picture only; `withDimPictures` is gone, no ctx patching left |
| Glow-up card still (`glowUpOfCard`) and the still cache key | OK. The key holds the look, so a plain and a glow-up still never mix |
| Trim from the rig's look (`trimFromRig`) | OK. Read against `motion.trim`: a trim toward the shown look starts and ends on it |

## Findings

### minor 1: the guest plays its win again on every BACK from the book
- where: `src/scenes/GameOverScene.js:352` (the guest entry, `win: there && won`).
- what: the hero layer is cleared on exit, so on BACK (`seen`) the guest actor is new and `win` is true in its first
  frame. The guest plays its full win again each time the player comes back from the book. The P1 entry already has
  `!this.seen`. This line predates T-217, but the file is owned here and the WP handoff covers the `seen` path.
- fix: `win: there && won && !this.seen`.

### minor 2: a fast double tap on the big card skips the moment and then opens the book
- where: `src/scenes/GameOverScene.js:174` (`pressCard`).
- what: the first tap sets `cardMs` to `times.end`, so the second tap a moment later opens the Lantern Book. A player
  who taps twice to skip lands in the book by accident.
- fix: open the book only when the moment ended some time ago, for example keep `this.skippedAt = this.t` in
  `skipMoment` and open the book only if `this.t - this.skippedAt > 0.3`.

### minor 3 (handoff, progress.js normalize is not owned): a version 2 save past 240 stars sees the crown locked
- where: `src/config/progress.js:219` (`applyUnlocks` runs only for version 1 saves).
- what: a player who already has 240 stars or more sees CROWN locked in the Locker until the next match ends, while
  the Home says ROAD COMPLETE. The builder notes say so. The next match fixes it, so it is minor.
- fix (T-216 or the owner of `normalizeProgress`): give missing non-hero road steps on load, for example
  `for (const s of ROAD) if (s.kind !== "hero" && state.stars >= s.stars && !state.unlocked.includes(itemKey(s.kind, s.id))) state.unlocked.push(itemKey(s.kind, s.id));`
  Leave it out of `newCards` so nothing is marked new twice.

### minor 4: the match reads the save inside the world step
- where: `src/tower/fighterView.js:165` (`loadProgress()` in the first `endStep`).
- what: it parses and normalizes the whole save in a game tick, once per match. It is cheap today, but the view now
  depends on storage, and a headless sim without localStorage logs a storage warning per match (the builder had to stub
  it in `tests/towerMaps.test.js`). The first drawn frame can also show the plain look (builder notes, Deferred).
- fix (handoff, TowerScene.js and towerWorld.js are not owned): TowerScene reads `wearsGlowUp(progress, hero)` once on
  enter and passes it to `createTowerWorld`, which hands it to the team 0 view at creation. Then fighterView needs no
  import of progress.js.

### minor 5: `trim` restarts on every frame it is given
- where: `src/scenes/versus/versusHeroLayer.js:261`.
- what: the doc says "once, in the frame it is given". A caller that passes a boolean each frame keeps calling
  `motion.trim`; after the swap that resets `trimT` to the dip point each frame, so the trim never ends. No caller passes
  `trim` yet (the Locker handoff sets `trimTo = null` after one call), so nothing breaks now.
- fix: keep the last value on the actor and call `trimFromRig` only when it changes, or say in the doc comment that the
  caller must clear it after one frame (the handoff text already does).

## Score
4.6 out of 5. No blocker, no major. All flows above work; tests and build pass. The five findings are small, and
three of them sit in files this WP does not own.
