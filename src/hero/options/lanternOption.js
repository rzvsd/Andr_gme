import * as THREE from "three";
import { buildLantern } from "../lantern/buildLantern.js";
import { createMotion } from "../lantern/motion.js";
import { EV, createRigState } from "../lantern/rigState.js";
import { PAINTS, RULES, chroma, deltaE2000, measureRig } from "../lantern/rules.js";
import { limitLight } from "../../tower/fighterView.js";
import { STEP, stepPlay } from "./optionMotion.js";

// A game creature on the options page: the game's data, rig, motion and match light, driven by the page's play (the `m`
// of optionMotion.js). Same face as buildOptionFighter, so the page treats both the same. `motion` marks this kind.

const faceAt = new THREE.Vector3();

export function buildLanternOption(def) {
  const rig = buildLantern(def);
  const motion = createMotion(def);
  const state = createRigState();
  for (const mat of rig.materials.owned) if (mat.isMeshToonMaterial) limitLight(mat);
  const f = {
    def, rig, motion, root: rig.root, world: rig.root, groups: {}, chains: [], team: 0,
    setTeam(team) {
      f.team = team;
      rig.setTeam(team);
    },
    setVisible(bodyOn, faceOn) {
      rig.root.visible = bodyOn || faceOn;
    },
    setRim: (px, unitPx) => rig.setRimPx(px, unitPx),
    step(m, fx, dt) {
      const ground = m.onGround;
      const first = m.modeT === 0;
      const shot = m.mode === "play" && m.input.shoot;
      stepPlay(f, m, fx, dt);
      m.reveal = Math.max(0, m.reveal - dt);
      m.faceFlash = Math.max(0, m.faceFlash - dt);
      state.ev = (shot ? EV.shot : 0) | (m.hitT === 0 ? EV.hit : 0);
      if (ground && !m.onGround) state.ev |= EV.jump;
      if (!ground && m.onGround) state.ev |= EV.land;
      if (first && m.mode === "ko") state.ev |= EV.ko;
      if (first && m.mode === "win") state.ev |= EV.win;
      if (m.mode === "win" && m.modeT > 2) m.mode = "play";
      m.hitT = -1;
      state.x = m.home + m.x;
      state.y = m.y;
      state.vx = m.vx;
      state.vy = m.vy;
      state.onGround = m.onGround;
      state.facing = m.facing;
      state.ko = m.mode === "ko";
      state.reveal = m.reveal;
      state.hitDir = -m.facing; // the shot comes from the front
      motion.reduce = m.reduce;
      motion.step(state, dt);
      motion.apply(rig, 1);
      // On the treadmill the lane stands still, and a creature that lies down stays in the middle of it.
      rig.root.position.x = m.displayX;
      if (m.treadmill && state.ko) {
        rig.root.updateMatrixWorld(true);
        rig.nodes.squash.localToWorld(faceAt.fromArray(def.face));
        rig.root.position.x -= (faceAt.x - m.displayX) * 0.85;
      }
    },
    dispose: () => rig.dispose(),
  };
  return f;
}

// The rows of DDC 2.1 by the method of 2.2 and the two silhouettes of 2.3: idle, and the run at stride phase 0.25.
const RUN_TICKS = 55; // 55 steps at 7 u/s are 26.7 rad of stride: 4 rounds and a quarter

export function measureLantern(renderer, f, m) {
  const { rig, def } = f;
  const idle = measureRig(renderer, rig);
  m.input.move = 0;
  const state = createRigState();
  f.motion.reset();
  state.vx = 7;
  for (let i = 0; i < RUN_TICKS; i += 1) {
    state.x += state.vx * STEP;
    f.motion.step(state, STEP);
  }
  f.motion.apply(rig, 1);
  const run = measureRig(renderer, rig);
  f.motion.reset();
  const { zoneW, zoneH } = idle;
  const strong = new Set(def.parts.filter((p) => ["body", "signature"].includes(p.role)).map((p) => def.colors[p.c]));
  strong.delete(def.colors.tint);
  const paintGap = Math.min(...Object.values(PAINTS).filter(Boolean).map((hex) => deltaE2000(def.colors.body, hex)));
  return {
    full: idle.mask.silhouette, run: run.mask.silhouette,
    row: {
      calls: idle.calls, tris: idle.tris, zoneW, zoneH,
      zoneBad: zoneW < RULES.zoneW[0] || zoneW > RULES.zoneW[1] || zoneH < RULES.zoneH[0] || zoneH > RULES.zoneH[1],
      silW: idle.drawnW, silH: idle.drawnH, ratio: idle.ratio, runRatio: run.ratio,
      contrast: idle.contrast, bodyLum: idle.bodyLum, faceLum: idle.faceLum, faceRatio: idle.faceRatio,
      softTop: idle.softTopPx, softBad: idle.softTopPx > RULES.softTopPx,
      paintGap, strong: [...strong].map((hex) => `${hex} C ${chroma(hex).toFixed(1)}`),
      // Colours (DDC 2.1, A-5): the body is no paint, one strong colour at most besides the tint, none of them loud.
      hueBad: paintGap < RULES.paintDeltaE || chroma(def.colors.body) > RULES.chromaMax
        || [...strong].filter((hex) => chroma(hex) > RULES.chromaMax).length > 1,
      iou: [], iouRun: [], iouRunMax: 0, ratioBad: false,
    },
  };
}
