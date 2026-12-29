// The superpowers in the match (harness/design/hero-hall.md): what each hero of src/config/powers.js really does. The world
// (towerWorld.js) makes one for the player, asks it every tick, and gives it its `ctx` object. Without a power (a robot,
// the lab, the seeded tests) nothing here runs.
// A move has: start(m) once at a press; steer(m, input, dt) true while it moves the hero itself; tick(m, dt) every tick
// while it runs, false when it is over; stops(m, b) true for a rival's shot that it takes away.
// m: { f, value, t (seconds since the press), ctx, prop(name) }. A prop is a drawn part; it is made once, before the match, so no
// power builds a shader in the middle of it.

import * as THREE from "three";
import { COLORS } from "../theme/tokens.js";
import { BODY_H, MAX_FALL, RUN, floorUnder, stepMove } from "./movement.js";
import { PRIORITY } from "./lightPool.js";
import { turnToward } from "./levelArms.js";
import { EV } from "../hero/lantern/rigState.js";
import { heroTint } from "../hero/championPowers.js";

const HIT_CHARGE = 0.1; // a hit on a rival fills the ring by this much
const ROUND_CHARGE = 0.35; // a round starts with at least this much
const SHIELD_R = 1.55;
const SLAM_UP = 0.24, SLAM_JUMP = 11, SLAM_LEVEL = 2.6;
const DASH_SPEED = 32;
const RING_OUT = 17, RING_BACK = 21, RING_R = 0.6;
const STAR_SPEED = 13, STAR_RANGE = 12, STAR_TURN = 2.2;
const SLEEP_R = 7;
const TEETH_SPEED = 15, TEETH_R = 0.85, TEETH_EAT = 1.3, TEETH_CHEW = 0.32; // m a second, how near they bite, how near they eat shots, s they stay shut
const HOLE_AT = 3, HOLE_PULL = 9, HOLE_SPEED = 5, HOLE_EATS = 2.4;

const HUSH_NEAR = 3.2; // how far the light reaches when he comes back
const CAPS_MOST = 8, CAPS_FOR = 6, CAP_GAP = 1.7, CAP_NEAR = 1.15; // drawn at most, seconds they stand, units apart, how near a rival pops one

// The highest floor under a point, however far down.
const floorBelow = (surfaces, x, y) => surfaces.stand.reduce((best, s) => (s.y <= y && x >= s.x0 && x <= s.x1 && !(best?.y >= s.y) ? s : best), null);
const middle = (g) => g.y + BODY_H / 2;
const meets = (g, x, y, r) => Math.abs(g.x - x) < 0.55 + r && y > g.y - r && y < g.y + BODY_H + r;

// How near the way (x0, y0) -> (x1, y1) of one tick comes to a point.
export function wayTo(x0, y0, x1, y1, x, y) {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const k = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x0 + dx * k - x, y0 + dy * k - y);
}

function starShape(points = 5, inner = 0.45) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 ? inner : 1;
    shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(shape);
}
const starProps = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`star${i}`, [starShape, 1]]));
// One jaw, seen from the front: a flat half disc of gum, or its row of pointed teeth under it. up: 1 the upper, -1 the lower.
const jaw = (up) => {
  const shape = new THREE.Shape();
  shape.moveTo(-1, 0);
  shape.absarc(0, 0, 1, Math.PI, 0, up > 0);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 20);
};
const teeth = (up, n = 6) => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.92, up * 0.18);
  shape.lineTo(0.92, up * 0.18);
  for (let i = n - 1; i >= 0; i -= 1) {
    shape.lineTo(-0.92 + ((i + 0.5) * 1.84) / n, -up * 0.42);
    shape.lineTo(-0.92 + (i * 1.84) / n, up * 0.1);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape).translate(0, 0, 0.1); // before the gum
};
const ball = () => new THREE.SphereGeometry(1, 24, 16);
const ring = (tube) => new THREE.TorusGeometry(1, tube, 8, 40);

// Hush's smile alone: a wide thin moon.
function smileShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-1, 0.2);
  shape.quadraticCurveTo(0, -0.35, 1, 0.2);
  shape.quadraticCurveTo(0, -1.2, -1, 0.2);
  return new THREE.ShapeGeometry(shape, 16);
}

