# T-66 round 1: critic, platform engineer lens

Subject: `harness/DESIGN-DIRECTION-CHARACTERS.md` v1 (DDC) and the Phase C WPs in `harness/TASKS.md` (T-67 to T-69,
T-200 to T-211). Code read at commit 888e5fd. Line numbers are from that commit.
Counts: 4 blockers, 17 majors, 4 minors.

---

**E-01 (blocker). The menu hero layer adds two lights per fighter.**
Evidence: `src/scenes/versus/versusHeroLayer.js:164-165` makes a `PointLight` (rim) and a `SpotLight` for every actor,
added at `:177`. `src/ui/uiKit.js:239-241` turns them on by default (`rim`, `spot: true`). DDC P10 and 8.5 say "no
`THREE.Light` per creature". DDC 8.2 says only "the menu stage keeps its studio light".
Why: three.js puts the light count in the shader program key. Every actor added or removed recompiles every material
in the layer. A Locker, Home or Lantern Book with many creatures means many lights: on phone GPUs this hits the
fragment uniform limit, and the shaders fail to compile.
Fix: T-205 removes the per-actor rim and spot lights for lantern rigs (the inverted hull is already the rim). One fixed
stage light set per layer preset, and the count never changes. T-205 check: the scene light count stays the same
after 20 creature swaps and with 1, 4 and 12 actors.

**E-02 (blocker). The Lantern Book draws live rigs for 30+ creatures.**
Evidence: DDC 7.6 says "a kindled creature shows lit, in idle". The T-207 risk line is "one WebGL layer shared with
the Locker". `HeroLayer.getActor` (`versusHeroLayer.js:152-180`) builds one full rig per slot. DDC 2 gives 6 to 9
draw calls per creature.
Why: 30 creatures at 9 calls is about 270 draw calls, plus per-actor materials and (today) 60 lights. That is a full
match budget spent on a menu, on every frame. Rigs are also built on the first frame the shelf shows, so the screen
stalls when it opens.
Fix: the CREATURES tab uses the same cached still image as the cards (DDC 7.8 budget rule). Only the selected creature
is a live rig. One snapshot API (see E-03) serves both tabs. T-207 check: a draw-call readout on the book is at most
one live rig's calls plus one quad per visible shelf item.

**E-03 (major). The card cache has no owner for its WebGL snapshot, and its memory size is too big.**
Evidence: DDC 7.8 says "a cached canvas image made once per card (offscreen, at 2 x the shown size)". T-209 owns only
`src/ui/lanternCard.js` and `LanternBookScene.js`. A still of a 3D rig needs a WebGL render, and the only menu
renderer is `HeroLayer` (`versusHeroLayer.js:99`, owned by T-205). The match also makes its own context
(`towerWorld.js:47`).
Why: without a snapshot API, T-209 must make a third WebGL context (the Android WebView has a small context limit)
or edit a file it does not own. Size: a card about 100 x 140 design px, at a design scale of about 2.7 on the owner's
phone, at 2 x, is about 540 x 756 x 4 bytes, so 1.6 MB a card. About 70 cards at launch (creatures, 6 ranks, win
steps, dailies, secrets) is over 100 MB.
Fix: T-205 adds `heroLayer.snapshot(def, pose, w, h)` that renders into the existing context and returns an
`ImageBitmap`. Cache at 1 x device px, only for the visible page, with an LRU of 24 and `bitmap.close()` on evict.
T-209 check logs the total cached bytes after opening every page, with a cap (for example 24 MB).

