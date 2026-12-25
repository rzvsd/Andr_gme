# T-366, whole-menu panel, round 3: behaviour review

Result: **pass** (0 blockers, 0 majors, 3 minors). Behaviour score **4.7 of 5** (4.5 needed).

Commit 282014e, in the running development build, real touches and keys, a stepped clock (frames of 16 ms; 48 or 96 ms in long waits).
Matches ended through the match's own finish code with a set score. Picture names are relative to the reviewer's folder `play/`.
**What keeps it from 5:** three small breaks at the edge of a control. Two of them are the same gap: a second touch that lands before the first one is done with its
work (finding 1: two fingers on an upgrade; finding 2: a double tap on SHARE says something false). None of them loses a match, a star, a gift or a place.

## The findings of round 2
| Round 2 | Now | Seen |
|---|---|---|
| 1 PLAY AS ZIP is lit and does nothing | gone | 7 of 7 taps between 2.32 and 2.86 s start the match as ZIP. More: 28 keys and gifts on 5 kinds of result, tapped the moment they light up and 150 ms later, all counted |
| 2 lost Daily after REPLAY TUTORIAL | gone | The main key says THE TUTORIAL AGAIN, the small one TUTORIAL, and the tutorial starts (`tl-1.png`) |
| 3 PLAY ON IT does two things | gone | The result (`r-duelWonMap.png`) and the ticket on STAR ROAD both start a free duel on the new map at once |
| 4 double tap on an upgrade | gone for two taps, not for two fingers | A second touch 105 to 300 ms after the first buys nothing: 240 of 300 coins left. Earlier than that: finding 1 |

The findings of round 1 were tried again (music after a result, PLAY AS and the bubble, midnight on Home, stars after a detour): still gone.

## What was checked
| Check | Seen |
|---|---|
| Result page, 19 kinds by matches: level won, lost, champion, old level, new hero, hero with toy, many gifts, free duel with a map, a toy, a colour, lost, Daily won, lost, with a gift, two robots, rich save | Stars and coins of the rows add up to the save each time. Every key, gift, slot, card, nearest prize and MAKE A TOY BIGGER leads where it says; BACK of the book says RESULT, also after two other tabs, and comes back to the finished page. PUT IT ON dresses the hero |
| Friend's challenge | YOU BEAT IT leads to CHALLENGE · SEND IT BACK; JUST AS GOOD and NOT BEATEN YET lead to TRY AGAIN · SAME CHALLENGE. The player's own levels and rank stay as they were |
| Taps, double taps, keys, Android Back, rotation, a minute away, 3D lost and given back in the show | The page ends right each time (`t-both.png`); the 0.8 s guard holds for all of them |
| A thumb that goes on hammering SHOOT after the last hit | Nothing happens in the replay or in the guard. Only one that hammers on for about five seconds reaches the MAP key; everything won is in the save |
| All 123 states of `dev/screens.html` at 844x390, 54 of them at 800x360 too | No error, no touch areas that overlap or are too small |
| New player, 14 matches | Result, map, Home, bubble, dots and road agree with the save after every match; after every third match the bubble leaves the new things out, as meant; a dot goes after the visit |
| First start | 8 taps in the first 0.7 s of the brand moment all counted (`t-cold.png`) |
| Midnight | Home, result and a Daily finished late are right (DAILY ENDED AT MIDNIGHT). TODAY: finding 3 |
| A phone that refuses to save, 4 kinds of result | NOT SAVED ON THIS PHONE, no false gift, the save is as before |
| Friend's link: cold on an old and a new phone, on Home, with the book open, a broken link; closed by LATER, beside the card, Back, a reload | The offer comes once and leaves nothing behind (`li-1.png` to `li-5.png`) |
| Three old saves; all settings switched, left-handed and sound off among them; a new start after it | Loaded and kept |
| Turning and resizing on 15 pages and sheets | Tab, card, ticket, dialog and scroll place are kept (`rz-*.png`) |
| Android Back on every page, tab, card, ticket and dialog | One step back each time, to the place that BACK names |
| Hero page | Looking at another hero changes nothing in use until a buy, PLAY or the arrows of a toy |
| Double tap (160 ms) on 31 ways of six pages | The same place as with a single tap |
| Two fingers on two controls | One action. Two fingers on one control: finding 1 |
| 11 random walks, about 1,120 steps, a third fast taps, with two fingers, turns, Back, matches ended or quit: seven saves, three sizes, two with LESS FLASHING | Counts equal the save, no dead end, nothing lost, no page error |

