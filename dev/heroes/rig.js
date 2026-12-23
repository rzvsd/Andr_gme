import { polygonize, openness } from "./mesh.js";
import { rotMatrix } from "./sdf.js";
import { blasterParts } from "./blaster.js";

// From a hero definition (chars/*.js) to a soft body: one mesh, a small set of springy bones, and moods.
// See README.md for how to write a hero.

const D = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

const lin = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2);
};
const F = (v) => { const s = Number(v).toFixed(5); return s.includes(".") ? s : s + ".0"; };
const V = (a) => `vec${a.length}(${a.map(F).join(",")})`;
const C = (h) => V(lin(h));
// `pal: n` in place of a colour: the colour comes from the body at draw time (`s.pal`, see gl.js), so a player can change it
const P = (o, hex = o.color) => (o.pal != null ? `uPal[${o.pal}]` : C(hex));
export const palette = (hexes) => new Float32Array(hexes.flatMap(lin));

// --- mesh -----------------------------------------------------------------------------------------
export const heroParts = (def) => [...def.parts, ...(def.hand ? blasterParts(def.hand) : []), ...(def.eyes ? eyeParts(def.eyes) : [])];
export const heroBones = (def) => Object.entries(def.bones).map(([name, b]) => ({ name, ...b }));
export function buildMesh(def, quality = 1) {
  const parts = heroParts(def), bones = heroBones(def);
  const bi = (name) => { const i = bones.findIndex((b) => b.name === name); if (i < 0) throw new Error(`${def.id}: no bone "${name}"`); return i; };
  // `only`: parts that take turns in one place (the shoes); each shades itself and the body, the body feels the first
  const near = {}, all = (o = 1) => (near[o] ??= ((list) => (x, y, z) => { let d = 1e9; for (const p of list) d = Math.min(d, p.shape(x, y, z)); return d; })(parts.filter((p) => !p.noShade && (!p.only || p.only === o))));
  const pos = [], nor = [], misc = [], bone = [], idx = [];
  parts.forEach((p, pi) => {
    const m = polygonize(p.shape, (p.cell ?? 0.04) / quality);
    const base = pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) {
      const [x, y, z] = [m.pos[i], m.pos[i + 1], m.pos[i + 2]];
      const [a, b, c] = [m.nor[i], m.nor[i + 1], m.nor[i + 2]];
      pos.push(x, y, z); nor.push(a, b, c);
      misc.push(pi, p.noShade ? 1 : openness(all(p.only), x, y, z, a, b, c));
      bone.push(...weights(p, x, y, z));
    }
    for (const i of m.idx) idx.push(base + i);
  });
  function own(b, x, y, z) {
    const d = [0, 1, 2].map((i) => b.tip[i] - b.pivot[i]);
    const t = ((x - b.pivot[0]) * d[0] + (y - b.pivot[1]) * d[1] + (z - b.pivot[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
    return b.stiff ? ease(t / b.stiff) : clamp(t, 0, 1.25) ** (b.curl ?? 1);
  }
  function weights(p, x, y, z) {
    if (!p.bone) return [-1, 0, -1, 0];
    const name = typeof p.bone === "function" ? p.bone(x, y, z) : p.bone;
    if (!name) return [-1, 0, -1, 0];
    const i = bi(name), b = bones[i];
    const w = p.weight ? p.weight(x, y, z) : own(b, x, y, z);
    if (!b.parent) return [i, w, -1, 0];
    const q = bones[bi(b.parent)];
    return [i, w, bi(b.parent), b.parentWeight ?? own(q, ...b.pivot)];
  }
  return {
    pos: new Float32Array(pos), nor: new Float32Array(nor), misc: new Float32Array(misc), bone: new Float32Array(bone),
    idx: new Uint32Array(idx), bones, parts, tris: idx.length / 3,
  };
}

function eyeParts(e) {
  return [-1, 1].filter((s) => !(e.one && s < 0)).map((s) => {
    const c = [e.one ? 0 : s * e.at[0], e.at[1], e.at[2]];
    const r = e.size.map((v) => v * (e.odd?.[s < 0 ? 0 : 1] ?? 1));
    const m = rotMatrix(e.turn ? [e.turn[0], s * e.turn[1], s * (e.turn[2] ?? 0)] : null);
    return {
      name: s < 0 ? "eyeR" : "eyeL", eye: s, c, r, cell: 0.024, bone: e.bone, weight: e.weight, color: e.white ?? "#ffffff", gloss: 1,
      m, shape: (x, y, z) => {
        let px = x - c[0], py = y - c[1], pz = z - c[2];
        if (m) [px, py, pz] = [m[0] * px + m[3] * py + m[6] * pz, m[1] * px + m[4] * py + m[7] * pz, m[2] * px + m[5] * py + m[8] * pz];
        const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]), k1 = Math.hypot(px / r[0] ** 2, py / r[1] ** 2, pz / r[2] ** 2);
        return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
      },
    };
  });
}

