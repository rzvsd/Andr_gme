// Movement of a fighter: the numbers and the physics of one tick, equal for every creature
// (harness/DESIGN-DIRECTION-CHARACTERS.md section 5). Pure: no scene, no sound, no rig. towerWorld.js calls `stepMove`
// for a fighter that is not on a ladder, in a locker or knocked out, and plays what it returns.
// Units: world units, seconds. Ticks are world steps (60 per second).

export const RUN = 7;
export const WALK = 2.6;
export const GROUND_ACCEL = 70;
export const GROUND_DECEL = 90; // no input, or slowing from a run to a walk
export const GROUND_TURN = 110; // input against the velocity, until the new speed is reached
export const AIR_ACCEL = 45;
export const JUMP = 12.5;
export const RISE_GRAVITY = 30;
export const FALL_GRAVITY = 42;
export const MAX_FALL = 22;
export const EDGE_HELP = 0.35; // a fighter stands and lands this far past the end of a floor or crate top
export const COYOTE_TICKS = 5; // a jump still works this many ticks after the ground is gone
export const JUMP_BUFFER_TICKS = 6; // a jump pressed this many ticks before a landing happens on the landing tick
export const SHOOT_BUFFER_TICKS = 6; // a shot pressed this many ticks before the cool-down ends leaves when it ends

export const BODY_H = 1.9;
const CRATE_HALF = 0.55, CRATE_H = 1.1, CRATE_PAD = 0.45, WALL_PAD = 0.6;

// What a fighter meets on a map (towerMaps.js): `stand` = floors and crate tops, `crates` = solid boxes in map order.
// A world map (src/worlds) has solid ground too, and `env`: what its rule does to the movement. Without env every number
// below is the plain one.
// env: { gravity, grip (0..1, how well feet hold on a floor that is `icy`), wind (units/s), wrap (the sides join) }.
// A floor can be `icy`, have a `belt` (units/s that carry who stands on it) or a `bounce` (the speed it throws up with).
// `py` is the height a moving floor had one tick ago.
export function surfacesOf(map) {
  const crates = map.crates.map((c) => ({ x0: c.x - CRATE_HALF, x1: c.x + CRATE_HALF, y0: c.y, y1: c.y + c.stack * CRATE_H }));
  const surfaces = { half: map.half, crates, stand: [...map.floors, ...crates.map((c) => ({ y: c.y1, x0: c.x0, x1: c.x1 }))] };
  if (map.world) Object.assign(surfaces, { solids: map.solids, env: { gravity: 1, grip: 1, wind: 0, wrap: false } });
  return surfaces;
}

const over = (s, x) => x >= s.x0 - EDGE_HELP && x <= s.x1 + EDGE_HELP;
export const floorUnder = (surfaces, x, y) => surfaces.stand.find((s) => Math.abs(s.y - y) < 0.02 && over(s, x));
export const landing = (surfaces, x, prevY, y) => surfaces.stand.find((s) => prevY >= (s.py ?? s.y) && y <= s.y && over(s, x));

// Crate sides are solid. The 0.05: a head at the top of a jump does not catch on a crate that stands on the floor above.
function crateStop(f, prevX, crates) {
  const c = crates.find((b) => f.y < b.y1 - 0.05 && f.y + BODY_H > b.y0 + 0.05 && f.x > b.x0 - CRATE_PAD && f.x < b.x1 + CRATE_PAD);
  if (!c) return false;
  f.x = prevX < (c.x0 + c.x1) / 2 ? c.x0 - CRATE_PAD : c.x1 + CRATE_PAD;
  f.vx = 0;
  return true;
}

// A fighter that something else has moved (a power) does not end up inside solid ground.
export const keepOut = (f, surfaces) => crateStop(f, f.prevX, surfaces.solids);

// Solid ground: a head that meets it from below stops, or slips round a near corner.
function headStop(f, prevY, solids) {
  const c = solids.find((b) => prevY + BODY_H <= b.y0 + 0.01 && f.y + BODY_H > b.y0 && f.x > b.x0 - 0.3 && f.x < b.x1 + 0.3);
  if (!c) return;
  if (f.x < c.x0 + 0.15) f.x = c.x0 - CRATE_PAD;
  else if (f.x > c.x1 - 0.15) f.x = c.x1 + CRATE_PAD;
  else {
    f.y = c.y0 - BODY_H;
    f.vy = Math.min(0, f.vy);
  }
}

