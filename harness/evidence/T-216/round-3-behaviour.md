# T-216 round 3: behaviour review

Reviewer: behaviour lens. I did not build this WP. I edited no project file. My browser run used a copy of the
builder's `browser.mjs` in a scratch folder outside the repo, with its own dev server (127.0.0.1, port 5189, no
watcher). The script stopped the server at the end; nothing listens on 5189 now. No file of that run is in this folder.

Result: PASS. 0 blockers, 0 majors, 2 minors. Score 4.8 / 5.

## What changed since round 2

By file time, only these files changed after the round 2 behaviour review:
- `src/tower/towerWorld.js`: the comment on the warm-up draw. The `renderer.render` line was already there in round 2.
- `tests/towerMaps.test.js`: a new case, "the warm-up draws the hidden landing dust once before the match, then hides
  it again". It closes round 2 code minor 1.
- `tests/menuLayout.test.js`: a comment.
- `project overview/BUGS.md`: BUG-041 closed, BUG-044 and BUG-045 point to the phone run, and BUG-047 logs the Locker
  failed-save mismatch (round 2 behaviour minor 1).

No runtime code changed in a way that a player can see. I still re-ran the checks below on the current tree.

## What I ran

| Check | Result |
|---|---|
| `npx vitest run` (= `npm test`) | 23 files, 782 tests pass (769 at 990f5ca, 781 in round 2, plus the warm-up case) |
| `npx vite build` into a scratch outDir | pass; `dist/` untouched |
| `harness/research/` | does not exist in this worktree; I checked every user action the diff touches instead |
| Browser run (scratch copy of `browser.mjs`, port 5189) | 0 failed, no page error or warning |

## Runtime (headless Chrome, scripted 60 Hz clock)

| Action | Result |
|---|---|
| Match on TOWER, DEPOT, SPIRE, two creatures, 360 frames each | no frame over 300 ms in software WebGL (the 5 s first-landing frame of try 1 is gone); 5 point lights on each map |
| Match with glow-up ON (Lug, Glint) | the player wears it from the first frame and after the run; the bot stays plain |
| Match with glow-up OFF | the player is plain |
| Locker at 891x411 and 844x390 | LANTERN BOOK at x 152, next to BACK; no text clash |
| Locker CAPS with an old save that wears `none` | BARE shows ON |
| Lantern Book CREATURES at both sizes | 8 shelves in 4 rows, two a row; texts 11 px or more, none touch; no FAMILY line on shelf faces |
| Book: open a card | the open card keeps its FAMILY line |
| `hero-lab.html`, `hero-gallery.html` | load with no page error (the old rig files stay for them) |
| `character-options.html` | the 8 lane readouts do not touch (10 px font); the other three directions still build |

## Code read

- The removed world calls (`onShoot`, `onHit`, `setFace`, `driveKo`, `onJump`, `onLand`, `drive`) were no-ops on the
  lantern view. The lantern motion reads the `ev` bits in `endStep`, so shots, hits, knockouts, jumps and landings
  still play. `EV.land` and the land sound keep the `landVy < -7` rule.
- `draw(k)` drops the x and y arguments. The lantern view never used them: `motion.apply` keeps both places.
- `TowerScene.onEnter` reads `wearsGlowUp(progress, defs[0].id)` once, with the defs it really builds (DEV query
  included). An old save with an old hero id falls back to Bonkle through `getHeroDef`, so the id always matches.
- `reduceFlashing` survives `normalizeSettings` with `coerceBoolean`; a garbage value falls back to false.
- Result: `skippedAt` starts at `-Infinity`, so a moment that ends by itself opens the book on the first tap.
- Glow-ups and cosmetics change no gameplay number (test "a glow-up, a cap and a paint give the same gameplay states").

## Failure paths

- Failed save: the Locker switch and picks show NOT SAVED and do not throw (round 2 probe; code unchanged). The screen
  and the save can disagree until the Locker opens again. Now logged as BUG-047, older than T-216.
- Failed network call: none in the changed code.
- Empty data: a book shelf list with no shelf gives 0 rows and no scroll; an odd last row has no right shelf, and the
  index guard maps a tap there to no shelf. A Result with no card has no `card` control.
- Data not loaded on entry: the match, the Locker and the book read the save in `onEnter`. No `loadProgress()` in a
  game tick.
- Back stack: Result to book to BACK, and Locker to book to Android Back, return to the caller (round 2 probe; the
  back code did not change since).

## Findings

| # | Severity | Where | What is wrong | Fix |
|---|---|---|---|---|
| 1 | minor | `src/tower/towerReplay.js` (`ROW.tilt`), `src/tower/fighterView.js:166` (`replayRow`) | Every replay row still writes a `tilt` column of 0 that nothing reads. Outside `owns`; the handoff is written in the try 2 notes. Carried from round 2. | Drop the column and the `tilt` argument of `writeRow` in a follow-up task. |
| 2 | minor | `src/scenes/scenePointerUtils.js` | Used by nothing (the usage map lists it). Outside `owns`; handoff written. Carried from round 2. | Remove it with the old match scene (T-42). |

Round 2 behaviour minor 1 (Locker failed-save mismatch) is now logged as BUG-047 with a clear fix. I count it as
handled for this WP.

## Pending owner work (not defects)

A-65 fps on the phone, Q-2, BUG-044, BUG-045, bot strength from ROOKIE up, faint glow-ups at match size, the 120 Hz
picture, the first frames of the Result moment and the book, the cost of the warm-up draw at match load on a real GPU,
and the debug APK. `phone-run.md` covers each one.

## Score

4.8 / 5. Every action the diff touches works in the tests and in the browser, with no page error and no regression.
Points off only for the two dead leftovers outside `owns`, which have handoffs.
