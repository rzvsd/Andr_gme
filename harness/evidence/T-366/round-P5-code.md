# T-366, panel round P5: build, tests, code and safety of the whole menu run

**Result: pass (0 blockers, 0 majors, 2 minors).** Tests 1778 of 1778, build passes, design lint 0 findings, safety audit
clean. Looked at: `1149146..3004a7f` (this round) line by line, and `origin/main_2..3004a7f` (the whole menu run) for
safety. Date: 2026-12-24.

## What was checked
| Check | What was seen | Result |
|---|---|---|
| `npm test`, two halves at the same time | 43 files, 735 + 1043 = 1778 of 1778; none is skipped | pass |
| Build into a scratch folder | Built. Main script 1,345 kB, 416 kB packed. Only the known note about its size | pass |
| `npm run lint:design` | 0 findings in 20 files | pass |
| Do the new tests prove something | 37 breaks of the rules of this round, one by one on a copy: 26 were caught, 3 change nothing a player can reach, 8 were not caught (finding 1) | pass, with finding 1 |
| Tests changed in this round | Changed where a rule changed (the words of the locked ticket, the item in the way of the bubble). None is weaker | pass |
| Ways from and to Result with LESS FLASHING, in the running game | Result to Home, map, hero page and book, and book to Result: the cross-fade. Match to Result (by test), rematch, quitting a match: a cut | pass |
| The same without LESS FLASHING | The fade from black, as before | pass |
| A second way while the first runs | HOME, then MAP during the fade: ends on MAP. HOME, then PLAY: the match starts. A match asked for while the way to Home waits: the match. No curtain, or travel switched off: a cut, Home stands. No error, no curtain left over | pass |
| 160 careers, 27,044 matches, 14,845 visits of Home | After 3,051 visits with a gift the bubble always named a gift of those matches. Its way is the one of `wayTo`, and the item is always on the tab and always owned, also for designs, which are numbers | pass |
| n LEVELS TO GO on the ticket, the bubble and Result | The same number each time: 27,044 nearest prizes, 14,834 of them on a locked level. Also at 998, 999, 1012 and 999,999 beaten levels | pass |
| The bubble after a match, seen frame by frame | Toy, design or night lights put on at Result: one line from the first frame to the last, the true one, with no turn. Not put on: it counts down (3, 2, 1 STARS TO GO), then NEW TOY. With LESS FLASHING there is no show and the line is right at once | pass |
| A tap on the bubble during the show | The show ends and the tap leads to the new toy, its tile lit | pass |
| The hero page with an item | A locked item is tried on; an item of another tab, an unknown one, a locked hero or an unknown tab: the page opens, nothing false is lit, no error | pass |
| `git status` | Clean before and after, but for the reports of this round | pass |
| Old saves, the fight against the released code, long careers of the save itself | `src/tower`, `progress.js`, `levels.js`, `marks.js`, `powers.js` and `src/platform` did not change since round P4 | not measured again |
| Random taps over all pages, all tickets with the fonts of the game, memory | Measured in rounds P3 and P4. The words of the locked ticket are shorter now, and the test of 400 tickets at three sizes covers them | not measured again |
| A phone, a graphics card, frame times, the share sheet of a real phone | Not possible here (T-367) | not_verified |

## The findings of round P4
| Finding | State | Proof |
|---|---|---|
| 1 The hero can stay dead under the finger | Gone | One finger on the hero, another on a tab, both lifted at once: 4 of 4 times the next swipe turned the hero. Without the line the test fails |
| 2 PUT IT ON on ROAD is silent when the phone refuses the save | Gone | The hero page says NOT SAVED ON THIS PHONE, also after a change of the tab. The next save that works takes it away. It does not come back: not on another tab, not after BACK and in again, not after a match |
| 3 Four rules without a test | Three of four gone | A touch while an action waits, the size of the two small keys, what the bubble says before it turns: each test fails without its rule. The fourth, the lines on a locked ticket, still has none (finding 1) |
| 4 Two rules in two places | The two that were named are gone | NOT SENT is one constant; `wayTo` stands in `config/gifts.js`, read by the bubble and Result. A third copy stands on ROAD (finding 2) |

