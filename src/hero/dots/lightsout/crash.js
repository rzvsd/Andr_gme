import { ball, blend, both, box, tube } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Crash, the Arcade Overlord: the boss of chapter 5, Thunder Arcade (the ten-chapter story plan). A small proud
// monster that lives in the oldest cabinet of the arcade: a fat dark screen of a body with a bright frame, two bent
// aerials, broken pixel eyes and a smile that glitches. Someone wipes his high scores every night. He warns with a glitch,
// then he flips one thing (tower/towerWorld.js TRICKS). A Bolt, so he has Zip's rig, hit box and moves (base "zip").
const CENTRE = [0, 0.86, 0];
const L = limbs({ hip: [0.26, 0.38], shoulder: [0.56, 0.76, 0.06], hand: [0.86, 0.62, 0.18], thick: 1.05, foot: 1.15 });
const tube_ = box(CENTRE, [0.54, 0.46, 0.34], 0.16);
const aerials = blend(0.03,
  tube([[0.16, 1.3, 0, 0.05], [0.3, 1.58, 0, 0.035], [0.24, 1.7, 0, 0.032], [0.44, 1.92, 0, 0.025]], 0.02, 10), ball([0.45, 1.95, 0], 0.075),
  tube([[-0.16, 1.3, 0, 0.05], [-0.26, 1.5, 0, 0.035], [-0.4, 1.56, 0, 0.032], [-0.46, 1.78, 0, 0.025]], 0.02, 10), ball([-0.46, 1.81, 0], 0.075));
const knobs = both(ball([0.56, 1.0, 0.1], 0.075));

export default {
  id: "crash", base: "zip", form: 4, name: "Crash", kind: "BOSS", foeName: "CRASH", kin: "shiny", size: 1.3, top: 1.95, height: 1.9, centre: CENTRE, radius: 0.58, yaw: [0.4, 0.5],
  pal: ["#1a1233", "#ff3fb4", "#2c1f57", "#38f5e0"],
  feel: { k: 280, c: 9, stride: 12, lean: 0.16, waddle: 0.18, bounce: 0.9, twirl: false },
  hand: L.hand,
  bones: { ...L.bones, aerials: { pivot: [0, 1.3, 0], tip: [0, 1.9, 0], k: 90, c: 2.4, loose: 1.1 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.85, ground: true, cell: 0.034, shape: tube_ },
    { name: "aerials", pal: 1, gloss: 0.7, glow: 0.7, cell: 0.024, bone: "aerials", shape: aerials },
    { name: "knobs", pal: 3, gloss: 0.7, glow: 0.8, cell: 0.024, shape: knobs },
    ...L.parts,
  ],
  paint: [
    // the bright frame of the screen
    { on: "body", pal: 1, glow: 0.9, mirror: false, glsl: "abs(max(abs(q.x)/.44,abs(q.y-.88)/.36)-1.)/.055" },
    // rows of an old game along the bottom of the screen: little square invaders
    { on: "body", pal: 3, glow: 0.8, mirror: false, glsl: "max(max(abs(fract(q.x*6.)-.5)/.26,abs(q.y-.585)/.026),abs(q.x)/.36)" },
    { on: "body", pal: 1, glow: 0.8, mirror: false, glsl: "max(max(abs(fract(q.x*6.+.5)-.5)/.16,abs(q.y-1.18)/.02),abs(q.x)/.36)" },
  ],
  eyes: { at: [0.19, 0.99, 0.35], size: [0.13, 0.13, 0.05], odd: [1.12, 0.8], turn: [0, 0, 0], white: "#38f5e0", glow: 1, pupil: "#120a26", pupilSize: 0.42, lidPal: 0, lids: 0.22, slant: 0.55 },
  mouth: { on: ["body"], at: [0, 0.75], width: 0.24, smile: 0.05, open: 0.14, rest: 0.7, teeth: 1, tooth: 0.07, inside: "#ff3fb4", tongue: "#38f5e0", ink: "#38f5e0", minZ: 0.1 },
  quirk: "spin", ko: "roll",
  bio: ["WANTS: his high scores back", "SAYS: insert coin. Lose coin", "ALWAYS: first on the list"],
  sounds: { shot: "scratch", hit: "buzz", land: "click", ko: "buzz" },
  tellMark: "spark",
  haunt: { tint: "#38f5e0", smile: 0.05, wide: 1.5, size: 2.3, says: "TWO BROKEN PIXEL EYES AND A GRIN THAT GLITCHES" },
  earn: { kind: "free" },
};
