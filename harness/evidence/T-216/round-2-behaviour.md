# T-216 round 2: behaviour review

Reviewer: behaviour lens. I did not build this WP. I edited no project file. My browser probe ran from a scratch
folder outside the repo, on its own dev server (127.0.0.1, port 5189, no watcher), stopped at the end.

Result: PASS. 0 blockers, 0 majors, 3 minors. Score 4.7 / 5.

## What I ran

| Check | Result |
|---|---|
| `npx vitest run` (= `npm test`), current tree | 23 files, 781 tests pass (769 at 990f5ca, 780 in try 1) |
| `npx vite build` into a scratch outDir | pass; `dist/` untouched |
| Dev pages build (hero-lab.html, hero-gallery.html, character-options.html) into a scratch outDir | pass |
| grep for removed calls (`composeDef`, `wearableLayers`, `createLegacyView`, `dressHero`, `view.onShoot`, `view.driveKo`, `view.setFace`, `view.drive`, `view.onLand`) outside the hero lab | no caller left (`gallery.js` calls its own AliveLayer, not the view) |
| `harness/research/` | does not exist in this worktree; I checked every user action the diff touches instead |

## Runtime probe (headless Chrome, scripted 60 Hz clock, 891x411)

A `game:error` listener on the event bus caught no loop error in any step below.

| Action | What I did | Result |
|---|---|---|
| Match with glow-up ON | save with Lug, 12 wins with Lug, switch ON; match on TOWER, WAREHOUSE, SPIRE; 300 ticks of run, jump, shoot | P1 wears the glow-up at the first frame and after 300 ticks on all three maps; the bot stays plain |
| Match with glow-up OFF | same save, switch OFF | P1 plain |
| Settings `reduceFlashing` | save `true`, load | `true` survives the load |
| Locker GLOW-UP switch | tap ON, 40 ticks, tap OFF, 40 ticks | the layer actor's look follows; the save holds `["lug"]`, then `[]`; NOT SAVED stays off |
| Locker switch, failed save | `localStorage.setItem` throws, tap the switch | no throw, no loop stop; NOT SAVED shows; one console warning from the storage module (expected) |
| Result: fast double tap on the big card | real `recordMatch` summary; tap, 1 tick, tap | the first tap skips the moment; the second does nothing; still on Result |
| Result: tap 0.38 s after the skip | one more tap | the book opens at that card (MOMENTS tab, card open) |
| Book BACK to Result | close the card, tap BACK | back on Result with `seen: true` |
| Locker to book | tap LANTERN BOOK (x 152, next to BACK) | the book opens on CREATURES |
| Book CREATURES layout | read the layout | two shelves a row: label x 40 and x 463; 8 shelves in 4 rows; each card takes a tap |
| Book: tap a card in the right half | tap the hit box of shelf 1 | the right card opens (`creature.bonkle`, the card of that shelf) |
| Book: drag up | drag from y 300 past the top | scrolls to 194 px, the end of 4 rows |
| Android Back in the book | `backAction("book")` path: `goBack` | back to the Locker |

## Code read (round 2 changes)

- `towerWorld.js` `warmUp()`: one `renderer.render` after `renderer.compile`, with the hidden nodes shown, then the
  same nodes hidden again. Only nodes that were hidden are restored, so the player's glow-up parts (shown at view
  build) stay shown and the bot's stay hidden. The world canvas is copied into the 2D canvas only in a later render,
  so the warm-up draw is never seen. A lost context makes the draw a no-op in three.js.
- `createFighterView` now always builds a lantern rig. `getHeroDef` always returns a creature (falls back to Bonkle),
  so an old save with an old hero id cannot reach `buildLantern` with a non-lantern def. `fighterDefs` (DEV only)
  returns creatures too.
- `setGlowUp` runs before the first `setTeam`; `setTeam` touches the hull and the bands only, so the look is kept.
- The removed `landVy < 0` branch only called the no-op `onLand` for lantern views. `EV.land` and the land sound keep
  the `landVy < -7` rule.
- Book: `stillKey` for the open card uses `family` true and the same `turn` as `drawOne`, so the key that reserves the
  picture is the key that `drawStill` reads. Pointer x picks the half (`x >= 463`); the odd last row has no right
  shelf and the index guard drops it.
- Glow-ups and cosmetics change no gameplay number: test "a glow-up, a cap and a paint give the same gameplay states".

## Failure paths

- Failed save: Locker switch: no throw, NOT SAVED shows (probe). Result `kept` check unchanged.
- Failed network call: none in the changed code.
- Empty data: CREATURES with no shelf gives 0 rows and no scroll; a Result with no card has no `card` control.
- Data not loaded on entry: the match reads the save once in `TowerScene.onEnter`; the book and the Locker in
  `onEnter`. No `loadProgress()` in a game tick any more.
- Back stack: Result to book to BACK and Locker to book to Android Back both return to the caller (probe).

## Findings

| # | Severity | Where | What is wrong | Fix |
|---|---|---|---|---|
| 1 | minor | `src/scenes/LockerScene.js:152` (`pressGlow`) | With a failed save the creature shows the new look and NOT SAVED, so the screen and the save disagree until the Locker opens again. Older than T-216 (same before the `dressHero` removal). | Keep the old `this.progress` when the save fails (compare `loadProgress()` first), or leave as is and note it in BUGS.md. |
| 2 | minor | `src/tower/towerReplay.js` (`ROW.tilt`), `src/tower/fighterView.js:165` | Every replay row still writes a `tilt` column of 0 that nothing reads. Outside `owns`; handoff written. | Drop the column and the `tilt` argument of `writeRow` in a follow-up. |
| 3 | minor | `src/scenes/scenePointerUtils.js` | Used by nothing. Outside `owns`; handoff written. | Remove it with the old match scene (T-42). |

Round 1 minor 1 (FPS overlay steps) is fixed: `phone-run.md` section 2 now says to turn the overlay on in the match,
standing still, and to triple tap twice to reset. `Game.handleFpsTap` resets the numbers on each toggle, so the step
is right.

## Pending owner work (not defects)

A-65 fps on the phone, Q-2, BUG-044, BUG-045, bot strength from ROOKIE up, faint glow-ups at match size, the 120 Hz
picture, the first frames of the Result moment and the book, the cost of the warm-up draw at match load on the phone,
and the debug APK. `phone-run.md` covers each one.

## Score

4.7 / 5. Every action the diff touches works in the browser and in the tests, with no loop error and no regression.
Points off for the leftover dead replay column and the older failed-save mismatch in the Locker.
