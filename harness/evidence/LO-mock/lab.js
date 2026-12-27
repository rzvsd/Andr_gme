// Mockup lab (LIGHTS OUT!): heroes side by side, drawn by the game's own rig (buildDot + motion.js), big.
// ?ids=gulp,gulp1,gulp4&dark=0|1&w=1600&h=700&act=idle|win|walk&bg=#hex
import * as THREE from "three";
import { buildDot } from "../../../src/hero/dots/buildDot.js";
import { createDotMotion } from "../../../src/hero/dots/motion.js";
import { readyMesh, loadMesh } from "../../../src/hero/dots/load.js";
import { createRigState, EV } from "../../../src/hero/lantern/rigState.js";
import { getHeroDef } from "../../../src/scenes/versus/versusHeroLayer.js";

const q = new URLSearchParams(location.search);
const ids = (q.get("ids") ?? "gulp,gulp1,gulp4").split(",");
const W = +(q.get("w") ?? 1600), H = +(q.get("h") ?? 700);
const dark = q.get("dark") === "1";
const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(+(q.get("dpr") ?? 1));
renderer.setSize(W, H);
renderer.setClearColor(new THREE.Color(q.get("bg") ?? (dark ? "#020206" : "#1b2140")));
const scene = new THREE.Scene();
const unitsH = +(q.get("units") ?? 2.7), unitsW = unitsH * (W / H);
const camera = new THREE.OrthographicCamera(-unitsW / 2, unitsW / 2, unitsH - 0.25, -0.25, 0.1, 50);
camera.position.z = 10;
const actors = ids.map((id, i) => {
  const def = getHeroDef(id);
  const rig = buildDot(def.member, { size: q.get("size") ?? "big", light: "menu" });
  const motion = createDotMotion(def.member, { menu: true, seed: i + 1 });
  rig.setWorld(def.world); motion.setWorld(def.world);
  rig.setDark(dark);
  if (q.get("arm")) rig.setArm(q.get("arm"));
  const place = new THREE.Group();
  place.position.x = (i + 0.5 - ids.length / 2) * (unitsW / ids.length);
  place.add(rig.root); scene.add(place);
  return { def, rig, motion, state: createRigState() };
});
const need = [...new Set(actors.flatMap((a) => [a.def.id, ...(a.def.world.things.length ? ["things"] : [])]))];
need.forEach((id) => loadMesh(id, q.get("size") ?? "big"));
let t = 0;
window.__ready = () => need.every((id) => readyMesh(id, q.get("size") ?? "big"));
window.__tick = (n = 1, ev = 0) => {
  for (let k = 0; k < n; k += 1) for (const a of actors) { a.state.ev = k === 0 ? ev : 0; a.motion.step(a.state, 1 / 60); }
  for (const a of actors) { a.motion.apply(a.rig, 1); a.rig.setRim(q.get("rim") ?? "#4fd1ff"); a.rig.setDim(1); a.rig.setRimPx?.(0, 1); }
  renderer.render(scene, camera);
};
window.__win = () => window.__tick(1, EV.win);
window.__hit = () => window.__tick(1, EV.hit);
const live = q.get("live") !== "0";
function loop() { if (live) window.__tick(1); requestAnimationFrame(loop); }
loop();
