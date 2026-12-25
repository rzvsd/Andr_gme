# T-366, whole-menu panel, round 1: behaviour review

Result: **fail** (0 blockers, 2 majors, 5 minors). Behaviour score **4.4 of 5** (4.5 needed).

Commit 50a3960, in the running development build, real touches and keys, a stepped clock (frames of 16 ms) unless "real time" is said.
Matches ended through the match's own finish code with a set score. Picture names are relative to the reviewer's folder `play/`.
**What keeps it from 5:** the places and the ways between them are right; what they lead to and how they sound is not always the
same. PLAY starts two different matches from two pages that look alike, and the menu keeps the music of the Result after each level.

## What was checked
| Check | Seen |
|---|---|
| Every door, disc, tab and key from Home and back, with an empty, a new, a middle and a rich save | Right place each time, BACK names it, nothing dead. Every page is within two taps of Home |
| Random walks: 60 steps middle 844x390, 70 rich 800x360, 80 rich 891x411 with REDUCE FLASHING, 80 empty 800x360; a third of the taps 60 to 360 ms after the one before, some Escape | BACK always came to the place it named; stars and coins equal to the save; never stuck; no page error |
| Looking at everything, buying nothing | Only the list of seen things changes in the save |
| Match from Home, map, free duel, hall, hero page, STAR ROAD, TODAY; Back pauses, Back goes on, QUIT | Home each time, nothing lost. What starts: finding 1 |
| Result of a level (won, lost, champion, an old level again), a free duel, the Daily, a challenge; NEXT LEVEL, TRY AGAIN, REMATCH, MAP, MENU, PLAY IT, cards, Android Back | Right place and level. Stars and coins fly once and end at the save. Also when several matches came before Home |
| First evening of a new player: 3 levels, then the bubble again and again | Each bubble leads to its thing, each dot goes when its thing was seen; the rich save goes from 23 new things to 0 in five bubbles |
| Upgrade from the bubble | Coins and power level the same on the hero page, on Home and in the save |
| A phone that refuses to save, from the first start on | Old numbers everywhere, NOT SAVED where something was asked, NEXT LEVEL still goes on, no dead end |
| Day changes: on Home, on TODAY, in the Daily | PLAY DAILY shows the new day first; the Result says DAILY ENDED AT MIDNIGHT. Home: finding 5 |
| App away for a minute in a travel, in PLAY, in the show; new size and rotation in a travel and in BACK | The move goes on or ends in the right place; the match is paused; the show ends true |
| 3D canvas lost and given back | Every page works without heroes; they come back |
| Challenge link on a cold start of an empty phone, on MAP, BOOK, the hero page and in a match | The sheet comes at once or at the next Home; LATER and PLAY work; the ladder does not move |
| Left-handed, sound and music switches, also in the pause | Kept and used |
| PLAY, MAP, hero, TODAY tapped in the first frames of a cold start (real time) | All count |

## Travel (A-360)
Filmed frame by frame: 45 travels of all kinds (35 at 844x390, 10 at 800x360), 11 more with REDUCE FLASHING, and 6 runs of three to four taps that come in the
middle of the travel before.
- No black frame between menu places (0 % black in every frame), no cut, no flash of a wrong page, no picture that jumps at the end. The
  change from frame to frame rises and falls evenly in all of them. A tap in the middle goes on from the picture on screen.
- REDUCE FLASHING: a cross-fade of about 150 ms everywhere, also into the match and to another island.
- Black stands only between menu and match or Result, as the brief says.
- "No frame over 50 ms on a repeat visit": **not verified**, this machine has no graphics card. The owner's phone: **not verified**.

Pictures for the record: `travel-open-and-back.jpg`, `travel-hall-page-book-settings.jpg`, `travel-crosswise-800.jpg`, `travel-fast-taps.jpg`,
`travel-reduce-flashing.jpg`, `travel-play.jpg`, `travel-after-a-match.jpg`. Also `new-player-evening.jpg`, `play-it-and-upgrade.jpg`.

