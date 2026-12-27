import * as THREE from "three";
import { buildDot } from "../hero/dots/buildDot.js";
import { createDotMotion, POSE } from "../hero/dots/motion.js";
import { getMember } from "../hero/dots/family/index.js";
import { createRigState, EV } from "../hero/lantern/rigState.js";
import { firstWorld } from "../hero/dots/world.js";

// The game's own heroes as film actors. The rig, its shapes and its motion are the game's (buildDot.js, motion.js);
// only the light is the film's: a key light from a place in the set, a back light for the edge, and linear output for
// the film's own grade. The game's shader is rewritten here as text, so src/hero/ stays as it is.

const cut = (text, from, to, put) => {
  const a = text.indexOf(from), b = text.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`film: the hero shader changed, "${from.slice(0, 24)}" is gone`);
  return text.slice(0, a) + put + text.slice(b + to.length);
};
const swap = (text, from, put) => {
  if (!text.includes(from)) throw new Error(`film: the hero shader changed, "${from.slice(0, 24)}" is gone`);
  return text.replace(from, () => put);
};
const FILM_LIGHT = `vec3 n=normalize(vN),l=normalize(uKeyDir),bk=normalize(uBackDir);
  float ao=mix(.42,1.,vAo),nv=clamp(n.z,0.,1.),fr=pow(1.-nv,3.);
  float wrap=smoothstep(0.,1.,clamp(dot(n,l)*.62+.42,0.,1.));
  vec3 deep=col*col*(3.-2.*col)*.55+col*.12;
  vec3 c=mix(deep*uShade,col,wrap*ao)*uKeyCol+col*mix(uGround,uSky,n.y*.5+.5)*ao;
  vec3 hv=normalize(l+vec3(0.,0.,1.));float sp=pow(max(dot(n,hv),0.),mix(14.,130.,gloss));
  c+=uKeyCol*sp*gloss*mix(.25,.95,gloss)*.9;
  c+=uRim*fr*clamp(n.y*.6+.55,0.,1.)*ao*(.5+gloss*.6);
  c+=uBackCol*pow(1.-nv,uBackTight)*smoothstep(-.35,.5,dot(n,bk))*(.6+gloss);
  c*=mix(mix(.2,.75,max(eyeOn,min(glow*1.6,1.))),1.,uLit);
  c+=col*glow*uGlow+col*uMood.w*.25;
  c+=vec3(1.,.78,.36)*night*(1.25-.55*wrap);
  c=mix(c,vec3(2.2),uFlash);
  o=vec4(c*uDim,1.);`;

function filmify(rig) {
  const film = {
    uKeyDir: { value: new THREE.Vector3(-0.42, 0.7, 0.58) }, uBackDir: { value: new THREE.Vector3(0, 0.3, -1) }, uBackCol: { value: new THREE.Vector3() },
    uBackTight: { value: 2.2 }, uShade: { value: 0.5 }, uGlow: { value: 1 }, uHullGain: { value: 1 },
  };
  for (const m of rig.materials.owned) {
    let f = m.fragmentShader;
    f = swap(f, "uniform vec3 uKeyCol,uSky,uGround,uRim;", "uniform vec3 uKeyCol,uSky,uGround,uRim,uKeyDir,uBackDir,uBackCol;uniform float uShade,uGlow,uHullGain,uBackTight;");
    f = cut(f, "vec3 n=normalize(vN),l=vec3(", "o=vec4(pow(clamp(c*uDim,0.,1.),vec3(1./2.2)),1.);", FILM_LIGHT);
    f = swap(f, "o=vec4(pow(clamp(h*k*uDim,0.,1.),vec3(1./2.2)),1.);", "o=vec4(h*k*uDim*uGlow,1.);");
    f = swap(f, "o=vec4(uHullCol*uDim,1.);", "o=vec4(pow(uHullCol,vec3(2.2))*uDim*uHullGain,1.);");
    m.fragmentShader = f;
    Object.assign(m.uniforms, film);
    m.needsUpdate = true;
  }
  return film;
}