// --- paint: colours and markings, written straight into the fragment shader so every edge is sharp ----
export function paintCode(def, parts) {
  const names = parts.map((p) => p.name);
  let s = "";
  parts.forEach((p, i) => {
    const a = P(p), b = C(p.color2 ?? p.color ?? "#ffffff");
    s += `${i ? "else " : ""}if(id==${i}){col=${p.color2 ? `mix(${b},${a},smoothstep(${F(p.fade?.[0] ?? 0.2)},${F(p.fade?.[1] ?? 1.4)},q.y))` : a};gloss=${F(p.gloss ?? 0.35)};jelly=${F(p.jelly ?? 0)};glow=${F(p.glow ?? 0)};}\n`;
  });
  for (const m of def.paint ?? []) {
    const on = (Array.isArray(m.on) ? m.on : [m.on]).map((n) => { const i = names.indexOf(n); if (i < 0) throw new Error(`${def.id}: paint on unknown part "${n}"`); return `id==${i}`; }).join("||");
    s += `if(${on}){vec3 r=${m.mirror === false ? "q" : "vec3(abs(q.x),q.yz)"};float k,e;`;
    if (m.oval) {
      const R = rotMatrix(m.rot);
      s += `vec3 l=r-${V(m.oval)};${R ? `l=l*mat3(${V([R[0], R[3], R[6]])},${V([R[1], R[4], R[7]])},${V([R[2], R[5], R[8]])});` : ""}k=length(l/${V(m.size)});`;
    } else if (m.line) {
      s += "k=9.;";
      for (let i = 0; i < m.line.length - 1; i++) s += `k=min(k,seg(r,${V(m.line[i].slice(0, 3))},${V(m.line[i + 1].slice(0, 3))},${F(m.line[i][3] ?? m.width)},${F(m.line[i + 1][3] ?? m.width)}));`;
    } else if (m.glsl) s += `k=${m.glsl};`; // k < 1 is painted; p = position at rest, r = mirrored
    else throw new Error("paint needs oval, line or glsl");
    s += `e=max(fwidth(k),1e-4)*.75;float a=1.-smoothstep(1.-e-${F(m.soft ?? 0)},1.+e,k);${m.front === false ? "" : m.back ? "a*=step(nr.z,-.05);" : "a*=step(-.15,nr.z);"}`;
    s += `col=mix(col,${P(m)},a*${F(m.alpha ?? 1)});${m.gloss != null ? `gloss=mix(gloss,${F(m.gloss)},a);` : ""}${m.alpha == null ? "jelly*=1.-a;" : ""}}\n`;
  }
  parts.forEach((p, i) => {
    if (!p.eye) return;
    const e = def.eyes, r = p.r, R = p.m, lid = Array.isArray(e.lids) ? e.lids[p.eye < 0 ? 0 : 1] : e.lids ?? 0;
    s += `if(id==${i}){vec3 l=q-${V(p.c)};${R ? `l=l*mat3(${V([R[0], R[3], R[6]])},${V([R[1], R[4], R[7]])},${V([R[2], R[5], R[8]])});` : ""}l/=${V(r)};
eye(col,gloss,l.xy,${F(p.eye)},${C(e.pupil ?? "#1a1626")},${C(e.iris ?? e.pupil ?? "#1a1626")},${e.lidPal != null ? `uPal[${e.lidPal}]` : C(Array.isArray(e.lid) ? e.lid[p.eye < 0 ? 0 : 1] : e.lid)},${F(e.pupilSize ?? 0.55)},${F(e.irisSize ?? 0)},${F(r[0] / r[1])},${V([lid, e.slant ?? 0, e.cross ?? 0])});}\n`;
  });
  if (def.mouth) {
    const m = def.mouth;
    const on = m.on.map((n) => `id==${names.indexOf(n)}`).join("||");
    s += `if((${on})&&q.z>${F(m.minZ ?? 0)}&&nr.z>-.1){mouth(col,gloss,vec2(${m.wrap ? `atan(q.x,q.z-${F(m.wrap[0])})*${F(m.wrap[1])}` : "q.x"},q.y)-${V(m.at)},${F(m.width)},${F(m.smile ?? 0.06)},${F(m.open ?? 0.16)},${F(m.line ?? 0.018)},${C(m.ink ?? "#3a1420")},${C(m.inside ?? "#7a1f35")},${C(m.tongue ?? "#ff7f93")},${F(m.teeth ?? 0)},${F(m.tooth ?? 0.036)});if(gloss<.2501)jelly=0.;}\n`;
  }
  return s;
}

