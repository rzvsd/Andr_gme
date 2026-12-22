# T-67 round 5: code review

Reviewer: fresh code reviewer (did not build it). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree. Scope: `src/tower/fighterView.js` (new), `src/tower/towerWorld.js` (diff), `tests/towerMaps.test.js`
(diff). No project file was edited. The only file I wrote is this one.

Result: **pass**. 0 blockers, 0 majors, 3 minors (two carried and deferred with a reason, one new).

## Since round 4

- `src/tower/fighterView.js` (10:03) and `src/tower/towerWorld.js` (10:04) did not change.
- `tests/towerMaps.test.js` changed at 19:18, after the round 4 reviews. The change closes round 4 m-3: `runKoScript`
  now logs one object per fighter (`x`, `y`, `ko`, `inLocker`, `visible`, `tilt`, ...), and the checks read named
  fields. The replay row indexes are named constants (`REPLAY_KO = 6`, `REPLAY_TILT = 7`) with the row layout in a
  comment. The try-5 verifier logs (19:19 to 19:20) ran after this edit.

## What I checked

| Check | How | Result |
|---|---|---|
| Owned files only | `git status`, `git diff --stat` | Pass. T-67 changed `towerWorld.js`, `fighterView.js` (new), `tests/towerMaps.test.js` and its evidence folder. `tokens.js`, `src/hero/lantern/`, `tokens.test.js`, `versusHeroLayer.test.js` are T-68's. `PROGRESS.md` is the orchestrator's |
| Hot spots untouched | diff | Pass. `TowerScene.js` is not changed. `f.rig` stays on the fighter (`towerWorld.js:217`) for the scene |
| New parameters have defaults | `towerWorld.js:48-53` | Pass. `random` defaults to `() => Math.random()`. `makeRenderer` defaults to the old `WebGLRenderer` on a new canvas; `canvas = renderer.domElement` is that canvas, so the returned `canvas` is the same as before |
| Lint zero for owned files | repo root, `package.json` | Not applicable: no eslint, biome or prettier config and no lint script |
| No change of behaviour | old `towerWorld.js` (HEAD) against `fighterView.js` line by line | Pass. Old `rigState` (HEAD:517) was read only by the ko branch (HEAD:522); `driveKo` builds the same values after `f.ko -= dt`, which no field of it reads. `respawn` and `applyReplayRow` call `resetArms` with the x, y, facing the world has just assigned, as the old `resetArms(f)` read them. `setWeapon` is the old `equip` body. `replayRow` has the same 9 fields in the same order. `startReplay` resets `replayKo` as the old `replay.ko` did. Visibility rule stays in the world (`towerWorld.js:701`) |
| Leftover readers | grep `.alive.`, `.model`, `resetArms`, `replay.ko` in `src/` | Pass. Other hits are `gallery.js`, `options/page.js` and pickup `p.model` on their own objects |
| Bot random | `towerWorld.js:383-450` | Pass. All 6 bot calls use `random()`, in the old order |
| Dispose | `towerWorld.js:874-883`, `fighterView.js:103-111` | Pass. The view frees and removes the rig, world parts and held weapon first; the scene traverse then frees the rest. A cached weapon geometry freed twice is a no-op in three.js |
| Tests added and green | `npx vitest run`; `npx vitest run tests/towerMaps.test.js`; `npm run build` | Pass: 23 files, 242 tests (includes T-68 cases). `towerMaps.test.js`: 67 passed. Build passed in 2.53 s (chunk size warning only, as before) |
| Test quality | read the diff | Good. Stub renderer plus seed 7, 600 ticks and the replay, twice per map; light count 5 on every tick; another seed gives another log; the ko and locker script checks the hidden rig, the live ko tilt and the replay rows the bot's view receives. The monkeypatch of `p2.view.applyReplayRow` works because `applyFrame` looks the method up on each call |

## Findings

### m-1 (minor, carried, deferred, accepted) Pre-existing replay tilt loss is not yet in BUGS.md
- Where: `src/tower/fighterView.js:94` then `:98`; `src/hero/aliveLayer.js:108`; test note in `tests/towerMaps.test.js`
  (comment above "replays the locker and the knockout").
- What: `applyReplayRow` sets `rotation.z = tilt`, then `alive.update` overwrites it with the lean, so the replayed
  knocked-out fighter does not tip over. Same before T-67, so not a regression. T-67 does not own BUGS.md.
- Fix: T-69 (owns BUGS.md and `fighterView.js` next) logs it; a later WP applies the tilt after `alive.update` for ko
  rows and asserts the rig rotation in the replay. The orchestrator should carry this into the T-69 brief.

### m-2 (minor, carried, deferred, accepted) `f.view` shares its name with the world's camera `view`
- Where: `src/tower/towerWorld.js:56` (`const view = { w, h, px, ... }`) and `:216` (`f.view = createFighterView(...)`).
- What: no bug, but it slows reading and grep in the file T-69 edits next.
- Fix: optional rename in T-69 or later. The deferral reason (avoid churn on lines T-69 edits) is sound.

### m-3 (minor, new) The round 5 test edit has no fixer note
- Where: `harness/evidence/T-67/` (no `try-5-*-notes.md`); the edit is in `tests/towerMaps.test.js` `runKoScript`.
- What: the test file changed after round 4 (object rows, named replay indexes), but no evidence note says what changed
  or that it closes round 4 code m-3. The counts did not change (67 and 242), so the old fixer note is still correct.
- Fix: one line in a new fixer note, or in the PR description: "round 4 code m-3 fixed: ko script rows are objects per
  fighter; replay indexes are named constants".

## Verdict

0 blockers, 0 majors. Exit rule met for the code review. Owned files only, no hot spot touched, new options have
defaults, no linter to run, tests added and green, build green.
