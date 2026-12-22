# T-311 A robot that hunts and shoots

## Try 1
Owner, 2026-12-22, after a phone match: too easy, the robot does not follow and does not shoot; 3 shots then a 3 second pause; 5 full shots to go down.

### Causes
- In the dark the robot saw 3 units far, went to the last sound, then forgot the player and wandered.
- It chose ladders by distance only. On TOWER and DEPOT it could walk in circles for ever.
- At ROOKIE it let 45% of its shots pass and waited 1.8 s between shots.

### Changes
- It looks up about where the player is every few seconds (`track`, `fuzz` per rank), but not while the player is in a locker.
- It takes the shortest walk over ladders, holes and jumps (`nextWay`).
- It closes in while it fights and jumps over some shots (`dodge`).
- Every weapon spends the 3-shot clip; a BOOMER shot is one hit; 5 hits. Base values: `FIGHTER`.

### Measured (real scene, stepped without drawing; a scripted player that knows the robot only when it is shown, near or heard)
| Check | Result |
|---|---|
| Robot near a still player in the dark, every floor, rank 2 (196 runs) | always; median 4 to 7 s, 90% within 12 s. Before the route finding: 30 of 196 runs never within 60 s |
| Scripted player wins of 12 matches, ranks 0, 1, 2, 4 | 8, 3, 4, 1 |
| Still player, rank 0 | loses 12 of 12 |

12 matches per rank is a small sample, and a script is not a person: the owner's play decides.

## Try 2
After the merge with the level fighters (34d8b27), larger samples of the same scripted player:
- ROOKIE as in Try 1: 8 wins of 28, so the 8 of 12 above was partly luck, and a first match was too hard.
- ROOKIE and SCOUT made a little slower: ROOKIE 17 wins of 28, SCOUT 5 of 14; HUNTER and up as in Try 1.
