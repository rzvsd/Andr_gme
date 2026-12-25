# T-362, round 1, behaviour review

Result: **fail** (0 blockers, 1 major, 5 minors). Behaviour score **4.5 of 5**.

## What was checked
In the running game at 844x390 with a fresh, a middle and a rich save, real touches and keys:
- Every control of both tabs, tickets (toy, open map, locked map), PLAY, PLAY DAILY, SHARE, the goal line, the stop after the road.
- BACK of the phone from a ticket, from the road, and from the pages a ticket leads to.
- Swipes, two fingers at once, a cancelled touch, fast taps during travels (4 rounds), a new screen size with an open ticket.
- Failed save, unreadable save, failed share, midnight while the page is open.
- `tests/road.test.js`, `tests/placeCache.test.js`, `tests/nav.test.js`: 135 of 135 pass.
- Actions of the old Home in the hierarchy audit (`harness/evidence/T-360/study/audit-hierarchy.md`): Daily Duel, its result with SHARE, the three goals and the next gift are all still reachable.

No page error and no dead end was seen. The numbers on both tabs equal the save. "A WIN GIVES 8 STARS" equals the rules (3 + 2 + 3).

## Findings

### Major
1. **The headline of the Daily Duel runs into the rival, and its last letters cannot be read.**
   Where: `src/scenes/RoadScene.js`, `drawDaily` (the twist label, size d1) against `RIVAL_PLACE` and `RIVAL`; tab TODAY before the Daily is played.
   What: "BOOMER BRAWL" lies over the house of Dot, the flame of Zip, the cap of Hoop and the head of Clunk: the end is white on white and reads "BRAW". "WHISPER ONLY" runs into Dot and Clunk, "SHORT LAMPS" into the house of Dot. By the daily rule this hits about 129 of the next 365 days, among them 2026-12-25, 12-26 and 12-28. The ready pictures show only FLARE NIGHT with Hoop, which fits.
   Fix: keep the words clear of the rival (smaller label or two lines when it is wider than the free space, or the rival further right). Test the width of every twist label against every rival of the Daily.

### Minor
2. **PLAY ON IT starts something else when the phone refuses the save.**
   Where: `src/scenes/RoadScene.js`, `follow`.
   What: it saves the map and the mode, then reads the save again. With a refused save the ticket of DEPOT started `{ level: 5 }`, not a free duel on DEPOT. `DuelScene.play` uses the state in memory and does not have this fault.
   Fix: `const p = saveProgress({ ...equip(...), playMode: "duel" })`, then `playPayload(p)`. Add a test with a refused save.
3. **BACK after a ticket does not lead back to the road** (known point).
   Where: `src/scenes/RoadScene.js`, `ledTo` and `originOf`; `src/core/nav.js`.
   What: ticket, hero page, BACK = HALL, BACK = HOME. This follows the menu tree of the brief, and the word on BACK is true, so it is no breach. But the hero page has no control that leads to the road, so the promise "coming back replays nothing and the road stands as it was left" never happens for toys and colours. The test for it enters from `workshop`, a way the game does not have.
   Fix: either let the hero page keep a road caller (needs a line in the brief), or remove the `workshop` part of `ledTo`, `originOf` and the test.
4. **SEE IN WORKSHOP does not show the gift.**
   Where: `giftWay` in `src/scenes/RoadScene.js`; `src/scenes/WorkshopScene.js` reads only `tab`.
   What: the ticket of BEACON opens TOYS with TREE picked; the player has to find the gift among nine tiles.
   Fix: hand over the id of the gift and let the hero page pick that tile (handoff to the owner of T-363).
5. **A gift that is cut by the edge of the screen is dead to a tap.**
   Where: `placeStops` in `src/scenes/RoadScene.js`.
   What: at the opening of the middle save the gift at 9 stars shows for the greater part at the left edge; a tap on it does nothing.
   Fix: a tap there runs the road to that gift (`runTo(cameraFor(stop.x))`).
6. **LEVEL n stands three times when every hero is open and the road is done** (known point).
   Where: `drawEnd`, `drawGoal` and the line on PLAY in `src/scenes/RoadScene.js`. It is true each time and each part works; it is only repetition.
   Fix: let PLAY say what a win gives, or let the line at the foot name the kind of the level.

## Seen, not a finding here
- Pauses of 120 to 170 ms in single frames in some of eight swipes and at the tab change, in a browser without a screen on a busy computer. To be measured on the phone (T-367).
- A refused share shows nothing. It did so before this change.
