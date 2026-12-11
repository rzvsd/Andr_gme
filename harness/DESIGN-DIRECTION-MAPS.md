# Design direction: three worlds (Phase 8, maps)

Version 1.0 (2026-12-11, after the critic panel; log in section 10). Owner of this file: the maps swarm (T-102).
Inputs: `harness/research/maps-audit-tower.md` (AU), `harness/research/maps-reference-sweep.md` (RS), `DESIGN.md`,
`harness/PRD.md` Phase 8 (checks A-100..A-106). The menu thread owns `harness/DESIGN-DIRECTION.md`; this file covers
only the match maps. Short names: tW `src/tower/towerWorld.js`, tS `src/scenes/TowerScene.js`, tD `towerData.js`,
tM `towerMaps.js`, pg `src/config/progress.js`.

## 1. North star and principles

TOWER, DEPOT and SPIRE are three places a player can tell apart after one look with the lights on, and that play
differently in the dark. The dark stays the hero: the world is black and a shot is the torch. Every new thing makes a
shot worth more: a shot shows more of the world, wakes a lamp, starts a surprise or finds a secret. Players are 10 to
16 years old; the tone is playful and goofy, never scary.

1. **Only shots bring light in a fight.** In `play`, light comes only from a muzzle or hit flash, a bullet, a flare, a
   lamp a shot woke, a surprise a shot started, and the player's own small glow. Nothing else is unlit or emissive,
   except the guide lines of rule 2.
2. **Guide lines are the one exception.** Floor edges, ladders and the outline of a sleeping lamp bulb stay as faint
   lines so the player can move and knows lamps exist. They show structure, never a fighter, a pickup or a secret.
3. **Lit phases show the world.** Round intro, knockout replay and overtime show the whole background. A player learns
   the world there and uses it in the dark.
4. **One of each per map:** one wall colour and background set, one trim scheme, one map weapon, one surprise, two
   secrets.
5. **Fair by mirror.** Every new object that matters in a fight is on the centre line (x = 0) or a mirrored pair.
6. **A surprise changes information, never health.** Light, sound, reveal. It never hits, pushes or knocks out.
7. **Secrets give no power, health or currency.** A secret may make a sound both sides hear (the chair, the honk).
   The bot never triggers one. The reward is the find, its sound, a short line and the tally.
8. **Started by a shot, and said out loud.** Surprises and secrets start from a shot. A surprise always shows a HUD
   line with who started it ("YOU RANG THE BELL", "RIVAL RANG THE BELL").
9. **A fixed light set.** Lights are made once, stay children of `scene`, are never added, removed, re-parented or
   hidden. Every material variant exists before the warm-up compile (section 3).
10. **The background serves the fight.** Lit materials only, low value, low saturation, behind the play layer, never
    blocking a shot or a step.
11. **Our own jokes.** No name, character, logo, tune or quote of another game, film or brand, and no parody of one.
    No text on tiny props. Nothing creepy: no eyes, bats, skulls, cracks or flicker.
12. **The bot plays by the same rules** with the same lamps, weapons and surprises.

## 2. The dark rule, item by item (AU 1.3)

