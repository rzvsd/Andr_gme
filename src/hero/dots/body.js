import { polygonize, openness } from "./mesh.js";
import { rotMatrix } from "./sdf.js";

// From a definition (family/*.js, things.js, arms.js) to one mesh: every part is a shape (sdf.js), every point knows its
// part and the springy bones it hangs on. The slow step (`buildMesh`) runs on the developer's computer only
// (scripts/bake-dots.mjs); the game reads the packed result (load.js). Pure: no three.js, no DOM.

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const partsOf = (def) => (def.allParts ??= [...def.parts, ...(def.eyes ? eyeParts(def.eyes) : [])]);
export const bonesOf = (def) => (def.allBones ??= Object.entries(def.bones ?? {}).map(([name, b]) => ({ name, ...b })));

function eyeParts(e) {
  return [-1, 1].filter((s) => !(e.one && s < 0)).map((s) => {
    const c = [e.one ? e.at[0] : s * e.at[0] + (e.shift ?? 0), e.at[1], e.at[2]];
    const r = e.size.map((v) => v * (e.odd?.[s < 0 ? 0 : 1] ?? 1));
    const m = rotMatrix(e.turn ? [e.turn[0], s * e.turn[1], s * (e.turn[2] ?? 0)] : null);
    return {
      name: s < 0 ? "eyeR" : "eyeL", eye: s, c, r, m, cell: 0.024, bone: e.bone, weight: e.weight, color: e.white ?? "#ffffff", gloss: 1, glow: e.glow ?? 0,
      shape: (x, y, z) => {
        let px = x - c[0], py = y - c[1], pz = z - c[2];
        if (m) [px, py, pz] = [m[0] * px + m[3] * py + m[6] * pz, m[1] * px + m[4] * py + m[7] * pz, m[2] * px + m[5] * py + m[8] * pz];
        const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
        const k1 = Math.hypot(px / r[0] ** 2, py / r[1] ** 2, pz / r[2] ** 2);
        return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
      },
    };
  });
}

// `quality` 1 is the finest mesh; 0.5 has a quarter of its triangles.
export function buildMesh(def, quality = 1) {
  const parts = partsOf(def);
  const bones = bonesOf(def);
  const boneIndex = (name) => {
    const i = bones.findIndex((b) => b.name === name);
    if (i < 0) throw new Error(`${def.id}: no bone "${name}"`);
    return i;
  };
  // Soft contact shade. `only`: parts that take turns in one place (the things, the weapons) shade only each other.
  const near = {};
  const around = (group = 0) => (near[group] ??= ((list) => (x, y, z) => {
    let d = 1e9;
    for (const p of list) d = Math.min(d, p.shape(x, y, z));
    return d;
  })(parts.filter((p) => !p.noShade && (p.only ?? 0) === group)));
  const own = (b, x, y, z) => { // how much a point follows its bone: 0 at the pivot, 1 at the tip
    const d = [0, 1, 2].map((i) => b.tip[i] - b.pivot[i]);
    const t = ((x - b.pivot[0]) * d[0] + (y - b.pivot[1]) * d[1] + (z - b.pivot[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
    return b.stiff ? ease(t / b.stiff) : clamp(t, 0, 1.25) ** (b.curl ?? 1);
  };
  const weights = (p, x, y, z) => {
    const name = typeof p.bone === "function" ? p.bone(x, y, z) : p.bone;
    if (!name) return [-1, 0, -1, 0];
    const i = boneIndex(name);
    const b = bones[i];
    const w = p.weight ? p.weight(x, y, z) : own(b, x, y, z);
    if (!b.parent) return [i, w, -1, 0];
    const j = boneIndex(b.parent);
    return [i, w, j, b.parentWeight ?? own(bones[j], ...b.pivot)];
  };
  const pos = [], nor = [], misc = [], bone = [], idx = [], runs = [];
  parts.forEach((p, pi) => {
    const m = polygonize(p.shape, (p.cell ?? 0.04) / quality);
    const base = pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) {
      const [x, y, z] = [m.pos[i], m.pos[i + 1], m.pos[i + 2]];
      const [a, b, c] = [m.nor[i], m.nor[i + 1], m.nor[i + 2]];
      pos.push(x, y, z);
      nor.push(a, b, c);
      misc.push(pi, p.noShade ? 1 : openness(around(p.only), x, y, z, a, b, c));
      bone.push(...weights(p, x, y, z));
    }
    runs.push([idx.length, m.idx.length]);
    for (const i of m.idx) idx.push(base + i);
  });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), misc: new Float32Array(misc), bone: new Float32Array(bone), idx: new Uint16Array(idx), runs };
}

