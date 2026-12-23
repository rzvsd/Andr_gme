import { THINGS, SIZES } from "./things.js";
import { rootTurn, standOf, yawOf } from "./motion.js";
import { CROWD, ROUND_STEP, apart, moveThing, placeOf } from "./world.js";

// A finger on a planet in a menu: which thing is under it, and where a thing goes. Pure rules.
// Points are in rig units from the feet of the character: x to the right, y up. turn: how far the player turned it round.

const REACH = 0.3; // a finger is wide: this far from the middle line of a thing still counts
const place = (def, p, turn) => rootTurn(p, 0, 0, yawOf(def, true) + turn).map((v) => v * def.size);

// The foot of a thing on the screen.
export const footOf = (def, thing, turn) => place(def, standOf(def, thing).at, turn);

// The turn that brings a thing from the far side into view; the same turn when it is seen already.
export function turnToSee(def, thing, turn) {
  if (THINGS.find((t) => t.id === thing.id).flies || footOf(def, thing, turn)[2] > -0.1) return turn;
  const at = (thing.round * ROUND_STEP * Math.PI) / 180 + yawOf(def, true); // where it is with no turn: 0 is the front
  const near = (a) => turn + Math.atan2(Math.sin(a - turn), Math.cos(a - turn));
  return [near(1.1 - at), near(-1.1 - at)].sort((a, b) => Math.abs(a - turn) - Math.abs(b - turn))[0];
}

// The id of the thing at x, y, the one in front if there are two; null for none. The moon flies past: it is not picked.
export function thingAt(def, world, turn, x, y) {
  let best = null;
  for (const t of world.things) {
    const kind = THINGS.find((k) => k.id === t.id);
    if (kind.flies) continue;
    const { at, up } = standOf(def, t);
    const tall = kind.tall * SIZES[t.size - 1];
    const [a, b] = [place(def, at, turn), place(def, at.map((v, i) => v + up[i] * tall), turn)];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k) > REACH || a[2] < -0.45 * def.size) continue; // or it is behind the planet
    if (!best || a[2] > best.z) best = { id: t.id, z: a[2] };
  }
  return best?.id ?? null;
}

// The world with the foot of a thing at x, y: on the side of the planet that the player sees, never on another thing.
export function dragThing(def, world, id, turn, x, y) {
  let [px, py] = [x / def.size - def.centre[0], y / def.size - def.centre[1]];
  const r = Math.max(def.radius, Math.hypot(...standOf(def, { id, down: 0, round: 0 }).at.map((v, i) => v - def.centre[i])));
  const far = Math.hypot(px, py) / r;
  if (far > 1) { px /= far; py /= far; }
  const pz = Math.sqrt(Math.max(0, r * r - px * px - py * py));
  const to = placeOf(rootTurn([px, py, pz], 0, 0, -yawOf(def, true) - turn));
  const near = (t) => t.id !== id && !THINGS.find((k) => k.id === t.id).flies && apart(to, t) < CROWD;
  return world.things.some(near) ? world : moveThing(world, id, to);
}
