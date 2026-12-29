import { ball, cut, disc, join } from "../sdf.js";
import { limbs } from "../limbs.js";
import { onRing } from "./shared.js";

// LIGHTS OUT! Hoop, form 4 (Cosmic): sharing the light. Two wide rings that cross like a lighthouse's lens, with six small
// lamps on the outer one, and a lens on the forehead. Same rig and hit box.
const CENTRE = [0, 0.9, 0], R = 0.52;
const L = limbs({ hip: [0.2, 0.42], shoulder: [0.42, 1.02, 0.06], hand: [0.76, 1.1, 0.16], thick: 0.94 });
const A = [12, 0, 24], B2 = [12, 0, -28];
const band = (r, w, tilt) => cut(disc(CENTRE, r, 0.045, 0.04, tilt), disc(CENTRE, r - w, 0.2, 0.02, tilt), 0.03);
const lamps = join(...[10, 70, 130, 190, 250, 310].map((d) => ball(onRing(CENTRE, 0.98, A, d), 0.07)));

export default {
  id: "hoop4", base: "hoop", form: 4, name: "Hoop", kind: "COSMIC", foeName: "COSMIC HOOP", kin: "rocky", size: 1.14, top: 1.62, height: 1.9, centre: CENTRE, radius: R, yaw: [0.45, 0.55],
  pal: ["#ff5fa8", "#ffe6c4", "#c93a80", "#ffd23f"],
  feel: { k: 210, c: 7, lean: 0.12, waddle: 0.12, bounce: 1.1 },
  hand: L.hand,
  bones: { ...L.bones, hoop: { pivot: CENTRE, tip: [0, CENTRE[1] + 0.5, 0], k: 60, c: 3.5, loose: 0.7 }, hoop2: { pivot: CENTRE, tip: [0, CENTRE[1] + 0.5, 0.01], k: 60, c: 3.5, loose: 0.7 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.9, glow: 0.08, ground: true, shape: ball(CENTRE, R) },
    { name: "ring", pal: 3, gloss: 1, glow: 0.35, cell: 0.034, bone: "hoop", weight: () => 1, shape: band(1.02, 0.16, A) },
    { name: "lamps", color: "#fff6d8", gloss: 1, glow: 1, cell: 0.022, noShade: true, bone: "hoop", weight: () => 1, shape: lamps },
    { name: "ring2", color: "#8fe0ff", gloss: 1, glow: 0.45, cell: 0.03, bone: "hoop2", weight: () => 1, shape: band(0.78, 0.1, B2) },
    { name: "lens", color: "#ffe9a8", gloss: 1, glow: 1, cell: 0.02, shape: ball([0, 1.36, 0.24], 0.085) },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, front: false, mirror: false, glsl: "min(abs(q.y-1.27+.05*sin(q.x*7.))/.06,min(abs(q.y-.62-.04*sin(q.x*6.+1.))/.06,abs(q.y-.47)/.04))" },
    { on: "body", color: "#fff0c4", glow: 0.6, soft: 0.7, alpha: 0.4, mirror: false, glsl: "length(q.xy-vec2(0.,.92))/.4" },
  ],
  eyes: { at: [0.18, 1.08, 0.43], size: [0.135, 0.165, 0.09], turn: [-12, 20, 0], lidPal: 0, lids: 0.06, slant: -0.1 },
  mouth: { on: ["body"], at: [0.03, 0.88], width: 0.15, smile: 0.1, open: 0.2, rest: 0.5, minZ: 0.25 },
  pose({ B, t, run, act, s }) { // two rings against each other, as in the lens of the lamp
    const w = t * (3 + run * 5) + (act === "win" ? s.at * 6 : 0), a = 0.16 + run * 0.1 + (act === "win" ? 0.2 : 0);
    B.hoop.toRot = [Math.sin(w) * a, 0, Math.cos(w) * a];
    B.hoop2.toRot = [-Math.sin(w * 0.8) * a, 0, -Math.cos(w * 0.8) * a];
    B.hoop.toScale = 1 + s.kick * 0.12;
    if (act === "out") B.hoop.toMove = B.hoop2.toMove = [0, -0.45 * Math.min(1, s.at * 3), 0];
  },
  quirk: "spin", ko: "roll",
  bio: ["LIGHTS: six small lamps", "SAYS: the seventh one is yours", "ALWAYS: tells the truth"],
  sounds: { shot: "chirp", hit: "squeak", land: "tick", ko: "wilt" },
  tellMark: "drop",
  haunt: { tint: "#ffd0e4", says: "TWO ROUND EYES BETWEEN TWO RINGS" },
  earn: { kind: "free" },
};