**E-04 (major). `world.dispose()` frees shared materials that other renderers still use.**
Evidence: `towerWorld.js:907-915` traverses the scene and calls `dispose()` on every geometry and material. The
builder keeps module-level resources: `shared.hullMats`, `shared.gradient`, `shared.bead`, `shared.ring`
(`src/hero/options/buildOptionFighter.js:43-50`).
Why: `material.dispose()` fires an event that every `WebGLRenderer` listens to. The menu `HeroLayer` then drops its
programs for that material too. On return to Home the layer recompiles shaders (a visible hitch on the phone). A
disposed shared geometry is uploaded again on next use. This breaks the T-68 promise that rigs share resources.
Fix: mark shared resources (`userData.shared = true`) and skip them in `world.dispose()`. The world calls
`rig.dispose()` for each fighter, and that frees only what the rig owns. T-201 check: after a match ends, the menu
layer's `renderer.info.programs.length` is the same as before the match.

**E-05 (major). "Two rigs share geometry" contradicts the builder and the reveal rules.**
Evidence: the T-68 check says "two rigs of one creature share geometry" and "`dispose()` frees every geometry and
material it made". The builder merges new geometry per build with baked vertex colours
(`buildOptionFighter.js:190-193`, `216-219`). The body toon material is per rig (`:153`). DDC 4.3 adds a body
emissive lift on a reveal. Mirror matches are possible: the Daily Duel bot hero (`src/config/progress.js:104`) can be
the player's hero.
Why: shared geometry needs a refcounted per-def cache, which the doc does not describe. Shared materials would make a
reveal or a hit flash on one Bulb light up the other Bulb, so the rival's hiding place leaks.
Fix: write the rule in DDC 3.1. Geometry is cached per def and refcounted, never disposed by a rig. Materials are
always per rig (body, face, hull per team). T-68 test: build two Bulbs, `setReveal(1)` on one, and the other's
emissive stays 0. Dispose one, and the shared geometry is still not disposed.

**E-06 (major). The rim width is one global uniform for every view.**
Evidence: `const hullWidth = { value: 0.1 }`, shared by all hull materials (`buildOptionFighter.js:42-48`), "set per
view so the rim stays about 2 px wide". The match draws at about 40 px, the Locker rig is 170 px
(`LockerScene.js:11`), and cards render at another size.
Why: whichever view sets it last wins. The match rim (team read, rubric C5) can come out wrong after a card snapshot or
a menu frame, and nothing checks it.
Fix: `HeroLayer` and the world each set `hullWidth` right before each `renderer.render()`, from their own px per
unit. Or give each rig its own uniform. A T-205 check reads the rim width in px in the match after visiting the
Locker.

**E-07 (blocker). The headless checks cannot run, and the "same states" checks are not deterministic.**
Evidence: `createTowerWorld` makes a canvas and a `WebGLRenderer` (`towerWorld.js:46-47`). Vitest runs in Node with
no DOM (`vite.config.js:12-15`, no jsdom). The bot uses `Math.random` (`towerWorld.js:402-407`, `452`, `469`). These
checks still need a headless world: T-69 (reach test, a 5-match headless bot run per map, 60 vs 120 Hz tick states)
and T-201 (a lantern match and an old match give the same gameplay states).
Why: an agent either cannot meet the check or writes a new headless harness or test helper. The no-new-test-files
rule (DDC D-13) forbids that helper, and a weak workaround would be accepted as "done".
Fix: T-69 tests `stepMove` (pure, in `movement.js`) against the map surfaces from `towerMaps.js`. It needs no world.
Add `options.random` (the seeded `seededRandom` already in `progress.js:84`) and `options.makeRenderer` to
`createTowerWorld`, so a test can pass a stub renderer and a seed. The bot run goes to the browser behind a dev query,
with a log file in the evidence folder. Write the exact mechanism into each check.

