import * as THREE from "three";
import { YAW, shared } from "./buildOptionFighter.js";
import { RULES } from "./directions.js";

// Motion for the options page: the same play for every fighter (speed, jump, gravity, muzzle,
// reveal times), with four visual personalities (section 2 of the directions doc) and the eight
// moments. Fixed 1/60 s step; the page draws every frame. No allocation in the step.

export const STEP = 1 / 60;
// Match numbers from src/tower/towerWorld.js (read, not imported: that file owns its own copy).
export const PLAY = Object.freeze({ run: 7, accel: 45, gravity: 30, jump: 12.5, reveal: { shot: 0.3, hit: 0.5 } });
const H = RULES.hitH;
const DEG = Math.PI / 180;
const STRIDE = 0.24; // foot travel per radian of step phase = no-slide speed match

export const PERSONALITIES = Object.freeze({
  snap: { id: "snap", label: "Snap", idea: "stops like a switch", k: 400, c: 28, land: 0.9, landHold: 0, stretch: 1.1, apex: 0,
    lean: 12, floatBob: 0, stepBob: 0.012, recoil: [[0.88, 3]], slide: 0, recoilDust: false, trail: [160, 16], trailGrav: 0,
    hit: 20, hitTicks: 8, wobble: 0, breath: [0.01, 1.1], dust: "snap", flip: [900, 60], leanK: [900, 60], bounce: 0.25 },
  drift: { id: "drift", label: "Drift", idea: "seems to hang in the air", k: 120, c: 11, land: 0.92, landHold: 0, stretch: 1.2, apex: 1.12,
    lean: 6, floatBob: 0.095, stepBob: 0, recoil: [[0.92, 4]], slide: 0.14, recoilDust: false, trail: [26, 3.2], trailGrav: 0,
    hit: 30, hitTicks: 16, wobble: 0, breath: [0.02, 0.6], dust: "drift", flip: [150, 15], leanK: [160, 18], bounce: 0.18 },
  slab: { id: "slab", label: "Slab", idea: "stubborn, lands like a sack", k: 260, c: 29, land: 0.78, landHold: 2, stretch: 1.04, apex: 0,
    lean: 0, floatBob: 0, stepBob: 0.01, recoil: [[0.97, 4]], slide: 0, recoilDust: true, trail: [90, 14], trailGrav: 7,
    hit: 8, hitTicks: 10, wobble: 0, breath: [0.025, 0.5], dust: "slab", flip: [260, 30], leanK: [300, 34], bounce: 0.07 },
  boing: { id: "boing", label: "Boing", idea: "rubber, rings", k: 220, c: 9, land: 0.8, landHold: 0, stretch: 1.2, apex: 0,
    lean: 8, floatBob: 0, stepBob: 0.06, recoil: [[0.85, 3], [1.08, 4]], slide: 0, recoilDust: false, trail: [55, 2.4], trailGrav: 0,
    hit: 25, hitTicks: 16, wobble: 2, breath: [0.015, 0.9], dust: "boing", flip: [320, 12], leanK: [300, 14], bounce: 0.5 },
});

