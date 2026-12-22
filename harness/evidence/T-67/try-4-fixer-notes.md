# T-67 fixer notes, after review round 3 (2026-12-17)

No code change in this round. `src/tower/towerWorld.js`, `src/tower/fighterView.js` and
`tests/towerMaps.test.js` are the same as in round 3. This note updates the counts in
`try-1-builder-notes.md` and lists the open minors as deferred, with a reason for each.

## Current counts (replaces try-1 lines 14-15 and 26)
- `tests/towerMaps.test.js` has 16 new T-67 cases:
  - 7 from try 1: the seeded world gives the same 10 s state log twice on each map, keeps 5 point lights every
    tick, and gives a different log with another seed.
  - 9 from rounds 1 and 2: a scripted locker and knockout round on each map. It checks the 'locker' and 'ko'
    events, the hidden rig in the locker, the live ko tilt above 1, the replay rows the bot's view receives
    (a ko row with |tilt| above 1, a hidden-rig frame), and the same log and replay on two runs.
- `npx vitest run`: 23 files, 242 tests pass. This count includes the T-68 cases in the same checkout.
- `npx vitest run tests/towerMaps.test.js`: 67 tests pass.
- `npm run build`: pass (chunk size warning only, as before).
- Lint: the repo has no linter (no eslint config, no lint script).

## Deferred minors
- m-1, replay ko tilt (`fighterView.js` applyReplayRow, then `aliveLayer.js:108`): deferred to T-69. This bug
  was there before T-67. T-67 must not change behaviour, and T-67 does not own `project overview/BUGS.md`.
  T-69 owns BUGS.md and `fighterView.js` next. It logs the bug. A later WP applies the tilt after
  `alive.update` for ko rows, then asserts the rig rotation in the replay.
- m-2, `Math.random` in light flicker (`src/tower/lightPool.js:43`) and crate sparks (`src/tower/mapEvents.js:274`):
  deferred. They are visual only, so the state log does not change. Both files are outside the T-67 owns.
  Pass `random` to the light pool and map events when a check needs them.
- m-3, stale counts in `try-1-builder-notes.md`: fixed by this note. The orchestrator asked fixers not to edit
  existing evidence files, so the counts are here and not in the try-1 file.
- m-4, `f.view` (fighter view) and the local camera box `view` in `towerWorld.js`: deferred to T-69 or later,
  as the round 3 review advises. The behaviour and the screenshots are already proven. A rename now would touch
  about 20 lines of the shared file just before T-69 edits the same lines.

## Blocker A-63 and A-64
T-67 cannot close these alone. TASKS.md lists T-67 as "makes their checks possible". T-67 supplies the seeded
world, `options.makeRenderer`, `options.random` and the `fighterView.js` seam. The A-63 and A-64 checks need the
later tasks T-68 to T-216.
