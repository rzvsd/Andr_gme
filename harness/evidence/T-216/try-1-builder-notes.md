# T-216 builder notes, try 1

Task: integration, cleanup and phone run prep (Phase C-3, the last WP). Branch `claude/festive-wiles-c20464`.
An earlier builder was cut off by a restart. Its edits were still in the tree. I read its whole diff, kept it (it was
right), checked it, and finished the rest. These notes cover both parts.

## Red first

`try-0-baseline.log` (the cut-off builder ran it on the code at 990f5ca, before any edit): RED, 18 parts fail. The old
fighter path was still in `fighterView.js` and `towerWorld.js`, the old rig files were in the game build, every
handoff check failed, and `phone-run.md` and `probe.json` were missing. Parts that guard existing behaviour (npm test,
build, import checks, copy lint over src/) passed.

## What changed

### Kept from the cut-off builder (read and checked)
- `src/tower/fighterView.js`: the legacy view is gone (`createLegacyView`, `buildCharacter`, `AliveLayer`, the no-op
  calls). `createFighterView` builds a creature rig only. It takes `glowUp` and puts it on the rig when it is made, so
  there is no plain first frame and no `loadProgress()` in a game tick.
- `src/tower/towerWorld.js`: the old view calls are gone (`drive`, `driveKo`, `onShoot`, `onHit`, `onJump`, `onLand`,
  `setFace`). The world passes `glowUp` to the team 0 view only; the bot is always plain. The land sound and event
  rule did not change (`landVy < -7`).
- `src/scenes/TowerScene.js`: reads the save once and passes `glowUp: wearsGlowUp(progress, defs[0].id)`.
- `src/scenes/LockerScene.js`: `dressHero` is gone. The hero layer entry takes `glowUp` and `trim`. An old save that
  wears `none` shows BARE as ON on CAPS (and opens on its page). LANTERN BOOK sits next to BACK, 8 px from it.
- `src/hero/cosmetics.js`: `wearableLayers` and `composeDef` moved to `src/hero/heroLab.js` (only the hero lab draws
  old fighters).
- `src/theme/playerRoster.js`: comment only. The old sheets are out of the game build; the old match scene (tests
  only) still uses them until T-42.
- `src/config/settings.js`: `normalizeSettings` keeps `reduceFlashing` (off by default).
- `src/scenes/GameOverScene.js`: a fast double tap on the big card only skips the moment. The book opens on a tap
  `SKIP_GUARD_SECONDS` (0.3 s) or more after the skip.
- `src/ui/lanternCard.js`: one `stillKey` for `drawCard` and the book; `drawCard` takes `picture` and `family`.
- `src/scenes/LanternBookScene.js`: CREATURES puts two families a row (3 cards a half); faces on a shelf leave the
  FAMILY word out; the open card keeps it. The book passes `picture` to `drawCard`.
- `src/hero/options/page.js`: in a lane narrower than 200 px the readout uses 10 px type and more lines.
- Tests extended (no new test files): `tests/towerMaps.test.js` (creature pairs replace the old heroes; glow-up,
  cap and paint give the same gameplay states; glow-up from the first frame), `tests/menuLayout.test.js` (book pairs,
  stillKey, LANTERN BOOK next to BACK), `tests/progress.test.js` (hero layer entry, BARE as ON),
  `tests/settings.test.js` (reduceFlashing), `tests/versusHeroLayer.test.js` (double tap guard).

### Added in this try
- Dev page dead code (handoff): `ownMat`, `transparent`, `shape: "ring"`, `flicker` and `groupMats` are out of
  `src/hero/options/buildOptionFighter.js`, `optionMotion.js` and the field list in `directions.js`. Lantern creatures
  go through `lanternOption.js`, so the option builder never saw these fields. The browser run checks that the other
  three directions (MASKS, CRITTERS, WIND-UPS) still build and draw.
- `DESIGN.md`: the Theme and Look lines now describe Lantern Folk (DDC), the creature rig on both canvases, looks that
  never change play, the map themes, the team read of DDC C5, flashing (P11, 4.4) and P13 words. The stale constant
  names of the old scene (`ARENA_BLACK`, `PLATFORM_OUTLINE_COLOR`) are gone from it.
- `docs/ARCHITECTURE.md`: a new part "The game build today": module graph from `main.js`, the scene flow, Android
  Back, the rules that hold the build together, and what is outside the game build (dev pages, test-only code, one
  unused file). The first design stays below it as history.
- `project overview/BUGS.md`: BUG-041 closed (no old hero is left in the match). BUG-040 notes the creature replay.
  BUG-044 and BUG-045 point to the phone run for the owner's call.
- `harness/evidence/T-216/phone-run.md`: the owner's phone run, step by step (build, FPS overlay, 3 matches, what to
  judge, what to time, a results table).
- `check.mjs`: copy lint now also covers the docs this WP writes; a new part checks the dev page dead code.
- `browser.mjs`: a `--no-probe` flag for a quick screens run; a check that the other dev page directions build.

## Checks (this try)

| Check | Result | Evidence |
|---|---|---|
| `node harness/evidence/T-216/check.mjs` (legacy path, usage map, imports, copy lint, handoffs, npm test, builds) | GREEN, every part passes | `try-1-check.log` |
| `npm test` (inside check.mjs) | 23 files, 780 tests pass (769 at 990f5ca) | `try-1-check.log` |
| `npm run build` (scratch outDir) and the three dev pages build | pass | `try-1-check.log` |
| Usage map of the game build | 51 modules, each one used; no unused import; no old rig file | `usage-map.md` |
| Browser: probe per map, match glow-up, Locker, book, dev pages | 0 failed | `try-1-browser.log`, `probe.json`, pictures |

