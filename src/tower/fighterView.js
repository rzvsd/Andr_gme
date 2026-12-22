import * as THREE from "three";
import { loadProgress } from "../config/progress.js";
import { buildCharacter } from "../hero/buildCharacter.js";
import { AliveLayer } from "../hero/aliveLayer.js";
import { buildLantern, shared } from "../hero/lantern/buildLantern.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { createMotion } from "../hero/lantern/motion.js";
import { createRigState, rigStateOf } from "../hero/lantern/rigState.js";
import { RULES } from "../hero/lantern/rules.js";
import { COLORS } from "../theme/tokens.js";
import { ROW, readRow, writeRow } from "./towerReplay.js";

// Fighter view: the drawn part of one fighter of the tower world (src/tower/towerWorld.js). It builds the rig, drives
// it from the fighter state, shows or hides it, writes and applies replay rows, and frees it. The world owns the
// fighter state (position, health, weapon) and the rules; the view never writes back to the fighter.
// Moved out of towerWorld.js with no change of behaviour (T-67, DDC 8.1 item 1).
// buildWeapon(id) -> THREE.Group: the world's weapon models; a held pickup weapon sits in the rig's hand.
// A def with `rig: "lantern"` gets the lantern view, any other def the old one (until T-216, DDC 8.1 item 7). Both have
// the same calls: the old view is driven by `drive` and the `on...` calls, the lantern view by `endStep` alone.
// The fighter changes once per tick; `draw(alpha, x, y)` puts the rig between the last two ticks, before each render.

export function createFighterView(scene, def, buildWeapon, options = {}) {
  return def.rig === "lantern" ? createLanternView(scene, def, buildWeapon, options) : createLegacyView(scene, def, buildWeapon);
}

const nothing = () => {};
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

// The lantern rig (src/hero/lantern). The world sets the `ev` bits of a fighter during a step and calls `endStep` at its
// end; the motion reads them there and poses the rig. Nothing here writes to the fighter.
function createLanternView(scene, def, buildWeapon, { reduceFlashing = false }) {
  const rig = buildLantern(def);
  rig.setCap(def.cosmetics?.hat);
  rig.setPaint(def.cosmetics?.palette);
  const motion = createMotion(def, { reduce: reduceFlashing });
  const state = createRigState(); // filled again each tick
  const dust = createDust(scene);
  const bodyCap = { value: RULES.bodyLift };
  for (const material of rig.materials.owned) if (material.isMeshToonMaterial) limitLight(material, bodyCap);
  scene.add(rig.root);
  let held = null; // the model of a held pickup weapon
  let dressed = false; // the glow-up look is put on at the first step, when the team is known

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
      if (!dressed) {
        // The player's creature wears its glow-up when the switch is on (DDC 7.9); the bot always plays plain. Cosmetic
        // only: the world never reads the look.
        dressed = true;
        if (f.team === 0) rig.setGlowUp(wearsGlowUp(loadProgress(), def.id));
      }
      if (rig.state.team !== f.team) rig.setTeam(f.team);
      if (rig.state.dark !== dark) setDark(dark);
      move(dt, rig.root.visible);
    },
    // alpha: 0 = the tick (or the recorded tick) before the last one, 1 = the last one. The motion keeps both places.
    draw: (alpha) => motion.apply(rig, alpha),
    // Right before each render: the rim is the same width in px at any zoom (DDC 3.1).
    setRim: (unitPx) => rig.setRimPx(RULES.rimPx, unitPx),

    respawn: dust.clear, // the respawn bit resets the motion
    drive: nothing,
    driveKo: nothing,
    onShoot: nothing,
    onHit: nothing,
    onJump: nothing,
    onLand: nothing,
    setFace: nothing,

    // Tilt 0: the motion tips the rig itself. The bits of the row play the moments again.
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

