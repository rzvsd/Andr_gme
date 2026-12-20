import * as THREE from "three";
import { buildCharacter } from "../hero/buildCharacter.js";
import { AliveLayer } from "../hero/aliveLayer.js";
import { buildLantern, shared } from "../hero/lantern/buildLantern.js";
import { createMotion } from "../hero/lantern/motion.js";
import { EV, createRigState, rigStateOf } from "../hero/lantern/rigState.js";
import { RULES } from "../hero/lantern/rules.js";
import { COLORS } from "../theme/tokens.js";

// Fighter view: the drawn part of one fighter of the tower world (src/tower/towerWorld.js). It builds the rig, drives
// it from the fighter state, shows or hides it, writes and applies replay rows, and frees it. The world owns the
// fighter state (position, health, weapon) and the rules; the view never writes back to the fighter.
// Moved out of towerWorld.js with no change of behaviour (T-67, DDC 8.1 item 1).
// buildWeapon(id) -> THREE.Group: the world's weapon models; a held pickup weapon sits in the rig's hand.
// A def with `rig: "lantern"` gets the lantern view, any other def the old one (until T-216, DDC 8.1 item 7). Both have
// the same calls: the old view is driven by `drive` and the `on...` calls, the lantern view by `endStep` alone.

export function createFighterView(scene, def, buildWeapon, options = {}) {
  return def.rig === "lantern" ? createLanternView(scene, def, buildWeapon, options) : createLegacyView(scene, def, buildWeapon);
}

const nothing = () => {};
const HELD_SCALE = 1.35; // a weapon model in a hand

// Match lights come very close: a muzzle flash or the own light would burn a pale body white and hide its face. So the
// light a body sends back stops at the level of its own glow in a reveal, and the two do not add up. The face stays the
// brightest part on every frame (DDC 1 rule 4), but for the white hit frames.
const LIGHT_SUM = "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;";
function limitLight(material) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(LIGHT_SUM, `
      float bodyCap = ${RULES.bodyLift.toFixed(3)};
      float bodyGlow = min(1.0, max(emissive.r, max(emissive.g, emissive.b)) / bodyCap);
      vec3 bodyLit = min(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, diffuseColor.rgb * bodyCap);
      vec3 outgoingLight = bodyLit * (1.0 - bodyGlow) + totalEmissiveRadiance;`);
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
  const motion = createMotion(def, { reduce: reduceFlashing });
  const state = createRigState(); // filled again each tick
  const dust = createDust(scene);
  for (const material of rig.materials.owned) if (material.isMeshToonMaterial) limitLight(material);
  scene.add(rig.root);
  let held = null; // the model of a held pickup weapon

  function move(dt, visible) {
    const out = motion.step(state, dt);
    motion.apply(rig);
    if (held) held.visible = !state.ko; // a creature that is out lets go of it
    if (out.dust) dust.puff(state.x, state.y, out.dust, out.dustKind);
    dust.step(dt, visible);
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
      if (rig.state.dark !== dark) rig.setDark(dark);
      move(dt, rig.root.visible);
    },
    // Right before each render: the rim is the same width in px at any zoom (DDC 3.1).
    setRim: (unitPx) => rig.setRimPx(RULES.rimPx, unitPx),

    respawn: nothing,
    drive: nothing,
    driveKo: nothing,
    onShoot: nothing,
    onHit: nothing,
    onJump: nothing,
    onLand: nothing,
    setFace: nothing,

    // The same rows as the old view, tilt 0: the motion tips the rig itself. Shots and hits come with T-204.
    replayRow: (f) => [f.x, f.y, f.facing, f.vx, f.vy, f.onGround || !!f.climbing, f.ko > 0, 0, !!f.locker],
    startReplay: nothing,
    applyReplayRow(row, dt, first) {
      [state.x, state.y, state.facing, state.vx, state.vy, state.onGround, state.ko, , state.locker] = row;
      state.climbing = false;
      state.reveal = 0;
      state.ev = first ? EV.respawn : 0;
      rig.setDark(false);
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
  scene.add(rig.root, ...rig.worldParts);
  let held = null; // the model of a held pickup weapon
  let replayKo = false;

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
      rig.root.position.set(f.x, f.y, 0);
      resetArms(f.x, f.y, f.facing);
      alive.setFace("deadpan");
    },

    // One step of a standing, running, jumping or climbing fighter.
    drive(f, dt) {
      rig.root.position.set(f.x, f.y, 0);
      alive.update(dt, rigState(f));
    },

    // One step of a knocked-out fighter: it tips over to its back.
    driveKo(f, dt) {
      rig.root.rotation.z += (-f.facing * 1.45 - rig.root.rotation.z) * Math.min(1, dt * 10);
      moveLimp(rigState(f), dt);
    },

    onShoot: (facing) => alive.onShoot(facing),
    onHit: (dir) => alive.onHit(dir),
    onJump: () => alive.onJump(),
    onLand: (impactVy) => alive.onLand(impactVy),
    setFace: (face) => alive.setFace(face),
    endStep: nothing,
    setRim: nothing,

    // Replay rows: [x, y, facing, vx, vy, grounded, ko, tilt, hidden].
    replayRow: (f) => [f.x, f.y, f.facing, f.vx, f.vy, f.onGround || !!f.climbing, f.ko > 0, rig.root.rotation.z, !!f.locker],
    startReplay() {
      replayKo = false;
      alive.setFace("deadpan");
    },
    // The world has already moved the fighter to the row's x, y and facing.
    applyReplayRow(row, dt, first) {
      const [x, y, facing, vx, vy, grounded, ko, tilt, hidden] = row;
      rig.root.position.set(x, y, 0);
      rig.root.rotation.z = tilt;
      if (first) resetArms(x, y, facing);
      if (ko && !replayKo) alive.setFace("ko");
      replayKo = ko;
      const state = { vx: vx * 0.45, vy: vy * 0.45, onGround: grounded, facing };
      if (ko) moveLimp(state, dt);
      else alive.update(dt, state);
      setVisible(!hidden);
    },

    // Frees the rig's geometry and materials (the held weapon too) and takes the rig out of the scene.
    dispose() {
      for (const node of [rig.root, ...rig.worldParts]) {
        node.traverse((child) => {
          child.geometry?.dispose();
          child.material?.dispose?.();
        });
        scene.remove(node);
      }
    },
  };
}
