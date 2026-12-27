import * as THREE from "three";
import { loadGameFonts } from "../theme/fonts.js";
import { createPost } from "./post.js";
import { createSky } from "./sky.js";
import { createSet, blobShadow } from "./set.js";
import { createActor } from "./actors.js";
import { DURATION, SHOTS, baseLook } from "./shots.js";
import { drawTitles } from "./titles.js";

// The film lab: the LIGHTS OUT! intro film, one picture at a time. A dev page (not in the build).
//   /film-lab.html?t=12.5          the picture at 12.5 seconds
//   /film-lab.html?shot=bite&u=.6  a shot by name, 60 % in
//   &w=1688&h=780                  the size (the phone's wide shape)
// `window.film.seek(t)` draws the picture at t and returns when it is on the canvas (scripts/film/render.cjs films so).

const q = new URLSearchParams(window.location.search);
const W = Number(q.get("w") ?? 1688), H = Number(q.get("h") ?? 780);
const canvas = document.getElementById("film");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
canvas.style.width = `${W}px`;
canvas.style.height = `${H}px`;

const STEP = 1 / 60;

async function build() {
  await loadGameFonts(3000);
  const post = createPost(renderer, W, H);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 2000);
  const sky = createSky();
  const set = createSet();
  scene.add(sky.mesh, set.tower, set.space, set.air.points, set.near.points, set.home.group, set.arena.group);
  const [gulp, nap, dot] = await Promise.all([createActor("gulp1", { arm: "base", seed: 1 }), createActor("nap1", { arm: "base", seed: 2 }), createActor("dot1", { arm: "base", seed: 3 })]);
  const actors = { gulp, nap, dot };
  const shadows = {};
  for (const [name, actor] of Object.entries(actors)) { scene.add(actor.group); shadows[name] = blobShadow(); scene.add(shadows[name].mesh); }
  const extra = new THREE.Group(); // what a shot builds for itself
  scene.add(extra);
  const stage = { scene, camera, sky, set, actors, shadows, extra, look: baseLook(), titles: [], W, H, memo: {} };

  let current = null, at = 0;
  function enter(shot) {
    current = shot;
    at = shot.from;
    for (const a of Object.values(actors)) { a.reset(); a.group.visible = false; a.group.position.set(0, 0, 0); a.group.rotation.set(0, 0, 0); a.group.scale.setScalar(1); a.next = null; }
    for (const s of Object.values(shadows)) s.mesh.visible = false;
    set.tower.visible = set.space.visible = set.air.points.visible = set.near.points.visible = set.home.group.visible = set.arena.group.visible = false;
    set.tower.position.set(0, 0, 0); set.tower.scale.setScalar(1); set.space.position.set(0, 0, 0);
    extra.clear();
    stage.memo = {};
    shot.enter?.(stage);
    shot.tick?.(stage, 0, 0); // the poses the shot holds, before its first picture
    for (let i = 0; i < 90; i += 1) for (const a of Object.values(actors)) if (a.group.visible) a.step(STEP); // let the springs settle
  }
  function seek(t) {
    t = Math.min(Math.max(t, 0), DURATION - 1e-4);
    const shot = SHOTS.find((s) => t >= s.from && t < s.to) ?? SHOTS[SHOTS.length - 1];
    if (shot !== current || t < at - 1e-6) enter(shot);
    while (at + STEP <= t + 1e-6) {
      shot.tick?.(stage, at - shot.from, STEP);
      for (const a of Object.values(actors)) if (a.group.visible) { a.step(STEP, a.next); a.next = null; }
      at += STEP;
    }
    stage.look = baseLook();
    stage.titles = [];
    sky.mesh.visible = true; sky.uniforms.uNebula.value = 1; sky.uniforms.uStars.value = 1;
    for (const d of [set.air, set.near]) d.uniforms.uPtPower.value = 0;
    set.house.lamp.visible = true;
    set.near.points.position.set(0, 0, 0);
    const local = t - shot.from;
    set.time(t);
    sky.uniforms.uTime.value = t;
    set.air.uniforms.uTime.value = set.near.uniforms.uTime.value = t;
    shot.view(stage, local, local / (shot.to - shot.from));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    for (const a of Object.values(actors)) if (a.group.visible) a.aim(camera);
    drawTitles(post.titleCtx, stage.titles, W, H);
    post.title.needsUpdate = true;
    post.render(scene, camera, stage.look, t);
    return shot.name;
  }
  return { seek, stage, duration: DURATION, shots: SHOTS.map((s) => ({ name: s.name, from: s.from, to: s.to })) };
}

window.film = { ready: build().then((film) => {
  Object.assign(window.film, film);
  const shot = q.get("shot") ? SHOTS.find((s) => s.name === q.get("shot")) : null;
  const t = shot ? shot.from + (shot.to - shot.from) * Number(q.get("u") ?? 0.5) : Number(q.get("t") ?? 0);
  film.seek(t);
  window.film.done = true;
  return film;
}).catch((error) => { window.film.error = String(error?.stack ?? error); throw error; }) };