export const MOVES = {
  dot: {
    lasts: true,
    k: { r: SHIELD_R, glow: 18 },
    props: { bubble: [ball, 0.16], rim: [() => ring(0.035), 0.95] },
    start(m) {
      m.light = m.glow(m.k.glow, 7);
    },
    tick(m) {
      const left = m.value - m.t;
      if (left <= 0) return false;
      m.f.safe = 0.05;
      m.f.reveal = Math.max(m.f.reveal, 0.1);
      const grow = Math.min(1, m.t * 8) * (left < 0.6 ? 0.92 + 0.08 * Math.sin(m.t * 40) : 1 + 0.02 * Math.sin(m.t * 9));
      for (const name of ["bubble", "rim"]) m.prop(name).at(0, BODY_H / 2, m.k.r * grow);
      return true;
    },
    stops: (m, b, x0, y0) => wayTo(x0, y0, b.x, b.y, m.f.x, middle(m.f)) < m.k.r,
  },

  clunk: {
    k: { jump: SLAM_JUMP, level: SLAM_LEVEL, flash: 90, kick: 0.5, size: 1 },
    props: { wave: [() => ring(0.07), 0.9], tail: [ball, 0.45] },
    start(m) {
      const { f } = m;
      f.climbing = null;
      f.vy = m.k.jump;
      f.onGround = false;
      f.coyote = 0;
      m.boom = null;
    },
    steer(m, input, dt) {
      if (m.boom) return false;
      const { f, ctx } = m;
      if (m.t > SLAM_UP) f.vy = -MAX_FALL;
      stepMove(f, { moveX: input.moveX, jumpEdge: false }, ctx.surfaces, dt);
      if ((f.onGround && m.t > SLAM_UP) || m.t > 1.4) {
        m.boom = { x: f.x, y: f.y, t: 0 };
        f.ev |= EV.land;
        ctx.flash(f.x, f.y + 0.6, m.k.flash);
        ctx.sound(f.x, f.y, "pop", f, true);
        ctx.kick(m.k.kick);
        for (const s of [-1, 1]) for (let i = 1; i <= 4; i += 1) ctx.spark(f.x + (s * i * m.value) / 4, f.y + 0.3, m.tint, 0.18 - i * 0.03);
        for (const g of ctx.rivalsOf(f)) {
          if (Math.abs(g.x - f.x) > m.value || Math.abs(g.y - f.y) > m.k.level) continue;
          g.climbing = null;
          g.vy = 7;
          g.onGround = false;
          ctx.hit(g, Math.sign(g.x - f.x) || f.facing, "power");
        }
      }
      return true;
    },
    tick(m, dt) {
      if (!m.boom) {
        m.f.safe = 0.05;
        m.prop("tail").at(0, BODY_H * (m.t > SLAM_UP ? 1.2 : 0.4), 0.7 * m.k.size, (m.t > SLAM_UP ? 1.7 : 0.8) * m.k.size);
        return true;
      }
      m.boom.t += dt;
      const u = m.boom.t / 0.35;
      if (u >= 1) return false;
      m.prop("tail").hide();
      m.prop("wave").put(m.boom.x, m.boom.y + 0.15, m.value * (1 - (1 - u) ** 2), (0.5 * (1 - u) + 0.05) * m.k.size);
      return true;
    },
  },

  zip: {
    k: { speed: DASH_SPEED, glow: 30, size: 1 },
    props: Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`tail${i}`, [ball, 0.6 - i * 0.08]])),
    start(m) {
      const { f } = m;
      f.climbing = null;
      m.dir = f.facing;
      m.way = 0;
      m.met = new Set();
      m.trail = Array.from({ length: 6 }, () => ({ x: f.x, y: middle(f) }));
      m.light = m.glow(m.k.glow, 7);
    },
    steer(m, _input, dt) {
      if (m.way >= m.value) return false;
      const { f, ctx } = m;
      const x0 = f.x;
      const most = ctx.surfaces.half - 0.6;
      f.x = Math.min(most, Math.max(-most, f.x + m.dir * m.k.speed * dt));
      f.vx = m.dir * RUN;
      f.vy = 0;
      f.facing = m.dir;
      m.way = Math.abs(f.x) >= most ? m.value : m.way + m.k.speed * dt;
      for (const g of ctx.rivalsOf(f)) {
        if (m.met.has(g) || Math.abs(g.y - f.y) > 1.6 || g.x < Math.min(x0, f.x) - 0.8 || g.x > Math.max(x0, f.x) + 0.8) continue;
        m.met.add(g);
        ctx.hit(g, m.dir, "power");
      }
      f.onGround = Boolean(floorUnder(ctx.surfaces, f.x, f.y));
      return true;
    },
    tick(m) {
      const dashing = m.way < m.value;
      if (dashing) m.f.safe = 0.12; // a moment longer than the dash
      m.trail.pop();
      m.trail.unshift({ x: m.f.x, y: middle(m.f) });
      m.after = dashing ? 0 : (m.after ?? 0) + 1;
      if (m.after > 6) return false;
      m.trail.forEach((p, i) => (i < m.after ? m.prop(`tail${i}`).hide() : m.prop(`tail${i}`).put(p.x, p.y, (0.95 - i * 0.12) * m.k.size)));
      return true;
    },
  },

  hoop: {
    k: { out: RING_OUT, back: RING_BACK, r: RING_R },
    props: { ring: [() => ring(0.2), 1] },
    start(m) {
      const { f, ctx } = m;
      Object.assign(m, { x: f.x, y: middle(f), dir: f.facing, way: 0, back: false, met: new Set() });
      m.light = ctx.lights.claim({ color: m.tint, intensity: 16, range: 6, decay: 1.4, priority: PRIORITY.surprise, follow: m.prop("ring").mesh, z: 0.8 });
    },
    tick(m, dt) {
      const { f, ctx } = m;
      if (!m.back) {
        m.x += m.dir * m.k.out * dt;
        m.way += m.k.out * dt;
        if (m.way >= m.value || Math.abs(m.x) > ctx.map.half - m.k.r) {
          m.back = true;
        }
      } else {
        const [dx, dy] = [f.x - m.x, middle(f) - m.y];
        const far = Math.hypot(dx, dy);
        if (far < 0.9 || m.t > 5) {
          if (far < 0.9) ctx.spark(f.x, middle(f), m.tint, 0.15);
          return false;
        }
        m.x += (dx / far) * m.k.back * dt;
        m.y += (dy / far) * m.k.back * dt;
      }
      for (const g of ctx.rivalsOf(f)) {
        if (m.met.has(g) || !meets(g, m.x, m.y, m.k.r)) continue;
        m.met.add(g);
        ctx.hit(g, m.back ? -m.dir : m.dir, "power");
      }
      m.prop("ring").put(m.x, m.y, m.k.r, m.k.r * 0.45, m.t * 14);
      return true;
    },
  },

  nova: {
    k: { speed: STAR_SPEED, range: STAR_RANGE, turn: STAR_TURN, size: 0.42 },
    props: starProps(8),
    start(m) {
      const { f, ctx } = m;
      const n = Math.min(m.value, m.starsMax); // never more stars than drawn ones, however far the upgrade goes
      m.stars = Array.from({ length: n }, (_, i) => {
        const a = (f.facing > 0 ? 0 : Math.PI) + (i * Math.PI * 2) / n;
        return { x: f.x, y: middle(f), vx: Math.cos(a) * m.k.speed, vy: Math.sin(a) * m.k.speed, way: 0 };
      });
      m.met = new Set();
      ctx.flash(f.x, middle(f), 80);
      m.light = m.glow(26, 9, 0.6);
    },
    tick(m, dt) {
      const { f, ctx } = m;
      let flying = 0;
      m.stars.forEach((s, i) => {
        const prop = m.prop(`star${i}`);
        if (s.over) return prop.hide();
        const near = ctx.rivalsOf(f).filter((g) => !g.locker).sort((g, h) => Math.hypot(g.x - s.x, g.y - s.y) - Math.hypot(h.x - s.x, h.y - s.y))[0];
        if (near) [s.vx, s.vy] = turnToward(s.vx, s.vy, near.x - s.x, middle(near) - s.y, m.k.turn * dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.way += m.k.speed * dt;
        const g = ctx.rivalsOf(f).find((r) => meets(r, s.x, s.y, 0.25));
        s.over = Boolean(g) || s.way > m.k.range || Math.abs(s.x) > ctx.map.half;
        if (g) {
          if (m.met.has(g)) ctx.spark(s.x, s.y, m.tint); // one burst is one hit on a rival, also with more stars
          else ctx.hit(g, Math.sign(s.vx), "power");
          m.met.add(g);
        }
        if (s.over) return prop.hide();
        flying += 1;
        return prop.put(s.x, s.y, m.k.size, m.k.size, m.t * 9 + i);
      });
      return flying > 0;
    },
  },

  nap: {
    k: { r: SLEEP_R },
    props: { wave: [() => ring(0.03), 0.9], mist: [ball, 0.12] },
    start(m) {
      const { f, ctx } = m;
      m.from = { x: f.x, y: middle(f) };
      for (const g of ctx.rivalsOf(f)) {
        if (Math.hypot(g.x - f.x, g.y - f.y) > m.k.r) continue;
        g.asleep = m.value;
        g.reveal = Math.max(g.reveal, m.value);
      }
      ctx.sound(f.x, f.y + 1, "bellSoft", f, true);
      m.light = m.glow(30, m.k.r + 2, 0.8);
    },
    tick(m) {
      const u = m.t / 0.45;
      if (u >= 1) return false;
      const r = m.k.r * (1 - (1 - u) ** 2);
      m.prop("wave").put(m.from.x, m.from.y, r);
      m.prop("mist").put(m.from.x, m.from.y, r);
      return true;
    },
  },

  ray: {
    lasts: true,
    k: { size: 1, glow: 40 },
    props: { sun: [ball, 1], beams: [() => starShape(12, 0.72), 0.55] },
    start(m) {
      m.ctx.sun(m.value);
      for (const g of m.ctx.rivalsOf(m.f)) g.blind = m.value;
      m.light = m.glow(m.k.glow, 12);
    },
    tick(m) {
      const left = m.value - m.t;
      if (left <= 0) return false;
      const grow = Math.min(1, m.t * 5, left * 4);
      m.prop("sun").at(0, 1.6 + 1.6 * grow, 0.42 * m.k.size * grow + 0.01);
      m.prop("beams").at(0, 1.6 + 1.6 * grow, 0.85 * m.k.size * grow + 0.01, null, m.t * 1.2);
      return true;
    },
  },

  gulp: {
    lasts: true,
    k: { pull: HOLE_PULL, speed: HOLE_SPEED, eats: HOLE_EATS, size: 1 },
    props: { hole: [ball, 1, COLORS.bg], ring: [() => ring(0.1), 0.9], pull: [() => ring(0.03), 0.6] },
    start(m) {
      const { f, ctx } = m;
      const most = ctx.map.half - 1.5;
      m.x = Math.min(most, Math.max(-most, f.x + f.facing * HOLE_AT));
      m.y = middle(f);
      m.floor = f.y;
      m.light = ctx.lights.claim({ x: m.x, y: m.y, z: 1.6, color: m.tint, intensity: 34, range: 9, decay: 1.4, priority: PRIORITY.surprise, life: m.value, fade: 0.3 });
    },
    tick(m, dt) {
      const left = m.value - m.t;
      if (left <= 0) return false;
      const { f, ctx } = m;
      for (const g of ctx.rivalsOf(f)) {
        const dx = m.x - g.x;
        if (Math.abs(dx) > m.k.pull || Math.abs(g.y - m.floor) > SLAM_LEVEL) continue;
        if (g.locker) ctx.leaveLocker(g);
        g.climbing = null;
        g.x += Math.sign(dx) * Math.min(Math.abs(dx), m.k.speed * dt);
        g.reveal = Math.max(g.reveal, 0.1);
      }
      const grow = Math.min(1, m.t * 6, left * 5) * m.k.size;
      m.prop("hole").put(m.x, m.y, 0.75 * grow + 0.01);
      m.prop("ring").put(m.x, m.y, 1.15 * grow + 0.01, 0.4 * grow + 0.01, 0.35 + 0.1 * Math.sin(m.t * 5));
      const draw = 1 - ((m.t * 1.6) % 1);
      m.prop("pull").put(m.x, m.y, (0.9 + 2.2 * draw) * grow, (0.9 + 2.2 * draw) * grow);
      return true;
    },
    stops(m, b, x0, y0) {
      if (wayTo(x0, y0, b.x, b.y, m.x, m.y) > m.k.eats) return false;
      m.f.shots = Math.min(m.f.maxShots, m.f.shots + 1); // the shot is yours now
      return true;
    },
  },

  // Mochi sneezes: glowing caps grow on the floor in front of her and behind her, light the place and pop under a rival.
  mochi: {
    k: { size: 1 },
    props: Object.fromEntries(Array.from({ length: CAPS_MOST }, (_, i) => [[`cap${i}`, [() => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.95]], [`stem${i}`, [() => new THREE.CylinderGeometry(0.5, 0.7, 1, 8), 0.9, "#fbeedd"]]]).flat()),
    start(m) {
      const { f, ctx } = m;
      m.caps = [];
      for (let i = 0; m.caps.length < Math.min(m.value, CAPS_MOST) && i < 2 * CAPS_MOST; i += 1) {
        const x = f.x + f.facing * (i % 2 ? -1 : 1) * CAP_GAP * (0.8 + Math.floor(i / 2));
        const floor = floorBelow(ctx.surfaces, x, f.y + 0.6);
        if (Math.abs(x) < ctx.map.half - 0.8 && floor && f.y - floor.y < 3) m.caps.push({ x, y: floor.y, at: 0.08 * i, gone: 0 });
      }
      m.hits = new Map();
      m.light = ctx.lights.claim({ x: f.x, y: f.y + 1, z: 1.6, color: m.tint, intensity: 26, range: 8, decay: 1.4, priority: PRIORITY.surprise, life: CAPS_FOR, fade: 0.6 });
    },
    tick(m, dt) {
      const { f, ctx } = m;
      let standing = 0;
      m.caps.forEach((c, i) => {
        const [cap, stem] = [m.prop(`cap${i}`), m.prop(`stem${i}`)];
        const g = c.gone || m.t < c.at + 0.2 ? null : ctx.rivalsOf(f).find((r) => !r.locker && Math.abs(r.x - c.x) < CAP_NEAR && Math.abs(r.y - c.y) < BODY_H);
        if (g) {
          c.gone = 0.001;
          ctx.flash(c.x, c.y + 0.5, 50);
          const n = m.hits.get(g) ?? 0;
          if (n < 2) ctx.hit(g, Math.sign(g.x - c.x) || f.facing, "power"); // at most two caps of one sneeze hurt a rival
          m.hits.set(g, n + 1);
        }
        if (c.gone) c.gone += dt;
        const grow = Math.min(1, Math.max(0, m.t - c.at) * 5, Math.max(0, CAPS_FOR - m.t) * 4) * (c.gone ? Math.max(0, 1 + 4 * c.gone - 40 * c.gone ** 2) : 1);
        if (grow <= 0.02) {
          cap.hide();
          stem.hide();
        } else {
          cap.put(c.x, c.y + 0.5 * grow, 0.62 * grow, 0.52 * grow * (1 + 0.05 * Math.sin(m.t * 5 + i)));
          stem.put(c.x, c.y + 0.26 * grow, 0.24 * grow, 0.52 * grow);
        }
        if (!c.gone || c.gone < 0.3) standing += 1;
      });
      return m.t < CAPS_FOR && standing > 0;
    },
  },
  // Hush (LIGHTS OUT!): he is gone but for his smile. No shot finds him and no rival can aim; when he is back, a ring of
  // light hits who stands near.
  hush: {
    lasts: true,
    k: { size: 1, near: HUSH_NEAR },
    props: { smile: [smileShape, 1, "#9adcff"], ring: [() => ring(0.08), 0.8] },
    start(m) {
      const { f, ctx } = m;
      f.safe = Math.max(f.safe, m.value);
      for (const g of ctx.rivalsOf(f)) g.blind = Math.max(g.blind ?? 0, m.value);
      m.done = false;
    },
    tick(m) {
      const { f, ctx } = m, left = m.value - m.t;
      if (left > 0) {
        f.gone = 0.05;
        m.prop("smile").at(0, 1.05 + 0.06 * Math.sin(m.t * 4), 0.6 * Math.min(1, m.t * 6) * m.k.size + 0.01);
        return true;
      }
      if (!m.done) {
        m.done = true;
        m.prop("smile").hide();
        ctx.flash(f.x, f.y + 1, 60);
        for (const g of ctx.rivalsOf(f)) if (Math.abs(g.x - f.x) < m.k.near && Math.abs(g.y - f.y) < SLAM_LEVEL) ctx.hit(g, Math.sign(g.x - f.x) || f.facing, "power");
      }
      const k = -left / 0.35;
      if (k >= 1) return false;
      m.prop("ring").at(0, 1, m.k.near * k + 0.01, null, 0, 1 - k);
      return true;
    },
  },
  // Bite (LIGHTS OUT!): his teeth fly out alone, chatter, eat every shot on their way and snap shut on the first rival.
  bite: {
    k: { speed: TEETH_SPEED, r: TEETH_R, eats: TEETH_EAT },
    props: { gumUp: [() => jaw(1), 1], gumDown: [() => jaw(-1), 1], teethUp: [() => teeth(1), 1, COLORS.text], teethDown: [() => teeth(-1), 1, COLORS.text] },
    start(m) {
      const { f, ctx } = m;
      Object.assign(m, { x: f.x, y: middle(f), dir: f.facing, way: 0, chew: 0 });
      m.light = ctx.lights.claim({ color: m.tint, intensity: 22, range: 7, decay: 1.4, priority: PRIORITY.surprise, follow: m.prop("gumUp").mesh, z: 0.9 });
    },
    tick(m, dt) {
      const { f, ctx } = m;
      if (m.chew > 0) {
        m.chew -= dt;
        if (m.chew <= 0) return false;
      } else {
        m.x += m.dir * m.k.speed * dt;
        m.way += m.k.speed * dt;
        const g = ctx.rivalsOf(f).find((r) => meets(r, m.x, m.y, m.k.r));
        if (g) {
          ctx.hit(g, m.dir, "power");
          ctx.sound(m.x, m.y, "pop", f, true);
        }
        if (g || m.way >= m.value || Math.abs(m.x) > ctx.map.half - m.k.r) m.chew = TEETH_CHEW; // they snap shut, on a rival or on nothing
      }
      const open = m.chew > 0 ? 0.05 : 0.3 + 0.2 * Math.sin(m.t * 26); // they chatter as they fly
      const size = m.k.r * Math.min(1, 0.4 + m.t * 5) * (m.chew > 0 ? Math.min(1, m.chew / 0.12) : 1) + 0.01;
      m.prop("gumUp").put(m.x, m.y + open + size * 0.2, size, size * 0.62);
      m.prop("gumDown").put(m.x, m.y - open - size * 0.2, size, size * 0.62);
      m.prop("teethUp").put(m.x, m.y + open + size * 0.1, size, size * 0.8);
      m.prop("teethDown").put(m.x, m.y - open - size * 0.1, size, size * 0.8);
      return true;
    },
    stops(m, b, x0, y0) {
      if (m.chew > 0 || wayTo(x0, y0, b.x, b.y, m.x, m.y) > m.k.eats) return false;
      m.f.shots = Math.min(m.f.maxShots, m.f.shots + 1);
      return true;
    },
  },
};

