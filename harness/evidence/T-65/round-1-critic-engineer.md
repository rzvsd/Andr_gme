# T-65 critic round 1: platform engineer

Draft: `harness/design/character-directions.md` (v1, 2026-12-11).
Lens: the engineer who must build it on three.js 0.186, Android WebView (Capacitor 7), fixed 60-tick sim,
120 Hz and mid-range phones. Line numbers are from this worktree at commit b9baece.
I did not run the game. Draw call numbers are counted from code, not read from `renderer.info`.

Short words used below: `world` = `src/tower/towerWorld.js`, `alive` = `src/hero/aliveLayer.js`,
`build` = `src/hero/buildCharacter.js`, `layer` = `src/scenes/versus/versusHeroLayer.js`.

## Points

**E-01. The bullet start point is not equal today. It comes from a physics hand.**
- Severity: blocker.
- Where: draft §1 rule 7 ("bullet start point ... the same for all"); `world:253-254` and `world:272`;
  `alive:217-220`.
- Problem: `fire()` calls `alive.muzzleWorld()`. That reads the last Verlet bead of the front arm. Its place
  depends on `shoulderHeight`, `arm.segments`, `arm.segmentLength` and `bodyRadius` (all per fighter), and on
  the last frames of motion (the hand lags while running). So the bullet height changes per fighter and per
  moment. The muzzle flash light (`world:280`) uses the same point, so the reveal position is unequal too.
- Change: put two shared constants in `world`, for example `MUZZLE_X = 0.75` and `MUZZLE_Y = 1.15`. In
  `fire()`, use `tmp.set(f.x + f.facing * MUZZLE_X, f.y + MUZZLE_Y, 0)` for the bullet and the flash. Make
  `muzzleWorld` drawing only, or delete it. Add a draft rule: "every fighter's face light (the shoot tell) sits
  within 0.15 u of the shared muzzle height". Today the face height differs by body class (a wedge has its face
  high, a bean low). The drawing follows the simulation, never the other way.

**E-02. The draft does not say if fighters have arms or hold a gun. The rig and the pickups need a hand.**
- Severity: blocker.
- Where: draft §1 rule 10 and §3 (no arms in any table); `world:205-218` (`equip` puts the weapon model in
  `rig.blaster`); `alive:148-213` (two arm chains, blaster in the front hand); rig contract in
  `audit-characters.md` §2.3 (`shoulderLocal[2]`, `arms`, `armsOutline`, `blaster`).
- Problem: a candle, a bulb, a mask, an owl and a jack-in-the-box have no hands. The match shows five pickup
  weapon models in the hand (shotgun, flare, trap, quiet, wide). `alive` breaks if `shoulderLocal` is empty.
- Change: add shared rule 13, "weapon anchor". Pick one model for all directions: (a) one or two small floating
  hands (2 beads each, in the present instanced mesh, 0 new draw calls), or (b) no hands; the weapon floats in
  front of the face at the muzzle point from E-01. Make `arms` optional in the rig contract
  (`shape.arm.segments = 0` must work), and give the def a `weaponAnchor` that `equip()` uses.

**E-03. Rule 3 (signature part 25 % outside the outline) and rule 7 (drawn body 0.75 to 1.25 of height) clash.**
- Severity: major.
- Where: draft §1 rules 3 and 7; hit box `world:18`, `world:548`.
- Problem: if a signature goes up (Wick flame, Lug handle, Owl tufts, Squeak ears, Moth antennae, Boxer
  antenna, Jack spring), the fighter is already 1.25 tall at rest. Jump stretch 1.10 to 1.20 then pushes it to
  1.4 to 1.5. A player who shoots the flame expects a hit; the hit box is 1.9 u and gives a miss.
- Change: define two zones. "Body" = the part that must match the hit box (0.75 to 1.25, centre within 3 px).
  "Soft parts" = signature and trailing part, which never count for hits and must be thin (under 0.25 u wide)
  or point back or sideways. Say in the rule which zone each signature in §3 is in. The options page measures
  only the body zone against the hit box.

