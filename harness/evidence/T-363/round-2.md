# T-363, round 2, behaviour and code review

Result: **fail** (0 blockers, 1 major, 5 minors). Behaviour score **4.4 of 5** (4.5 needed).

The one major shows only when the phone refuses to save. Round 1 called the same symptom minor. It is major here because the brief
says "nothing shown may be false", and because the fix closed one way to it and left two open.

## Round 1 findings, seen in the running game
| Finding | Now |
|---|---|
| Code 1 (major): dark tiles after a change to the hero | **Fixed.** Missing tiles of the other tabs after ROCKET on, after a new colour and after night lights: 0 each, after 7 to 9 s of rest. COLOURS shows all pictures 60 ms after the tap. After a new colour and 3 s of rest DESIGNS misses 0 |
| Code 2: work ahead gives up | Fixed (test) |
| Code 3, behaviour 4: tiles late when opened soon | Better. After 32 s on Home all three tabs are complete when the page opens. In the first 10 s or so after the start they are still dark for a moment |
| Code 4: the row of the hall pushed out | Fixed. 8 heroes walked through at the largest device scale: 119 pictures, 9.6 MB of 24, the row is complete |
| Code 5: the strength line jumps | Fixed, it fades (film strip) |
| Code 6: coins lead to another hero | Fixed for an open hero (test). With a locked one in front they lead to the hero in use (seen) |
| Code 7: tests for the motion code | Done |
| Behaviour 1: SEE IN WORKSHOP | Fixed. BEACON (won): its tile is lit, then fades. WINDMILL and ICE (not won): outline on the tile, the thing on the stage with its rule. Also with REDUCE FLASHING |
| Behaviour 2: refused save, false hero | **Fixed in the hall after a tap on a pod, open in two other ways: finding 1** |
| Behaviour 3: NOT SAVED over the arrows | Fixed. Another line still does it: finding 4 |
| Behaviour 5: NOVA's star cut | Fixed, it fades below the bar (8 pictures) |
| Behaviour 6: coin outside its pill | Fixed for two digits, not for three: finding 3 |

## The whole task again
| Checked | Seen |
|---|---|
| Home, HALL, hero page and back by touch, key and Escape; UPGRADE then BACK at once; Escape twice | Right place and right hero every time, no dead end |
| Film strips of the walk there and back and of a tab slide | No black. Bar, hero and PLAY stand still in the slide; places close into UPGRADE and HEROES |
| Hall | Swipe, arrows, locked hero with its level and bar, PLAY LEVEL 5 AS DOT |
| Page | Buying, too few coins, toys on and off, turning the hero, next hero, locked design, night lights preview |
| A-363 | Four tabs passed quickly: nothing saved. TOYS at rest: only `thing:moon` and `thing:light` |
| Saves and sizes | New, middle and full save. Stills at 800x360 and 891x411, play at 844x390 and 800x360: all parts inside |
| Match started right after the start | The hero is there in the first picture, so the change in `versusHeroLayer.js` costs the match nothing |
| Tests named in the task, `lint:design` on both scenes | 144 of 144 pass; 0 findings. Page errors: none |

Does it feel like a suit hall a kid would like? In my view yes: glass tubes in the colour of each hero, the front one opens, the hero looks
at you and its power plays behind it. What hurts it most is finding 2: in the first seconds it is a row of dark figures.

Not checked: the whole test suite, the build (not in this task) and the phone. REDUCE FLASHING only on the ticket, one tab and the way back.

## Findings
1. **major. With a refused save PLAY names a hero the match does not start with.**
   Where: `src/scenes/WorkshopScene.js:228` (`nextHero`) and `:447` (label of PLAY); `src/scenes/HallScene.js:213` (`onPress` of PLAY) with `:173` (`use`).
   See it: make `localStorage.setItem` throw.
   (a) Hero page of DOT, tap the right arrow: CLUNK, NOT SAVED ON THIS PHONE, PLAY AS CLUNK. PLAY starts the match with DOT.
   (b) Hall with a new hero: it opens at ZIP with PLAY AS ZIP and no word about the save. PLAY starts the match with DOT.
   Why: a match reads the stored save. (a) keeps the refused hero in `this.progress`. (b) learns of the refusal only inside the tap, then goes on.
   Fix: (a) after the save read `loadProgress()` back, keep the hero that is stored, and show NOT SAVED. (b) when `use()` was refused, PLAY,
   UPGRADE and the coins do not travel on that tap: the strip says NOT SAVED and PLAY says AS DOT, the next tap goes. A test for each.
2. **minor, new with these fixes. A hall opened soon after the start stays dark until the last hero is ready, also for heroes that are ready.**
   Where: `src/scenes/versus/versusHeroLayer.js:251` (`#isWarm`) and `:423` (`snapshot`).
   See it: fresh browser, middle save, tap HEROES about 3 s after the start. CLUNK, an open hero, was ready at 0 s and got its picture at 2.9 s,
   right after the first draw of the last of the eight. With the sources of round 1 in the same browser CLUNK was there at once and the others came
   one by one (last one at 4.5 and 5.0 s, now 6.2 and 7.3 s). The seconds are those of a machine without a graphics card; the order holds anywhere.
   Why: no picture is made while a shader has its first draw, and the next pod starts the next first draw at once, so ready heroes never get a turn.
   Fix: start no new first draw for about 200 ms after one ended. Tried in the browser only: each hero then came 0.1 to 0.2 s after its own shader.
   T-367 should look at this on the phone, on the first start after an install; if it is seconds there too, it is a major.
3. **minor. "200 MORE" does not fit its pill.**
   Where: `src/scenes/WorkshopScene.js:620`. The coin stands over the left edge, the last letter over the right one.
   See it: a tap on HEARTS (200) with 100 coins or fewer.
   Fix: a wider pill for this text, or only the number beside the coin.
4. **minor. "WIN 10 DUELS WITH CLUNK" runs over both arrow keys.**
   Where: `src/scenes/WorkshopScene.js:514`. With DOT it touches them too. See it: COLOURS or DESIGNS, tap NIGHT LIGHTS while it is locked.
   Fix: two lines, as NOT SAVED has now.
5. **minor. The jump after an upgrade covers the bar.**
   Where: `src/scenes/WorkshopScene.js:457` (`win`), the stage size in `rigFor`. Older than this change.
   See it: buy anything. DOT's house covers most of UPGRADES, the lit tab. CLUNK with rocket, windmill and beacon covers part of HALL and
   UPGRADES and comes within about 5 px of the top of the screen. It lasts about half a second.
   Fix: a lower jump on this page, or a smaller rig while it cheers.
6. **minor. TAKE OFF takes off another toy than the one on the stage.**
   Where: `src/scenes/WorkshopScene.js:323` and `:738`. Older than this change, but the ticket of a toy not won yet now lands here.
   See it: TOYS, tap the locked UFO: the stage says UFO, REACH 240 STARS. TAKE OFF removes the tree and saves it.
   Fix: no smaller, bigger and off buttons while a locked toy is shown.

## Order of work
1. Finding 1 with two tests. 2. Finding 2, a few lines and one test. 3. Findings 3, 4 and 6. 4. Finding 5.