// --- soft body ------------------------------------------------------------------------------------
const v3 = () => [0, 0, 0];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function rotVec(v, r) {
  const a = Math.hypot(...r);
  if (a < 1e-5) return v;
  const k = r.map((q) => q / a), c = Math.cos(a), s = Math.sin(a), x = cross(k, v), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c);
  return [0, 1, 2].map((i) => v[i] * c + x[i] * s + k[i] * d);
}

// the turn that swings a limb from its own direction to `to`
function swing(d, to, amount) {
  const l = Math.hypot(...to), t = to.map((v) => v / l), c = cross(d, t), n = Math.hypot(...c);
  return n < 1e-4 ? v3() : c.map((v) => (v / n) * Math.atan2(n, d[0] * t[0] + d[1] * t[1] + d[2] * t[2]) * amount);
}

export const ACTS = { jump: 1.15, shoot: 0.5, hit: 0.75, out: 2.6, win: 2.2, poke: 0.6, swap: 1.7 };
const GRAV = 21, JUMP = 7.6;

export function createBody(def, bones, seed = 0) {
  const feel = { k: 230, c: 8.5, lagK: 150, lagC: 7, stride: 11, bounce: 1, lean: 0.16, waddle: 0.08, ...def.feel };
  const B = {};
  for (const b of bones) {
    B[b.name] = {
      b, rot: v3(), vel: v3(), out: v3(), move: v3(), scale: 1, toRot: v3(), toMove: v3(), toScale: 1,
      k: b.k ?? 95, c: b.c ?? 5.5, loose: b.loose ?? (b.limb ? 0 : 0.5),
      dir: (() => { const d = [0, 1, 2].map((i) => b.tip[i] - b.pivot[i]); const l = Math.hypot(...d) || 1; return d.map((v) => v / l); })(),
    };
  }
  const s = {
    t: seed * 1.7, act: "idle", at: 0, base: "idle", run: 0, phase: seed, x: 0, y: 0, vy: 0, air: false,
    sq: 1, sqV: 0, lag: [0, 0], lagV: [0, 0], pitch: 0, roll: 0, spin: 0, ripple: 0, ripT: 0, flash: 0, kick: 0, light: 0,
    eye: 0, lid: 0, open: 0, smile: 1, look: [0.15, 0.05], blinkAt: 1 + (seed * 0.61) % 2, wide: 0, events: [], B, feel, height: def.height ?? 1.9,
  };
  let px = 0, pv = 0, pvy = 0, landed = false;
  const legs = ["legL", "legR"], hop = def.gait === "hop", float = def.gait === "float";

  function start(act) {
    if (act === "idle" || act === "run") { s.base = act; return; }
    s.act = act; s.at = 0; landed = false; s.spin = 0;
    if (act === "poke") { s.sqV -= 5.5; s.ripple = 1; s.ripT = 0; }
    if (act === "hit") { s.sqV += 5; s.lagV[0] -= 5; s.flash = 1; s.ripple = 1.4; s.ripT = 0; s.events.push("hit"); }
    if (act === "shoot") { s.kick = 1; s.sqV -= 3; s.lagV[0] -= 5; s.light = 1; s.ripple = 0.5; s.ripT = 0; s.events.push("shoot"); }
    if (act === "out") { s.sqV += 6; s.flash = 1; s.vy = 3.4; s.air = true; s.y = Math.max(s.y, 0.01); s.events.push("hit"); }
  }

  function step(dt) {
    s.t += dt;
    const { act } = s;
    s.at += dt;
    const T = ACTS[act] ?? 1e9, u = s.at / T;
    // speed on the spot (a treadmill): hair, tails and ears feel it
    const want = s.base === "run" && act !== "out" && act !== "win" ? 1 : 0;
    s.run += (want - s.run) * Math.min(1, dt * 9);
    const speed = s.run * 6;
    s.phase += dt * feel.stride * s.run;

    // jumps
    if (act === "jump" && s.at < 0.12) s.sqV -= 26 * dt * 4;
    if (act === "jump" && s.at >= 0.12 && s.at - dt < 0.12) { s.vy = JUMP * (feel.jump ?? 1); s.air = true; s.sq = 1.16; s.events.push("hop"); }
    if (act === "win" && !def.ownWin && [0.1, 0.95].some((a) => s.at >= a && s.at - dt < a)) { s.vy = 5.6; s.air = true; s.sq = 1.14; s.events.push("hop"); }
    if (s.air) {
      s.vy -= GRAV * dt; s.y += s.vy * dt;
      if (s.y <= 0) {
        const f = clamp(-s.vy / 7.5, 0, 1.2);
        s.y = 0; s.air = false; s.sqV -= 7.6 * f * feel.bounce; s.ripple = f; s.ripT = 0; s.events.push("land");
        if (act === "out" && !landed && f > 0.2) { landed = true; s.vy = 1.7; s.air = true; }
        else s.vy = 0;
      }
    }
    const ay = (s.vy - pvy) / dt; pvy = s.vy;
    const ax = (speed - pv) / dt; pv = speed;

    // squash and stretch
    const step2 = Math.sin(s.phase * 2);
    let sqTo = 1 + clamp(s.vy * 0.022, -0.08, 0.16) * (s.air ? 1 : 0);
    if (!s.air) sqTo += Math.sin(s.t * 2.6) * 0.014 * (1 - s.run) + s.run * (hop ? 0.09 : 0.045) * step2;
    s.sqV += ((sqTo - s.sq) * feel.k - s.sqV * feel.c) * dt;
    s.sq = clamp(s.sq + s.sqV * dt, s.flat ?? 0.55, 1.4);

    // the top of the body trails behind the feet
    const lagTo = -s.run * 0.05;
    s.lagV[0] += ((lagTo - s.lag[0]) * feel.lagK - s.lagV[0] * feel.lagC - clamp(ax, -60, 60) * 0.35) * dt;
    s.lag[0] = clamp(s.lag[0] + s.lagV[0] * dt, -0.5, 0.5);
    s.ripT += dt; s.ripple *= Math.exp(-dt * 4.2);
    s.flash = Math.max(0, s.flash - dt * 14); s.kick *= Math.exp(-dt * 13); s.light = Math.max(0, s.light - dt * 2.4);

    // default poses: goals for each bone, then the springs chase them
    for (const n in B) { const q = B[n]; q.toRot = [...(q.b.rest ?? [0, 0, 0])].map((v) => v * D); q.toMove = v3(); q.toScale = 1; }
    const aim = act !== "out" && act !== "win";
    let pitch = s.run * feel.lean, roll = 0, bob = 0;
    const sw = Math.sin(s.phase);
    const add = (n, x, y, z) => { const q = B[n]; if (q) { q.toRot[0] += x; q.toRot[1] += y; q.toRot[2] += z; } };
    if (s.run > 0.02 && !s.air) {
      if (hop) { bob = Math.abs(Math.sin(s.phase)) * 0.26 * s.run; }
      else if (!float) { bob = Math.abs(Math.cos(s.phase)) * 0.07 * s.run; roll = sw * feel.waddle * s.run; }
      add("legL", sw * 0.95 * s.run, 0, 0); add("legR", (hop ? sw : -sw) * 0.95 * s.run, 0, 0);
      if (B.legL) B.legL.toMove[1] = Math.max(0, Math.cos(s.phase)) * 0.12 * s.run;
      if (B.legR) B.legR.toMove[1] = Math.max(0, -Math.cos(s.phase)) * 0.12 * s.run;
      add("armL", -sw * 0.7 * s.run, 0, 0);
    }
    if (float) bob = 0.12 + Math.sin(s.t * 2.3) * 0.045;
    if (s.air) for (const [i, n] of legs.entries()) add(n, act === "out" ? 0.5 * Math.sin(s.t * 26 + i * 3) : i ? 0.55 : -0.6, 0, 0);
    add("armL", Math.sin(s.t * 2.6) * 0.05, 0, Math.sin(s.t * 2.6 + 1) * 0.05);
    if (aim) add("armR", -s.kick * 0.2 + Math.sin(s.t * 2.6 + 0.6) * 0.03, 0, 0);
    if (act === "jump" && s.air) add("armL", 0, 0, 0.9);
    pitch -= s.kick * 0.12;

    let eye = 0, open = 0, smile = 1, lid = 0, wide = 0;
    s.blinkAt -= dt;
    if (s.blinkAt < 0.13) eye = 3;
    if (s.blinkAt < 0) s.blinkAt = 1.6 + ((s.t * 7.13) % 1) * 2.6;
    if (act === "shoot") { eye = 0; lid = 0.25 * (1 - u); open = 0.95 * Math.max(0, 1 - s.at * 3); smile = 0.7; }
    if (act === "jump") { open = s.air ? 0.6 : 0; wide = 0.12; }
    if (act === "poke") { eye = 1; open = 0.7 * hump(u, 0, 1); }
    if (act === "hit") { eye = 4; open = 0.35; smile = -0.6; roll += 0.22 * Math.sin(s.at * 22) * (1 - u); pitch -= 0.24 * (1 - ease(u * 1.4)); add("armL", 0, 0, 0.8 * (1 - u)); }
    if (act === "out") {
      eye = 2; open = 0.25; smile = -0.5;
      roll = 1.42 * ease(s.at / 0.42) * (1 - ease((s.at - 2.1) / 0.3));
      const k = Math.min(1, roll);
      if (B.armL) add("armL", ...swing(B.armL.dir, [-0.2, -0.35, 0.9], k)); add("armR", 0.5 * roll, 0, 0);
      if (s.at > 2.1) { eye = 0; smile = 0.4; open = 0; }
      if (s.at > 2.12 && s.at - dt <= 2.12) { s.sqV += 4; }
    }
    if (act === "win") {
      eye = 1; open = 1; const up = ease(s.at / 0.2) * (1 - ease((s.at - 1.9) / 0.3)), wv = Math.sin(s.at * 15) * 0.25;
      add("armL", 0, 0, (2.0 + wv) * up); if (B.armR) add("armR", ...swing(B.armR.dir, [-0.85, 0.5 + wv, 0.15], up)); // out to the side, clear of the face
      if (!def.ownWin) s.spin = ease((s.at - 0.95) / 0.62) * Math.PI * 2;
      roll = Math.sin(s.at * 7.5) * 0.08 * up;
    }
    def.pose?.({ s, B, act, at: s.at, u, add, run: s.run, phase: s.phase, t: s.t, dt, ease, hump, set: (o) => { if (o.pitch != null) pitch = o.pitch; if (o.roll != null) roll = o.roll; if (o.bob != null) bob = o.bob; if (o.eye != null) eye = o.eye; if (o.open != null) open = o.open; if (o.smile != null) smile = o.smile; if (o.lid != null) lid = o.lid; } });

    // secondary motion: each soft bone is a little pendulum that feels the body move
    const F0 = [0, -clamp(ay, -160, 160) * 0.05 + clamp(s.sqV, -6, 6) * -1.3, -clamp(ax, -60, 60) * 0.06 - speed * 0.55 + (act === "hit" ? 0 : 0) - s.lagV[0] * 0.5];
    for (const n in B) {
      const q = B[n], limb = q.b.limb;
      const k = limb ? (q.b.k ?? 420) : q.k, c = limb ? (q.b.c ?? 26) : q.c;
      const d = rotVec(q.dir, q.rot), tq = cross(d, F0);
      if (!limb && q.b.sway) { const w = Math.sin(s.t * q.b.sway[1] + (q.b.sway[2] ?? 0)) * q.b.sway[0]; q.toRot[q.b.sway[3] ?? 2] += w; }
      for (let i = 0; i < 3; i++) {
        q.vel[i] += ((q.toRot[i] - q.rot[i]) * k - q.vel[i] * c + tq[i] * q.loose * 16) * dt;
        q.rot[i] = clamp(q.rot[i] + q.vel[i] * dt, -2.6, 2.6);
        q.move[i] += (q.toMove[i] - q.move[i]) * Math.min(1, dt * 22);
      }
      q.scale += (q.toScale - q.scale) * Math.min(1, dt * 18);
    }
    s.pitch += (pitch - s.pitch) * Math.min(1, dt * 16);
    s.roll += (roll - s.roll) * Math.min(1, dt * (act === "out" ? 30 : 18));
    s.bob = bob + (act === "out" ? Math.max(0, Math.sin(s.roll)) * (feel.side ?? 0.46) : 0); s.eye = eye; s.lid += (lid - s.lid) * Math.min(1, dt * 25); s.wide += (wide - s.wide) * Math.min(1, dt * 14);
    open = Math.max(open, def.mouth?.rest ?? 0);
    s.open += (open - s.open) * Math.min(1, dt * 22); s.smile += (smile - s.smile) * Math.min(1, dt * 14);

    if (act !== "idle" && act !== "run" && s.at >= T && !s.air) { s.act = "idle"; s.at = 0; s.spin = 0; }
  }
  return { s, start, step };
}