**E-04. Today's rigs are about 1.5 u tall, not 1.9 u. Nothing scales them to the hit box.**
- Severity: major.
- Where: draft §1 rule 1; `layer:15` (`HERO_RIG_HEIGHT_UNITS = 1.5`); `build:120-187` (height comes from
  capsule and hat sizes); `world:189-191` (rig used at its built size); `alive:102` (`root.scale` is used for
  squash, lean flip and facing).
- Problem: rule 1 says 1.9 u = 40 px. The present Pudd draws about 31 px. A new def has no field that says its
  height, so each designer guesses.
- Change: add `def.heightUnits` (1.9 for the body zone). In `build`, put all meshes in an inner `model` group
  and scale that group so the body zone bounding box is exactly `heightUnits`. Keep `root.scale` for squash and
  facing only. The options page reads the box and fails a fighter that is off by more than 3 px.

**E-05. Only one body class fits the present builder. The others need new body primitives.**
- Severity: major.
- Where: draft §3 body classes (tall wedge, round ball, wide block, small bean); `build:122-150` (capsule + two
  leg capsules + optional sphere head); `audit-characters.md` §2.5.
- Problem: the bean is a capsule (data only). The ball is a capsule with length 0 (data only, but no waist).
  The wedge and the block need new code. Ears, fins, screw base, mask, tufts are not possible today.
- Change: extend `build` once, with data, not per fighter: (1) `shape.body.profile` = list of [radius, y]
  points for a `LatheGeometry` (covers wedge, ball, bean, candle, bulb, rocket, drum); (2) `shape.body.box` =
  rounded box (`RoundedBoxGeometry` from `three/addons`) for the block (Lug, Zig, Owl, Boxer); (3)
  `shape.statics[]` = small parts (sphere, cone, box, flat shape) merged into the body geometry with vertex
  colours (0 draw calls: ears, fins, screw base, tufts, key base); (4) `shape.movers[]` = parts with their own
  pivot (1 call, 2 with outline: mask, handle, door, drumsticks, wings, key). Every mover must be listed in
  `rig.parts.all` or it stays visible in the dark.

**E-06. The trailing part needs a shared chain helper. The draft gives the wrong kind of numbers for it.**
- Severity: major.
- Where: draft §1 rule 5, §2 row "Trailing part spring" (140 / 14, 50 / 6 ...); `alive:11-20`, `alive:148-207`
  (Verlet chains, damping 0.9 per call at `alive:164`); `alive:113-117` (hat spring is k / c).
- Problem: k / c pairs are the hat spring model (one angle). A bead chain is Verlet: it takes gravity,
  damping and segment length. The numbers in §2 cannot drive a chain. Also the chain damping is per call, not
  per second, so it is stiffer on 120 Hz in the menus (`layer:203` uses the display dt).
- Change: (1) write `src/hero/chain.js`: anchor name, point count, segment length, gravity, damping per
  second, stiffness to rest pose, fixed sub-step of 1/120 s, max 4 sub-steps per frame, preallocated points.
  The arms use it too. (2) In §2, replace the k / c row with chain numbers from `movement-feel.md` §3.4
  "Arms (rope)" row (gravity, damping), and a stiffness to the rest shape. (3) Draw beads in one shared
  `InstancedMesh` per rig (0 new calls); use `setColorAt` for per-bead colour.

**E-07. Some motion numbers cannot be built as written, and one breaks the draft's own lean limit.**
- Severity: major.
- Where: draft §2 rows "Landing squash", "Jump stretch", "Hit lean"; §1 rule 7 ("lean 12 degrees at most");
  `alive:51-59`, `alive:71-80`, `alive:93-97`.
- Problem: (a) `alive` gives an impulse on landing (`stretchVel -= (1 - squash) * 18 * force`), not a target.
  With k / c fixed, the lowest squash is a result, not an input. "Holds 2 ticks", "0.80 then 1.12 then 0.95"
  and "holds 1.12 at apex" are keyed curves, not springs. (b) Hit lean 0.25 to 0.6 rad is 14 to 34 degrees.
  Rule 7 says 12 degrees at most. `alive:74` already uses 0.5 rad.
