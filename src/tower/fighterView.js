import * as THREE from "three";
import { buildDot } from "../hero/dots/buildDot.js";
import { createDotMotion } from "../hero/dots/motion.js";
import { createRigState, rigStateOf } from "../hero/lantern/rigState.js";
import { RULES } from "../hero/lantern/rules.js";
import { COLORS } from "../theme/tokens.js";
import { readRow, writeRow } from "./towerReplay.js";

// Fighter view: the drawn part of one fighter of the tower world (src/tower/towerWorld.js). It builds the rig, drives
// it from the fighter state, shows or hides it, writes and applies replay rows, and frees it. The world owns the
// fighter state (position, health, weapon) and the rules; the view never writes back to the fighter.
// Moved out of towerWorld.js with no change of behaviour (T-67, DDC 8.1 item 1).
// Every fighter is a hero of the Dot family (src/hero/dots): it brings its own light and the models of its weapons.
// The world sets the `ev` bits of a fighter during a step and calls `endStep` at its end.
// The fighter changes once per tick; `draw(alpha)` puts the rig between the last two ticks, before each render.

// Match lights come very close: a muzzle flash would burn a puff of dust white. So the light it sends back stops at
// `cap`.
const LIGHT_SUM = "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;";
export function limitLight(material, cap = { value: RULES.bodyLift }) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.bodyCap = cap;
    shader.fragmentShader = `uniform float bodyCap;\n${shader.fragmentShader.replace(LIGHT_SUM, `
      float bodyGlow = min(1.0, max(emissive.r, max(emissive.g, emissive.b)) / ${RULES.bodyLift.toFixed(3)});
      vec3 bodyLit = min(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, diffuseColor.rgb * bodyCap);
      vec3 outgoingLight = bodyLit * (1.0 - bodyGlow) + totalEmissiveRadiance;`)}`;
  };
  material.customProgramCacheKey = () => `${key}|match`;
  return material;
}

const DUST_MAX = 7;
const DUST_SECONDS = 0.35;
const SLAM_SECONDS = 0.6; // the big ring of a champion's landing (T-395) hangs in the air longer

// The puffs of one hero (DDC 4.1): one draw call, made once. Lit, so the dark hides them like the floor.
function createDust(scene) {
  const material = limitLight(new THREE.MeshToonMaterial({ color: COLORS.text }));
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), material, DUST_MAX);
  const at = new THREE.Matrix4();
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let t = DUST_SECONDS;
  let kind = "";
  let life = DUST_SECONDS;
  return {
    mesh,
    puff(x, y, count, how) {
      mesh.position.set(x, y, 0.8); // in front of the body
      mesh.count = count;
      kind = how;
      life = how === "slam" ? SLAM_SECONDS : DUST_SECONDS;
      t = 0;
    },
    clear() {
      t = life;
      mesh.visible = false;
    },
    step(dt, visible) {
      t += dt;
      mesh.visible = visible && t < life;
      if (!mesh.visible) return;
      const u = t / life;
      const out = 1 - (1 - u) ** 2; // fast, then slow
      for (let i = 0; i < mesh.count; i += 1) {
        const side = mesh.count > 1 ? (2 * i) / (mesh.count - 1) - 1 : 0; // -1 to 1 over the puffs
        let x = side * (0.5 + 0.5 * out);
        let y = 0.1 + 0.1 * out;
        let size = 0.15 * (1 - u);
        if (kind === "up") {
          x = side * (0.55 + 0.1 * out);
          y = 0.1 + 0.6 * out;
        } else if (kind === "ring") {
          x = side * (0.6 + 0.5 * out);
          y = 0.08 + 0.16 * out * (1 - side * side);
        } else if (kind === "slam") { // wide and low, big puffs that roll out
          x = side * (0.7 + 1.1 * out);
          y = 0.1 + 0.3 * out * (1 - 0.6 * side * side);
          size = 0.3 * (1 - u) * (1 - 0.35 * side * side);
        } else if (kind === "pop") {
          y = 0.12 + 0.25 * out;
          size = u < 0.6 ? 0.08 + 0.12 * u : 0; // grows, then it is gone
        }
        at.makeScale(size, size, size).setPosition(x, y, 0);
        mesh.setMatrixAt(i, at);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      scene.remove(mesh);
      mesh.dispose();
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}

// The motion reads the `ev` bits at the end of a step and poses the rig. Nothing here writes to the fighter.
// def: from getHeroDef (versusHeroLayer.js), the hero with its world. glowUp: its night lights are on; the world passes
// it for the player only. Cosmetic only: the world never reads the look.
export function createFighterView(scene, def, { reduceFlashing = false, glowUp = false } = {}) {
  const rig = buildDot(def.member, { size: "small", light: "match" });
  const motion = createDotMotion(def.member, { reduce: reduceFlashing });
  rig.setWorld(def.world);
  motion.setWorld(def.world);
  rig.setGlowUp(glowUp);
  const state = createRigState(); // filled again each tick
  const dust = createDust(scene);
  scene.add(rig.root);

  let enterNext = false; // an entrance waits for the next tick, after the respawn bit of a new round has reset the motion

  function move(dt, visible) {
    const out = motion.step(state, dt);
    if (enterNext) { enterNext = false; motion.enter(); }
    rig.anchors.weapon.visible = !state.ko; // a hero that is out lets go of its weapon
    if (out.dust) dust.puff(state.x, state.y, out.dust, out.dustKind);
    dust.step(dt, visible);
  }

  return {
    rig,
    motion,
    dust,
    setVisible(visible) {
      rig.root.visible = visible;
    },

    setWeapon: (id) => rig.setArm(id),

    // A champion's entrance (T-395, motion.js ENTRANCE): it drops in, lands with a slam and roars, about 1.5 s. Call it
    // after the round's respawn; it starts on the next endStep. Only the look moves: never the fighter or its hit box.
    entrance() {
      enterNext = true;
    },
    // True from entrance() until the act ends (or a hit, shot or respawn ends it): the scene can hold the round start.
    get entering() {
      return enterNext || motion.entering;
    },

    // One tick, after the world has moved, hit and shown or hidden the fighter. dark: the own hero without a light on it
    // is dark but for its eyes (DDC 4.3).
    endStep(f, dt, dark) {
      rigStateOf(f, state);
      if (rig.state.team !== f.team) rig.setTeam(f.team);
      if (rig.state.dark !== dark) rig.setDark(dark);
      move(dt, rig.root.visible);
    },
    // alpha: 0 = the tick (or the recorded tick) before the last one, 1 = the last one. The motion keeps both places.
    draw: (alpha) => motion.apply(rig, alpha),
    // Right before each render: the rim is the same width in px at any zoom (DDC 3.1).
    setRim: (unitPx) => rig.setRimPx(RULES.rimPx, unitPx),

    respawn: dust.clear, // the respawn bit resets the motion

    // The bits of the row play the moments again. Tilt 0: the motion tips the rig itself.
    replayRow: (f, row) => writeRow(row, f, 0),
    startReplay() {
      enterNext = false;
      motion.reset();
      dust.clear();
      rig.setDark(false);
    },
    // One recorded tick with its own dt; `draw` shows it.
    applyReplayRow(row, dt) {
      readRow(row, state);
      rig.root.visible = !state.locker;
      move(dt, rig.root.visible);
    },

    // The rig frees what it owns and keeps the shared meshes (DDC 3.1).
    dispose() {
      dust.dispose();
      rig.dispose();
    },
  };
}
