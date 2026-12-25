# T-366, panel round P2: build, tests, code and safety of the whole menu run

**Result: pass (0 blockers, 0 majors, 5 minors).** Tests 1596 of 1596, build passes, design lint 0 findings.
Looked at: `50a3960..6f2b810` as one piece, and `379e75f..6f2b810` (since the released version) for the fight and for
safety. Date: 2026-12-24. The safety audit has its own section below: nothing found.

## What was checked
| Check | What was seen | Result |
|---|---|---|
| `npm test`, two halves at the same time | 43 files, 1596 of 1596 tests; no test is skipped | pass |
| `npm run build` (into a scratch folder) | Built. Main script 1,336 kB, 412 kB packed. Only the known note about its size | pass |
| `npm run lint:design` | 0 findings in 17 files; the book is not among them (finding 5) | pass |
| `git status` | Clean before and after | pass |
| Tests against `73b9b90` | Changed where a rule changed (12 real px in place of 11, new words, new Result). No test found that was made weaker; the removed ones belong to removed code | pass |
| 1200 careers played with the released code (0 to over 30 levels), then one match with the new code | No hero and no card announced again; no field lost or changed; coins given once; loading twice changes nothing | pass |
| 12,000 random matches with the new code (60 careers) | Result shows what the save got: gifts, stars, coins, cards. Nothing won twice. Tickets, road and Result agree on the next gift. The bubble always has a true line of 16 letters or fewer | pass |
| "UP TO +n" against what the match pays, levels 1 to 400 | Equal | pass |
| Levels 1 to 3000, Daily and goals of 400 days, weapons, challenge links | The same as in the released version | pass |
| Made maps | The same but for some names (easier words, on purpose) | pass |
| 24 seeded matches of 40 s (3 maps and levels, all heroes, no superpower), released world against this one | Every position, heart and score the same | pass |
| 12 rounds over all pages, 6 matches with Result pages in each (hero, two gifts, colour, toy, no gift, Daily): round 2 against round 12 | Heap 12.9 and 13.1 MB, own listeners 38 and 38, bus 22 and 22, timers 1 and 1, canvases 185 and 185 (25.6 MB), hero actors 1 and 1, geometries 20 and 20, textures 1 and 1, shaders 12 and 12, place pictures 15 and 15. Painted parts of Home and Result the same. No error | pass |
| Pages at rest: Result (5 kinds), hall, book (3 tabs), road (2 tabs), hero page, map, free duel, Home | No new canvas, no save, no read of the save, no blurred shadow in any frame. The road makes its far pictures in the first 9 s, then stops | pass |
| The ticket of levels 1 to 400, at three screen sizes, open, locked and won | No line is lost, no words over each other, all letters 12 real px or more. A few long names leave the ticket: finding 1 | minor |
| A phone, a graphics card, frame times | Not possible here (T-367) | not_verified |

## The findings of round P1
| Finding | State | Proof |
|---|---|---|
| 1 Old save announces heroes as won | Gone | 1200 careers, none. In the running game: released save with 20 levels, NAP marked NEW in the hall, a lost match, Result shows PLAYED, COINS and the next gift only (`old-long-hall.png`, `old-long-result.png`) |
| 2 A tap undoes a match of another tab | Gone | Tab B won a level while tab A stood on the hero page, in the book, in the hall and on the free duel page. After NEXT HERO, USE, a tap on a pod and a tap on a map in tab A all levels, coins and stars were still there |
| 3 PLAY means two things after a free duel | Gone | Hall and hero page say "LEVEL 32 · AS GULP" and start level 32 (`mode-hall.png`, `mode-workshop.png`) |
| 4 Dead code | Gone, but for one token | Finding 3 |
| 5 A large light kept for every hero | Gone | One light, after all heroes of the walk |
| 6 Rules in two or three places | Gone | One `mostCoins`, one `heroOrder`, one list of level gifts |
| 7 Paths and times in public files | Paths and time zone gone, some clock times left | Finding 4 |
| 8 Documents | True now, but for one file | Finding 4 |

One old save still shows a hero on its first Result, and that is right: its card was found in a match that was never
finished, so no Result had named it yet.

## Findings

### 1. Minor: a long map name leaves the ticket of the map
- **Where:** `src/scenes/LevelsScene.js:458` to `:466`; the words come from `src/config/levels.js:175` ("BACK TO " and the name).
- **What:** `wrap` can break a line only at a dot. "BACK TO COPPER LIGHTHOUSE" has none, so it runs over the right edge.
- **Seen:** 8 of the first 400 levels at 800 x 360 (129, 174, 193, 199, 213, 234, 369, 376), up to 26 design px over the
  edge; 2 of them (174, 376) at 844 x 390, by 5 to 8; none at 891 x 411. Picture: `ticket-174-800.png`.