- Change: (a) For each personality give either spring numbers or a short keyed curve per moment (value per
  tick, whole ticks only), not both. A curve is easier to test and is the same on 60 and 120 Hz. (b) Say
  that the 12 degree limit is for run lean only and that the hit lean may reach 0.6 rad for at most 8 ticks,
  or cut the hit lean to 0.2 rad. One rule, one number.

**E-08. The match drives only five rig calls. The eight moments need a rig driver with new hooks.**
- Severity: major.
- Where: draft §1 rule 9 and the "Win / knockout" column; `world:432-441` (KO: tilt the root, face "ko");
  `world:305-315` (respawn); `audit-characters.md` §7.1 items 1-15.
- Problem: there is no `onKo`, `onWin`, `onRespawn`, climb, locker or step phase. KO is done by `world` itself
  with a fixed tilt of 1.45 rad around the feet. A wide block or ball turned around its feet sinks into the
  floor by about half its width (audit 7.1 item 10). Each fighter in §3 has its own KO (mask slips off, door
  swings, spring pops, flame goes out, rolls away). Win is never called in the match.
- Change: (1) one function `rigStateOf(f)` in `world` that builds `{vx, vy, onGround, facing, climbing,
  hiding, ko, won, stepPhase, weapon}` for both live play and replay. (2) `alive.onKo(dir)`, `alive.onWin()`,
  `alive.onRespawn()`. (3) KO and win as data: `def.moments.ko = [{part, action: "detach" | "limp" | "spin" |
  "hide", ...}]`, run by one small player in `alive`. (4) KO rests on the floor: rotate around the body centre
  and set the lift from the body box (`koLift = halfWidth`). (5) Say in the draft when win plays: before the
  replay, after it, or on the result screen. Today the replay starts right after the KO (`TowerScene.js:193-196`).

**E-09. The replay drops all impulses. The new moments will not show in it.**
- Severity: major.
- Where: `world:631-635` (recorder stores position, velocity, KO flag, tilt, locker); `world:663-676`;
  `world:691-699`.
- Problem: no jump, land, shoot or hit is recorded. `applyFrame` calls `alive.update` only when the frame
  index changes, with the slowed dt, so springs move in uneven steps (the 1-2-1-2 pattern). The KO replay is
  the best place to show a fighter's personality, and it shows none.
- Change: store an event bit field per frame (shot, hit, jump, land, ko, win) and the step phase. In
  `replayStep`, fire the `alive` events when a frame with a bit is passed, and call `alive.update(dt)` on every
  replay step. Store numbers in a preallocated typed ring buffer, not new arrays per step (also fixes a
  per-tick allocation).

**E-10. On a 120 Hz phone the fighters move at 60 Hz. The render ignores the interpolation alpha.**
- Severity: major.
- Where: `src/core/Game.js:220-222` (alpha is made); `TowerScene.js:387-391` (`render(ctx)` ignores it);
  `world:523-524` (rig moves inside the tick); `webview-character-playbook.md` §5.2.
- Problem: every second frame repeats the last tick. Also on frames with no tick the scene still renders the
  WebGL scene and copies it with `drawImage`: work for no new pixels.
- Change: keep all springs and chains in the tick (fixed dt, same feel on all phones, as
  `movement-feel.md` §3.5 says). Store previous root position, root scale, root rotation and chain points per
  fighter at the start of each tick. Pass alpha to `world.render(alpha)` and lerp only those values before
  `renderer.render`. Until then, skip `world.render()` and the copy when no tick ran since the last frame.

**E-11. Dispose and sharing: the menu layer leaks, and shared materials will break dim and flash.**
- Severity: major.
- Where: draft §1 rule 12 ("shared materials"); `layer:182-185` (`removeActor` disposes nothing);
  `layer:302-363` (dim, flash, silhouette change `node.material` per actor); `build:15-19`, `build:115`
  (new gradient texture and toon material per build); `build:42-52` (new outline material per hull);
  `world:760-767` (dispose walks the scene); `world:267-273`, `world:233-240` (new geometry and material per
  bullet and per flash, never disposed after `scene.remove`).