An earlier browser log of the cut-off builder had one FAIL ("the open card keeps its FAMILY line", two texts that
touch). It came from a tree state before the book edits were done. I ran it again on the final tree: it passes, and
the text list shows the shelf texts are under the dark cover (only BACK, the card and USE count).

Pictures I judged: `book-891-creatures.png` and `book-844-creatures.png` (two families a row, no text touches, the
FAMILY word only on shelf labels), `locker-891.png` (LANTERN BOOK next to BACK, clear of the tabs),
`dev-page-8-lanes.png` (8 readouts at 10 px, none touch), `match-glint-glowup-near.png` (Glint with its glow-up; faint
at match size, a phone item).

## Rubric (DDC 9), scored

Pass rule: no 0, every starred item at 3, average 2.3 or more. Scored items: 18; average 2.94. C19 and C20 wait for
the owner. Where I did not measure again in this WP, the score is the last WP review's, named in the evidence column.

| # | Item | Score | Evidence |
|---|---|---|---|
| C1 ★ | Equal in play | 3 | `tests/towerMaps.test.js`: creature pairs and glow-up, cap and paint give the same states; muzzle tests. This run. |
| C2 ★ | Size and zone | 3 | `dev-page-8-lanes.png`: zones 18 to 28 x 36 to 43 px, top 48 px or less. This run. |
| C3 ★ | Silhouettes | 3 | T-210 round 4: highest idle IoU 0.667; uniqueness key test in `tests/versusHeroLayer.test.js`. |
| C4 | Light and contrast | 3 | T-68 round 2 (one method in `rules.js`); face over body 2.2 to 2.7 in the readouts. |
| C5 | Team read | 3 | T-68 round 2. No change in this WP. |
| C6 | Colour identity | 2 | T-68 round 2: the DDC 2.1 chroma rule failed on the four starters (minor). Not measured again here. |
| C7 | Motion personality | 3 | T-202 to T-206 reviews; pose readouts on the dev page. |
| C8 | Moments, faces, quirks | 3 | Joke table test in `tests/versusHeroLayer.test.js`; T-210 round 4 sheets. |
| C9 ★ | Flashing | 3 | reduceFlashing now survives a load (`tests/settings.test.js`); reduce rows tested since T-202. |
| C10 ★ | Budget | 3 | T-68 round 2 (16 calls, 6,000 triangles); `probe.json`: 5 point lights on every map. |
| C11 | 60 / 120 Hz | 3 | Latch tests at 60 and 120 Hz in `tests/towerMaps.test.js`. The 120 Hz picture is a phone item. |
| C12 | Movement feel | 3 | `tests/towerMaps.test.js`. Q-2 and bot strength are owner calls in the phone run. |
| C13 ★ | Originality and words | 3 | Copy lint clean over `src/` and the docs this WP writes (`try-1-check.log`). |
| C14 ★ | Earned, never bought | 3 | `tests/progress.test.js` (earn rules, pace). |
| C15 | Save | 3 | `tests/progress.test.js` (map, backup, v1 and v2 saves); BARE as ON for an old `none` save. |
| C16 | Locker and book | 3 | This run: layout tests; screenshots at 891x411 and 844x390. |
| C17 | Cards | 3 | One `stillKey` for card and book (`tests/menuLayout.test.js`); T-213 and T-215 reviews. |
| C18 | Result moment | 3 | Double tap guard test; T-214 and T-217 reviews. |
| C19 | Alive at the quality bar | pending | Owner verdict. |
| C20 | Phone | pending | `phone-run.md` (A-65). |

## Deferred (minor, with a reason)
- The `tilt` column of a replay row (`src/tower/towerReplay.js`, DDC 8.1 item 5 "until T-216") is still there. The
  creature view writes 0 and never reads it. `towerReplay.js` is not in this WP's `owns`. Handoff below.
- The optional blend of a quirk pose when the glow-up switch is tapped (0.08 s): optional in the handoff, and it is in
  `src/hero/lantern/motion.js`, not in `owns`.
- The old match scene (`VersusGameScene`, `versusRenderer`) still imports `heroLayer` and `HERO_RIG_HEIGHT_UNITS`.
  Both exports are used by the game build too (`uiKit.js`, `lanternCard.js`), so they stay. T-42 removes the old scene.
- `src/scenes/scenePointerUtils.js` is used by nothing. It is not in `owns`; T-42 can remove it.
- The book's CREATURES rows still leave room on the right of each half while each family has one creature. It fills
  as the roster grows (the layout test runs with 5 cards a shelf too).
- The browser probe shows one 5 s frame at frame 47 on TOWER and DEPOT (software WebGL). It is likely the first draw
  of a new effect. It is a phone item (step 4.7 of `phone-run.md`).

## Handoffs for the orchestrator
- Scope note: I read "old rig files in `src/hero/`" in `owns` as covering the T-65 option builder
  (`src/hero/options/buildOptionFighter.js`, `optionMotion.js`, `directions.js`) for the dead code handoff. Please
  confirm, or move those three edits to a follow-up.
- `src/tower/towerReplay.js`: drop the `tilt` column (and the `tilt` argument of `writeRow`); one line in
  `fighterView.js` follows.
- Phone run (owner): `phone-run.md`. It decides A-65, C19, C20, Q-2, BUG-044, BUG-045 and the bot strength.
- A release build for the phone: the steps are in `phone-run.md` section 1 (debug APK). Signing stays the owner's job.