**E-08 (major). The map check is not well defined, and the new fall gravity breaks the 6 u gaps.**
Evidence: same-level gaps per map are 4, 5, 6, 8, 10 and 16 u. The 6 u gaps: tower y 13.5 and 22.5, warehouse y 13.5,
spire y 27. A full jump with fall gravity 42 is 46 ticks, so 46 x 7 / 60 = 5.37 u of air run. The edge help is 0.3 u
each side (`towerWorld.js:139-140`), so a player crosses up to 5.97 u; today the limit is 6.43 u. The bot jumps at
`x1 - 0.2` (`towerWorld.js:502-504`): it crosses up to 5.47 u now and 5.93 u today. `tests/towerMaps.test.js:7` hard
codes `JUMP_GAP = 5.5` "speed 12.5 up, gravity 30".
Why: "every hole in every map can still be crossed" (DDC 5) is false for the 8, 10 and 16 u drop holes even today.
The 6 u gaps become crossable only with coyote time and exact timing. The test constant hides the change.
Fix: change the check to "the set of gaps a run jump crosses today is the same with the new numbers". List those gaps
in the test, derived from `movement.js` constants (not a hard coded 5.5). Decide the 6 u gaps in DDC 5: keep them
reachable (for example edge help 0.35 u) or name them as drop-only. Also move the bot's jump point to the edge.

**E-09 (major). The work to draw between ticks is larger than T-202 says.**
Evidence: drawn positions are written inside the simulation step. Rig root at `towerWorld.js:609` and `:352`, bullet
meshes at `:631`, `selfLight` at `:729`, the camera at `:731-733`, replay positions at `:772` and `:807`. Pool lights
follow meshes (`:285`). The HUD ripples and the mini map use `world.toScreen()` with `cam` (`TowerScene.js:530`
area).
Why: if only the fighters interpolate, the camera, bullets, lights and HUD marks still move once per tick. The 120 Hz
judder stays, and HUD marks slide against the world.
Fix: T-202 lists every write above. The world keeps `prev` and `cur` for fighters, bullets and the camera, and
`render(alpha)` writes all drawn positions. `toScreen` uses the drawn camera. The replay interpolates between recorded
frames. Check: one frame log with the camera x, a bullet x and a fighter x at a 120 Hz schedule.

**E-10 (major). Nobody owns the `ev` bits, and their timing is not written down.**
Evidence: in `step()` (`towerWorld.js:652-662`), both `updateFighter` calls run first. Bullets run after them, and
`hit()` is called from `stepBullet` (`:640`). `respawn` runs from `resetRound`, outside a normal step (`:836-848`). The
world never knows about a match win.
Why: if `ev` is cleared at the top of `updateFighter`, a hit set during the bullet loop is either lost or one tick
late. The shot and the hit flare then fall out of the light order of P4, and the replay rows miss bits.
Fix: one rule in DDC 8.1. `f.ev` is cleared at the top of `step()` and set by any code during the step.
`motion.step` and `recorder.push` both run at the end of `step()`. Respawn sets bit 64 and the next step consumes it.
The scene tells the world about a win with `world.setWinner(team)`. T-201 test: a bullet hit in tick N gives `ev & 2`
in the replay row of tick N.

**E-11 (major). The win moment has no time slot in the match.**
Evidence: `KO_SECONDS = 1.7` (`towerWorld.js:28`), then `round_end`. The replay cuts 1.1 s from its end
(`TowerScene.js:272`). After the last round, `finish()` goes straight to `game_over`. DDC 4.2 lets a win last 2.4 s.
Why: the winner's joke can only play during the loser's 1.7 s knockout, and part of that is cut from the replay. A
2.4 s win is cut off, and different creatures lose different amounts.
Fix: name the slot. In the match, the win plays on the winner during the knockout time and is capped at 1.6 s. The
full win plays on the Result screen through the hero layer. Or lengthen `KO_SECONDS`, which changes match timing and
needs its own decision.

