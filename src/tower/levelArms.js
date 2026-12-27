// Level weapons (harness/design/level-ladder.md): TWIN, POPPER, LANCE, FIREFLY. They lie on the maps of the levels only,
// never in a free duel or a Daily. An entry has the form of ARMS (mapArms.js), with two things more:
// - step may return "stop": the bullet ends on this frame (a POPPER that burst, a FIREFLY that burnt out).
// - ctx.blast(b, radius) hurts every rival of the shooter whose middle is within `radius` of the bullet.

import { bodyHit, bounce } from "./mapArms.js";
import { landing } from "./movement.js";
import { PRIORITY } from "./lightPool.js";

const BODY_HALF = 0.55, BODY_H = 1.9;
const POPPER_UP = 7, POPPER_GRAVITY = 20;

// LANCE flies more than a body width per tick: the whole way of this tick counts.
export function sweptHit(b, g) {
  const x0 = b.from ?? b.x0;
  return g !== b.owner && Math.min(x0, b.x) < g.x + BODY_HALF && Math.max(x0, b.x) > g.x - BODY_HALF && b.y > g.y && b.y < g.y + BODY_H;
}

// The velocity (vx, vy) turned toward (dx, dy) by at most `most` radians, same speed.
export function turnToward(vx, vy, dx, dy, most) {
  const now = Math.atan2(vy, vx);
  let off = Math.atan2(dy, dx) - now;
  off -= Math.PI * 2 * Math.round(off / (Math.PI * 2)); // the short way round
  const a = now + Math.max(-most, Math.min(most, off));
  const speed = Math.hypot(vx, vy);
  return [Math.cos(a) * speed, Math.sin(a) * speed];
}

function burst(ctx, b) {
  ctx.flash(b.x, b.y + 0.4, 70);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.spark(b.x + Math.cos(a) * b.blast * 0.6, b.y + Math.sin(a) * b.blast * 0.6, b.color, 0.18);
  }
  ctx.sound(b.x, b.y, "pop", null, true);
  ctx.blast(b, b.blast);
  return "stop";
}

// T-469 (tenth owner: "late levels play themselves"): with these two in hand a hero who only stood and tapped won every
// match from level 35 on. A LANCE loads for a moment before it flies, so it can be jumped; a FIREFLY looks for the rival
// only where light shows it, and only after an aimed shot: one fired in a spray, or by a hero who stays on one spot, flies straight on.
export const LANCE_LOAD = 0.25;
const TWIN_GAP = 0.15; // seconds between the two TWIN shots

export const LEVEL_ARMS = {
  // Two shots ahead, one behind the other: a rival who jumps the first one may come down into the second. (It shot both
  // ways before T-461: then a hero who never turned to the robot won by tapping, and aiming did not matter.)
  twin: {
    fire(ctx, f, w, muzzle) {
      const volley = new Set(); // one shot is one hit on a fighter, also with two bullets
      for (const wait of [0, TWIN_GAP]) {
        const b = Object.assign(ctx.spawnBullet(f, f.facing * w.speed, 0, muzzle.x, muzzle.y), { volley, wait });
        b.mesh.visible = !wait;
      }
      return true;
    },
    bot: { mode: "aim", maxRange: 18, minRank: 0 },
  },

  // A ball that hops along the floor, over crates, and bursts on a rival or when its fuse ends.
  popper: {
    fire(ctx, f, w, muzzle) {
      const b = ctx.spawnBullet(f, f.facing * w.speed, POPPER_UP, muzzle.x, muzzle.y);
      b.mesh.scale.set(2, 2, 2);
      b.bounces = 9;
      b.fuse = w.fuse;
      b.blast = w.blast;
      b.color = w.color;
      return true;
    },
    step(ctx, b, dt, x0, y0) {
      b.vy -= POPPER_GRAVITY * dt;
      const floor = b.vy < 0 ? landing(ctx.surfaces, b.x, y0, b.y) : null;
      if (floor) {
        b.y = floor.y + 0.01;
        b.vy = Math.abs(b.vy) * 0.55;
        ctx.sound(b.x, b.y, "step", null, false);
      } else bounce(b, x0, ctx.map.half, ctx.crates.filter((c) => y0 < c.top)); // it hops on over a crate it landed on
      b.mesh.position.set(b.x, b.y, 0.4);
      b.fuse -= dt;
      const touch = ctx.rivalsOf(b.owner).some((g) => bodyHit(b, g));
      return touch || b.fuse <= 0 ? burst(ctx, b) : "keep";
    },
    hits: () => false, // only the burst hurts
    bot: { mode: "aim", maxRange: 11, minRank: 0, over: true },
  },

  // A ray through every crate, to the wall. It shows its shooter for a long time.
  lance: {
    fire(ctx, f, w, muzzle) {
      const b = ctx.spawnBullet(f, f.facing * w.speed, 0, muzzle.x, muzzle.y);
      b.mesh.scale.x = 11;
      b.mesh.visible = false;
      b.x0 = muzzle.x;
      b.wait = LANCE_LOAD;
      b.loads = true;
      return true;
    },
    step(ctx, b, dt, x0) {
      b.x0 = x0;
      return Math.abs(b.x) > ctx.map.half || b.gone > b.range ? undefined : "keep";
    },
    hits: sweptHit,
    bot: { mode: "aim", maxRange: 30, minRank: 0, through: true },
  },

  // A slow light that follows the nearest rival through floors and crates. It cannot see into a locker, and it turns
  // slowly: a jump at the last moment gets past it.
  firefly: {
    fire(ctx, f, w, muzzle) {
      const b = ctx.spawnBullet(f, f.facing * w.speed, 0, muzzle.x, muzzle.y);
      b.mesh.scale.set(1.6, 1.6, 1.6);
      b.turn = b.spray || b.still || b.camps ? 0 : w.turn;
      b.light = ctx.lights.claim({ color: w.color, intensity: 16, range: 6, decay: 1.4, priority: PRIORITY.surprise, follow: b.mesh, z: 0.6 });
      return true;
    },
    step(ctx, b, dt) {
      const seen = ctx.rivalsOf(b.owner).filter((g) => !g.locker && ctx.shows(g)); // it flies to light: a rival in the dark is safe from it (T-469)
      const at = seen.sort((g, h) => Math.hypot(g.x - b.x, g.y - b.y) - Math.hypot(h.x - b.x, h.y - b.y))[0];
      if (at) [b.vx, b.vy] = turnToward(b.vx, b.vy, at.x - b.x, at.y + BODY_H / 2 - b.y, b.turn * dt);
      return b.gone > b.range || Math.abs(b.x) > ctx.map.half ? "stop" : "keep";
    },
    hits: bodyHit,
    bot: { mode: "aim", maxRange: 24, minRank: 0, through: true },
  },
};
