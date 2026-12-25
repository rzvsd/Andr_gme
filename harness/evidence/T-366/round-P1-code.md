# T-366, panel round P1: build, tests and code of the whole menu run

**Result: fail (0 blockers, 1 major, 7 minors).** Tests 1470 of 1470, build passes, design lint 0 findings.
Looked at: everything between the released version (`379e75f`) and `50a3960`, as one piece. Date: 2026-12-24.

## What was checked
| Check | What was seen | Result |
|---|---|---|
| `npm test` | 43 files, 1470 of 1470 tests, 29.7 s | pass |
| `npm run build` (into a scratch folder) | Built in 4.6 s. Main script 1,319 kB, 406 kB packed. Only the known note about its size | pass |
| `npm run lint:design` | 0 findings in 14 files, self-test 79 of 79 | pass |
| `git status` | Clean before, after, and at the end | pass |
| Old saves: 6 careers played with the released code, loaded by the new code | No field, hero, thing, card or star lost; a second load changes nothing; coins given once | pass |
| An old save in the running game: Home, hall, a lost match, Result | A hero the player has is announced again as won: finding 1 | **fail** |
| 960 random matches with the new code | Nothing goes down, nothing is won twice, every mark has its thing, the bubble always has a true line | pass |
| Coins: "UP TO +n" and "PER NEW FLAME" against what the match pays, levels 1 to 400 | Equal | pass |
| Levels 1 to 3000, made maps 1 to 600, Daily and goals of 400 days, weapons | The same in both versions | pass |
| Challenge links (duel and level), written and read | The same in both versions | pass |
| Fight rules | 5 hits, 3 shots, 3 s pause: unchanged. New and on purpose (T-350): superpowers and upgrades (HEARTS adds one heart). The Daily and challenges use no upgrades | pass |
| 30 rounds over all pages in one session (600 page changes, 6 matches), 5th against 30th round | Listeners 38 and 38, bus 22 and 22, timers 1 and 1, hero actors 1 and 1, geometries 15 and 15, textures 1 and 1, shaders 12 and 12, canvases 104 and 106, page pictures 13 and 13. No error in the console | pass |
| Script memory, collected before each reading, 14 rounds | 9.9, 9.9, 11.1, 11.2 MB after rounds 2, 5, 10, 14 | pass |
| 20 rounds with another hero each time | Listeners, geometries and shaders stand still. Home keeps one large light per hero: finding 5 | pass, 1 minor |
| Work per frame at rest, 13 pages | No canvas is made and nothing is saved per frame. The book has the most gradients (8 to 14 a frame) | pass |
| Safety: secrets, names, mail, network addresses | None in the 28,573 added lines. The 122 pictures hold no metadata | pass |
| Safety: packages, workflows, Android, `index.html`, build settings | None changed. No new network call | pass |
| Safety: folder paths and time zone in evidence files | Found: finding 7 | minor |

Not checked: the phone (T-367), and frame times (there is no graphics card here).

## Findings

### 1. Major: after the update, Result announces a hero the player already has as a new win
- **Where:** `src/config/progress.js:267-270` and `:274` (`normalizeProgress`), seen through `recordMatch` (`:564`).
- **What:** Heroes now open by level. An old save with enough levels has NAP or GULP at once: the hall shows the hero as
  NEW and it can be worn. But the hero is not written into `unlocked`, and its card is not given. So the next match reports
  it as just won, also when that match was lost.
- **Seen:** released save with 20 beaten levels. The hall shows NAP, NAP is worn, the match is lost 0 : 3. Result says
  "NEW POWER: MOON SLEEP", shows NAP twice side by side, and a card NAP, NEW, with today's date. The same with 31 levels
  and GULP. Pictures: `old-long-2-hall.png`, `old-long-4-result.png`.
- **Who:** 540 careers played with the released code: all 257 with 10 or more levels got it (mostly NAP), 20 of 144 with 6 to
  9 levels (HOOP), none below. None of these careers had found the secret that gave NAP before. Once per save.
- **Again:** load such a save (no `coins` field), open the hall, wear the hero, lose a match.
- **Why the tests miss it:** `tests/progress.test.js:457` asks for "nothing new after the first match" for version 1 saves
  only. `:463` (version 2) uses a save without levels.
- **Fix:** in the block `if (raw.coins === undefined)`, also add every hero in `kindled(state)` to `unlocked` and the
  missing cards to `cards`, without `newCards`. The hall still says NEW, because that reads `seen`. Tried outside the
  repository for `unlocked`: the announcement is gone and the hall keeps its mark. Add a test: version 2 save with 31
  levels, one lost match, `summary.unlocked` and `summary.cards` are empty.

### 2. Minor: a tap in the workshop or the book can undo a match played in another tab
- **Where:** `src/scenes/WorkshopScene.js:235` and `:242-247` (`store`), `src/scenes/LanternBookScene.js:291`.
- **What:** Both save the progress they read when the page was opened. Home, hall, map, duel and road read the save again.
- **Seen:** tab A stands in the workshop with 31 levels, 1745 coins, 190 stars. Tab B wins a level: 32, 1805, 194. One tap
  on the arrow for the next hero in tab A: 31, 1745, 190. The level is lost.
