import * as THREE from "three";
import { COLORS } from "../../theme/tokens.js";
import { ARMS_DEF, ARM_IDS } from "./arms.js";
import { bonesOf, partsOf, standInMesh } from "./body.js";
import { keep, loadMesh, meshOf, readyMesh } from "./load.js";
import { BONE_FLOATS as BONE, POSE, bendPoint, rootMatrix } from "./motion.js";
import { fragmentShader, toLinear, vertexShader } from "./paint.js";
import { THINGS, THINGS_DEF } from "./things.js";
import { COLOURS } from "./world.js";

// One Dot family character in three.js: the body, the things on it and the weapon in its hand, each one draw call plus
// one for its team outline. The shader brings its own light, so a character looks the same on every map; the scene
// decides only whether it is lit (`setDark`) and shown. motion.js writes the pose.
// Meshes are shared by all rigs of a size and stay in memory; a rig owns its materials.

const TEAM = [COLORS.p1, COLORS.p2];
const LIGHT = {
  menu: { key: [0.98, 0.95, 0.9], sky: [0.34, 0.36, 0.42], ground: [0.2, 0.15, 0.17], rim: [0.55, 0.6, 0.75] },
  match: { key: [0.98, 0.96, 0.92], sky: [0.27, 0.3, 0.42], ground: [0.13, 0.13, 0.19], rim: [0.4, 0.5, 0.8] },
};
const HULL_ORDER = 5; // after the arena: the outline writes no depth, so nothing may be drawn over it later
const ARM_SIZE = 1.05;
const HAUNT_TINT = "#fff1cf"; // the glow of eyes and grin in the dark, for a hero without its own (def.haunt.tint)
const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));

// ---------- geometry ----------
const geometries = new Map(); // mesh -> { all: BufferGeometry, cuts: Map(key -> geometry of some parts) }
function geometryOf(mesh, size) {
  if (!geometries.has(mesh)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(mesh.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(mesh.nor, 3));
    g.setAttribute("misc", new THREE.BufferAttribute(mesh.misc, 2));
    g.setAttribute("bone", new THREE.BufferAttribute(mesh.bone, 4));
    g.setIndex(new THREE.BufferAttribute(mesh.idx, 1));
    geometries.set(mesh, { all: keep(g, size), cuts: new Map() });
  }
  return geometries.get(mesh);
}
// The same points with the triangles of some parts only.
function cutOf(mesh, size, key, wanted) {
  const { all, cuts } = geometryOf(mesh, size);
  if (!cuts.has(key)) {
    const runs = mesh.runs.filter((_, part) => wanted(part));
    const idx = new Uint16Array(runs.reduce((n, [, count]) => n + count, 0));
    let o = 0;
    for (const [from, count] of runs) { idx.set(mesh.idx.subarray(from, from + count), o); o += count; }
    const g = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(all.attributes)) g.setAttribute(name, attribute);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    cuts.set(key, keep(g, size));
  }
  return cuts.get(key);
}
const EMPTY = keep(new THREE.BufferGeometry(), "small"); // for a part that is not shown

// ---------- the rig ----------
const sources = new Map(); // def id -> shader text
function shaderOf(def, bones) {
  if (!sources.has(def.id)) sources.set(def.id, { vertexShader: vertexShader(bones), fragmentShader: fragmentShader(def) });
  return sources.get(def.id);
}

