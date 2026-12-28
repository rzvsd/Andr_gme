import { ball, blend, box, join, limb, turn } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Ray, form 4 (Cosmic): sharing his light. Two rings of rays turn against each other, so there is always a gap
// for somebody else to shine through, and he has pushed the glasses up: he wants to see. Same rig and hit box.
const CENTRE = [0, 0.92, 0], R = 0.5;
const L = limbs({ hip: [0.2, 0.44], shoulder: [0.38, 0.78, 0.12], hand: [0.74, 0.68, 0.26], thick: 0.96 });
const N = 10;
const ringOf = (from, to, r, z, n, start = 0) => join(...Array.from({ length: n }, (_, i) => turn(limb([0, CENTRE[1] + from, z], [0, CENTRE[1] + to, z], r, 0.02), CENTRE, [0, 0, start + (360 / n) * i])));
const lens = (s) => box([s * 0.19, 1.3, 0.34], [0.16, 0.1, 0.05], 0.05, [-46, s * 20, 0]);

export default {
  id: "ray4", base: "ray", form: 4, name: "Ray", kind: "COSMIC", foeName: "COSMIC RAY", kin: "shiny", size: 1.12, top: 1.86, height: 1.9, centre: CENTRE, radius: R, yaw: [0.5, 0.6],
  pal: ["#ffb01f", "#ff5f2e", "#ff8a1f", "#fff0a0"],
  feel: { k: 230, c: 7.5, lean: 0.18, waddle: 0.09, bounce: 1.1 },
  hand: L.hand,
  bones: { ...L.bones, rays: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] }, halo: { pivot: CENTRE, tip: [0, CENTRE[1], -0.5] }, shades: { pivot: [0, 1.22, 0.36], tip: [0, 1.4, 0.4], k: 120, c: 5, loose: 0.5 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.8, glow: 0.18, ground: true, shape: ball(CENTRE, R) },
    { name: "rays", pal: 3, gloss: 0.7, glow: 0.7, cell: 0.032, bone: "rays", weight: () => 1, shape: ringOf(0.46, 0.76, 0.12, -0.02, N) },
    { name: "halo", pal: 1, gloss: 0.7, glow: 0.8, cell: 0.032, bone: "halo", weight: () => 1, shape: ringOf(0.4, 0.95, 0.1, -0.16, N, 18) },
    { name: "shades", color: "#191424", gloss: 1, cell: 0.024, bone: "shades", weight: () => 1, shape: blend(0.03, lens(1), lens(-1), box([0, 1.34, 0.36], [0.1, 0.03, 0.03], 0.02)) },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, front: false, mirror: false, soft: 0.3, alpha: 0.6, glsl: "(q.y-.4)/.26" },
    { on: "body", color: "#fff6c8", glow: 0.7, soft: 0.7, alpha: 0.55, mirror: false, glsl: "length((q.xy-vec2(0.,.94))*vec2(1.,1.1))/.42" }, // warm from inside
    { on: "shades", color: "#7fd4ff", alpha: 0.85, glow: 0.7, mirror: false, glsl: "min(abs((q.x-.14)+(q.y-1.32)*.7)/.03,abs((q.x+.2)+(q.y-1.32)*.7)/.03)" },
  ],
  eyes: { at: [0.18, 0.99, 0.42], size: [0.13, 0.16, 0.08], turn: [-6, 18, 0], lidPal: 0, lids: 0.08, slant: -0.1 },
  mouth: { on: ["body"], at: [0.04, 0.72], width: 0.17, smile: 0.09, open: 0.2, rest: 0.35, teeth: 2, minZ: 0.25 },
  pose({ B, s, act, dt, run }) { // two wheels that turn against each other
    s.turn = (s.turn ?? 0) + dt * (0.6 + run * 2.5 + (act === "win" ? 6 : 0) + s.kick * 8) * (act === "out" ? 0 : 1);
    const a = s.turn % ((Math.PI * 2) / N);
    B.rays.toRot = [0, 0, -a];
    B.rays.rot = [...B.rays.toRot];
    B.halo.toRot = [0, 0, a];
    B.halo.rot = [...B.halo.toRot];
    B.halo.toScale = 1 + 0.06 * Math.sin(s.t * 4) + s.kick * 0.2;
  },
  quirk: "spin", ko: "roll",
  bio: ["LIKES: sunrise, with friends", "KNOWS: what was behind the door", "ALWAYS: leaves a gap for others"],
  sounds: { shot: "puff", hit: "gutter", land: "tap", ko: "hiss" },
  tellMark: "ember",
  haunt: { tint: "#ffdf8a", says: "WIDE GOLDEN EYES, GLASSES UP" },
  earn: { kind: "free" },
};
