// Toys: what moves and happens on a world map during a match. The map says which toys it has (rules.js put them there);
// each one is a small part with the same few hooks, and towerWorld.js calls them all through one object:
//   tick(dt, active)        once per step, before the fighters move: lifts, lava, wind
//   steer(f, input, dt)     moves the fighter in place of the feet (water, a slide, a door). Returns null when it does not,
//                           else { jumped, landVy } as stepMove, with busy: true when nothing else may happen to it
//   after(f, input, dt)     once the fighter has moved: what it touched
//   shot(b, dt, x0)         a bullet has moved. Returns "stop" when it ends there
//   state() / apply(s)      for the replay: numbers only
//   reset()                 a new round
// Nothing here draws: the stage (stage.js) reads the public fields.
// Toys cost light or time, never hearts.

import { AIR_ACCEL, BODY_H, JUMP, RUN, WALK, floorUnder } from "../tower/movement.js";

const HOT = 2.2; // seconds that a fighter glows after it touched lava
const SLIDE_MAX = 17, SLIDE_PULL = 20;
const DOOR_SECONDS = 0.34;
export const DOOR_HOLD = 0.15; // how long a person holds up at a door before it opens (the first kids went through by mistake)
export const DOOR_LEAN = 0.72; // how far to the side the stick may be meanwhile: 45 degrees off straight up
export const DOOR_REACH = 1.3; // how near one stands to go through a door (0.95 before T-466: the seventh owner missed it twice)
const SWIM = 6, SWIM_ACCEL = 26, SWIM_SINK = 0.9, STROKE = 10;
export const EAT_SECONDS = 0.26;
const BITE = 1.5; // how far a shot blows the cake away

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => u * u * (3 - 2 * u);

// ---------- lifts ----------
function lifts(map, surfaces, ctx) {
  // Each platform: a floor that moves. A loop lift is a chain of platforms going one way.
  const movers = map.lifts.flatMap((lift) => {
    const make = (offset) => ({ lift, offset, thin: true, mover: true, x0: lift.x - lift.w / 2, x1: lift.x + lift.w / 2, y: lift.y0, py: lift.y0 });
    if (!lift.loop) return [make(lift.phase)];
    const way = lift.y1 - lift.y0 + 5;
    const n = Math.max(2, Math.round(way / lift.gap));
    return Array.from({ length: n }, (_, i) => make(i / n));
  });
  surfaces.stand.push(...movers);
  let t = 0;
  let up = 0; // where the lifts with `flip` are (0 down, 1 up): they move only when a boss throws them (tower/bossTricks.js)
  const place = (m) => {
    const { lift } = m;
    if (lift.flip) return lift.y0 + (lift.y1 - lift.y0) * ease(m.u ?? 0);
    if (lift.loop) {
      const way = lift.y1 - lift.y0 + 5;
      const u = (m.offset + (t * lift.speed) / way) % 1;
      return lift.loop > 0 ? lift.y0 - 0.4 + u * way : lift.y0 - 0.4 + (1 - u) * way;
    }
    const rest = 1.3, ride = (lift.y1 - lift.y0) / lift.speed;
    const u = (m.offset * 2 * (rest + ride) + t) % (2 * (rest + ride));
    const k = u < rest ? 0 : u < rest + ride ? (u - rest) / ride : u < 2 * rest + ride ? 1 : 1 - (u - 2 * rest - ride) / ride;
    return lift.y0 + (lift.y1 - lift.y0) * ease(k);
  };
  const reset = () => {
    t = up = 0;
    for (const m of movers) m.u = 0;
    for (const m of movers) m.y = m.py = place(m);
  };
  reset();
  return {
    movers,
    reset,
    flip: map.lifts.some((l) => l.flip) ? () => { up = 1 - up; } : null,
    tick(dt) {
      t += dt;
      for (const m of movers) if (m.lift.flip) m.u = clamp(m.u + Math.sign(up - m.u) * Math.min(Math.abs(up - m.u), (dt * m.lift.speed) / (m.lift.y1 - m.lift.y0)), 0, 1);
      for (const m of movers) {
        m.py = m.y;
        m.y = place(m);
        const jumped = Math.abs(m.y - m.py) > 1; // the chain starts again at its other end
        if (jumped) m.py = m.y;
        for (const f of ctx.fighters) {
          if (f.mount !== m || f.ko > 0) continue;
          f.mount = null;
          if (jumped) f.onGround = false;
          else {
            f.y = Math.max(m.lift.y0, m.y);
            f.mount = m;
          }
        }
      }
    },
    after(f) {
      f.mount = f.onGround ? movers.find((m) => Math.abs(m.y - f.y) < 0.05 && f.x > m.x0 - 0.35 && f.x < m.x1 + 0.35) ?? null : null;
    },
    state: () => (movers[0]?.lift.flip ? movers[0].u : t),
    apply(s) {
      if (movers[0]?.lift.flip) for (const m of movers) m.u = s;
      else t = s;
      for (const m of movers) m.py = m.y = place(m);
    },
  };
}