// The old heroes (src/hero/buildCharacter.js).
function createLegacyView(scene, def, buildWeapon) {
  const rig = buildCharacter(def);
  const alive = new AliveLayer(rig);
  // The arms and the blaster are posed in world space, at the place of the tick; their group goes along with the drawn body.
  const limbs = new THREE.Group();
  limbs.add(...rig.worldParts);
  scene.add(rig.root, limbs);
  const tick = { x: 0, y: 0 };
  function place(x, y) {
    rig.root.position.set(x, y, 0);
    tick.x = x;
    tick.y = y;
  }
  let held = null; // the model of a held pickup weapon
  let replayKo = false;
  const replayState = createRigState(); // the row a replay shows

  const rigState = (f) => ({ vx: f.vx * 0.45, vy: f.vy * 0.45, onGround: f.onGround || !!f.climbing, facing: f.facing });

  // The noodle arms are Verlet chains in world space; after a teleport they must start at the body.
  function resetArms(x, y, facing) {
    const len = def.shape.arm.segmentLength;
    alive.chains.forEach((chain, side) => {
      const s = rig.shoulderLocal[side];
      chain.forEach((point, i) => {
        point.pos.set(x + s.x * facing, y + s.y - i * len, s.z);
        point.prev.copy(point.pos);
      });
    });
  }

  // A knocked-out body: only the face and arms move. `alive.update` would lean the body upright again.
  function moveLimp(state, dt) {
    alive.updateFace(dt);
    alive.updateArms(dt, state);
  }

  function setVisible(visible) {
    rig.root.visible = visible;
    for (const part of rig.worldParts) part.visible = visible;
  }

  return {
    rig,
    setVisible,

    // "base" shows the hero's own blaster; any other weapon id puts that weapon's model in the hand.
    setWeapon(id) {
      const hand = rig.blaster;
      if (held) hand.remove(held);
      held = id === "base" ? null : buildWeapon(id);
      if (held) {
        held.scale.setScalar(HELD_SCALE);
        hand.add(held);
      }
      // The base blaster is a mesh on some heroes and a group of parts on others.
      if (hand.material) hand.material.visible = id === "base";
      for (const part of hand.children) if (part !== held) part.visible = id === "base";
    },

    // Back at the start point: upright, arms at the body, deadpan face.
    respawn(f) {
      rig.root.rotation.z = 0;
      place(f.x, f.y);
      resetArms(f.x, f.y, f.facing);
      alive.setFace("deadpan");
    },

    // One step of a standing, running, jumping or climbing fighter.
    drive(f, dt) {
      place(f.x, f.y);
      alive.update(dt, rigState(f));
    },

    // One step of a knocked-out fighter: it tips over to its back.
    driveKo(f, dt) {
      place(f.x, f.y);
      rig.root.rotation.z += (-f.facing * 1.45 - rig.root.rotation.z) * Math.min(1, dt * 10);
      moveLimp(rigState(f), dt);
    },

    onShoot: (facing) => alive.onShoot(facing),
    onHit: (dir) => alive.onHit(dir),
    onJump: () => alive.onJump(),
    onLand: (impactVy) => alive.onLand(impactVy),
    setFace: (face) => alive.setFace(face),
    endStep: nothing,
    // Only the place blends; the pose steps with the tick.
    draw(_, x, y) {
      rig.root.position.set(x, y, 0);
      limbs.position.set(x - tick.x, y - tick.y, 0);
    },
    setRim: nothing,

    replayRow: (f, row) => writeRow(row, f, rig.root.rotation.z),
    startReplay() {
      replayKo = false;
      alive.setFace("deadpan");
    },
    // The world has already moved the fighter to the row's x, y and facing.
    applyReplayRow(row, dt, first) {
      const f = readRow(row, replayState);
      place(f.x, f.y);
      rig.root.rotation.z = row[ROW.tilt];
      if (first) resetArms(f.x, f.y, f.facing);
      if (f.ko && !replayKo) alive.setFace("ko");
      replayKo = f.ko;
      if (f.ko) moveLimp(rigState(f), dt);
      else alive.update(dt, rigState(f));
      setVisible(!f.locker);
    },

    // Frees the rig's geometry and materials (the held weapon too) and takes the rig out of the scene.
    dispose() {
      for (const node of [rig.root, ...rig.worldParts]) {
        node.traverse((child) => {
          child.geometry?.dispose();
          child.material?.dispose?.();
        });
      }
      scene.remove(rig.root, limbs);
    },
  };
}
