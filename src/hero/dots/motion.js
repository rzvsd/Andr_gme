import { EV } from "../lantern/rigState.js";
import { gradient } from "./mesh.js";
import { bonesOf } from "./body.js";
import { MILL, SIZES, THINGS } from "./things.js";
import { wayOf } from "./world.js";

// The soft body of a Dot family character: springs for the squash, the lean, the limbs and everything that hangs on it.
// It reads a fighter (rigState.js) once per tick and never writes back. Pure: no three.js.
//   step(state, dt) -> { dust, dustKind }   one tick
//   apply(rig, alpha)                       writes the pose between the last two ticks to the rig (buildDot.js)
//   trim(on)                                the moment that swaps the night-lights look; `trimming` while it runs

const D = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
const v3 = () => [0, 0, 0];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => a + (b - a) * t;

export function rotVec(v, r) {
  const a = Math.hypot(r[0], r[1], r[2]);
  if (a < 1e-5) return v;
  const k = r.map((q) => q / a);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const x = cross(k, v);
  const d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c);
  return [0, 1, 2].map((i) => v[i] * c + x[i] * s + k[i] * d);
}
// The turn that swings a limb from its own direction to `to`.
function swing(d, to, amount) {
  const l = Math.hypot(...to);
  const t = to.map((v) => v / l);
  const c = cross(d, t);
  const n = Math.hypot(...c);
  return n < 1e-4 ? v3() : c.map((v) => (v / n) * Math.atan2(n, d[0] * t[0] + d[1] * t[1] + d[2] * t[2]) * amount);
}
export function rootTurn(p, pitch, roll, a) {
  let [x, y, z] = p;
  const [c1, s1, c2, s2, c, n] = [Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll), Math.cos(a), Math.sin(a)];
  [y, z] = [y * c1 - z * s1, y * s1 + z * c1];
  [x, y] = [x * c2 - y * s2, x * s2 + y * c2];
  return [x * c + z * n, y, -x * n + z * c];
}

// ---------- the pose of one tick, as numbers ----------
const P = Object.freeze({
  x: 0, y: 1, face: 2, sq: 3, ripple: 4, ripT: 5, lag: 6, pitch: 7, roll: 8, spin: 9, bob: 10, lid: 11, open: 12, smile: 13, lookX: 14, lookY: 15,
  wide: 16, light: 17, flash: 18, lit: 19, kick: 20, eye: 21,
});
const HEAD = Object.keys(P).length;
export const BONE_FLOATS = 7;
const BONE = BONE_FLOATS; // turn (3), move (3), scale
const THING_BONES = THINGS.length * 2 + 1;

export const TALL_RATE = 20; // per second: how fast a stretch may still grow close to its limit (motion.tall)
const RUN_SPEED = 7; // movement.js RUN; the legs go as fast as the ground
const YAW = [0.62, 0.85]; // the turn towards the player: in the menus, in a match
const ACTS = { shoot: 0.45, hit: 0.5, win: 1.6, trim: 0.7, bounce: 0.9, spin: 1.1, yawn: 2.2, shades: 1.1, stomp: 1, gulp: 1.2, entrance: 1.5 };
export const WIN_MS = ACTS.win * 1000;
// A champion's entrance (motion.enter, T-395), in seconds from its start: it falls from `drop` above its place, lands
// heavy at `land`, crouches, roars from `roar` to `calm` and settles. Only the look moves: the fighter stays put.
export const ENTRANCE = Object.freeze({ seconds: ACTS.entrance, drop: 3.4, land: 0.34, roar: 0.6, calm: 1.28 });
const QUIRKS = new Set(["bounce", "spin", "yawn", "shades", "stomp", "gulp"]);