// ---------- slides ----------
function rides(map, surfaces, ctx) {
  const list = map.rides.map((r) => {
    const len = Math.hypot(r.bx - r.ax, r.by - r.ay);
    return { ...r, len, dx: (r.bx - r.ax) / len, dy: (r.by - r.ay) / len, dir: Math.sign(r.bx - r.ax) };
  });
  const yAt = (r, x) => r.ay + ((x - r.ax) / (r.bx - r.ax)) * (r.by - r.ay);
  const onto = (f, r, along, speed) => {
    f.ride = { r, along: clamp(along, 0, r.len), speed };
    ctx.onEvent("ride", { team: f.team });
  };
  return {
    list,
    reset() {
      for (const f of ctx.fighters) f.ride = null;
    },
    steer(f, input, dt) {
      if (!f.ride) {
        if (f.climbing || f.locker) return null;
        const r = list.find((o) => {
          const going = f.vx * o.dir > 0.5 || input.moveX * o.dir > 0;
          if (f.onGround) return going && Math.abs(f.x - o.ax) < 0.7 && Math.abs(f.y - o.ay) < 0.1;
          const inside = (f.x - o.ax) * o.dir > 0 && (o.bx - f.x) * o.dir > 1;
          return inside && f.vy < -1 && f.prevY >= yAt(o, f.prevX) - 0.05 && f.y <= yAt(o, f.x) + 0.25; // it lands on the slide
        });
        if (!r) return null;
        onto(f, r, ((f.x - r.ax) * r.dir) / Math.abs(r.dx), Math.max(5, Math.abs(f.vx)));
      }
      const { ride } = f;
      const { r } = ride;
      ride.speed = Math.min(SLIDE_MAX, ride.speed + SLIDE_PULL * dt);
      ride.along += ride.speed * dt;
      const over = ride.along >= r.len;
      const at = Math.min(ride.along, r.len);
      f.x = r.ax + r.dx * at;
      f.y = r.ay + r.dy * at;
      f.vx = r.dx * ride.speed;
      f.vy = 0;
      f.onGround = true;
      f.facing = input.moveX ? Math.sign(input.moveX) : r.dir;
      if (input.jumpEdge) {
        Object.assign(f, { ride: null, vy: JUMP * 0.9, onGround: false, coyote: 0 });
        return { jumped: true, landVy: 0 };
      }
      if (over) {
        f.ride = null;
        f.y = r.by;
      }
      return { jumped: false, landVy: 0 };
    },
  };
}

