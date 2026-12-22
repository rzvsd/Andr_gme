import * as THREE from "three";
import { YAW } from "./buildLantern.js";
import { RULES } from "./rules.js";
import { EV, createRigState } from "./rigState.js";

// Lantern motion (DDC 3.1, 4.1 to 4.4): four personalities, eight moments, three face states, the jokes
// (win, knockout, idle quirk) and the light timing. Only the drawing: no speed, gravity or jump lives here.
//
//   const motion = createMotion(def, { reduce, menu, seed });
//   motion.step(state, dt);      // once per 60 Hz tick; `state` is a rigStateOf() object and is only read
//   motion.apply(rig, alpha);    // once per drawn frame; blends the last two ticks (alpha 0..1)
//   motion.trim(on);             // menu only: the 0.6 s "trim the wick" moment of the glow-up switch (DDC 7.9)
//
// `step` needs no rig: it poses a small skeleton made from the def (the same tree as buildLantern) and keeps
// the result of two ticks in number arrays. It makes no objects or arrays and returns the same readout object each
// call. `apply` writes the blended pose and the lights to a rig. Lights step with the tick, they are not blended.
// Before the first step `apply` draws the rest pose at 0, 0. A step of 0 seconds changes nothing.
// Tick counts (recoil, flares, white frames) count steps, so a replay steps once per recorded frame.

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const PX = 1 / RULES.unitPx; // one px at match size, in units
const FULL_RUN = 7; // u/s, the speed where the run pose is at its full size
const FULL_LAND = 12.5; // u/s, the landing speed of the full squash
const STRIDE = 0.24; // foot travel in u per radian of step phase (no slide)
const FIT = 4 * PX; // every fighting pose stays inside the hit box plus this (CD r3)
const SQUASH_MIN = 0.75;
const SQUASH_MAX = 1.25;
const LEAN_MAX = 12 * DEG;
const FLARE_TICKS = 6; // fade, and the ramp with reduceFlashing
// A flare that has started stays up this long, so a fast weapon never blinks it more than 3 times a second
// (0.8 Hz with reduceFlashing). The base gun's own reveal (18 ticks) is longer than the first number.
const FLARE_HOLD = 17;
const FLARE_HOLD_REDUCED = 75;
const WHITE_TICKS = 2;
const WHITE_GAP = 20; // ticks between two white hit flashes
const WHITE_LEVEL = 3; // body emissive in a white frame: every pale shell clips to white
const TINT = 0.3;
const TINT_TICKS = 8;
const TINT_GAP = 75; // ticks between two tint starts: 0.8 Hz, also when hits come faster
const SQUINT_TICKS = 8;
const LAND_TICKS = 10; // how long the readout says "land"
const KO_DIM = 0.7; // the face light of a fighter that is out
const BLINK_DELAY = 0.25; // seconds from a settled knockout to its one blink
const WIN_SECONDS = 1.6; // in the match; the menu and the Result screen play the full win
const WIN_SECONDS_FULL = 2.4;
const CALM_HZ = 0.8; // the one light rhythm with reduceFlashing
const CALM_STEP = 0.05; // with reduceFlashing the light factor of a joke moves this much per tick at most
const BREATH_STEP = 0.1; // the breathing fades out and in over 10 ticks around a quirk or a move
// The trim moment (DDC 7.9): a bow with the eyes narrowed while the light goes low, the look swaps at the low point, then
// the light comes back. No white frame, the light never goes over its rest level, and no shape morphs. The dip stays
// under half the light range, so it is never a flash (DDC 4.4); with reduceFlashing it is smaller still.
const TRIM_SECONDS = 0.6;
const TRIM_SWAP = 0.25;
const TRIM_DIM = 0.45;
const TRIM_DIM_REDUCED = 0.3;
const TRIM_LOW = 0.22; // the dip is full from here to 0.3 s
const trimDip = (t) => smooth(t, 0, TRIM_LOW) * (1 - smooth(t, 0.3, 0.55));
const JUMP = 0.5; // u in one tick: more than any speed, so the fighter was put in a new place
const SMOKE = new THREE.Color(1, 1, 1); // knockout smoke; the chain material dims it to a pale grey