## Findings
1. **major. PLAY in the hall and on the hero page starts a level or a free duel, and nothing says which.**
   Where: `src/scenes/HallScene.js:220`, `src/scenes/WorkshopScene.js:220` (`playPayload` reads the hidden `playMode`; `src/config/levels.js:195`).
   See it: 4 levels beaten, win one free duel, MENU. Home says PLAY, LEVEL 5. HEROES, PLAY AS DOT: a free duel on TOWER against SCOUT. The same after the
   app was closed and opened again, for as long as nobody presses PLAY on Home, MAP or ROAD. Press PLAY on Home once, quit, HEROES, PLAY AS DOT:
   LEVEL 5. The two halls look the same (`fault-1-play-two-meanings.jpg`). With a locked hero in front the same key always starts the level.
   Why it counts: "always knows what comes next" is the goal of the run. A child picks a new hero for level 5, wins, and level 5 is still there. The first
   audit of this run named it (`T-360/study/audit-hierarchy.md`, "Differs without reason").
   Fix: PLAY on both pages starts what PLAY on Home starts (save `playMode: "levels"` first, as `RoadScene.play` does), and the key says it: LEVEL 5 · AS DOT.
   Free duels start on their page, from a map ticket and with REMATCH. `tests/workshop.test.js:118` holds the old way and has to change; add the same test for the hall.
2. **major. After each level the menu plays the music of the Result, until the player comes to Home.**
   Where: `src/audio/MusicManager.js:10` (`DEFAULT_SCENE_TRACK_MAP` knows `menu`, but not `levels`, `duel`, `hall`, `workshop`, `road`, `book`, `settings`).
   See it: PLAY, end the level, MAP, then read `musicManager.currentTrack`: `bgm_gameover` on MAP, FREE DUEL, ROAD, the hero page and the hall, also after a win. On Home it
   breaks off and `bgm_menu` starts. From Home the same pages have `bgm_menu`.
   Why it counts: MAP is the way on after every level. The owner chose "Dark Pulse" for the menu and the bare pad for game over (PRD, 2026-10-30), and the music is cut in the
   middle of the travel from MAP to HOME.
   Fix, tried in the browser: `bgm_menu` for all seven places. After it the menu music starts with MAP and goes on without a break. Test: every menu place of
   `core/nav.js` has the menu track.
3. **minor. After REPLAY TUTORIAL and QUIT, PLAY on Home is the tutorial and does not say so.**
   Where: `src/scenes/MenuScene.js:1029`. See it: SETTINGS, REPLAY TUTORIAL, pause, QUIT. LEVEL 5 is gone from PLAY, it says ROOKIE · FIRST TO 3 (last picture of
   `fault-1-play-two-meanings.jpg`). FREE DUEL says THE TUTORIAL AGAIN. Hall, hero page and STAR ROAD say nothing.
   Fix: the words of FREE DUEL on the key of Home, and on the other keys together with finding 1.
4. **minor. After PLAY IT the bubble offers the hero that stands beside it.**
   Where: `src/scenes/GameOverScene.js`, `playGuest`. See it: win level 3, PLAY IT, MAP, HOME: ZIP stands on the roof, the bubble says NEW HERO ZIP, HEROES has its dot
   (`play-it-and-upgrade.jpg`). The one next thing is used up by something the player already does.
   Fix: PLAY IT also marks `hero:<id>` as seen (`addSeen`).
5. **minor. Home keeps yesterday's Daily when midnight passes while it is open.**
   Where: `src/scenes/MenuScene.js:101` (looks at the date only when the app comes back). See it: WON 3-1 stands on the card after midnight until the player
   leaves Home. The tap leads to the right new day. Fix: look at the date once a minute while the lobby rests.
6. **minor. A way back from the Result over the book and the stars loses the reward show.**
   Where: `src/scenes/MenuScene.js`, `onEnter` (`planRewards` only when the last place was a match or Result). See it: Result, small card, close it, stars, BACK: Home shows
   31 and 300 at once. The numbers are true and nothing comes twice later. Fix: plan the show whenever `beforeMatch` still holds something.
7. **minor. MAP and PLAY within 0.3 s: two small heroes stand in the black outside the closing circle for about 0.1 s.**
   Where: `src/core/Game.js:380` (`!this.run`: the dark goes under the heroes while the travel before still runs). See it: last row of `travel-fast-taps.jpg`, 480 and 544 ms.
   Fix: end the travel before (it is almost over) and use the curtain also then.

## Seen, not counted
- A place opened in the first 2 s after a cold start shows dark shapes for heroes and stars for toys, which then fade in. Known (T-362, `cold-start.md`); how long it lasts on the phone
  is for T-367.
- Android Back on the Result of a level goes Home, the key beside it says MAP. That is the tree of the brief.

Not run here: the test suite and the build (the code reviewer's part).

## Order for the builder
2 (one table and a test), 1 with 3 (one rule for PLAY and its words), then 4, 6, 7, 5.
