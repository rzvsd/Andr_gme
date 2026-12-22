# T-217 builder notes, try 1

Baseline: red (`try-0-baseline.log`, 18 parts of `check.mjs` fail). After the build: `try-1-check.log` (0 failed),
`try-1-test.log` (767 tests pass, 23 files), `try-1-build.log` (build passes, scratch outDir), `try-1-browser.log`
(0 failed).

## What changed
| File | Change |
|---|---|
| `src/scenes/versus/versusHeroLayer.js` | Actor entries take `glowUp` and `trim`. `trim` (a boolean) starts the trim moment once, in the frame it is given, before the steps. `glowUp` puts the look on with `wearGlowUp` before `applyPose`; left out, the rig keeps its look (the Locker still dresses the rig itself with `dressHero` until T-216). `snapshot(def, pose, w, h, { glowUp })`. |
| same file, `trimFromRig` | A trim starts from the look the rig shows, not from `!on`: when no trim runs and the rig already shows `on`, it calls `motion.trim(!on)` then `motion.trim(on)`. The second call aims the same trim back before its swap, so the look never changes. motion.js is not owned here, so this is the workaround for the handoff `motion.trim(on, from)`. |
| `src/ui/uiKit.js` | `renderHeroes` passes `glowUp` and `trim`. |
| `src/scenes/MenuScene.js` | Home P1 actor: `glowUp: wearsGlowUp(p, p.equipped.hero)`. |
| `src/scenes/GameOverScene.js` | Result P1 actor: `glowUp: wearsGlowUp(progress, hero of playerLook)`. The guest stays plain. `withDimPictures` is gone; the cards get `dim: PICTURE_ALPHA` (same 0.78). The head line joins its parts, so no leading `·` without a map (daily too). The big card: during the moment a tap skips it; after it a tap opens the book at that card (`openBook`); disabled when `game.scenes` has no "book". Back from the book (`seen`): the big card makes its still in the first frame, each small card one frame later (`facesShown`). |
| `src/ui/lanternCard.js` | `drawCard` option `dim` (alpha of the picture only). A glow-up card (`glowUpOfCard`) asks for a still with `glowUp: true`; a card without a creature shows the player's own creature in the look it wears (glow-up too). The still key has the look. |
| `src/tower/fighterView.js` | At the first `endStep`, the rig of team 0 (the player) gets `setGlowUp(wearsGlowUp(loadProgress(), def.id))`. The bot never does, also when it is the same creature. Read once per rig. |
| `src/hero/cosmetics.js` | New cap `crown` ("Crown"). `none` stays in HATS for old saves but is not enumerable, so `Object.keys(HATS)` (Locker, hero lab) leaves it out. Reason: with `none` off the road, the Locker would draw `roadStep(none).stars` of null and throw for every new save (LockerScene.js is not owned here). |
| `src/hero/lantern/buildLantern.js` | `capGeometry`: a shape with `points` is a band with a ring of 5 cone points. Inside the cap limit (0.3 u) after the shared scale. |
| `src/config/progress.js` | ROAD step 240 is `hat:crown`. |
| `src/hero/lantern/cards.js` | `roadsEnd.items`: `palette:bone`, `hat:crown`. |
| `src/hero/lantern/creatures.js` | Glow-up data only: Lug `doorLit` 0.36 x 0.06 u (was 0.03) at y 0.70; Taper tint `#ffeeb8` (chroma 19 to 28, luminance 0.86); Glint tint `#d6f4ff` (chroma 5 to 11, luminance 0.86). Both stay over `RULES.faceCoreLum` 0.85. IoU at 40 px unchanged (`iou.json`). |
| tests | `tests/versusHeroLayer.test.js`: block "glow-up everywhere and the Result card fixes (T-217)", 23 cases. `tests/towerMaps.test.js`: "glow-up in the match", 9 cases, and an empty save stub when a test has none (the player rig reads the save once; without it every world logged a storage warning). `tests/progress.test.js`: the road id list (none to crown) and "the last Star Road step (T-217)", 11 cases. |

## Old saves
- A save with `hat:none` loads, keeps it on and wears no cap; `itemName` is still NO CAP. It is in no list.
- A version 1 save at 240 stars or more gets `hat:crown` on load (applyUnlocks).
- A version 2 save that is already past 240 gets the crown with its next match, and the Result shows NEW CAP: CROWN.
  `normalizeProgress` runs `applyUnlocks` for version 1 only; I did not change that.

## Gameplay numbers
None changed. Match test: the same seed and input give the same fighter rows with the glow-up on and off.
The glow-up parts are face parts inside the body.

## Evidence (891 x 411)
- `home-891-glow.png`: Home, Lug with the glow-up (lit door bar) and the crown.
- `result-891-glow.png`, `card-glowup.png`: Result of the 10th win with Lug: P1 in the glow-up, the new LUG GLOW-UP card
  with its still in the glow-up look (2 x).
- `match-891-glow.png`, `match-891-glow-near.png`: `?fighters=lug,lug`, the intro: the player's Lug (red) lit bar, the
  bot's Lug (blue) plain. The near picture is 2 x.
- `glowup-40px.png`, `iou.json`: the T-211 sheet after the data change; IoU 0.992 to 1.000.
- Scripts: `check.mjs` (no browser), `browser.mjs` with `vite.mjs` (port 5188, no watcher; it stops its own server).
  `.gitignore` ignores `harness/evidence/*/*`: the files need `git add -f`.

## Handoffs (files this WP does not own)
1. `src/scenes/LockerScene.js` (T-215 now, T-216 removes `dressHero`): pass the look on the entry instead, then delete
   `dressHero`:
   `{ slot: "locker-p1", heroId, ..., glowUp: !(this.tab === "hero" && this.preview) && (this.peek || wearsGlowUp(this.progress, this.progress.equipped.hero)), trim: this.trimTo ?? undefined }`
   and set `this.trimTo = null` after the call. The layer then starts the trim from the rig's look.
2. `src/hero/lantern/motion.js` (optional): `trim(on, from)` so the start look is a parameter; then `trimFromRig` in the
   layer can call it in one line.
3. T-215 tests: the Result big card opens the book only when `game.scenes.has("book")`. A fake game in a test needs a
   `scenes` Map with "book" for that path.

## Deferred
- The first frame of a match can draw the player's rig before its first step, so in that frame it is plain. The world
  steps in the intro too, so it is one frame at most. A fix needs the team at view creation (towerWorld.js, not owned).