- Problem: (a) every Locker preview builds a new rig and leaks about 8 geometries, 9 materials, 1 texture.
  (b) If two fighters share a material, dimming the loser on the result screen also dims the winner, and a hit
  flash lights both. (c) A shared cache disposed by `world.dispose()` is re-uploaded later (a hitch). (d) The
  draft adds sparks, dust puffs and exhaust puffs; built like today's bullets they leak and churn the GC.
- Change: (1) a geometry and material cache in `src/hero/` keyed by shape and colour, with
  `userData.shared = true`; `world.dispose()` and `layer.removeActor()` skip shared items and dispose the rest.
  (2) Per-actor effects (dim, flash, team rim) on a per-actor material clone made once at build, or through
  instance colour, never on a shared material. (3) In `layer`, keep and hide rigs; never rebuild on respawn.
  (4) All particles (dust, sparks, puffs) in one pooled `InstancedMesh` per world, capped at 64 per fighter.
  (5) Pool bullet meshes (one geometry, one material per team).

**E-12. "No extra real lights per fighter" is broken by the present code. The lantern idea must not add more.**
- Severity: major.
- Where: draft §1 rules 4, 6, 12 and Direction 1; `layer:164-165` (a `PointLight` and a `SpotLight` per actor);
  `world:233-240` (a new `PointLight` per shot and per hit); `world:274` (a light per flare).
- Problem: three.js compiles the light count into every lit shader. Adding or removing a light can build a new
  program: a first-use hitch on a phone. A light at intensity 0 still costs every lit fragment. A lantern that
  "shines" with a real light makes this worse.
- Change: add to rule 12: "the face light, flame, filament and team rim are emissive or additive meshes,
  never `THREE.Light`". Team rim: colour the outline hull per team (free; `webview-character-playbook.md` §4).
  Keep a fixed pool of flash lights in `world` (for example 2, always in the scene, intensity 0 when idle) so
  the light count never changes. Remove the per-actor rim light from `layer`; keep one spot for the menu.

**E-13. Rule 6 (contrast 7:1) does not hold in a dark reveal. The body is lit by a 0.03 hemisphere light.**
- Severity: major.
- Where: draft §1 rule 6, §4 LIGHTS toggle; `world:39-50` (dark: hemi 0.03, sun 0); `world:619-624`
  (reveal only sets `visible`); `audit-characters.md` §9 item 12.
- Problem: in the dark a revealed toon body draws near black. Only basic materials (eyes, bullets) stay
  bright. So the "light colour on black" rule is measured on a colour that the player never sees in a reveal.
- Change: during a reveal, set a per-actor emissive floor on the body (for example emissive = body colour x
  0.35, on the per-actor material from E-11). The options page measures contrast from rendered pixels in the
  dark-reveal state, not from the hex code.

**E-14. The roster change needs a versioned save migration, for heroes and for cosmetics.**
- Severity: major.
- Where: draft §5 row "Old fighters"; `src/config/progress.js:16` (`FREE.hero`), `:22-40` (`ROAD` hero and hat
  steps), `:64` (`DAILY_HEROES`), `:124`, `:135` (`version: 1`, `equipped.hero`), `:143-157`
  (`normalizeProgress` does not check ids); `LockerScene.js:14` (`HEROES`); `layer:27` (unknown id falls back
  to Pudd); `src/theme/playerRoster.js`; tests in `audit-characters.md` §11.
- Problem: the roster is named in at least six places. An old save keeps `equipped.hero: "ninja"` and
  `unlocked: ["hero:ninja", "hat:tophat"]`. If the new direction has no hats (Masks, Wind-ups, Lantern), the
  earned hats become worth nothing. `dailyFor` picks from `DAILY_HEROES` with a seed: if the list changes,
  the same date gives a different bot on old and new builds, and the test of a fixed daily changes.
- Change: (1) one source of ids: `ROSTER` in `characterDef.js`; Locker, progress and `playerRoster.js` import
  it. (2) `version: 2` with `migrateProgress(raw)`: a fixed map old hero id -> new hero id, old road step ->
  new road step of the same star count, `equipped` remapped, unknown ids -> the first free hero. (3)
  `DAILY_HEROES` by date: the old list before a cut-over date key, the new list on and after it. (4) Write the
  map in the draft §5 so the owner sees what each player gets.

