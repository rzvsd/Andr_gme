# T-201 round 1: behaviour review

Result: pass. Score 4.7 out of 5. Blockers 0, majors 0, minors 2.

## What I checked
I ran the code before T-201 (HEAD) and the new code side by side, outside the project folder. The runs use the real
`TowerScene` and the real tower world with a stub renderer. No project file was changed.

| Check | Result |
|---|---|
| `npm test` | 513 pass (23 files) |
| Old and new build, same seed, held movement keys, 3600 ticks on each map | Places, speeds, hp and score of both fighters are equal on every tick. The bot does not change. |
| Old and new build, presses held 4 and 10 ticks, cool-down over, on the floor, 900 ticks | Same events on the same ticks (20 and 20) |
| 24 random runs of 70 s (3 maps, both hands, taps, keys, 198 pauses, SKIP) | 1748 jumps and 1338 shots. Each has a press at most 6 ticks before it. None in the intro or the replay. No bad number, no fall below the floor. |
| Same runs: a press from before a phase change or a pause that still acts | 0 shots, 1 jump (finding 1) |
| Full match to the end, storage refuses each save, taps during all three replays | Ends on `game_over`, no crash, 0 jumps from the replay taps |
| Pause, press, then QUIT | Goes to `menu` |
| Tap with an empty blaster | No shot then, and no late shot after the refill |
| Chrome, copy of the builder's script, own dev server (port 5197, because other agents use 5187) | 10 of 10 taps jump once, 6 of 6 shoot once, the buffered jump works, replay taps do nothing in round 2, 0 page errors |

I read the 15 bot matches from the builder's log (all finished, longest stay 8.3 s). I did not run them again.

Read and found correct:
- `resetInput` runs on entry, on pause and on resume, so a key pressed while paused does nothing after it.
- The app going to the background calls `setPaused(true)`, so it clears the latch too.
- A held stick or arrow stays active over a phase change. Only the presses are cleared.
- The ladder and the respawn set `coyote` to 0, so a waiting jump is dropped there.
- There is no network call in this task.

## Findings

### 1. minor: a waiting jump survives a pause, a waiting shot does not
- Where: `src/scenes/TowerScene.js`, `clearPresses` (line 360).
- What: after the tick has read the latch, a jump pressed in the air waits in `p1.coyote` (below 0). `clearPresses` clears
  the latch and the shot buffer, but not this value. Player at 0.4 above the floor, Space, one tick, pause for 1 s,
  resume: the fighter jumps when it lands. The same steps with a shot give no shot. The builder's pause case presses on
  the floor with no tick before the pause, so it does not see this. The effect is small: the press is at most 6 play
  ticks old. A new round is not affected, because the respawn clears the value.
- Fix: in `clearPresses` add
  `if (this.world?.p1.coyote < 0) this.world.p1.coyote = 0;`
  and add a press in the air plus one tick to the pause case.

### 2. minor, handoff to T-203: a buffered jump lands and jumps on one tick
- Where: `src/hero/lantern/motion.js` line 746 to 749 (not owned by T-201).
- What: `stepMove` can now return `jumped` and `landVy` together. The lantern motion tests `land` first and `jump` in the
  `else if`, so with both `ev` bits set the jump motion does not play. Nothing shows today, because the world does not
  set `ev` yet. The current rig gets both calls and is correct.
- Fix, when T-203 sets the bits in `towerWorld.js`: on a tick with `jumped`, set `EV.jump` and leave out `EV.land`
  (keep the landing sound). Or change the `else if` in `motion.js` so that the jump also plays.

## Note, not a finding
The Up key (W, arrow) also jumps and is still read once per tick, so a press shorter than one tick is lost, as before. The
builder wrote this down. DDC 5 asks for the latch on the press buttons only.