// The same bend as the vertex shader, for one point (the muzzle)
export function bendPoint(body, p, boneName, yaw) {
  const { s } = body, H = s.height;
  const q = s.B[boneName];
  if (q) { const r = rotVec([0, 1, 2].map((i) => p[i] - q.b.pivot[i]), q.rot); p = [0, 1, 2].map((i) => q.b.pivot[i] + r[i] + q.move[i]); }
  const h = clamp(p[1] / H, 0, 1.3), f = lerp(1, 1 / Math.sqrt(s.sq), lerp(1, 0.65, h));
  p = [p[0] * f, p[1] * s.sq, p[2] * f];
  p = rootTurn(s, p, yaw);
  const k = (Math.max(p[1], 0) / H) ** 2;
  return [p[0] + s.lag[0] * k, p[1] + s.y + (s.bob ?? 0), p[2]];
}
function rootTurn(s, p, yaw) {
  const c1 = Math.cos(s.pitch), s1 = Math.sin(s.pitch), c2 = Math.cos(s.roll), s2 = Math.sin(s.roll);
  let [x, y, z] = p;
  [y, z] = [y * c1 - z * s1, y * s1 + z * c1];
  [x, y] = [x * c2 - y * s2, x * s2 + y * c2];
  const a = yaw + s.spin, c = Math.cos(a), n = Math.sin(a);
  return [x * c + z * n, y, -x * n + z * c];
}
export function rootMatrix(s, yaw) {
  const X = rootTurn(s, [1, 0, 0], yaw), Y = rootTurn(s, [0, 1, 0], yaw), Z = rootTurn(s, [0, 0, 1], yaw);
  return new Float32Array([...X, ...Y, ...Z]);
}
