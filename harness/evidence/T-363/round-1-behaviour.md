# T-363, round 1, behaviour review

Result: **pass** (0 blockers, 0 majors, 6 minors). Behaviour score **4.6 of 5**.

## What was checked
The running game at 844x390 with real touches and keys, on a new, a middle and a full save, plus film strips of the walk
there and back and of two tab slides. `tests/hall.test.js` and `tests/workshop.test.js`: 56 of 56 pass. No page error.

| Point | Seen |
|---|---|
| A-363, a dot clears only when its own tile stood 400 ms | Holds. Hall left about 450 ms after the tap on HEROES (the travel is part of that): nothing in the save. Four tabs tapped in a row: nothing in the save. One tab at rest: only the keys of that tab are saved, the dots of the others stay. A locked thing is never marked |
| The way back | Page to HALL to HOME with the key and with Escape, on the same hero. The book opened from the hall comes back to the same hero. HOME on the page leads Home. Coins from Home and from the hall, stars from the hall: no dead end |
| Bubble | NEW HERO opens the hall at that hero, NEW TOY opens TOYS |
| Hall | Taps, swipe, arrows and Enter; a locked hero shows what opens it, and PLAY says and starts level 13 as the hero in use |
| Hero page | Buying, too few coins ("60 MORE"), toys on, bigger and off, turning the hero, the hero before and after, colour, night lights, preview of a locked thing, PLAY |
| HEROES pill and coin card that were removed | Their work is done by BACK and by the coins in the bar |
| Races | BACK twice 30 ms apart ends on Home. Escape with a finger on the hero loses nothing |
| Screen | New size and upright phone and back: the page draws right. REDUCE FLASHING: same behaviour |

Not judged: frame times. This PC was busy with other work during the measurement, so the long frames cannot be
given to this task.

## Findings (all minor)
1. **SEE IN WORKSHOP does not show the gift.**
   Where: `src/scenes/WorkshopScene.js`, `onEnter` reads only `tab`; `src/scenes/RoadScene.js` (`giftWay`) also sends `item`.
   What: the ticket of a gift opens the right tab, but nothing points at the gift. Open handoff from the T-362 review.
   Fix: when `payload.item` is a tile of the tab, mark that tile once (its press light or outline); for a locked one set `preview`.
2. **With a refused save the hall says PLAY AS GULP and the match starts with DOT.**
   Where: `src/scenes/HallScene.js`, `use()`; the match reads the stored save. UPGRADE has the same fault: with HOOP in front it opened the page of DOT.
   What: the hall never says NOT SAVED, the hero page does. It was so before this change.
   Fix: compare the stored hero after `saveProgress` as `nextHero()` does, and show NOT SAVED ON THIS PHONE in the strip.
3. **NOT SAVED ON THIS PHONE runs over both arrow keys.**
   Where: `src/scenes/WorkshopScene.js`, `drawStage` (line at y 366), seen after a refused purchase at 844x390.
   What: the first and last letters lie on the arrows. It was so before this change.
   Fix: two lines (NOT SAVED / ON THIS PHONE), as there is room between the arrows.
4. **Pictures of a tab come late when it is opened soon.**
   Where: `src/scenes/WorkshopScene.js`, `stillsAhead`. On a full save the last picture was ready 7.7 s after the tap on UPGRADE.
   What: TOYS opened about 1.5 s after the page: MOON, BEACON, WINDMILL, MUSHROOM and UFO are dark discs until 0.4 to 0.55 s after the tap. The words and taps work from the start.
   Fix: make the toys first for the hero in use, also while Home rests (`registerWarm`), as the hall does for its heroes.
5. **The top star of NOVA is cut by the bar.**
   Where: `src/scenes/WorkshopScene.js`, `drawStage`, the clip at `GRID.bandBottom`. Seen in 3 of 8 pictures: a flat piece of a star over its head.
   Fix: fade the power show out over the last 12 px under the bar in place of a hard clip, or make its circle smaller.
6. **The coin on "60 MORE" stands half outside its pill.**
   Where: `src/scenes/WorkshopScene.js`, `drawUpgrade`: the width is measured at `TYPE.t1`, the text is drawn at `TYPE.t2`. It was so before this change.
   Fix: measure at the size that is drawn.