**E-12 (major). In the replay, motion gets slowed and uneven time steps.**
Evidence: `replayStep(dt * REPLAY_SPEED)` with `REPLAY_SPEED = 0.7` (`TowerScene.js:17`, `:255`). `applyFrame` runs
only when the frame index changes (`towerWorld.js:798-803`) and passes the slowed `dt`.
Why: the springs of DDC 4.1 (k and c per personality) give different peaks when they step with 0.7 x dt, or with dt
on some frames and nothing on others. The replay then shows a recoil or squash the match never had, which breaks
"the replay plays the moments from the bits".
Fix: in the replay, run `motion.step(state, frame.dt)` once per recorded frame, and run `apply(rig, alpha)` with alpha
as the position between the two frames. Reset motion at `startReplay`. Keep the old row shape (with `tilt`) for legacy
rigs until T-211.

**E-13 (major). The match already allocates every tick, and `rigStateOf` adds more.**
Evidence: `recorder.push` builds new arrays for every fighter and bullet on every tick (`towerWorld.js:734-738`).
`botInput` makes a new input object every tick (`:410`). Every bullet is a new `Mesh` (`:280-286`). That contradicts
`docs/ARCHITECTURE.md:136-141` ("Pre-allocate pool ... Zero GC pressure"). DDC 8.1 item 2 describes `rigStateOf(f)`
as "a pure snapshot per tick" that returns a new object.
Why: P10 and C9 ("no allocation per tick") cannot be proved for the match, and a heap check would fail on code that
existed before Phase C.
Fix: `rigStateOf(f, out)` writes into a reused object and returns `out`. T-201 changes the recorder to a preallocated
ring buffer (a `Float32Array` per row with `ev`), since it edits the row anyway. Scope C9 to rig and motion, checked
by a test that `step` and `rigStateOf` return the same object each call. Log the old match allocations as a known
issue in `project overview/BUGS.md`, not as a Phase C pass.

**E-14 (major). "Migrate once, never again" is not safe against a rollback.**
Evidence: storage key `progress_v1` (`progress.js:8`). `normalizeProgress` spreads the raw save (`:151-152`), so
`version` comes from the save. `applyUnlocks` adds road keys again from `ROAD` (`:195-205`). DDC 8.4 says "a v2 save is
never migrated again".
Why: the owner compares builds on one phone. An older APK loads the v2 save, and on its next match it adds
`hero:ninja` and `hero:vector` again and sets `equipped.hero` back to an old id. The v2 build then never maps those
ids because the version is 2. Nothing is lost, but the Locker shows stale ids, and `equipped.hero` can point to a
creature the roster lacks.
Fix: make the id map idempotent and run it on every load (old id in, new id out, a no-op for new ids). Keep the same
storage key. Write `progress_v1_backup` once, before the first v2 write. Change `FREE` (`:16`), `ROAD` (`:26`, `:33`)
and `DAILY_HEROES` (`:65`) in the same WP. Test: v1 to v2, then old ids written in again, then load gives clean v2
ids.

**E-15 (major). The card back-fill needs history that a v1 save does not keep.**
Evidence: DDC 7.8 and T-208 promise that a v1 save gets "every card its history already meets (wins, rank, road
steps, secrets, dailies)". `createProgress` (`progress.js:116-143`) stores only the current `botRank` (`:130`), only
today's daily (`:137`), and no count of Daily Duels played, flawless wins or daily goals done.
Why: "each bot rank reached", "1, 7, 30 Daily Duels played", "first flawless win" and "10 and 50 daily goals done"
cannot be back-filled. An agent will guess (for example, take `days.length` as dailies) and give out cards the player
did not earn.
Fix: back-fill only from `wins`, `stars` and road steps, `eggs`, and ranks up to the current `botRank`. Say in DDC 7.8
that the other counters start at 0 in v2. T-204 adds the new counters (`dailyPlays`, `bestRank`, `flawless`,
`goalsDone`) so that they count from v2 onward. The T-208 test lists exactly which cards a full v1 save gets.

