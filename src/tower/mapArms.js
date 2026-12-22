// Map weapons (DD 4, DD 5): BOUNCER (TOWER), PUNCH (DEPOT), PLUMB (SPIRE), all lime. Imports nothing from towerWorld.js.
// An entry, keyed by weapon id (towerData.js WEAPONS):
// {
//   model(group, helpers),                      builds the weapon mesh into `group`
//   fire?(ctx, f, w, muzzle) -> true if handled, spawns its own bullets (ctx.spawnBullet)
//   step?(ctx, b, dt, x0, y0) -> "keep" | undefined, after the bullet moved (never "stop": on "stop" towerWorld.js
//                                skips the lamp, surprise and secret hooks for that frame)
//   hits?(b, g) -> bool,                         replaces the default fighter hit test
//   bot: { mode: "aim" | "vertical", maxRange, minRank },
// }
// The rules are the pure functions below (bounce, pierce, verticalHit, boltEnd), so Node tests can call them.

const LIME = "#a6e05a";
// The fighter box of towerWorld.js (BODY_HALF, BODY_H).
const BODY_HALF = 0.55, BODY_H = 1.9;
// A PLUMB bolt hits a fighter whose x is this close to the bolt (P8).
export const COLUMN = 0.75;
const SHAKE_S = 0.25;

// The default fighter hit test, but never the owner (P7: a BOUNCER shot that comes back passes its owner). `b.from` is
// set on the first step of a shot: it meets everybody between there and b.x.
export function bodyHit(b, g) {
  const meets = Math.abs(b.x - g.x) < BODY_HALF || (b.from != null && (g.x - b.from) * (b.x - g.x) >= 0);
  return g !== b.owner && meets && b.y > g.y && b.y < g.y + BODY_H;
}

// The crate stacks the bullet's path from x0 to b.x went into this frame, nearest first.
function cratesOnPath(b, x0, crates) {
  return crates
    .filter((c) => b.y > c.y0 && b.y < c.y1 && Math.min(x0, b.x) < c.x1 && Math.max(x0, b.x) > c.x0)
    .sort((c, d) => Math.abs((c.x0 + c.x1) / 2 - x0) - Math.abs((d.x0 + d.x1) / 2 - x0));
}

// BOUNCER: while `b.bounces` is above 0, an outer wall or a crate side sends the bullet back. It is pushed out to the
// edge it met and `vx` flips. Returns the bounce point, or null.
export function bounce(b, x0, half, crates) {
  if (!(b.bounces > 0)) return null;
  const crate = cratesOnPath(b, x0, crates)[0];
  let edge = null;
  if (crate) edge = b.vx > 0 ? crate.x0 : crate.x1;
  else if (Math.abs(b.x) > half) edge = Math.sign(b.x) * half;
  if (edge === null) return null;
  b.x = edge;
  b.vx = -b.vx;
  b.bounces -= 1;
  return { x: edge, y: b.y };
}

// PUNCH: the bullet passes `b.pierce` crate stacks, counted per crate id in `b.pierced`, and stops at the next one.
// Returns { rule: "keep" while it is inside a pierced stack, else undefined, crates: the stacks it went into for the
// first time this frame }. At a stack it cannot pass the rule is undefined: the bullet is already inside that stack
// (a step is 0.3, a stack is 1.1 wide), so the default crate test ends it after the lamp and surprise hooks ran.
export function pierce(b, x0, crates) {
  const fresh = [];
  let rule;
  for (const c of cratesOnPath(b, x0, crates)) {
    if (b.pierced.has(c.id)) {
      rule = "keep";
    } else if (b.pierce > 0) {
      b.pierce -= 1;
      b.pierced.add(c.id);
      fresh.push(c);
      rule = "keep";
    } else {
      return { rule: undefined, crates: fresh };
    }
  }
  return { rule, crates: fresh };
}

// PLUMB: a vertical bolt that moved from y0 to b.y hits a fighter within COLUMN of its x whose body it crossed.
export function verticalHit(b, g, y0 = b.y) {
  if (g === b.owner || Math.abs(b.x - g.x) > COLUMN) return false;
  return Math.min(y0, b.y) < g.y + BODY_H && Math.max(y0, b.y) > g.y;
}

// A bolt ends past its range (counted along its path in b.gone) or out of the tower at the bottom or the top.
export function boltEnd(b, top) {
  return b.gone > b.range || b.y < -1 || b.y > top + 1;
}

// The floors a vertical bolt at x crossed going from y0 to y1.
export function floorsCrossed(floors, x, y0, y1) {
  const lo = Math.min(y0, y1), hi = Math.max(y0, y1);
  return floors.filter((f) => f.y > lo && f.y <= hi && x >= f.x0 && x <= f.x1);
}

