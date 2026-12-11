# Design direction: three worlds (Phase 8, maps)

Version 0.1 (2026-12-11, draft before the critic panel). Owner of this file: the maps swarm (T-102).
Inputs: `harness/research/maps-audit-tower.md` (cited as AU), `harness/research/maps-reference-sweep.md` (cited as RS),
`DESIGN.md`, `harness/PRD.md` Phase 8 (checks A-100..A-106). The menu thread owns `harness/DESIGN-DIRECTION.md`;
this file covers only the match maps.

## 1. North star and principles

TOWER, DEPOT and SPIRE are three places a player can name after one look with the lights on, and that feel
different in the dark because each one hides something different. The dark stays the hero: the world is black, and
a shot is the torch. A new thing exists to make a shot worth more: a shot shows more of the world, can wake a lamp,
start a surprise or find a secret. Players are 10 to 16 years old; the tone is playful, never scary.

Principles (each one is checked in section 7):
1. **Only shots bring light in a fight.** In the `play` phase, light comes only from: a muzzle or hit flash, a bullet,
   a flare, a lamp that a shot woke, a surprise that a shot started, and the player's own small glow. Nothing else
   emits light or uses an unlit (`MeshBasicMaterial`, emissive) material, except the guide lines of rule 2.
2. **Guide lines are the one exception.** Floor edges and ladders stay as faint lines so the player can move in the
   dark (`DESIGN.md` says platforms stay visible). They are dimmer than today and show structure, never a fighter,
   a pickup or a secret.
3. **Lit phases show the world.** Round intro, knockout replay and overtime (lights on after 60 s) show the full
   background. This is where a player learns the world; play is where the player uses it.
4. **One of each per map:** one background set, one floor trim colour, one map weapon, one surprise, two secrets.
   More is homework (RS Part 2).
5. **Fair by mirror.** Every new object is on the centre line (x = 0) or in mirrored pairs. A surprise affects both
   sides the same way.
6. **A surprise changes information, never health.** Light, sound, reveal. It never hits, pushes or knocks out.
7. **Secrets never change the fight.** No power, no currency, no unlock. The reward is the find, a toast and the
   tally. Player only: the bot never triggers one.
8. **Started by a shot.** Surprises and secrets start from a shot or show in the light of a shot. No random hazard.
9. **A fixed light budget.** Lights are made once and never added or removed in play (AU 2.3, 2.4).
10. **Backgrounds are black without light.** Lit materials only, behind the play layer, never blocking a shot or a
    step.
11. **Our own jokes.** No name, character, logo, tune or quote of another game, film or brand. Nothing creepy.
12. **The bot plays by the same rules.** It uses the map weapon, it sees by the same lamps, it can be fooled by the
    same surprise.

## 2. The dark rule, item by item (AU 1.3)