**E-16 (major). Three earn ways have no code before T-208, and T-206 comes first.**
Evidence: T-204 makes `ROSTER` with `earn` but only maps the road. Kindling by `wins`, `daily` and `secret` comes only
with T-208 ("earning a creature card kindles the creature"). T-206 depends only on T-205 and adds Coop (wins),
Crinkle (daily), Tuft and Facet (secret).
Why: after T-206 four creatures cannot be earned, and its "roster cases pass" check does not see that. Kindling is
also split across two WPs that both edit `progress.js`.
Fix: one pure `kindled(state)` in a single place, which the creature card reads too. Either T-204 writes it, or T-206
depends on T-208. T-206 check: a test save that meets each new rule kindles exactly that creature.

**E-17 (major). Several WPs need files they do not own.**
Evidence:
- T-203 (voices, tells): the footstep mark shape is drawn in `TowerScene.js:530`. Sounds go through
  `TowerScene.onWorldEvent` (`:180-213`) and `src/audio/AudioManager.js:87`, which ignores the payload. T-203 owns
  only `synthAudio.js`.
- T-201: its "dev query that forces two starters" needs `TowerScene.js:119`, where the world is created.
- T-209: the snapshot needs `versusHeroLayer.js` (E-03).
- T-211: taking the old rig out of the build needs `versusHeroLayer.js:3` (it imports `buildCharacter`, `AliveLayer`,
  `TellSystem`), `towerWorld.js:2-3`, `LockerScene.js:2` (`wearableLayers`) and `playerRoster.js`.

Why: the agent either stops (blocked) or edits outside its WP. In both cases parallel waves can collide.
Fix: add these files to `owns`, each with "(shared file, small edit)". Check again that waves 3 and 5 stay disjoint
after the change. T-201 and T-203 cannot both own `TowerScene.js`, so give the TowerScene part to one of them.

**E-18 (major). The plan has text errors that break the proof.**
Evidence: the T-209 check saves to `harness/evidence/T-208/` (`TASKS.md:610`). T-210 saves to `T-209/` (`:619`). T-211
owns and saves to `T-210/` (`:624`, `:628`). A-63 (`harness/PRD.md:204`) tests silhouettes at 48 px, but DDC P5, P7
and C3 use 40 px.
Why: the harness rule is that each task's proof sits in its own folder. With these paths, T-209 would overwrite T-208's
evidence and a verifier would read the wrong folder. Two sizes mean two different pass lines.
Fix: point each WP at its own folder. Pick one size (40 px, as in the DDC) and change A-63 to match.

**E-19 (major). T-201, T-205 and T-69 are too big for one agent.**
Evidence: T-201 covers rig build, the drive, emissive lift, rim and band, replay rows, events, the legacy switch, three
test kinds and a browser contrast readout, all in the hottest file. T-205 covers the layer, the Locker, cosmetics,
uiKit, itemNames, a heap check and a match started from the menu. T-69 covers movement, three buffers, the latch, the
reach test, the bot run and 60/120 Hz.
Why: at the 3-try limit, a failure in one part blocks the whole WP and its evidence. Reviews of a large diff on
`towerWorld.js` miss regressions.
Fix: split T-201 into "extract `src/tower/fighterView.js`, no change in behaviour" and "lantern drive and replay".
Split T-205 into "hero layer: defs, height, dispose, lights, snapshot" and "Locker: roster tabs, caps, tints". Split
T-69 into "movement numbers" and "latch and buffers".

**E-20 (major). `towerWorld.js` is shared with other threads for weeks.**
Evidence: T-67, T-69, T-201, T-202 and T-211 all edit `src/tower/towerWorld.js` (924 lines). The maps swarm edits it
too (map hooks `ctx`, `towerWorld.js:380-396`). The chain is in series inside this thread, but nothing keeps it in
step with `main_2`.
Why: five "small edits" spread over weeks will conflict with other threads. Merge fixes in the hottest file are where
replay and visibility rules quietly break (the T-201 risk line).
Fix: make the first towerWorld WP a move with no change in behaviour. Fighter build, drive, render and dispose go to
`src/tower/fighterView.js`, and physics goes to `movement.js`. Later WPs then own those new files and touch
`towerWorld.js` only for one-line calls. Add "rebase on `main_2` before you start" to each towerWorld WP, and list the
changed line ranges in the evidence.

