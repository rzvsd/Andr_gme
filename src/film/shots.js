import * as THREE from "three";
import { HOME_R, LAMP_Y, muzzleFlash, secret } from "./set.js";

// The film, shot by shot. A shot has a place on the clock (seconds), `enter` (who and what is in it), `tick` (what the
// actors do, sixty times a second) and `view` (camera, light, look and words for one moment, from the time alone).
// The story is docs/lights-out/03-STORY.md (codex): one lighthouse lit every world; one night its light was bitten out
// and everyone saw Gulp do it; now the worlds duel in the dark for the memories of that night. The film ends on what
// the first twenty levels end on: the light was cracked before the bite, and something else was up there.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const ramp = (t, a, b) => clamp01((t - a) / (b - a));
const card = (t, from, to, fadeIn = 0.7, fadeOut = 0.5) => ease(ramp(t, from, from + fadeIn)) * (1 - ease(ramp(t, to - fadeOut, to)));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const baseLook = () => ({
  exposure: 1, bloom: 0.5, bloomAt: 1, bloomTight: 1, rays: 0, raysFrom: null, raysAt: 3, raysDecay: 0.972, raysReach: 1, rayCol: [1, 0.86, 0.66],
  streak: 0, streakCol: [1, 0.75, 0.5], focus: 10, focusRange: 10, blur: 0, skyBlur: 0.1, grain: 0.03, vignette: 0.5, fade: 1, white: 0, whiteCol: [1, 1, 1], bars: 0.052, ca: 0.007,
  sat: 1.06, contrast: 1.05, lift: [0.004, 0.002, 0.014], gain: [1.05, 1, 0.93],
});