// DDC 4.1. Springs are [k, c]. `lag` is how far the trailing tip hangs behind at full run, in px. `kick` is the
// spring speed after a landing (Boing rings 0.80, 1.12, 0.95). `rock` is the side to side tilt of a step in degrees
// (a stomp; the mean run lean stays `lean`). `recoil` is [scale, ticks] in order.
export const PERSONALITIES = Object.freeze({
  snap: Object.freeze({
    squash: [400, 28], land: 0.9, landHold: 0, kick: 0, stretch: 1.1, apex: 1, lean: 12, leanSpring: [900, 60], flip: [900, 60],
    floatBob: 0, stepBob: 0.012, rock: 0, recoil: [[0.88, 3]], slide: 0, recoilDust: 0, trail: [160, 16], lag: 3, droop: 0,
    hit: 20, hitTicks: 8, wobble: false, breath: [0.01, 1.1], dust: 3, dustKind: "sideways",
  }),
  drift: Object.freeze({
    squash: [120, 11], land: 0.92, landHold: 0, kick: 0, stretch: 1.2, apex: 1.12, lean: 6, leanSpring: [160, 18], flip: [150, 15],
    floatBob: 2 * PX, stepBob: 0, rock: 0, recoil: [[0.92, 4]], slide: 3 * PX, recoilDust: 0, trail: [26, 3.2], lag: 10, droop: 0,
    hit: 30, hitTicks: 16, wobble: false, breath: [0.02, 0.6], dust: 2, dustKind: "up",
  }),
  slab: Object.freeze({
    squash: [260, 29], land: 0.78, landHold: 2, kick: 0, stretch: 1.04, apex: 1, lean: 0, leanSpring: [300, 34], flip: [260, 30],
    floatBob: 0, stepBob: 0.045, rock: 3, recoil: [[0.97, 4]], slide: 0, recoilDust: 7, trail: [90, 14], lag: 2, droop: 7,
    hit: 8, hitTicks: 10, wobble: false, breath: [0.025, 0.5], dust: 7, dustKind: "ring",
  }),
  boing: Object.freeze({
    squash: [220, 9], land: 0.8, landHold: 0, kick: 3, stretch: 1.2, apex: 1, lean: 8, leanSpring: [300, 14], flip: [320, 12],
    floatBob: 0, stepBob: 0.06, rock: 0, recoil: [[0.85, 3], [1.08, 4]], slide: 0, recoilDust: 0, trail: [55, 2.4], lag: 7, droop: 0,
    hit: 25, hitTicks: 16, wobble: true, breath: [0.015, 0.9], dust: 4, dustKind: "pop",
  }),
});

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (t, a, b) => {
  const u = clamp((t - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
const bump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

// the answer to a knock: out at once, back past the middle, still after 0.35 s
const wobble = (t) => (t <= 0 || t >= 0.35 ? 0 : Math.sin((t / 0.35) * TAU * 1.5) * (1 - t / 0.35));

// tapGlass: where the hands group stands when the front hand, TAP_SIZE times as big, touches Bonkle's glass low on
// the near side (under the ring), and the way it draws back: to the side, so the player sees the gap.
const TAP_SIZE = 1.6;
const TAP = [0.162 - 0.06 * TAP_SIZE, 0.422 - 0.05 * TAP_SIZE, 0.652 - 0.32 * TAP_SIZE];
const TAP_BACK = [0.28, 0, 0.29];

// 0.6 to 1.0 at 0.8 Hz, the reduceFlashing form of every flicker (DDC 4.4)
const calmLevel = (t) => 0.8 + 0.2 * Math.cos(TAU * CALM_HZ * t);

// Landing squash; force 0..1 scales it with the landing speed.
function land(s, force) {
  s.sq = 1 - (1 - s.p.land) * force;
  s.sqV = s.p.kick * force;
  s.hold = s.p.landHold;
  s.landT = LAND_TICKS;
}

// --- jokes (DDC 4.2, 6.1 to 6.5) ------------------------------------------------------------------
// One entry per id in the defs. `shape` is what the player reads; at most 2 creatures share one per table, and
// a creature never shares one with its kin or its body class (jokeShapeProblems). `run(s, t, T)` poses the
// skeleton groups (s.g, already at rest) and the joke channels of `s` (clearJoke lists them); t is in seconds,
// T the length of a win. `settle` (knockout): when the body is still; the face blinks once BLINK_DELAY later.

export const JOKES = Object.freeze({
  win: {
    // the flame stretches tall and does one slow curl
    stretchCurl: {
      shape: "stretches",
      run(s, t, T) {
        const b = bump(t, 0, T);
        s.glow = true;
        s.sit = 1 + 0.05 * b;
        s.g.flame.scale.y *= 1 + 0.6 * b;
        s.g.flame.rotation.z += 0.5 * Math.sin((t / T) * TAU) * b;
      },
    },
    // on and off at 2 Hz for 1.6 s, with a small bounce per beat
    lightShow: {
      shape: "light show",
      run(s, t) {
        s.glow = true;
        // with reduceFlashing: up to 1 x, one slow dip in the last 1 / CALM_HZ seconds, then 1 x until the flare fades
        if (s.reduce) s.mul = calmLevel(clamp(t - 1.6 + 1 / CALM_HZ, 0, 1 / CALM_HZ)) / RULES.faceFlareReduced;
        if (t >= 1.6) return;
        if (t < 1.5) s.lift = 0.1 * Math.abs(Math.sin(t * TAU)); // three whole bounces: the last one lands
        if (s.reduce) s.sinceRise = 0; // the way out of the dip counts as a rise, so the flare holds on after it
        else if (Math.floor(t * 4 + 1e-6) % 2) s.mul = 0.2;
      },
    },
    // lifts itself, sets itself down with a thud, and the window glows once
    thud: {
      shape: "thud",
      run(s, t) {
        s.lift = 0.3 * smooth(t, 0, 0.3) * (1 - smooth(t, 0.42, 0.52));
        if (t >= 0.52 && !s.fired) {
          s.fired = true;
          land(s, 1);
          s.out.dust = s.p.dust;
        }
        s.glow = t >= 0.52 && t < 1.2;
      },
    },
    // the two floating hands swing apart and clap; the embers jump out of the clap
    highFive: {
      shape: "high five",
      run(s, t) {
        const up = smooth(t, 0, 0.25) * (1 - smooth(t, 1.2, 1.5));
        const g = s.g.hands;
        g.position.x += 0.1 * up;
        g.position.y += 0.55 * up;
        g.position.z += 0.5 * up; // in front of the big head
        // seen from the camera the hands close when the pair turns edge on
        g.rotation.y = (-YAW - 0.19) * up + 1.5 * bump(t, 0.1, 0.6);
        s.glow = t >= 0.58;
        const spark = bump(t, 0.56, 1.1);
        s.g.sparks.scale.multiplyScalar(1 + 0.6 * spark);
        if (spark > 0) s.g.sparks.position.set(0.6, 0.37, 0.6);
      },
    },
    // the moss takes a breath, puffs up to twice its size over the jar and settles with a shiver
    crownPuff: {
      shape: "stretches",
      run(s, t, T) {
        const dip = bump(t, 0, 0.35);
        const puff = smooth(t, 0.25, 0.5) * (1 - smooth(t, T - 0.5, T - 0.1));
        const g = s.g.crown;
        s.glow = t >= 0.25;
        s.sit = 1 - 0.1 * dip + 0.04 * puff;
        g.scale.x *= 1 + 0.06 * dip + 0.16 * puff;
        g.scale.z *= 1 + 0.16 * puff;
        g.scale.y *= 1 - 0.14 * dip + 0.42 * puff;
        g.rotation.z = 0.07 * Math.sin(t * TAU * 2) * puff;
      },
    },
    // three steps to the left, three to the right, with the tail light waving over the head
    wiggleDance: {
      shape: "light show",
      run(s, t, T) {
        const on = smooth(t, 0, 0.2) * (1 - smooth(t, T - 0.25, T));
        const beat = Math.sin(t * TAU * 1.25);
        s.glow = true;
        if (!s.reduce) s.mul = 1 - 0.3 * on * (0.5 - 0.5 * Math.cos(t * TAU * 1.25)); // with the beat, never dark
        s.lift = 0.07 * on * Math.abs(Math.cos(t * TAU * 1.25));
        s.tilt = 0.12 * on * beat;
        s.yaw = 0.35 * on * beat;
        s.g.tail.rotation.z = -0.3 * on * beat;
        s.g.head.rotation.z = 0.16 * on * beat;
      },
    },
    // holds its breath, then pops a ring of spores out of the puff hole; the ring hangs and comes home
    sporeRing: {
      shape: "pops",
      run(s, t, T) {
        const full = smooth(t, 0, 0.4) * (1 - smooth(t, 0.42, 0.48));
        const g = s.g.sacs;
        s.glow = t >= 0.42;
        s.spores = true;
        s.smoke = 0.8 * smooth(t, 0.42, 0.75) * (1 - smooth(t, T - 0.45, T - 0.05));
        s.sit = 1 + 0.12 * full - 0.16 * bump(t, 0.42, 0.75) + 0.05 * bump(t, 0.75, 0.95);
        g.scale.multiplyScalar(1 + 0.16 * full - 0.12 * bump(t, 0.42, 0.8));
      },
    },
    // sets itself down with a thud and throws a fan of pale colours on the floor; the fan opens and closes slowly
    colourFan: {
      shape: "thud",
      run(s, t, T) {
        s.lift = 0.24 * smooth(t, 0, 0.28) * (1 - smooth(t, 0.38, 0.48));
        if (t >= 0.48 && !s.fired) {
          s.fired = true;
          land(s, 1);
          s.out.dust = s.p.dust;
        }
        s.glow = t >= 0.48;
        const open = smooth(t, 0.55, 0.95) * (1 - smooth(t, T - 0.4, T - 0.05));
        const g = s.g.fan; // folded at a twelfth of its size inside the block
        g.position.z += 0.5 * Math.min(1, open * 8);
        g.scale.set(1 + 11 * open, 1 + 9 * Math.min(1, open * 3), 1);
      },
    },
  },
  ko: {
    // the flame shrinks to an ember, the taper lies down in its holder, one smoke wisp
    emberFall: {
      shape: "falls over",
      settle: 0.85,
      run(s, t) {
        const rest = 98 * DEG; // past flat: the tip and the holder edge both touch the floor
        s.tilt = s.facing * (rest * Math.min(1, t / 0.6) ** 2.4 - 0.16 * bump(t, 0.6, 0.85));
        s.g.flame.scale.multiplyScalar(1 - 0.65 * smooth(t, 0, 0.5));
        s.g.hands.position.x -= 0.3 * smooth(t, 0.4, 0.7); // they come down on the body
        s.smoke = smooth(t, 0.6, 1.6);
      },
    },
    // spins on its base like a top, then sits down dizzy
    dizzySpin: {
      shape: "spins and sits dizzy",
      settle: 1.05,
      run(s, t) {
        // at most 2 turns in a second: the glowing face goes round with the body
        s.yaw = -TAU * (s.reduce ? 1 : 2) * smooth(t, 0, 1.05);
        s.sit = 1 - 0.16 * smooth(t, 0.8, 1.05);
        s.tilt = 0.14 * Math.sin(t * 6) * smooth(t, 0, 0.2) * (1 - 0.75 * smooth(t, 0.9, 1.6));
        s.g.hands.position.y -= 0.25 * smooth(t, 0.8, 1.05);
      },
    },
    // drops flat, pulls the door shut from the inside and hides
    hideInside: {
      shape: "hides inside itself",
      settle: 0.65,
      run(s, t) {
        s.sit = 1 - 0.2 * smooth(t, 0, 0.12);
        s.g.door.rotation.y = -1.6 * smooth(t, 0.08, 0.3) * (1 - smooth(t, 0.42, 0.56));
        s.tilt = s.facing * 0.05 * bump(t, 0.56, 0.65);
        s.fold = smooth(t, 0.1, 0.45);
        if (t > 0.56) s.shape = "squint";
        const g = s.g.hands; // the hands go in first
        g.scale.multiplyScalar(1 - 0.95 * smooth(t, 0.25, 0.42));
        g.position.x -= 0.5 * smooth(t, 0.1, 0.42);
      },
    },
    // puffs out in a pale smoke ring, then sits and sulks; the head goes gold-grey, never black
    smokeSulk: {
      shape: "puffs out and sulks",
      settle: 0.7,
      run(s, t) {
        s.smoke = smooth(t, 0.05, 1.4);
        s.ring = true;
        s.grey = smooth(t, 0, 0.3);
        s.g.sparks.scale.multiplyScalar(1 - 0.98 * smooth(t, 0, 0.15));
        s.sit = 1 + 0.06 * bump(t, 0, 0.2) - 0.16 * smooth(t, 0.2, 0.6);
        s.g.head.rotation.z = -0.3 * smooth(t, 0.35, 0.7);
        s.g.hands.position.y -= 0.35 * smooth(t, 0.35, 0.7);
        if (t > 0.5) s.shape = "squint";
      },
    },
    // the moss goes limp and hangs down over the jar like a wet hat
    mossDroop: {
      shape: "droops",
      settle: 0.8,
      run(s, t) {
        const g = s.g.crown;
        const down = smooth(t, 0.05, 0.6);
        g.position.y -= 0.46 * down - 0.05 * bump(t, 0.6, 0.8);
        g.position.x += 0.03 * Math.sin(t * 22) * bump(t, 0, 0.6) * (s.reduce ? 0.3 : 1);
        g.scale.x *= 1 + 0.1 * down;
        g.scale.y *= 1 - 0.2 * down;
        g.rotation.z = -0.1 * down;
        s.sit = 1 - 0.08 * down;
        s.fold = down;
        s.g.hands.position.y -= 0.75 * smooth(t, 0.3, 0.75);
        s.g.hands.position.x -= 0.1 * smooth(t, 0.3, 0.75);
      },
    },
    // tucks its head in and rolls its tail over the top: a ball that rocks and lies still
    curlUp: {
      shape: "curls into a ball",
      settle: 0.9,
      run(s, t) {
        const curl = smooth(t, 0.05, 0.45);
        s.g.head.rotation.z = -1.3 * curl;
        s.g.head.position.x -= 0.16 * curl;
        s.g.head.position.y -= 0.16 * curl;
        s.g.tail.rotation.z = -0.95 * curl;
        s.g.tail.position.x += 0.1 * curl;
        s.g.tail.position.y -= 0.1 * curl;
        s.sit = 1 - 0.1 * curl;
        s.tilt = s.facing * 0.22 * Math.sin((t - 0.45) * 13) * bump(t, 0.45, 0.9) * (s.reduce ? 0.3 : 1);
        s.g.hands.scale.multiplyScalar(1 - 0.98 * smooth(t, 0.1, 0.4)); // they go into the ball
        s.g.hands.position.x -= 0.5 * smooth(t, 0.1, 0.4);
        s.fold = 0.4 * curl;
        if (t > 0.45) s.shape = "squint";
      },
    },
    // the air goes out: it rattles, sinks and lies as flat as a ball with a hole
    flatOut: {
      shape: "folds flat",
      settle: 1,
      run(s, t) {
        const out = smooth(t, 0.1, 0.95);
        const g = s.g.body;
        g.scale.y *= 1 - 0.62 * out;
        g.scale.x *= 1 + 0.12 * out;
        s.tilt = 0.09 * Math.sin(t * 24) * bump(t, 0.05, 0.95) * (s.reduce ? 0.3 : 1);
        s.g.hands.position.y -= 0.85 * smooth(t, 0.3, 0.9);
        s.fold = out;
      },
    },
    // the shard pops off its back, turns over once and sticks in the floor behind it; the block sits down
    shardPop: {
      shape: "pops",
      settle: 0.8,
      run(s, t) {
        const g = s.g.shard;
        const u = clamp(t / 0.62, 0, 1);
        g.position.x -= 0.42 * u;
        g.position.y += 1.9 * u * (1 - u) - 0.42 * u * u;
        g.position.z -= 0.7 * bump(t, 0, 0.62); // it turns behind the block, never through it
        g.rotation.z = TAU * u + 0.35 * u + 0.12 * Math.sin((t - 0.62) * 40) * bump(t, 0.62, 0.8) * (s.reduce ? 0.3 : 1);
        s.sit = 1 + 0.05 * bump(t, 0, 0.25) - 0.16 * smooth(t, 0.2, 0.45);
        s.tilt = s.facing * -0.07 * smooth(t, 0.1, 0.45);
        s.g.hands.position.y -= 0.45 * smooth(t, 0.25, 0.6);
        s.fold = u;
      },
    },
  },
  // menu and book only; `seconds` is 1.5 or less
  quirk: {
    flameSneeze: {
      seconds: 1.1,
      run(s, t) {
        const dip = smooth(t, 0, 0.45) * (1 - smooth(t, 0.45, 0.52));
        const puff = bump(t, 0.47, 0.95);
        s.g.flame.scale.y *= 1 - 0.5 * dip + 0.35 * puff;
        s.g.flame.scale.x *= 1 + 0.2 * dip;
        s.tilt = s.facing * (0.06 * dip - 0.1 * puff);
        s.sit = 1 + 0.03 * dip - 0.05 * puff;
      },
    },
    // the front hand swings in front of the glass and knocks twice; the ball wobbles away from each knock
    // (the back hand rides along, hidden by the ball)
    tapGlass: {
      seconds: 1.45,
      run(s, t) {
        const reach = smooth(t, 0, 0.25) * (1 - smooth(t, 1.1, 1.45));
        const off = 1 - bump(t, 0.28, 0.48) ** 2 - bump(t, 0.66, 0.86) ** 2;
        const g = s.g.hands;
        g.position.x += (TAP[0] + TAP_BACK[0] * off - g.position.x) * reach;
        g.position.y += (TAP[1] + TAP_BACK[1] * off - g.position.y) * reach;
        g.position.z += (TAP[2] + TAP_BACK[2] * off - g.position.z) * reach;
        g.scale.setScalar(1 + (TAP_SIZE - 1) * reach);
        const ring = wobble(t - 0.38) + wobble(t - 0.76);
        s.tilt = s.facing * 0.13 * ring;
        s.sit = 1 - 0.05 * ring;
      },
    },
    doorYawn: {
      seconds: 1.45,
      run(s, t) {
        const open = smooth(t, 0, 0.7) * (1 - smooth(t, 1.05, 1.35));
        s.g.door.rotation.y = -1.6 * open;
        s.sit = 1 + 0.05 * open - 0.04 * bump(t, 1.3, 1.45);
      },
    },
    doubleHop: {
      seconds: 0.7,
      run(s, t) {
        const hop = bump(t, 0.05, 0.32) + bump(t, 0.38, 0.65);
        s.lift = 0.13 * hop;
        s.sit = 1 + 0.06 * hop - 0.07 * (bump(t, 0.3, 0.4) + bump(t, 0.62, 0.7));
      },
    },
    // the moss slides forward like a hat that is too big; one shake puts it back
    crownSlip: {
      seconds: 1.4,
      run(s, t) {
        const slip = smooth(t, 0, 0.7) * (1 - smooth(t, 0.85, 1));
        const g = s.g.crown;
        g.position.x += 0.1 * slip;
        g.position.y -= 0.12 * slip;
        g.rotation.z = -0.24 * slip;
        s.sit = 1 + 0.06 * bump(t, 0.85, 1.1);
        s.tilt = s.facing * 0.06 * wobble(t - 0.95);
      },
    },
    // its own tail light taps it on the head; it hops and looks round
    tailBoop: {
      seconds: 1.45,
      run(s, t) {
        const reach = smooth(t, 0, 0.4) * (1 - smooth(t, 0.46, 0.7));
        s.g.tail.rotation.z = -0.42 * reach;
        s.g.tail.position.x += 0.06 * reach;
        s.lift = 0.14 * bump(t, 0.44, 0.7);
        s.sit = 1 - 0.06 * bump(t, 0.4, 0.5) + 0.05 * bump(t, 0.44, 0.7);
        s.yaw = -0.9 * smooth(t, 0.62, 0.8) * (1 - smooth(t, 1.1, 1.4));
        s.g.head.rotation.z = 0.16 * smooth(t, 0.62, 0.8) * (1 - smooth(t, 1.1, 1.4));
      },
    },
    // swells up, holds its breath, holds it, and lets go
    holdBreath: {
      seconds: 1.45,
      run(s, t) {
        const full = smooth(t, 0, 0.45) * (1 - smooth(t, 1, 1.12));
        const strain = Math.sin(t * 34) * bump(t, 0.5, 1.05) * (s.reduce ? 0.3 : 1);
        s.sit = 1 + 0.07 * full - 0.08 * bump(t, 1.04, 1.4);
        s.g.sacs.scale.multiplyScalar(1 + 0.14 * full);
        s.g.sacs.position.x += 0.012 * strain;
        s.tilt = s.facing * (0.04 * full - 0.07 * bump(t, 1.04, 1.4));
      },
    },
    // turns one side to you, then the other, and leans back to be looked at
    bestSide: {
      seconds: 1.5,
      run(s, t) {
        s.yaw = -0.55 * bump(t, 0, 0.55) + 0.5 * smooth(t, 0.5, 0.8) * (1 - smooth(t, 1.2, 1.5));
        s.tilt = s.facing * 0.07 * smooth(t, 0.6, 0.85) * (1 - smooth(t, 1.2, 1.5));
        s.sit = 1 + 0.03 * bump(t, 0.6, 1.4);
      },
    },
  },
});

// Breaks of the shape rules of DDC 4.2 over a roster, as short texts. Empty = all good.
export function jokeShapeProblems(defs) {
  const problems = [];
  for (const kind of ["win", "ko"]) {
    const users = new Map();
    for (const def of defs) {
      const shape = JOKES[kind][def[kind]]?.shape;
      if (!shape) {
        problems.push(`${def.id}: unknown ${kind} "${def[kind]}"`);
        continue;
      }
      const same = users.get(shape) ?? [];
      for (const other of same) {
        if (other.kin === def.kin) problems.push(`${kind} "${shape}": ${other.id} and ${def.id} are both ${def.kin}`);
        if (other.bodyClass === def.bodyClass) problems.push(`${kind} "${shape}": ${other.id} and ${def.id} are both class ${def.bodyClass}`);
      }
      same.push(def);
      users.set(shape, same);
      if (same.length === 3) problems.push(`${kind} "${shape}": more than 2 creatures`);
    }
  }
  return problems;
}

// --- part extents -----------------------------------------------------------------------------------
// The skeleton has no geometry, so the lowest (or widest) point of a pose comes from the part sizes. Exact for
// the round prims; a box corner of rbox is taken as sharp (a little too large, never too small).

const tmpE = new THREE.Euler();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const tmpC = new THREE.Color();
const tmpInv = new THREE.Matrix4();
const ID = new THREE.Quaternion();
const QUARTER = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));

function makePart(part, pivot) {
  const r = part.r ?? [0, 0, 0];
  const sc = part.sc ?? [1, 1, 1];
  const p = part.p ?? [0, 0, 0];
  const m = new THREE.Matrix4().compose(
    tmpP.set(p[0] - pivot[0], p[1] - pivot[1], p[2] - pivot[2]),
    tmpQ.setFromEuler(tmpE.set(r[0], r[1], r[2])),
    tmpS.set(sc[0], sc[1], sc[2])
  );
  return { prim: part.prim, d: part.d ?? [], pts: part.pts, depth: part.depth ?? 0.04, l: m.elements, zone: RULES.zoneRoles.includes(part.role) };
}

const EDGE = new Float64Array(1); // the running result; a returned number would be a new heap object per part

// Lowers EDGE to the smallest value of sign * coordinate over the part, for axis 0 (x) or 1 (y) of the matrix
// elements `e`.
function extent(part, e, axis, sign) {
  const d = part.d;
  const l = part.l;
  const wa = sign * e[axis];
  const wb = sign * e[axis + 4];
  const wc = sign * e[axis + 8];
  const a = wa * l[0] + wb * l[1] + wc * l[2];
  const b = wa * l[4] + wb * l[5] + wc * l[6];
  const c = wa * l[8] + wb * l[9] + wc * l[10];
  const o = wa * l[12] + wb * l[13] + wc * l[14] + sign * e[axis + 12];
  const all = Math.sqrt(a * a + b * b + c * c);
  let v = 0;
  switch (part.prim) {
    case "sphere":
      v = -d[0] * all;
      break;
    case "box":
    case "rbox":
      v = -(Math.abs(a) * d[0] + Math.abs(b) * d[1] + Math.abs(c) * d[2]) / 2;
      break;
    case "capsule":
      v = (-Math.abs(b) * d[1]) / 2 - d[0] * all;
      break;
    case "torus":
      v = -d[0] * Math.sqrt(a * a + b * b) - d[1] * all;
      break;
    case "cyl": {
      const flat = Math.sqrt(a * a + c * c);
      v = Math.min((b * d[2]) / 2 - d[0] * flat, (-b * d[2]) / 2 - d[1] * flat);
      break;
    }
    case "cone":
      v = Math.min((b * d[1]) / 2, (-b * d[1]) / 2 - d[0] * Math.sqrt(a * a + c * c));
      break;
    default: // shape: an outline in x, y with a depth in z
      v = Infinity;
      for (let i = 0; i < part.pts.length; i += 1) v = Math.min(v, a * part.pts[i][0] + b * part.pts[i][1]);
      v += Math.min(0, c * part.depth);
  }
  if (o + v < EDGE[0]) EDGE[0] = o + v;
}

// --- skeleton ---------------------------------------------------------------------------------------

// The transform tree of buildLantern without meshes: root > tilt > mirror > feet | yaw > squash > groups.
function makeSkeleton(def) {
  const root = new THREE.Object3D();
  const tilt = new THREE.Object3D();
  const mirror = new THREE.Object3D();
  const yaw = new THREE.Object3D();
  const squash = new THREE.Object3D();
  root.add(tilt);
  tilt.add(mirror);
  mirror.add(yaw);
  yaw.add(squash);
  yaw.rotation.y = YAW;
  const defs = { body: {}, ...def.groups };
  const names = Object.keys(defs);
  const extra = def.glowUp?.extra ?? [];
  const g = {};
  for (const name of names) g[name] = new THREE.Object3D();
  const groups = names.map((name) => {
    const gd = defs[name];
    const pivot = gd.pivot ?? [0, 0, 0];
    const from = gd.parent ? defs[gd.parent].pivot ?? [0, 0, 0] : [0, 0, 0];
    (gd.parent ? g[gd.parent] : squash).add(g[name]);
    g[name].position.set(pivot[0] - from[0], pivot[1] - from[1], pivot[2] - from[2]);
    return {
      name, node: g[name], pivot, rest: g[name].position.clone(), sway: gd.sway ?? 0, sw: 0, swV: 0,
      parts: def.parts.filter((p) => (p.g ?? "body") === name && !extra.includes(p.id)).map((p) => makePart(p, pivot)),
    };
  });
  // beads in the instance order of buildLantern; `rest` is in the space of the group
  const beads = [];
  for (const cd of def.chains) {
    const group = groups.find((x) => x.name === (cd.group ?? "body"));
    for (const st of cd.strands) {
      const at = new THREE.Vector3(st.at[0] - group.pivot[0], st.at[1] - group.pivot[1], st.at[2] - group.pivot[2]);
      const acc = at.clone();
      st.offs.forEach((off, i) => {
        acc.add(tmpP.fromArray(off));
        beads.push({
          node: group.node, at, rest: acc.clone(), i, n: st.offs.length, share: (i + 1) / st.offs.length,
          r: cd.r.length === st.offs.length ? cd.r[i] : cd.r[0] + ((cd.r[cd.r.length - 1] - cd.r[0]) * i) / Math.max(1, st.offs.length - 1),
          grav: Math.max(0, cd.grav ?? 0), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
        });
      });
    }
  }
  root.updateMatrixWorld(true);
  return { root, tilt, mirror, yaw, squash, g, groups, beads };
}

// --- motion -----------------------------------------------------------------------------------------

// Pose channels (numbers) kept for two ticks; groups, then beads, follow the fixed ones.
const X = 0, Y = 1, TILT_X = 2, TILT_Y = 3, TILT = 4, FLIP = 5, TURN = 6, SX = 7, SY = 8, BOB = 9, FOOT = 10, MARKS = 14, GROUPS = 15;
const PER_GROUP = 9;
const PER_BEAD = 5; // x, y, z, width, height

export function createMotion(def, options = {}) {
  const p = PERSONALITIES[def.pers];
  if (!p) throw new Error(`${def.id}: unknown personality "${def.pers}"`);
  for (const kind of ["win", "ko", "quirk"]) if (!JOKES[kind][def[kind]]) throw new Error(`${def.id}: unknown ${kind} "${def[kind]}"`);
  const win = JOKES.win[def.win];
  const koJoke = JOKES.ko[def.ko];
  const quirk = JOKES.quirk[def.quirk];
  const menu = !!options.menu;
  const winSeconds = menu ? WIN_SECONDS_FULL : WIN_SECONDS;
  const sk = makeSkeleton(def);
  const hands = sk.groups.find((x) => x.name === "hands");
  const front = def.parts.find((q) => q.id === "handF").p;
  const handAt = new THREE.Vector3(front[0] - hands.pivot[0], front[1] - hands.pivot[1], front[2] - hands.pivot[2]);
  const { box, r: footR, sc: footSc } = def.feet;
  const footRise = box ? box[1] / 2 : footR * (footSc?.[1] ?? 1);
  const legs = def.feet.legs ?? [0]; // the legs of one step
  const feet = [0, 1].map(() => legs.map(() => makePart(
    box ? { prim: "box", d: box, role: "body" } : { prim: "sphere", d: [footR], sc: footSc, role: "body" }, [0, 0, 0]
  )));

  const size = GROUPS + sk.groups.length * PER_GROUP + sk.beads.length * PER_BEAD;
  let cur = new Float64Array(size);
  let prev = new Float64Array(size);
  const rest = new Float64Array(size); // the rest pose at 0, 0; filled once, at the end of createMotion

  // What the last step did, for the view, the readouts and the tests. One object for the life of the motion.
  const out = {
    moment: "idle", // idle, run, jump, land, shoot, hit, knockout or win; trim in the menu (DDC 7.9)
    marks: "idle", // face state: idle, squint or wide
    light: 0, // 0..1 of the flare (DDC 4.3); the face and the body lift follow it
    mul: 1, // joke and blink factor on the face and the body lift
    white: false, // body white this tick (never with reduceFlashing)
    tint: 0, // team tint on the body in place of the white frame
    dust: 0, // puffs to draw this tick; the view owns the dust
    dustKind: p.dustKind, // how the puffs fly
    squash: 1, // drawn height factor
  };

  // `s` is the working state; the jokes read and write it
  const s = { p, out, g: sk.g, reduce: !!options.reduce, facing: 1, flicker: 1, clock: 0 };
  // mixed first: seeds that are close together would give quirks at almost the same times
  let mix = ((options.seed ?? 1) + 0x9e3779b9) | 0;
  for (let i = 0; i < 2; i += 1) mix = Math.imul(mix ^ (mix >>> 16), 0x45d9f3b);
  const firstSeed = ((mix ^ (mix >>> 16)) >>> 0) % 2147483646 + 1;
  let seed = firstSeed;
  // seconds to the next idle quirk: 6 to 10, seeded
  function nextQuirk() {
    seed = (seed * 16807) % 2147483647;
    return 6 + 4 * (seed / 2147483647);
  }

  function clearJoke() {
    s.tilt = 0; // extra lean in radians
    s.yaw = 0; // extra turn about the height
    s.lift = 0; // off the floor, in u
    s.sit = 1; // extra height factor
    s.mul = 1; // light factor
    s.glow = false; // keeps the flare up
    s.smoke = 0; // 0..1: the trailing beads leave as a wisp
    s.ring = false; // ... or as a ring
    s.spores = false; // ... or as a wreath of spores: they keep their colour and come home
    s.grey = 0; // 0..1 gold-grey on parts with their own material
    s.fold = 0; // 0..1: the trailing part folds down
    s.shape = "idle"; // face state
  }

  function reset() {
    s.fresh = true;
    s.mode = "play"; // play, win or ko
    s.modeT = 0;
    s.fired = false;
    s.koWas = false;
    s.time = 0; // `clock`, the flicker time, runs on: a restart would be one more light change
    s.facing = 1;
    s.sq = 1;
    s.sqV = 0;
    s.hold = 0;
    s.lean = 0;
    s.leanV = 0;
    s.hitT = 0;
    s.hitDir = 1;
    s.recoilT = -1;
    s.rc = 1;
    s.slide = 0;
    s.step = 0;
    s.stepAmp = 0;
    s.light = 0;
    s.lit = false; // rising or held, not fading
    s.sinceRise = 1e6;
    s.whiteT = 0;
    s.sinceWhite = 1e6;
    s.tintT = 0;
    s.sinceTint = 1e6;
    s.lastMul = 1;
    s.squintT = 0;
    s.landT = 0;
    s.marks = 1;
    s.quirkT = -1;
    s.quirkWait = nextQuirk();
    s.trimT = -1; // seconds into the trim moment, -1 when none runs
    s.trimTo = false; // the look the trim swaps to
    s.trimFrom = true; // the look the rig shows before the swap
    s.breathing = 1;
    for (let i = 0; i < sk.groups.length; i += 1) {
      sk.groups[i].sw = 0;
      sk.groups[i].swV = 0;
    }
    clearJoke();
    cur.set(rest);
    prev.set(rest);
    out.moment = "idle";
    out.marks = "idle";
    out.light = 0;
    out.mul = 1;
    out.white = false;
    out.tint = 0;
    out.dust = 0;
    out.squash = 1;
  }
  reset();

  // the edge of the body zone (body, signature, face) in the current pose, as sign * coordinate
  function zoneEdge(axis, sign) {
    EDGE[0] = Infinity;
    for (let i = 0; i < sk.groups.length; i += 1) {
      const gr = sk.groups[i];
      for (let j = 0; j < gr.parts.length; j += 1) {
        if (gr.parts[j].zone) extent(gr.parts[j], gr.node.matrixWorld.elements, axis, sign);
      }
    }
    return EDGE[0];
  }
  function lowest() {
    EDGE[0] = Infinity;
    for (let i = 0; i < sk.groups.length; i += 1) {
      const gr = sk.groups[i];
      for (let j = 0; j < gr.parts.length; j += 1) extent(gr.parts[j], gr.node.matrixWorld.elements, 1, 1);
    }
    for (let i = 0; i < 2; i += 1) for (let j = 0; j < legs.length; j += 1) extent(feet[i][j], sk.mirror.matrixWorld.elements, 1, 1);
    return EDGE[0];
  }
  const FIT_X = RULES.hitW / 2 + FIT;
  const FIT_TOP = RULES.hitH + FIT;
  // limits of the stretch and the widening that keep the body zone inside the hit box + 4 px
  const tall = -zoneEdge(1, -1);
  const stretchGround = Math.max(1, FIT_TOP / tall);
  const stretchAir = Math.max(1, (FIT_TOP + FIT) / tall);
  const widest = Math.max(1, FIT_X / Math.max(-zoneEdge(0, 1), -zoneEdge(0, -1)));

  // Light curve (DDC 4.3): up in the shot or hit tick (or over 6 ticks), held while revealed, 6 ticks down.
  function stepLight(on) {
    const hold = s.reduce ? FLARE_HOLD_REDUCED : FLARE_HOLD;
    s.sinceRise += 1;
    if (on || (s.light > 0 && s.sinceRise < hold)) {
      if (!s.lit) s.sinceRise = 0; // a rise also starts a new hold when it catches a fade
      s.lit = true;
      s.light = s.reduce ? Math.min(1, s.light + 1 / FLARE_TICKS) : 1;
    } else {
      s.lit = false;
      s.light = Math.max(0, s.light - 1 / FLARE_TICKS);
    }
  }

  function stepBeads(state, dt, shiftX, shiftY) {
    const k = p.trail[0];
    const c = p.trail[1];
    // the tip hangs back against the travel: `lag` px at full speed, shared along the beads
    const still = s.mode === "ko";
    const lagX = still ? 0 : clamp(state.vx / FULL_RUN, -1, 1) * p.lag * PX;
    const lagY = still || state.onGround ? 0 : clamp(state.vy / FULL_RUN, -1, 1) * p.lag * PX;
    const moved = Math.abs(state.x - s.x) > JUMP || Math.abs(state.y - s.y) > JUMP;
    const carryX = moved ? state.x - s.x : 0; // the trail goes along to the new place
    const carryY = moved ? state.y - s.y : 0;
    const rootVx = moved ? state.vx : (state.x - s.x) / dt;
    const rootVy = moved ? state.vy : (state.y - s.y) / dt;
    const leave = Math.min(1, s.smoke * 5);
    let o = GROUPS + sk.groups.length * PER_GROUP;
    for (let i = 0; i < sk.beads.length; i += 1, o += PER_BEAD) {
      const b = sk.beads[i];
      tmpP.copy(b.rest).applyMatrix4(b.node.matrixWorld);
      let tx = tmpP.x - lagX * b.share - s.facing * 0.34 * b.share * s.fold;
      let ty = tmpP.y - lagY * b.share - ((b.grav + p.droop) / k) * b.share - 0.32 * b.share * s.fold;
      let tz = tmpP.z;
      const reach = (p.lag + 2) * PX * b.share;
      let wide = 1;
      let high = 1;
      if (s.smoke > 0) {
        const u = s.smoke;
        tmpP.copy(b.at).applyMatrix4(b.node.matrixWorld);
        const c1 = Math.cos((b.i / b.n) * TAU);
        const s1 = Math.sin((b.i / b.n) * TAU);
        let w = 0; // half width and half height of the puff
        let h = 0;
        const fade = s.spores || s.ring ? 1 : 1 - smooth(u, 0.8, 1);
        if (s.spores) {
          // round spores on a flat wreath that rises over the body
          tmpP.x += s.facing * 0.6 + c1 * (0.1 + 0.5 * u);
          tmpP.y += 0.05 + 0.45 * u + s1 * 0.16 * u;
          w = b.r * (1 + 0.9 * u);
          h = w;
        } else if (s.ring) {
          // long puffs end to end on a flat ring; it closes to a point at the end, so no gap opens in it
          const close = 1 - smooth(u, 0.8, 1);
          const r = (0.16 + 0.14 * u) * close;
          const long = r * 1.2 * Math.tan(Math.PI / b.n);
          const thick = (0.07 + 0.05 * u) * close;
          tmpP.x += s.facing * 0.3 + c1 * r;
          tmpP.y += 0.2 + 0.45 * u + s1 * r * 0.6;
          w = Math.abs(s1) * long + Math.abs(c1) * thick;
          h = Math.abs(c1) * long * 0.6 + Math.abs(s1) * thick * 0.8;
        } else {
          // a thin column that climbs, stretches and bends
          const gap = 0.1 + 0.2 * u;
          tmpP.x += 0.07 * u * Math.sin(u * 5 - b.i * 1.5);
          tmpP.y += 0.08 + 0.35 * u + gap * b.i;
          w = (0.05 + 0.05 * u) * (1 - 0.15 * b.i);
          h = gap * 0.75;
        }
        tx += (tmpP.x - tx) * leave;
        ty += (tmpP.y - ty) * leave;
        tz += (tmpP.z - tz) * leave;
        wide = (1 + (w / b.r - 1) * leave) * fade;
        high = (1 + (h / b.r - 1) * leave) * fade;
      }
      tx += state.x + shiftX;
      ty += state.y + shiftY;
      if (s.fresh) {
        b.x = tx;
        b.y = ty;
        b.z = tz;
        b.vx = 0;
        b.vy = 0;
        b.vz = 0;
      } else if (s.smoke > 0) {
        // smoke floats free of the spring
        b.x += (tx - b.x) * 0.3;
        b.y += (ty - b.y) * 0.3;
        b.z += (tz - b.z) * 0.3;
      } else {
        b.x += carryX;
        b.y += carryY;
        // the spring acts in the frame of the body, so a steady run adds no lead or lag of its own
        b.vx += (k * (tx - b.x - rootVx * dt) - c * (b.vx - rootVx)) * dt;
        b.vy += (k * (ty - b.y - rootVy * dt) - c * (b.vy - rootVy)) * dt;
        b.vz += (k * (tz - b.z) - c * b.vz) * dt;
        b.x = clamp(b.x + b.vx * dt, tx + lagX * b.share - reach, tx + lagX * b.share + reach);
        b.y = clamp(b.y + b.vy * dt, ty + lagY * b.share - reach, ty + lagY * b.share + reach);
        b.z = clamp(b.z + b.vz * dt, tz - reach, tz + reach);
      }
      if (state.onGround) b.y = Math.max(b.y, state.y + 0.04);
      cur[o] = b.x - state.x;
      cur[o + 1] = b.y - state.y;
      cur[o + 2] = b.z;
      cur[o + 3] = wide;
      cur[o + 4] = high;
    }
  }

  function step(state, dt) {
    if (!(dt > 0)) {
      out.dust = 0; // already drawn
      return out;
    }
    const ev = state.ev;
    if (ev & EV.respawn || (s.koWas && !state.ko)) reset();
    const facing = state.facing < 0 ? -1 : 1;
    if (s.fresh) {
      s.x = state.x;
      s.y = state.y;
      s.vx = state.vx;
      s.vy = state.vy;
      s.flip = facing;
      s.flipV = 0;
      s.ground = state.onGround;
    }
    const last = prev;
    prev = cur;
    cur = last;
    s.facing = facing;
    s.time += dt;
    s.clock += dt;
    s.modeT += dt;
    s.sinceWhite += 1;
    s.sinceTint += 1;
    out.dust = 0;
    const climb = state.climbing ? Math.abs(state.y - s.y) / dt : 0;
    const speed = state.ko ? 0 : Math.abs(state.vx);
    const run = Math.min(1, speed / FULL_RUN);
    const moving = speed >= 0.2 || climb >= 0.2;

    // events
    if ((ev & EV.ko || state.ko) && s.mode !== "ko") {
      s.mode = "ko";
      s.modeT = 0;
    } else if (ev & EV.win && s.mode !== "ko") {
      s.mode = "win";
      s.modeT = 0;
      s.fired = false;
    } else if (s.mode === "win" && s.modeT >= winSeconds - 1e-6) {
      s.mode = "play";
    }
    s.koWas = state.ko;
    const ko = s.mode === "ko";
    if (ev & EV.shot) {
      s.recoilT = 0;
      s.squintT = SQUINT_TICKS;
      s.flip = facing; // a turn is done when the shot leaves
      s.flipV = 0;
      out.dust = p.recoilDust;
    }
    if (ev & EV.hit) {
      s.hitT = 1;
      // lean away: along the shot when the world tells its way, else along the push of the world (3 u/s, less what the
      // fighter brakes or turns in the tick, up to 1.83); without a push the shot came from the front
      const push = state.vx - s.vx;
      s.hitDir = state.hitDir || (Math.abs(push) > 1 ? Math.sign(push) : -facing);
      if (s.reduce) {
        if (s.sinceTint >= TINT_GAP) {
          s.tintT = TINT_TICKS;
          s.sinceTint = 0;
          s.sinceRise = 0; // the flare holds on, so the two never take turns
        }
      } else if (s.sinceWhite >= WHITE_GAP) {
        s.whiteT = WHITE_TICKS;
        s.sinceWhite = 0;
      }
    }

    // squash spring; a jump or a landing sets it for this tick
    const airborne = !state.onGround && !state.climbing && !ko;
    const fall = s.ground ? 0 : -s.vy;
    if (ev & EV.land || (state.onGround && !s.ground && fall > 2)) {
      land(s, clamp((ev & EV.land ? Math.max(7, fall) : fall) / FULL_LAND, 0, 1));
      if (ev & EV.land) out.dust = p.dust;
    } else if (ev & EV.jump) {
      s.sq = p.stretch;
      s.sqV = 0;
      s.hold = 0;
    } else if (s.hold > 1) {
      s.hold -= 1;
    } else {
      const to = airborne && state.vy > -3.5 ? p.apex : 1;
      s.sqV += (p.squash[0] * (to - s.sq) - p.squash[1] * s.sqV) * dt;
      s.sq += s.sqV * dt;
    }

    // turn and run lean
    s.flipV += (p.flip[0] * (facing - s.flip) - p.flip[1] * s.flipV) * dt;
    s.flip = clamp(s.flip + s.flipV * dt, -1.1, 1.1);
    const leanTo = ko ? 0 : -facing * p.lean * DEG * run;
    s.leanV += (p.leanSpring[0] * (leanTo - s.lean) - p.leanSpring[1] * s.leanV) * dt;
    s.lean = clamp(s.lean + s.leanV * dt, -LEAN_MAX, LEAN_MAX);

    // shot recoil: scale steps, then ease back
    if (s.recoilT >= 0) {
      let t = s.recoilT;
      let i = 0;
      while (i < p.recoil.length && t >= p.recoil[i][1]) {
        t -= p.recoil[i][1];
        i += 1;
      }
      if (i < p.recoil.length) {
        s.rc = p.recoil[i][0];
        s.slide = p.slide;
        s.recoilT += 1;
      } else s.recoilT = -1;
    }
    if (s.recoilT < 0) {
      s.rc += (1 - s.rc) * 0.35;
      s.slide *= 0.8;
    }

    // hit lean: out in 2 ticks, back at hitTicks
    let hitLean = 0;
    if (s.hitT > 0) {
      const u = Math.max(0, (s.hitT - 2) / (p.hitTicks - 2));
      hitLean = (s.hitT === 1 ? 0.6 : 1) * (p.wobble ? Math.cos(TAU * u) * (1 - u) : (1 - u) ** 2);
      s.hitT = s.hitT >= p.hitTicks || ko ? 0 : s.hitT + 1;
      if (ko) hitLean = 0;
    }

    // steps: a planted foot moves back at the ground speed
    const walking = (state.onGround || climb > 0) && moving && !ko;
    s.stepAmp += ((walking ? 1 : 0) - s.stepAmp) * 0.3;
    if (walking) s.step += (Math.max(speed, climb) * dt) / STRIDE;

    // groups to rest, then sway and flicker
    for (let i = 0; i < sk.groups.length; i += 1) {
      const gr = sk.groups[i];
      gr.node.position.copy(gr.rest);
      gr.node.rotation.set(0, 0, 0);
      gr.node.scale.set(1, 1, 1);
      if (!gr.sway) continue;
      const to = ko ? 0 : gr.sway * (run + 0.25 * clamp(-state.vy / FULL_LAND, -1, 1));
      gr.swV += (p.trail[0] * (to - gr.sw) - p.trail[1] * gr.swV) * dt;
      gr.sw += gr.swV * dt;
      gr.node.rotation.z = gr.sw;
      if (!s.reduce && !ko) gr.node.scale.setScalar(1 + 0.06 * Math.sin(s.time * TAU * 1.6));
    }

    // jokes
    clearJoke();
    if (ko) koJoke.run(s, s.modeT);
    else if (s.mode === "win") win.run(s, s.modeT, winSeconds);
    if (s.mode !== "play") s.trimT = -1; // a win or a knockout ends a trim
    const trimming = s.trimT >= 0;
    if (trimming) {
      const t = s.trimT;
      const dip = trimDip(t);
      s.sit = 1 - 0.06 * dip + 0.04 * bump(t, 0.32, TRIM_SECONDS);
      s.tilt = -s.facing * 0.08 * dip; // a small bow forward
      s.mul = 1 - (s.reduce ? TRIM_DIM_REDUCED : TRIM_DIM) * dip;
      if (dip > 0.5) s.shape = "squint";
      s.trimT = t + dt >= TRIM_SECONDS - 1e-6 ? -1 : t + dt;
    }
    const idle = state.onGround && !moving && s.mode === "play" && s.hitT === 0 && s.recoilT < 0 && !trimming;
    if (menu && idle) {
      if (s.quirkT < 0) {
        s.quirkWait -= dt;
        if (s.quirkWait <= 0) s.quirkT = 0;
      } else s.quirkT += dt;
    }
    if (s.quirkT >= 0) {
      if (idle && s.quirkT < quirk.seconds) quirk.run(s, s.quirkT);
      else {
        s.quirkT = -1;
        s.quirkWait = nextQuirk();
      }
    }

    // lights
    stepLight(state.reveal > 0 || (ev & (EV.shot | EV.hit)) !== 0 || s.glow);
    let blink = false;
    if (ko) {
      s.mul = 1 - (1 - KO_DIM) * smooth(s.modeT, 0.15, 0.4);
      const t = s.modeT - koJoke.settle - BLINK_DELAY;
      if (s.reduce) s.mul *= 1 - 0.5 * bump(t, 0, 0.4);
      else if (t >= 0 && t < 0.12) {
        blink = true;
        s.mul = 0.25;
      }
    }
    if (s.reduce) {
      const up = s.mode === "play" && s.light === 1 ? 0 : CALM_STEP; // after a light show: back as the flare fades
      s.mul = clamp(s.mul, s.lastMul - CALM_STEP, s.lastMul + up);
    }
    s.lastMul = s.mul;
    out.light = s.light;
    out.mul = s.mul;
    out.white = s.whiteT > 0 && !s.reduce;
    if (s.whiteT > 0) s.whiteT -= 1;
    out.tint = s.tintT > 0 ? TINT : 0;
    if (s.tintT > 0) s.tintT -= 1;
    s.flicker = s.reduce ? calmLevel(s.clock) : 1 - 0.12 * (1 + Math.sin(s.clock * TAU * 1.6));

    // face state
    out.marks = s.mode === "win" ? "wide" : !ko && s.squintT > 0 ? "squint" : s.shape;
    s.marks = out.marks === "idle" ? s.marks + (1 - s.marks) * 0.5 : def.faceStates[out.marks];
    if (blink) s.marks = 0.15; // the marks close; a light at 0 would leave black holes

    // compose the skeleton at the origin
    s.breathing = clamp(s.breathing + (idle && s.quirkT < 0 ? BREATH_STEP : -BREATH_STEP), 0, 1);
    const breath = s.breathing * Math.sin(s.time * TAU * p.breath[1]);
    const hitPress = 1 - (p.hit / 300) * Math.abs(hitLean);
    let sy = clamp(s.sq * s.rc * s.sit * hitPress * (menu ? 1 + p.breath[0] * breath : 1), SQUASH_MIN, SQUASH_MAX);
    if (!menu && s.mode === "play") sy = Math.min(sy, airborne ? stretchAir : stretchGround);
    let sx = Math.min(1 / Math.sqrt(sy), widest);
    let bob = p.stepBob * RULES.hitH * s.stepAmp * Math.abs(Math.sin(s.step)) + p.floatBob * s.stepAmp * (0.5 + 0.5 * Math.sin(s.time * 7.5));
    if (!menu && idle) bob += 0.25 * PX * (1 + breath); // the match idle: half a px
    const mirrorX = Math.abs(s.flip) < 0.04 ? 0.04 * (s.flip < 0 ? -1 : 1) : s.flip;
    const tilt = s.lean * (1 - Math.abs(hitLean)) - s.hitDir * p.hit * DEG * hitLean + s.tilt
      + p.rock * DEG * s.stepAmp * Math.sin(s.step);
    sk.tilt.rotation.z = tilt;
    sk.mirror.scale.x = mirrorX;
    sk.yaw.rotation.y = YAW + s.yaw;
    sk.squash.scale.set(sx, sy, sx);
    sk.squash.position.y = bob;

    // feet
    const stride = s.stepAmp * STRIDE * (climb > 0 ? 0.3 : 1);
    for (let i = 0; i < 2; i += 1) {
      const ph = s.step + i * Math.PI;
      const fx = (i ? 0.5 : -0.5) * def.feet.sep + stride * Math.cos(ph);
      const fy = s.stepAmp * 0.13 * Math.max(0, -Math.sin(ph)) + (airborne ? 0.06 : 0);
      for (let j = 0; j < legs.length; j += 1) {
        feet[i][j].l[12] = fx + legs[j];
        feet[i][j].l[13] = footRise + fy;
      }
      cur[FOOT + i * 2] = fx;
      cur[FOOT + i * 2 + 1] = fy;
    }
    sk.root.updateMatrixWorld(true);

    // place it: inside the hit box + 4 px while it fights, never in the floor
    let shiftX = -facing * ((1 - Math.min(1, s.rc)) * 0.9 + s.slide);
    let shiftY = s.lift;
    if (!ko) {
      let left = zoneEdge(0, 1);
      let right = -zoneEdge(0, -1);
      // a leaning body that is too wide gets thinner (3 rounds end within 0.1 px)
      for (let i = 0; i < 3 && right - left > 2 * FIT_X; i += 1) {
        sx *= (2 * FIT_X) / (right - left);
        sk.squash.scale.set(sx, sy, sx);
        sk.squash.updateMatrixWorld(true);
        left = zoneEdge(0, 1);
        right = -zoneEdge(0, -1);
      }
      left += shiftX;
      right += shiftX;
      if (right - left > 2 * FIT_X) shiftX -= (left + right) / 2; // centred
      else if (right > FIT_X) shiftX -= right - FIT_X;
      else if (left < -FIT_X) shiftX -= left + FIT_X;
    }
    let over = -zoneEdge(1, -1) - FIT_TOP;
    if (airborne) shiftY -= Math.max(0, over);
    else {
      let rise = Math.max(0, -lowest());
      // too tall: first the run bob gives way to the limit, then the height
      for (let i = 0; i < 4 && !menu && s.mode === "play" && over + rise > 1e-4; i += 1) {
        if (bob > 0) bob = Math.max(0, bob - over - rise);
        else sy *= FIT_TOP / (FIT_TOP + over + rise);
        sk.squash.position.y = bob;
        sk.squash.scale.y = sy;
        sk.squash.updateMatrixWorld(true);
        over = -zoneEdge(1, -1) - FIT_TOP;
        rise = Math.max(0, -lowest());
      }
      shiftY += rise;
    }

    // hands: at the shared muzzle in the shot tick, then they kick back with the body
    if (ev & EV.shot && !ko) {
      tmpP.copy(handAt).add(hands.rest).applyMatrix4(sk.squash.matrixWorld);
      tmpP.x = facing * RULES.muzzle.x - shiftX;
      tmpP.y = RULES.muzzle.y - shiftY;
      tmpInv.copy(sk.squash.matrixWorld).invert();
      hands.node.position.copy(tmpP.applyMatrix4(tmpInv)).sub(handAt);
      hands.node.rotation.set(0, 0, 0); // a win joke may have turned the pair
      hands.node.scale.set(1, 1, 1);
    } else hands.node.position.x -= (1 - Math.min(1, s.rc)) * 1.2;

    // write the tick
    cur[X] = state.x;
    cur[Y] = state.y;
    cur[TILT_X] = shiftX;
    cur[TILT_Y] = shiftY;
    cur[TILT] = tilt;
    cur[FLIP] = mirrorX;
    cur[TURN] = YAW + s.yaw;
    cur[SX] = sx;
    cur[SY] = sy;
    cur[BOB] = bob;
    cur[MARKS] = s.marks;
    let o = GROUPS;
    for (let i = 0; i < sk.groups.length; i += 1, o += PER_GROUP) {
      const n = sk.groups[i].node;
      cur[o] = n.position.x;
      cur[o + 1] = n.position.y;
      cur[o + 2] = n.position.z;
      cur[o + 3] = n.rotation.x;
      cur[o + 4] = n.rotation.y;
      cur[o + 5] = n.rotation.z;
      cur[o + 6] = n.scale.x;
      cur[o + 7] = n.scale.y;
      cur[o + 8] = n.scale.z;
    }
    stepBeads(state, dt, shiftX, shiftY);
    if (s.fresh) prev.set(cur);

    out.squash = sy;
    out.moment = ko ? "knockout" : s.mode === "win" ? "win" : trimming ? "trim" : s.hitT > 0 ? "hit" : s.squintT > 0 ? "shoot"
      : airborne ? "jump" : s.landT > 0 ? "land" : moving ? "run" : "idle";
    if (s.squintT > 0) s.squintT -= 1;
    if (s.landT > 0) s.landT -= 1;
    s.fresh = false;
    s.x = state.x;
    s.y = state.y;
    s.vx = state.vx;
    s.vy = state.vy;
    s.ground = state.onGround;
    return out;
  }

  // --- drawing ---
  let bound = null; // the rig parts `apply` writes, found once per rig
  const pose = new Float64Array(size); // the two ticks, blended

  function bind(rig) {
    const { body, owned } = rig.materials;
    const face = [];
    const glass = new Set();
    const heads = new Set();
    for (const mesh of rig.meshes) {
      const group = sk.groups.find((x) => rig.groups[x.name] === mesh.parent);
      if (!group) continue;
      if (mesh.userData.role === "face") face.push({ mesh, x: def.face[0] - group.pivot[0], y: def.face[1] - group.pivot[1] });
      if (mesh.material.transparent) glass.add(mesh.material);
      else if (mesh.material.isMeshToonMaterial && mesh.material !== body) heads.add(mesh.material);
    }
    bound = {
      rig, face, glass: [...glass], heads: [...heads],
      toons: owned.filter((m) => m.isMeshToonMaterial),
      groups: sk.groups.map((x) => rig.groups[x.name]),
      feet: rig.meshes.find((m) => m.parent === rig.nodes.feet),
      smoky: false, // the trail has the smoke colour
    };
  }

  function apply(rig, alpha = 1) {
    if (bound?.rig !== rig) bind(rig);
    for (let i = 0; i < size; i += 1) pose[i] = prev[i] + (cur[i] - prev[i]) * alpha;
    const nodes = rig.nodes;
    if (rig.state.facing !== s.facing) rig.setFacing(s.facing);
    rig.root.position.x = pose[X];
    rig.root.position.y = pose[Y];
    nodes.tilt.position.x = pose[TILT_X];
    nodes.tilt.position.y = pose[TILT_Y];
    nodes.tilt.rotation.z = pose[TILT];
    const flip = pose[FLIP]; // never flat: a scale of 0 has no normals
    nodes.mirror.scale.x = Math.abs(flip) < 0.04 ? 0.04 * (flip < 0 ? -1 : 1) : flip;
    nodes.yaw.rotation.y = pose[TURN];
    nodes.squash.scale.set(pose[SX], pose[SY], pose[SX]);
    nodes.squash.position.y = pose[BOB];
    for (let i = 0; i < 2; i += 1) {
      bound.feet.setMatrixAt(i, tmpM.makeTranslation(pose[FOOT + i * 2], pose[FOOT + i * 2 + 1], i ? -0.06 : 0.06));
    }
    bound.feet.instanceMatrix.needsUpdate = true;
    let o = GROUPS;
    for (let i = 0; i < bound.groups.length; i += 1, o += PER_GROUP) {
      const n = bound.groups[i];
      n.position.set(pose[o], pose[o + 1], pose[o + 2]);
      n.rotation.set(pose[o + 3], pose[o + 4], pose[o + 5]);
      n.scale.set(pose[o + 6], pose[o + 7], pose[o + 8]);
    }
    const marks = pose[MARKS];
    for (let i = 0; i < bound.face.length; i += 1) {
      const f = bound.face[i];
      const across = Math.max(1, marks); // a squint is height only, wide marks grow both ways
      f.mesh.scale.x = across;
      f.mesh.position.x = f.x * (1 - across);
      f.mesh.scale.y = marks;
      f.mesh.position.y = f.y * (1 - marks);
    }
    for (let c = 0; c < rig.chains.length; c += 1) {
      const ch = rig.chains[c];
      const links = ch.def.shape === "ring"; // every second link is turned, as at rest in buildLantern
      for (let k = 0; k < ch.mesh.count; k += 1, o += PER_BEAD) {
        const i = k % ch.perStrand;
        tmpP.set(pose[o], pose[o + 1], pose[o + 2]);
        const wide = Math.max(1e-3, ch.radii[i] * pose[o + 3]);
        tmpS.set(wide, Math.max(1e-3, ch.radii[i] * pose[o + 4]), wide);
        ch.mesh.setMatrixAt(k, tmpM.compose(tmpP, links && i % 2 ? QUARTER : ID, tmpS));
      }
      ch.mesh.instanceMatrix.needsUpdate = true;
      if (ch.light) ch.mesh.material.color.setScalar(s.spores ? 1 : 1 - 0.45 * Math.min(1, s.smoke * 5)); // smoke is not a light
    }
    applySmoke(rig);
    // the trim swaps the look at its low point; before that the rig keeps the look it showed when the trim began
    if (s.trimT >= 0 && rig.state.glowUp !== (s.trimT >= TRIM_SWAP ? s.trimTo : s.trimFrom)) rig.setGlowUp(!rig.state.glowUp);
    applyLights(rig);
  }

  // the trail turns to one pale grey as it leaves as smoke, and gets its team and kin colours back after it
  function applySmoke(rig) {
    const smoke = s.smoke > 0 && !s.spores;
    if (!smoke && !bound.smoky) return;
    rig.setTeam(rig.state.team);
    bound.smoky = smoke;
    if (!bound.smoky) return;
    for (let c = 0; c < rig.chains.length; c += 1) {
      const { mesh } = rig.chains[c];
      for (let k = 0; k < mesh.count; k += 1) {
        mesh.getColorAt(k, tmpC);
        mesh.setColorAt(k, tmpC.lerp(SMOKE, Math.min(1, s.smoke * 5)));
      }
    }
  }

  function applyLights(rig) {
    // the rig's reveal runs to 1.7 x; with reduceFlashing the face stops at 1.3 x (DDC 4.3). The body lift ramps with
    // it but keeps its full level, so a revealed rival stays as easy to see in the dark (DDC 2.2).
    const base = rig.state.dark ? RULES.faceDark : 1;
    const top = s.reduce ? RULES.faceFlareReduced : RULES.faceFlare;
    rig.setReveal((out.light * (top - base)) / (RULES.faceFlare - base));
    rig.materials.face.color.multiplyScalar(out.mul);
    const lift = RULES.bodyLift * out.light * out.mul;
    const team = rig.materials.hull.color;
    for (let i = 0; i < bound.toons.length; i += 1) {
      const m = bound.toons[i];
      if (out.tint > 0) {
        m.emissive.setRGB(lift + out.tint * team.r, lift + out.tint * team.g, lift + out.tint * team.b);
        m.emissiveIntensity = 1;
      } else {
        m.emissive.setScalar(1);
        m.emissiveIntensity = out.white ? WHITE_LEVEL : lift;
      }
    }
    for (let i = 0; i < bound.glass.length; i += 1) bound.glass[i].color.multiplyScalar(s.flicker);
    for (let i = 0; i < bound.heads.length; i += 1) bound.heads[i].color.setRGB(1 - 0.3 * s.grey, 1 - 0.28 * s.grey, 1 - 0.1 * s.grey);
  }

  // the rest pose, for an `apply` before the first step
  step(createRigState(), 1 / 60);
  rest.set(cur);
  s.clock = 0;
  seed = firstSeed;
  reset();

  return {
    def,
    out,
    step,
    apply,
    // back to the rest pose at 0, 0 with the lights down: the start of a replay or of a round (the `ev` respawn bit
    // does the same inside a step, at the new place)
    reset,
    // starts the trim moment toward the look `on` (glow-up on or off); it ends a running idle quirk. A tap during a
    // trim never shows a look the rig did not show, and the light goes on from where it is: before the swap the same
    // trim aims at the new look; after it a new trim starts at the point of the dip with the same light.
    trim(on) {
      const running = s.trimT >= 0;
      if (running && s.trimT < TRIM_SWAP) {
        s.trimTo = !!on;
        return;
      }
      if (running) {
        const d = trimDip(s.trimT); // the inverse of the rising smoothstep
        s.trimT = TRIM_LOW * (0.5 - Math.sin(Math.asin(1 - 2 * d) / 3));
      } else s.trimT = 0;
      s.trimFrom = running ? s.trimTo : !on;
      s.trimTo = !!on;
      s.quirkT = -1;
      s.quirkWait = nextQuirk();
    },
    get trimming() {
      return s.trimT >= 0;
    },
    get reduce() {
      return s.reduce;
    },
    set reduce(on) {
      s.reduce = !!on;
    },
  };
}
