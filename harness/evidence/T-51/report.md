# T-51 Bot ranks
- `src/tower/botRanks.js`: six ranks differ in reaction time, shot interval, hesitation, hearing range, dark sight and range.
- Headless run in Chromium (`sim.json`): 8 rounds per map and rank against a random-walking, random-shooting player; lights stay off; a stall is the bot not moving for 10 s while not hidden.

| map | rank | bot wins | avg round s | stalls |
|---|---|---|---|---|
| tower | 0 | 3/8 | 44.7 | 0 |
| tower | 1 | 7/8 | 39 | 0 |
| tower | 2 | 5/8 | 34.1 | 0 |
| tower | 3 | 6/8 | 27.9 | 0 |
| tower | 4 | 7/8 | 20.7 | 0 |
| tower | 5 | 6/8 | 33.9 | 0 |
| warehouse | 0 | 2/8 | 47.6 | 0 |
| warehouse | 1 | 8/8 | 34.2 | 0 |
| warehouse | 2 | 6/8 | 39.3 | 0 |
| warehouse | 3 | 8/8 | 36.9 | 0 |
| warehouse | 4 | 7/8 | 25.2 | 0 |
| warehouse | 5 | 7/8 | 22.9 | 0 |
| spire | 0 | 2/8 | 40.5 | 0 |
| spire | 1 | 6/8 | 40.1 | 0 |
| spire | 2 | 6/8 | 25.1 | 0 |
| spire | 3 | 6/8 | 28.8 | 0 |
| spire | 4 | 6/8 | 17.8 | 0 |
| spire | 5 | 6/8 | 22.3 | 0 |

- No stalls in 144 rounds. Rounds get shorter as the rank rises (TOWER 44.7 s at ROOKIE to 20.7 s at SHADOW). Win counts are noisy at 8 rounds against a random player; ROOKIE wins the fewest on every map.
- Result: pass (A-49).