// How fast vx goes to its target. f.turn holds the side of a ground turn until the new speed is reached.
function speedRate(f, dir, target) {
  if (!f.onGround) {
    f.turn = 0;
    return AIR_ACCEL;
  }
  if (dir !== 0 && f.vx * dir < 0) f.turn = dir;
  else if (f.turn !== dir || f.vx === target) f.turn = 0;
  if (f.turn) return GROUND_TURN;
  return Math.abs(f.vx) > Math.abs(target) ? GROUND_DECEL : GROUND_ACCEL;
}

// One tick of fighter `f` { x, y, vx, vy, facing, onGround, blocked, coyote, turn, speed }; input { moveX: -1..1, jumpEdge }.
// Returns { jumped, landVy }: landVy is the speed of a landing on this tick (below 0), else 0. A buffered jump gives both.
// f.coyote is the jump timer. Above 0: ticks left to jump after the ground is gone. Below 0: a jump pressed in the air
// waits for the landing. One field, so a respawn or a ladder, which set it to 0, also drop a waiting press.
// Places use the mean of the old and the new speed, so the distances do not depend on the tick length.
export function stepMove(f, input, surfaces, dt) {
  const prevX = f.x;
  const prevY = f.y;
  const dir = Math.sign(input.moveX);
  const target = dir * (Math.abs(input.moveX) < 0.6 ? WALK : RUN) * (f.speed ?? 1); // speed: an upgrade of the workshop
  const oldVx = f.vx;
  const { env } = surfaces;
  const under = env && f.onGround ? floorUnder(surfaces, f.x, f.y) : null;
  // On ice the feet hold badly: worst when they brake.
  const hold = under?.icy ? (dir !== 0 && f.vx * dir >= 0 ? env.grip * 1.8 : env.grip) : 1;
  const change = speedRate(f, dir, target) * hold * dt;
  f.vx += Math.max(-change, Math.min(change, target - f.vx));
  if (dir !== 0) f.facing = dir;

  let jumped = Boolean(input.jumpEdge) && (f.onGround || f.coyote > 0);
  if (jumped) {
    f.vy = JUMP;
    f.onGround = false;
    f.coyote = 0;
  } else if (input.jumpEdge) f.coyote = -(JUMP_BUFFER_TICKS + 1);
  else if (f.coyote !== 0) f.coyote -= Math.sign(f.coyote);

  // What carries a fighter besides its own feet: a belt, the wind (a third of it for who stands).
  const drift = env ? (under?.belt ?? 0) + env.wind * (f.onGround ? 0.3 : 1) : 0;
  const push = f.push ?? 0; // from a body it stands in (towerWorld.js)
  const limit = env?.wrap ? Infinity : surfaces.half - WALL_PAD;
  f.x = Math.max(-limit, Math.min(limit, prevX + ((oldVx + f.vx) / 2 + drift + push) * dt));
  f.blocked = crateStop(f, prevX, surfaces.crates);
  if (surfaces.solids && crateStop(f, prevX, surfaces.solids)) f.blocked = true;

  let landVy = 0;
  if (f.onGround) {
    if (!floorUnder(surfaces, f.x, f.y)) {
      f.onGround = false;
      f.coyote = COYOTE_TICKS;
    }
  } else {
    const oldVy = f.vy;
    // 1e-6: at the top of a jump the speed is 0 but for the rounding.
    const pull = (oldVy > 1e-6 ? RISE_GRAVITY : FALL_GRAVITY) * (env?.gravity ?? 1);
    f.vy = Math.max(-MAX_FALL * (env ? Math.sqrt(env.gravity) : 1), oldVy - pull * dt);
    f.y += ((oldVy + f.vy) / 2) * dt;
    if (surfaces.solids && f.vy > 0) headStop(f, prevY, surfaces.solids);
    const floor = f.vy <= 0 ? landing(surfaces, f.x, prevY, f.y) : null;
    if (floor) {
      landVy = f.vy;
      f.y = floor.y;
      jumped = f.coyote < 0;
      f.vy = jumped ? JUMP : 0;
      if (floor.bounce) f.vy = floor.bounce; // it throws, jump or no jump
      f.onGround = f.vy === 0;
      f.coyote = 0;
      if (floor.bounce) return { jumped: false, landVy: 0, threw: floor };
    }
  }
  return { jumped, landVy };
}

// The shoot buffer of one fighter, once per tick. `buffer` { ticks } keeps a press, `ready`: the cool-down is over on
// this tick. Returns true on the tick the shot leaves. Set buffer.ticks to 0 to drop a waiting press.
export function bufferShot(buffer, pressed, ready) {
  if (pressed) buffer.ticks = SHOOT_BUFFER_TICKS + 1;
  const shoots = ready && buffer.ticks > 0;
  buffer.ticks = shoots ? 0 : Math.max(0, buffer.ticks - 1);
  return shoots;
}
