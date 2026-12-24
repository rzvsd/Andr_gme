# T-363, round 1, code review

Result: **fail** (0 blockers, 1 major, 6 minors). Diff read: `0de693e..3712fd6`, limited to the files T-363 owns.

## Checks
| Point | Result |
|---|---|
| Own tests (`tests/hall.test.js`, `tests/workshop.test.js`) | 56 of 56 pass |
| `npm run lint:design` | 0 findings, also 0 for `tileMarks.js`, `HallScene.js`, `WorkshopScene.js` |
| Owned files only | Yes: seven files, all owned. No hot spot touched |
| New parameters | `look(…, travelling = false)`, `alpha(…, calm = false)` have defaults |
| A-363 for heroes, toys, colours, designs | Holds in the code: keys come from the tiles of the open tab, a travel resets the time, a tab left too soon starts again, a locked thing is dropped by `seeLeaves` |
| Save | A tile that is seen writes only `seen` into the stored save. A toy under the finger is not stored early (tested) |
| Removed controls (HEROES pill, coin card, STAR BOOK pill) | Each still has a way: BACK, the coins and the tool of the bar |
| Tests added | Marks, bar, tabs, Back. None for the work ahead, see finding 1 |

Measured in the running game at 844x390, device scale 1, one browser.

## Findings
1. **major. After any change to the hero, the next tab opens with dark tiles, however long the player waited.**
   Where: `src/scenes/WorkshopScene.js:433` (`stillsAhead`: `aheadMs = Infinity`), `:263` (`dress`), `:291` (`pressGlow`).
   What: the pictures of COLOURS and DESIGNS show the hero with its toys, colour and night lights, so each change makes
   them stale. Only `setTab` starts the work ahead again; `dress` and `pressGlow` do not. This is the main use of the page:
   put on a toy, then look at the colours.
   Seen: without a change COLOURS opens with 0 dark tiles. ROCKET put on, 10 s of rest, then COLOURS: all 7 tiles are
   dark until 410 ms and the last picture starts at 551 ms, well after the slide of 220 ms. After a new colour and 6 s
   of rest, 6 pictures of DESIGNS were still missing. It is one cause of the known point "tile pictures arrive after a tab slide".
   Fix: set `aheadMs = nowMs() + WARM_GAP_MS` in `dress` (when it saves) and in `pressGlow`. Add a test: rest, change,
   rest, and every still of the other tabs is there.
2. **minor. The work ahead gives up for good when no picture can be made at its first try.**
   Where: `src/scenes/WorkshopScene.js:433`.
   What: "all are there" and "none can be made now" both end in `Infinity`. With pictures refused for the first 3 s (as
   while a shader is built), nothing was made in the 8 s after they were possible again; only a tap on a tab restarted it.
   Fix: `still()` says whether it drew. Stop only when all drew; else try again after `NEXT_GAP_MS`.
3. **minor. Pictures of a tab opened soon come late too.**
   Where: `src/scenes/WorkshopScene.js:423`. One picture each 300 ms from 700 ms on: about 22 pictures, so DESIGNS is ready after 7 s or more.
   Fix: list the toys (the same for all heroes) with `registerWarm`, as the hall does for its heroes.
4. **minor. A walk through many heroes on the hero page empties the hall.**
   Where: `src/scenes/WorkshopScene.js:423` with `menuStills` (96 pictures, `src/ui/lanternCard.js:110`, not owned here).
   What: the work ahead makes about 13 pictures per hero. After resting on seven more heroes the row of the hall was
   pushed out: back in the hall 7 heroes are dark shapes until 425 to 525 ms.
   Fix: a larger count (the bytes were 2 MB of 24 at scale 1; check at the scale of the phone), as a handoff to the owner of the file.
5. **minor. The strength line under the hero jumps while the lines beside it fade.**
   Where: `src/scenes/WorkshopScene.js:479` (`stageLine`).
   What: back on UPGRADES the line at y 382 has the same text as before, so it counts as unchanged and is there at full
   strength in the first frame, while the power name over it goes 0, 0.14, 0.28, 0.4. On the way out it goes in one frame.
   Fix: forget a line that was not drawn in the last frame, so that it fades in again.
6. **minor. The coins in the hall lead to another hero than the one in front.**
   Where: `src/scenes/HallScene.js:177` (quiet `choose`) and the coins of the bar. From the code, not filmed.
   What: the hall opens at a new hero without putting it in use. PLAY and UPGRADE put it in use first, the coins do not:
   ZIP stands in front, the page of DOT opens, and BACK ends on DOT. The brief says "hero in use", so this is no breach.
   Fix: open the page for the hero in front when it is open, or leave it and write the reason down.
7. **minor. No test for the new motion code, and a rect kept only for a test.**
   Where: `stillsAhead`, `coinsShow`, `stageLine` in `src/scenes/WorkshopScene.js`; `back` in `buildWorkshopLayout` is read by the test only.
   Fix: a test for each of the three; use `FRAME.back` in the test and drop the field.

## Known points
- NOVA's star cut by the bar: seen by the behaviour review (its finding 5), the hard clip is at `WorkshopScene.js:449`. Minor.
- `item` from SEE IN WORKSHOP is not read by `onEnter`. The right tab opens, so nothing is false. Minor, already a handoff.
- For T-364, not counted here: the verifier shows that the book marks every card of a tab as seen, also those off the
  screen (`LanternBookScene.js:164`). `TileMarks` can be used there with the keys of the cards in view.
