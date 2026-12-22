# T-216 round 2, code review

Reviewer: code (correctness, WP rules of swarm.md section 5, tests). I did not build this WP. I edited no project file.

## What I checked

- The whole uncommitted diff over 990f5ca (23 files), with a close read of the try-2 changes:
  `src/tower/towerWorld.js` (`warmUp` draw), `src/scenes/LanternBookScene.js` (one label column, two halves a row),
  `src/ui/lanternCard.js` (`stillKey`, `picture`, `family`), and the new cases in `tests/towerMaps.test.js` and
  `tests/menuLayout.test.js`.
- The T-216 row in `harness/TASKS.md`, `round-1-code.md`, `try-2-builder-notes.md` and the verifier `report.md`.
- Ran it myself: `npx vitest run`: 23 files, 781 tests pass, exit 0. `vite build` into a scratch outDir: pass.
- Orphan scan (no lint script in the repo): every import left in `fighterView.js`, `LockerScene.js`, `heroLab.js`,
  `LanternBookScene.js` is still used. No `ownMat`, `groupMats`, `flicker`, `shape: "ring"` or `shared.ring` is left in
  `src/hero/options/`. `composeDef`, `wearableLayers`, `dressHero` and the legacy view have no caller left.
- Privacy scan of the evidence folder: no user name, home path, temp path or local IP in any text file. (Two PNG files
  match "C:/" as 3 random bytes in the image data; that is not text.) No em dash in the doc diffs or the notes.

## Round 1 findings: status

| R1 # | Status | Note |
|---|---|---|
| 1 TowerScene wiring untested | fixed | New case runs the real `TowerScene.onEnter` on a saved switch ON and OFF, with the world module wrapped. It checks the rig before any step and the option passed. The builder's mutation check (`defs[1].id`) makes it fail. The `finally` undoes the mock, the module reset and the globals. |
| 2 `reduceFlashing` boolean vs tri-state | handed off | Kept as a boolean. A clear merge handoff is in the try-2 notes. Fine for this WP. |
| 3 chevron 3 px from the next label | fixed | Left chevron now ends at x 439, the right label column starts at x 463. The test checks the chevron edge with 4 cards a shelf. |
| 4 5 s frame at frame 47 | fixed | Cause named (first draw of the landing dust). `warmUp` now does one offscreen `renderer.render` after `compile`. `try-2-hitch.json` shows no frame over 250 ms. |
| 5 `src/hero/options/` scope | handed off | Orchestrator confirms at commit. No code change needed. |
| 6 `ROW.tilt` dead column | handed off | `towerReplay.js` is not in `owns`. |

## Correctness notes (checked, fine)

- `warmUp` draw: it runs before `resize`, on the world's own canvas. TowerScene copies that canvas only after
  `world.render`, so the frame with every hidden part shown is never on screen. The glow-up is set on the rig before
  `warmUp`, so its materials compile and draw there too.
- `createFighterView` now gets only `{ reduceFlashing, glowUp }`. The old view read nothing else from `options`.
- `applyFrame` still uses `first` for `prevX`/`prevY`; only the view argument went away. No orphan.
- Book, two halves: taps map to `row * 2 + (x >= 463)`; an odd last row gives an index past the end, which maps to
  `null`. `maxScrollX` takes the half's `shown` (2) in the drag, the snap and `showCard`; `maxScrollY` counts rows.
  `showCard` with 7 shown gives the same snap as before (`floor(6 / 2)` = 3).
- `stillKey` and `drawCard` build the same rows from the same options (`family`, `turn`, `lit`), so the plate height
  and the still size match. `drawOne` passes one `look` object to both. The open card uses `family: true` on both
  sides. The test checks the key for front, detail, glow-up and a `family: false` face, and that `picture: false`
  asks the cache for nothing.
- Result skip guard: `skippedAt` starts at `-Infinity`, so a moment that ends by itself opens the book at once. The
  double tap case checks 0.25 s (no book) and 0.3 s (book).
- Locker: BACK ends at x 144, LANTERN BOOK spans 152 to 312, the first tab starts at 372. `trim` goes to the hero
  layer once; the test counts it.
- Gameplay: the seeded test on every map compares a capped, painted, glowing pair with the plain pair (log, events,
  lights). Looks do not change play.

## Findings

| # | Severity | Where | What is wrong | Fix |
|---|---|---|---|---|
| 1 | minor | `src/tower/towerWorld.js:940-942` | No test holds the new warm-up draw. The fix for the 5 s hitch is one `renderer.render` line. If a later edit drops it, all 781 tests still pass. Only a browser hitch run would show it, and that is not in `npm test`. | Extend an existing stub renderer case: count `render` calls during `createTowerWorld` (expect 1 or more), and check that the landing dust mesh was visible at that call. |
| 2 | minor | `harness/evidence/T-216/` | 16 PNG files, over the "about 15 pictures, no second copies" rule. The verifier copies (`try-1-verifier-*`, `try-2-verifier-*`) repeat the 5 builder pictures twice. | Orchestrator: before commit, keep one set (the latest verifier set or the builder set) and drop the older copies. |
| 3 | minor | `src/scenes/LanternBookScene.js:28-32,45` | In a half, the view holds 2 whole cards and 68 px of the next (`PAIR_VIEW_W` 268), but the scroll end is `(count - 2) * PITCH_X`. At the end of a shelf the last card sits at 100 to 188 px and the last 80 px of the view are empty. On MOMENTS the view fits its 7 cards exactly, so there is no gap there. Only shows with 3 or more creatures in a family (none today). | Leave as is until a family has 3 creatures (the builder's own re-check note), or then end the scroll so the last card meets the view's right edge and snap the last step to it. |

## Verdict

pass: 0 blockers, 0 majors, 3 minors. The phone run (A-65, Q-2, BUG-044, BUG-045, bot strength, faint glow-ups,
120 Hz, early hitch on a real GPU) is owner work that is still pending. It is not a defect here.