// ---------- doors ----------
function doors(map, surfaces, ctx) {
  const list = map.doors.map((d) => ({ ...d, open: 0 }));
  for (const d of list) d.other = list.find((o) => o.x === d.to.x && o.y === d.to.y);
  return {
    list,
    reset() {
      for (const f of ctx.fighters) f.door = null;
      for (const d of list) d.open = 0;
    },
    tick(dt) {
      for (const d of list) d.open = Math.max(0, d.open - dt * 1.6);
    },
    steer(f, input, dt) {
      if (f.door) {
        const go = f.door;
        go.t += dt;
        if (input.upClimbs && !input.up) f.doorHold = 0; // let go on the way: a new hold after it opens the next door
        f.safe = Math.max(f.safe, 0.05);
        if (!go.there && go.t > DOOR_SECONDS / 2) {
          go.there = true;
          const { x, y } = go.door.other;
          Object.assign(f, { x, y, prevX: x, prevY: y, vx: 0, vy: 0, onGround: true });
          go.door.other.open = 1;
          ctx.sound(x, y, "door", f, true);
        }
        if (go.t >= DOOR_SECONDS) f.door = null;
        return { jumped: false, landVy: 0, busy: true };
      }
      const door = list.find((d) => Math.abs(d.x - f.x) < DOOR_REACH && Math.abs(d.y - f.y) < 0.1);
      if (input.upClimbs) {
        // A person holds up at a door for DOOR_HOLD s. The thumb may lean (DOOR_LEAN): asking for straight up shut the doors on
        // Razvan's phone (2026-12-28). A thumb that slides up while it runs leans more, and goes past.
        // After a door up must be let go first (doorHold below 0), or the door would take one straight back.
        const hold = f.doorHold ?? 0;
        const asks = input.up && door && Math.abs(input.moveX) <= DOOR_LEAN && f.onGround && !f.climbing && !f.locker;
        f.doorHold = !input.up ? 0 : hold < 0 ? hold : asks ? hold + dt : 0;
        if (f.doorHold <= 0) return null;
        if (f.doorHold < DOOR_HOLD) {
          f.vx = 0; // the feet wait, so a leaning thumb does not walk one past the door
          door.open = Math.max(door.open, 0.5); // it answers at once
          return { jumped: false, landVy: 0, busy: true };
        }
      } else if (!input.up || f.prevUp || !f.onGround || f.climbing || f.locker || !door) return null;
      f.door = { door, t: 0, there: false };
      f.doorHold = -1;
      f.vx = 0;
      door.open = 1;
      ctx.sound(f.x, f.y, "door", f, false);
      ctx.onEvent("door", { team: f.team });
      return { jumped: false, landVy: 0, busy: true };
    },
    state: () => list.map((d) => d.open),
    apply: (s) => list.forEach((d, i) => { d.open = s[i]; }),
  };
}

// ---------- lava ----------
export function lavaAt(lava, t) {
  const { low, high, calm, warn, rise, stay, fall } = lava;
  const u = t % (calm + warn + rise + stay + fall);
  if (u < calm) return { y: low, warn: 0 };
  if (u < calm + warn) return { y: low, warn: (u - calm) / warn };
  if (u < calm + warn + rise) return { y: low + (high - low) * ease((u - calm - warn) / rise), warn: 1 };
  if (u < calm + warn + rise + stay) return { y: high, warn: 0 };
  return { y: high + (low - high) * ease((u - calm - warn - rise - stay) / fall), warn: 0 };
}

function lava(map, surfaces, ctx) {
  let t = 0;
  const self = {
    y: map.lava.low, warn: 0,
    reset() {
      t = 0;
      Object.assign(self, lavaAt(map.lava, 0));
      for (const f of ctx.fighters) f.hot = 0;
    },
    tick(dt, active) {
      if (!active) return;
      const before = self.warn;
      t += dt;
      Object.assign(self, lavaAt(map.lava, t));
      if (before === 0 && self.warn > 0) ctx.onEvent("toy", { name: "lava" });
    },
    after(f, _input, dt) {
      f.hot = Math.max(0, (f.hot ?? 0) - dt);
      if (f.y > self.y - 0.1) return;
      if (f.locker) ctx.leaveLocker(f);
      // Out it goes, high up, and it glows: everybody sees it.
      Object.assign(f, { y: self.y, vy: 19, onGround: false, climbing: null, coyote: 0, hot: HOT });
      f.reveal = Math.max(f.reveal, HOT);
      ctx.sound(f.x, f.y, "sizzle", f, true);
      ctx.onEvent("toy", { name: "burn", team: f.team, x: f.x, y: self.y });
      ctx.lights.claim({ x: f.x, y: f.y + 1, z: 1.4, color: "#ff8a3c", intensity: 30, range: 8, decay: 1.4, life: 0.8, fade: 0.8, priority: 2 });
    },
    // True when a floor is under lava now or in the next `ahead` seconds.
    floods: (y, ahead = 0) => y < Math.max(self.y, lavaAt(map.lava, t + ahead).y) + 0.3,
    state: () => [self.y, self.warn],
    apply: ([y, warn]) => Object.assign(self, { y, warn }),
  };
  return self;
}

