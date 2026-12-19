import { buildCharacter } from "../hero/buildCharacter.js";
import { AliveLayer } from "../hero/aliveLayer.js";

// Fighter view: the drawn part of one fighter of the tower world (src/tower/towerWorld.js). It builds the rig, drives
// it from the fighter state, shows or hides it, writes and applies replay rows, and frees it. The world owns the
// fighter state (position, health, weapon) and the rules; the view never writes back to the fighter.
// Moved out of towerWorld.js with no change of behaviour (T-67, DDC 8.1 item 1).
// buildWeapon(id) -> THREE.Group: the world's weapon models; a held pickup weapon sits in the rig's hand.

export function createFighterView(scene, def, buildWeapon) {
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
        held.scale.setScalar(1.35);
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
