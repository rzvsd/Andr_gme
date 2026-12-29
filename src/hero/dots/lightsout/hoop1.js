import { ball, cut, disc } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Hoop, form 1 (Baby): the Keeper's helper, who has carried his lantern up the stairs since she could walk. A
// Royal by family and a lamp boy's cap by trade: a small round planet in a coat too big, with one wobbling ring of brass.
// Hoop's rig, hit box and moves.
const CENTRE = [0, 0.78, 0], R = 0.48;
const L = limbs({ hip: [0.19, 0.36], shoulder: [0.38, 0.9, 0.06], hand: [0.68, 0.94, 0.16], thick: 0.9 });
const TILT = [14, 0, 20];
const ring = cut(disc(CENTRE, 0.76, 0.05, 0.04, TILT), disc(CENTRE, 0.58, 0.2, 0.02, TILT), 0.03);
const cap = cut(ball([0, 1.08, -0.02], 0.33), ball([0, 0.8, 0.02], 0.44), 0.04); // a lamplighter's cap
const peak = disc([0, 1.18, 0.24], 0.2, 0.025, 0.02, [16, 0, 0]);

export default {
  id: "hoop1", base: "hoop", form: 1, name: "Hoop", kind: "BABY", foeName: "HOOP", kin: "rocky", size: 1.06, top: 1.44, height: 1.9, centre: CENTRE, radius: R, yaw: [0.45, 0.55],
  pal: ["#ff7fb8", "#ffe6c4", "#e0458c", "#e0a53a"],
  feel: { k: 200, c: 6.5, lean: 0.12, waddle: 0.16, bounce: 1.2 },
  hand: L.hand,
  bones: { ...L.bones, hoop: { pivot: CENTRE, tip: [0, CENTRE[1] + 0.5, 0], k: 60, c: 3, loose: 0.8 }, cap: { pivot: [0, 1.16, 0], tip: [0, 1.4, 0], k: 90, c: 5, loose: 0.5 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.7, ground: true, shape: ball(CENTRE, R) },
    { name: "ring", pal: 3, gloss: 1, glow: 0.18, cell: 0.032, bone: "hoop", weight: () => 1, shape: ring },
    { name: "cap", color: "#2f3f78", gloss: 0.3, cell: 0.03, bone: "cap", weight: () => 1, shape: cap },
    { name: "peak", color: "#22305e", gloss: 0.6, cell: 0.026, bone: "cap", weight: () => 1, shape: peak },
    { name: "lamp", color: "#ffd98a", gloss: 1, glow: 1, cell: 0.02, bone: "cap", weight: () => 1, shape: ball([0, 1.29, 0.24], 0.055) },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, front: false, mirror: false, glsl: "min(abs(q.y-.5-.04*sin(q.x*6.+1.))/.06,abs(q.y-.36)/.04)" },
    { on: "body", color: "#ff5a9c", alpha: 0.6, mirror: true, soft: 0.4, glsl: "length(q.xy-vec2(.27,.74))/.07" },
    { on: "ring", color: "#fff0c4", front: false, mirror: false, glsl: "abs(length(q-vec3(0.,.78,0.))-.67)/.026" },
  ],
  eyes: { at: [0.17, 0.94, 0.38], size: [0.13, 0.155, 0.08], turn: [-10, 18, 0], lidPal: 0, lids: 0.06, slant: -0.15 },
  mouth: { on: ["body"], at: [0.03, 0.74], width: 0.12, smile: 0.08, open: 0.18, rest: 0.4, minZ: 0.2 },
  pose({ B, t, run, act, s }) {
    const w = t * (3.4 + run * 5) + (act === "win" ? s.at * 6 : 0);
    const a = 0.2 + run * 0.12 + (act === "win" ? 0.2 : 0);
    B.hoop.toRot = [Math.sin(w) * a, 0, Math.cos(w) * a];
    if (act === "out") B.hoop.toMove = [0, -0.42 * Math.min(1, s.at * 3), 0];
    B.cap.toRot = [act === "hit" ? -0.5 : 0, 0, 0.06 * Math.sin(t * 3)];
  },
  quirk: "spin", ko: "roll",
  bio: ["CARRIES: the Keeper's lantern", "KNOWS: every stair, by heart", "ALWAYS: tells the truth"],
  sounds: { shot: "chirp", hit: "squeak", land: "tick", ko: "wilt" },
  tellMark: "drop",
  haunt: { tint: "#ffd0e4", says: "TWO ROUND EYES AND A RING THAT SPINS" },
  earn: { kind: "free" },
};
