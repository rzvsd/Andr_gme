import * as THREE from "three";
import { buildLantern, shared } from "../hero/lantern/buildLantern.js";
import { createMotion } from "../hero/lantern/motion.js";
import { createRigState, rigStateOf } from "../hero/lantern/rigState.js";
import { RULES } from "../hero/lantern/rules.js";
import { COLORS } from "../theme/tokens.js";
import { readRow, writeRow } from "./towerReplay.js";

// Fighter view: the drawn part of one fighter of the tower world (src/tower/towerWorld.js). It builds the rig, drives
// it from the fighter state, shows or hides it, writes and applies replay rows, and frees it. The world owns the
// fighter state (position, health, weapon) and the rules; the view never writes back to the fighter.
// Moved out of towerWorld.js with no change of behaviour (T-67, DDC 8.1 item 1).
// buildWeapon(id) -> THREE.Group: the world's weapon models; a held pickup weapon sits in the rig's hand.
// Every fighter is a lantern creature (src/hero/lantern); the old heroes left the match in T-216 (DDC 8.1 item 7).
// The world sets the `ev` bits of a fighter during a step and calls `endStep` at its end.
// The fighter changes once per tick; `draw(alpha)` puts the rig between the last two ticks, before each render.

const HELD_SCALE = 1.35; // a weapon model in a hand

// Match lights come very close: a muzzle flash or the own light would burn a pale body white and hide its face. So the
// light a body sends back stops at the level of its own glow in a reveal, and the two do not add up. The face stays the
// brightest part on every frame (DDC 1 rule 4), but for the white hit frames. The own creature in the dark has a low face
// (DDC 4.3), so its lit body stops lower still: `cap` is the uniform with that level.
const DARK_BODY = 0.3;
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

// The puffs of one creature (DDC 4.1): one draw call, made once. Lit, so the dark hides them like the floor.
function createDust(scene) {
  const material = limitLight(new THREE.MeshToonMaterial({ color: COLORS.text, gradientMap: shared.gradient }));
  const mesh = new THREE.InstancedMesh(shared.bead, material, DUST_MAX);
  const at = new THREE.Matrix4();
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let t = DUST_SECONDS;
  let kind = "";
  return {
    mesh,
    puff(x, y, count, how) {
      mesh.position.set(x, y, 0.8); // in front of the body
      mesh.count = count;
      kind = how;
      t = 0;
    },
    clear() {
      t = DUST_SECONDS;
      mesh.visible = false;
    },
    step(dt, visible) {
      t += dt;
      mesh.visible = visible && t < DUST_SECONDS;
      if (!mesh.visible) return;
      const u = t / DUST_SECONDS;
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
      material.dispose();
    },
  };
}

// The motion reads the `ev` bits at the end of a step and poses the rig. Nothing here writes to the fighter.
// glowUp: the rig wears its glow-up look (DDC 7.9) from the first frame. The world passes it for the player's creature
// only; the bot always plays plain. Cosmetic only: the world never reads the look.
export function createFighterView(scene, def, buildWeapon, { reduceFlashing = false, glowUp = false } = {}) {
  const rig = buildLantern(def);
  rig.setCap(def.cosmetics?.hat);
  rig.setPaint(def.cosmetics?.palette);
  rig.setGlowUp(glowUp);
  const motion = createMotion(def, { reduce: reduceFlashing });
  const state = createRigState(); // filled again each tick
  const dust = createDust(scene);
  const bodyCap = { value: RULES.bodyLift };
  for (const material of rig.materials.owned) if (material.isMeshToonMaterial) limitLight(material, bodyCap);
  scene.add(rig.root);
  let held = null; // the model of a held pickup weapon

  function move(dt, visible) {
    const out = motion.step(state, dt);
    if (held) held.visible = !state.ko; // a creature that is out lets go of it
    if (out.dust) dust.puff(state.x, state.y, out.dust, out.dustKind);
    dust.step(dt, visible);
  }
  function setDark(dark) {
    rig.setDark(dark);
    bodyCap.value = dark ? DARK_BODY : RULES.bodyLift;
  }
  function dropHeld() {
    held?.removeFromParent();
    held?.traverse((node) => node.geometry?.dispose()); // its materials are the world's
    held = null;
  }

  return {
    rig,
    motion,
    dust,
    setVisible(visible) {
      rig.root.visible = visible;
    },

    // "base" shows the bare hands: the light itself is the shot. Any other id puts that weapon at the shared muzzle.
    setWeapon(id) {
      dropHeld();
      if (id === "base") return;
      held = buildWeapon(id);
      held.scale.setScalar(HELD_SCALE);
      rig.anchors.weapon.add(held);
    },

    // One tick, after the world has moved, hit and shown or hidden the fighter. dark: the own creature without a light
    // on it keeps its face low (DDC 4.3).
    endStep(f, dt, dark) {
      rigStateOf(f, state);
      if (rig.state.team !== f.team) rig.setTeam(f.team);
      if (rig.state.dark !== dark) setDark(dark);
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
      motion.reset();
      dust.clear();
      setDark(false);
    },
    // One recorded tick with its own dt; `draw` shows it.
    applyReplayRow(row, dt) {
      readRow(row, state);
      rig.root.visible = !state.locker;
      move(dt, rig.root.visible);
    },

    // The rig frees what it owns and keeps the shared resources (DDC 3.1).
    dispose() {
      dropHeld();
      dust.dispose();
      rig.dispose();
    },
  };
}
