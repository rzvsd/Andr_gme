// Haunt lab (T-484): heroes side by side in the dark, drawn by the game's own rig, with the eyes and grin of haunt.js.
// ?ids=gulp1,nap1,dot1&w=1688&h=780&lit=0|1&eyes=&grin=   (eyes/grin fixed values; else window.__moment(kind) plays one)
import * as THREE from "three";
import { buildDot } from "../../../src/hero/dots/buildDot.js";
import { createDotMotion } from "../../../src/hero/dots/motion.js";
import { readyMesh, loadMesh } from "../../../src/hero/dots/load.js";
import { createRigState } from "../../../src/hero/lantern/rigState.js";
import { getHeroDef } from "../../../src/scenes/versus/versusHeroLayer.js";
import { createHaunt } from "../../../src/hero/haunt.js";

const q = new URLSearchParams(location.search);
const ids = (q.get("ids") ?? "gulp1,nap1,dot1").split(",");
const W = +(q.get("w") ?? 1688), H = +(q.get("h") ?? 780);
const size = q.get("size") ?? "big";
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setClearColor(new THREE.Color(q.get("bg") ?? "#020206"));
const scene = new THREE.Scene();
const unitsH = +(q.get("units") ?? 2.7), unitsW = unitsH * (W / H);
const camera = new THREE.OrthographicCamera(-unitsW / 2, unitsW / 2, unitsH - 0.25, -0.25, 0.1, 50);
camera.position.z = 10;
const actors = ids.map((id, i) => {
  const def = getHeroDef(id);
  const rig = buildDot(def.member, { size, light: "match" });
  const motion = createDotMotion(def.member, { menu: true, seed: i + 1 });
  rig.setWorld(def.world); motion.setWorld(def.world);
  if (q.get("arm")) rig.setArm(q.get("arm"));
  const place = new THREE.Group();
  place.position.x = (i + 0.5 - ids.length / 2) * (unitsW / ids.length);
  place.add(rig.root); scene.add(place);
  return { def, rig, motion, state: createRigState(), haunt: createHaunt() };
});
const need = [...new Set(actors.flatMap((a) => [a.def.id, "things", "arms"]))];
need.forEach((id) => loadMesh(id, size));
const fixed = q.has("eyes") || q.has("grin") ? { eyes: +(q.get("eyes") ?? 0), grin: +(q.get("grin") ?? 0) } : null;
const lit = q.get("lit") === "1";
window.__ready = () => need.every((id) => readyMesh(id, size));
window.__moment = (kind, charge = 0.8) => actors.forEach((a) => (kind === "glow" ? a.haunt.glow(charge) : a.haunt[kind]()));
window.__tick = (n = 1) => {
  let face = null;
  for (let k = 0; k < n; k += 1) for (const a of actors) { a.state.ev = 0; a.motion.step(a.state, 1 / 60); a.face = a.haunt.step(1 / 60); }
  for (const a of actors) {
    a.motion.apply(a.rig, 1); a.rig.setRim("#4fd1ff"); a.rig.setDim(1); a.rig.setRimPx(2, H / unitsH);
    a.rig.setHaunt(lit ? null : fixed ?? a.face);
    face = a.face;
  }
  renderer.render(scene, camera);
  return face && { ...face };
};
window.__tick(1);
