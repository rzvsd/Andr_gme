# T-450, T-451, T-453: ten very different maps, and a match that feels good

Branch `claude/project-thread-rcehq6`. The brief is `harness/design/worlds.md`.

## Try 1 (2026-12-26)

### What was filmed first (main_2, fd94358)
Every made map was flat shelves in another colour; play was thin grey lines on black; a hit was a white ball for six
frames; a knocked out robot hung in the air; hearts and shots were in the corners, far from the hero.

### What changed
| Part | Now |
|---|---|
| Maps | Islands 2 to 11: ICE PEAK (slide), MOON HOP (fly), BOUNCY WOOD (mushrooms), SUNKEN SHIP (swim), GEAR WORKS (lifts, belts), SPOOKY MANOR (doors), LAVA TEMPLE (lava rises), CAKE TOWN (eat the walls), WINDY ISLES (wind, fall round), NEON ARCADE (sides join). TOWER has six painted rooms |
| Hit | Stop of the picture, pieces in the colour of who is hit, a heart breaks off, a thin red rim when it is you, own sound, a tick of the phone |
| Knockout | Longer stop, slow motion, big burst, the body falls and slides, YOU SCORE in gold |
| Shot | Bright, with a tail and a light that flies along; it leaves a mark; the room round it lights up and glows for two seconds |
| Moving | Dust at a step, a turn, a jump and a landing; bodies slide apart; clouds where one falls out of the isles |
| Robots | They step while they fight and run off while they reload; they stood like posts before |
| Hearts, shots | Over the hero's head; the player's bar keeps its place, the others make way |
| Buttons | Pictures; words only in the very first match |
| Light | A dim night painting instead of black, as bright on every map; a rival near by is a shape with eyes |

### Critics
Two fresh critics compared films with what is known of Brawl Stars and Archero (no video of them could be opened from the
cloud). First: 5.5 of 10 (15 points). After a full pass, second: 6 of 10 (readability 4.5, hits 7, light 5, movement 5, first
map 7.5, difference between maps 7, HUD 4.5). Its list was worked through again: robots' feet, even nights, eyes in the dark,
bars, button pictures, gold and grey banners, fewer words, the cake in tiers. No third critic has judged that last pass.

Not done, on purpose: shots that come back one by one (the owner's rule is three shots, then three seconds).

### Checks
- `npm test`, `npm run build`, `npm run lint:design`: pass (numbers in the pull request).
- `node scripts/check-worlds.mjs`: `harness/evidence/T-453/check-worlds.txt`. A sample of mixed maps: `T-453/mixed-maps.jpg`.
- Difficulty: `harness/evidence/T-452/fair.md`.

### Weak or not checked
- No real phone: frame rate, heat, and the first second of a match (painting a map takes about a second on a PC).
- Sound was only measured, nobody has heard it.
- Automatic players stand in for children.
- DEPOT, SPIRE and the older made maps (level 111 and up, free duel, daily) still have the black look of before.
- Mixed maps past the first ten were looked at in a sample of 24, not played by hand.

## Try 2 (2026-12-26, after the merge of PR 22)

The automatic review of PR 22 found two faults; both were real (a new test failed for each, then passed):
- NEON ARCADE: a shot that left at one side was checked as if it had crossed the whole map in one tick, so a LANCE hit a
  rival in the middle at once, and any shot could light lamps on the way. Its way now starts anew at the other side.
- LAVA TEMPLE: a fighter in a locker on the ground was never thrown out by the lava. Now it is.

2070 of 2070 tests, build passes. Difficulty unchanged: levels 73, 77, 80, 103, 107, 110 give 16, 16, 14, 15, 13, 5 of 16,
the same wins as in `T-452/fair.md`.