function shoot(stage, from, to, fov, roll = 0) {
  const c = stage.camera;
  c.fov = fov;
  c.position.set(...from);
  c.up.set(Math.sin(roll), Math.cos(roll), 0);
  c.lookAt(...to);
}
function screenOf(stage, p) { // where a place of the set is in the picture (0..1), or null behind the camera
  stage.camera.updateMatrixWorld(true);
  stage.camera.updateProjectionMatrix();
  const v = p.clone().project(stage.camera);
  return v.z > 1 ? null : new THREE.Vector2(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
}
const face = (actor, phi) => { actor.phi = phi; actor.group.rotation.y = phi - actor.state.facing * actor.motion.yaw; }; // phi: 0 looks at +z, a quarter turn looks at +x

// The lighthouse and the worlds around it. lamp: how bright the light is (0 out). turn: where the beam points.
function tower(stage, { lamp = 1, turn = 0, moon = 1, at = [0, 0, 0], worlds = true, air = true, cities = 1, beam = 1, glare = 0.3 } = {}) {
  const { set } = stage;
  set.tower.visible = true;
  set.tower.position.set(...at);
  set.space.visible = worlds;
  set.space.position.set(...at);
  set.air.points.visible = air;
  set.air.points.position.set(...at);
  const lampAt = V(at[0], at[1] + LAMP_Y, at[2]);
  const L = set.lights.tower;
  L.uKey.value.set(-0.72, 0.42, 0.3, 0);
  L.uKeyCol.value.set(0.16, 0.24, 0.52).multiplyScalar(moon);
  L.uSky.value.set(0.02, 0.026, 0.07); L.uGround.value.set(0.012, 0.008, 0.024); L.uShade.value = 0.2;
  L.uPt.value.set(lampAt.x, lampAt.y, lampAt.z, 4.2); L.uPtCol.value.set(3.4, 2.2, 1.0).multiplyScalar(lamp);
  L.uRimCol.value.set(0.1, 0.12, 0.3).multiplyScalar(moon);
  const Wl = set.lights.worlds;
  Wl.uKey.value.set(lampAt.x, lampAt.y, lampAt.z, 1);
  Wl.uKeyCol.value.set(1.5, 1.12, 0.7).multiplyScalar(lamp);
  Wl.uSky.value.set(0.012, 0.014, 0.04); Wl.uGround.value.set(0.008, 0.006, 0.02);
  Wl.uRimCol.value.set(0.05, 0.04, 0.14); Wl.uShade.value = 0.1;
  const dir = V(Math.cos(turn), 0, -Math.sin(turn));
  set.beam.group.rotation.y = turn;
  set.beam.group.visible = lamp > 0.01;
  set.beam.uniforms.uPower.value = 0.5 * lamp * beam;
  set.house.lamp.material.color.setRGB(16 * lamp + 0.02, 10 * lamp + 0.02, 4 * lamp + 0.03);
  for (const lens of set.house.lenses) lens.material.uniforms.uEmit.value.setLength(0.03 + 1.1 * lamp);
  set.house.glare.material.uniforms.uPower.value = lamp * glare;
  for (const d of [set.air, set.near]) { d.uniforms.uLamp.value.copy(lampAt); d.uniforms.uBeam.value.copy(dir); d.uniforms.uPower.value = 2.2 * lamp; }
  for (const w of set.worlds) {
    const to = w.home.clone().setY(w.home.y - LAMP_Y).normalize();
    const hit = Math.pow(Math.abs(to.dot(dir)), 40);
    w.body.material.uniforms.uLit.value = 0.55 + 1.3 * hit;
    w.body.material.uniforms.uA.value.y = cities;
    w.group.rotation.y = 0.3 * w.index + stage.set.lights.tower.uTime.value * 0.05;
    if (w.moon) { const a = stage.set.lights.tower.uTime.value * 0.5 + w.index; w.moon.position.set(Math.cos(a) * w.radius * 1.7, 0.3 * w.radius, Math.sin(a) * w.radius * 1.7); }
  }
  return lampAt;
}

function stand(stage, name, x, y, z, phi, shadow = null, facing = 1) {
  const a = stage.actors[name];
  a.group.visible = true;
  a.group.position.set(x, y, z);
  a.state.facing = facing;
  face(a, phi);
  cast(stage, name, shadow);
  return a;
}
function cast(stage, name, shadow) { // the soft shadow under a hero, pulled long away from the light
  const a = stage.actors[name];
  const { x, y, z } = a.group.position;
  if (shadow) {
    const s = stage.shadows[name];
    s.mesh.visible = true;
    s.uniforms.uDark.value = shadow.dark ?? 0.55;
    const len = shadow.long ?? 2.4, w = 1.5 * a.def.size;
    s.mesh.scale.set(w, 1, w * len);
    s.mesh.rotation.y = shadow.turn ?? 0;
    s.mesh.position.set(x - Math.sin(shadow.turn ?? 0) * w * len * 0.42, y + 0.03, z - Math.cos(shadow.turn ?? 0) * w * len * 0.42);
  }
}

// The duel of scene 7: who stands where, and the three shots (when, by whom, from where, which way).
const DUEL = {
  dot: V(-3.9, 0, 0.1), gulp: V(4.3, 1.9, -0.1), hitAt: 4.37,
  shots: [
    { at: 1.8, by: "dot", from: V(-2.72, 0.97, 0.5), dir: V(1, 0.27, 0).normalize() },
    { at: 3.05, by: "gulp", from: V(3.1, 2.86, 0.3), dir: V(-1, -0.27, 0).normalize() },
    { at: 4.1, by: "dot", from: V(-2.72, 0.97, 0.5), dir: V(1, 0.27, 0).normalize() },
  ],
};
function hop(actor, t, from, len, height) { // a jump of the game: up and down, with its events
  const k = (t - from) / len, up = k > 0 && k < 1;
  if (Math.abs(t - from) < 0.009) actor.next = "jump";
  if (Math.abs(t - from - len) < 0.009) actor.next = "land";
  if (up || actor.hopY) { actor.state.onGround = !up; actor.hopY = up ? Math.sin(k * Math.PI) * height : 0; actor.state.vy = up ? Math.cos(k * Math.PI) * 9 : 0; }
}

// ---------------------------------------------------------------------------------------------------------------------
const SHOT_LIST = [
  {
    // 1. Far away: black space, one small warm light. We fly to it: a lighthouse on a rock.
    name: "edge", len: 5,
    view(stage, t, u) {
      const lamp = tower(stage, { turn: 0.5 + t * 0.5, cities: 0.4, glare: 0.1 });
      const k = ease(u);
      shoot(stage, [mix(-150, -46, k), mix(40, 13, k), mix(260, 78, k)], [mix(-20, -6, k), mix(10, 9, k), 0], 30);
      Object.assign(stage.look, { rays: 0.5, raysFrom: screenOf(stage, lamp), bloom: 0.6, fade: ease(ramp(t, 0.2, 1.6)) });
      stage.sky.uniforms.uNebula.value = 1;
      stage.titles.push({ text: "AT THE EDGE OF THE UNIVERSE", y: 0.8, size: 30, alpha: card(t, 1.2, 4.6) });
    },
  },
  {
    // 2. Its beam turns, and every small world it touches lights up.
    name: "light", len: 4.5,
    view(stage, t, u) {
      const turn = -0.75 + t * 0.2;
      const lamp = tower(stage, { turn, cities: 1.2, glare: 0.1 });
      const a = 0.42 - 0.12 * ease(u);
      shoot(stage, [Math.sin(a) * 52, 5.4 - 2 * u, Math.cos(a) * 52], [-9.5, 5.6, 0], 31, -0.02);
      Object.assign(stage.look, { rays: 0.5, raysFrom: screenOf(stage, lamp), raysReach: 0.9, bloom: 0.42, focus: 62, focusRange: 80, blur: 5, streak: 0.3 });
      stage.titles.push({ text: "ONE LIGHTHOUSE LIT EVERY WORLD", y: 0.84, x: 0.36, size: 30, alpha: card(t, 0.5, 4.1) });
    },
  },
  {
    // 3. Home: on one small world Dot and Nap play in the warm light. Gulp only looks at the light.
    name: "home", len: 4.5,
    enter(stage) {
      stand(stage, "dot", -1.9, 0, 0.5, 0.5);
      stand(stage, "nap", 1.1, 0, 0.0, -0.45, null, -1);
      stand(stage, "gulp", 4.3, 0, -1.9, -1.45);
      for (const a of Object.values(stage.actors)) a.rig.setArm(null);
    },
    tick(stage, t) {
      const { dot, nap, gulp } = stage.actors;
      const hop = (a, at, high) => { const k = (t - at) / 0.62; if (k > 0 && k < 1) { a.state.onGround = false; a.hopY = Math.sin(k * Math.PI) * high; a.state.vy = Math.cos(k * Math.PI) * 9; } else if (k >= 1 && k < 1.2) { a.state.onGround = true; a.hopY = 0; a.state.vy = 0; } if (Math.abs(t - at) < 0.009) a.next = "jump"; if (Math.abs(t - at - 0.62) < 0.009) a.next = "land"; };
      hop(dot, 3.2, 1.0);
      if (Math.abs(t - 0.6) < 0.009) dot.next = "win";
      if (Math.abs(t - 1.5) < 0.009) nap.habit();
      Object.assign(dot.over, { lookX: 0.3, lookY: 0.05 });
      Object.assign(gulp.over, { lookX: 0.1, lookY: 0.6, wide: 0.25, pitch: -0.16 });
    },
    view(stage, t, u) {
      const far = [-26, 37, -170];
      const turn = 1.15 + t * 0.5;
      const lamp = tower(stage, { at: far, turn, worlds: true, air: false, glare: 0.5 });
      stage.set.home.group.visible = true;
      stage.set.near.points.visible = true;
      const toward = Math.pow(Math.abs(Math.cos(turn - 1.4)), 14); // the beam passes over this world
      const warm = 0.8 + 0.7 * toward;
      const L = stage.set.lights.home;
      L.uKey.value.set(-0.16, 0.42, -0.9, 0);
      L.uKeyCol.value.set(1.15 * warm, 0.9 * warm, 0.6 * warm);
      L.uSky.value.set(0.035, 0.05, 0.12); L.uGround.value.set(0.02, 0.02, 0.05); L.uRimCol.value.set(0.5 * warm, 0.3 * warm, 0.12 * warm); L.uShade.value = 0.3;
      L.uFogCol.value.set(0.02, 0.018, 0.06); L.uFog.value = 0.02;
      for (const name of ["dot", "nap", "gulp"]) {
        const a = stage.actors[name], p = a.group.position;
        p.y = -(p.x * p.x + p.z * p.z) / (2 * HOME_R) + (a.hopY ?? 0);
        a.light({ key: V(p.x - 5, 6, p.z + 9), keyCol: [0.17, 0.22, 0.44], sky: [0.05, 0.07, 0.17], ground: [0.1, 0.07, 0.04], rim: [0.12, 0.14, 0.3], back: lamp, backCol: [1.7 * warm, 0.95 * warm, 0.36 * warm], backTight: 2.2, shade: 0.5, glow: name === "gulp" ? 0.5 : 1.1 });
        cast(stage, name, { turn: Math.atan2(lamp.x - p.x, lamp.z - p.z), long: 3, dark: 0.55 });
        stage.shadows[name].mesh.position.y = 0.04 - (p.x * p.x + p.z * p.z) / (2 * HOME_R);
      }
      shoot(stage, [mix(2.6, 1.9, ease(u)), 0.32, 8.6], [1.0, 1.28 + 0.06 * u, 0], 34, 0.012);
      Object.assign(stage.look, { rays: 0.5, raysFrom: screenOf(stage, lamp), raysAt: 2.2, bloom: 0.5, focus: 8.6, focusRange: 14, blur: 7, exposure: 1.1 });
      stage.titles.push({ text: "EVERYONE LOVED THE LIGHT", y: 0.86, size: 30, alpha: card(t, 0.4, 4.1) });
    },
  },
  {
    // 4. Then, one night: the lamp flickers once, all by itself. A small round shape is on the gallery, walking up to the glass.
    name: "night", len: 3.5,
    enter(stage) {
      stand(stage, "gulp", 0, 11.37, 0, 0);
      stage.actors.gulp.rig.setArm(null);
    },
    view(stage, t, u) {
      const dip = ease(ramp(t, 1.3, 1.5)) * (1 - ease(ramp(t, 1.75, 2.0)));
      const lamp = tower(stage, { turn: -0.78 + t * 0.16, lamp: 1 - 0.6 * dip, worlds: false, glare: 0.12, beam: 0.5 });
      const g = stage.actors.gulp;
      const a = mix(-1.95, -0.82, ease(ramp(t, 0.1, 3.4)));
      g.group.position.set(2.2 * Math.sin(a), 11.37 + 0.07 * Math.abs(Math.sin(t * 7.5)), 2.2 * Math.cos(a));
      face(g, a + 1.25);
      g.rig.setDark(true);
      g.light({ key: lamp, keyCol: [0, 0, 0], sky: [0.004, 0.004, 0.014], ground: [0, 0, 0], rim: [0, 0, 0], back: lamp, backCol: [2.4, 1.3, 0.5], backTight: 2.0, glow: 0.01, shade: 0 });
      shoot(stage, [-6.4 + 0.9 * ease(u), 6.8, 16.5 - 1.5 * ease(u)], [1.9, LAMP_Y - 0.35, 0], 20, -0.02);
      Object.assign(stage.look, { rays: 0.2 * (1 - 0.5 * dip), raysFrom: screenOf(stage, lamp), raysAt: 2.2, bloom: 0.32, bloomAt: 1.4, focus: 17, focusRange: 9, blur: 6, vignette: 0.66, exposure: 0.9 });
      stage.sky.uniforms.uNebula.value = 0.7;
      stage.titles.push({ text: "THEN, ONE NIGHT…", x: 0.71, y: 0.62, size: 30, alpha: card(t, 0.3, 3.2) });
    },
  },
  {
    // 5. The bite: a round shadow climbs in front of the light. Two odd eyes. A grin. Crunch.
    name: "bite", len: 3.5,
    enter(stage) {
      stand(stage, "gulp", 0.15, 11.37, 2.15, 0.0);
      stage.actors.gulp.rig.setArm(null);
    },
    tick(stage, t) {
      const g = stage.actors.gulp;
      Object.assign(g.over, { lookX: 0.0, lookY: -0.1, lid: 0, pitch: -0.1 * ease(ramp(t, 2.6, 3.2)) });
    },
    view(stage, t, u) {
      const gone = ramp(t, 3.2, 3.27); // the crunch: the light is out in two pictures, then black
      const lamp = tower(stage, { turn: 1.2 + t * 0.4, lamp: 1 - gone, air: true, beam: 0, worlds: false });
      const g = stage.actors.gulp;
      const rise = ease(ramp(t, 0, 1.6)), lunge = ease(ramp(t, 2.98, 3.2));
      face(g, Math.PI * ease(ramp(t, 2.45, 2.95))); // he turns to the lamp
      g.group.position.set(0.15, mix(9.1, 11.37, rise) + 0.3 * lunge, mix(2.15, 1.65, lunge));
      g.group.scale.setScalar(1 + 0.22 * lunge);
      g.rig.setDark(true);
      const open = ease(ramp(t, 1.7, 2.3));
      g.light({ key: lamp, keyCol: [0, 0, 0], sky: [0.006, 0.006, 0.02], ground: [0, 0, 0], rim: [0, 0, 0], back: lamp, backCol: [3.0, 1.5, 0.5], backTight: 2.0, glow: 1.0 * open + 0.01, shade: 0 });
      shoot(stage, [0.5, LAMP_Y - 1.9, 20.5 - 1.5 * ease(u)], [0.15, LAMP_Y - 0.35, 0], 11.5, 0.012);
      Object.assign(stage.look, { rays: 0.75, raysFrom: screenOf(stage, lamp), raysAt: 0.8, raysReach: 1.0, raysDecay: 0.962, bloom: 0.42, bloomAt: 1.2, focus: 18.5, focusRange: 9, blur: 7, streak: 0.35, exposure: 1.0, vignette: 0.62 });
      stage.sky.uniforms.uNebula.value = 0.8;
      stage.set.near.points.visible = true;
      stage.set.near.points.position.set(0, LAMP_Y, 2);
      const d = stage.set.near.uniforms;
      d.uPt.value.set(lamp.x, lamp.y, lamp.z, 2.6); d.uPtPower.value = 0.9 * (1 - gone); d.uPower.value = 0;
      if (t >= 3.27) stage.look.fade = 0;
    },
  },
  {
    // 6. The dark: pitch black. Two odd eyes open. A guilty grin. "It was already broken."
    name: "dark", len: 5,
    enter(stage) { stand(stage, "gulp", 0, 0, 0, 0.12); stage.actors.gulp.rig.setArm(null); },
    tick(stage, t) {
      const g = stage.actors.gulp;
      Object.assign(g.over, { lookX: mix(-0.5, 0.35, ease(ramp(t, 1.5, 1.9))) + mix(0, -0.2, ease(ramp(t, 3.3, 3.7))), lookY: 0.05 });
    },
    view(stage, t) {
      const g = stage.actors.gulp;
      g.rig.setHaunt({ eyes: ease(ramp(t, 0.8, 1.05)) * (1 - 0.9 * hump(t, 1.9, 2.12)) + 0.001, grin: ease(ramp(t, 2.5, 3.3)) });
      g.light({ glow: 1.1 });
      shoot(stage, [0.9, 1.25, 7.2], [1.15, 1.02, 0], 20);
      Object.assign(stage.look, { bloom: 0.42, bloomAt: 0.75, vignette: 0.3, grain: 0.03, lift: [0, 0, 0.003] });
      stage.sky.mesh.visible = false;
      stage.titles.push({ text: "“IT WAS ALREADY BROKEN.”", x: 0.66, y: 0.5, size: 26, spacing: 0.2, alpha: card(t, 3.2, 4.9, 0.5, 0.3) });
    },
  },
  {
    // 7. The duels: now every world duels in the dark. Eyes in the black; a shot, and for a blink there they are.
    // Dot fires and Gulp jumps it. Gulp fires back. Dot fires again and hits: a spark of memory comes loose.
    name: "duel", len: 8,
    enter(stage) {
      const d = stand(stage, "dot", DUEL.dot.x, DUEL.dot.y, DUEL.dot.z, 0.7);
      const g = stand(stage, "gulp", DUEL.gulp.x, DUEL.gulp.y, DUEL.gulp.z, -0.7, null, -1);
      d.rig.setArm("base"); g.rig.setArm("base");
      const tracer = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 1.3, 6, 12).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.0, 0.9) }));
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.15).scale(1, 1.7, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4.6, 1.6) }));
      const flash = muzzleFlash(), glint = muzzleFlash();
      stage.extra.add(tracer, flash.mesh, spark, glint.mesh);
      stage.memo = { tracer, flash, spark, glint };
    },
    tick(stage, t) {
      const { dot, gulp } = stage.actors;
      for (const shot of DUEL.shots) if (Math.abs(t - shot.at) < 0.009) stage.actors[shot.by].next = "shot";
      hop(gulp, t, 1.72, 0.8, 1.3); // Gulp jumps the first shot
      hop(dot, t, 3.0, 0.8, 1.3); // Dot jumps the answer
      if (Math.abs(t - DUEL.hitAt) < 0.009) gulp.next = "hit";
      const after = ease(ramp(t, DUEL.hitAt + 0.3, DUEL.hitAt + 1.2));
      Object.assign(gulp.over, { lookX: mix(-0.35, 0.1, after), lookY: mix(0, 0.55, after), wide: 0.3 * after });
      Object.assign(dot.over, { lookX: 0.35, lookY: 0.25 * after, wide: 0.2 });
    },
    view(stage, t, u) {
      stage.set.arena.group.visible = true;
      stage.set.near.points.visible = true;
      stage.sky.mesh.visible = false;
      const { dot, gulp } = stage.actors;
      const { tracer, flash: ball, spark, glint } = stage.memo;
      const cut = t < 2.7 ? 0 : t < 3.75 ? 1 : t < 4.55 ? 2 : 3;
      dot.group.position.y = DUEL.dot.y + (dot.hopY ?? 0);
      gulp.group.position.y = DUEL.gulp.y + (gulp.hopY ?? 0);

      // the shot that lights this moment
      const shot = DUEL.shots.findLast((s) => t >= s.at) ?? null;
      const since = shot ? t - shot.at : -1;
      const flying = shot !== null && since < 0.32;
      const flash = shot ? Math.exp(-since * 5.5) * Math.min(1, since / 0.035) : 0;
      const shotAt = shot ? shot.from.clone().addScaledVector(shot.dir, since * 26) : V(0, 0, 0);
      const glowAt = shot ? (since > 0.06 && flying ? shotAt : shot.from) : V(0, 0, 0);
      tracer.visible = shot !== null && since > 0.02 && flying;
      tracer.position.copy(shotAt);
      tracer.rotation.z = shot ? Math.atan2(shot.dir.y, shot.dir.x) : 0;
      ball.mesh.visible = shot !== null && since < 0.14;
      if (shot) ball.mesh.position.copy(shot.from);
      ball.mesh.scale.setScalar(2.6 + Math.max(0, since) * 8);
      ball.uniforms.uPower.value = 2.2 * Math.exp(-Math.max(0, since) * 16);
      ball.uniforms.uSeed.value = shot ? shot.at : 0;

      // the spark: one memory of that night, knocked loose by the hit. It drifts up, then comes to us.
      const age = t - DUEL.hitAt;
      const eye = cut === 3 ? V(1.6 + 0.3 * u, 2.5, 12.6 - 1.2 * ease(ramp(t, 4.55, 8))) : V(0, 0, 0);
      const drift = V(4.05, 3.0, 0.5).lerp(V(3.2, 4.5, 1.5), ease(ramp(age, 0, 1.9)));
      const come = ramp(t, 6.2, 8.0);
      const sparkAt = drift.lerp(eye.clone().add(V(0.02, 0.06, -1.1)), come * come * come);
      sparkAt.y += 0.08 * Math.sin(t * 2.1);
      spark.visible = glint.mesh.visible = age > 0 && cut === 3;
      spark.position.copy(sparkAt);
      spark.rotation.set(0.2, t * 2.4, 0.15);
      spark.scale.setScalar(ease(ramp(age, 0, 0.3)));
      glint.mesh.position.copy(sparkAt);
      glint.mesh.scale.setScalar(1.5 + 0.15 * Math.sin(t * 5));
      glint.uniforms.uPower.value = 0.55 * ease(ramp(age, 0, 0.3));
      glint.uniforms.uSeed.value = 0.7;
      const warm = age > 0 && cut === 3 ? ease(ramp(age, 0, 0.5)) : 0;

      const L = stage.set.lights.arena;
      L.uKey.value.set(0.3, 1, 0.2, 0); L.uKeyCol.value.set(0.03, 0.04, 0.09);
      L.uSky.value.set(0.004, 0.005, 0.012); L.uGround.value.set(0.002, 0.002, 0.005); L.uRimCol.value.set(0.01, 0.012, 0.03);
      const lit = Math.min(1, flash * 1.6);
      if (warm > 0) { L.uPt.value.set(sparkAt.x, sparkAt.y, sparkAt.z + 0.4, 5.5); L.uPtCol.value.set(1.5, 1.0, 0.45).multiplyScalar(0.55 * warm); }
      else { L.uPt.value.set(glowAt.x, glowAt.y + 0.3, glowAt.z + 0.8, flying ? 9 : 4); L.uPtCol.value.set(3.4, 2.2, 1.0).multiplyScalar(Math.max(flash, flying ? 0.2 : 0)); }
      const dust = stage.set.near.uniforms;
      if (warm > 0) { dust.uPt.value.set(sparkAt.x, sparkAt.y, sparkAt.z, 3.2); dust.uPtPower.value = 0.9 * warm; }
      else { dust.uPt.value.set(glowAt.x, glowAt.y, glowAt.z, 2.6); dust.uPtPower.value = 1.6 * Math.max(flash, flying ? 0.3 : 0); }
      dust.uPower.value = 0;

      for (const a of [dot, gulp]) {
        const from = warm > 0 ? sparkAt : glowAt;
        const far = a.group.position.distanceTo(from);
        const near = Math.min(1, Math.max(0.22, 1.5 - far * 0.13));
        const k = warm > 0 ? (a === gulp ? 0.75 * warm : 0.1 * warm) : lit * near;
        const eyes = ease(ramp(t, a === dot ? 0.35 : 0.75, a === dot ? 0.6 : 1.0));
        const dark = k < 0.05;
        a.rig.setDark(false);
        a.rig.setHaunt(dark ? { eyes: eyes + 0.001, grin: a === gulp ? eyes : 0 } : null);
        a.light({
          key: from.clone().add(V(0, 0.25, 0.9)), keyCol: warm > 0 ? [1.25 * k, 0.9 * k, 0.5 * k] : [1.5 * k, 1.05 * k, 0.55 * k],
          sky: [0.012 * k, 0.014 * k, 0.035 * k], ground: [0, 0, 0], rim: [0.02, 0.03, 0.08],
          back: V(a.group.position.x + (a === dot ? -3 : 3), 6, -5), backCol: [0.12 * k, 0.18 * k, 0.6 * k], glow: dark ? 0.9 : 0.3 + 0.45 * k, shade: 0.2,
        });
      }

      if (cut === 0) shoot(stage, [0.1 + 0.5 * u, 1.3, 13.6 - 1.2 * u], [0.25, 2.0, 0], 28.5, -0.02);
      else if (cut === 1) shoot(stage, [1.0 - 0.25 * (t - 2.7), 2.5, 6.4 - 0.3 * (t - 2.7)], [3.75, 3.0, 0], 27, 0.03);
      else if (cut === 2) shoot(stage, [-1.2 + 0.2 * (t - 3.75), 0.9, 5.2 - 0.3 * (t - 3.75)], [-3.55, 1.0, 0.1], 26, -0.03);
      else shoot(stage, [eye.x, eye.y, eye.z], [2.3, 2.85, 0], 27, -0.015);
      const focus = [14.5, 7, 5.6, 12.5][cut];
      const fill = ease(ramp(t, 7.15, 7.95)); // the spark fills the picture: we go into the memory
      Object.assign(stage.look, { bloom: 0.5 + 0.5 * fill, bloomAt: 1, focus, focusRange: cut === 0 || cut === 3 ? 12 : 5, blur: 5, streak: 0.35 * lit, vignette: 0.55, white: 0.92 * fill * fill, whiteCol: [1, 0.9, 0.7] });
      stage.titles.push({ text: "NOW EVERY WORLD DUELS IN THE DARK", y: 0.5, size: 30, alpha: card(t, 0.2, 1.7, 0.5, 0.3) });
      stage.titles.push({ text: "EVERY WIN BRINGS BACK ONE MEMORY OF THAT NIGHT", y: 0.84, size: 24, alpha: card(t, 5.0, 7.3) });
    },
  },
  {
    // 8. The shadow: the dark lighthouse, bitten. But the crack is older than the bite, and behind the glass a thin
    // cold smile opens. Not Gulp's.
    name: "shadow", len: 5.5,
    enter(stage) {
      const s = secret();
      s.face.position.set(0.1, LAMP_Y + 0.0, 0.2);
      s.lines.position.set(-0.1, LAMP_Y + 0.05, 1.52);
      stage.extra.add(s.face, s.lines);
      stage.memo = s;
    },
    view(stage, t, u) {
      tower(stage, { lamp: 0, moon: 0.75, cities: 0, worlds: false, air: false });
      stage.set.house.lamp.visible = false; // the lamp is gone
      const s = stage.memo;
      s.draw(1); s.crack.uCol.value.set(0.42, 0.55, 0.95).multiplyScalar(0.8 + 0.3 * Math.sin(t * 1.3));
      s.hush.uEyes.value = ease(ramp(t, 2.3, 2.6)); s.hush.uSmile.value = ease(ramp(t, 3.0, 4.2));
      shoot(stage, [0.5, LAMP_Y - 1.9, 20.5 - 2.5 * ease(u)], [0.15, LAMP_Y - 0.3, 0], 11.5 - 1.5 * ease(u), 0.012);
      Object.assign(stage.look, { bloom: 0.5, bloomAt: 0.6, focus: 18.5, focusRange: 9, blur: 6, exposure: 1.2, vignette: 0.7, sat: 0.92, white: 0.92 * (1 - ease(ramp(t, 0, 0.9))) ** 2, whiteCol: [1, 0.9, 0.7] });
      stage.sky.uniforms.uNebula.value = 0.6; stage.sky.uniforms.uStars.value = 0.8;
      stage.titles.push({ text: "BUT WHO WAS ALREADY INSIDE?", y: 0.86, size: 30, alpha: card(t, 3.4, 5.4), glowColour: "120,200,255" });
    },
  },
  {
    // 9. The title.
    name: "title", len: 4,
    enter(stage) { stand(stage, "gulp", 0, 0, 0, 0.12); stage.actors.gulp.rig.setArm(null); },
    tick(stage) { Object.assign(stage.actors.gulp.over, { lookX: 0.3, lookY: 0.0 }); },
    view(stage, t) {
      stage.sky.mesh.visible = false;
      stage.actors.gulp.rig.setHaunt({ eyes: ease(ramp(t, 3.25, 3.4)) * (1 - hump(t, 3.62, 3.8)) + 0.001, grin: 0 });
      stage.actors.gulp.light({ glow: 1.1 });
      shoot(stage, [0, 1.0, 16], [0, 0.35, 0], 20);
      const on = t < 3.1 ? 1 : 0; // the lights go out
      const flick = t > 0.2 && t < 0.5 ? 0.6 + 0.4 * Math.sin(t * 60) : 1;
      Object.assign(stage.look, { bloom: 0.4, bloomAt: 0.75, vignette: 0.4, lift: [0, 0, 0.003] });
      stage.titles.push({ text: "LIGHTS OUT!", y: 0.44, size: 132, weight: 700, spacing: 0.1, alpha: ease(ramp(t, 0.15, 0.4)) * flick * on, glow: 1.4 });
      stage.titles.push({ text: "WHO ATE THE LIGHT?", y: 0.66, size: 28, alpha: card(t, 1.1, 3.1, 0.6, 0.05) });
    },
  },
];
function hump(t, a, b) { return t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI); }

let clock = 0;
export const SHOTS = SHOT_LIST.map((s) => { const shot = { ...s, from: clock, to: clock + s.len }; clock += s.len; return shot; });
export const DURATION = clock;