**E-15. The cosmetic slot per direction does not fit the hat system, except for Critters, and even there it needs anchors.**
- Severity: major.
- Where: draft §3 (each "Cosmetic slot"), §5 row "Hats"; `src/hero/cosmetics.js:5-42` (hats are crown +
  brim cylinders), `:61-77` (`composeDef` swaps `shape.hat`; sets `bullet.color` to the palette body);
  `build:155-187` (hat sits at `bodyTopY - 0.1`, radius up to 0.56 u); `LockerScene.js:12-19` (tabs fixed to
  hero, hat, palette).
- Problem: (a) Lantern "a cap": Wick's top is the flame and Lug's top is the handle, both signatures. A cap
  covers them (rule 3). (b) Critters: a 0.56 u brim covers Squeak's ears and Moth's antennae. (c) Masks
  (mask paper and edge) and Wind-ups (paint and sticker) are not hats; a sticker is a decal, which the builder
  cannot do. (d) The Locker and the save know only `hat` and `palette`.
- Change: (1) each def gets `anchors.head = {y, maxRadius}` and `anchors.back`; hats scale to `maxRadius`.
  (2) A generic slot: `def.cosmeticSlot = "hat" | "mask" | "tint" | "paint"` and items per slot in
  `cosmetics.js`; Locker tabs come from the slot. (3) Sticker = one cell in a small shared atlas
  (`CanvasTexture`, built in code, no asset file) on a plane: 1 draw call. (4) Lantern: drop the cap or allow it
  only on Bulb and Fizz. (5) Delete the `bullet.color` line in `composeDef`; rule 6 says team colour.

**E-16. The options page (§4) needs exact rules to be a real test, not a show.**
- Severity: major.
- Where: draft §4.
- Problem: `renderer.info.render` gives totals for the whole frame, not per fighter. IoU depends on pose,
  pixel size and alignment. `alive` uses `Math.random` for blinks (`alive:47`), so two runs differ.
- Change: write these into §4: (1) per-fighter cost = render that fighter alone (others hidden) once to an
  offscreen target with `info.autoReset`, read `calls` and `triangles`; also show `info.programs.length` and
  `info.memory` for the whole page. (2) IoU = render each fighter in the rest pose (t = 0, breathing off,
  stretch 1, facing right) black on white to a 64 x 64 target at exactly 40 px body height, feet centre at the
  same pixel, `readPixels`, IoU of the masks; width-to-height from the mask box. Body zone and soft parts both
  shown (E-03). (3) A seeded random for blinks and a fixed-step clock with a 60 / 120 toggle. (4) Each tab
  switch disposes the rigs; `info.memory.geometries` must return to the same number (leak check). (5) Put all
  numbers on `window.__charOptions` as JSON so a verifier can read them. (6) Keep the page at the repo root
  like `hero-lab.html`: `vite.config.js` has no extra `input`, so it stays out of the build by default.

**E-17. The options page must use the match renderer, or the owner judges a different picture.**
- Severity: major.
- Where: draft §4 ("on the real three.js stack"); `world:15-16`, `world:32`, `world:39-50` vs `layer:99`,
  `layer:107-110`, `layer:164-165`.
- Problem: there are two render paths. The match uses `world` (21 px per unit, its own renderer, dark hemi
  0.03 plus a self light, no per-actor lights). Home and Locker use `layer` (1.5 u rig height, rim and spot
  lights per actor, display-rate dt). A fighter tuned in `layer` looks different in the match.
- Change: build the page on `buildCharacter` + `AliveLayer` + the same lights and unit as `world`. Best: a
  small exported `createStage()` from `world` (or a copy of its light setup kept in one shared module) so
  both use the same numbers. Show the Locker look as a second view, labelled.

**E-18. Budget is reachable only with segment cuts; give the builder a draw-call formula.**
- Severity: minor.
- Where: draft §1 rule 12; `audit-characters.md` §8 (Pudd 12 calls, 7,816 triangles; Ninja 16 and 8,808);
  `build:123`, `build:231` (capsule 8 / 24, beads 10 x 10).