// Knockout base move per fighter joke: fall back, fall front, crumple (fold) or sit.
const KO_BASE = {
  ember: "back", buzzDim: "back", doorOpen: "back", puffPat: "back",
  maskSlide: "back", bookFlat: "front", fold: "crumple", maskTip: "front",
  bellyFlop: "front", dizzySit: "sit", boxTip: "back", backKick: "back",
  finsUp: "back", sideRock: "back", windDown: "front", slowTip: "back",
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (t, a, b) => {
  const u = clamp((t - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
const bump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

export function createMotion(f) {
  return {
    p: PERSONALITIES[f.def.pers],
    x: 0, y: 0, vx: 0, vy: 0, vxPrev: 0, onGround: true, facing: 1, flip: 1, flipV: 0,
    home: 0, floorY: 0, treadmill: false, jumpScale: 1, displayX: 0, frameVx: 0, frameAx: 0,
    sq: 1, sqV: 0, hold: 0, lean: 0, leanV: 0, hitT: -1, hitDir: 1, recoilT: -1, rc: 1, slide: 0,
    step: 0, stepAmp: 0, time: 0, mode: "play", modeT: 0, jokeFired: 0,
    koAngle: 0, koVel: 0, koSettled: -1, koImpact: false, koDir: 1, koDelay: 0, koDepth: 0,
    reveal: 0, faceFlash: 0, white: 0, tint: 0, extraY: 0, extraYaw: 0, extraTilt: 0, sqAdd: 0,
    faceMul: 1, koDim: 0.45, keyMul: 1, keyTurn: 0, feetKick: 0, reduce: false,
    input: { move: 0, jump: false, shoot: false },
  };
}

export function resetMotion(f, m) {
  Object.assign(m, {
    x: 0, y: m.floorY, vx: 0, vy: 0, vxPrev: 0, onGround: true, flip: m.facing, flipV: 0, sq: 1, sqV: 0, hold: 0,
    lean: 0, leanV: 0, hitT: -1, recoilT: -1, rc: 1, slide: 0, stepAmp: 0, mode: "play", modeT: 0, jokeFired: 0,
    koAngle: 0, koVel: 0, koSettled: -1, koImpact: false, koDelay: 0, reveal: 0, faceFlash: 0, white: 0, tint: 0,
    extraY: 0, extraYaw: 0, extraTilt: 0, sqAdd: 0, keyMul: 1, keyTurn: 0, feetKick: 0,
  });
  m.input.move = 0;
  m.input.jump = false;
  m.input.shoot = false;
  for (const ch of f.chains) for (const s of ch.strands) s.ready = false;
  if (f.groupMats.head) f.groupMats.head.color.setScalar(1);
  for (const key of Object.keys(f.groups)) {
    const g = f.groups[key];
    g.userData.sw = 0;
    g.userData.swV = 0;
    g.visible = !g.userData.def.hidden;
  }
}

// --- events -----------------------------------------------------------------------------------
export function hitFighter(f, m, fx) {
  if (m.mode === "ko") return;
  m.reveal = Math.max(m.reveal, PLAY.reveal.hit);
  m.hitT = 0;
  m.hitDir = m.facing; // shot comes from the front: lean back
  if (m.reduce) m.tint = 0.3;
  else m.white = 0.1;
  fx.hit(m.displayX, m.y + 1.0, f.team, m.reduce);
}

export function knockOut(f, m, fx) {
  if (m.mode === "ko") return;
  hitFighter(f, m, fx);
  m.mode = "ko";
  m.modeT = 0;
  m.jokeFired = 0;
  const base = KO_BASE[f.def.ko] ?? "back";
  m.koDir = base === "front" ? -m.facing : m.facing;
  m.koDelay = f.def.ko === "windDown" ? 0.9 : 0;
  m.reveal = Math.max(m.reveal, 2.5);
}

export function startWin(f, m) {
  m.mode = "win";
  m.modeT = 0;
  m.jokeFired = 0;
  m.reveal = Math.max(m.reveal, 2.0);
}

function shoot(f, m, fx) {
  const mx = m.displayX + m.facing * RULES.muzzle[0];
  const my = m.y + RULES.muzzle[1];
  fx.bullet(mx, my, m.facing, f.team, m.frameVx);
  fx.flash(mx, my, f.team, m.reduce);
  m.reveal = Math.max(m.reveal, PLAY.reveal.shot);
  m.faceFlash = 0.12;
  m.recoilT = 0;
  if (m.p.recoilDust) fx.dust("slab", m.displayX, m.y, m.facing, m.frameVx);
}

// --- jokes --------------------------------------------------------------------------------------
function kickChain(f, vx, vy) {
  for (const ch of f.chains) {
    for (const s of ch.strands) {
      for (let i = 0; i < s.n; i += 1) {
        s.prev[i * 3] -= vx * (i + 1) * STEP;
        s.prev[i * 3 + 1] -= vy * (i + 1) * STEP;
      }
    }
  }
}

function hop(m, vy) {
  if (!m.onGround) return;
  m.vy = vy * m.jumpScale;
  m.onGround = false;
}

const WIN = {
  flameCurl(f, m, t) {
    const g = f.groups.flame;
    const b = bump(t, 0, 1.5);
    g.scale.y *= 1 + 0.7 * b;
    g.rotation.z += 0.45 * Math.sin(t * 3.5) * b;
    m.faceMul = 1 + 0.5 * b;
  },
  disco(f, m, t) {
    if (t < 1.5) m.faceMul = m.reduce ? 1 + 0.4 * Math.sin(t * 5) : Math.floor(t * 9) % 2 ? 0.15 : 1.7;
    if (t < 0.02) hop(m, 5);
  },
  thudGlow(f, m, t) {
    if (t < 0.02) hop(m, 7);
    m.faceMul = 1 + 0.8 * bump(t, 0.75, 1.3);
  },
  strike(f, m, t, fx) {
    m.extraTilt = -m.facing * 0.55 * bump(t, 0, 0.55);
    f.groups.head.rotation.z -= 0.5 * bump(t, 0, 0.55);
    if (t > 0.27 && !(m.jokeFired & 1)) {
      m.jokeFired |= 1;
      fx.flash(m.displayX + m.facing * 0.9, m.y + 0.35, f.team, m.reduce, 1.8);
    }
    m.faceMul = 1 + 0.8 * bump(t, 0.25, 0.7);
  },
  headTilt(f, m, t) {
    f.groups.mask.rotation.z += 0.175 * smooth(t, 0, 0.2);
    if (t > 0.2 && !(m.jokeFired & 1)) {
      m.jokeFired |= 1;
      kickChain(f, 0, 3);
    }
  },
  stomp(f, m, t) {
    if (t < 0.02 || (t > 0.4 && t < 0.42)) hop(m, 4.5);
  },
  floatTurn(f, m, t) {
    m.extraY = 0.14 * smooth(t, 0, 0.4) * (1 - smooth(t, 1.3, 1.7));
    m.extraYaw = Math.PI * 2 * smooth(t, 0.2, 1.2);
  },
  stemSway(f, m, t) {
    f.groups.stem.rotation.z += 0.55 * Math.sin(t * 6) * bump(t, 0, 1.7);
  },
  tailPushup(f, m, t) {
    for (const ch of f.chains) ch.curl = smooth(t, 0, 0.4) * (1 - smooth(t, 1.5, 1.9));
    m.sqAdd = -0.13 * (bump(t, 0.5, 0.8) + bump(t, 0.95, 1.25));
  },
  flutterHover(f, m, t) {
    f.groups.wings.scale.x *= 1 + 0.55 * Math.sin(t * (m.reduce ? 12 : 30)) * bump(t, 0, 0.7);
    m.extraY = 0.14 * smooth(t, 0, 0.3) * (1 - smooth(t, 1.3, 1.7));
  },
  slowBlink(f, m, t) {
    const s = 1 - 0.92 * bump(t, 0.2, 1.7);
    f.groups.eyeA.scale.y *= s;
    f.groups.eyeB.scale.y *= s;
  },
  flyCatch(f, m, t) {
    const g = f.groups.tongue;
    const b = bump(t, 0.25, 0.85);
    g.visible = b > 0.01;
    g.scale.x = Math.max(0.01, b);
    m.sqAdd = -0.1 * bump(t, 0.85, 1.15);
  },
  wobblyHover(f, m, t) {
    m.extraY = 0.35 * smooth(t, 0, 0.3) * (1 - smooth(t, 1.25, 1.6));
    m.extraTilt = (m.reduce ? 0.06 : 0.12) * Math.sin(t * 9) * bump(t, 0, 1.6);
  },
  drumroll(f, m, t) {
    f.groups.sticks.rotation.z += 0.3 * Math.sin(t * (m.reduce ? 12 : 40)) * bump(t, 0.1, 1.4);
    m.faceMul = 1 + 0.4 * bump(t, 1.2, 1.6);
  },
  armRaise(f, m, t) {
    f.groups.armF.rotation.z += Math.min(2.7, Math.floor(clamp(t, 0, 1.5) / 0.14) * 0.42) * (1 - smooth(t, 1.6, 1.9));
  },
  peck(f, m, t) {
    m.extraTilt = -m.facing * 0.5 * (bump(t, 0.1, 0.38) + bump(t, 0.5, 0.78));
  },
};

const KO = {
  ember(f, m, t) {
    f.groups.flame.scale.setScalar(1 - 0.82 * smooth(t, 0, 0.5));
    for (const ch of f.chains) ch.grav = -5;
  },
  buzzDim(f, m, t) {
    if (t < 0.6) m.faceMul = m.reduce ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(t * 55));
  },
  doorOpen(f, m, t) {
    const open = smooth(t, 0.35, 0.65);
    f.groups.door.rotation.y -= 1.9 * open + 0.25 * Math.sin((t - 0.65) * 12) * Math.exp(-(t - 0.65) * 4) * (t > 0.65 ? 1 : 0);
  },
  puffPat(f, m, t, fx) {
    if (t > 0.3 && !(m.jokeFired & 1)) {
      m.jokeFired |= 1;
      fx.dust("puff", m.displayX - m.facing * 1.2, m.y + 0.35, m.facing, 0);
      f.groupMats.head.color.setRGB(0.72, 0.72, 0.74);
    }
    const g = f.groups.hands;
    const reach = smooth(t, 0.5, 0.8) * (1 - smooth(t, 1.8, 2.1));
    g.position.x -= 0.5 * reach;
    g.position.y += (0.45 + 0.07 * Math.abs(Math.sin(t * (m.reduce ? 6 : 14)))) * reach;
  },
  maskSlide(f, m, t) {
    f.groups.mask.position.y -= 0.24 * smooth(t, 0.1, 0.45);
    m.koDim = 0.04;
  },
  bookFlat() {},
  fold(f, m, t) {
    m.sqAdd = -0.62 * smooth(t, 0, 1.2);
    f.groups.mask.rotation.x -= 1.1 * smooth(t, 0.2, 1.2);
  },
  maskTip(f, m, t) {
    f.groups.mask.rotation.z -= 0.5 * smooth(t, 0, 0.4);
  },
  bellyFlop(f, m, t) {
    if (m.koSettled >= 0 && t - m.koSettled > 0.2 && !(m.jokeFired & 1)) {
      m.jokeFired |= 1;
      kickChain(f, 0, 4);
    }
  },
  dizzySit(f, m, t) {
    m.sqAdd = -0.18 * smooth(t, 0, 0.4);
    m.extraTilt = (m.reduce ? 0.06 : 0.16) * Math.sin(t * 5) * Math.exp(-t * 0.6);
  },
  boxTip(f, m, t) {
    const open = m.koSettled >= 0 && t - m.koSettled > 0.5 ? 1 : 0;
    f.groups.eyeA.scale.y *= 0.1;
    f.groups.eyeB.scale.y *= open ? 1 : 0.1;
    m.koDim = 1;
  },
  backKick(f, m, t) {
    if (t < 0.02) hop(m, 6);
    m.feetKick = m.koSettled >= 0 ? Math.max(0, 1 - (t - m.koSettled) / 1.2) : 0;
  },
  finsUp(f, m, t, fx) {
    if (m.koSettled >= 0 && !(m.jokeFired & 1)) {
      m.jokeFired |= 1;
      fx.dust("puff", m.displayX - m.facing * 0.2, m.y + 0.3, m.facing, 0);
    }
  },
  sideRock(f, m, t) {
    if (m.koSettled >= 0) m.extraTilt = 0.12 * Math.sin((t - m.koSettled) * 6) * Math.exp(-(t - m.koSettled) * 0.9);
  },
  windDown(f, m, t) {
    m.keyMul = t < 0.9 ? 1 - t / 0.9 : 0;
    if (t < 0.9) m.sqAdd = -0.05 * smooth(t, 0, 0.9);
    if (m.koSettled >= 0) m.keyTurn = Math.PI * 2 * smooth(t - m.koSettled, 0.3, 0.9);
  },
  slowTip(f, m, t) {
    m.feetKick = m.koSettled >= 0 ? Math.max(0, 1 - (t - m.koSettled) / 1.5) : 0;
  },
};

// --- the step -----------------------------------------------------------------------------------
const v3 = new THREE.Vector3();
const footM = new THREE.Matrix4();
const footP = new THREE.Vector3();
const footQ = new THREE.Quaternion();
const footS = new THREE.Vector3(1, 1, 1);
const beadM = new THREE.Matrix4();
const beadS = new THREE.Vector3();
const ID_Q = new THREE.Quaternion();

function minWorldY(f) {
  let min = Infinity;
  for (const mesh of f.solidMeshes) {
    if (!mesh.parent.visible) continue;
    const pos = mesh.geometry.attributes.position;
    const e = mesh.matrixWorld.elements;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const wy = e[1] * x + e[5] * y + e[9] * z + e[13];
      if (wy < min) min = wy;
    }
  }
  return min;
}

export function stepFighter(f, m, fx, dt = STEP) {
  const P = m.p;
  m.time += dt;
  m.modeT += dt;
  const input = m.input;

  // play: the same for everyone
  if (m.mode === "play") {
    const target = input.move * PLAY.run;
    const dv = target - m.vx;
    m.vx += clamp(dv, -PLAY.accel * dt, PLAY.accel * dt);
    if (input.move !== 0) m.facing = Math.sign(input.move);
    if (input.jump && m.onGround) {
      m.vy = PLAY.jump * m.jumpScale;
      m.onGround = false;
      m.sq = P.stretch;
      m.sqV = 0;
    }
    if (input.shoot) shoot(f, m, fx);
  } else {
    m.vx *= 0.8;
  }
  input.jump = false;
  input.shoot = false;

  m.vy -= PLAY.gravity * dt;
  m.y += m.vy * dt;
  if (m.y <= m.floorY) {
    if (!m.onGround && m.vy < -2) {
      m.sq = P.land;
      m.sqV = 0;
      m.hold = P.landHold;
      fx.dust(P.dust, m.displayX, m.floorY, m.facing, m.frameVx);
    }
    m.y = m.floorY;
    m.vy = 0;
    m.onGround = true;
  }
  const dxv = m.vx * dt;
  m.x += dxv;
  m.displayX = m.home + (m.treadmill ? 0 : m.x);
  m.frameVx = m.treadmill ? m.vx : 0;
  m.frameAx = m.treadmill ? (m.vx - m.vxPrev) / dt : 0;
  m.vxPrev = m.vx;

  // turn: flip the mirror through zero
  const [fk, fc] = P.flip;
  m.flipV += (fk * (m.facing - m.flip) - fc * m.flipV) * dt;
  m.flip = clamp(m.flip + m.flipV * dt, -1.1, 1.1);

  // squash and stretch
  let sqTarget = 1;
  const speed = Math.min(1, Math.abs(m.vx) / PLAY.run);
  if (m.onGround && speed < 0.1 && m.mode === "play") sqTarget += P.breath[0] * Math.sin(m.time * Math.PI * 2 * P.breath[1]);
  if (!m.onGround) {
    sqTarget = 1 + (P.stretch - 1) * clamp(m.vy / (PLAY.jump * m.jumpScale), 0, 1);
    if (P.apex && Math.abs(m.vy) < 3.5 * m.jumpScale) sqTarget = P.apex;
  }
  m.sqAdd = 0;
  m.extraY = 0;
  m.extraYaw = 0;
  m.extraTilt = 0;
  m.faceMul = 1;
  m.koDim = 0.45;
  m.feetKick = 0;

  // groups back to rest, then their own motion
  for (const key in f.groups) {
    const g = f.groups[key];
    const rest = g.userData.rest;
    g.position.copy(rest.p);
    g.rotation.copy(rest.r);
    g.scale.copy(rest.s);
    const gd = g.userData.def;
    if (gd.sway) {
      const target = m.mode === "ko" ? 0 : gd.sway * speed + 0.25 * gd.sway * clamp(-m.vy / PLAY.jump, -1, 1);
      g.userData.swV = (g.userData.swV ?? 0) + (P.trail[0] * (target - (g.userData.sw ?? 0)) - P.trail[1] * (g.userData.swV ?? 0)) * dt;
      g.userData.sw = (g.userData.sw ?? 0) + g.userData.swV * dt;
      g.rotation.z += g.userData.sw;
    }
    if (gd.flap) g.scale.x *= 1 + gd.flap[0] * Math.sin(m.time * Math.PI * 2 * gd.flap[1] * (speed > 0.2 ? 2.5 : 1));
    if (gd.spin) {
      g.userData.spinA = (g.userData.spinA ?? 0) + gd.spin * dt * m.keyMul;
      g.rotation.x = g.userData.spinA + m.keyTurn;
    }
  }
  for (const ch of f.chains) {
    ch.k = P.trail[0];
    ch.c = P.trail[1];
    ch.grav = (ch.def.grav ?? 0) + P.trailGrav;
    ch.curl = 0;
    ch.limp = false;
  }

  // moments
  if (m.mode === "win") {
    WIN[f.def.win]?.(f, m, m.modeT, fx);
    if (m.modeT > 2.0) m.mode = "play";
  }
  let koTilt = 0;
  if (m.mode === "ko") {
    const t = m.modeT;
    const base = KO_BASE[f.def.ko] ?? "back";
    for (const ch of f.chains) {
      ch.limp = true;
      ch.k = 0;
      ch.grav = 9;
    }
    if (t >= m.koDelay) {
      if (base === "back" || base === "front") {
        const slow = f.def.ko === "slowTip" || P.id === "drift";
        const g = slow ? 9 : 24;
        m.koVel += g * Math.sin(Math.max(m.koAngle, 0.12)) * dt;
        m.koAngle += m.koVel * dt;
        if (m.koAngle >= Math.PI / 2) {
          m.koAngle = Math.PI / 2;
          if (!m.koImpact) {
            m.koImpact = true;
            fx.dust(P.id === "slab" ? "slab" : "snap", m.displayX - m.koDir * 0.9, m.floorY, m.facing, 0);
          }
          m.koVel = -m.koVel * P.bounce;
          if (Math.abs(m.koVel) < 0.8) {
            m.koVel = 0;
            if (m.koSettled < 0) m.koSettled = t;
          }
        }
        koTilt = m.koDir * m.koAngle;
      } else {
        if (m.koSettled < 0 && t > 1.2) m.koSettled = t;
      }
    }
    KO[f.def.ko]?.(f, m, t, fx);
    // face: dim while out, then one blink after it settles (rule 16)
    let face = m.koDim;
    if (m.koSettled >= 0) {
      const s = t - m.koSettled;
      if (s > 0.45 && s < 0.57) face = 0;
      else if (s >= 0.57 && s < 0.72) face = m.reduce ? 0.9 : 1.3;
    }
    m.faceMul = m.koDim === 1 ? m.faceMul : face;
  }
  sqTarget += m.sqAdd;
  if (m.hold > 0) m.hold -= 1;
  else {
    m.sqV += (P.k * (sqTarget - m.sq) - P.c * m.sqV) * dt;
    m.sq += m.sqV * dt;
  }
  m.sq = clamp(m.sq, m.mode === "ko" ? 0.3 : 0.75, 1.25);

  // lean into the run
  const leanTarget = m.mode === "play" ? -m.facing * P.lean * DEG * speed : 0;
  m.leanV += (P.leanK[0] * (leanTarget - m.lean) - P.leanK[1] * m.leanV) * dt;
  m.lean += m.leanV * dt;

  // hit lean
  let hitA = 0;
  if (m.hitT >= 0) {
    m.hitT += 1;
    const n = P.hitTicks;
    const u = m.hitT / n;
    let env;
    if (P.wobble && !m.reduce) env = Math.cos(Math.PI * 2 * P.wobble * u * 0.5) * (1 - u);
    else env = u < 0.2 ? u / 0.2 : (1 - (u - 0.2) / 0.8) ** 2;
    hitA = m.hitDir * P.hit * DEG * env;
    if (m.hitT >= n) m.hitT = -1;
  }

  // shot recoil
  if (m.recoilT >= 0) {
    let t = m.recoilT;
    let r = null;
    for (const [value, ticks] of P.recoil) {
      if (t < ticks) {
        r = value;
        break;
      }
      t -= ticks;
    }
    if (r === null) {
      m.recoilT = -1;
    } else {
      m.rc = r;
      m.slide = P.slide;
      m.recoilT += 1;
    }
  }
  if (m.recoilT < 0) {
    m.rc += (1 - m.rc) * 0.35;
    m.slide *= 0.85;
  }

  // steps (feet move back at the ground speed while planted)
  const running = m.onGround && Math.abs(m.vx) > 0.5 && m.mode === "play";
  m.stepAmp += ((running ? 1 : 0) - m.stepAmp) * 0.3;
  if (running) m.step += (Math.abs(m.vx) * dt) / STRIDE;
  const bob = P.stepBob * H * m.stepAmp * Math.abs(Math.sin(m.step)) + P.floatBob * m.stepAmp * (0.5 + 0.5 * Math.sin(m.time * 7.5));

  // timers and flashes
  m.reveal = Math.max(0, m.reveal - dt);
  m.faceFlash = Math.max(0, m.faceFlash - dt);
  m.white = Math.max(0, m.white - dt);
  m.tint = Math.max(0, m.tint - dt);
  if (m.faceFlash > 0) m.faceMul = Math.max(m.faceMul, m.reduce ? 1.3 : 1.8);
  for (const mat of f.faceMats) mat.color.setScalar(m.faceMul);
  for (const mat of f.toonMats) {
    if (m.white > 0) mat.emissive.setScalar(0.9);
    else if (m.tint > 0) mat.emissive.copy(shared.teamColors[f.team]).multiplyScalar(0.35);
    else mat.emissive.setScalar(0);
  }

  // compose
  const rc = m.rc;
  f.root.position.set(m.displayX, m.y + m.extraY, 0);
  f.tilt.rotation.z = m.lean + hitA + koTilt + m.extraTilt;
  // Large-view knockout: fall about an axis turned off the screen plane (head goes away from the camera).
  const depth = m.mode === "ko" && m.koDepth ? -Math.sign(m.koDir) * m.koDepth : 0;
  f.tilt.rotation.order = "YZX";
  f.tilt.rotation.y = depth;
  f.mirror.rotation.y = -depth;
  f.tilt.position.x = -m.facing * ((1 - Math.min(rc, 1)) * 0.9 + m.slide);
  f.mirror.scale.x = Math.abs(m.flip) < 0.04 ? 0.04 * Math.sign(m.flip || 1) : m.flip;
  f.yaw.rotation.y = YAW + m.extraYaw;
  const sy = m.sq * rc;
  const sxz = 1 / Math.sqrt(Math.max(0.3, sy));
  f.squash.scale.set(sxz, sy, sxz);
  f.squash.position.y = bob;
  if (f.groups.hands) f.groups.hands.position.x -= (1 - Math.min(rc, 1)) * 1.6;

  // feet
  if (f.feet) {
    const sep = f.def.feet.sep * 0.5;
    for (let i = 0; i < 2; i += 1) {
      const ph = m.step + i * Math.PI;
      let fx0 = (i ? 1 : -1) * sep + m.stepAmp * STRIDE * Math.cos(ph);
      let fy = m.stepAmp * 0.13 * Math.max(0, -Math.sin(ph));
      if (!m.onGround && m.mode === "play") fy += 0.06;
      if (m.feetKick > 0) {
        fy += m.feetKick * (0.12 + 0.1 * Math.sin(m.time * (m.reduce ? 8 : 22) + i * Math.PI));
        fx0 -= m.feetKick * 0.1;
      }
      footP.set(fx0, fy, (i ? -1 : 1) * 0.06);
      footM.compose(footP, footQ.identity(), footS);
      f.feet.setMatrixAt(i, footM);
    }
    f.feet.instanceMatrix.needsUpdate = true;
  }

  // chain rest markers (curl), then the world matrices
  for (const ch of f.chains) {
    for (const s of ch.strands) {
      for (let i = 0; i < s.n; i += 1) s.markers[i].position.lerpVectors(s.restA[i], s.restB[i], ch.curl);
    }
  }
  f.root.updateMatrixWorld(true);

  // never in the floor (knockout, big leans, wins)
  if (m.mode !== "play" || Math.abs(f.tilt.rotation.z) > 0.05) {
    const low = minWorldY(f);
    if (low < m.floorY) {
      f.root.position.y += m.floorY - low;
      f.root.updateMatrixWorld(true);
    }
  }

  stepChains(f, m, dt);
}

function stepChains(f, m, dt) {
  const floor = m.floorY;
  for (const ch of f.chains) {
    const k = ch.k;
    const damp = 1 - Math.min(0.9, ch.c * dt);
    const gy = -ch.grav;
    // frame terms for the treadmill: the anchor stands still while the fighter "runs"
    const ax = -m.frameAx - ch.c * m.frameVx;
    let idx = 0;
    for (const s of ch.strands) {
      const ae = s.anchor.matrixWorld.elements;
      if (!s.ready) {
        for (let i = 0; i < s.n; i += 1) {
          const me = s.markers[i].matrixWorld.elements;
          s.pos[i * 3] = s.prev[i * 3] = me[12];
          s.pos[i * 3 + 1] = s.prev[i * 3 + 1] = me[13];
          s.pos[i * 3 + 2] = s.prev[i * 3 + 2] = me[14];
        }
        s.ready = true;
      }
      let px = ae[12], py = ae[13], pz = ae[14];
      for (let i = 0; i < s.n; i += 1) {
        const o = i * 3;
        const me = s.markers[i].matrixWorld.elements;
        const x = s.pos[o], y = s.pos[o + 1], z = s.pos[o + 2];
        const vx = (x - s.prev[o]) * damp, vy = (y - s.prev[o + 1]) * damp, vz = (z - s.prev[o + 2]) * damp;
        const axb = k * (me[12] - x) + ax;
        const ayb = k * (me[13] - y) + gy;
        const azb = k * (me[14] - z);
        let nx = x + vx + axb * dt * dt;
        let ny = y + vy + ayb * dt * dt;
        let nz = z + vz + azb * dt * dt;
        // keep the segment length to the previous bead (anchor for the first)
        const segLen = s.seg[i];
        v3.set(nx - px, ny - py, nz - pz);
        const len = v3.length() || 1e-6;
        nx = px + (v3.x / len) * segLen;
        ny = py + (v3.y / len) * segLen;
        nz = pz + (v3.z / len) * segLen;
        const r = ch.radii[i];
        if (ny < floor + r) ny = floor + r;
        s.prev[o] = x;
        s.prev[o + 1] = y;
        s.prev[o + 2] = z;
        s.pos[o] = nx;
        s.pos[o + 1] = ny;
        s.pos[o + 2] = nz;
        px = nx;
        py = ny;
        pz = nz;
        let rr = r;
        if (ch.def.flicker && !m.reduce) rr *= 0.85 + 0.3 * Math.abs(Math.sin(m.time * 23 + i * 1.7));
        if (ch.light && f.def.ko === "ember" && m.mode === "ko") rr *= 0.7;
        footP.set(nx, ny, nz);
        beadS.set(rr, rr, rr);
        beadM.compose(footP, ID_Q, beadS);
        ch.mesh.setMatrixAt(idx, beadM);
        idx += 1;
      }
    }
    ch.mesh.instanceMatrix.needsUpdate = true;
  }
}