// size: "big" for a menu, "small" for a match. light: "menu" or "match".
export function buildDot(def, { size = "big", light = "menu" } = {}) {
  const root = new THREE.Group();
  root.name = def.id;
  const mirror = new THREE.Group();
  const scaled = new THREE.Group();
  scaled.scale.setScalar(def.size);
  const weapon = new THREE.Object3D();
  weapon.name = "weapon-anchor";
  root.add(mirror);
  mirror.add(scaled);
  scaled.add(weapon);

  const L = LIGHT[light];
  const uniforms = { // shared by every material of this rig
    uPal: { value: new Float32Array(12) }, uHullCol: { value: new THREE.Color() }, uLit: { value: 1 }, uDim: { value: 1 }, uNight: { value: 0 }, uDesign: { value: 0 },
    uFace: { value: new THREE.Vector4(0, 0, 0, 1) }, uMood: { value: new THREE.Vector4() }, uFlash: { value: 0 },
    uKeyCol: { value: L.key }, uSky: { value: L.sky }, uGround: { value: L.ground }, uRim: { value: L.rim },
    uRoot: { value: new Float32Array(9) }, uBody: { value: new THREE.Vector4(1, def.height, 0, 0) }, uLift: { value: new THREE.Vector2() },
    uHaunt: { value: new THREE.Vector4() }, uHauntCol: { value: toLinear(def.haunt?.tint ?? HAUNT_TINT) },
  };
  const hullWidth = { value: 0.1 };
  const owned = [];
  const meshes = [];
  function layer(partDef, parent, noFlash = false) {
    const bones = bonesOf(partDef);
    const n = bones.length;
    const own = {
      uPiv: { value: new Float32Array(n * 3) }, uRot: { value: new Float32Array(n * 3) }, uMov: { value: new Float32Array(n * 3) }, uSca: { value: new Float32Array(n).fill(1) },
    };
    bones.forEach((b, i) => own.uPiv.value.set(b.pivot, i * 3));
    const shader = { ...shaderOf(partDef, n), glslVersion: THREE.GLSL3 };
    const use = { ...uniforms, ...(n && own), ...(noFlash && { uFlash: { value: 0 } }) };
    const paint = new THREE.RawShaderMaterial({ ...shader, uniforms: { ...use, uHull: { value: 0 } } });
    const hull = new THREE.RawShaderMaterial({ ...shader, uniforms: { ...use, uHull: hullWidth }, side: THREE.BackSide, depthWrite: false });
    owned.push(paint, hull);
    const pair = [new THREE.Mesh(EMPTY, hull), new THREE.Mesh(EMPTY, paint)];
    pair.forEach((mesh, i) => {
      mesh.name = `${partDef.id}-${i ? "paint" : "hull"}`;
      mesh.frustumCulled = false; // the shader moves the points
      mesh.renderOrder = HULL_ORDER + i;
      parent.add(mesh);
      meshes.push(mesh);
    });
    return { own, n, show(geometry) { for (const mesh of pair) { mesh.geometry = geometry ?? EMPTY; mesh.visible = Boolean(geometry); } } };
  }
  const body = layer(def, scaled);
  const things = layer(THINGS_DEF, scaled);
  const arms = layer(ARMS_DEF, weapon);
  weapon.scale.setScalar(ARM_SIZE / def.size);

  let hauntTint = def.haunt?.tint ?? HAUNT_TINT;
  const state = { team: 0, dark: false, haunt: false, faceSize: 1, glowUp: false, world: null, arm: "base", disposed: false, ready: false, front: 0 }; // front: how far it stands before the others (z)
  const handBone = bonesOf(def).findIndex((b) => b.name === "armL");

  function showThings() {
    const mesh = readyMesh("things", size);
    const on = THINGS.map((t, i) => (state.world?.things.some((k) => k.id === t.id) ? i : -1)).filter((i) => i >= 0);
    things.show(mesh && on.length ? cutOf(mesh, size, on.join(), (part) => on.includes(partsOf(THINGS_DEF)[part].thing)) : null);
  }
  function showArm() {
    const mesh = readyMesh("arms", size);
    arms.show(mesh && ARM_IDS.includes(state.arm) ? cutOf(mesh, size, state.arm, (part) => partsOf(ARMS_DEF)[part].arm === state.arm) : null);
  }
  function showBody() {
    const mesh = readyMesh(meshOf(def), size);
    state.ready = Boolean(mesh);
    body.show(geometryOf(mesh ?? ((def.standIn ??= {})[size] ??= standInMesh(def)), size).all);
  }
  function show() {
    if (state.disposed) return;
    showBody();
    showThings();
    showArm();
  }
  show();
  const loaded = Promise.all([meshOf(def), "things", "arms"].map((id) => loadMesh(id, size).then(show)));

  const colour = new THREE.Color();
  const rig = {
    def, root, loaded, meshes,
    anchors: { weapon },
    materials: { owned },
    state,

    // The player's world (world.js): colours, design, and which things are drawn. motion.setWorld places them.
    setWorld(world) {
      state.world = world;
      const pal = COLOURS[world?.colour]?.pal ?? def.pal;
      [...pal, ...def.pal.slice(pal.length)].forEach((hex, i) => uniforms.uPal.value.set(toLinear(hex), i * 3));
      uniforms.uDesign.value = world?.design ?? 0;
      showThings();
    },
    // A figure of a memory (levels 101-110): its colours are nearly washed out.
    setFaded(on) {
      const pal = uniforms.uPal.value, wash = toLinear("#cfc8e6");
      rig.setWorld(state.world);
      if (on) for (let i = 0; i < pal.length; i += 1) pal[i] += (wash[i % 3] - pal[i]) * 0.62;
    },
    // The weapon in the hand: an id of arms.js, or null for a bare hand.
    setArm(id) {
      state.arm = id;
      showArm();
    },
    setTeam(team) {
      state.team = team ? 1 : 0;
      rig.setRim(TEAM[state.team]);
    },
    setRim(hex) {
      uniforms.uHullCol.value.copy(colour.set(hex).convertLinearToSRGB()).multiplyScalar(0.92);
    },
    // The own character without a light on it: dark, with its eyes and lamps on.
    setDark(on) {
      state.dark = Boolean(on);
      uniforms.uLit.value = on ? 0 : 1;
    },
    // Night lights: little lamps all over the ground. The look a character earns with 10 wins.
    setGlowUp(on) {
      state.glowUp = Boolean(on);
      uniforms.uNight.value = on ? 1 : 0;
    },
    // In the dark (haunt.js): the body, the outline, the weapon and the things are not drawn, only the eyes (open by
    // `eyes`, 0..1), the grin (open from its middle by `grin`, 0..1) and, for a hero whose sign they are, its lights.
    // null draws the whole hero again. Only the look: never the fighter or its hit box.
    // shade: a shadow that light falls on: its body is a black shape, with its eyes. size: how much larger the face is.
    // crown: 0..1, how bright its crown glows by itself (Eclipse: the honest sign before a shot).
    // tint: the colour its eyes and grin glow in, when it is not the hero's own (a copy: story/team.js); it stays.
    setHaunt(h) {
      if (h?.tint && h.tint !== hauntTint) uniforms.uHauntCol.value = toLinear(hauntTint = h.tint);
      const on = Boolean(h) && (h.shade || h.eyes > 0 || h.grin > 0 || h.crown > 0);
      state.haunt = on && !h.shade;
      state.faceSize = state.haunt ? h.size ?? 1 : 1;
      uniforms.uHaunt.value.set(on ? (h.shade ? 2 : 1) : 0, on ? clamp01(h.eyes) : 0, on ? clamp01(h.grin) : 0, def.haunt?.lights ? 1 : def.haunt?.crown ? clamp01(h?.crown ?? 0) : 0);
    },
    setDim(k) {
      uniforms.uDim.value = k;
    },
    // Outline width in px at the renderer's px per unit; call it before each render.
    setRimPx(px, unitPx) {
      if (Number.isFinite(px) && Number.isFinite(unitPx)) hullWidth.value = px / Math.max(1e-6, unitPx);
    },
    // One pose of motion.js.
    pose(p, yaw) {
      // A larger face in the dark (haunt.js) grows from its own middle, not from the feet.
      root.scale.setScalar(state.faceSize);
      root.position.set(p[POSE.x], p[POSE.y] - (state.faceSize - 1) * def.height * def.size * 0.4, state.front);
      // It turns like a ball, never like a card: at most a quarter narrower on the way.
      const wide = 0.74 + 0.26 * Math.abs(p[POSE.face]);
      mirror.scale.x = p[POSE.face] < 0 ? -wide : wide;
      rootMatrix(p, yaw, uniforms.uRoot.value);
      uniforms.uBody.value.set(p[POSE.sq], def.height, p[POSE.ripple], p[POSE.ripT]);
      uniforms.uLift.value.set(p[POSE.lag], p[POSE.bob]);
      uniforms.uFace.value.set(p[POSE.eye], p[POSE.lid], p[POSE.open], p[POSE.smile]);
      uniforms.uMood.value.set(p[POSE.lookX], p[POSE.lookY], p[POSE.wide], p[POSE.light] * 0.8);
      uniforms.uFlash.value = p[POSE.flash] * 0.75;
      let o = POSE.HEAD;
      for (const { own, n } of [body, things]) {
        for (let i = 0; i < n; i += 1, o += BONE) {
          for (let k = 0; k < 3; k += 1) { own.uRot.value[i * 3 + k] = p[o + k]; own.uMov.value[i * 3 + k] = p[o + 3 + k]; }
          own.uSca.value[i] = p[o + 6];
        }
      }
      const hand = bendPoint(def, p, def.hand, handBone, yaw);
      weapon.position.set(hand[0], hand[1], hand[2]);
      weapon.rotation.set(0, -0.3, p[POSE.kick] * 0.5 + p[POSE.roll] * 0.9);
    },
    // Only one thing of its world, with its foot at 0: a picture of a toy (after `pose`).
    showToy(id) {
      const i = THINGS.findIndex((t) => t.id === id);
      const { uRot, uMov, uSca } = things.own;
      for (const [k, scale] of [[i * 2, 1], [i * 2 + 1, 1]]) {
        uRot.value.fill(0, k * 3, k * 3 + 3);
        uMov.value.fill(0, k * 3, k * 3 + 3);
        uSca.value[k] = scale;
      }
      if (THINGS[i].flies || THINGS[i].level) uMov.value[i * 6 + 1] = THINGS[i].flies ? 0.3 : -0.2; // these have no foot
      scaled.scale.setScalar(1);
      body.show(null);
      arms.show(null);
    },
    dispose() {
      if (state.disposed) return;
      state.disposed = true;
      root.removeFromParent();
      for (const material of owned) material.dispose();
    },
  };
  rig.setWorld(null);
  rig.setTeam(0);
  return rig;
}