- Problem: today's fighters are already over 6,000 triangles. Arm beads are 55 % of Pudd. Outlines double
  every outlined part.
- Change: add to rule 12: match rig uses capsule or lathe 5 / 14, beads 6 x 4, sphere eyes replaced by one
  face plane. Formula for a fighter: body 1 + body outline 1 + face 1 + beads 1 + bead outline 1 + feet 1 +
  each mover 1 (2 with outline) + cosmetic 1 to 2. Target 10 to 14 calls. Also cache eye references at build
  instead of `getObjectByName` per frame (`alive:138-139`) and remove the `new THREE.Color` per dark frame in
  `src/hero/tells.js:76`.

**E-19. File ownership: the character work needs small seams in files that other threads own.**
- Severity: major.
- Where: `AGENTS.md` "Parallel agents"; draft has no file plan.
- Problem: E-01, E-08, E-09, E-10, E-12, E-13 all change `src/tower/towerWorld.js` and `TowerScene.js`. E-14 and
  E-15 change `LockerScene.js`. Home uses `MenuScene.js` and `src/ui/uiKit.js` `renderHeroes`. Those belong to
  the maps and menu threads.
- Change: add a §6 "Files" to the draft. Characters own: `src/hero/*`, `src/scenes/versus/versusHeroLayer.js`,
  `src/config/progress.js` (migration only), `src/theme/playerRoster.js`, `character-options.html`. Ask the
  tower thread for one seam: `world` imports `src/hero/rigDriver.js` and calls `driver.tick(f, rigStateOf(f),
  events)`, `driver.muzzle(f, out)`, `driver.render(alpha)`; it keeps everything else. Ask the menu thread for:
  Locker tabs and item lists read from `cosmetics.js` and `ROSTER` (no hard-coded `HEROES`), and
  `renderHeroes` reusing its entry objects (it allocates per frame today). Ask both to leave `src/hero/*` alone.

## Cost per direction

Draw calls are for one fighter in the match, after E-18 cuts, with weapon option (a) from E-02 (hands in the
bead mesh). Today's Pudd is 12 calls and 7,816 triangles for comparison. All estimates; the options page must
confirm with `renderer.info`.

| Direction | New rig parts (beyond chain helper, lathe or box body, face plane, feet) | Est. draw calls per fighter | Est. triangles | Risk |
|---|---|---|---|---|
| 1 Lantern Folk | flame (emissive or additive mesh with a chain tip), glass body (transparent, sorted, plus inner filament), swinging handle (2-point chain), hinged door (mover), spark particles (pool) | 11 to 15 (Bulb highest: glass + filament + hull) | 3,000 to 4,500 | High. Transparency and overdraw on glass; flame and filament must stay hidden in the dark and must not be real lights; "glass tint" cosmetic needs a transparent material per actor; cap clashes with the flame and handle |
| 2 Paper Masks | mask plane (flat shape with a cut-out, mover that can detach and spin), light plane behind the cut-out (or one face-atlas plane for both), ribbon, ties, tassel, pom-pom on chains | 10 to 12 | 2,500 to 3,500 | Low. Flat shapes are cheap and read well at 40 px; mask paper cosmetic is a colour change; check that a dark mask still passes rule 6 contrast |
| 3 Tower Critters | static ears, tufts, fins merged (0 calls), tail and antennae on chains, moth wings (2 movers), hat anchors per body | 9 to 12 (Moth highest) | 2,500 to 4,000 | Low to medium. Closest to the present rig and hat system; "fuzzy" moth must be a jagged profile, not fur shells; hats need `maxRadius` per head |
| 4 Wind-ups | wind-up key (rotating mover on all four), spring neck (instanced coils, stretch within the body limit), split body for Jack (box + head, 2 meshes + 2 hulls), drumsticks (2 movers), rolling body (pivot at body centre, not the feet), rigid arm pose for Boxer, exhaust puffs (pool), sticker decal (atlas plane) | 12 to 16 (Jack and Drum highest) | 3,500 to 5,000 | Medium to high. Most new rig code; Jack's spring and Rocket's hover fight the hit box limits (E-03); "rolls away" KO needs a second pivot |