- **Again:** a save with 173 levels, 800 x 360, MAP.
- **Fix:** give the lines of the ticket the width as `fit` (the kit can set letters closer), or break "BACK TO" and the
  name into two lines where they are too wide. One test over the levels at 800 x 360.

### 2. Minor: PLAY ON IT does two things
- **Where:** `src/ui/resultParts.js:73` and `:75` against `src/scenes/RoadScene.js:87` and `:369` to `:372`.
- **What:** On Result the key opens the FREE DUEL page with the map picked. On the ticket of the ROAD the same words start
  the match at once.
- **Seen:** both keys pressed for DEPOT: `duel` after Result, `versus` after the road (`map-key-result.png`,
  `map-key-road.png`). Both are safe and nothing is lost.
- **Fix:** one of the two for both, or other words on Result (SEE THE MAPS is there already). `tests/nav.test.js:189`
  still calls the way from the road to FREE DUEL "PLAY ON IT"; today that is SEE THE MAPS.

### 3. Minor: small rests of code
- `src/theme/tokens.js:155` `carryMs`: no code reads it, only `tests/tokens.test.js` (was in finding 4 of round P1).
- `src/theme/tokens.js:417` `TROPHY.hero` and `heroOff`: nothing reads them since the cards were painted anew.
- `src/ui/resultParts.js:124` to `:128`: `gradient` and `vertical` are the same as the new shared `vertical` in
  `src/ui/sprites.js:45`.
- Imports without use: `isUnlocked` in `tests/result.test.js:7`, `roadProgress` in `tests/home.test.js:10`.
- **Fix:** delete them; import the shared `vertical`.

### 4. Minor: rests in the documents and the evidence
- `harness/HANDOFF.md`, tables "What is done" and "What is left": still says T-363 failed, T-364 and T-361 are not reviewed
  and T-366 is not started. A new agent would start with work that is done. Named in round P1; `fixes-round-P1.md` says
  the documents are right now.
- Clock times (no zone, no date, no path) in six logs: `T-363/try-1-hall-workshop-test-names.log:63`,
  `try-1-hall-workshop-test.log:10`, `try-1-npm-test.log:381`, `T-365/try-3-home-test.log:230`,
  `try-3-levels-home-test.log:243`, `try-3-npm-test.log:378`. Harmless.
- **Fix:** bring the two tables up to date or delete the file, as it says itself; cut the "Start at" lines.

### 5. Minor: the design check does not read the book
- **Where:** `scripts/design-lint.mjs:19` (`DEFAULT_FILES`).
- **What:** `LanternBookScene.js`, `lanternCard.js` and `bookWorld.js` were painted anew in this round and are not on the
  list, so "0 findings" says nothing about them. Started by hand on the three it gives 27, most of them `withAlpha` on
  tokens. No raw colour value was found.
- **Fix:** add the three files, move what counts into tokens, and allow the rest with a reason.

## Safety audit (`379e75f..6f2b810`, 32,328 added lines)
| Looked for | Seen | Result |
|---|---|---|
| Secrets: keys, tokens, passwords, keystores, env and signing files | None. The word "secrets" stands only for the hidden things of the maps | pass |
| Personal data: names, private mail, addresses | None. Commits carry the noreply address of the code host. One mail in `package-lock.json` is part of a public note of a package | pass |
| Private paths and network addresses | None left; paths are `<repo>`. `localhost` stands only in tools for the developer | pass |
| Pictures | 122 new ones, none with metadata | pass |
| Packages | No new one. `package.json` and `package-lock.json` are the same as on `main_2`: Capacitor android, core and cli 7.6.11. All packages come from the public npm registry | pass |
| Workflows, Android project, Capacitor settings, `index.html`, build settings, `public/`, `site/` | No change | pass |
| Network calls | No new one. The game loads its own files only. A link goes out only when the player shares, and it holds the match, the score and the game link, no name. Settings says so in true words | pass |
| Logging | Three error lines in `src/core/Game.js` for a failure; none holds data of the player | pass |
| Debug handles | Only in the developer build, but for `__heroLayer`, which is older than this run | pass |
| The save | Stays on the device. Every write is a change to the stored save. Old saves load without a loss | pass |

## Order of work
Nothing holds the release back. 1. Finding 4, the hand-over file. 2. Finding 1 with its test. 3. Finding 2.
4. Findings 3 and 5.