**E-21 (major). reduceFlashing does not cover the flare on every shot.**
Evidence: DDC 4.3 says the face light goes to 1.7 x "in the shot tick", and the body emissive lift follows the same
curve. The 4.4 table covers the hit flash, flicker, blink and win bursts, but not this step.
Why: in a dark scene, a jump from hidden to 1.7 x within one tick is a bright flash. It comes on every shot by either
fighter, so it is the most frequent flash in the game.
Fix: add a 4.4 row. With the setting on, the flare ramps up over 6 ticks and peaks at 1.3 x. The body lift follows
it, and the light order still holds. T-200 test: with `reduce: true`, the face intensity changes by at most a fixed
step per tick.

**E-22 (minor). The Locker grid holds at most 12 items.**
Evidence: `buildLockerLayout` uses 4 columns and 72 px rows from y 84 (`LockerScene.js:22-33`). The DONE button is at
y 331, so only 3 rows (12 items) fit. DDC 7.1 plans 30 or more creatures.
Why: at creature 13 the grid overlaps DONE, and the T-205 layout test passes because it covers only 8 entries.
Fix: T-205 adds paging (or a scroll row) and a layout test with 30 fake roster entries at 891x411 and 844x390.

**E-23 (minor). The 60/120 Hz test proves little, and the menu runs on frame time.**
Evidence: input is sampled once per tick in `readInput` (`TowerScene.js:347-363`). `Game.loop` uses a fixed step
(`src/core/Game.js:206-220`). The menu passes wall-clock `nowMs` (`uiKit.js:226`), so the layer steps motion per
frame.
Why: a fixed step with the same input per tick is always equal at 60 and 120 Hz, so the test passes trivially. The
real risks are taps lost between ticks, and menu springs that ring differently at 120 Hz.
Fix: the T-69 test sends pointer down and up between frames at both schedules, through the latch. Clear the latch in
`resetInput` (`:341`) and on every phase change, so a tap during the replay does not jump at the round start.
`HeroLayer` steps lantern motion with its own fixed 60 Hz accumulator.

**E-24 (minor). The dispose and heap checks cannot be measured as written.**
Evidence: T-68 says "count before and after", but in Node there is no `renderer.info`. T-205 and C9 use "a heap reading
within 5 %". `removeActor` disposes nothing today (`versusHeroLayer.js:182-185`).
Why: the JS heap is noisy and does not show GPU buffers. A leak of geometries can pass a 5 % heap check.
Fix: in T-68, attach a `dispose` listener to every geometry and material the rig owns, call `dispose()`, and assert
that all of them fired and that no shared resource fired. In the browser, after 20 swaps,
`renderer.info.memory.geometries` and `.textures` are back to the baseline.

**E-25 (minor). The T-67 test passes trivially, and old heroes look wrong until T-211.**
Evidence: after T-67, `muzzleOf(f)` reads only `f.x`, `f.y` and `f.facing`, so "for every hero ... standing, mid-jump,
landing" passes trivially. Today the bullet starts at the animated front hand (`towerWorld.js:305`,
`aliveLayer.js:217-219`). The bot's PLUMB code keeps its facing so the muzzle stays on the column (`towerWorld.js:431`,
`:449`).
Why: the test does not reach the real risk, which is the PLUMB bolt start and the bot lining up its column. Old heroes
will shoot from a point away from the hand they draw for every WP until T-211, and the T-67 screenshots will show it.
Fix: test the start point that `ARMS.plumb.fire` receives, and the bot's `colDx` with the new constant, through the
seeded world of E-07. In the legacy path, snap the old front hand to the muzzle in the shot tick, or accept the gap and
write it in `project overview/BUGS.md`.