| Item | Today | Phase 8 |
|---|---|---|
| Ceiling lamps | always on, 1 light each | **dark** in play. A lamp wakes when a bullet passes under it on its floor (hit zone: same floor, bullet x crosses lamp x within 0.6, any height up to the bulb). It burns 4 s, fades in the last 1 s, then rests 1 s before it can wake again. It borrows a pool light. In lit phases all lamps look on (bulb only, no pool light) |
| Rival under a lamp | shown within 3 units, always | shown within 3 units **of a burning lamp** only. Same for the bot's sight |
| Lamp swing | from running under it | kept; it moves the bulb and the pool light of a burning lamp |
| Floor edge strips | unlit, opacity 0.5 | unlit, opacity **0.22** (guide line) |
| Ladders | unlit, opacity 0.32 | unlit, opacity **0.16** (guide line) |
| Locker vents, crate top edges | unlit, 0.5 | **lit toon** in the edge colour: black in the dark, seen in shot light |
| Pickup pads | unlit, 0.55 | **lit toon**: seen in shot light; the HUD name near the player stays (that is HUD, not light) |
| SNARE white dot | unlit | **lit toon** (it also stops the bot's placed trap being a tell) |
| Lamp rod and bulb | unlit | rod lit toon; bulb unlit only while the lamp burns, else dark toon |
| Ambient `hemi` in the dark | 0.03 | **0** |
| Scene background | `#05060a` | per map theme, each with every channel under 12 |
| Fighters (unlit rig parts) | shown when visible | unchanged; visibility rules decide (characters thread owns `src/hero/`) |
| HUD: mini map, ripples, pickup names, clock | shown | unchanged; sound is not light |

"Black" for A-101: with no shot, flare, burning lamp or surprise light for at least 1 s, at 844x390 and dpr 1, in the
world canvas, outside a circle of radius 6 world units around the player, at most 2.0 % of pixels have any channel
above 40 (the guide lines are thin and stay under this). Measured by `harness/evidence/T-108/` scripts on each map.

## 3. Light budget

- Fixed set, made once: `hemi`, `sun`, `selfLight`, and a **pool of 4 point lights** (`src/tower/lightPool.js`).
  Lamps own no light. Total point lights 5 (today 10 to 15).
- `pool.claim({ x, y, z, color, intensity, range, life, fade, owner })` takes a free light or the one with the least
  light left. A free light keeps intensity 0 and stays in the scene (the count never changes).
- Users: muzzle and hit flash (life 0.11 s), flare in flight, burning flare (4 s), a burning lamp (4 s), surprise light.
- Unlit sparks and bullets share one geometry and one material per kind.
- After the world is built: `renderer.compile(scene, camera)` once.
- Frame-time baseline per map before any change, then after (A-105): same browser, 844x390, dpr 1, 20 s scripted
  play, median frame time.

## 4. The three worlds

Colours below are theme data in `src/tower/mapThemes.js`, not tokens (`tokens.js` is shared and stays untouched).
Background meshes: lit `MeshLambertMaterial` or toon, merged by colour, at most 12 meshes and 6,000 triangles per map,
in the z band -1.3 to -0.7 (the wall is at -1.4, ladders at -0.55). They never collide.

### TOWER: NIGHT SHIFT (an office tower after closing)
- **Background:** a grid of tall windows with a flat city skyline behind; desk rows with chair shapes and dark
  monitors; tall potted plants; one water cooler per floor; lift doors with a big floor number per floor.
- **Trim:** cool blue on low floors to warm amber on top floors (the floor slab colour shifts per level).
- **Weapon BOUNCER** (pickups on TOWER only): `{ uses: 2, revealMs: 300, speed: 24, range: 34, pellets: 1, bounces: 1 }`.
  It bounces once off the outer wall or a crate side and flips its direction; a small flash at the bounce.
  Bot hint: aim, max range 34, may fire away from the player when the player is between it and a wall (optional).
- **Surprise SPRINKLERS:** a red valve on the centre line of level 3. A bullet that passes it starts it: 0.6 s wind-up
  (a loud ripple at the valve), then that level is wet for 10 s: every step on it is loud (a big ripple heard by the
  bot and drawn on the mini map). Drops drawn as short lit streaks. Cooldown 20 s. No light, no health.
- **Secrets:** (1) **The mug:** a desk mug "WORLD'S OKAYEST BOT"; shoot it and it spins. (2) **The chair:** shoot a
  swivel chair; it rolls 3 units and bumps the wall with a small ripple (heard by the bot: a decoy, same for both).

### DEPOT: LAST DELIVERY (a freight depot at night)
- **Background:** stacked containers with our own stencils ("THIS SIDE DARK", "FRAGILE-ISH"); a crane hook on a
  chain; a parked forklift; a conveyor along level 1; roller doors with hazard stripes; pallets and barrels.
- **Trim:** hazard yellow stripes on the floor fronts, a different stripe count per level.
- **Weapon PUNCH** (DEPOT only): `{ uses: 2, revealMs: 450, speed: 18, range: 20, pellets: 1, pierce: 1 }`. It passes
  one crate (the crate shakes and makes a ripple), then stops at the next. Bot hint: aim, max range 20, fires even
  when a crate stands between.
- **Surprise FIREWORK CRATE:** a crate with a star stencil on the centre line of level 1 (a real crate, solid). A
  bullet that hits it starts it: 0.6 s fizz with a ripple, then 2 s of fireworks over that level: 2 pool lights
  sweep the level, and both fighters on that level are revealed. The crate is spent for 25 s (stencil dark). No health.
- **Secrets:** (1) **The forklift:** shoot it 3 times in one round; it honks (a huge ripple). (2) **The chicken:**
  shoot the top pallet stack; a rubber chicken falls out, squeaks and stays for the match.

### SPIRE: THE LATE CLOCK (an old clock tower that is always a bit wrong)
- **Background:** the back of a giant clock face across the top floors with big hands; large gears; a long pendulum
  through the middle floors; slit windows as flat shapes; a great bell at the top with a rope down the centre.
- **Trim:** brass on the floor fronts; a roman numeral per level on a beam.
- **Weapon PLUMB** (SPIRE only): `{ uses: 2, revealMs: 350, speed: 26, range: 13.5, pellets: 2, vertical: true }`. One
  shot fires two bolts, one straight up and one straight down, through floors, up to 3 levels each. A small flash at
  each floor it crosses. No aiming needed on touch. Bot hint: fire when the player was heard or seen within 1.5 x
  and up to 3 levels away.
- **Surprise THE BELL:** a bullet that crosses the rope end (centre line, level 4) or the bell (top level) rings it:
  0.6 s wind-up, then for 3 s all sound is drowned: no ripples on screen or on the mini map, and the bot hears
  nothing. One big bell ripple is drawn instead. Cooldown 25 s. No light, no health.
- **Secrets:** (1) **The cuckoo:** a shot that passes the clock face opens a small door; a cuckoo in a tiny helmet looks
  out for 1.5 s. (2) **Thirteen:** ring the bell 3 times in one match; the clock hands jump to a "13" for the rest of
  the match.

### Map weapons and the Daily twist
- Each map weapon replaces 2 of that map's pickup slots (a mirrored pair), so each map keeps its count.
- The Daily twist that puts one weapon on every pickup still does so (map weapon included). Accepted.
- The twist "NO LAMPS" (`lampsOff`) now means "lamps cannot be woken" (label stays unless the menu thread changes it).
  The twist list order stays, so a date gives the same Daily Duel as before.

## 5. Module split and the `ctx` contract

New files, each owned by one WP: `src/tower/lightPool.js`, `src/tower/lamps.js`, `src/tower/mapThemes.js`,
`src/tower/mapArms.js`, `src/tower/mapEvents.js`, `src/tower/eggs.js`. Each exports one factory that takes `ctx`.
They import nothing from `towerWorld.js`.

`ctx` (made once by the world): `{ THREE, scene, map, mapId, fighters, p1, p2, bullets, lockers, pickups, crates
(crateBoxes), lights (the pool), sound(x, y, kind, who, loud), reveal(f, seconds), onEvent(kind, data), toon(color),
glow(color, opacity), box(...), clock() (seconds of play this round) }`.

| Factory | Returns |
|---|---|
| `createLightPool(THREE, scene, size)` | `{ claim(opts), update(dt), reset() }` |
| `createLamps(ctx, lampDefs, { disabled })` | `{ update(dt), onBullet(b, prevX), isLitAt(x, y), setLitPhase(on), snapshot(), apply(s), reset() }` |
| `getTheme(mapId)` | `{ bg, colors: { wall, floor[level], crate, locker, edge }, build(ctx) → { update(dt, lit) } }` |
| `ARMS` (map) | per id: `model(group, helpers)`, optional `fire(ctx, f, w, muzzle)`, optional `step(ctx, b, dt) → "stop" or undefined`, `bot: { mode, maxRange }` |
| `createMapEvents(mapId, ctx)` | `{ update(dt), onBullet(b, prevX, prevY) → "stop" or undefined, muffled(), reset(), snapshot(), apply(s), solids }` (`solids`: extra crate boxes, e.g. the firework crate) |
| `createEggs(mapId, ctx, found)` | `{ update(dt), onBullet(b, prevX, prevY) → "stop" or undefined, reset() }`; reports `onEvent("egg", { id })` once per match per egg, player bullets only |

Wave 0 (T-103) lands these files as working stubs (empty behaviour) plus all hooks, so later WPs only fill their
own file. `towerWorld.js`, `TowerScene.js`, `towerReplay.js` belong to WP-INT in every wave.

## 6. Phased build plan

Tasks T-103..T-108 in `harness/TASKS.md`. Order: wave 0 (T-103, alone) → wave 1 in parallel (T-104 themes, T-105 arms,
T-106 surprises, T-107 secrets) → integration and panel (T-108).

## 7. Review rubric (from swarm/gates.md, adapted)

Score 0 to 3. Pass: no 0, starred items at 3, average ≥ 2.3.
| # | Item | How to check |
|---|---|---|
| D1 ★ | Dark rule (section 2) | code review of every material and light in the diff; A-101 pixel script |
| D2 ★ | Fixed light count in play | `scene` light count logged before and during play stays equal |
| W1 | World reads at a glance (lit) | three lit screenshots side by side |
| W2 | Background black without light | dark screenshot per map |
| F1 ★ | Fair by mirror; no health change from surprises; secrets player only | code review + tests |
| B1 | Bot uses the map weapon | scripted run log |
| R1 ★ | No regressions: maps reachable, rounds, replay, pause, result | `npm test`, browser run |
| P1 | Frame time ≤ 1.25 x baseline | frame-time log |
| C1 | Copy: own jokes, upper-case HUD style of `DESIGN.md`, no em dash or exclamation mark | review |
| U1 ★ | Tests: all pass, plus the extended map and progress tests | `npm test` |

## 8. Open questions

In `harness/PRD.md` Phase 8 (defaults taken). Handoffs to other threads: the menu thread may show the world name and
"SECRETS n/2" on the map chips; the characters thread owns movement numbers (`towerWorld.js` 17-18) and edits them by
handoff to this thread.

## 9. Decisions log
| Topic | Decision | Source |
|---|---|---|
| Lamps | Dark in play; a shot under it wakes it for 4 s | owner rule + AU 1.4 |
| Guide lines | Edges 0.22, ladders 0.16, still unlit | `DESIGN.md`:34, AU R1 |
| Lights | Pool of 4 + self, never added or removed | AU 2.4, RS S21, S22 |
| Counts | One background, trim, weapon, surprise; two secrets per map | RS Part 2 |
| Dropped ideas | Plant egg (needs 3 flashes, low payoff), eyes in a crate (creepy risk), dust, directional flash | RS Part 4, scope |
| Tests | Extend `tests/towerMaps.test.js` and `tests/progress.test.js` only; no new test files | owner global rule |
| Ids | A-100..A-106, T-100..T-108 | agreed with the other threads |

## 10. Critique log
(filled after the panel)
