import * as THREE from "three";
import { muzzleFlash, secret } from "./set.js";
import { glow } from "./plates.js";

// The film, shot by shot: the owner's storyboard of 2026-12-27 (nine paintings, nine lines) put in motion.
//   One lighthouse kept six worlds bright. Every night, Gulp smiled at his reflection. Tonight, it smiled first.
//   Three knocks. A crack in the glass. CRUNCH. Six worlds went dark. Gulp whispered, "It was already broken."
//   Win a duel. Recover a memory. The first memory was from before he arrived. LIGHTS OUT! Who was smiling back?
// The paintings are filmed as plates (plates.js): a camera that moves over a picture with depth. On top of them live
// parts: the lamp that breathes and flickers, knocks that shake the camera, shots that light the duel for a blink,
// the eyes in the dark (the game's own Gulp), the smile that opens under the title.
// A shot has `len` (seconds), `enter` (what it needs), `tick` (sixty times a second) and `view` (one picture, from the
// time alone). Places in a picture are given from its left and from its top, 0..1.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const ramp = (t, a, b) => clamp01((t - a) / (b - a));
const card = (t, from, to, fadeIn = 0.6, fadeOut = 0.45) => ease(ramp(t, from, from + fadeIn)) * (1 - ease(ramp(t, to - fadeOut, to)));
const hump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
const bump = (t, at, hard = 1) => (t < at ? 0 : hard * Math.exp(-(t - at) * 11) * Math.sin((t - at) * 46)); // a knock on the camera
const flashOf = (t, at, fall = 5) => (t < at ? 0 : Math.exp(-(t - at) * fall) * Math.min(1, (t - at) / 0.04));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FOV = 30;

export const baseLook = () => ({
  exposure: 1, bloom: 0.07, bloomAt: 1.7, bloomTight: 1, rays: 0, raysFrom: null, raysAt: 2.2, raysDecay: 0.965, raysReach: 1, rayCol: [1, 0.86, 0.66],
  streak: 0, streakCol: [1, 0.75, 0.5], focus: 10, focusRange: 10, blur: 0, skyBlur: 0.1, grain: 0.024, vignette: 0.3, fade: 1, white: 0, whiteCol: [1, 1, 1], bars: 0, ca: 0.004,
  sat: 1, contrast: 1, lift: [0, 0, 0], gain: [1, 1, 1],
});