- **Weight:** a real loss, but only in the browser version with two tabs. The Locker and the book of the released version
  do the same, so this run did not bring it. A challenge link can open that second tab. Worth fixing in this round.
- **Fix:** let `store` take a function and apply it to `loadProgress()`. In the book: `equip(loadProgress(), "hero", id)`.
  One test each.

### 3. Minor: PLAY means two things after a free duel
- **Where:** `src/scenes/HallScene.js:220`, `src/scenes/WorkshopScene.js:220`.
- **What:** Home always starts the next level (`harness/design/hero-hall.md`, rule 7). The hall and the hero page still
  follow the last kind of match, and nothing on them says which one comes.
- **Seen:** free duel, Home ("PLAY, LEVEL 32"), HEROES, "PLAY, AS GULP": a free duel starts. For a locked hero the same key
  in the same hall starts the level. Pictures: `mode-1-home.png`, `mode-2-hall.png`, `mode-3-match.png`.
- **Note:** `tests/workshop.test.js:119` holds the present behaviour. In the released version Home followed the same rule.
- **Fix:** start the next level from both pages, as `playNext` does, or name the match in the second line of the key.

### 4. Minor: dead code of this run
- `src/ui/cardGlyph.js`: nothing imports it.
- `src/scenes/MenuScene.js:325-334` and `:343-404`: the sheets for a build without the ROAD page (`openToday`, `openRoad`,
  `openDailyCard`, `share`). `src/main.js` always registers the page, so no player can reach them. Tests in
  `tests/home.test.js` (`:208`, `:949` to `:1001`) keep them alive.
- `src/ui/uiKit.js:1388` `block` and `:1438` `fighterStage` lost their last caller. `beginBox` (`:813`) and `roundIcon`
  (`:868`) had none before either.
- `FEET` in `src/ui/hallWorld.js:15`; `MOTION.carryMs` in `src/theme/tokens.js:154`.
- Comments that still speak of the Locker: `uiKit.js:1` and `:5`, `itemNames.js:1`, `progress.js:271`, `levels.js:193`,
  `glowups.js:2`.
- **Fix:** delete them, and the tests that only serve them.

### 5. Minor: Home keeps a large light for every hero that was worn
- **Where:** `src/scenes/MenuScene.js:506` (`aura:<tint>` in `this.parts`); cleared only when the screen changes its size (`:109`).
- **Seen** at 891 x 411 with 2.6 pixels per point: 5 MB at the start, 21 MB after eight heroes, 16 MB of it these lights.
  It stops there (22 MB after 32 looks), stays during a match, and is not counted in the 32 MB budget of `placeCache`.
- **Fix:** keep only the light of the hero in use: drop the other `aura:` keys in `buildControls`.

### 6. Minor: rules that stand in two or three places
- The most a level can pay: `MenuScene.js:1018` and `LevelsScene.js:460`, beside `coinsOf` in `progress.js:453`.
- The order of the heroes: `HallScene.js:46`, `marks.js:17`, `recordsPage.js:20`.
- All agree today (checked for 400 levels). **Fix:** one `bestCoins(n)` in `progress.js`, one hero order in `roster.js`.

### 7. Minor: folder paths and a time zone in public evidence files
- A folder path of the owner's PC: `harness/evidence/T-360/study/audit-motion.md`, `design_A-stage-first.md`,
  `design_C-delight-first.md`, `judge_taste-and-player.md`. It holds no name of a person.
- The time zone of the PC: `harness/evidence/T-362/try-2-build.log`, `try-2-npm-test.log`, `try-2-road-test.log`.
- Older evidence, from before this run, has both kinds too.
- **Fix:** replace the paths by `<repo>` and cut the date lines.

### 8. Minor: documents that do not match the code
- `docs/ARCHITECTURE.md:29-31`: "five scenes" (there are ten) and "51 modules, each one used" (count of T-216).
- `docs/ARCHITECTURE.md:73-74` and `:244`: Back "goes Home" everywhere else. It goes one level up (`src/core/nav.js`), as
  `DESIGN.md` says. The scene flow has no ROAD and no SETTINGS.
- `harness/design/lobby.md:124`: `carry` shows the hero hopping to the hero page. The code shows an open or a close
  (`src/core/travel.js:42-45`). The plan put the hop off; the brief still promises it.
- `harness/HANDOFF.md:22-25`: says T-363 failed, T-364 and T-361 are not reviewed and T-366 is not started.
- `docs/AGENT_STATE.md` points to `harness/PROGRESS.md` for the present state: fine as it is.

## Order of work
1. Finding 1 with its test. 2. Finding 2. 3. Finding 3 (a choice for the orchestrator). 4. Findings 4, 5, 6. 5. Findings 7, 8.