## Findings

### 1. Minor: eight breaks of the rules of this round are caught by no test
The game does all of these right today: tried in the running game or with a script. A later change could break them unseen.
- `src/scenes/LevelsScene.js:482`: two lines, not three, on a locked ticket with a gift. With `3` in its place all 36 tests pass.
  `fixes-round-P4.md:16` says that it has a test; it has none. It shows on one ticket only, level 15.
- `src/config/nextThing.js:157`: of what the last match gave, the hero comes before the gift. With the two changed round, or
  without the first one, all 94 tests pass (two breaks).
- `src/scenes/MenuScene.js:176`, `:177`, `:186`: a gift that was put on is no line any more. The test has only a gift of the road
  and a new line that is no road line. Without `"ahead"` (night lights, designs), without `hero:`, without `this.given`, or
  without `!step.used`, all 71 tests pass (four breaks). Without the last one the bubble would count to the old gift again.
- `src/ui/resultParts.js:247`: the dark ball behind "+n", the fix of the one row that failed round P4. Without it all 164 tests pass.
- **Again:** take the rule out on a copy and run `nextThing`, `home`, `levels` and `result`.
- **Fix:** a case each. For the bubble: `nextThing(p, day, ["hero:zip", "thing:moon"])` names Zip; TURN ON at the tenth win, then
  Home; and a toy put on with 20 levels beaten and its card looked at, so the next line is `22 STARS TO GO`. For the ticket: level 15
  while it is locked says no name of a map. For the ball: the picture of `more` is filled with `moreShade`. Correct the line in
  `fixes-round-P4.md`.

### 2. Minor: two texts say what the code does not do
- `harness/design/lobby.md:72` says that `wayTo` is one rule with Result and ROAD. ROAD does not read it: `giftWay`,
  `src/scenes/RoadScene.js:90`, writes the way to the hero page once more. They agree today.
- The list at the top of `src/config/nextThing.js` says that the first line that holds wins, a new hero before a gift. Since this
  round a gift of the last match comes before an older hero. Only the comment at the function says so.
- **Fix:** `const way = wayTo({ kind, id })` in `giftWay`, and one sentence more in the list.

## Seen, and no finding
- The bubble and the large place of Result can name two different gifts of the same match (night lights large, the bubble the new
  toy). Both are true, and the order in the bubble is the one `lobby.md` gives.
- The next champion after 999,999 beaten levels would be one that does not exist. Nobody gets there.

## Safety audit (`origin/main_2..3004a7f`, 35,156 added lines; this round adds 566)
| Looked for | Seen | Result |
|---|---|---|
| Secrets: keys, tokens, passwords, keystores, env and signing files | None | pass |
| Personal data, private paths, network addresses | None. The web addresses are sources of the research, and the address of the own dev server. No data about a place or a maker in the pictures. Commits carry the noreply address of the code host | pass |
| Packages, workflows, Android project and its permissions, Capacitor and build settings, `index.html`, `public/`, `site/` | The same as on `main_2`. The app asks for INTERNET only, as before | pass |
| Requests and anything that sends data | No new call. Sharing goes out only when the player presses it. The challenge link carries what it carried | pass |
| Money, accounts, advertising, measuring of players | None | pass |
| Saves | The save code did not change in this round. In the whole run there is no new storage key and nothing new that deletes one. Round P4 loaded 900 saves of the released version without a loss | pass |
| `project overview/SAFETY_REVIEW.md`, `project overview/FINAL_BOSS.md` | Not touched | pass |
| `dist/`, `android/app/src/main/assets/public/` | Not touched, not in git | pass |
| Tests | None skipped, no file removed in this round. The one removed in the run, `menuLayout.test.js`, tested the old menu | pass |

## Order of work
Nothing holds the release back. 1. Finding 1. 2. Finding 2.
