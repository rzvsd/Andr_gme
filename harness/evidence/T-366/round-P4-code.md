# T-366, panel round P4: build, tests, code and safety of the whole menu run

**Result: pass (0 blockers, 0 majors, 4 minors).** Tests 1769 of 1769, build passes, design lint 0 findings, safety audit
clean. Looked at: `282014e..1149146` (this round) line by line, and `379e75f..1149146` (since the released version) for old
saves, the fight and safety. Date: 2026-12-24.

## What was checked
| Check | What was seen | Result |
|---|---|---|
| `npm test`, two halves at the same time | 43 files, 731 + 1038 = 1769 of 1769; none is skipped | pass |
| Build into a scratch folder | Built. Main script 1,344 kB, 416 kB packed. Only the known note about its size | pass |
| `npm run lint:design` | 0 findings in 20 files | pass |
| Do the new tests prove something | 53 rules of this round broken one by one on a copy: 49 were caught, 4 were not (finding 3) | pass |
| Tests changed in this round | Changed where a rule changed. The two checks of the LOCKED key went with that key; the new key has its own. None is weaker | pass |
| 160 careers with the new code, 23,772 matches | What a match added to the save is what its Result names, no more and no less: stars, coins, growth, gifts, cards. The save after loading is the same | pass |
| The night lights in them | 594 times, each time in the match of the tenth win with that hero, never twice, never missing, never lit without TURN ON | pass |
| Result, bubble, road and tickets | The same nearest prize every time, its number of wins right; a gift of a ticket always came with the win; `UP TO` is what a 3-0 win pays; PLAY starts what it says | pass |
| The bubble | Never silent about a gift of the matches since the last visit; nothing older speaks after a third match | pass |
| 900 saves played with the released code (up to 170 matches), loaded, then 25 more matches each | Nothing lost or changed. A second load changes nothing. No old map, card or night lights show as new; 1,586 night lights they had already were not announced again, 800 later ones once each. The nearest gift is right in all | pass |
| Can that script fail | Four rules broken on a copy: three were reported; the fourth (the step from version 1 to 2 of the list) cannot show with released saves, and `progress.test.js` catches it | pass |
| 24 seeded matches of 45 s, released code against this one | 64,800 ticks, all the same. Levels 1 to 1500 and 500 days the same. No file of the fight changed in this round | pass |
| All states of all pages at 844 x 390, Result also at 800 x 360 | No error, no broken word, no letters under 12 real px, no key over another but the open card and the dialogs, which mean it | pass |
| Tickets of levels 1 to 160, open, one and ten levels before it, at 800 x 360, 844 x 390 and 891 x 411 with the fonts of the game | 10,888 lines: none near the edge, none over another | pass |
| 75 s of random taps with several fingers, slides and lost lifts over all pages | 722 touches, no error, no press that hangs, no page that stays held | pass |
| `git status` | Clean before and after, but for the reports of this round | pass |
| Memory over many visits | Measured in round P3; the parts that hold memory did not change since | not measured again |
| A phone, a graphics card, frame times, the share sheet of a real phone | Not possible here (T-367) | not_verified |

## The findings of round P3
| Finding | State | Proof |
|---|---|---|
| 1 The check sheet of the heroes is broken | Gone | All 11 views open without an error; the view "big" shows the heroes. No `setShape` is left |
| 2 An old save is not told its nearest gift | Gone | 0 of 900 saves (44 of 900 before). Without the sort the script reports it again |
| 3 Two rules written more than once | Gone | `nextMatch`, `playStarts` and `useGift` are the only places; Home, islands, hall, hero page, road and Result read them. PLAY ON IT of Result starts the free duel on the new map |
| 4 Small rests | Gone | `LEDGE` is deleted. With the old light of the picture a test fails now |

## What is new in this round, tried in the running game
- TURN ON on Result: the lights are on, the page of the hero opens at COLOURS, the switch says ON, no dot is left.
- The bubble NEW LOOK · NIGHT LIGHTS leads to the switch, which says NEW; the dot goes when it was seen. A dot stands on the
  pod of ZIP in the hall while DOT is in use.
- A phone that refuses the save: the first tap on TURN ON says NOT SAVED ON THIS PHONE, the second opens the page.
- Two fingers on an upgrade buy one step, whichever lifts first. A finger whose lift is lost blocks nothing: the next tap buys.
- Three taps on CHALLENGE open one sheet and say nothing wrong; after it was closed the next tap opens a new one.
- A locked ticket: 4 LEVELS BEFORE IT, PLAY · LEVEL 26 starts level 26. After REPLAY TUTORIAL it says and starts the tutorial.
- TODAY after midnight shows the Daily and the goals of the new day.

