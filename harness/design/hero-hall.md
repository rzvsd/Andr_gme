# Hero hall, superpowers, upgrades, level map (T-350)

Owner, 2026-12-23: the gameplay is good, the menus are "still not professional enough": everything leads to one single menu.
A tap on the heroes must open "an entire hall like Iron man suite" with every hero and all superpowers on show, locked
"until I destroy a few levels". There is no upgrade menu. The level map must be its own place.

## Why it felt like one menu
Home, Heroes and Levels shared one painted night skyline, the same dark tiles and the same layout. Locked heroes were
black shapes with a number. Heroes did not differ in play. Toys and colours existed, upgrades did not.

## Decisions
1. **Each hero has one real superpower** (`src/config/powers.js`, `src/tower/powerMoves.js`). A POWER button in the match
   fills with time and with hits. Looks (toys, colours, designs, night lights) still never change play.
2. **Heroes open by levels beaten:** Dot and Clunk free, Zip 3, Hoop 6, Nap 10, Nova 15, Ray 20, Gulp 30. A hero that a
   save already has stays open.
3. **Coins** come from play only: the first win of a level, its flames, champions, duels, the Daily. They are never sold.
   Stars stay a running total for the Star Road. An old save gets the coins of the levels it has beaten.
4. **Upgrades per hero:** POWER, CHARGE, HEARTS, SPEED. Never shots or reload (the owner's 3 shots, 3 s rule). They count in
   levels and free duels. HEARTS gives one heart at most: with two, a full hero won 94 to 100 % against LEGEND. The Daily uses the plain hero, so everybody plays the same match.
   A friend's challenge carries the upgrades of the match that made its score: the friend's hero gets the same ones for
   it (until PR 16 the friend played without any, against a score made with them).
5. **Robots use no powers** in this version. Level rules do not change (`LEVEL_RULES` stays 2), so level links stay valid.
6. **Four places, each with its own light, colours and way to move:**

| Place | Scene | Looks like | Move |
|---|---|---|---|
| Home | `MenuScene` | the rooftop at night | three picture doors, FREE DUEL (`DuelScene`), PLAY |
| Hero hall | `HallScene` | a dark steel hall, lit glass pods, a shining floor | swipe along the pods |
| Workshop | `WorkshopScene` (was `LockerScene`) | a warm garage with a turntable | tabs: UPGRADES, TOYS, COLOURS, DESIGNS |
| Level map | `LevelsScene` | islands in the sea in daylight, one per 10 levels | swipe between islands |

7. **PLAY on Home, in the hall and on the hero page is always the next level,** and the key says which.
   A free duel has its own page with the three maps. After a level the Result has MAP in the place of HOME, and on the map the hero walks on to the next stop.
8. **A look into a pod changes nothing.** The hall opens at a new hero; a tap on a pod, UPGRADE or PLAY puts it in use.

## Checks
- `npm test`, `npm run build`, `npm run lint:design` 0.
- Simulated matches, 25 or more per case: each power helps, none wins alone.
- Every screen at 844x390, 891x411 and 800x360; a match with each power in the browser.
- An old save keeps its heroes, stars, toys and levels, and gets its coins.