// The champions' powers (src/hero/championPowers.js): each one plays the proven move of the Dot family it is built on,
// with a few numbers made bigger or faster, and its own tint. More props where the champion has more parts (stars).
const champion = (base, k, props = MOVES[base].props) => Object.freeze({ ...MOVES[base], base, k: { ...MOVES[base].k, ...k }, props });
export const CHAMPION_MOVES = Object.freeze({
  krag: champion("clunk", { jump: 13, level: 3.4, flash: 120, kick: 0.7, size: 1.4 }), // a wider, harder lava slam
  bolt: champion("nova", { speed: 16, range: 15, turn: 3, size: 0.5 }, starProps(10)), // more, faster, keener bolts
  eclipse: champion("ray", { size: 1.5, glow: 50 }), // a bigger dark sun
  crater: champion("zip", { speed: 40, glow: 40, size: 1.3 }), // a faster, heavier charge
  frost: champion("nap", { r: 9 }), // the freeze reaches further
  viper: champion("hoop", { out: 20, back: 25, r: 0.85 }), // a wider, faster tail
  maw: champion("gulp", { pull: 11, speed: 6.5, eats: 3, size: 1.3 }), // a bigger mouth that pulls harder
  zorg: champion("dot", { r: 2.2, glow: 24 }), // a wider force field
});
// The move of a hero id, a champion's look id ("krag-2") too.
export const moveOf = (id) => MOVES[id] ?? CHAMPION_MOVES[String(id ?? "").split("-")[0]] ?? null;
const tintOf = heroTint;

