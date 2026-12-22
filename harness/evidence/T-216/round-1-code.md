# T-216 round 1, code review

Reviewer: code (correctness, WP rules of swarm.md section 5, tests). I did not build this WP. I edited no project file.

## What I checked

- The whole uncommitted diff over 990f5ca (23 files): the cut-off builder's part and the try-1 part.
- The T-216 row in `harness/TASKS.md` (owns, handoffs, check) and the builder notes (`try-1-builder-notes.md`).
- Ran it myself: `npx vitest run`: 23 files, 780 tests pass (769 at 990f5ca). `vite build` into a scratch outDir:
  pass. No lint config is in the repo, so "lint zero" means no orphan imports: I found none in the changed files
  (`heroLayer` and `wearGlowUp` left LockerScene with `dressHero`; `heroLookId` left the book; `PUDD`, `NINJA`,
  `createProgress`, `saveProgress` left `tests/towerMaps.test.js`).
- Privacy scan of `harness/evidence/T-216/`: no user name, home path, temp path or local IP. No em dash in the new
  doc text or the evidence notes. 10 pictures (cap about 15).

## Verdict

pass: 0 blockers, 0 majors, 6 minors.

The legacy path is out. `fighterView.js` builds only creature rigs, and the world calls none of the old no-op hooks.
The land sound rule (`landVy < -7`) is the same. The glow-up goes in when the rig is made. TowerScene reads the save
once and the world passes the glow-up to team 0 only. No save read is left in a tick. Cosmetics and the glow-up do not
change play: a seeded test on every map compares a capped, painted, glowing pair with a plain pair. `composeDef` and
`wearableLayers` moved into `heroLab.js`, its only user, and the dev pages still build. `dressHero` is gone and the
Locker hands `glowUp` and `trim` to the hero layer. The test checks that the trim fires once. BARE shows ON for a
`none` save. The book now uses one `stillKey` for the card and the book, and `picture: false` replaces the
`ready: false` copy. A test proves that both keys are the same for front, detail and glow-up cards. The Result skip
guard is right: `skippedAt` starts at `-Infinity`, so a card that was never skipped opens the book at once.

## Findings

| # | Severity | Where | What is wrong | Fix |
|---|---|---|---|---|
| 1 | minor | `src/scenes/TowerScene.js:139`, `tests/towerMaps.test.js:2406` | The old glow-up tests went from save to rig: they stubbed the save and read `p1.rig.state.glowUp`. They now pass `{ glowUp }` straight to `createTowerWorld`. So no test covers the new step, where TowerScene reads `wearsGlowUp(progress, defs[0].id)` and passes it on. Example: if `glowUp` is dropped there or computed for the wrong id, every test still passes. Only the browser picture `match-glint-glowup-near.png` would show it. | Extend an existing TowerScene test. Save `glowUps: [id]`, run `onEnter` with the stub renderer (or spy on `createTowerWorld`'s options), and expect `world.p1.rig.state.glowUp === true`. Then check `false` with the switch OFF. |
| 2 | minor | `src/config/settings.js:12,86`, `tests/settings.test.js:49,72` | The handoff said: check after the Home and Settings merge, else add `reduceFlashing`. The builder added it as a boolean with default `false`. The unmerged Home and Settings branch (`claude/project-thread-47l1qi`, its `settings.js` lines 14 and 107) stores it as a tri-state: `null` means follow the system's reduced motion. The two will conflict on merge, and the two tests assert different defaults (`false` and `null`). The rule is to keep the merge easy, not to change behaviour now. | Add a handoff line for the merge: the Home branch's tri-state wins, and this WP's `reduceFlashing` test is then rewritten to its default. Or align now: `null` default with the same coercion. |
| 3 | minor | `src/scenes/LanternBookScene.js:27-29,366` | CREATURES has two shelves a row. The right chevron of the left shelf sits at view end + 7 ± 4 (x 435 to 443). The right shelf's label column starts at x 446, so the gap is 3 px. The layout test only checks the view end against the next label (14 px), not the chevron. It shows only when a family has 4 or more creatures (no family has that today, but the test with 5 cards a shelf makes it). | Widen `PAIR_W` by about 8 px, or end the left view 8 px earlier. Make the test check the chevron's right edge too. |
| 4 | minor | `harness/evidence/T-216/probe.json` (tower and depot, frame 47) | One frame takes 5,026 ms on TOWER and 5,323 ms on DEPOT, at the same frame index (47). SPIRE has none. The notes say it is "likely the first draw of a new effect" and pass it to the phone run, but no cause was found. A stall at a fixed frame is most likely a shader compile on the first reveal, shot or flash. On a phone that is a visible hitch in the first second of play, and the phone run cannot tell the cause. | Before the phone run, log `renderer.info.programs` around frame 47 to name the effect. If it is a compile, warm it at match start (`renderer.compile(scene, camera)` with the effect meshes visible for one frame). Note the cause in the phone-run item 4.7. |
| 5 | minor | `src/hero/options/buildOptionFighter.js`, `directions.js`, `optionMotion.js` | These three files are not in the orchestrator's list of allowed handoff files. The T-216 handoff names `src/hero/options/` for the dead code, and `owns` has "old rig files in `src/hero/`". So the edit is in the spirit of the WP, and the builder flagged it. The removed fields (`ownMat`, `transparent`, `shape: "ring"`, `flicker`, `groupMats`) are not used by any direction: check.mjs found none, and the dev pages build. | Orchestrator: confirm the scope when you commit, or split the commit. No code change. |
| 6 | minor | `src/tower/towerReplay.js:11-30`, `src/tower/fighterView.js` (`replayRow`) | The replay row still has a `tilt` column. Only the removed legacy view read it. The creature view writes 0 and never reads it, so every recorded row carries one dead float. DDC 8.1 item 5 says "until T-216". It is not in `owns`, and the builder handed it off. | Next WP that owns `towerReplay.js`: drop `ROW.tilt` and the `tilt` argument of `writeRow`. |

## Not findings (checked and fine)

- `createFighterView` now applies `setGlowUp` before `limitLight` runs over `rig.materials.owned`. Glow-up materials
  get the match light limit from the first frame, and before this change they could miss it.
- The bot stays plain: `glowUp: team === 0 && Boolean(options.glowUp)`. The test checks this before the first step
  and after it, for every creature.
- CREATURES taps: `row * 2 + (p.x >= COLUMN_X + PAIR_W)`. An odd last row gives an index past the end, and the code
  maps it to `null`. Snap and scroll limits use the shelf's own `shown` count.
- The right chevron of the right half is at x 845 to 849 in an 891 px box, so it is on screen.
- `phone-run.md` covers the items the orchestrator named: card still time, Result and book first frames, faint
  glow-ups (Lug, Glint), the 120 Hz picture, BUG-044, BUG-045, and bot strength from ROOKIE. The phone run is owner
  work that is still pending. It is not a defect here.