// The place on a body a thing stands on: walk in from outside until the shape begins.
function groundAt(def, way) {
  const shape = def.parts[0].shape;
  let r = 1.7;
  for (let i = 0; i < 60; i += 1) {
    const d = shape(def.centre[0] + way[0] * r, def.centre[1] + way[1] * r, def.centre[2] + way[2] * r);
    if (d < 0.002 || r <= 0.05) break;
    r -= Math.min(d, 0.2) * 0.9;
  }
  const at = [0, 1, 2].map((i) => def.centre[i] + way[i] * Math.max(r, 0.05));
  return { at, normal: gradient(shape, ...at).slice(0, 3) };
}
const LEAN = 0.55; // a thing leans from the ground's own direction towards upright, so its outline stays clear
const upright = (n) => { const l = Math.hypot(n[0], n[1] + LEAN, n[2]) || 1; return [n[0] / l, (n[1] + LEAN) / l, n[2] / l]; };
// Where a thing of a world stands on a character, and which way it grows.
export function standOf(def, thing) {
  const { at, normal } = groundAt(def, wayOf(thing));
  return { at, up: THINGS.find((t) => t.id === thing.id).level ? [0, 1, 0] : upright(normal) };
}
// Height of a character with its world, in rig units from the feet: a screen makes room for it.
export function topOf(def, world) {
  const tops = world.things.map((t) => {
    const kind = THINGS.find((k) => k.id === t.id);
    const tall = kind.tall * SIZES[t.size - 1];
    if (kind.flies) return def.centre[1] + MOON_HIGH + tall;
    const { at, up } = standOf(def, t);
    return at[1] + up[1] * tall;
  });
  return Math.max(def.top, ...tops) * def.size;
}
export const yawOf = (def, menu) => (def.yaw ?? YAW)[menu ? 0 : 1];

// How far the roar of an entrance is at `at` seconds: 0 before and after, 1 in its middle.
const roarOf = (at) => ease((at - ENTRANCE.roar) / 0.12) * (1 - ease((at - ENTRANCE.calm) / 0.18));

