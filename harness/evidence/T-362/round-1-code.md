# T-362, round 1, code review

Result: **fail** (0 blockers, 1 major, 7 minors).

## What was checked
- Read in full: `src/scenes/RoadScene.js`, `src/ui/roadWorld.js`, `tests/road.test.js`, and the lines of T-362 in
  `src/main.js`, `src/theme/tokens.js` and `dev/screens.html`. Read against them: the kit, the menu tree, the marks,
  the next thing, the progress rules, the place cache, the still cache and `Game.travel`.
- Tests: `road`, `placeCache` and `tokens`: 75 of 75 pass. `npm run lint:design`: 0 findings, and both new files are
  in its list. The whole test run and the build belong to the verifier and were not run here.
- In the running game at 844x390: TODAY on 2026-12-25, 12-26 and 12-28; a save from an older build; a refused save;
  the memory of the sprites before and during a match.
- Package rules: `RoadScene.js`, `roadWorld.js` and `road.test.js` are new files of this package. The shared files got
  additions only (two lines in `main.js`; its tokens under their own names). Tests were added.

## Findings

### Major
1. **The headline of the Daily Duel runs into the rival, and its end cannot be read.**
   Where: `src/scenes/RoadScene.js:841` (twist label, size d1, no width limit) with `:107` (`RIVAL_PLACE.x`) and `:37`
   (`RIVAL`). Judged on own stills of 2026-12-26 and 12-28.
   What: the label starts at x 380. Its right end is at 690 for BOOMER BRAWL, 669 for WHISPER ONLY, 653 for SHORT
   LAMPS; the rival stands with its middle at 692. On 12-26 the "WL" of BRAWL is white on the white house of Dot and is
   lost; on 12-28 the "L" is white on the pale flame of Zip. On 12-25 SHORT LAMPS only touches the house and can be
   read. No test looks at this: the tests check the words, not where they end.
   Fix: give the label the free width left of the rival (a smaller size or two lines when it is wider, or the rival
   further right). Add a test over every twist and every hero of `DAILY_HEROES`. The behaviour review found the same.

### Minor
2. **PLAY ON IT starts a level when the phone refuses the save.**
   Where: `src/scenes/RoadScene.js:355-356` (`follow`).
   What: it saves the map and the mode and then loads the save again. With a storage that refuses, the ticket of the
   won DEPOT led to `versus { level: 5 }`. `play()` in the same file (`:301`) uses the state in memory and is right.
   Fix: `const p = saveProgress({ ...equip(loadProgress(), "map", way.id), playMode: "duel" })`, then `playPayload(p)`.
   Add a test with a refused save.
3. **A gift that an older save holds past its stars is called YOURS and NEXT GIFT at the same time.**
   Where: `src/scenes/RoadScene.js:69` (`isUnlocked` wins over `next`), `:718` (`drawGoal` reads `roadProgress` only),
   `:318` (`pressGoal`), `:583` (glass).
   What: LAVA stood at 40 stars until 2026-12-19 and stands at 96 now; such a save keeps it. With 70 stars and LAVA
   owned the page says "96 YOURS" on a dark glass without a check, and at the foot "NEXT GIFT, 26 STARS TO GO, LAVA".
   No gift has the ring, and a tap on the line at the foot opens nothing. Only saves from the test builds of that time
   with 65 to 95 stars can show the contradiction, so it is minor; raise it if the owner's save is one of them.
   Fix: take the next gift from the first stop that is not owned (or hand the case to the owner of
   `config/progress.js`, because Home uses the same `roadProgress`), and show an owned gift as won wherever it stands.
4. **Code and a test for a way that the game does not have** (known point).
   Where: `src/scenes/RoadScene.js:174` (`ledTo`), `:287` (`originOf`); `tests/road.test.js:347`.
   What: after a ticket of a toy or a colour BACK leads to HALL, as the menu tree of the brief says, and the hero page
   shows no stars that lead to the road. So "the road stands as it was left" never happens from `workshop`; it works
   only from the maps and the levels, through the stars in the bar. No travel to the road is a close, so `originOf` is
   never asked. The word on BACK is true, so this is no breach of the brief.
   Fix: give the hero page a caller, as the book has (a change in `nav.js` and a line in the brief), or remove the
   dead part and let the test enter from `duel`.
5. **SEE IN WORKSHOP does not lead to the gift.**
   Where: `src/scenes/RoadScene.js:85` (`giftWay` hands over the tab only).
   What: the player lands on the tab and has to look for the gift.
   Fix: hand over the id too and let the hero page pick that tile (handoff to T-363).
6. **The sprites of the road stay in memory during a match.**
   Where: `src/scenes/RoadScene.js:145` (`parts`), `:821` (the picture of the map, kept beside the window it is painted
   into); `src/ui/placeCache.js` `whenMenusEnd`.
   What: measured in a match after one visit: 44 sprites, 12.3 MB, and 5.2 MB in the scene's own cache. The rule of
   `placeCache.js` is that the menus give back what is only theirs when a match starts. The card of the goals (1.8 MB)
   is also kept once for every state of the goals, until the size of the screen changes.
   Fix: clear `parts` in a `whenMenusEnd` listener; keep one card of the goals; do not cache the picture of the map
   apart from the window.
7. **LEVEL n three times when the road is done, and the straight end of the light** (known points).
   Where: `src/scenes/RoadScene.js:551`, `:692`, `:731`; `src/ui/roadWorld.js:266-275`. Judged on `road-done-844.jpg`.
   What: the tag, the line at the foot and PLAY all say LEVEL 38. Each is true and each works. The lit road ends in a
   vertical cut at the feet of the hero; the hero covers most of it.
   Fix: let PLAY say what a win gives here too; fade the last 20 px of the lit tile, or end it in the shape of the road.
8. **The shadow under the hero fades into the wrong colour.**
   Where: `src/ui/roadWorld.js:364` (`heroShadow` ends in `L.haloOff`, a clear mint).
   What: the shadow is violet; its edge is mixed with mint on the way to clear. Hard to see at this size.
   Fix: a clear stop of the shadow's own colour in `ROAD_LOOK`.

## Seen, not a finding
- No listener is left behind: both are removed in `onExit`. The rehearsal saves nothing and makes no still.
- The tiles are 12 pictures at most and stay inside the budget of the place cache.
- The numbers on both tabs come from the save: stars to go, counts of the goals, "A WIN GIVES 8 STARS" (3 + 2 + 3).
