# T-366, review of the fixes after panel round P5

**Result: pass (0 blockers, 0 majors, 2 minors).** All findings of the four P5 reports that change something for the player are gone.
What is left: two of the new lines have no test, and three texts say what the game does not do.

Looked at: the working tree over commit `3004a7f` (14 files, not committed yet), line by line, and in the running game with real touches of the
browser, also with two fingers. Matches were ended through the match's own finish code.

## Tests, build, lint
| Check | Seen | Result |
|---|---|---|
| `npm test`, two halves at the same time | 43 files, 737 + 1050 = 1787 of 1787 | pass |
| Build into a scratch folder | built, only the known note about the size of the main script | pass |
| `npm run lint:design` | 0 findings in 20 files | pass |
| 25 breaks of the new or newly tested rules, one by one on a copy | 23 caught, 2 not (finding 1) | pass, with finding 1 |
| The diff | No colour outside the tokens, nothing in generated folders, no new request, no new storage key, no secret | pass |

## The findings of round P5
| Finding | State | Seen |
|---|---|---|
| Behaviour 1: a gift put to use on ROAD is still new on Home | gone | 844x390. PLAY ON IT on DEPOT straight from Result, the match, Home: no line NEW DUEL MAP and no dot on MAP, from the first frame of Home on; also when Home was seen before. PUT IT ON (WINDMILL), hero page left after 0.1 s, Home: NEW CARD, TWO TOWERS from the first frame, no dot on HEROES, no count to the old gift; the same with LESS FLASHING. Other new things keep their dots |
| The same on a phone that refuses the save | right | PUT IT ON: DOT, NOT SAVED ON THIS PHONE; the toy is neither worn nor marked as seen, and Home still says NEW TOY, MOON, which is true. When saving works again, one tap puts it on and line and dot go. PLAY ON IT: the match runs on DEPOT all the same, Result says NOT SAVED, Home still shows DEPOT as new, with the old map in use. With only that one save refused: the same, and the match is counted |
| Behaviour 2: a toy that one finger moves, another taps the arrow | gone | 844x390 and 800x360 with LESS FLASHING. Next, previous, and four arrows in a row while the finger goes on moving: the toy is saved on its own hero where it was moved to, the next hero with the same toy keeps its own place |
| The same with the ball MORE (UPGRADES, UPGRADE CLUNK) | right | There a finger can only turn the hero. After MORE the new hero turns back to the player, the resting finger moves nothing, the next swipe turns it, the hero in use stays in use |
| The same with BACK, Android Back, HOME, plus, TAKE OFF | right | The toy is saved where it was moved to, no finger is left behind |
| The same while the phone refuses the save | right | The hero stays, the toy is back at its place, DOT, NOT SAVED ON THIS PHONE |
| Visual 1: the number on the last ball of ROAD | gone | Level 1013, worst tenth of the pixels behind the number: 8.7 to 1 at 844x390, 800x360 and 891x411 (4.5 needed; round P5 measured 4.1). Level 13: 7.7, 104: 8.2, 10001: 8.8. The number stays in the ball. New state `road/doneFar` |
| Visual 2: NOT SAVED under the name of a toy that is saved | gone | DOT, NOT SAVED, ON THIS PHONE after a refused toy, plus or TAKE OFF, and after PUT IT ON from ROAD. The green frame of the tile still says which toy the keys are for |
| What stands there after the next save that works | right | The same toy: MOON, BIGGER 1 / 2. Plus: TREE, BIGGER 2 / 2. TAKE OFF: HOUSE, BIGGER 1 / 2. A toy that is moved: TREE, BIGGER 1 / 2. The arrow: the name of the next hero. A change of the tab saves nothing, so NOT SAVED stays there |
| Product 1: the number beside the lock on a level without a gift | gone | The 24 locked levels after the next one in each of four saves (4, 12, 997 and 9985 levels beaten) at three sizes: OPENS AFTER LEVEL n names the level before it, on every level without a gift or a champion. With one it is n LEVELS TO GO. At 844x390 and 800x360 at least 12 px to each edge of the ticket, 16 at 891x411, also for five digits |
| Do bubble, ticket, ROAD and Result agree | yes | 4, 12, 14, 48, 104 and 1012 levels beaten: 2, 3, 1, 2, 6 and 8 LEVELS TO GO in the bubble and on Result, the same on the ticket the bubble leads to. ROAD says BEAT LEVEL n for the same level and leads to the same ticket. With 14 the level is open: no line, its PLAY starts it |
| Code 1: eight breaks that no test caught | gone | Each is caught now: three lines on the ticket, the gift before the hero, no hero of this match, `ahead`, `hero:`, `given`, `step.used`, the dark ball. The line of `fixes-round-P4.md` about the test of the ticket is true now |
| Code 2: two texts that say what the code does not do | gone | ROAD reads `wayTo`, with the same way as before for toy and colour; the list in `nextThing.js` names what the last match gave |

## Findings

### 1. Minor: two of the new lines have no test
- `src/scenes/RoadScene.js:727`: the dark behind the number of the last ball, the fix of visual 1. Without the line all 75 tests of ROAD pass.
  Only somebody who measures `road/doneFar` would see that it is gone.
- `src/scenes/WorkshopScene.js:259`: `dropDrag()` in `lookAt`, for the ball MORE. Without it all 73 tests of the hero page pass. (Older, and the same:
  line 171, `dropDrag()` in `onExit`. It is what keeps a moved toy when another finger taps BACK. The game does it right today.)
- **See it:** take the line out on a copy, run `road` and `workshop`.
- **Fix:** for the ball: a done road with a level ahead draws the dark (`shade:` among its parts, or a fill with `moreShade`), a road with a
  hero or a design ahead does not. For the page: a finger on the hero, a tap on `more`, then `s.drag` is null; a finger that moves the house, BACK,
  then the save has the house where it was moved to.

### 2. Minor: three texts are not true, or not whole
- `src/scenes/LevelsScene.js:27`: "their ticket says how many come before". It says how many are to go for a gift or a champion, else which level opens it.
- `harness/design/lobby.md:73`: "A gift that was put on at the Result is no line on Home any more". Since this change the ticket of ROAD does the same, and
  line 65 says that a leaf is seen when its own tile was on the screen. The rule that using a gift marks it as seen, on Result and on ROAD, stands nowhere.
- `dev/screens.html:243`: "the longest number on the last ball". Level 10000 and more have five digits (10001 is 8.8 to 1 and fits, so only the words are wrong).
- **Fix:** one sentence each. For `lobby.md`: "A gift that is put to use, on Result or on its ticket on ROAD, is seen, and is no line on Home any more".

## Not checked
- The owner's phone, a real graphics card, smoothness, frame times (T-367): not verified.
- PLAY ON IT and the phone that refuses the save on ROAD: at 844x390 only; a colour with a refused save at 800x360 with LESS FLASHING. 891x411: only the
  ticket and the last ball.
- Contrast was measured on the last ball only, not on all states again. Random walks over all pages, the reward show frame by frame, keyboard focus,
  old saves and the Android tests were not run again: this change does not touch their code.