export function createDotMotion(def, { menu = false, seed = 0, reduce = false } = {}) {
  const feel = { k: 230, c: 8.5, lagK: 150, lagC: 7, stride: 11, bounce: 1, lean: 0.16, waddle: 0.08, twirl: true, ...def.feel };
  const bones = bonesOf(def);
  const yaw = yawOf(def, menu);
  const B = {};
  for (const b of bones) {
    const d = [0, 1, 2].map((i) => b.tip[i] - b.pivot[i]);
    const l = Math.hypot(...d) || 1;
    B[b.name] = { b, rot: v3(), vel: v3(), move: v3(), scale: 1, toRot: v3(), toMove: v3(), toScale: 1, k: b.k ?? 95, c: b.c ?? 5.5, loose: b.loose ?? (b.limb ? 0 : 0.5), dir: d.map((v) => v / l) };
  }
  const things = THINGS.map(() => ({ size: 0, v: 0, at: null, up: [0, 1, 0], sway: v3(), swayV: v3(), goal: null }));
  const s = {}; // everything that a reset clears
  const size = HEAD + (bones.length + THING_BONES) * BONE;
  const now = new Float32Array(size);
  const before = new Float32Array(size);
  let fresh = true;
  let world = null;
  const aimTo = [Math.cos(yaw), 0.28, Math.sin(yaw)]; // the weapon arm points where the character faces

  function reset() {
    Object.assign(s, {
      t: seed * 1.7, act: "idle", at: 0, run: 0, phase: seed, vy: 0, ground: true, face: 0,
      sq: 1, sqV: 0, lag: 0, lagV: 0, pitch: 0, roll: 0, spin: 0, ripple: 0, ripT: 0, flash: 0, kick: 0, light: 0, bob: 0,
      eye: 0, lid: 0, open: 0, smile: 1, look: [0.15, 0.05], lookTo: [0.15, 0.05], lookAt: 1, blinkAt: 1 + ((seed * 0.61) % 2), wide: 0, lit: 1,
      ko: 0, won: false, climb: 0, quirkAt: 3 + ((seed * 1.37) % 3), trimTo: false, vx: 0, awake: 0,
    });
    for (const q of Object.values(B)) Object.assign(q, { rot: v3(), vel: v3(), move: v3(), scale: 1 });
    fresh = true;
  }
  reset();

  function start(act) {
    s.act = act;
    s.at = 0;
    s.spin = 0;
  }

  // ---------- the things on the planet ----------
  function setWorld(next) {
    if (world === next) return;
    const first = world === null;
    world = next;
    things.forEach((q, i) => {
      const it = next?.things.find((t) => t.id === THINGS[i].id);
      if (!it) { q.goal = null; return; }
      q.goal = { size: SIZES[it.size - 1], ...standOf(def, it) };
      if (!q.at || q.size < 0.05) { q.at = [...q.goal.at]; q.up = [...q.goal.up]; }
      if (first) { q.size = q.goal.size; q.v = 0; }
    });
    if (first) fresh = true;
  }
  function stepThings(dt) {
    things.forEach((q, i) => {
      const g = q.goal;
      q.v += (((g ? g.size : 0) - q.size) * 260 - q.v * 15) * dt; // pops in, a little too big first
      q.size = Math.max(0, q.size + q.v * dt);
      if (g) {
        const k = Math.min(1, dt * 24);
        for (let j = 0; j < 3; j += 1) { q.at[j] += (g.at[j] - q.at[j]) * k; q.up[j] += (g.up[j] - q.up[j]) * k; }
      }
      // every squash of the planet rocks what stands on it
      const push = 10 * (s.sqV + q.v);
      const [px, pz] = [Math.cos(i * 2.4) * push - s.lagV * 0.5, Math.sin(i * 2.4) * push - s.lagV * 2.4];
      for (const [j, p] of [[0, px], [2, pz]]) {
        q.swayV[j] += (-q.sway[j] * 80 - q.swayV[j] * 3.6 + p) * dt;
        q.sway[j] = clamp(q.sway[j] + q.swayV[j] * dt, -0.8, 0.8);
      }
    });
  }

  // ---------- one tick ----------
  const out = { dust: 0, dustKind: "" };
  function step(state, dt) {
    const ev = state.ev;
    out.dust = 0;
    if (ev & EV.respawn) { reset(); things.forEach((q) => { q.sway = v3(); q.swayV = v3(); }); }
    const still = motion.reduce ? 0.35 : 1; // reduced effects: smaller kicks, no white flash
    s.t += dt;
    s.at += dt;
    const air = !state.onGround && !state.climbing;
    const speed = Math.min(1.2, Math.abs(state.vx) / RUN_SPEED);

    // what happened in this tick
    if (ev & EV.jump) { s.sq = 1.16; s.sqV += 2; out.dust = 2; out.dustKind = "up"; }
    if (ev & EV.land) {
      const f = clamp(-s.vy / 13, 0.25, 1.15);
      s.sqV -= 7.6 * f * feel.bounce;
      s.ripple = f; s.ripT = 0;
      out.dust = f > 0.6 ? 4 : 2; out.dustKind = "side";
    }
    if (ev & EV.shot && s.act !== "out") { start("shoot"); s.kick = 1; s.sqV -= 3 * still; s.lagV -= 5 * still * (s.face || 1); s.light = 1; s.ripple = 0.5; s.ripT = 0; }
    if (ev & EV.hit && !state.ko) { start("hit"); s.sqV += 5 * still; s.lagV += 5 * still * (state.hitDir || -state.facing) * state.facing; s.flash = motion.reduce ? 0.25 : 1; s.ripple = 1.4 * still; s.ripT = 0; s.awake = 4; }
    if (state.ko && s.act !== "out") { start("out"); s.sqV += 5; s.flash = motion.reduce ? 0.25 : 1; s.ko = 1; out.dust = 5; out.dustKind = "ring"; }
    if (!state.ko && s.act === "out") start("idle");
    if (ev & EV.win && !state.ko) { start("win"); s.won = true; }

    const { act } = s;
    const u = s.at / (ACTS[act] ?? 1e9);
    s.face = s.face ? clamp(s.face + Math.sign(state.facing - s.face) * dt * 24, -1, 1) : state.facing; // it turns in five ticks
    s.run += ((air || state.climbing ? 0 : speed) - s.run) * Math.min(1, dt * 14);
    s.phase += dt * feel.stride * (state.climbing ? Math.abs(state.vy) / 4 : air ? 0 : speed);
    s.climb += ((state.climbing ? 1 : 0) - s.climb) * Math.min(1, dt * 14);

    const ax = ((state.vx - s.vx) / dt) * state.facing;
    const ay = (state.vy - s.vy) / dt;
    s.vx = state.vx;
    s.vy = state.vy;

    // squash and stretch
    let sqTo = 1;
    if (air) sqTo += clamp(Math.abs(state.vy) * 0.012, 0, 0.15);
    else sqTo += Math.sin(s.t * 2.6) * 0.014 * (1 - s.run) + s.run * 0.045 * Math.sin(s.phase * 2);
    if (act === "trim") sqTo -= 0.3 * hump(u, 0, 0.55);
    if (act === "entrance") sqTo += s.at < ENTRANCE.land ? 0.2 : 0.1 * roarOf(s.at);
    s.sqV += ((sqTo - s.sq) * feel.k - s.sqV * feel.c) * dt;
    s.sqV = Math.min(s.sqV, (motion.tall - s.sq) * TALL_RATE);
    s.sq = clamp(s.sq + s.sqV * dt, 0.6, 1.35);
    // the top of the body trails behind the feet
    s.lagV += ((-s.run * 0.05 - s.lag) * feel.lagK - s.lagV * feel.lagC - clamp(ax, -60, 60) * 0.3) * dt;
    s.lag = clamp(s.lag + s.lagV * dt, -0.45, 0.45);
    s.ripT += dt;
    s.ripple *= Math.exp(-dt * 4.2);
    s.flash = Math.max(0, s.flash - dt * 14);
    s.kick *= Math.exp(-dt * 13);
    s.light = Math.max(0, s.light - dt * 2.4);
    s.awake = Math.max(0, s.awake - dt);

    // the goals of the bones; the springs chase them
    for (const q of Object.values(B)) { q.toRot = (q.b.rest ?? [0, 0, 0]).map((v) => v * D); q.toMove = v3(); q.toScale = 1; }
    const add = (n, x, y, z) => { const q = B[n]; if (q) { q.toRot[0] += x; q.toRot[1] += y; q.toRot[2] += z; } };
    const sw = Math.sin(s.phase);
    let pitch = s.run * feel.lean * 0.5 - s.kick * 0.1;
    let roll = -s.run * feel.lean * 0.6 + sw * feel.waddle * s.run * 0.6;
    let bob = Math.abs(Math.cos(s.phase)) * 0.07 * s.run;
    add("legL", sw * 0.95 * s.run, 0, 0);
    add("legR", -sw * 0.95 * s.run, 0, 0);
    if (B.legL) B.legL.toMove[1] = Math.max(0, Math.cos(s.phase)) * 0.12 * s.run;
    if (B.legR) B.legR.toMove[1] = Math.max(0, -Math.cos(s.phase)) * 0.12 * s.run;
    if (air) { add("legL", -0.6, 0, 0); add("legR", 0.55, 0, 0); add("armR", 0, 0, -0.9); }
    if (s.climb > 0.05) {
      roll += Math.sin(s.phase * 1.3) * 0.13 * s.climb;
      add("armR", 0, 0, (-1.3 + 0.5 * Math.sin(s.phase * 1.3)) * s.climb);
      add("legL", 0.4 * Math.sin(s.phase * 1.3) * s.climb, 0, 0);
      add("legR", -0.4 * Math.sin(s.phase * 1.3) * s.climb, 0, 0);
    }
    add("armR", sw * 0.6 * s.run, 0, Math.sin(s.t * 2.6 + 1) * 0.05);
    if (B.armL && act !== "win" && act !== "entrance") {
      const lift = swing(B.armL.dir, aimTo, act === "out" ? 0 : 0.95);
      add("armL", lift[0], lift[1], lift[2] + s.kick * 0.5 + Math.sin(s.t * 2.6) * 0.03);
    }

    // the face
    let eye = 0, open = 0, smile = 1, lid = 0, wide = 0;
    s.blinkAt -= dt;
    if (s.blinkAt < 0.12) eye = 3;
    if (s.blinkAt < 0) s.blinkAt = 1.6 + ((s.t * 7.13) % 1) * 2.6;
    if ((s.lookAt -= dt) < 0) { // it looks around, mostly ahead
      s.lookAt = 0.9 + ((s.t * 3.71) % 1) * 1.8;
      s.lookTo = menu && (s.t * 5.3) % 1 > 0.55 ? [Math.sin(s.t * 9) * 0.28, 0.14 * Math.cos(s.t * 7)] : [0.16, 0.03];
    }
    if (def.wakes) lid = s.awake > 0 || act !== "idle" || s.run > 0.2 ? -1 : 0; // Nap is awake only when something happens
    if (air) { open = 0.55; wide = 0.1; }
    if (act === "shoot") { eye = 0; lid = Math.max(lid, 0.25 * (1 - u)); open = 0.95 * Math.max(0, 1 - s.at * 3); smile = 0.7; }
    if (act === "hit") { eye = 4; open = 0.35; smile = -0.6; roll += 0.22 * Math.sin(s.at * 22) * (1 - u) * still; pitch -= 0.24 * (1 - ease(u * 1.4)); add("armR", 0, 0, -0.8 * (1 - u)); }
    if (act === "out") { // it tips over, lies there and rocks a little
      eye = 2; open = 0.25; smile = -0.5;
      roll = 1.42 * ease(s.at / 0.4) + 0.12 * Math.sin((s.at - 0.4) * 13) * hump(s.at, 0.4, 1.1) * still;
      pitch = 0;
      add("legL", 0.5 * Math.sin(s.at * 24) * hump(s.at, 0, 0.6), 0, 0);
      add("legR", -0.5 * Math.sin(s.at * 24) * hump(s.at, 0, 0.6), 0, 0);
    }
    if (act === "win" || (s.won && act === "idle")) {
      eye = 1; open = 1;
      const k = act === "win" ? 1 : 0.5;
      const wave = Math.sin(s.t * 14) * 0.25;
      add("armR", 0, 0, -(1.7 + wave) * k);
      if (B.armL) add("armL", ...swing(B.armL.dir, [aimTo[0], 1.2 + wave, aimTo[2]], k));
      if (act === "win") {
        const hop = hump(s.at, 0.1, 0.62) + hump(s.at, 0.95, 1.5);
        bob = 0.62 * hop * motion.hop;
        if (hop > 0 && s.at < 0.12) s.sqV += 2;
        for (const at of [0.62, 1.5]) if (s.at >= at && s.at - dt < at) { s.sqV -= 6 * feel.bounce; s.ripple = 0.9; s.ripT = 0; out.dust = 3; out.dustKind = "side"; }
        if (feel.twirl) s.spin = ease((s.at - 0.95) / 0.55) * Math.PI * 2;
      }
      roll = Math.sin(s.t * 6) * 0.07;
    }
    // menus only: a small habit of its own now and then
    if (menu && act === "idle" && !s.won && (s.quirkAt -= dt) < 0) { s.quirkAt = 5 + ((s.t * 3.3) % 1) * 4; start(def.quirk); }
    if (act === "bounce") { bob = 0.24 * (hump(u, 0.08, 0.45) + 0.7 * hump(u, 0.52, 0.85)) * motion.hop; eye = 1; open = 0.6; for (const at of [0.45, 0.85]) if (u >= at && u - dt / ACTS.bounce < at) s.sqV -= 4.5; }
    if (act === "spin") { s.spin = ease(u) * Math.PI * 2; bob = 0.18 * hump(u, 0, 0.8) * motion.hop; eye = 1; open = 0.8; }
    if (act === "yawn") { eye = u > 0.15 && u < 0.8 ? 3 : 0; open = 1.5 * hump(u, 0.1, 0.8); smile = 0; pitch = -0.2 * hump(u, 0.1, 0.8); add("armR", 0, 0, -1.6 * hump(u, 0.1, 0.85)); }
    if (act === "stomp") { roll = 0.22 * (hump(u, 0, 0.4) - hump(u, 0.45, 0.85)); if (B.legL) B.legL.toMove[1] = 0.2 * hump(u, 0, 0.4); if (B.legR) B.legR.toMove[1] = 0.2 * hump(u, 0.45, 0.85); for (const at of [0.4, 0.85]) if (u >= at && u - dt < at) { s.sqV -= 4; s.ripple = 0.7; s.ripT = 0; } }
    if (act === "gulp") { open = 1.7 * hump(u, 0, 0.6); eye = u > 0.6 ? 3 : 0; if (u >= 0.6 && u - dt / ACTS.gulp < 0.6) { s.sqV -= 5; s.ripple = 1.3; s.ripT = 0; } }
    if (act === "shades") { eye = 0; lid = 0; smile = 1.2; }
    if (act === "trim") { eye = 3; s.spin = ease(u) * Math.PI * 2; }
    if (act === "entrance") { // drop, slam, roar (ENTRANCE)
      const E = ENTRANCE;
      const k = roarOf(s.at);
      if (s.at < E.land) { // falling: legs tucked, arms out, eyes wide
        const f = s.at / E.land;
        bob = E.drop * (1 - f * f);
        open = 0.45; wide = 0.25; pitch = -0.1;
        add("legL", -0.6, 0, 0); add("legR", 0.55, 0, 0); add("armR", 0, 0, -1.3);
      } else if (s.at - dt < E.land) { // the slam: the heaviest squash of all, a ring of dust, the body wobbles
        s.sqV -= 20; s.ripple = 1.6; s.ripT = 0; out.dust = 7; out.dustKind = "slam";
      }
      const crouch = hump(s.at, E.land, E.roar + 0.08);
      if (crouch > 0) { pitch += 0.2 * crouch; eye = s.at < E.land + 0.12 ? 4 : 0; add("legL", 0.25 * crouch, 0, 0); add("legR", -0.25 * crouch, 0, 0); }
      if (s.at >= E.roar && s.at - dt < E.roar) { s.sqV += 4; s.ripple = 1.1; s.ripT = 0; out.dust = 4; out.dustKind = "up"; }
      // the roar: mouth wide, stern brows, chest out, arms up, a shake (smaller with reduced effects)
      const shake = Math.sin(s.t * 34) * k * still;
      open = Math.max(open, 1.75 * k); smile = mix(smile, 0.25, k); lid = Math.max(lid, 0.3 * k); wide = Math.max(wide, 0.15 * k);
      pitch -= 0.2 * k; roll += 0.1 * shake; bob += 0.03 * shake;
      add("armR", 0, 0, -1.95 * k + 0.12 * shake);
      if (B.armL) {
        const aim = swing(B.armL.dir, aimTo, 0.95 * (1 - k));
        const up = swing(B.armL.dir, [aimTo[0] * 0.4, 1.4, aimTo[2]], k);
        add("armL", aim[0] + up[0], aim[1] + up[1], aim[2] + up[2] - 0.12 * shake);
      }
    }

    def.pose?.({ s, B, act: act === "shades" ? "hit" : act, at: s.at, u, run: s.run, t: s.t, dt, yaw, tip: state.tip ?? 0, left: state.left ?? 6, join: state.join ?? 1 });

    // every soft bone is a little pendulum that feels the body move
    const push = [0, -clamp(ay, -160, 160) * 0.04 - clamp(s.sqV, -6, 6) * 1.3, -clamp(ax, -60, 60) * 0.06 - s.run * 3.3 - s.lagV * 0.5];
    for (const q of Object.values(B)) {
      const limb = q.b.limb;
      const [k, c] = limb ? [q.b.k ?? 420, q.b.c ?? 26] : [q.k, q.c];
      const tq = cross(rotVec(q.dir, q.rot), push);
      if (!limb && q.b.sway) q.toRot[q.b.sway[3]] += Math.sin(s.t * q.b.sway[1] + q.b.sway[2]) * q.b.sway[0];
      for (let i = 0; i < 3; i += 1) {
        q.vel[i] += ((q.toRot[i] - q.rot[i]) * k - q.vel[i] * c + tq[i] * q.loose * 16) * dt;
        q.rot[i] = clamp(q.rot[i] + q.vel[i] * dt, -2.6, 2.6);
        q.move[i] += (q.toMove[i] - q.move[i]) * Math.min(1, dt * 22);
      }
      q.scale += (q.toScale - q.scale) * Math.min(1, dt * 18);
    }
    stepThings(dt);

    s.pitch += (pitch - s.pitch) * Math.min(1, dt * 16);
    s.roll += (roll - s.roll) * Math.min(1, dt * (act === "out" ? 30 : 18));
    s.bob = bob + (act === "out" ? Math.max(0, Math.sin(s.roll)) * def.radius * 0.95 : 0);
    s.eye = eye;
    s.lid += (lid - s.lid) * Math.min(1, dt * 20);
    s.wide += (wide - s.wide) * Math.min(1, dt * 14);
    s.open += (Math.max(open, def.mouth.rest ?? 0) - s.open) * Math.min(1, dt * 22);
    s.smile += (smile - s.smile) * Math.min(1, dt * 14);
    for (let i = 0; i < 2; i += 1) s.look[i] += (s.lookTo[i] - s.look[i]) * Math.min(1, dt * 10);
    if (ACTS[act] && s.at >= ACTS[act]) start("idle");

    before.set(now);
    record(state);
    if (fresh) before.set(now);
    fresh = false;
    return out;
  }

  function record(state) {
    now.set([state.x, state.y, s.face, s.sq, s.ripple, s.ripT, s.lag, s.pitch, s.roll, s.spin, s.bob, s.lid, s.open, s.smile, s.look[0], s.look[1], s.wide, s.light, s.flash, s.lit, s.kick, s.eye]);
    if (now[P.spin] < before[P.spin] - 3 || now[P.ripT] < before[P.ripT]) { before[P.spin] = now[P.spin]; before[P.ripT] = now[P.ripT]; }
    let o = HEAD;
    const put = (rot, move, scale) => { now.set(rot, o); now.set(move, o + 3); now[o + 6] = scale; o += BONE; };
    for (const b of bones) { const q = B[b.name]; put(q.rot, q.move, q.scale); }
    things.forEach((q, i) => {
      const at = THINGS[i].flies ? orbit(def, s.t) : q.at ?? [0, 0, 0];
      const across = Math.hypot(q.up[2], q.up[0]);
      const by = Math.acos(clamp(q.up[1], -1, 1));
      put(across < 1e-5 || THINGS[i].flies ? [0, 0, 0] : [(q.up[2] / across) * by, 0, (-q.up[0] / across) * by], at, q.size);
      put(q.sway, [0, 0, 0], 1);
      if (i === MILL) spinOf = s.t * 2.4;
    });
    put([0, 0, spinOf % (Math.PI / 2)], [0, 0, 0], 1);
  }
  let spinOf = 0;

  // ---------- between two ticks ----------
  const pose = new Float32Array(size);
  function apply(rig, alpha = 1) {
    for (let i = 0; i < size; i += 1) pose[i] = mix(before[i], now[i], alpha);
    pose[P.eye] = now[P.eye];
    if (now[P.ripT] < before[P.ripT]) pose[P.ripT] = now[P.ripT];
    const last = size - BONE + 2; // the sails turn in quarters: never back
    if (now[last] < before[last]) pose[last] = now[last];
    if (motion.trimming && s.at > ACTS.trim * 0.4 && rig.state.glowUp !== s.trimTo) rig.setGlowUp(s.trimTo);
    rig.pose(pose, yaw + motion.turn);
  }

  const motion = {
    step, apply, reset, setWorld, reduce, yaw,
    turn: 0, // radians the whole body is turned round, for the builder in the menu
    hop: 1, // how high it jumps after a win and in its habits, of a whole jump
    tall: Infinity, // no stretch of the body goes further (1: as tall as at rest), where something stands over its head
    get trimming() { return s.act === "trim"; },
    get act() { return s.act; },
    get entering() { return s.act === "entrance"; },
    // A champion's entrance (ENTRANCE); it can start again at any time. A hit, a shot or a respawn ends it.
    enter() { start("entrance"); s.won = false; s.sq = 1; s.sqV = 0; fresh = true; },
    trim(on) { start("trim"); s.trimTo = on; },
    poke() { if (s.act === "idle" || QUIRKS.has(s.act)) { s.sqV -= 5.5; s.ripple = 1; s.ripT = 0; s.awake = 1; } },
    state: s,
  };
  return motion;
}

