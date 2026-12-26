# T-452: is the ladder as hard as before?

Automatic matches on the real match code (`harness/evidence/T-421/sim/match.mjs`): the player is a robot brain of fixed
skill (-3, weaker than most children after a day), with the hearts and the weapon the model player has at that island.
16 matches per level and map, the same levels and rivals; only the map differs. Before = the map that island had on
`main_2` (fd94358). Both maps are played with the new robot (it steps and runs while it reloads) and the new hearts
(`MAP_HEARTS` in `src/config/levels.js`), so the table shows what the map does.

| Level | Kind | Before: map | wins | rounds | a round | Now: map | wins | rounds | a round |
|---|---|---|---|---|---|---|---|---|---|
| 13 | rival | warehouse | 16/16 | 48:3 | 14 s | w1 | 16/16 | 48:3 | 15 s |
| 17 | rival | warehouse | 13/16 | 41:23 | 16 s | w1 | 14/16 | 44:11 | 18 s |
| 20 | champion | warehouse | 0/16 | 9:48 | 17 s | w1 | 1/16 | 18:47 | 19 s |
| 23 | more | spire | 10/16 | 41:30 | 18 s | w2 | 15/16 | 47:16 | 29 s |
| 27 | arms | spire | 11/16 | 40:29 | 16 s | w2 | 15/16 | 47:13 | 27 s |
| 30 | champion | spire | 13/16 | 44:24 | 16 s | w2 | 8/16 | 36:30 | 28 s |
| 33 | more | m3 | 16/16 | 48:2 | 15 s | w3 | 16/16 | 48:1 | 20 s |
| 37 | more | m3 | 15/16 | 45:9 | 17 s | w3 | 16/16 | 48:4 | 20 s |
| 40 | champion | m3 | 1/16 | 16:47 | 17 s | w3 | 4/16 | 21:40 | 21 s |
| 43 | rival | m4 | 15/16 | 47:17 | 18 s | w4 | 16/16 | 48:2 | 20 s |
| 47 | rival | m4 | 14/16 | 45:15 | 18 s | w4 | 16/16 | 48:3 | 18 s |
| 50 | champion | m4 | 0/16 | 6:48 | 22 s | w4 | 4/16 | 30:43 | 26 s |
| 53 | duo | m5 | 14/16 | 44:14 | 18 s | w5 | 16/16 | 48:11 | 29 s |
| 57 | rival | m5 | 16/16 | 48:9 | 18 s | w5 | 16/16 | 48:8 | 18 s |
| 60 | champion | m5 | 12/16 | 41:19 | 18 s | w5 | 16/16 | 48:10 | 28 s |
| 63 | more | m6 | 16/16 | 48:3 | 18 s | w6 | 16/16 | 48:4 | 16 s |
| 67 | duo | m6 | 14/16 | 44:20 | 18 s | w6 | 16/16 | 48:6 | 19 s |
| 70 | champion | m6 | 11/16 | 41:31 | 22 s | w6 | 14/16 | 46:14 | 19 s |
| 73 | duo | m7 | 16/16 | 48:2 | 21 s | w7 | 16/16 | 48:5 | 16 s |
| 77 | rival | m7 | 16/16 | 48:11 | 19 s | w7 | 16/16 | 48:8 | 18 s |
| 80 | champion | m7 | 9/16 | 35:29 | 20 s | w7 | 14/16 | 45:14 | 17 s |
| 83 | duo | m8 | 12/16 | 41:17 | 14 s | w8 | 16/16 | 48:3 | 20 s |
| 87 | duo | m8 | 3/16 | 26:44 | 15 s | w8 | 16/16 | 48:7 | 19 s |
| 90 | champion | m8 | 8/16 | 35:32 | 22 s | w8 | 10/16 | 35:32 | 24 s |
| 93 | duo | m9 | 16/16 | 48:15 | 15 s | w9 | 16/16 | 48:21 | 23 s |
| 97 | arms | m9 | 14/16 | 44:17 | 19 s | w9 | 14/16 | 45:14 | 26 s |
| 100 | champion | m9 | 13/16 | 40:27 | 15 s | w9 | 11/16 | 37:31 | 24 s |
| 103 | more | m10 | 16/16 | 48:14 | 21 s | w10 | 15/16 | 47:19 | 22 s |
| 107 | rival | m10 | 16/16 | 48:0 | 16 s | w10 | 13/16 | 44:19 | 22 s |
| 110 | champion | m10 | 14/16 | 44:26 | 21 s | w10 | 5/16 | 22:38 | 25 s |

Together: 360 of 480 matches won before, 397 of 480 now. Sixteen matches say little about one level (a swing of
4 is luck); the sum and the shape count: a champion at the end of an island is still the hard one.

Island 1 (TOWER, the map stays): the new steps of the robot against its old feet, 40 matches each:
level 3 40/40 and 40/40, level 6 38/40 and 40/40, level 9 32/40 and 35/40, level 10 15/40 and 11/40 (new first).

How: `npx vite-node` on a script that plays `easedLevel(n)` on both maps. Not measured: how hard it is for a child. That
is A-409 (kids test), the owner's.