// A mesh as a small file: places in 1/8000 units, normals and bone weights in bytes. `runs`: the triangles of each part.
export function packMesh(m) {
  const n = m.pos.length / 3;
  const t = m.idx.length;
  if (n > 65535) throw new Error("too many points");
  const v = new DataView(new ArrayBuffer(12 + m.runs.length * 4 + n * 15 + t * 2));
  let o = 0;
  const u32 = (x) => { v.setUint32(o, x, true); o += 4; };
  u32(n); u32(t); u32(m.runs.length);
  for (const [, count] of m.runs) u32(count);
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < 3; k += 1, o += 2) v.setInt16(o, Math.round(m.pos[i * 3 + k] * 8000), true);
    for (let k = 0; k < 3; k += 1, o += 1) v.setInt8(o, Math.round(m.nor[i * 3 + k] * 127));
    v.setUint8(o, Math.round(m.misc[i * 2 + 1] * 255));
    v.setUint8(o + 1, m.misc[i * 2]);
    v.setInt8(o + 2, m.bone[i * 4]);
    v.setInt8(o + 3, m.bone[i * 4 + 2]);
    v.setUint8(o + 4, Math.round(clamp(m.bone[i * 4 + 1], 0, 1.6) * 159));
    v.setUint8(o + 5, Math.round(clamp(m.bone[i * 4 + 3], 0, 1.6) * 159));
    o += 6;
  }
  for (const q of m.idx) { v.setUint16(o, q, true); o += 2; }
  return v.buffer;
}

export function unpackMesh(buffer) {
  const v = new DataView(buffer);
  const n = v.getUint32(0, true);
  const t = v.getUint32(4, true);
  const partCount = v.getUint32(8, true);
  let o = 12;
  const runs = [];
  for (let i = 0, from = 0; i < partCount; i += 1, o += 4) {
    const count = v.getUint32(o, true);
    runs.push([from, count]);
    from += count;
  }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), misc = new Float32Array(n * 2), bone = new Float32Array(n * 4);
  for (let i = 0; i < n; i += 1, o += 6) {
    for (let k = 0; k < 3; k += 1, o += 2) pos[i * 3 + k] = v.getInt16(o, true) / 8000;
    for (let k = 0; k < 3; k += 1, o += 1) nor[i * 3 + k] = v.getInt8(o) / 127;
    misc[i * 2 + 1] = v.getUint8(o) / 255;
    misc[i * 2] = v.getUint8(o + 1);
    bone[i * 4] = v.getInt8(o + 2);
    bone[i * 4 + 2] = v.getInt8(o + 3);
    bone[i * 4 + 1] = v.getUint8(o + 4) / 159;
    bone[i * 4 + 3] = v.getUint8(o + 5) / 159;
  }
  const idx = new Uint16Array(t);
  for (let i = 0; i < t; i += 1, o += 2) idx[i] = v.getUint16(o, true);
  return { pos, nor, misc, bone, idx, runs };
}

// What stands in until the real mesh is there: a ball for the body and one for each eye.
export function standInMesh(def) {
  const parts = partsOf(def);
  const pos = [], nor = [], misc = [], bone = [], idx = [], runs = [];
  parts.forEach((p, pi) => {
    const from = idx.length;
    const [c, r] = p.eye ? [p.c, p.r] : p.name === "body" ? [def.centre, [def.radius, def.radius, def.radius]] : [];
    if (c) {
      const base = pos.length / 3;
      for (let a = 0; a <= 12; a += 1) {
        for (let b = 0; b <= 16; b += 1) {
          const [s, y] = [Math.sin((a / 12) * Math.PI), Math.cos((a / 12) * Math.PI)];
          const n = [s * Math.sin((b / 8) * Math.PI), y, s * Math.cos((b / 8) * Math.PI)];
          pos.push(...n.map((v, k) => c[k] + v * r[k]));
          nor.push(...n);
          misc.push(pi, 1);
          bone.push(-1, 0, -1, 0);
          if (a < 12 && b < 16) { const q = base + a * 17 + b; idx.push(q, q + 17, q + 1, q + 1, q + 17, q + 18); }
        }
      }
    }
    runs.push([from, idx.length - from]);
  });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), misc: new Float32Array(misc), bone: new Float32Array(bone), idx: new Uint16Array(idx), runs };
}