// Puts a painting in front of the camera. ix, iy: the place of the picture in the middle of the frame. zoom 1 fits the
// picture's width. dx, dy: the camera steps aside (this is what moves near things against far ones). The frame never
// leaves the picture. pivot: the depth that stays where it is (keep it at the far things, so the picture's edge never
// comes into the frame).
function film(stage, n, { ix = 0.5, iy = 0.5, zoom = 1.04, dx = 0, dy = 0, roll = 0, relief = 0.6, pivot = 0.2, gain = 1, tint = [1, 1, 1], edgeNear = 0, shimmer = 0, time = 0, night = 0 } = {}) {
  const plate = stage.plates[n], frame = stage.W / stage.H;
  stage.sheet.show(plate, { relief, pivot, gain, tint, edgeNear, shimmer, time, night });
  stage.sky.mesh.visible = false;
  const halfW = plate.aspect / zoom, halfH = plate.aspect / (frame * zoom);
  const x = clamp((ix * 2 - 1) * plate.aspect, -(plate.aspect - halfW), plate.aspect - halfW);
  const y = clamp(1 - iy * 2, -Math.max(0, 1 - halfH), Math.max(0, 1 - halfH));
  const c = stage.camera;
  c.fov = FOV;
  c.position.set(x + dx, y + dy, halfH / Math.tan((FOV * Math.PI) / 360));
  c.up.set(Math.sin(roll), Math.cos(roll), 0);
  c.lookAt(x, y, 0);
  stage.look.focus = c.position.z;
  return plate;
}
function screenOf(stage, p) { // where a place of the set is in the frame (0..1)
  stage.camera.updateMatrixWorld(true);
  stage.camera.updateProjectionMatrix();
  const v = p.clone().project(stage.camera);
  return new THREE.Vector2(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
}
const words = (stage, text, alpha, more = {}) => stage.titles.push({ text, y: 0.9, size: 27, spacing: 0.24, alpha, shade: 1, glow: 0.5, ...more });

// Panel 1: the lamp, its two beams, the six worlds (each: where, how big).
const LAMP1 = [0.503, 0.375];
const WORLDS = [[0.325, 0.16, 0.2], [0.76, 0.2, 0.2], [0.17, 0.38, 0.2], [0.85, 0.5, 0.21], [0.19, 0.68, 0.21], [0.73, 0.7, 0.21]];
// The clue nobody explains: a seventh light, small and cold, where the ring of worlds has an empty place. It is faintly
// there in the first picture and it stays on when the six go dark. No caption, no sound. It has the colour of the
// smile under the title. `light(power, time)` before each picture, after film().
const SEVENTH = [0.56, 0.15];
function seventhLight(stage) {
  const core = glow(), halo = glow();
  stage.extra.add(halo.mesh, core.mesh);
  core.uniforms.uCol.value.set(0.3, 0.8, 1.3);
  halo.uniforms.uCol.value.set(0.2, 0.6, 1.2);
  return (power, time) => {
    const breath = 1 + 0.22 * Math.sin(time * 2.6 + 1); // it breathes, which no star does
    const at = stage.sheet.at(...SEVENTH);
    core.mesh.position.copy(at);
    core.mesh.scale.setScalar(0.05);
    halo.mesh.position.copy(at);
    halo.mesh.scale.setScalar(0.22);
    core.uniforms.uPower.value = 2.4 * power * breath;
    halo.uniforms.uPower.value = 0.18 * power * breath;
  };
}

const SHOT_LIST = [
  {
    // 1. One lighthouse kept six worlds bright. We start close on the lamp, out of focus, and pull back: six worlds.
    name: "worlds", len: 6,
    enter(stage) { stage.memo = { seventh: seventhLight(stage) }; },
    view(stage, t, u) {
      const back = ease(ramp(t, 0.2, 4.6));
      film(stage, 1, { ix: mix(LAMP1[0], 0.5, back), iy: mix(LAMP1[1] + 0.06, 0.5, back), zoom: mix(1.5, 1.0, back), dx: mix(-0.2, 0.18, ease(u)), dy: mix(0.05, -0.02, u), relief: 0.5, pivot: 0.18, shimmer: 0.25, time: t });
      stage.dust.set(t, 0.5, [0.8, 0.75, 1], 9);
      const breath = 1 + 0.1 * Math.sin(t * 1.7);
      stage.sheet.spot(LAMP1[0], LAMP1[1], 0.16, 0.16, { mul: breath });
      Object.assign(stage.look, { fade: ease(ramp(t, 0, 1.1)), rays: 0.12 * breath, raysFrom: screenOf(stage, stage.sheet.at(...LAMP1)), raysAt: 2.3, raysDecay: 0.95, bloom: 0.09, blur: 7 * (1 - ease(ramp(t, 0.3, 2.4))), focus: 0.5, focusRange: 3, vignette: 0.36 });
      stage.memo.seventh(0.17 * ease(ramp(t, 1.6, 4.2)), t); // already there, for who looks twice
      words(stage, "ONE LIGHTHOUSE KEPT SIX WORLDS BRIGHT.", card(t, 2.0, 5.8));
    },
  },
  {
    // 2. Every night, Gulp smiled at his reflection. A slow walk in, the lamp breathing behind the glass.
    name: "mirror", len: 4.5,
    view(stage, t, u) {
      film(stage, 2, { ix: mix(0.46, 0.54, ease(u)), iy: 0.5, zoom: mix(1.0, 1.14, ease(u)), dx: mix(-0.22, 0.18, ease(u)), dy: 0.03, relief: 0.7, pivot: 0.12, shimmer: 0.35, time: t });
      stage.dust.set(t, 0.9);
      const breath = 1 + 0.07 * Math.sin(t * 1.9 + 0.5);
      stage.sheet.spot(0.74, 0.45, 0.5, 0.6, { mul: breath });
      Object.assign(stage.look, { rays: 0.1 * breath, raysFrom: screenOf(stage, stage.sheet.at(0.72, 0.4)), raysAt: 2.3 });
      words(stage, "EVERY NIGHT, GULP SMILED AT HIS REFLECTION.", card(t, 0.4, 4.3));
    },
  },
  {
    // 3. Tonight, it smiled first. The same place, cut hard: his smile is gone, the one in the glass is not.
    // The lamp flickers once and we go in on the reflection.
    name: "first", len: 3.8,
    view(stage, t, u) {
      const dip = hump(t, 1.15, 1.6);
      const near = ease(ramp(t, 0.9, 3.8));
      film(stage, 3, { ix: mix(0.5, 0.74, near), iy: 0.5, zoom: mix(1.06, 1.5, near), dx: mix(-0.1, 0.16, ease(u)), relief: 0.7, pivot: 0.12, shimmer: 0.35, time: t, tint: [1 - 0.08 * near, 1 - 0.03 * near, 1 + 0.06 * near] });
      stage.dust.set(t + 9, 0.8);
      stage.sheet.spot(0.78, 0.5, 0.26, 0.3, { mul: 1 + 0.22 * ease(ramp(t, 1.1, 2.2)) }); // the one in the glass grows a little brighter
      stage.sheet.spot(0.76, 0.45, 0.5, 0.6, { mul: 1 - 0.5 * dip });
      Object.assign(stage.look, { rays: 0.1 * (1 - 0.6 * dip), raysFrom: screenOf(stage, stage.sheet.at(0.72, 0.4)), raysAt: 2.3, vignette: 0.3 + 0.22 * near });
      words(stage, "TONIGHT, IT SMILED FIRST.", card(t, 0.35, 3.6));
    },
  },
  {
    // 4. Three knocks. A crack in the glass. We hold on his hand; each knock shakes the camera. On the last one the
    // light jumps, we fall back, and there is the crack.
    name: "knocks", len: 4.4,
    view(stage, t, u) {
      const K = [0.45, 0.95, 1.45], CRACK = 2.05;
      const shake = bump(t, K[0], 0.5) + bump(t, K[1], 0.6) + bump(t, K[2], 0.7) + bump(t, CRACK, 1.4);
      const open = ease(ramp(t, CRACK, CRACK + 0.22));
      const zoom = mix(1.62, 1.03, open) + 0.07 * ease(ramp(t, CRACK + 0.3, 4.4)) - 0.012 * shake;
      film(stage, 4, { ix: mix(0.37, 0.56, open), iy: mix(0.55, 0.5, open), zoom, dx: 0.035 * shake + mix(-0.05, 0.08, u), dy: 0.03 * bump(t + 0.02, K[2], 1) + 0.02 * shake, roll: 0.006 * shake, relief: 0.6, pivot: 0.15, shimmer: 0.3 * open, time: t });
      stage.dust.set(t + 20, 0.7 * open);
      const thud = flashOf(t, K[0], 9) + flashOf(t, K[1], 9) + flashOf(t, K[2], 9);
      stage.sheet.spot(0.8, 0.45, 0.75, 0.9, { mul: mix(0.3, 1, open) * (1 - 0.1 * thud) }); // the glass stays dim until it cracks
      stage.sheet.spot(0.775, 0.49, 0.5, 0.5, { add: [0.7 * flashOf(t, CRACK, 4), 0.5 * flashOf(t, CRACK, 4), 0.22 * flashOf(t, CRACK, 4)] });
      Object.assign(stage.look, { bloom: 0.08 + 0.12 * flashOf(t, CRACK, 4), rays: 0.1 * open, raysFrom: screenOf(stage, stage.sheet.at(0.775, 0.49)), raysAt: 2.3 });
      words(stage, "THREE KNOCKS.", card(t, 0.25, 1.95, 0.3, 0.25));
      words(stage, "A CRACK IN THE GLASS.", card(t, CRACK + 0.15, 4.25, 0.3));
    },
  },
  {
    // 5. CRUNCH. He jumps at the light, jaws wide. We rush in with him. Black, on the bite.
    name: "crunch", len: 3.1,
    view(stage, t) {
      const BITE = 2.05;
      const rush = ramp(t, 0, BITE);
      film(stage, 5, { ix: mix(0.46, 0.5, rush), iy: mix(0.5, 0.45, rush), zoom: mix(1.0, 1.55, rush * rush * rush), dx: mix(-0.2, 0.12, rush), dy: -0.04 * rush, roll: -0.02 * rush * rush, relief: 0.6, pivot: 0.2, shimmer: 0.3, time: t });
      stage.dust.set(t + 30, 0.8);
      Object.assign(stage.look, { rays: 0.1 + 0.12 * rush, raysFrom: screenOf(stage, stage.sheet.at(0.57, 0.43)), raysAt: 2.4, bloom: 0.07 + 0.06 * rush * rush, fade: t < BITE ? 1 : 0 });
      const since = t - BITE;
      if (since >= 0) stage.titles.push({ text: "CRUNCH.", y: 0.5, x: 0.5 + 0.004 * bump(t, BITE, 1), size: 118 * (1 + 0.05 * Math.exp(-since * 9)), weight: 700, spacing: 0.1, alpha: 1 - ease(ramp(t, 2.75, 3.05)), glow: 1.2 });
    },
  },
  {
    // 6. Six worlds went dark. The first picture again, the lamp out: the worlds go out one after the other.
    name: "blackout", len: 3.6,
    enter(stage) { stage.memo = { seventh: seventhLight(stage) }; },
    view(stage, t, u) {
      film(stage, 1, { zoom: mix(1.0, 1.06, u), dx: mix(0.12, -0.08, u), relief: 0.5, pivot: 0.18, night: 1, gain: mix(1, 0.55, ease(ramp(t, 2.4, 3.3))) });
      stage.sheet.unbeam(LAMP1[0], LAMP1[1] - 0.012, 0.56, 0.97);
      stage.sheet.spot(LAMP1[0], LAMP1[1], 0.1, 0.1, { mul: 0.12 }); // the lamp is out
      WORLDS.forEach(([ix, iy, r], i) => { // the worlds still shine, then go out one after the other
        const out = ease(ramp(t, 0.45 + i * 0.36, 0.62 + i * 0.36));
        // out means dark: a pale world (the ice one is the last) would still look lit by night, so it is dimmed as well
        stage.sheet.spot(ix, iy, r * 0.92, r * 0.92, { keep: 1.25 * (1 - out), mul: mix(1.25, i === 5 ? 0.24 : 0.55, out) });
      });
      Object.assign(stage.look, { fade: ease(ramp(t, 0, 0.35)) * (1 - ease(ramp(t, 3.15, 3.55))), bloom: 0.1, vignette: 0.5 });
      stage.memo.seventh(0.6, t + 20); // the seventh does not go out
      words(stage, "SIX WORLDS WENT DARK.", card(t, 0.5, 3.3));
    },
  },
  {
    // 7. Gulp whispered, "It was already broken." Black. Two odd eyes open, look about, blink. A small round mouth.
    name: "whisper", len: 4.6,
    enter(stage) {
      const g = stage.actors.gulp;
      g.group.visible = true; g.group.position.set(0, 0, 0); g.state.facing = 1; g.group.rotation.y = 0.06 - g.motion.yaw;
      g.rig.setArm(null);
      const mouth = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.052, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.5), transparent: true }));
      stage.extra.add(mouth);
      stage.memo = { mouth };
    },
    tick(stage, t) {
      Object.assign(stage.actors.gulp.over, { lookX: mix(-0.5, 0.4, ease(ramp(t, 1.1, 1.5))) + mix(0, -0.4, ease(ramp(t, 2.3, 2.7))), lookY: 0.05, lid: 0, wide: 0.4 });
    },
    view(stage, t) {
      const g = stage.actors.gulp;
      g.rig.setHaunt({ eyes: ease(ramp(t, 0.5, 0.75)) * (1 - 0.92 * hump(t, 1.75, 1.97)) * (1 - ease(ramp(t, 4.3, 4.5))) + 0.001, grin: 0 });
      g.light({ glow: 1.1 });
      stage.sky.mesh.visible = false;
      const c = stage.camera;
      c.fov = 20; c.position.set(0.05, 1.12, 4.5 - 0.45 * ease(ramp(t, 0, 4.6))); c.up.set(0, 1, 0); c.lookAt(0.05, 0.98, 0);
      const say = ease(ramp(t, 2.2, 2.4)) * (1 - ease(ramp(t, 4.2, 4.4)));
      stage.memo.mouth.position.set(0.06, 0.78, 0.62);
      stage.memo.mouth.scale.setScalar(say * (1 + 0.1 * Math.sin(t * 9)));
      stage.memo.mouth.material.opacity = say;
      Object.assign(stage.look, { bloom: 0.42, bloomAt: 0.75, vignette: 0.3, grain: 0.03, lift: [0, 0, 0.003] });
      words(stage, "GULP WHISPERED, “IT WAS ALREADY BROKEN.”", card(t, 1.3, 4.4));
    },
  },
  {
    // 8. Win a duel. Recover a memory. Black: a shot lights Gulp for a blink, a shot lights Nap. On the third the
    // crystal between them takes light and stays lit: a memory. We go into it.
    name: "duel", len: 6.2,
    enter(stage) {
      const a = muzzleFlash(), b = muzzleFlash(), heart = glow();
      stage.extra.add(a.mesh, b.mesh, heart.mesh);
      stage.memo = { a, b, heart };
    },
    view(stage, t, u) {
      const SHOTS = [0.5, 1.35, 2.2], MUZZLE = [[0.365, 0.468], [0.672, 0.455]], CRYSTAL = [0.508, 0.44];
      const lit = ease(ramp(t, SHOTS[2], SHOTS[2] + 0.2));
      const into = ramp(t, 4.6, 6.2);
      const zoom = mix(1.0, 1.22, ease(ramp(t, SHOTS[2], 4.8))) + 1.5 * into * into * into;
      const plate = film(stage, 7, { ix: mix(0.5, CRYSTAL[0], lit), iy: mix(0.5, CRYSTAL[1], ease(ramp(t, 3, 5.4))), zoom, dx: mix(-0.16, 0.14, ease(u)), relief: 0.6, pivot: 0.15, gain: lit, shimmer: 0.3, time: t });
      stage.dust.set(t + 40, 0.7 * lit);
      const f = [flashOf(t, SHOTS[0], 4.5), flashOf(t, SHOTS[1], 4.5), flashOf(t, SHOTS[2], 3)];
      stage.sheet.spot(0.2, 0.5, 0.62, 0.8, { lit: 1.5 * f[0] * (1 - lit) });
      stage.sheet.spot(0.84, 0.48, 0.62, 0.8, { lit: 1.5 * f[1] * (1 - lit) });
      const pulse = 0.5 + 0.5 * Math.sin((t - SHOTS[2]) * 2.6);
      stage.sheet.spot(CRYSTAL[0], CRYSTAL[1], 0.26, 0.36, { mul: 1 + lit * (0.12 + 0.14 * pulse) + 0.8 * f[2] });
      const { a, b, heart } = stage.memo;
      [a, b].forEach((star, i) => {
        const power = Math.max(i === 0 ? flashOf(t, SHOTS[0], 14) : flashOf(t, SHOTS[1], 14), flashOf(t, SHOTS[2], 14));
        star.mesh.visible = power > 0.01;
        star.mesh.position.copy(stage.sheet.at(...MUZZLE[i], 0.25));
        star.mesh.scale.setScalar(0.55 + 0.5 * (1 - power));
        star.uniforms.uPower.value = 1.6 * power;
        star.uniforms.uSeed.value = i * 0.37 + 0.2;
      });
      heart.mesh.position.copy(stage.sheet.at(...CRYSTAL, 0.3));
      heart.mesh.scale.setScalar(1.1 + 0.15 * pulse);
      heart.uniforms.uCol.value.set(1, 0.74, 0.32);
      heart.uniforms.uPower.value = lit * (0.1 + 0.08 * pulse) + 0.5 * f[2];
      void plate;
      const fill = ease(ramp(t, 5.35, 6.15));
      Object.assign(stage.look, { bloom: 0.08 + 0.12 * (f[0] + f[1]) * (1 - lit) + 0.15 * f[2] + 0.4 * fill, rays: 0.1 * lit, raysFrom: screenOf(stage, stage.sheet.at(...CRYSTAL)), raysAt: 2.3, exposure: 1 + 3.2 * fill * fill, white: 0.96 * ease(ramp(t, 5.85, 6.18)), whiteCol: [1, 0.92, 0.72] });
      words(stage, "WIN A DUEL. RECOVER A MEMORY.", card(t, SHOTS[2] + 0.35, 5.3));
    },
  },
  {
    // 9. The first memory was from before he arrived. Inside the crystal: the lighthouse that night, Gulp still on
    // his way to it. And up in the lamp, already, a thin blue smile. We go up to it.
    name: "memory", len: 5.6,
    enter(stage) {
      const smile = glow();
      stage.extra.add(smile.mesh);
      stage.memo = { smile };
    },
    view(stage, t, u) {
      const SMILE = [0.632, 0.2];
      const up = ease(ramp(t, 1.0, 5.6));
      film(stage, 8, { ix: mix(0.5, SMILE[0], up), iy: mix(0.52, SMILE[1] + 0.12, up), zoom: mix(1.05, 1.62, up), dx: mix(-0.18, 0.12, ease(u)), dy: mix(-0.04, 0.03, u), relief: 0.7, pivot: 0.3, edgeNear: 0.95, shimmer: 0.3, time: t });
      stage.dust.set(t + 50, 0.6, [1, 0.85, 0.5]);
      const seen = ease(ramp(t, 2.4, 3.6));
      const { smile } = stage.memo;
      smile.mesh.position.copy(stage.sheet.at(...SMILE, 0.2));
      smile.mesh.scale.set(0.5, 0.3, 1);
      smile.uniforms.uCol.value.set(0.3, 0.7, 1.2);
      smile.uniforms.uPower.value = seen * (0.2 + 0.08 * Math.sin(t * 3.1));
      stage.sheet.spot(SMILE[0], SMILE[1], 0.07, 0.05, { mul: 1 + 0.5 * seen });
      const open = 1 - ease(ramp(t, 0, 0.9));
      Object.assign(stage.look, { white: 0.96 * (1 - ease(ramp(t, 0, 0.3))), whiteCol: [1, 0.92, 0.72], exposure: 1 + 3.2 * open * open, bloom: 0.08 + 0.4 * open, vignette: 0.34 + 0.25 * up, fade: t < 5.45 ? 1 : 0 });
      words(stage, "THE FIRST MEMORY WAS FROM BEFORE HE ARRIVED.", card(t, 1.0, 5.2));
    },
  },
  {
    // 10. LIGHTS OUT! Who was smiling back? The title comes on like a lamp. Under it a thin blue smile opens. The
    // lights go out; the smile stays a moment longer.
    name: "title", len: 5.4,
    enter(stage) {
      const s = secret();
      s.lines.visible = false;
      s.face.position.set(0, -0.72, 0);
      s.face.scale.set(2.25, 1.9, 1);
      stage.extra.add(s.face);
      stage.memo = s;
    },
    view(stage, t) {
      stage.sky.mesh.visible = false;
      const c = stage.camera;
      c.fov = 20; c.position.set(0, 0, 16); c.up.set(0, 1, 0); c.lookAt(0, 0, 0);
      const OUT = 3.9;
      const on = t < OUT ? 1 : 0; // the lights go out
      const flick = t > 0.44 && t < 0.53 ? 0.45 : 1; // it catches once, like a lamp, and no more (never more than three changes of light in a second)
      const s = stage.memo;
      s.hush.uEyes.value = 0;
      s.hush.uSmile.value = ease(ramp(t, 1.0, 2.3)) * (1 - ease(ramp(t, OUT + 0.55, OUT + 1.15)));
      s.hush.uCol.value.set(0.3, 0.72, 1.25);
      Object.assign(stage.look, { bloom: 0.45, bloomAt: 0.7, vignette: 0.4, lift: [0, 0, 0.003] });
      stage.titles.push({ text: "LIGHTS OUT!", y: 0.4, size: 136, weight: 700, spacing: 0.1, alpha: ease(ramp(t, 0.3, 0.5)) * flick * on, glow: 1.4 });
      words(stage, "WHO WAS SMILING BACK?", card(t, 1.9, OUT, 0.6, 0.05) * on, { y: 0.86, size: 28, glowColour: "120,200,255" });
    },
  },
];

let clock = 0;
export const SHOTS = SHOT_LIST.map((s) => { const shot = { ...s, from: clock, to: clock + s.len }; clock += s.len; return shot; });
export const DURATION = clock;