## Findings

### 1. Minor: the hero on the hero page can stay dead under the finger
- **Where:** `src/scenes/WorkshopScene.js:419` (`this.drag`), `:307` `changeTab`.
- **What:** one finger rests on the hero, another taps a tab, and both lift at the same moment. The lift of the first one falls
  in the frame that takes no input (`src/core/Game.js`, `routePointerEvent`), so `this.drag` stays set. From then on no
  finger turns the hero or moves a toy, on no tab, until the page is left. All keys work, and nothing is lost. This round
  solved the same lost lift for the keys (`uiKit.js:646`), not for this drag. It is older than this round.
- **Again:** hero page, pointer 1 down on the hero, pointer 2 taps TOYS, `pointerup` of 2 and at once of 1; then swipe on the
  hero: it turns by 0. Seen in 4 of 4 tries with the tab first, 0 of 4 with the hero first.
- **Fix:** `this.dropDrag()` at the start of `changeTab`, as the road drops its fingers. Tried in the running game: 0 of 4 left.

### 2. Minor: PUT IT ON of a road ticket is silent when the phone refuses the save
- **Where:** `src/scenes/RoadScene.js:394`.
- **What:** Result says NOT SAVED since this round. The road saves the gift, does not look at `progressSaved()`, and opens the
  hero page: the toy is not on the hero, and no word says why. `harness/design/lobby.md` 4 wants NOT SAVED. Only on a phone
  that keeps nothing; nothing false is shown.
- **Again:** `/dev/screens.html?screen=road&state=ticketYours`, let `Storage.prototype.setItem` throw, PUT IT ON.
- **Fix:** the hero page can say it: hand `notSaved: !progressSaved()` along, or stay on the ticket for the first tap, as Result does.

### 3. Minor: four rules of this round have no test that fails without them
- `src/ui/uiKit.js:641`: "or its action still waits". In all patterns of `kitTouch.test.js` the second finger comes before the
  first one lifts. Without the first half of the line all 78 tests pass. The game itself is right: tried.
- `src/scenes/GameOverScene.js:866`: the words of the small keys get smaller until both fit. In the test the letters are
  narrower than in the game, so 16 px always fits; without the line all 163 tests pass, but at 800 x 360 CHALLENGE needs it.
- `src/scenes/LevelsScene.js:481`: two lines, not three, on a locked ticket with a gift.
- `src/scenes/MenuScene.js:173`: `told`, what the bubble says while the stars still come in.
- **Fix:** one case each; for the keys and the ticket with the letter widths that `levels.test.js` has already.

### 4. Minor: two small rules stand in two places
- Where a gift is used: `src/config/nextThing.js:59` and `wayTo` in `src/ui/resultParts.js:75`. Both were taught the night lights
  in this round. They agree today, but that Result also points at the new tile.
- The word NOT SENT: `src/scenes/GameOverScene.js:58` measures it, `src/ui/uiKit.js:1074` writes it.
- **Fix:** `wayTo` into `src/config/gifts.js`, read by both; the word as one constant of the kit.

## Safety audit (`379e75f..1149146`; this round adds 1,540 lines, the rest was audited in round P3)
| Looked for | Seen | Result |
|---|---|---|
| Secrets: keys, tokens, passwords, keystores, env and signing files | None | pass |
| Personal data, private paths, network addresses | None in the added lines. Commits carry the noreply address of the code host | pass |
| Packages, workflows, Android project, Capacitor and build settings, `index.html`, `public/`, `site/` | Not touched in this round. Against `379e75f` only the Capacitor update to 7.6.11, which `main_2` has too | pass |
| Requests and anything that sends data | No new call. Sharing goes out only when the player presses it, with the same text as before | pass |
| `project overview/SAFETY_REVIEW.md`, `project overview/FINAL_BOSS.md` | Not touched | pass |
| `dist/`, `android/app/src/main/assets/public/` | Not touched, not in git | pass |
| Tests | None skipped, no file removed in this round. The one removed since the release, `menuLayout.test.js`, tested the old menu | pass |

## Order of work
Nothing holds the release back. 1. Finding 1, one line and a test. 2. Finding 3. 3. Finding 2. 4. Finding 4.