// ---------- cake ----------
function cake(map, surfaces, ctx) {
  const list = map.blocks.map((b, id) => ({ ...b, id, block: true, gone: false, bite: 0 }));
  const ground = surfaces.solids, stand = surfaces.stand, shotBoxes = ctx.crates;
  const tops = new Map(list.map((b) => [b, { x0: b.x0, x1: b.x1, y: b.y1, thin: false }]));
  const fill = () => {
    surfaces.solids = [...ground, ...list.filter((b) => !b.gone)];
    surfaces.stand = [...stand, ...list.filter((b) => !b.gone).map((b) => tops.get(b))];
  };
  const crumbs = []; // blocks that went away on this step, for the stage
  function eat(b, f, how) {
    if (b.gone) return;
    b.gone = true;
    crumbs.push({ b, how });
    ctx.sound((b.x0 + b.x1) / 2, b.y0, "munch", f, false);
    ctx.onEvent("toy", { name: how, team: f?.team, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
    fill();
  }
  fill();
  return {
    list, crumbs, shotBoxes,
    reset() {
      for (const b of list) Object.assign(b, { gone: false, bite: 0 });
      crumbs.length = 0;
      fill();
    },
    after(f, input, dt) {
      f.eating = false;
      if (f.climbing || f.locker) return;
      const dir = Math.sign(input.moveX);
      const mid = f.y + BODY_H / 2;
      const side = dir && f.blocked && list.find((b) => !b.gone && mid > b.y0 && mid < b.y1 && (dir > 0 ? Math.abs(b.x0 - f.x) < 0.7 : Math.abs(b.x1 - f.x) < 0.7));
      if (side) {
        f.eating = true;
        side.bite += dt / EAT_SECONDS;
        if (side.bite >= 1) eat(side, f, "eat");
      }
      // A head that bumps into cake from below eats it too.
      const head = f.y + BODY_H;
      const above = !f.onGround && list.find((b) => !b.gone && Math.abs(b.y0 - head) < 0.08 && f.x > b.x0 && f.x < b.x1);
      if (above) eat(above, f, "eat");
    },
    shot(b) {
      const met = list.find((k) => !k.gone && b.x > k.x0 && b.x < k.x1 && b.y > k.y0 && b.y < k.y1);
      if (!met) return undefined;
      for (const k of list) {
        const dx = Math.max(k.x0 - b.x, 0, b.x - k.x1), dy = Math.max(k.y0 - b.y, 0, b.y - k.y1);
        if (!k.gone && Math.hypot(dx, dy) < BITE - 0.75) eat(k, b.owner, "blast");
      }
      return "stop";
    },
    state: () => list.reduce((s, b) => s + (b.gone ? "0" : "1"), ""),
    apply(s) {
      list.forEach((b, i) => { b.gone = s[i] === "0"; });
    },
  };
}

// ---------- wind ----------
function wind(map, surfaces, ctx) {
  const { speed, calm, blow } = map.wind;
  let t = 0;
  const self = {
    now: 0, next: 0,
    reset() {
      t = calm - 2;
      self.now = self.next = surfaces.env.wind = 0;
    },
    tick(dt, active) {
      if (!active) return;
      t += dt;
      const round = calm + blow;
      const u = t % round;
      const dir = Math.floor(t / round) % 2 ? -1 : 1;
      const was = self.next;
      self.next = u > calm - 1.2 ? dir : 0; // leaves fly before it blows
      if (!was && self.next) ctx.onEvent("toy", { name: "gust" });
      const w = (u - calm) / blow;
      self.now = w > 0 ? dir * Math.min(1, w * 6, (1 - w) * 5) : 0;
      surfaces.env.wind = self.now * speed;
    },
    shot(b, dt) {
      b.x += self.now * speed * 0.7 * dt;
      return undefined;
    },
    state: () => [self.now, self.next],
    apply: ([now, next]) => Object.assign(self, { now, next }),
  };
  return self;
}

// ---------- out below, in above ----------
const fall = (map, surfaces, ctx) => ({
  after(f) {
    if (f.y > -6) return;
    const x = clamp(f.x, 3 - map.half, map.half - 3);
    Object.assign(f, { x, y: map.top + 5, prevX: x, prevY: map.top + 5, vy: -8, fell: 1.2 });
    ctx.sound(x, map.top, "fall", f, true);
    ctx.onEvent("toy", { name: "fall", team: f.team });
  },
});

// ---------- the sides join ----------
const wrap = (map, surfaces, ctx) => ({
  after(f) {
    if (Math.abs(f.x) <= map.half) return;
    const by = Math.sign(f.x) * 2 * map.half;
    f.x -= by;
    f.prevX -= by;
    ctx.onEvent("toy", { name: "loop", team: f.team, x: f.x, y: f.y });
  },
  shot(b) {
    if (Math.abs(b.x) <= map.half) return undefined;
    const by = Math.sign(b.x) * 2 * map.half;
    b.x -= by;
    b.prevX -= by;
    if (b.from != null) b.from -= by;
    b.wraps = (b.wraps ?? 0) + 1;
    return b.wraps > 1 ? "stop" : undefined;
  },
});

// ---------- floors that light up ----------
export const TILE = 1.06;
function tiles(map, surfaces, ctx) {
  const lit = new Map(); // "floor:tile" -> { x, y, t, team }
  return {
    lit,
    reset: () => lit.clear(),
    tick(dt) {
      for (const [key, k] of lit) if ((k.t -= dt) <= 0) lit.delete(key);
    },
    after(f) {
      if (!f.onGround || f.ko > 0) return;
      const s = floorUnder(surfaces, f.x, f.y);
      if (!s) return;
      const i = Math.floor((clamp(f.x, s.x0, s.x1 - 0.01) - s.x0) / TILE);
      const key = `${s.x0}:${s.y}:${i}`;
      if (!lit.has(key)) ctx.onEvent("toy", { name: "tile", team: f.team, x: f.x });
      lit.set(key, { x: s.x0 + (i + 0.5) * TILE, w: Math.min(TILE, s.x1 - s.x0 - i * TILE), y: s.y, t: 1.4, team: f.team });
    },
    state: () => [...lit].map(([key, k]) => [key, { ...k }]),
    apply(s) {
      lit.clear();
      for (const [key, k] of s) lit.set(key, k);
    },
  };
}

// ---------- mushrooms ----------
function pads(map, surfaces) {
  const list = map.pads.map((p) => ({ ...p, y: p.cap, thin: true, pad: true, squash: 0 }));
  surfaces.stand.push(...list);
  return {
    list,
    tick(dt) {
      for (const p of list) p.squash = Math.max(0, p.squash - dt * 2.2);
    },
    reset() {
      for (const p of list) p.squash = 0;
    },
    state: () => list.map((p) => p.squash),
    apply: (s) => list.forEach((p, i) => { p.squash = s[i]; }),
  };
}

// ---------- water ----------
function swim(map, surfaces, ctx) {
  const boxes = () => [...surfaces.solids, ...surfaces.crates];
  const W = 0.45;
  const inside = (x, y) => boxes().find((b) => x + W > b.x0 && x - W < b.x1 && y + BODY_H > b.y0 && y < b.y1);
  return {
    steer(f, input, dt) {
      if (f.locker) return null;
      const upDown = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      const speed = f.speed ?? 1;
      const slow = Math.abs(input.moveX) < 0.6 ? WALK / RUN : 1;
      const wantX = Math.sign(input.moveX) * SWIM * speed * slow;
      const wantY = upDown * SWIM * 0.85 * speed - (upDown ? 0 : f.onGround ? 0 : SWIM_SINK);
      const to = (v, want) => v + clamp(want - v, -SWIM_ACCEL * dt, SWIM_ACCEL * dt);
      f.vx = to(f.vx, wantX);
      f.vy = to(f.vy, wantY);
      if (input.moveX) f.facing = Math.sign(input.moveX);
      let jumped = false;
      if (input.jumpEdge && (f.stroke ?? 0) <= 0) { // a strong stroke: a burst the way the stick points, or up
        const len = Math.hypot(input.moveX, upDown);
        if (len > 0.3) {
          f.vx = (input.moveX / len) * STROKE * 1.15;
          f.vy = (upDown / len) * STROKE;
        } else f.vy = STROKE;
        f.stroke = 0.7;
        jumped = true;
      }
      f.stroke = Math.max(0, (f.stroke ?? 0) - dt);
      const most = map.half - 0.6;
      f.x = clamp(f.x + f.vx * dt, -most, most);
      f.blocked = false;
      let b = inside(f.x, f.y + 0.02);
      if (b) {
        f.x = f.prevX;
        b = inside(f.x + Math.sign(f.vx) * 0.12, f.y + 0.02);
        f.vx = 0;
        f.blocked = true;
      }
      const wasUp = !f.onGround;
      f.y += f.vy * dt;
      f.onGround = false;
      const c = inside(f.x, f.y);
      if (c) {
        if (f.vy <= 0) {
          f.y = c.y1;
          f.onGround = upDown <= 0;
        } else f.y = c.y0 - BODY_H - 0.001;
        f.vy = 0;
      }
      if (f.y > map.top - BODY_H - 0.4) {
        f.y = map.top - BODY_H - 0.4;
        f.vy = Math.min(0, f.vy);
      }
      return { jumped, landVy: 0, touched: wasUp && f.onGround };
    },
    shot(s, dt) {
      s.x -= s.vx * dt * 0.28; // the water holds a shot back
      s.gone -= Math.abs(s.vx) * dt * 0.28;
      return undefined;
    },
  };
}

const PARTS = [
  ["lifts", lifts, (m) => m.lifts.length], ["pads", pads, (m) => m.pads.length], ["doors", doors, (m) => m.doors.length],
  ["rides", rides, (m) => m.rides.length], ["swim", swim, (m) => m.swim], ["lava", lava, (m) => m.lava],
  ["cake", cake, (m) => m.blocks.length], ["wind", wind, (m) => m.wind], ["fall", fall, (m) => m.fall],
  ["wrap", wrap, (m) => m.env.wrap], ["tiles", tiles, (m) => m.tiles],
];

// All toys of a map as one. ctx: the module context of towerWorld.js.
export function createToys(map, surfaces, ctx) {
  Object.assign(surfaces.env, map.env);
  const parts = PARTS.filter(([, , has]) => has(map)).map(([name, make]) => [name, make(map, surfaces, ctx)]);
  const all = parts.map(([, p]) => p);
  const having = (hook) => all.filter((p) => p[hook]);
  const [ticks, steers, afters, shots, resets] = ["tick", "steer", "after", "shot", "reset"].map(having);
  const keeps = parts.filter(([, p]) => p.state);
  return {
    ...Object.fromEntries(parts),
    tick(dt, active) {
      for (const p of ticks) p.tick(dt, active);
    },
    steer(f, input, dt) {
      for (const p of steers) {
        const out = p.steer(f, input, dt);
        if (out) return out;
      }
      return null;
    },
    after(f, input, dt) {
      for (const p of afters) p.after(f, input, dt);
    },
    // A fighter landed on something that throws.
    threw(f, floor) {
      if (floor.pad) floor.squash = 1;
      ctx.sound(f.x, f.y, "boing", f, true);
      ctx.onEvent("toy", { name: "boing", team: f.team, x: f.x, y: f.y });
    },
    shot(b, dt, x0) {
      for (const p of shots) if (p.shot(b, dt, x0) === "stop") return "stop";
      return undefined;
    },
    reset() {
      for (const f of ctx.fighters) f.mount = null;
      for (const p of resets) p.reset();
    },
    state: () => (keeps.length ? Object.fromEntries(keeps.map(([name, p]) => [name, p.state()])) : null),
    apply(s) {
      if (s) for (const [name, p] of keeps) if (s[name] !== undefined) p.apply(s[name]);
    },
  };
}

export { AIR_ACCEL };
