# T-201 code review, round 1

Result: pass. 0 blockers, 0 majors, 3 minors.

## Checked
- Scope: only the three owned files and `harness/evidence/T-201/` changed. `towerWorld.js` is untouched.
- `npm test`: 513 pass, 23 files (own run). `tests/towerMaps.test.js` alone: 213 pass (own run).
- Build: not run again here. I read the verifier log (pass). The repo has no linter.
- Latch: each tick reads and clears it once, also with several ticks in one frame. `resetInput` and all four phase
  changes clear it. The old `prev` state has no reader left.
- Shoot buffer: `p1.cool - dt <= 0` is the same sum that `updateFighter` does before `fire`, so the press is used on the
  tick the shot can leave. A press 6 ticks early works, 7 does not.
- Jump buffer: 6 ticks works, 7 does not. `f.coyote` below 0 has no other reader in `src/`. A respawn and a ladder set it
  to 0. The bot only presses jump on the floor, so it never fills the buffer.
- The new cases use the real scene and the real `Game.loop`. The mutation log covers each rule.
- Privacy: no user name, home path or local network address in the text evidence files.

## Findings

### 1. minor: a buffered jump survives a pause and the knockout, a buffered shot does not
- Where: `src/scenes/TowerScene.js:360` (`clearPresses`), comment at line 185.
- What: `clearPresses` clears the latch and the shot buffer, but not the waiting jump in `p1.coyote`. Probe on the real
  scene: press Space in the air, run one tick (`coyote` = -7), pause, resume: the fighter still jumps on landing. The same
  happens over play to knockout. The comment "A press never carries over into the next phase" is then not true.
  DDC 4.5 asks only for the latch to clear, and a new round does drop the press, so this is not a rule break.
- Fix: in `clearPresses` add `if (this.world?.p1.coyote < 0) this.world.p1.coyote = 0;`, and one case: press, one tick,
  pause, resume, no jump. Or correct the comment.

### 2. minor: a tap on W or Up between two ticks is still lost
- Where: `src/scenes/TowerScene.js:373`, `KEY_PRESS` at line 51.
- What: W and Up also jump (`upTap` in `towerWorld.js`), but they are only read once per tick. Probe: a W tap between two
  ticks gives 0 jumps, a held W gives 1. This is the old behaviour and the builder notes say so. DDC 5 names the pointer.
- Fix: defer with a reason, or latch `up` for one tick: set it on ArrowUp and KeyW, use `up: latch.up || ...`, clear it
  with the others.

### 3. minor: the evidence does not list the changed line ranges of the shared file
- Where: `harness/evidence/T-201/try-1-builder-notes.md`, "What changed".
- What: the Phase C rule in `harness/TASKS.md` asks for the changed line ranges of a "shared file, small edit". The notes
  name the places, not the lines.
- Fix: add for `src/scenes/TowerScene.js`: 3, 51, 62-64, 78, 177, 185-190, 206, 272, 279, 282, 357-362, 365-367, 375-377,
  379, 415.