| Item | Phase 8 |
|---|---|
| Ceiling lamps | **Sleep** in play. A lamp wakes when a bullet segment (prevX, prevY)→(x, y) enters the box `|x - lamp.x| ≤ 0.6`, `lamp.y ≤ y ≤ lamp.y + 2.9` (any fighter's bullet, PLUMB included). It burns **4 s** (fade in the last 1 s), then rests 1 s. While burning it shows the bulb and has a pool light if one is free. In lit phases every bulb looks on (no pool light). The test is a pure exported function `lampZoneHit(lamp, x0, y0, x1, y1, floorGap)` in `lamps.js` |
| Rival under a lamp | Revealed within 3 units of a **burning** lamp. `isLitAt` reads lamp state only, never pool ownership. Same for bot sight |
| Being lit | A fighter under a burning lamp shows a small "LIT" pip over its head (own fighter included), so a player knows why the rival found it |
| Sleeping bulb | Unlit outline ring at guide opacity 0.12 (rule 2) |
| Lamp swing | Kept. The pool light follows the bulb by position copy every frame |
| Floor edge strips | Unlit, opacity **0.35**, colour `theme.edge` |
| Ladders | Rails unlit **0.25**, rungs unlit **0.18**, colour `theme.edge` |
| Locker vents, crate top edges | Lit toon in `theme.edge` (black in the dark) |
| Pickup pads | Lit toon (seen in shot light). Pickups are learned in lit phases; the HUD name near the player stays |
| SNARE dot | Lit toon |
| Ambient `hemi` in play | **0** |
| Fighters | Unchanged (characters thread owns `src/hero/`) |
| HUD (mini map, ripples, names, clock) | Unchanged; sound is not light |

**A-101 measure:** dev page, `__game.currentScene.world.render` wrapped to copy the WebGL canvas into a 2D scratch canvas
in the same task. Guide-line meshes hidden for the measure (they are judged by rule 2 and screenshots), bot frozen, no
shot, flare, lamp or surprise light for 1.5 s. At 844x390 dpr 1, outside a circle of 6 world units around the player,
at most **0.5 %** of pixels have any channel above 40. Run on today's build first to prove the check fails there
(lamps), then on the new build. Scripts in `harness/evidence/T-108/`.

## 3. Light budget and materials

- Fixed set: `hemi`, `sun`, `selfLight`, and a **pool of 4** point lights (`lightPool.js`). Lamps own no light.
  Point lights in the scene: 5 (today 10 to 15).
- `pool.claim({ x, y, z, color, intensity, range, decay, life, fade, priority, follow })` returns a handle
  `{ move(x, y), release() }`. Priorities: burning flare 4 > lamp 3 > surprise 2 > flash 1. A claim may take a free
  light, or steal from a lower priority, or from the same priority with the least time left. A flash only steals from
  flashes. A lamp with no light still burns (bulb and reveal).
- Pool lights are direct children of `scene`, never hidden; a free light has intensity 0.
- Unlit sparks and bullets share one geometry and one material per kind and colour (cached), made at build.
- Every material variant used in play (toon, Lambert, unlit; transparent or not) is created at world build. Secret and
  surprise meshes are built hidden at world build. Fades change colour, opacity of an already transparent material,
  or intensity, never the `transparent` flag. No `gradientMap`.
- After the world is built: `renderer.compile(scene, camera)` once.
- **Frame cost (A-105):** `harness/evidence/T-103/probe.js` times 240 synchronous frames of `world.step` +
  `world.render` + `gl.finish` per map (independent of vsync). Baseline taken 2026-12-11 before any change:
  TOWER 2.7 ms, DEPOT 1.7 to 2.1 ms, SPIRE 5.5 to 6.1 ms median (`harness/evidence/T-103/baseline.json`). Limit:
  median ≤ 1.25 x baseline on each map, same page, same PC. A phone run is extra evidence when a phone is on adb.

## 4. The three worlds

Theme data lives in `src/tower/mapThemes.js` (not in `tokens.js`).
Value rule: background prop colours at HSL lightness 10 to 20 %, saturation ≤ 35 %; floor slabs 25 to 32 %; trim
lightness ≤ 35 %, saturation ≤ 45 %. Fighters, bullets and pickups keep the top of the range. Check: in a greyscale lit
overtime screenshot a fighter is the brightest shape within 3 units of it. No hue within 25° of P1 (3°) or P2 (212°)
at saturation over 45 %.
Budget per map: static set at most 12 merged meshes and 4,500 triangles; moving parts at most 8 meshes and 1,500
triangles. Cylinders ≤ 16 segments, gear teeth ≤ 10. Z band -1.3 to -0.9. Draw order: wall, props, lockers, ladders,
crates, play layer. Props never collide.
World subtitles (NIGHT SHIFT, LAST DELIVERY, THE LATE CLOCK) are internal names; the player sees TOWER, DEPOT, SPIRE.
Map weapons share one colour: lime `#a6e05a` (pads, bolts, flashes).

Exact places below were checked against tM floors (level: floor spans). Mirror pairs are written with the left x.

### TOWER (internal: night shift, an office after closing)
- **Wall** `#16203a`. Background: a full-height grid of tall window panes with a flat skyline behind (the repeating
  motif), desk rows with chair shapes on each floor, lift doors with a big floor number per level.
- **Trim:** a 0.12 band under each edge line, ramp `#34445e` (level 0) to `#5e4a32` (top level). Edge `#8fa3bf`.
- **Weapon BOUNCER** replaces the pair of BOOMER pickups at (-20, level 5).
  `{ name: "BOUNCER", uses: 2, revealMs: 300, speed: 24, range: 34, pellets: 1, spread: 0, color: "#a6e05a", bounces: 1 }`.
  It bounces once off the outer wall or a crate side (pushed out to the edge, `vx` flipped), with an unlit spark. It
  never hurts its owner; after the bounce it can hit the rival. Bot: `aim`, max range 34.
- **Surprise SPRINKLERS:** a dull brick valve `#6a3a30` on the wall at (0, level 2). A bullet entering the box
  `|x| ≤ 0.6`, `level 2 ≤ y ≤ level 2 + 2.9` starts it: 0.6 s wind-up (valve spins, loud ripple at the valve), then level 2
  is wet for 10 s: every step on level 2 is a loud sound (heard by the bot, drawn on the mini map). Drops are short lit
  streaks. The mini map tints level 2 while wet and the HUD shows "WET FLOOR" while the player stands on it. Cooldown 20 s.
- **Secrets:** (1) **THE MUG**: a mug on a desk at (-24, level 5) and mirror; a player shot that hits it makes it spin;
  line "MUG OF THE NIGHT". (2) **THE CHAIR**: a chair at (-30, level 0) and mirror; a player shot sends it rolling 3 units
  with a bump sound both sides hear; line "CHAIR TOOK A RIDE".

### DEPOT (internal: last delivery, a freight depot at night)
- **Wall** `#241e15`. Background: container stacks about 2.6 high and 6 long on each level (the repeating motif),
  roller doors, pallet stacks, a parked forklift.
- **Trim:** alternating 0.8-unit blocks `#6b5a22` and `#141414` under each edge. Edge `#a89c80`.
- **Weapon PUNCH** replaces the pair of BOOMER pickups at (-37, level 1).
  `{ name: "PUNCH", uses: 2, revealMs: 450, speed: 18, range: 20, pellets: 1, spread: 0, color: "#a6e05a", pierce: 1 }`.
  It passes one crate stack (counted per crate, not per frame; the crate shakes and makes a ripple) and stops at the
  next. Bot: `aim`, max range 20.
- **Surprise FIREWORK CRATE:** a real crate in tM `crates` with `kind: "firework"` at (0, level 0), a lime band on it.
  A bullet that hits it starts it: 0.6 s fizz (sparks, ripple), then 2 s of fireworks over level 0: up to 2 pool lights
  (priority 2, warm white `#fff2cf` and lime) sweep the level and both fighters on level 0 are revealed. Then the crate
  is spent for 25 s (band dark) and stays solid.
- **Secrets:** (1) **THE FORKLIFT** at (-34, level 0) and mirror: 3 player hits in one round, it honks (a loud sound both
  sides hear); line "HONK RECEIVED". (2) **THE CHICKEN**: the top of a pallet stack at (-28, level 2) and mirror; a player
  shot drops a rubber chicken that squeaks and stays for the match; line "FOUND A RUBBER CHICKEN".

### SPIRE (internal: the late clock, an old clock tower that is always a bit wrong)
- **Wall** `#211a2b`. Background: a gear pair every 2 levels (the repeating motif), a pendulum shaft through levels 2 to
  5 with a bob of 1.2 (swing 8° max, period 4 s, lit phases only), the back of a big clock face at the top centre, a bell
  at the top with a warm brown rope `#4a3524` (0.12 wide, knot 0.3) down the centre to level 1.
- **Trim:** flat brass `#6e5a32` band; a roman numeral shape per level on a wall beam. Edge `#a493a8`.
- **Weapon PLUMB** replaces the pair of BOOMER pickups at (-16, level 6).
  `{ name: "PLUMB", uses: 2, revealMs: 350, speed: 26, range: 12.5, pellets: 2, spread: 0, color: "#a6e05a", vertical: true }`.
  One shot fires two bolts, one straight up and one straight down, through floors and crates. A bolt hits a fighter within
  0.75 of its x. Range is counted along its path. Unlit sparks at each floor it crosses (no pool claim). Bot: `vertical`,
  only at bot rank 2 and above.
- **Surprise THE BELL:** a bullet entering the box at the rope end (`|x| ≤ 0.6`, level 1 to level 1 + 2.9) or at the bell
  (`|x| ≤ 0.8`, top level to top level + 2.9) rings it: 0.6 s wind-up (rope jerks), then 3 s of bell: every sound event is
  dropped (no ripples on screen or on the mini map, the bot hears nothing), one big bell ripple is drawn, and the mini map
  shows a bell mark with a 3 s ring. Cooldown 25 s.
- **Secrets:** (1) **THE CUCKOO**: a player shot that passes the clock face box (`|x| ≤ 2.5`, levels 6 to 7) opens a small
  door; a cuckoo in a tiny helmet looks out for 1.5 s; line "CUCKOO SAYS HI". (2) **THE TIRED CLOCK**: the player rings
  the bell 2 times in one match; the clock hands droop to the bottom for the rest of the match; line "THE CLOCK GAVE UP".

### Secrets: shared rules
- Player bullets only. Each secret reports `onEvent("egg", { id, total: 2 })` once per match. The scene saves it at once
  (`saveProgress(foundEgg(loadProgress(), id))`) and shows "SECRET n/2 · <LINE>" for 1.5 s, small, under the round clock,
  away from the pills. n counts the secrets of that map found so far (saved). Found again later: the sound plays, no line.
- Ids: `tower.mug`, `tower.chair`, `depot.forklift`, `depot.chicken`, `spire.cuckoo`, `spire.clock`.

### Daily Duel
- The twist "one weapon on every pickup" also replaces the map weapon. Accepted.
- `lampsOff` keeps its place in the twist list and builds the lamps; it now means **lamps burn 2 s**. The label is the
  menu's; this thread proposes "SHORT LAMPS" by handoff. No goal is added this phase (keeps `goalsFor` stable).

### Sounds (owner: T-108, in `src/audio/`; each under 300 ms except the bell)
lamp wake (soft click-hum), bounce (ping), pierce (thunk), PLUMB (zip), sprinkler (hiss), firework fizz and pops, bell
(about 1 s, volume capped), honk, squeak, cuckoo, mug spin, chair roll. Picked by event; synth generators like today.

### First match tips
Round 1 intro of a player's first match on each map adds one line: TOWER "SHOOT UNDER A LAMP TO LIGHT IT", DEPOT "SHOOT
THE STAR CRATE", SPIRE "SHOOT THE ROPE". First pickup of a map weapon shows "BOUNCER: HITS WALLS", "PUNCH: THROUGH CRATES",
"PLUMB: UP AND DOWN" for 2 s. Saved flags in pg `seenTips` (additive).

## 5. Module split, `ctx` and order

New files, one WP each: `lightPool.js`, `lamps.js` (wave 0), `mapThemes.js` (T-104), `mapArms.js` (T-105), `mapEvents.js`
(T-106), `eggs.js` (T-107). Each exports a factory that takes `ctx` and imports nothing from tW. Logic is kept in pure
functions next to the meshes, so Node tests can reach it.

`ctx`: `{ THREE, scene, map, mapId, fighters, p1, p2, bullets, lockers, pickups, crates (crateBoxes with id, kind,
meshes), lamps, lights (pool), sound(x, y, kind, who, loud), reveal(f, s), onEvent(kind, data), toon(c), glow(c, o),
box(...), clock() }` where `clock()` is seconds of active play this round.

| Factory | Returns |
|---|---|
| `createLightPool(THREE, scene, size)` | `{ claim(opts) → handle, update(dt), releaseAll() }` |
| `createLamps(ctx, defs, { burnSeconds })` | `{ update(dt, active), onBullet(b, x0, y0), isLitAt(x, y), setLitPhase(on), reset() }` + export `lampZoneHit` |
| `getTheme(mapId)` | `{ bg, wall, edge, floorColor(level), trim(level, x), crate, locker, build(ctx) → { update(dt, lit) } }` |
| `ARMS[id]` | `{ model(group, helpers), fire?(ctx, f, w, muzzle) → true if handled, step?(ctx, b, dt, x0, y0) → "stop" / "keep" / undefined, hits?(b, g) → bool, bot: { mode: "aim" / "vertical", maxRange, minRank } }` |
| `createMapEvents(mapId, ctx)` | `{ update(dt, active), onBullet(b, x0, y0) → "stop" / "keep" / undefined, filterSound(e) → e or null, hud() → { line, wetLevel, bellT }, resetRound(), resetMatch(), replayState(), applyReplay(s) }` |
| `createEggs(mapId, ctx)` | `{ update(dt, active), onBullet(b, x0, y0) → "stop" / undefined, resetRound(), resetMatch() }` |

Bullet loop order per bullet: move (save x0, y0) → `ARMS.step` → `lamps.onBullet` → `mapEvents.onBullet` → `eggs.onBullet`
→ fighter hit (`ARMS.hits` override) → default crate, wall, range tests (skipped this frame on "keep"). Range is counted
with `hypot(vx, vy)`; a bullet also ends below y -1 or above top + 1.

`step()` order: fighters → bullets → flares → traps → `pool.update` → pickups → `lamps.update` → `themeFx.update` →
`mapEvents.update` → `eggs.update` → lockers → event aging → visibility → selfLight → camera → recorder. `sound()` passes
each event through `mapEvents.filterSound` first. `resetRound` resets pool, lamps, events, eggs before its closing step.
The replay frame gets one small field `extra = mapEvents.replayState()`; `startReplay` calls `pool.releaseAll()`.

## 6. Phased build plan

Tasks in `harness/TASKS.md`: T-103 wave 0 (alone: hooks, stubs, pool, lamps, dark rule, data rows, firework crate data,
HUD hooks) → wave 1 in parallel: T-104 themes, T-105 arms, T-106 surprises, T-107 secrets → T-108 integration, sounds,
tips, measures, panel.

## 7. Review rubric

Score 0 to 3. Pass: no 0, starred items at 3, average ≥ 2.3.
| # | Item | How to check |
|---|---|---|
| D1 ★ | Dark rule (section 2) | code review of every material and light; A-101 script |
| D2 ★ | Fixed light set | logged scene light count equal in intro, play, replay |
| D3 | Dark is playable | guide lines visible in a dark screenshot; tutorial lines present; owner phone test noted |
| W1 | Worlds read apart lit | three lit screenshots side by side |
| W2 | Value rule | greyscale lit screenshot per map |
| F1 ★ | Mirror-fair; surprises never call `hit`; secrets player only | tests + code review |
| B1 | Bot uses the map weapon | scripted log per map |
| R1 ★ | No regressions | `npm test`, browser run of all three maps |
| P1 | Frame cost ≤ 1.25 x baseline | probe log |
| C1 | Copy: upper case, ≤ 22 characters, own jokes, no em dash or "!" | review |
| U1 ★ | Tests extended: weapon rows valid, lamp zone, pool count, surprise and secret logic, `eggs` in progress | `npm test` |

## 8. Open questions and handoffs

Open questions with defaults are in `harness/PRD.md` Phase 8. Handoffs: menu thread (map chips could show "SECRETS n/2";
twist label "SHORT LAMPS"); characters thread (movement numbers in tW:17-18 stay frozen until T-108 is merged, then
change by handoff; the jump gap in `tests/towerMaps.test.js` follows).

## 9. Decisions log
| Topic | Decision | Source |
|---|---|---|
| Lamps | Sleep in play; a shot in the lamp box wakes it 4 s; reveal only while burning | owner rule, AU 1.4 |
| Guide lines | Edges 0.35, rails 0.25, rungs 0.18, bulb ring 0.12; hidden for the A-101 measure | critics |
| Lights | Pool of 4 with priorities, children of scene, never hidden | AU 2.4, engineer |
| Identity | Wall hue per map plus one repeating motif | art director |
| Positions | Valve TOWER L2, firework crate DEPOT L0, rope end SPIRE L1 (floors checked) | art director, engineer |
| Weapons | One per map, shared lime, data rows in tD | critics |
| Secrets | Two per map, player only, saved at once, small line | player critic |
| Dropped | Plant, eyes in a crate, stencil text, crane, barrels, conveyor, plants, coolers, slit windows, "13" | critics |
| Tests | Extend `tests/towerMaps.test.js` and `tests/progress.test.js` only | owner global rule |
| Ids | A-100..A-106, T-100..T-108 | other threads |

## 10. Critique log (v0.1 → v1.0)

Critics: P = player and game designer (18 points), A = art director (19), E = platform engineer (20).
| Id | Point | Verdict | Note |
|---|---|---|---|
| P1 | No check that the dark is fun | Partly | D3 rubric item and tips; a timed human test needs the owner's phone run |
| P2 | Dark lamps cannot be found | Adopted | bulb ring 0.12, tip line |
| P3 | Lamp light surprises the shooter | Adopted | LIT pip |
| P4, E10 | Pool steals lamp light | Adopted | priorities; reveal from lamp state |
| P5, A1 | Guide lines too dim | Adopted | 0.35 / 0.25 / 0.18 |
| P6 | Map weapons unclear | Adopted | first-pickup line; lime colour |
| P7 | BOUNCER self-hit | Adopted | owner never hurt |
| P8 | PLUMB hard; bot too good | Adopted | 0.75 column; rank 2+ |
| P9 | Bell looks like a bug | Adopted | bell mark with ring, HUD line |
| P10 | Who started a surprise | Adopted | HUD line |
| P11 | Wet floor has no sign | Adopted | mini map tint, WET FLOOR |
| P12 | Toast mid-fight; thin reward | Partly | small line under the clock, sound; no card screen |
| P13 | Thirteen is homework | Adopted | 2 player rings; renamed (A17) |
| P14, A17 | Mug text unreadable; outside references | Adopted | no prop text; new lines; "13" dropped |
| P15 | Secrets change info | Adopted | principle 7 reworded |
| P16 | NO LAMPS day too dark | Adopted | lamps burn 2 s |
| P17 | Tone | Adopted | principle 11 |
| P18 | Sound list | Adopted | section 4 |
| A2, E17 | Metric vs guide lines; canvas read | Adopted | guide meshes hidden; render wrap; 0.5 % |
| A3, E4 | Objects over holes | Adopted | new places checked |
| A4 | Value ceiling | Adopted | value rule |
| A5 | Wall hue | Adopted | |
| A6 | Repeating motif | Adopted | |
| A7 | Too many props | Adopted | cut lists |
| A8 | Budget for moving parts | Adopted | split budget |
| A9 | Trim definition | Adopted | |
| A10 | TOWER ramp vs principle 4 | Adopted | "one trim scheme" |
| A11 | Hue collisions | Adopted | rule, brick valve |
| A12 | Map weapon hue | Adopted | lime |
| A13 | Firework colours | Adopted | |
| A14 | Rope reads as ladder | Adopted | |
| A15 | Z band | Adopted | -1.3..-0.9 |
| A16 | Taglines | Adopted | internal only |
| A18 | Pads invisible | Adopted | stated as a rule |
| A19 | Same edges everywhere | Adopted | theme.edge |
| E1 | Hidden parents drop lights | Adopted | rule 9 |
| E2 | Other program changes | Adopted | section 3 |
| E3 | Firework crate build order | Adopted | crate in tM data with kind |
| E5 | Hooks need "keep" | Adopted | |
| E6 | Pierce per frame | Adopted | per crate id |
| E7 | NaN spread; missing fields; bounce push-out | Adopted | full rows |
| E8 | PLUMB range and exits | Adopted | hypot range, y exits |
| E9 | Lamp zone ambiguous | Adopted | segment test, pure function |
| E11 | step and reset order | Adopted | section 5 |
| E12 | Sound filter hook | Adopted | `filterSound` |
| E13 | Replay extra too heavy | Adopted | one small field |
| E14 | Egg save details | Adopted | resetRound / resetMatch, tests |
| E15 | Bot hints for PLUMB | Adopted | `vertical` mode |
| E16 | Daily stability | Adopted | lamps built, no new goals |
| E18 | Frame-time method | Adopted | sync probe; baseline taken |
| E19 | Test coverage | Adopted | rubric U1 |
| E20 | Merge risk | Adopted | ownership claim, movement freeze |