// The way of the moon round a planet: in front it passes low, behind it passes high.
const MOON_HIGH = 0.64;
export function orbit(def, t) {
  const a = t * 1.5 + 1;
  const r = def.radius + 0.33;
  return [def.centre[0] + Math.cos(a) * r, def.centre[1] + MOON_HIGH - 0.54 * (1 + Math.sin(a)), def.centre[2] + Math.sin(a) * r];
}

// The same bend as the vertex shader for one point of the body, from a pose. w: how much it follows its bone.
export function bendPoint(def, pose, point, boneIndex, yaw, w = 1) {
  const b = bonesOf(def)[boneIndex];
  const o = HEAD + boneIndex * BONE;
  const r = rotVec([0, 1, 2].map((i) => point[i] - b.pivot[i]), [pose[o] * w, pose[o + 1] * w, pose[o + 2] * w]);
  let p = [0, 1, 2].map((i) => b.pivot[i] + r[i] + pose[o + 3 + i] * w);
  const sq = pose[P.sq];
  const h = clamp(p[1] / def.height, 0, 1.3);
  const f = mix(1, 1 / Math.sqrt(sq), mix(1, 0.65, h));
  p = rootTurn([p[0] * f, p[1] * sq, p[2] * f], pose[P.pitch], pose[P.roll], yaw + pose[P.spin]);
  const k = (Math.max(p[1], 0) / def.height) ** 2;
  return [p[0] + pose[P.lag] * k, p[1] + pose[P.bob], p[2]];
}
export function rootMatrix(pose, yaw, into) {
  const turn = (p) => rootTurn(p, pose[P.pitch], pose[P.roll], yaw + pose[P.spin]);
  into.set([...turn([1, 0, 0]), ...turn([0, 1, 0]), ...turn([0, 0, 1])]);
}
export const POSE = Object.freeze({ ...P, HEAD });