// A short side-to-side shake of a crate stack, run by its meshes' own render callback (the arms have no update hook).
// It runs on ctx.clock(), so it stops in pause. The clock goes back to 0 at each round reset: a clock before the
// start or SHAKE_S past it ends the shake, so the offset stays within 0.06. The end puts baseX back.
// While a shake runs, mapArms owns the crate mesh's position.x and onBeforeRender. Another module that sets
// onBeforeRender on a crate mesh must chain the one it finds, never replace it. The shake chains the callback it
// found, calls it after its own, and puts it back at the end only if its own callback is still the mesh's; if another
// module chained it, it stays in that chain and only calls on. A new shake while one runs only moves the start.
function shakeCrate(ctx, crate) {
  const start = ctx.clock();
  for (const mesh of crate.meshes) {
    if (mesh.userData.shake) {
      mesh.userData.shake.start = start;
      continue;
    }
    const shake = { start, baseX: mesh.position.x };
    mesh.userData.shake = shake;
    const prev = mesh.onBeforeRender;
    const own = (...args) => {
      if (mesh.userData.shake === shake) {
        const t = ctx.clock() - shake.start;
        if (t >= 0 && t < SHAKE_S) {
          const left = SHAKE_S - t;
          mesh.position.x = shake.baseX + Math.sin(left * 250) * 0.06 * (left / SHAKE_S);
        } else {
          mesh.position.x = shake.baseX;
          delete mesh.userData.shake;
          if (mesh.onBeforeRender === own) mesh.onBeforeRender = prev;
        }
      }
      prev.apply(mesh, args);
    };
    mesh.onBeforeRender = own;
  }
}

export const ARMS = {
  bouncer: {
    model(group, { box, barrel, color, metal }) {
      box(0.1, 0.2, 0.1, metal, -0.1, -0.1, 0, group);
      box(0.3, 0.14, 0.12, color, 0, 0, 0, group);
      barrel(0.05, 0.3, metal, 0.28, 0, group);
      // A coil spring and a wide cup at the muzzle: it springs back.
      for (const x of [0.2, 0.27, 0.34]) barrel(0.085, 0.025, color, x, 0, group);
      barrel(0.05, 0.1, color, 0.47, 0, group, 0.12);
    },
    fire(ctx, f, w, muzzle) {
      const b = ctx.spawnBullet(f, f.facing * w.speed, 0, muzzle.x, muzzle.y);
      b.bounces = w.bounces;
      return true;
    },
    step(ctx, b, dt, x0) {
      const at = bounce(b, x0, ctx.map.half, ctx.crates);
      if (!at) return undefined;
      // towerWorld.js set the mesh before this step: move it out of the crate or the wall too.
      b.mesh.position.x = b.x;
      ctx.spark(at.x, at.y, LIME);
      ctx.onEvent("bounce", { x: at.x, y: at.y, team: b.owner.team });
      return "keep";
    },
    hits: bodyHit,
    bot: { mode: "aim", maxRange: 34, minRank: 0 },
  },

  punch: {
    model(group, { box, color, metal }) {
      box(0.1, 0.2, 0.1, metal, -0.12, -0.1, 0, group);
      box(0.34, 0.16, 0.14, metal, 0.02, 0, 0, group);
      // A big square fist with three knuckles.
      box(0.2, 0.26, 0.2, color, 0.29, 0, 0, group);
      for (const y of [-0.08, 0, 0.08]) box(0.05, 0.06, 0.16, color, 0.41, y, 0, group);
    },
    fire(ctx, f, w, muzzle) {
      const b = ctx.spawnBullet(f, f.facing * w.speed, 0, muzzle.x, muzzle.y);
      b.pierce = w.pierce;
      b.pierced = new Set();
      return true;
    },
    step(ctx, b, dt, x0) {
      const { rule, crates } = pierce(b, x0, ctx.crates);
      for (const c of crates) {
        shakeCrate(ctx, c);
        const x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2;
        ctx.sound(x, y, "pierce", null, false);
        ctx.onEvent("pierce", { x, y, team: b.owner.team, crate: c.id });
      }
      return rule;
    },
    bot: { mode: "aim", maxRange: 20, minRank: 0 },
  },

  plumb: {
    model(group, { box, barrel, color, metal }) {
      box(0.1, 0.2, 0.1, metal, -0.1, -0.1, 0, group);
      box(0.26, 0.12, 0.12, metal, 0.02, 0, 0, group);
      // An upright rod with a point at each end: it shoots up and down.
      box(0.08, 0.5, 0.08, color, 0.2, 0, 0, group);
      barrel(0.07, 0.12, color, 0.2, 0.31, group, 0).rotation.z = 0;
      barrel(0.07, 0.12, color, 0.2, -0.31, group, 0).rotation.z = Math.PI;
    },
    // Two bolts from the muzzle, one straight up and one straight down, never the default pellets. They share one
    // `shot`, so at point-blank range one shot hits a fighter once, not with both bolts.
    fire(ctx, f, w, muzzle) {
      const shot = { hit: [] };
      for (const dir of [1, -1]) {
        const b = ctx.spawnBullet(f, 0, dir * w.speed, muzzle.x, muzzle.y);
        b.mesh.scale.set(1, 2.4, 1);
        b.y0 = muzzle.y;
        b.shot = shot;
      }
      return true;
    },
    // Through floors and crates ("keep"), with an unlit spark at each floor crossed. On its last frame it returns
    // undefined, so the fighter hit test still runs and the default range and exit tests end it.
    step(ctx, b, dt, x0, y0) {
      b.y0 = y0;
      for (const f of floorsCrossed(ctx.map.floors, b.x, y0, b.y)) ctx.spark(b.x, f.y, LIME);
      return boltEnd(b, ctx.map.top) ? undefined : "keep";
    },
    // towerWorld.js counts a true answer as a hit, so the shot keeps it here and the twin bolt skips that fighter.
    hits(b, g) {
      if (b.shot.hit.includes(g) || !verticalHit(b, g, b.y0)) return false;
      b.shot.hit.push(g);
      return true;
    },
    bot: { mode: "vertical", maxRange: 12.5, minRank: 2 },
  },
};
