import * as THREE from "three";
import { createFighterView } from "../../../../src/tower/fighterView.js";
import { getHeroDef } from "../../../../src/scenes/versus/versusHeroLayer.js";
import { EV } from "../../../../src/hero/lantern/rigState.js";

// T-395 lab: one champion and Dot on a floor, drawn by the match's fighter view. ?id=krag ?tier=2 ?reduce
const IDS = ["krag", "bolt", "eclipse", "crater", "frost", "viper", "maw", "zorg"];
const params = new URLSearchParams(location.search);
const tier = Number(params.get("tier") || 1);
let pick = Math.max(0, IDS.indexOf(params.get("id") || "krag"));
const DT = 1 / 60;

const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.setClearColor(0, 0);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight("#dfe8ff", "#3a3f4a", 0.9));
const sun = new THREE.DirectionalLight("#ffffff", 1.2);
sun.position.set(4, 10, 12);
scene.add(sun);
const floor = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 3), new THREE.MeshToonMaterial({ color: "#4b3f73" }));
floor.position.set(0, -0.5, -0.5);
scene.add(floor);

const fighter = (x, facing, team) => ({ x, y: 0, vx: 0, vy: 0, onGround: true, climbing: null, facing, ko: 0, locker: null, reveal: 0, team, hitDir: 0, ev: 0 });
const hero = { f: fighter(-2.6, 1, 0), view: createFighterView(scene, getHeroDef("dot")) };
let champ = null;
function makeChamp() {
  champ?.view.dispose();
  const id = tier > 1 ? `${IDS[pick]}-${tier}` : IDS[pick];
  champ = { f: fighter(1.6, -1, 1), view: createFighterView(scene, getHeroDef(id), { reduceFlashing: params.has("reduce") }) };
  document.getElementById("name").textContent = `${getHeroDef(id).name} (tier ${tier})`;
}
makeChamp();
const all = () => [hero, champ];

function tick() {
  for (const a of all()) { a.view.endStep(a.f, DT, false); a.f.ev = 0; }
}
function enter() {
  champ.f.ev = EV.respawn; // as a new round does: the entrance must survive it
  champ.view.entrance();
}
document.getElementById("enter").onclick = enter;
document.getElementById("next").onclick = () => { pick = (pick + 1) % IDS.length; makeChamp(); enter(); };

const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
cam.position.z = 20;
function render() {
  const w = innerWidth, h = innerHeight;
  if (canvas.width !== Math.round(w * renderer.getPixelRatio())) renderer.setSize(w, h, false);
  const viewH = 7.2; // units shown top to bottom, close to a match zoomed on a fight
  const unit = h / viewH;
  const hw = w / unit / 2;
  Object.assign(cam, { left: -hw, right: hw, top: viewH - 1.1, bottom: -1.1 });
  cam.updateProjectionMatrix();
  for (const a of all()) { a.view.draw(1); a.view.setRim(unit); }
  renderer.render(scene, cam);
}

let paused = false;
let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) while (acc >= DT) { acc -= DT; tick(); }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For stills: start the entrance and stop `sec` seconds into it.
window.__seek = (sec) => {
  paused = true;
  enter();
  tick();
  for (let i = 0; i < Math.round(sec / DT); i += 1) tick();
  render();
  return champ.view.entering;
};
window.__pick = (id) => { pick = IDS.indexOf(id); makeChamp(); for (let i = 0; i < 5; i += 1) tick(); };
window.__ready = () => Promise.all(all().map((a) => a.view.rig.loaded)).then(() => true);
if (!params.has("still")) enter();
