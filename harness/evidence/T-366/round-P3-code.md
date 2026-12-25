# T-366, panel round P3: build, tests, code and safety of the whole menu run

**Result: pass (0 blockers, 0 majors, 4 minors).** Tests 1653 of 1653, build passes, design lint 0 findings, safety audit
clean. Looked at: `6f2b810..282014e` (this round) line by line, and `379e75f..282014e` (since the released version) for
old saves, the fight and safety. Date: 2026-12-24.

## What was checked
| Check | What was seen | Result |
|---|---|---|
| `npm test`, two halves at the same time | 43 files, 696 + 957 = 1653 of 1653; no test is skipped | pass |
| Build into a scratch folder | Built. Main script 1,341 kB, 415 kB packed. Only the known note about its size | pass |
| `npm run lint:design` | 0 findings in 20 files, the three of the book among them; every allowed item has a reason | pass |
| Do the new tests prove something | 27 rules of this round broken one by one on a copy: 26 were caught, 1 was not (finding 4) | pass |
| Tests changed in this round | Changed where a rule changed; the one check that went belongs to the dark shape, which is gone. None is weaker | pass |
| 140 careers with the new code, first match to 119 levels, 20,504 matches | Stars, coins, growth, gifts and heroes on Result are those the save got, every time. Result, the bubble, the road and the ticket agree. No line over 16 letters | pass |
| Is the nearest prize the nearest? After each of these matches the next levels were won until something came | The number of wins and the thing were right every time. A champion and the night lights can come with the same win: then it names the champion, by its own order | pass |
| While stars are counted up on Result | Only the numbers move, the prize stays | pass |
| 900 saves played with the released code (0 to 105 levels, up to 581 stars), loaded, then one more match | No field, thing or card lost or changed; a second load changes nothing; no old map or card lights up as new; no card announced twice. 18 saves name a hero on their next Result, and that is right: its card was found in a match that was left, so no Result had named it | pass |
| The same 900: the nearest prize | The number of wins is right in all; the thing is not in 44: finding 2 | minor |
| 72 seeded matches of 45 s, released code against this one: free duels, levels to 120, eased levels, Daily, no superpower and no upgrades | 194,400 ticks: positions, speed, hearts, shots, scores and events all the same | pass |
| Levels 1 to 1500, Daily and goals of 500 days | The same as in the released version | pass |
| The heroes as a match draws them (8 heroes, 4 states: hit, dark, night lights, both teams), released code against this one | Not one pixel differs. The change of the shader did not touch the white flash of a hit | pass |
| All 123 states of the pages at 844 x 390, the last 38 also at 800 x 360 | No error, no broken word, no letters under 12 real px, no two keys over each other but the open card of the book, which means it | pass |
| 7 rounds over all pages with 6 Results in each: round 2 against round 7 | Heap 12.8 and 13.5 MB; canvases 184 and 185 (25.5 MB), own listeners 38 and 38, bus 22 and 22, timers 1 and 1, hero actors 1 and 1, geometries 20 and 20, shaders 12 and 12 | pass |
| `git status` | Clean before and after | pass |
| A phone, a graphics card, frame times | Not possible here (T-367) | not_verified |

## The findings of round P2
| Finding | State | Proof |
|---|---|---|
| 1 A long map name leaves the ticket | Gone | The first 400 levels measured in the game with its own fonts at 800 x 360, 844 x 390 and 891 x 411: 6,382 lines, none within 10 px of the edge, all 12 real px or more. Level 174 reads "BACK TO COPPER LIGHTHOUSE" whole |
| 2 PLAY ON IT does two things | Gone | Both keys pressed for DEPOT: the same match with the same payload, on DEPOT, from Result and from the road |
| 3 Small rests of code | Gone | `carryMs`, `TROPHY.hero`, `heroOff`, the second `vertical` and the two imports are not there; a search over all tests finds no import without use |
| 4 Documents and evidence | Gone | The hand-over file is deleted and nothing points to it; the six logs of T-363 and T-365 have no clock time |
| 5 The design check does not read the book | Gone | The three files are on the list, 0 findings |

## What is new in this round, tried in the running game
- NEW DUEL MAP in the bubble opens FREE DUEL with DEPOT chosen, saved and marked NEW. After a tap on TOWER it stays TOWER:
  over ISLANDS and back, after a new screen size, and over the road.
- A double tap on an upgrade buys one step (5000 to 4940 coins), a tap after a rest the next one, and another upgrade
  answers at once.
- UPGRADE CLUNK on a full DOT shows CLUNK; DOT stays in use, also after TOYS and BACK. The key says AS CLUNK.
- PLAY DAILY promises what the Daily pays, and the coins alone when the road is done.

