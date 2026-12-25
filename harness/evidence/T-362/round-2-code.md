# T-362, round 2, code review

Result: **pass** (0 blockers, 0 majors, 5 minors).

## What was checked
- Read in full: `src/scenes/RoadScene.js`, `src/ui/roadWorld.js`, and the uncommitted changes of the fixer (these two,
  one line in `src/theme/tokens.js`, `tests/road.test.js`). Read against them: the kit, the place cache, the sprite
  helper, `nextThing`, `roadProgress`, and every older version of the list of gifts.
- Run here: `road`, `placeCache` and `tokens`: 82 of 82 pass. `npm run lint:design`: 0 findings. The full run and the
  build are the verifier's; their logs of try 2 end with 1369 passed and exit 0.
- In the running game at 844x390, density 2: the road for a middle save and two finished ones; TODAY with BOOMER BRAWL
  and Dot, WHISPER ONLY and Clunk, SHORT LAMPS and Hoop. No page error.
- Package rules: only owned files and the package's own line of the tokens are changed; no hot spot; tests were added
  for every fix.

## Round 1 findings
| Round 1 | Now |
|---|---|
| Major: the headline of the Daily runs into the rival | Fixed. A word on a line. Clear of the rival in three pictures; a test goes over every twist, rival and rank |
| PLAY ON IT with a refused save | Fixed (`:367` uses the state in memory), with a test |
| An older save with a gift past its stars | Fixed on this page (`roadOf`, `:65`), with a test. Other pages: finding 1 |
| Code for a way the game does not have | `originOf` and `lastStop` are gone; the test enters from free duel. Rest: finding 2 |
| SEE IN WORKSHOP does not lead to the gift | The id is handed over. The hero page does not read it yet: finding 3 |
| Sprites stay in memory during a match | Fixed. Measured: 34 sprites, 6.8 MB on the page, 0 in the match. One card of the goals is kept |
| LEVEL n three times, straight end of the light | Fixed. PLAY says what a win gives; the light ends in a soft fade |
| Wrong colour at the edge of the shadow | Fixed (`shadowOff`) |

## Findings (all minor)
1. **Two rules for the next gift.**
   Where: `src/scenes/RoadScene.js:65` (`roadOf`) against `roadProgress` in `src/config/nextThing.js` (`theRoad`), the
   star bar, Home and Result; also `standX` in `src/ui/roadWorld.js:39`.
   What: with 70 stars and the coral colour already owned, ROAD names ROCKET and Home names the colour the player has.
   On the road itself the hero stands by the old rule and the ring fills by the new one. Only saves of older test builds
   with 65 to 95 stars can show it. The list of gifts never moved more than one gift ahead of its stars, so the line at
   the foot always finds its gift on the screen.
   Fix: move `roadOf` to `config/progress.js` and use it everywhere (handoff to the owners of those files).
2. **The road can open as it was left long after the ticket.**
   Where: `src/scenes/RoadScene.js:192`, `:338`, `:370` (`ledTo`). Read in the code, not filmed.
   What: `ledTo` is cleared only when the road is entered. Ticket, SEE THE MAPS, a match there, later free duel again and
   its stars: this counts as coming back. The road then stands at the old gift, and after new stars the hero may be off
   the screen and the lights do not come on.
   Fix: keep the count of the stars with `ledTo` and treat it as a new visit when it changed. Add a test.
3. **SEE IN WORKSHOP still opens the tab without the gift.**
   Where: `src/scenes/RoadScene.js:95` hands over `item`; `src/scenes/WorkshopScene.js:135` reads only `tab`.
   Fix: the hero page picks that tile (handoff to T-363).
4. **The end of the fade reaches past the feet of the hero by a fixed 12 px while the lights run.**
   Where: `src/ui/roadWorld.js:239`, `:285-291`. The fade is 24 single pictures in every frame. It costs little here (a
   whole frame of the page takes about 2 ms of script), but it is the dearest part of the road for the phone.
   Fix: none needed now; if the phone run (T-367) shows slow frames, use 8 steps.
5. **Two logs hold a path of the computer.**
   Where: `harness/evidence/T-362/try-2-npm-test.log:8` and `try-2-road-test.log:4`; `report.md` also names the work
   branch, which carries a tool name.
   Fix: cut these before the evidence is committed.

## Seen, not a finding
- The sprites are now one store for the page and are emptied at a match and at a new size of the screen; the colours of
  the hero before are dropped at the next visit. No stale picture was found.
- The strips of the fade lie on whole pixels, also over the seam of two tiles, and the tiles made ahead match those drawn.
