# T-216 round 3, code review

Reviewer: code (correctness, WP rules of swarm.md section 5, tests). I did not build this WP. I edited no project file.

## What I checked

- The whole uncommitted diff over 990f5ca (23 files). A close read of the files that changed after round 2:
  `tests/towerMaps.test.js` (new case "the warm-up draws the hidden landing dust once before the match, then hides it
  again"), `src/tower/towerWorld.js` (warm-up draw and comment), `project overview/BUGS.md` (BUG-041 closed, BUG-044
  and BUG-045 point to the phone run, BUG-047 logged).
- A fresh read of the rest: `fighterView.js` (legacy view out), `TowerScene.js` (glow-up read once), `LockerScene.js`
  (`dressHero` out, `worn`, book button), `GameOverScene.js` (skip guard), `lanternCard.js` (`stillKey`, `picture`,
  `family`), `LanternBookScene.js` (two shelves a row), `heroLab.js` and `cosmetics.js` (`composeDef` moved),
  `settings.js` (`reduceFlashing`), `src/hero/options/` (dead fields), `page.js` (narrow readouts).
- The T-216 row in `harness/TASKS.md`, `round-2-code.md`, the builder notes and the verifier `report.md`.
- Ran it myself: `npx vitest run`: 23 files, 782 tests pass, exit 0. `vite build` into a scratch outDir: pass. The
  built game bundle has no trace of the old rig (no `deadpan`, `AliveLayer` or Verlet arm code).
- No lint tool is in the repo. Orphan scan by hand: every import left in the changed files is used (`THREE` and
  `readRow`/`writeRow` in `fighterView.js`, `wearsGlowUp` in `LockerScene.js`, `stillKey` in the book,
  `SKIP_GUARD_SECONDS` in `tests/versusHeroLayer.test.js`). `ROW`, `heroLayer`, `wearGlowUp`, `heroLookId` left with
  their last users.
- New parameters have defaults: `createFighterView(..., {} = {})`, `drawCard` `picture`/`family` true, `stillKey`
  defaults, `buildBookLayout(..., { pair = false } = {})`. `addLabel` got a 4th argument with no default, but its only
  caller passes it.
- Privacy scan of `harness/evidence/T-216/`: no user name, home path, temp path, drive path or local IP in any text
  file. No em dash in the doc diffs or the evidence notes.

## Round 2 findings: status

| R2 # | Status | Note |
|---|---|---|
| 1 No test holds the warm-up draw | fixed | `tests/towerMaps.test.js:1758`: a stub `render` records the visible nodes; the case expects 1 or more draws during `createTowerWorld`, the landing dust of each fighter visible in the first draw, and hidden after. If the `renderer.render` line goes, `shown.length` is 0 and the case fails. |
| 2 Too many pictures in the evidence folder | open, worse | Now 21 PNG files (the try-3 verifier added 5 more copies). See finding 2. |
| 3 Pair view scroll end leaves an empty 80 px | open, deferred | Unchanged; shows only with 3 or more creatures in a family (none today). Fine to defer. |

## Correctness notes (checked, fine)

- Warm-up draw: runs once in `createTowerWorld`, before `resize`, on the world's own canvas. TowerScene copies that
  canvas only after `world.render`, so the frame with every hidden part shown never reaches the screen. Hidden nodes are
  hidden again and the sample group leaves the scene after the draw.
- Glow-up: TowerScene reads the save once in `onEnter` (`wearsGlowUp(progress, defs[0].id)`), uses the DEV-adjusted
  `defs`, so the id matches the rig it dresses. The world passes `team === 0 && Boolean(options.glowUp)`; the bot never
  wears it. The view calls `setGlowUp` before `limitLight`, so glow-up materials get the match light cap from frame 1.
  The TowerScene case proves save to scene to world, ON and OFF.
- Legacy path: every `f.view.drive/driveKo/onShoot/onHit/onJump/onLand/setFace` call is gone from the world. The
  landing rule (`landVy < -7`, no land bit on a jump tick) is unchanged. `applyReplayRow(row, dt)` and `draw(alpha)`
  match the creature view's signatures; `first` still feeds `prevX`/`prevY` in the world.
- Locker: `trim` goes to the hero layer once per tap (`trimTo` cleared in the same frame), and the layer runs the trim
  before `wearGlowUp`, as the T-217 handoff says. `worn()` maps a `none` cap to BARE for both the ON chip and the page
  the tab opens on.
- Result skip guard: `skippedAt` starts at `-Infinity` and `this.t` counts in `update`, so an unskipped or `seen` card
  opens the book at once, and a tap less than 0.3 s after a skip does nothing.
- Book: the open card's first-in-line key (`stillKey(..., { px, turn: o.turn })`, family default true) equals the key
  of its `drawOne` (`open: true` gives `family: true`, same `turn`). Shelf faces use `family: false` on both the key and
  the draw. Pair taps, drag limits, snap and `showCard` use the shelf's own `shown`.
- Gameplay: the seeded test on every map compares a capped, painted, glowing pair with a plain pair (log, events,
  lights). Looks do not change play.

## Findings

| # | Severity | Where | What is wrong | Fix |
|---|---|---|---|---|
| 1 | minor | `harness/evidence/T-216/` (no `try-3-builder-notes.md`) | The round-3 fix (the warm-up test at `tests/towerMaps.test.js:1758`, the BUGS.md edits for BUG-041, BUG-044, BUG-045 and the new BUG-047) has no builder notes. The try-2 notes predate it. Only the round-3 reviewers describe it. The rule is that builders write notes in `try-<n>-*.md`. | Orchestrator or fixer: add a short `try-3-builder-notes.md` (what changed after round 2, test count 782, which R2 minors are fixed or deferred), or fold it into the commit message. |
| 2 | minor | `harness/evidence/T-216/*.png` (21 files) | Over the "about 15 pictures, no second copies" rule. The three verifier runs copied the same 5 pictures (`try-1-verifier-*`, `try-2-verifier-*`, `try-3-verifier-*`), and several are byte-identical to the builder set (for example `locker-891.png` and every `*-verifier-locker-891.png` are 146,253 bytes). | Orchestrator, before commit: keep one set (the try-3 verifier set, plus `try-2-book-891-creatures.png` if wanted) and drop the older copies. Update the file names in `report.md` if they are dropped. |
| 3 | minor | `src/scenes/LanternBookScene.js:28-32,45` | Carried from round 2 (#3). In a half, the view holds 2 whole cards and 68 px of a third, but the scroll end is `(count - 2) * PITCH_X`, so at a shelf end the last 80 px of the view are empty. No family has 3 creatures today. | Deferred with a trigger: when a family gets its 3rd creature, end the scroll where the last card meets the view's right edge. |

## Verdict

pass: 0 blockers, 0 majors, 3 minors. Trend: round 1, 6 minors; round 2, 3 minors; round 3, 3 minors (1 fixed, 1 new
process minor, 2 carried). The phone run (A-65 FPS, Q-2, BUG-044, BUG-045, bot strength, faint glow-ups, 120 Hz, early
hitch on a real GPU, Result and book first frames) is owner work that is still pending. It is not a defect here.