## Findings

### 1. Minor: the check sheet of the heroes is broken
- **Where:** `dev/dots/sheet.js:63`; the view "shapes" also in `:2`, `:32`, `:44` and `:66`.
- **What:** it still calls `rig.setShape`, which this round took out of `src/hero/dots/buildDot.js`. The sheet stops with
  "rig.setShape is not a function" and draws nothing, in every view and not only in "shapes". No player sees it, but it is
  the tool for looking at the heroes in all poses, worlds and weapons. `fixes-round-P2.md` says the dark shape is gone from
  the code.
- **Again:** `npm run dev`, `/dev/dots/index.html?view=big`, console.
- **Fix:** delete the line, and the view "shapes" in the other four.

### 2. Minor: an old save with a gap in its heroes is not told its nearest gift
- **Where:** `src/config/gifts.js:10` to `:21`: the list has all heroes first and then all designs, and `nextLevelGift` takes
  the first one that waits.
- **What:** a save of the released game can hold NAP, NOVA and RAY but not GULP. Then the "next gift" is GULP at level 30,
  also when a design waits at level 10. `nearestPrize` sees GULP far away and names the champion, which "is no gift". So
  Result says COMING NEXT · 2 LEVELS TO GO · CHAMPION · HOOP, and the ticket of the same level 10 says GIVES A DESIGN ·
  STRIPES. The end of a done road says GULP at level 30.
- **Seen:** 44 of 900 released saves name the champion in place of the gift, 11 have it at the end of the road. Never in a
  career that began with the new code. Nothing said is false and nothing is lost. Pictures: `old-2-result.png`,
  `old-2-ticket.png`, `old-2-home.png`.
- **Again:** a save with 8 levels, all heroes but GULP, no design, 224 stars; lose level 9.
- **Fix:** sort the joined list by level (the sort keeps the hero before the design of one level). Tried on a copy: 0 of 900
  left, and the tests of the six pages still pass. Add one test with such a save.

### 3. Minor: two rules are written more than once
- **PLAY ON IT:** `src/scenes/RoadScene.js:377` builds the free duel on a map by hand; `useGift` in `src/config/gifts.js:26` now
  does the same for Result. The road calls `useGift` for all its other gifts, three lines below.
- **What PLAY starts, and its word (LEVEL n or THE TUTORIAL AGAIN):** `src/scenes/HallScene.js:51` and `:52` (the hero page uses
  them), `src/scenes/RoadScene.js:315` and `:574`, `src/scenes/GameOverScene.js:349` and `:830`, `src/scenes/MenuScene.js:347` and
  `:963`. They agree today. That they once did not was finding 2 of the behaviour report of round P2.
- **Fix:** `useGift` in `follow()`; `nextMatch()` and one function for the word in `src/config/levels.js`, used by all four pages.

### 4. Minor: small rests
- `src/ui/menuWorld.js:28` `LEDGE`: its last readers went with the old lobby; only a comment names it.
- `src/scenes/GameOverScene.js`, `drawCardMoment`: the full light on the picture of a new hero (`dim: this.guest ? 1 : ...`), so
  that it does not get brighter when it comes alive, has no test: with the old value all 112 tests of Result pass.
- **Fix:** delete the first; one line in the test "takes the new hero out of the card".

## Safety audit (`379e75f..282014e`, 33,691 added lines)
| Looked for | Seen | Result |
|---|---|---|
| Secrets: keys, tokens, passwords, keystores, env and signing files | None | pass |
| Personal data: names, private mail, phone data | None. Commits carry the noreply address of the code host. One mail in `package-lock.json` is part of a public note of a package | pass |
| Private paths and network addresses | None. `localhost` stands only in tools for the developer | pass |
| Packages | No new one. `package.json` and `package-lock.json` are the same as on `main_2` (Capacitor 7.6.11) | pass |
| Workflows, Android project, Capacitor settings, `index.html`, build settings, `public/`, `site/` | No change against `main_2` | pass |
| Requests and anything that sends data | No new call in `src/`. Sharing is as in round P2: only when the player presses it, the match, the score and the game link | pass |
| `project overview/SAFETY_REVIEW.md`, `project overview/FINAL_BOSS.md` | Not touched | pass |
| `dist/`, `android/app/src/main/assets/public/` | Not touched, not in git | pass |
| Tests | None skipped. The one file removed since the release, `menuLayout.test.js`, tested the old menu; its pages have their own files now, and there are 10,383 more lines of tests | pass |
| New files of this round | Five reports in this folder, no pictures | pass |

## Order of work
Nothing holds the release back. 1. Finding 2, one line and a test, before players with old saves update. 2. Finding 1.
3. Finding 3. 4. Finding 4.
