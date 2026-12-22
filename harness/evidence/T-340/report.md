# T-340: the Dot family

Brief: `harness/design/dot-family.md`. Branch `claude/project-thread-3ruqo7`, on top of `main_2` with T-330.

## Try 1 (2026-12-23)

| Check | Result |
|---|---|
| A-340 names | Blind test with a fresh viewer, no names on the pictures. In colour seven of eight are named right: planet with a house, sun, moon in a nightcap, comet, rock from space, star, Saturn. **Gulp is not sure**: "a black hole or a bad planet". As black shapes Clunk is also weak ("a rock, or a gumdrop") |
| A-341 old saves and links | A version 1 save (60 stars, 19 wins, cap, paint, wins per hero) opens: stars, wins, map, colour kept, cap is now a toy, `bonkle` is Dot, `fizz` is Zip. The old link `1.spire.fizz.3.flares.31.1011` opens as "Stalker Zip" |
| A-342 building | Toys, growing, colours, designs, night lights: seen in the hero screen, menu, match, result and cards at 844x390 |
| A-343 fairness | Seeded test in `tests/towerMaps.test.js`: the states are the same with every look |
| A-344 old heroes gone | Game, web page, icon, share picture, seven store pictures. `docs/store/promo.mp4` still shows the old ones |
| Tests | 22 files / 500 and `towerMaps` 323, all pass |
| Builds | `npm run build`, `npm run build:site` pass. `npm run lint:design`: 0 findings |
| Web page | 1280x800 and 390x844: no page error, no sideways scroll |

### Speed, public game against this branch
Built files, 844x390 at 2x, on the owner's PC in a test browser, one after the other, twice each. The match is measured
for 8 seconds from the tap on PLAY, so its start is inside.

| | Menu | Match | Longest frame at the start of the match |
|---|---|---|---|
| Public (Lantern Folk) | 60 and 60 fps | 19 and 28 fps | 1.4 s and 1.0 s |
| Dot family | 57 and 60 fps | 42 and 47 fps | 1.7 s and 1.5 s |

The match runs smoother. The wait after the tap on PLAY is about 0.4 s longer. A phone was not measured.

### Open
- The owner's yes to merge into `main_2`: a merge publishes the game.
- Phone run: touch in the hero screen (drag, grow), frame rate, warmth, first match start.
- A new store video.
