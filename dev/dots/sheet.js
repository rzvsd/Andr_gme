// Check sheets of the Dot family, drawn by the game's own code. Open /dev/dots/index.html?view=big (npm run dev).
// view: big, match (21 px per unit, dark and lit), poses, worlds, designs, arms, shapes; hero=id for poses.
import * as THREE from "three";
import { EV, createRigState } from "../../src/hero/lantern/rigState.js";
import { ARM_IDS } from "../../src/hero/dots/arms.js";
import { buildDot } from "../../src/hero/dots/buildDot.js";
import { FAMILY, getMember } from "../../src/hero/dots/family/index.js";
import { createDotMotion } from "../../src/hero/dots/motion.js";
import { COLOURS, DESIGNS, EMPTY_WORLD, firstWorld, rivalWorld } from "../../src/hero/dots/world.js";

const q = new URLSearchParams(location.search);
const view = q.get("view") ?? "big";
const hero = getMember(q.get("hero")) ?? FAMILY[0];
const cells = [];
const still = (n, set) => (step) => { for (let i = 0; i < n; i += 1) step(set?.(i) ?? {}); };
const add = (def, o = {}) => cells.push({ def, ...o });
let [cols, W, H, ppu] = [4, 1200, 760, 120];

if (view === "big") for (const d of FAMILY) add(d, { world: firstWorld(d.id), label: `${d.name} · ${d.kind}` });
if (view === "family") { [W, H, ppu] = [1280, 800, 112]; for (const d of FAMILY) add(d, { world: firstWorld(d.id), arm: ARM_IDS[(FAMILY.indexOf(d) * 5) % 12], label: d.name.toUpperCase() }); }
if (view === "poses") {
  [cols, ppu] = [5, 95];
  const at = { idle: still(30), run: still(40, () => ({ vx: 7 })), jump: still(14, (i) => ({ ev: i ? 0 : EV.jump, onGround: false, vy: 12 - i * 0.7 })), fall: still(20, (i) => ({ onGround: false, vy: -i })),
    land: still(24, (i) => ({ onGround: i > 18, vy: i > 18 ? 0 : -12, ev: i === 19 ? EV.land : 0 })), shoot: still(34, (i) => ({ ev: i === 30 ? EV.shot : 0 })), hit: still(36, (i) => ({ ev: i === 30 ? EV.hit : 0 })),
    out: still(70, () => ({ ko: true })), win: still(22, (i) => ({ ev: i ? 0 : EV.win })), left: still(30, () => ({ facing: -1, vx: -7 })) };
  for (const [label, run] of Object.entries(at)) add(hero, { run, label, world: firstWorld(hero.id), light: "match", yaw: 1 });
}
if (view === "match" || view === "dark") {
  [cols, W, H, ppu] = [8, 1000, 300, 21];
  for (const facing of [1, -1]) for (const d of FAMILY) add(d, { light: "match", size: "small", world: facing > 0 ? firstWorld(d.id) : rivalWorld(d.id, 5, 1), facing, team: facing > 0 ? 0 : 1, dark: view === "dark" });
}
if (view === "shapes") { [cols, W, H, ppu] = [8, 1000, 200, 60]; for (const d of FAMILY) add(d, { light: "match", shape: true, rim: "#ffffff" }); }
if (view === "worlds") for (let i = 0; i < 8; i += 1) add(FAMILY[i], { world: rivalWorld(FAMILY[i].id, 4, i + 3), label: FAMILY[i].name });
if (view === "designs") { for (const [i, d] of DESIGNS.entries()) add(FAMILY[i % 8], { world: { ...EMPTY_WORLD, design: i }, label: d.name, glowUp: i % 2 === 1 }); }
if (view === "blind") { [cols, W, H, ppu] = [8, 1000, 90, 21]; for (const d of FAMILY) add(d, { light: "match", size: "small" }); }
if (view === "night") for (const [i, d] of FAMILY.entries()) add(d, { light: "match", world: firstWorld(d.id), glowUp: true, dark: i % 2 === 1 });
if (view === "colours") { for (const id of Object.keys(COLOURS)) add(hero, { world: { ...firstWorld(hero.id), colour: id }, label: COLOURS[id].name }); }
if (view === "arms") { [cols, ppu] = [4, 110]; for (const id of ARM_IDS) add(FAMILY[ARM_IDS.indexOf(id) % 8], { arm: id, label: id, light: "match" }); H = 1140; }

const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Number(q.get("dpr") ?? devicePixelRatio));
renderer.setSize(W, H);
renderer.setClearColor(["match", "blind"].includes(view) ? "#1c2a55" : view === "dark" || view === "shapes" ? "#05070d" : "#16224a");
const scene = new THREE.Scene();
const rows = Math.ceil(cells.length / cols);
const camera = new THREE.OrthographicCamera(0, W / ppu, 0, -H / ppu, 0.1, 50);
camera.position.z = 20;
const list = cells.map((cell, i) => {
  const rig = buildDot(cell.def, { size: cell.size ?? "big", light: cell.light ?? "menu" });
  const motion = createDotMotion(cell.def, { menu: cell.light !== "match", seed: i });
  const x = ((i % cols) + 0.5) * (W / cols) - (view === "family" ? 24 : 0);
  const y = (Math.floor(i / cols) + 1) * (H / rows) - (["match", "dark", "blind"].includes(view) ? 30 : 40);
  const place = new THREE.Group();
  place.position.set(x / ppu, -y / ppu, 0);
  place.add(rig.root);
  scene.add(place);
  rig.setWorld(cell.world ?? EMPTY_WORLD);
  motion.setWorld(cell.world ?? EMPTY_WORLD);
  rig.setTeam(cell.team ?? 0);
  if (cell.rim) rig.setRim(cell.rim);
  rig.setDark(cell.dark);
  rig.setShape(cell.shape);
  rig.setGlowUp(cell.glowUp);
  if (cell.arm) rig.setArm(cell.arm);
  if (cell.shape) rig.setArm(null);
  const state = createRigState();
  const step = (set) => { Object.assign(state, { ev: 0, vx: 0, vy: 0, onGround: true, facing: cell.facing ?? 1 }, set); motion.step(state, 1 / 60); };
  (cell.run ?? still(30))(step);
  if (cell.label) {
    const p = document.createElement("div");
    p.textContent = cell.label;
    p.style.cssText = `position:absolute;left:${x - 80}px;width:160px;text-align:center;top:${y + 8}px`;
    document.body.append(p);
  }
  return { rig, motion, step };
});
function draw() {
  for (const { rig, motion } of list) { motion.apply(rig, 1); rig.setRimPx(2, ppu); }
  renderer.render(scene, camera);
}
draw();
await Promise.all(list.map((a) => a.rig.loaded));
draw();
document.title = "ready";
if (q.has("live")) renderer.setAnimationLoop(() => { for (const a of list) a.step({}); draw(); });
window.sheet = { list, renderer };