const V = new THREE.Vector3();

// id: a look of the family ("gulp1", "nap1", "dot1"). arm: a weapon of arms.js, or null for a bare hand.
export async function createActor(id, { arm = null, seed = 0, outline = 0 } = {}) {
  const def = getMember(id);
  const rig = buildDot(def, { size: "big", light: "menu" });
  await rig.loaded;
  const film = filmify(rig);
  const base = rig.materials.owned[0].uniforms;
  const motion = createDotMotion(def, { menu: true, seed });
  const world = firstWorld(id);
  rig.setWorld(world);
  motion.setWorld(world);
  rig.setArm(arm);
  motion.state.quirkAt = 1e9; // the film says when a habit plays
  const state = createRigState();
  const group = new THREE.Group(); // its place in the set: position, rotation.y, scale
  group.add(rig.root);
  const over = {}; // pose numbers the film holds: { lookX, lookY, lid, wide, pitch, roll, open, smile, eye, bob }
  const pose = rig.pose;
  rig.pose = (p, yaw) => {
    for (const k of Object.keys(over)) if (over[k] != null) p[POSE[k]] = over[k];
    pose(p, yaw);
  };
  const actor = {
    id, def, rig, motion, state, group, over, film,
    reset() {
      motion.reset();
      motion.state.quirkAt = 1e9;
      motion.turn = 0;
      Object.assign(state, createRigState());
      for (const k of Object.keys(over)) delete over[k];
      rig.setHaunt(null);
      rig.setDark(false);
      rig.setDim(1);
      actor.light({});
    },
    // One tick of the game's motion. ev: "jump", "land", "shot", "hit", "win" or nothing.
    step(dt, ev) {
      state.ev = ev ? EV[ev] : 0;
      motion.step(state, dt);
      motion.apply(rig, 1);
    },
    habit() { motion.state.quirkAt = 0; },
    // The light on this actor. key/back: places in the set (Vector3) the light comes from.
    light({ key = null, keyCol = [0.98, 0.95, 0.9], sky = [0.3, 0.32, 0.4], ground = [0.16, 0.13, 0.16], rim = [0.5, 0.55, 0.7], back = null, backCol = [0, 0, 0], backTight = 2.2, shade = 0.5, glow = 1, outline: line = outline, lineCol = "#0b0616" } = {}) {
      actor.keyAt = key; actor.backAt = back;
      base.uKeyCol.value = keyCol; base.uSky.value = sky; base.uGround.value = ground; base.uRim.value = rim;
      film.uBackCol.value.fromArray(backCol); film.uBackTight.value = backTight; film.uShade.value = shade; film.uGlow.value = glow;
      actor.line = line;
      rig.setRim(lineCol);
    },
    // Before each picture: the lights' directions as the camera sees them.
    aim(camera) {
      group.updateWorldMatrix(true, false);
      const at = V.setFromMatrixPosition(group.matrixWorld).clone();
      at.y += def.centre[1] * def.size * group.scale.y;
      if (actor.keyAt) film.uKeyDir.value.copy(actor.keyAt).sub(at).normalize().transformDirection(camera.matrixWorldInverse);
      else film.uKeyDir.value.set(-0.42, 0.7, 0.58);
      if (actor.backAt) film.uBackDir.value.copy(actor.backAt).sub(at).normalize().transformDirection(camera.matrixWorldInverse);
      rig.setRimPx(actor.line, 1); // the line's width in the set's own units
      for (const mesh of rig.meshes) if (mesh.name.endsWith("-hull")) mesh.visible = actor.line > 0 && mesh.geometry.index !== null && mesh.geometry.index.count > 0;
    },
  };
  actor.light({});
  actor.step(1 / 60);
  return actor;
}