// A drawn part of a power. at(): beside the hero, it follows the drawn hero between two ticks. put(): a place of its own.
function createProp(scene, mesh, f) {
  mesh.visible = false;
  mesh.position.z = 0.7;
  scene.add(mesh);
  const now = { on: false, follow: false, x: 0, y: 0, sx: 1, sy: 1, turn: 0 };
  let last = null;
  const set = (follow, x, y, sx, sy, turn) => {
    if (!now.on) last = null;
    Object.assign(now, { on: true, follow, x, y, sx, sy: sy ?? sx, turn });
  };
  return {
    mesh,
    at: (x, y, sx, sy, turn = 0) => set(true, x, y, sx, sy, turn),
    put: (x, y, sx, sy, turn = 0) => set(false, x, y, sx, sy, turn),
    hide: () => { now.on = false; },
    // Once per tick, before the move: where it was.
    keep: () => { last = now.on ? { x: now.x, y: now.y } : null; },
    draw(k) {
      mesh.visible = now.on;
      if (!now.on) return;
      const from = last ?? now;
      const x = from.x + (now.x - from.x) * k;
      const y = from.y + (now.y - from.y) * k;
      mesh.position.x = (now.follow ? f.drawX : 0) + x;
      mesh.position.y = (now.follow ? f.drawY : 0) + y;
      mesh.scale.set(now.sx, now.sy, Math.min(now.sx, now.sy) * 0.6);
      mesh.rotation.z = now.turn;
    },
    row: () => (now.on ? [now.follow, now.x, now.y, now.sx, now.sy, now.turn] : null),
    apply(row) {
      last = now.on && row ? { x: now.x, y: now.y } : null;
      now.on = Boolean(row);
      if (row) [now.follow, now.x, now.y, now.sx, now.sy, now.turn] = row;
    },
  };
}

