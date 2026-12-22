# T-216 builder notes, try 2 (fixer after review round 1)

Branch `claude/festive-wiles-c20464`. This try fixes the round 1 findings (`round-1-rubric.md`, `round-1-behaviour.md`,
`round-1-code.md`). The try 1 work stays as it was, apart from the changes below.

## Fixed

### Lantern Book layout (rubric T4, code: chevron 3 px from the next label)
- `src/scenes/LanternBookScene.js`: one label column of 120 px (`LABEL_W`) on both tabs and both halves. The cards now
  start at x 160 on CREATURES and on MOMENTS. The DDC 7.10 width (120 px) holds again.
- Two halves a row: `PAIR_W` 423, view 268 px (2 whole cards and 68 px of the next one, so a longer shelf shows that it
  scrolls). The right half ends at x 851, where a MOMENTS shelf ends.
- The left half's right chevron ends at x 439. The right half's label column starts at x 463: 24 px. The view ends
  35 px before it.
- `showCard` keeps whole-card snap points with 2 cards a half (`Math.floor((shown - 1) / 2)`).
- `tests/menuLayout.test.js`: the pair test checks the same label width as MOMENTS on every shelf, that the right half
  ends where MOMENTS ends, and the chevron edge: 24 px or more to the next label, with 4 cards a shelf so both chevrons
  show. The scroll test now expects 2 whole cards a half and checks the scroll end (300 px for 5 cards).
- Picture: `try-2-book-891-creatures.png` (891x411, mid save). I judged it: the cards line up with MOMENTS at x 160,
  no text touches, the halves are clearly apart.

### The 5 s frame on TOWER and DEPOT (rubric P1, code: no named cause)
- Cause, measured with `try-2-hitch.mjs`: the first draw of the landing dust of a creature (`fighterView.js`
  `createDust`: an instanced toon mesh, hidden until the first landing, `EV.land`). The world warm-up compiled its
  program (`renderer.compile`), and `renderer.info.programs` did not change on the slow frame. But the program was used
  for the first time there, and software WebGL builds the pipeline only at the first draw.
- Fix in `src/tower/towerWorld.js` `warmUp()`: after `renderer.compile`, one `renderer.render(scene, camera)` with every
  hidden part shown. The world canvas is offscreen (it is copied into the 2D canvas), so this draw is never seen.
- Result (`try-2-hitch.json`): before, one 5.4 s frame with a first program use. After, on TOWER and DEPOT, no frame
  over 250 ms and no first program use in 160 play frames. The match load (switchScene) took 570 ms and 475 ms with the
  draw, and 1199 ms without it. Software WebGL timing is noisy, so the draw adds no load time that I can see.
- `phone-run.md` item 4.7 names the cause and the fix. The phone still decides it.

### TowerScene glow-up wiring (code: no test covers save to scene to world)
- `tests/towerMaps.test.js`, "glow-up in the match": a new case runs the real `TowerScene.onEnter` on a saved
  `glowUps: ["lug"]` (switch ON) and `[]` (switch OFF). A fresh module graph wraps `createTowerWorld`, so the scene's
  own import records its options and draws with the stub renderer. It expects the player's Lug to wear the glow-up from
  the first frame with the switch ON, never with it OFF, and the bot never. 156 ms.
- Mutation check: with `defs[1].id` in place of `defs[0].id` in `TowerScene.js` the case fails. I put the line back.

### FPS overlay steps (behaviour)
- `phone-run.md` section 2: turn the overlay on in the match, after the intro, while standing still (the corner is in
  the move stick zone). If it already shows, triple tap twice (off, then on) to reset the numbers.

## Checks (this try)

| Check | Result |
|---|---|
| `npx vitest run tests/towerMaps.test.js tests/menuLayout.test.js` | 2 files, 368 tests pass |
| `npm test` (full suite, once at the end) | 23 files, 781 tests pass (780 in try 1, plus the wiring case) |
| `npm run build` (scratch outDir) | pass |
| Dev pages build: hero-lab.html, hero-gallery.html, character-options.html (scratch outDir) | pass |
| `try-2-hitch.mjs` on TOWER and DEPOT | no slow frame, no first program use in play |
| Book in headless Chrome at 891x411, both tabs | no page error; picture judged |

No lint script exists in `package.json`. I did not re-run `browser.mjs` or `check.mjs`: both overwrite try 1 evidence
(`probe.json`, pictures, `usage-map.md`). This try changes no import, so the usage map stands. `probe.json` still
shows the try 1 slow frame; `try-2-hitch.json` shows the state after the fix.

## Pending owner work (not defects)
- A-65: the phone run with the FPS overlay (55 fps or more on average with two creatures). Steps: `phone-run.md`.
- Q-2, BUG-044, BUG-045, bot strength, faint glow-ups, 120 Hz picture, and the early hitch: owner judgements in the
  phone run.
- The debug APK for the phone: `phone-run.md` section 1. Signing stays the owner's job.

## Deferred (minor, with a reason)
- Rubric V3/V1, empty room on CREATURES rows: I kept two families a row, as the reviewer allowed. Each family has one
  creature today, so each half shows one card. Re-check the layout when a family gets a second creature (launch 12:
  Oil gets Rattle). Then pick: keep pairs, or one grid of all creatures with the kin sign and name on a small strip.
- `reduceFlashing` tri-state (code): this branch keeps a boolean (default false). The Home and Settings branch stores
  a tri-state (null = follow the system) and resolves it in `getSettings`. I did not port it here: it needs that
  branch's system-resolve code, and a half port would make a second merge conflict. Handoff below.
- `src/tower/towerReplay.js` `ROW.tilt` (dead column) and `src/scenes/scenePointerUtils.js` (used by nothing): both
  files are outside `owns`. Handoffs below.

## Handoffs for the orchestrator
- DDC 7.10 (not in `owns`): log in the DDC decisions log: CREATURES puts two kins a row; each half has the 120 px label
  column and a 268 px view (2 whole cards and part of the next); the gap between halves is 24 px or more; the LANTERN
  BOOK button sits next to BACK in the Locker, not next to the hero row.
- Settings merge: when the Home and Settings branch (`claude/project-thread-47l1qi`) merges, its tri-state
  `reduceFlashing` (null = follow the system) wins in `src/config/settings.js`. Then rewrite the T-216 case "keeps
  reduceFlashing" in `tests/settings.test.js` to the tri-state, and check that the match, the hero layer and every
  screen read the resolved value. Until that merge no screen on this branch can turn it on (the saved value survives a
  load).
- `src/tower/towerReplay.js`: drop `ROW.tilt` and the `tilt` argument of `writeRow`; one line in
  `src/tower/fighterView.js` (`replayRow`) follows.
- `src/scenes/scenePointerUtils.js`: remove it with the old match scene (T-42).
- Scope of `src/hero/options/buildOptionFighter.js`, `directions.js`, `optionMotion.js` (dead dev page fields, try 1):
  confirm when committing, or split them into their own commit. No code change in this try.
- Book layout re-check when a family has a second creature (see Deferred).