## Travel (A-360)
Filmed frame by frame: 53 travels at 844x390, 10 from and to the result, 12 with LESS FLASHING at 800x360, 7 each at 891x411 and 800x360, 9 runs of fast taps in the
middle of the travel before. No black between menu places, no cut, no jump at the end. The hero stays on the screen in a carry, PLAY closes on the hero (on the map on
the key), BACK always named its target. Black stands only on the way into and out of a match and the result, as the brief says.
Strips: `t-open.png`, `t-close.png`, `t-slide.png`, `t-carry.png`, `t-res.png`, `t-fast.png`, `t-calm.png`, `t-sizes.png`, `t-cold.png`.

## Findings
1. **minor. Two fingers on an upgrade buy two steps** (the rest of finding 4 of round 2).
   Where: `src/ui/uiKit.js:636` (`handlePointerDown`), with `src/scenes/WorkshopScene.js:295` (the guard starts only when the step is bought).
   What: an action fires about 90 ms after the finger came down, and a second finger in that time presses the same control again. 300 coins become 100 (60 and 140 taken)
   and there is no way back. `lobby.md` 5 says that only the first tap is meant for a control that buys an upgrade. The same cause: two fingers on a switch in SETTINGS turn it
   on and off again, so nothing changes; two fingers on + of a toy use two growths.
   See it: hero page, 300 coins, put two fingers on POWER, the second 0 to 60 ms after the first, and lift them 20 to 60 ms apart. 6 of 8 such patterns bought two steps.
   A double tap of less than about 100 ms from touch to touch does it too.
   Why minor: a narrow pattern, and the coins become a step that the hero keeps.
   Fix: a touch on a control that another finger holds (`kitPressed`) or whose action still waits (`pending`) presses nothing. The test at `tests/workshop.test.js:54`
   counts from the moment of the purchase, so it cannot see this: add a case with a second finger 20 ms after the first.
2. **minor. A double tap on SHARE or CHALLENGE says NOT SENT while the share sheet is open.**
   Where: `src/scenes/GameOverScene.js:407` and `:416`, `src/scenes/RoadScene.js:324`, `src/platform/share.js:9`.
   What: the second tap asks for a second sheet. A browser refuses it, and by its code the Android plugin does too; `share.js` calls that "failed", and the key says
   NOT SENT for 2 s although the first share goes on. SHARE is the main key after a won Daily and CHALLENGE after a beaten challenge.
   See it: win the Daily, tap SHARE twice, with a share sheet that stays open (a stand-in here). Gaps of 70, 160 and 400 ms: two calls and NOT SENT each time.
   Fix: one share at a time in `share.js`: while one runs, a further tap does nothing and says nothing ("closed").
3. **minor. TODAY stays on yesterday when midnight passes while it is open.**
   Where: `src/scenes/RoadScene.js:176`: it looks at the date only when the app comes back to the front.
   What: after a played Daily the page goes on saying NEW TOMORROW, with yesterday's result and goals, though the new Daily is there. Home looks once a minute
   (`src/scenes/MenuScene.js:508`). A Daily not played yet is right: PLAY DAILY looks at the date first.
   See it: play the Daily, open ROAD, TODAY shortly before midnight and wait (`mi-today-played.png` is the page after midnight). Leaving and coming back puts it right.
   Fix: the same look once a minute on this page, while no ticket is open.

Idea, not counted, as in round 2: the bubble NEW TOY opens the right tab but does not point at the toy.

## Not verified
The owner's phone, a real graphics card, frame times, sound by ear, vibration, the share sheet of a real phone (T-367). A device without WebGL still stops at PLAY: known
as BUG-048, older than this work, not counted. Test suite and build were not run here: the code part of the panel does that.
