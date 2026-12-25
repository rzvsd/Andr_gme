import * as THREE from "three";
import { buildDot } from "../../../../src/hero/dots/buildDot.js";
import { createDotMotion } from "../../../../src/hero/dots/motion.js";
import { getMember } from "../../../../src/hero/dots/family/index.js";
import { firstWorld } from "../../../../src/hero/dots/world.js";
import { CHAMPION_LOOKS } from "../../../../src/hero/dots/champions/index.js";
import { tierLook } from "../../../../src/hero/dots/champions/tiers.js";
import { EV, createRigState } from "../../../../src/hero/lantern/rigState.js";

const grid = document.getElementById("grid");
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.setClearColor(0, 0);
renderer.setScissorTest(true);
const params = new URLSearchParams(location.search);
if (params.get("cols")) grid.style.gridTemplateColumns = `repeat(${params.get("cols")},minmax(0,1fr))`;

function actor(def, x, team = 1, seed = 0) {
  const scene = new THREE.Scene();
  const rig = buildDot(def, { size: "big", light: "menu" });
  const motion = createDotMotion(def, { menu: true, seed });
  rig.setWorld(def.id === "dot" ? firstWorld("dot") : null);
  motion.setWorld(def.id === "dot" ? firstWorld("dot") : null);
  rig.setTeam(team);
  scene.add(rig.root);
  const state = createRigState();
  state.x = x;
  state.facing = -1;
  return { def, rig, motion, state, x };
}

const TIER = Number(new URLSearchParams(location.search).get("tier") || 1);
const cards = CHAMPION_LOOKS.map((base, i) => {
  const def = tierLook(base.id, TIER);
  const el = document.createElement("div");
  el.className = "card";
  el.innerHTML = `<span class="t"><span class="n">${def.name}</span><small>${def.kind}</small></span><b>${i + 1}</b><div class="stage"></div><span class="bio">${def.bio.join(" · ")}</span>`;
  grid.append(el);
  const champ = actor(def, 0.85, 1, i);
  const dot = actor(getMember("dot"), -1.25, 0, i + 3);
  dot.state.facing = 1;
  const scene = new THREE.Scene();
  scene.add(champ.rig.root, dot.rig.root);
  return { el, stage: el.querySelector(".stage"), scene, list: [champ, dot] };
});

let act = "idle";
let tick = 0;
let dark = false;
let t0 = performance.now();
const acts = [["idle", "Stand"], ["run", "Run"], ["jump", "Jump"], ["shoot", "Shoot"], ["hit", "Get hit"], ["win", "Win"], ["dark", "Lights low"]];
const nav = document.getElementById("acts");
for (const [id, label] of acts) {
  const b = document.createElement("button");
  b.textContent = label;
  b.dataset.id = id;
  b.setAttribute("aria-pressed", id === "idle");
  b.onclick = () => {
    if (id === "dark") { dark = !dark; document.body.classList.toggle("dark", dark); b.setAttribute("aria-pressed", dark); for (const c of cards) for (const a of c.list) a.rig.setDark(dark); return; }
    act = id; t0 = performance.now(); tick = 0;
    for (const x of nav.querySelectorAll("button:not([data-id=dark])")) x.setAttribute("aria-pressed", x.dataset.id === id);
  };
  nav.append(b);
}
if (params.get("act")) nav.querySelector(`[data-id=${params.get("act")}]`)?.click();
if (params.has("dark")) nav.querySelector("[data-id=dark]").click();

function drive(a, i) {
  const s = a.state;
  s.ev = 0; s.vx = 0;
  const k = tick % 120;
  if (act === "run") s.vx = 4.5 * s.facing;
  if (act === "jump") { if (k === 0) { s.ev = EV.jump; s.onGround = false; s.vy = 8; } else if (!s.onGround) { s.vy -= 22 / 60; s.y += s.vy / 60; if (s.y <= 0) { s.y = 0; s.onGround = true; s.vy = 0; s.ev = EV.land; } } }
  if (act === "shoot" && k % 40 === 0) s.ev = EV.shot;
  if (act === "hit" && k === 0) { s.ev = EV.hit; s.hitDir = -s.facing; }
  if (act === "win" && k === 0) s.ev = EV.win;
  if (act !== "jump") { s.y = 0; s.onGround = true; s.vy = 0; }
  a.motion.step(s, 1 / 60);
}

let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  while (acc >= 1 / 60) { acc -= 1 / 60; tick += 1; for (const c of cards) c.list.forEach(drive); }
  const w = innerWidth, h = innerHeight;
  if (canvas.width !== Math.round(w * renderer.getPixelRatio())) renderer.setSize(w, h, false);
  renderer.setScissor(0, 0, w, h); renderer.setViewport(0, 0, w, h); renderer.clear();
  for (const c of cards) {
    const r = c.stage.getBoundingClientRect();
    if (r.bottom < 0 || r.top > h) continue;
    const box = { w: 4.4, h: 2.75 };
    const unit = Math.min(r.width / box.w, r.height / box.h);
    const hw = r.width / unit / 2, hh = r.height / unit;
    const cam = new THREE.OrthographicCamera(-hw - 0.1, hw - 0.1, hh - 0.12, -0.12, 0.1, 50);
    cam.position.z = 10;
    for (const a of c.list) { a.motion.apply(a.rig, 1); a.rig.setRimPx?.(2.5, unit); }
    const y = h - r.bottom;
    renderer.setViewport(r.left, y, r.width, r.height);
    renderer.setScissor(r.left, y, r.width, r.height);
    renderer.render(c.scene, cam);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
let ready = false; Promise.all(cards.flatMap((c) => c.list.map((a) => a.rig.loaded))).then(() => { ready = true; }); window.__ready = () => ready;
