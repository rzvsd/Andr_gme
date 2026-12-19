# T-202 round 3: behaviour review

Result: **pass** (0 blockers, 0 majors, 3 minors). Score: **4.7 / 5**.

## Findings

### 1. Minor: with reduceFlashing a shot shows the shooter more than 3 times as long
- Where: `src/hero/lantern/motion.js`, `FLARE_HOLD_REDUCED` and `stepLight`.
- What: one base shot (reveal 0.3 s) keeps the light up for 81 ticks (1.35 s). With the setting off it is 24 ticks (0.4 s).
  The body glow is now at its full 0.5 in this time. So in the dark the rival stays easy to see for about one more second,
  and so does the player on the player's own screen. The bot does not use this light. DDC 4.3 says the light fades in
  6 ticks after `reveal` ends. DDC 4.4 asks for 0.8 Hz or slower. Both cannot hold, and the code picks the safe one.
- Fix: no code change needed. Add one line to the DDC decisions log, so T-203 does not read it as a bug.

### 2. Minor: the second idle quirk still comes at almost the same time for small seeds
- Where: `src/hero/lantern/motion.js`, `startSeed` and `nextQuirk`.
- What: the first quirk is now spread well (6.4 to 9.7 s). But with seeds 0 to 8 the second one comes at 17.2 to 17.4 s for
  Bonkle and Lug, and 16.8 to 17.1 s for Taper. The sum of the first two waits is almost the same for these seeds. Two
  creatures on one screen with seeds 1 and 2 do their second joke together.
- Fix: mix the seed with a hash (multiply and xor), or let T-208 and T-215 give seeds that are far apart.

### 3. Minor: Taper dips a little into the floor in two rare ticks near the ground
- Where: `src/hero/lantern/motion.js`, `step`, `if (airborne) shiftY -= Math.max(0, over)`.
- What: in the air the body moves down to stay in the box, and the floor is not checked. If a win starts in the tick of a
  jump, the feet are 3.7 px under the floor. If a hit comes just before a landing, the holder ring is 1.7 px under it.
  Each lasts one or two ticks. A plain jump is fine (0 px), and so are the other three creatures.
- Fix: in the air, do not push down by more than the height gained since the last ground tick. Or accept it and log it.

## Round 2 findings
| Round 2 | Now |
|---|---|
| 1. Dim rival with reduce on | Fixed. The body glow reaches 0.50 in 6 ticks, the face stops at 1.30 |
| 2. `reset()` keeps the old pose | Fixed. After `reset`, `apply` draws exactly the rest pose (difference 0) from shot, hit, knockout, win and jump, at 1, 5, 20 and 60 ticks |
| 3. First quirk at 6.0 s for small seeds | Fixed for the first quirk. See finding 2 for the second one |
| 4. Bonkle over the box in a real run | Fixed. Largest top is 4.00 px over the hit box in 19,673 checked frames per creature |

## Checked and good
- `npm test`: 23 files, 365 passed. `npm run build`: passed. Both are my own runs.
- Real world with a stub renderer: 3 maps, 3 seeds, 60 s each, reduce off and on, all four creatures. States were frozen.
  No NaN. All eight moments seen, the win too (my script sets the win bit, as no game code does it yet). The widest pose
  is 4.03 px over the box. Nothing is under the fighter's floor line on the ground, on a ladder or in a knockout.
- Replay: the same steps after `reset()` give the same poses, with no difference.
- A missing `ev`, and a knockout that comes only from the state, work.
- Turning the setting on in the middle of a win gives no jump in light larger than one normal step (0.17).
- Odd seeds (NaN, text, negative, very large) work. All quirk waits are 6 to 10 s plus the quirk.
- Steps of 1/120 to 1/20 s stay finite. At 0.1 s Fizz gives NaN. The game steps at 1/60 s, so this cannot happen now. T-208
  must keep its fixed 60 Hz clock and not pass the frame time.
- No regression in the game: no file in `src/` imports `motion.js` or `rigState.js` from outside the lantern folder.

## Notes, no action here
- `vite.log` in this folder still has 4 network address lines ([REDACTED]). `.gitignore` line 19 keeps the file out of git, so
  a normal commit does not push it. Do not add it by force. Deleting it is still the clean way.

## Not checked
- `harness/research/` does not exist in this checkout, so there was no audit list to walk.
- Save, network, data loading and back stack do not apply: the module has none of them.
- No browser run: no game screen uses the module yet (T-203 wires it).
