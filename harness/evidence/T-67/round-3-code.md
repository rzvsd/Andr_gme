# T-67 round 3: code review

Reviewer: fresh code reviewer (did not build it). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree. Scope: `src/tower/fighterView.js` (new), `src/tower/towerWorld.js` (diff), `tests/towerMaps.test.js`
(diff). No project file was edited.

Result: **pass**. 0 blockers, 0 majors, 4 minors.

## Since round 2

- `src/tower/fighterView.js` (10:03) and `src/tower/towerWorld.js` (10:04) did not change since round 1.
- `tests/towerMaps.test.js` (10:29) now checks the ko tilt in the replay rows the bot's view gets (round 2 code m-1,
  test part: fixed).
- `try-1-builder-notes.md` (10:06) and `report.md` (10:31) did not change. Round 2 code m-2 (Math.random deferral
  not written down) is still open.

## What I checked

| Check | How | Result |
|---|---|---|
| Owned files only | `git status`, `git diff --stat` | Pass. T-67 changed `towerWorld.js`, `fighterView.js`, `tests/towerMaps.test.js` and its evidence folder. `tokens.js`, `src/hero/lantern/`, `tokens.test.js`, `versusHeroLayer.test.js` belong to T-68. `PROGRESS.md` is the orchestrator's |
| Hot spots untouched | diff | Pass. `TowerScene.js` is not changed. `f.rig` stays on the fighter (`towerWorld.js:217`) for `TowerScene.js:542` |
| New parameters have defaults | `towerWorld.js:48-53` | Pass. `random` defaults to `() => Math.random()` (called at each use, so a stubbed `Math.random` still applies). `makeRenderer` defaults to the old `WebGLRenderer` on a new canvas; `canvas = renderer.domElement` is that canvas. The only caller (`TowerScene.js:119`) passes neither |
| Lint zero for owned files | `package.json`, config files | Not applicable: no linter in the repo (no eslint config, no lint script) |
| No change of behaviour | line by line against the removed code | Pass. `respawn` (rotation, position, arms, face in the old order, after the world assigns x, y, facing), `drive`, `driveKo` (state has no `ko` field, so building it after `f.ko -= dt` gives the same values), `setWeapon` (old `equip` body, `f.model` renamed `held`), visibility rule kept in the world (`towerWorld.js:701`), same 9 replay fields, `startReplay` resets `replayKo` like the old `replay.ko`, `applyReplayRow` keeps the call order, muzzle calls at `:289` and `:412` unchanged |
| Leftover readers | grep `.alive.`, `f.model`, `replay.ko`, `resetArms` in `src/` | Pass. Only `gallery.js` and `options/page.js` use `.alive` on their own objects. `towerWorld.js:672` `p.model` is a pickup |
| Bot random | grep `Math.random` in `src/tower/` | Pass. All 6 bot calls use `random()` in the old order. Left on `Math.random`: `lightPool.js:43`, `mapEvents.js:274` (visual only, see m-2) |
| Dispose | `towerWorld.js:874-883`, `fighterView.js:103-111` | Pass. The view frees the rig, worldParts and held weapon and removes them from the scene; the scene traverse frees the rest. Any second `dispose()` on a cached weapon geometry is a no-op in three.js |
| Tests added and green | `npx vitest run`; `npx vitest run tests/towerMaps.test.js`; `npm run build` | Pass: 23 files, 242 tests (count includes T-68 cases). `towerMaps.test.js`: 67 passed. Build passed in 2.58 s (chunk size warning only, as before). New cases: same 10 s (600 ticks) state log twice per map with a stub renderer and seed 7; 5 point lights every tick; another seed gives another log; scripted locker and knockout per map with replay, checked twice |
| Test quality | read the diff | Good. The logs hold fighter state, rig position, tilt and visibility, plus the replay frames. The ko test reads the rows the view gets, so a row with no tilt fails. The "another seed" case proves the bot reads `options.random` |

## Findings

### m-1 (minor) Pre-existing replay tilt loss is still not in BUGS.md
- Where: `src/tower/fighterView.js:94` then `:98`; `src/hero/aliveLayer.js:108`; test note at `tests/towerMaps.test.js:702-703`.
- What: `applyReplayRow` sets `rotation.z = tilt`, then `alive.update` overwrites it with the lean. The replayed
  knocked-out fighter does not tip over. Same before T-67, so not a regression, and T-67 must not change the look.
- Fix: T-69 (owns `project overview/BUGS.md` and `fighterView.js` next) logs it. A later WP applies the tilt after
  `alive.update` for ko rows and then asserts the rig's rotation in the replay.

### m-2 (minor) Math.random left in flicker and sparks, still not listed as deferred
- Where: `src/tower/lightPool.js:43`, `src/tower/mapEvents.js:274`; `harness/evidence/T-67/try-1-builder-notes.md`.
- What: open since round 1. Visual only, so the state log is not affected, but swarm.md section 5 wants minors fixed
  or listed as deferred with a reason. A later light-intensity or pixel check through the seeded world would not repeat.
- Fix: one line in the T-67 notes: "Deferred: flicker and spark randomness stay on Math.random (visual only, outside
  T-67 owns); pass `random` to the pool and map events when a check needs it."

### m-3 (minor) Builder notes are stale after the round 2 test change
- Where: `harness/evidence/T-67/try-1-builder-notes.md:14-15`, `:26`.
- What: the notes say "7 new cases" and "213 tests". The file now has 16 new cases (7 plus 9 knockout and locker
  cases). A later reader of the evidence gets the wrong count and does not learn about the ko and locker coverage.
- Fix: add a short try-2 note (or update the line) with the 9 new cases and the current count.

### m-4 (minor) `f.view` shares its name with the world's camera `view`
- Where: `src/tower/towerWorld.js:56` (`const view = { w, h, px, ... }`) and `:216` (`f.view = createFighterView(...)`).
- What: no bug (one is a local, the other a property). But `view.w` and `f.view.drive` sit in the same file, and T-69
  edits both. It makes grep and reading slower.
- Fix: optional, in T-69 or later: name the property `f.look` or `f.fighterView`, or rename the camera box `viewBox`.
  Not worth a T-67 change now, because behaviour and the screenshots are already proven.