// The power of fighter f. kit: from kitOf (src/config/powers.js).
export function createPower(ctx, f, kit) {
  const move = moveOf(kit.hero);
  const tint = tintOf(kit.hero);
  const materials = [];
  const props = new Map(Object.entries(move.props).map(([name, [geometry, opacity, color = tint]]) => {
    const material = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
    materials.push(material);
    return [name, createProp(ctx.scene, new THREE.Mesh(geometry(), material), f)];
  }));
  let charge = ROUND_CHARGE;
  let m = null; // the running move

  function end() {
    m?.light?.release();
    m = null;
    for (const p of props.values()) p.hide();
  }

  return {
    hero: kit.hero,
    get charge() { return charge; },
    get running() { return Boolean(m); },
    // 1 -> 0 over the time of a power that lasts, for the ring of the button.
    get left() { return m ? Math.max(0, 1 - m.t / (move.lasts ? kit.value : 0.6)) : 0; },
    press() {
      if (m || charge < 1 || f.ko > 0) return false;
      if (f.locker) ctx.leaveLocker(f);
      charge = 0;
      m = {
        f, ctx, tint, k: move.k ?? {}, value: kit.value, t: 0, prop: (name) => props.get(name), starsMax: [...props.keys()].filter((n) => n.startsWith("star")).length,
        glow: (intensity, range, life) => ctx.lights.claim({ color: tint, intensity, range, decay: 1.4, priority: PRIORITY.surprise, follow: f.rig.root, z: 1.6, life, fade: life }),
      };
      f.reveal = Math.max(f.reveal, 0.6);
      move.start(m);
      ctx.onEvent("power", { team: f.team, hero: kit.hero, name: `power_${move.base ?? kit.hero}` }); // a champion plays the sound of its base move
      return true;
    },
    // True while the power moves the hero: the world leaves out its own movement.
    steer: (input, dt) => Boolean(m && move.steer?.(m, input, dt)),
    tick(dt, active, faster = 1) {
      for (const p of props.values()) p.keep();
      if (m) {
        m.t += dt;
        if (f.ko > 0 || move.tick(m, dt) === false) end();
      } else if (active && charge < 1) {
        charge = Math.min(1, charge + (dt * faster) / kit.chargeSeconds);
        if (charge === 1) ctx.onEvent("power_ready", { team: f.team, hero: kit.hero });
      }
    },
    landed() { // a shot of the hero hit a rival
      if (!m) charge = Math.min(1, charge + HIT_CHARGE);
    },
    stops: (b, x0, y0) => Boolean(m && b.owner.team !== f.team && move.stops?.(m, b, x0, y0)),
    reset() {
      end();
      charge = Math.max(charge, ROUND_CHARGE);
    },
    draw(k) {
      for (const p of props.values()) p.draw(k);
    },
    replayState() {
      const rows = [...props.values()].map((p) => p.row());
      return rows.some(Boolean) ? rows : null;
    },
    applyReplay(rows) {
      [...props.values()].forEach((p, i) => p.apply(rows?.[i] ?? null));
    },
    materials,
  };
}
