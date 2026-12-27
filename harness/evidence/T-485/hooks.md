# Hooks for the joining step (T-489): heroes, forms and the eyes in the dark

Thread B (T-483..T-485) changed only `src/hero/` (and one test file). Nothing in the match calls this code yet.
Below is what the match and the Story logic call, and where. Files named "match" are the joiner's.

## 1. The forms (T-483)

`src/hero/dots/lightsout/index.js`

| Call | Gives |
|---|---|
| `formLook("gulp", 4)` | `"gulp4"`: the look id to hand to `getHeroDef` / the `fighters` of a match |
| `baseOf("gulp4")` | `"gulp"`: use it wherever a hero id picks a power, a tint, upgrades or a save slot |
| `formOf("gulp4")` | `4` (null for a plain hero) |
| `FORMS` | `{ dot: [1, 4], gulp: [1, 4], nap: [1, 4] }` |

- `getHeroDef("gulp4")`, `getMember("gulp4")`, voices (`creatureSfx`), tell marks and `heroTint` already work for every form.
- Same rig, hit box (height 1.9), speed and jump as the base hero, so the match rules see no difference.
- Places that still read the raw id and need `baseOf(...)` in the match or config (not changed by B):
  - `src/config/powers.js` `powerOf(hero)`: a form gets PLAIN_POWER today. Use `powerOf(baseOf(id))`; the +power of form 4 is Story logic (A).
  - `src/scenes/TowerScene.js` `matchSteps(progress, defs[0].id)`, `wearsGlowUp(progress, defs[0].id)`: pass `baseOf(...)` (the mockup already does it for `kitOf`).
  - The POWER move (`src/tower/powerMoves.js`) is chosen by the hero id: give it `baseOf(id)`.
- The forms are not in `ROSTER`: Classic bots, cards and saves never see them.

## 2. The eyes and grin in the dark (T-484)

Drawing: `rig.setHaunt({ eyes, grin })` on a fighter's rig (`f.view.rig`, `src/hero/dots/buildDot.js`).
Only the eyes, the grin and the hero's own lights are drawn; body, outline, weapon and things are not.
`rig.setHaunt(null)` draws the whole hero again. Look only: never the fighter, its hit box or the robots' rules.

Timing: `src/hero/haunt.js`, one `createHaunt()` per rival, one `createStillWatch()` for the player.

In `src/tower/towerWorld.js` (match, joiner):

```js
import { createHaunt, createStillWatch } from "../hero/haunt.js";
// at fighter creation, for every robot rival when the Story mode asks for it (opts.haunt):
f.haunt = createHaunt();
const stillWatch = createStillWatch();

// 1. just before it shoots: where the robot starts to glow (bot.aiming = true, onEvent("glow")):
f.haunt?.glow(bot.charge);
// 3. the robot hits the player: where the player takes a hit from g (the "hit" event, g === p1):
shooter.haunt?.hit();
// 2. the player stands still: once per tick, for p1
if (stillWatch.step(dt, p1.onGround && Math.abs(p1.vx) < 0.3 && p1.ko <= 0)) for (const r of rivals) r.haunt?.still();
// a new round, a knockout, the replay: f.haunt?.clear(); stillWatch.reset();

// in the loop that shows or hides fighters (around line 1390, after f.view.endStep):
const face = f.haunt?.step(dt) ?? null;
const show = face && !seen && f.ko <= 0 && !f.locker && !f.door && !f.out;
if (show) f.view.setVisible(true);
f.view.rig.setHaunt(show ? face : null);
```

Notes for the joiner:
- A rival that is already seen (lit, shot light, near) draws normally: the haunt shows only when it would be hidden.
- Today a near rival in the dark (`EYES` = 7.5 units) is drawn dim with its eyes (`eyes` there). In Story mode that
  gives away the body; suggest `rig.setHaunt({ eyes: 1, grin: 0 })` for it instead, or drop it, so only the 3 moments show.
- The glow moment shows nothing the "!" and the glow light do not already show (same robot, same time).
- `startReplay()` in `fighterView.js` calls `rig.setDark(false)`; also call `rig.setHaunt(null)` there or in the replay.
- The hit of a two-robot level: `hit()` on the robot that fired only.

## 3. Each hero's sign (T-485)

`def.haunt` in `src/hero/dots/lightsout/*.js`; `hauntSign(member)` gives it in words.

| Hero | In the dark |
|---|---|
| Gulp (f1, f4) | one big eye and one squint, then the huge painted grin with the chipped tooth, cream (`#fff1cf`) |
| Nap (f1, f4) | half-shut sleepy eyes that never open all the way, moon blue (`#b8ccff`); a slow crooked smile |
| Dot (f1, f4) | round eyes and a few lit windows of its village (form 4: the lighthouse and houses of its world) |

Any other hero (Classic) falls back to its eyes and its mouth, so the joiner may use it there too.
